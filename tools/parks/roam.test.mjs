// Run after build.mjs. Tests use the packed collision surfaces served to players.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { destinations, lineURL, setLineStart, addTravelStops } from '../../docs/travel.js';
import { readCollision } from './collision-test-helper.mjs';

const root=process.env.PARK_PACK_DIR || 'docs';
const read=file=>readFileSync(join(root,file));
const pack=JSON.parse(read('pack.json'));
const parks=pack.maps.filter(m=>m.spots&&!m.districts);
const pools={
  CrownMegaPark:[[-81,-46,8],[91,3,4.8]],CivicSquare:[[0,0,1.7]],
  FreightHarbor:[[-69,-59,6.8]],MirageResort:[[56,60,6.2],[49,-22,3.35]],
  MetroExchange:[],PineRidge:[],CarnivalPier:[],DustCircuit:[],
};
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<.001,message+' got '+a+' instead of '+b);

test('free skate and jump line catalogs can share the travel menu',()=>{
  assert.deepEqual(parks.map(m=>m.name),Object.keys(pools));
  assert.equal(pack.maps.filter(m=>m.lines).length,4);
  assert.ok(pack.maps.some(m=>m.name==='MegaPark'));
  const core=Buffer.concat(pack.core.parts.map(read));
  const {offset,size}=pack.travel;
  const original=Buffer.from(core.subarray(offset,offset+size));
  for(const park of parks) {
    const stops=destinations(park);
    assert.equal(stops.length,6);
    assert.equal(new Set(stops.map(s=>s.id)).size,6);
    assert.equal(new Set(stops.map(s=>s.start.join(','))).size,6);
    assert.equal(addTravelStops(pack,core,park),true);
    const native=JSON.parse(core.toString('utf8',offset,offset+size)).destinations.filter(d=>d.map===park.name);
    assert.equal(native.length,stops.length);
    for(const [i,{label,start:[x,y,z,yaw]}] of stops.entries()) {
      assert.equal(native[i].name,label);
      assert.deepEqual(native[i].matrix[3],[x,y-.48,z,1]);
      near(native[i].matrix[2][0],Math.sin(yaw),'heading X');
      near(native[i].matrix[2][2],Math.cos(yaw),'heading Z');
    }
    original.copy(core,offset);
    assert.throws(()=>lineURL('https://park.invalid/',park,'1,2,3'),/Unknown spot/);
    const href=lineURL('https://park.invalid/?room=ok&line=top&show=name',park,stops[1].id);
    assert.deepEqual(Object.fromEntries(new URL(href).searchParams),{room:'ok',map:park.name,spot:stops[1].id});
    const jump=pack.maps.find(m=>m.lines);
    assert.equal(new URL(lineURL(href,jump,jump.lines[0].id)).searchParams.has('spot'),false);
  }
});

for(const map of parks)test(map.name+' has an open deck, recessed pools and six clear starts',()=>{
  const data=read(map.parts[0]),floor=readCollision(data);
  const [x0,x1,z0,z1]=map.bounds;
  assert.ok(x1-x0>=200 && z1-z0>=200);
  const img=read(map.overview);
  assert.equal(img.toString('ascii',1,4),'PNG');
  assert.deepEqual([img.readUInt32BE(16),img.readUInt32BE(20)],[640,640]);
  const offset=16+data.readUInt32LE(12);
  assert.equal(setLineStart(map,Buffer.from(data),'unknown').id,map.spots[0].id);
  for(const spot of destinations(map)) {
    const copy=Buffer.from(data);
    assert.equal(setLineStart(map,copy,spot.id),spot);
    const [x,y,z,angle]=spot.start;
    assert.ok(x>x0 && x<x1 && z>z0 && z<z1);
    assert.deepEqual([0,4,8,12].map(i=>copy.readFloatLE(offset+i)),spot.start.map(Math.fround));
    assert.ok(copy.subarray(offset+16).equals(data.subarray(offset+16)));
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const w of [-1.5,-1,0,1,1.5])for(let d=-2;d<=7;d+=.25) {
      near(floor(x+c*w+s*d,z-s*w+c*d),y-.48,spot.label+' clear approach at '+d);
    }
  }
  for(let x=x0+.55;x<x1;x+=1.5)for(let z=z0+.65;z<z1;z+=1.5) {
    assert.ok(Number.isFinite(floor(x,z)),'Missing deck at '+[x,z]);
  }
  for(const [x,z,d] of pools[map.name]) {
    near(floor(x,z),-d,'Open pool bottom');
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12;
      let h=-d;
      for(let r=0;r<=75 && h<-.001;r+=.25) {
        const next=floor(x+r*Math.cos(a),z+r*Math.sin(a));
        assert.ok(next>=h-.01,'Inverted pool at '+[x,z,i,r]);
        h=next;
      }
      near(h,0,'Pool joins deck');
    }
  }
  if(map.name==='CrownMegaPark') {
    // The two towers meet at a clear intersection, then run into opposing vert.
    for(const [spot,dist] of [[map.spots[0],263],[map.spots[1],208]]) {
      const [x,y,z,a]=spot.start;
      for(const w of [-6,0,6]) {
        let h=y-.48;
        for(let d=0;d<=dist;d+=.5) {
          const next=floor(x+d*Math.sin(a)+w*Math.cos(a),z+d*Math.cos(a)-w*Math.sin(a));
          assert.ok(Math.abs(next-h)<.52,'Abrupt ramp step at '+[spot.label,d,w]);
          h=next;
        }
        near(h,0,'Open landing');
      }
    }
    assert.ok(floor(0,122)>12 && floor(90,66)>7);
  }
  if(map.name==='MirageResort') {
    // A complete lap of the curved pump track has six rollers.
    const radii=i=>40.5+2.5*Math.cos(3*i);
    const lap=Array.from({length:144},(_,i)=>{
      const a=i*Math.PI/72;
      return floor(-49+radii(a)*Math.cos(a),13+radii(a)*Math.sin(a));
    });
    assert.equal(lap.filter((y,i)=>y>lap[(i+143)%144] && y>lap[(i+1)%144]).length,6);
  }
});
