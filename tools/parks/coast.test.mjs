// Check the actual on-disk geometry and session travel catalog, rather
// than assuming that the terrain generator produced the requested layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readCollision } from './collision-test-helper.mjs';
import { destinations, lineURL, setLineStart, addTravelStops } from '../../docs/travel.js';

const read=name=>readFileSync(join(process.env.PARK_PACK_DIR||'docs',name));
const pack=JSON.parse(read('pack.json')),world=pack.maps.find(m=>m.name==='SkybreakCoast');
assert.ok(world,'Run the park build before the coast tests');
const raw=read(world.parts[0]),floor=readCollision(raw);
const stops=destinations(world);

test('all 25 coast starts load over clear, flat ground and have distinct pins',()=>{
  assert.deepEqual(world.bounds,[-1200,1200,-1200,1200]);
  assert.equal(stops.length,25);
  assert.equal(new Set(stops.map(s=>s.id)).size,25);
  assert.equal(world.districts.length,5);
  for(const district of world.districts)assert.equal(stops.filter(s=>s.district===district).length,5);
  const offset=16+raw.readUInt32LE(12);
  const bytes=Buffer.from(raw);
  for(const stop of stops) {
    const url=new URL(lineURL('https://park.invalid/?line=start&playMods=on',world,stop.id));
    assert.equal(url.searchParams.get('spot'),stop.id);
    assert.equal(url.searchParams.has('line'),false);
    assert.equal(setLineStart(world,bytes,stop.id),stop);
    assert.deepEqual([0,4,8,12].map(i=>bytes.readFloatLE(offset+i)),stop.start.map(Math.fround));
    raw.copy(bytes,offset,offset,offset+16);
    const [x,y,z]=stop.start;
    for(const other of stops)if(other!==stop) {
      assert.ok(Math.hypot(x-other.start[0],z-other.start[2])>310,'Overlapping map pins');
    }
    for(const dx of [-2,-1,0,1,2])for(let step=-3;step<=10;step+=.25)
      assert.ok(Math.abs(floor(x+dx,z+step)+.48-y)<.002,stop.label+' blocked at '+step);
  }
  assert.ok(bytes.equals(raw));
  assert.ok(raw.length<6500000,'Keep the download below 6.5 MB');
});

test('the entire 2.28 km summit route and four side avenues have continuous riding surfaces',()=>{
  const sample=(x,z,h)=>{
    // Follow the deck through the bridge, the gates and the full pipe.
    // No surface inside the next three metres may block the route.
    const y=floor(x,z,h+3);
    assert.ok(Math.abs(y-h)<.62,'Change of height at '+[x,z,h,y]);
    return y;
  };
  for(const x of [-4,-2,0,2,4]) {
    let h=floor(x,-1170);
    assert.equal(h,382);
    for(let z=-1169.5;z<=1110;z+=.5)h=sample(x,z,h);
    assert.equal(h,0);
  }
  for(const x of [-720,-240,240,720]) {
    let h=floor(x,-1160);
    assert.equal(h,272);
    for(let z=-1159.5;z<=1160;z+=.5)h=sample(x,z,h);
    assert.equal(h,0);
  }
  for(let z=-1195;z<=1195;z+=10)for(let x=-1195;x<=1195;x+=10)
    assert.ok(Number.isFinite(floor(x,z)),'Open gap at '+[x,z]);
});

test('the five recessed bowls are open and the new native travel list fits the pack',()=>{
  for(const [x,z,h] of [[-960,-960,261],[-480,-480,168],[480,0,100],[480,480,38.4],[-960,960,-6.8]])
    assert.ok(Math.abs(floor(x,z)-h)<.002,'Bowl covered at '+[x,z]);
  const core=Buffer.concat(pack.core.parts.map(read));
  const {offset,size}=pack.travel;
  const catalog=()=>JSON.parse(core.toString('utf8',offset,offset+size)).destinations;
  const before=catalog();
  assert.equal(addTravelStops(pack,core,world),true);
  const after=catalog();
  assert.deepEqual(after.slice(0,before.length),before);
  assert.deepEqual(after.slice(before.length).map(d=>d.name),stops.map(s=>s.label));
});
