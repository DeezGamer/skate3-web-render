import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import * as mega from './mega.mjs';
import {
  partKeys, piece, fit, newPark, launchPoint, validatePark, readProject, listProjects,
  saveProject, removeProject, buildProject, spawnCheck, transform
} from '../../docs/park-model.js';

// Decode the SKATE14 header and the three mesh blocks in both storage modes.
function unpack(raw) {
  const b=Buffer.from(raw);
  assert.equal(b.toString('ascii',0,7),'SKATE14');
  assert.equal(b.readUInt32LE(8),0x12345678);
  let at=16+b.readUInt32LE(12);
  const spawn=[0,4,8,12].map(offset=>b.readFloatLE(at+offset));
  at+=16+180;
  const n=Array.from({length:9},(_,i)=>b.readUInt32LE(at+i*4));
  at+=36;
  for(let i=0;i<n[0];i++)at+=4+b.readUInt32LE(at)+84;
  const mesh=[56*n[2],4*n[3],48*n[4]].map(expected=>{
    const codec=b.readUInt32LE(at),size=b.readUInt32LE(at+4);
    at+=8;
    const bytes=b.subarray(at,at+size);
    at+=size;
    const data=codec===1?inflateSync(bytes):bytes;
    assert.equal(data.length,expected);
    return data;
  });
  return {spawn,mesh,rails:n[5]};
}

test('the saved starter is a playable raw map with an elevated start',()=>{
  const saved=new Map();
  globalThis.localStorage={
    setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k),removeItem:k=>saved.delete(k),
    get length(){return saved.size}, key:i=>[...saved.keys()][i],
  };
  try {
    const id='0123456789abcdef',park=newPark();
    saveProject(id,park);
    assert.equal(listProjects()[0].count,park.pieces.length);
    const decoded=unpack(buildProject(readProject(id)).encode());
    assert.ok(Math.abs(decoded.spawn[1]-12.48)<.001);
    assert.ok(decoded.rails>5);
    park.pieces[0].h+=5;saveProject(id,park);
    assert.ok(Math.abs(unpack(buildProject(readProject(id)).encode()).spawn[1]-17.48)<.001);
    removeProject(id);assert.equal(listProjects().length,0);
  } finally {delete globalThis.localStorage;}
});

test('all editor parts retain their collisions and paths when rotated and exported',()=>{
  for(const kind of partKeys) {
    const value=newPark(false);
    value.spawn.z=-93;
    const obj=fit(piece(kind,7,9,75,'berry'));
    value.pieces.push(obj);
    const decoded=unpack(buildProject(value).encode());
    assert.ok(decoded.mesh[2].length>98*48,kind);
    if(['half','quarter','ledge','rail','stairs'].includes(kind))assert.ok(decoded.rails>0);
    if(['mega','drop'].includes(kind)) {
      value.spawn=launchPoint(obj);
      const offset=transform(obj,[0,0,0]);
      assert.ok(spawnCheck(value).ok);
      assert.ok(Math.abs(unpack(buildProject(value).encode()).spawn[3]-75*Math.PI/180)<1e-5);
      value.spawn.x=offset[0];value.spawn.z=offset[2];
      assert.throws(()=>buildProject(value),/flat spot/);
    }
  }
});

test('import rejects unsupported or unsafe geometry and bounds oversized pieces',()=>{
  const original=newPark();
  for(const change of [{w:NaN},{kind:'__proto__'},{yaw:Infinity},{color:'none'}]) {
    const value=structuredClone(original);
    Object.assign(value.pieces[0],change);
    assert.throws(()=>validatePark(value),/valid map/);
  }
  const value=structuredClone(original);
  value.pieces[0].x=920;
  assert.ok(validatePark(value).pieces[0].x<60);
  value.pieces=Array(161).fill(piece('kicker'));
  assert.throws(()=>validatePark(value),/valid map/);
});

test('four distinct mega maps have long runs, clear decks and grind targets',()=>{
  const names=new Set();
  for(const make of Object.values(mega)) {
    const park=make(),out=unpack(park.encode());names.add(park.name);
    assert.ok(out.spawn[1]>40&&out.rails>=20);
    const collision=out.mesh[2],triangles=[];
    for(let at=0;at<collision.length;at+=48) {
      const pts=[0,12,24].map(j=>[0,4,8].map(k=>collision.readFloatLE(at+j+k)));
      if(Math.min(...pts.map(p=>p[0]))<=0&&Math.max(...pts.map(p=>p[0]))>=0)triangles.push(pts);
    }
    let h=out.spawn[1]-.48;
    for(let z=out.spawn[2];z<230;z+=.5) {
      const floors=[];
      for(const [a,b,c] of triangles) {
        const d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
        if(d>=-1e-7)continue;
        const u=((b[2]-c[2])*(-c[0])+(c[0]-b[0])*(z-c[2]))/d;
        const v=((c[2]-a[2])*(-c[0])+(a[0]-c[0])*(z-c[2]))/d;
        if(Math.min(u,v,1-u-v)>=-1e-5)floors.push(a[1]*u+b[1]*v+c[1]*(1-u-v));
      }
      const y=floors.sort((a,b)=>Math.abs(a-h)-Math.abs(b-h))[0];
      assert.ok(Math.abs(h-y)<.62,park.name+' at '+z);
      h=y;
    }
    assert.ok(Math.abs(h)<.1);
  }
  assert.equal(names.size,4);
});
