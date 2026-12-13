// Run after building the park catalog.
import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { piece, fit, newPark, validatePark, buildProject, lots, limit, partKeys, rad } from '../../docs/park-model.js';
import { copies, below, magnet, rotateGroup, translate, within } from '../../docs/park-edit.js';
import { makePreset, presets } from '../../docs/park-presets.js';

const read=file=>readFileSync(join(process.env.PARK_PACK_DIR||'docs',file));
const pack=JSON.parse(read('pack.json'));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b);

test('classic projects stay compatible while XL pieces retain their positions',()=>{
  const old=newPark();delete old.lot;
  assert.equal(validatePark(old).lot,'classic');
  assert.equal(partKeys.length,24);
  assert.equal(limit,240);
  const park={...old,lot:'xl',pieces:[piece('bench',130,140)]};
  assert.deepEqual(validatePark(park),park);
  for(const key of ['__proto__',{},'tooBig'])assert.throws(()=>validatePark({...park,lot:key}));
  for(const yaw of [0,15,45,90,135])for(const dims of [[250,36,10],[32,280,5]]) {
    const o=fit(piece('loop',100,130,yaw,'lime',dims));
    assert.ok(within([o],lots.classic)&&o.w>=32&&o.l>=36);
    const again=fit({...o});
    for(const k of ['w','l','x','z'])near(again[k],o[k]);
  }
});

test('a grouped selection moves, rotates and copies without drifting at the boundary',()=>{
  const src=[piece('bridge',10,15),piece('bench',30,15,15)];
  const moved=translate(src,lots.plaza,240,-900);
  assert.ok(within(moved,lots.plaza));
  near(moved[1].x-moved[0].x,20);
  const turned=rotateGroup(moved,lots.plaza,90);
  assert.ok(within(turned,lots.plaza));
  near(turned[0].x,turned[1].x);near(turned[0].z-turned[1].z,20);
  const copy=copies(turned,lots.plaza);
  assert.ok(within(copy,lots.plaza));assert.notEqual(copy[0],turned[0]);
  near(copy[1].yaw,105);
  assert.equal(translate([piece('bench',-130,0),piece('bench',130,0)],lots.classic,0,0),null);
});

test('edge snapping works at an angle and deck stacking requires complete support',()=>{
  const a=piece('table',0,0,30),b=piece('table',8.3,Math.cos(rad(30))*16-.35,30);
  const join=magnet(b,[a],lots.classic,1);
  near(join.dx,-.3);near(join.dz,.35);
  assert.equal(magnet(b,[a],lots.classic,.2),null);
  b.yaw=15;assert.equal(magnet(b,[a],lots.classic,1),null);
  const base=piece('deck',2,-2,45,'sky',[5,16,4]);base.lift=3.25;
  const rail=piece('rail',2,-2,45);
  assert.equal(below(rail,[base]),7.25);
  rail.yaw=90;assert.equal(below(rail,[base]),null);
});

for(const name of Object.keys(presets))test(name+' editor template matches the published park and opens independently',()=>{
  const entry=pack.maps.find(m=>m.name===name);
  assert.ok(entry.remix&&entry.newPark);
  const {project,spots}=makePreset(name);
  assert.ok(project.pieces.length>=30);
  const park=buildProject(project);
  park.name=name;
  assert.deepEqual(spots,entry.spots);
  assert.ok(read(entry.parts[0]).equals(Buffer.from(park.encode(bytes=>deflateSync(bytes,{level:9})))));
  assert.ok(read(entry.preview).equals(read('images/'+name+'-template.png')));
  const count=project.pieces.length;
  project.pieces.pop();
  assert.equal(makePreset(name).project.pieces.length,count);
});
