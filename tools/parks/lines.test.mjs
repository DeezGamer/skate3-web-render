// Run after building the catalog with node tools/parks/build.mjs
// PARK_PACK_DIR=<publish directory> node --test tools/parks/lines.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readCollision } from './collision-test-helper.mjs';
import { join } from 'node:path';
import { destinations, lineURL, setLineStart, addTravelStops } from '../../docs/travel.js';
import * as districts from './districts.mjs';

const root=process.env.PARK_PACK_DIR || 'docs';
const pack=JSON.parse(readFileSync(join(root,'pack.json'),'utf8'));
const big=pack.maps.filter(map=>map.lines&&!map.marathon);
const bytesFor=map=>readFileSync(join(root,map.parts[0]));

test('four two-deck parks have 16 lines and distinct travel destinations',()=>{
  assert.equal(big.length,4,'Run the park build before the travel tests');
  assert.equal(big.length,Object.keys(districts).length);
  assert.equal(new Set(big.flatMap(m=>m.lines.map(l=>l.title))).size,16);
  for(const map of big) {
    assert.equal(map.lines.length,4);
    const stops=destinations(map);
    assert.equal(stops.length,8);
    assert.equal(new Set(stops.map(s=>s.id)).size,8);
    assert.equal(new Set(stops.map(s=>s.start.join(','))).size,8);
    assert.throws(()=>lineURL('https://park.invalid/',map,'missing'),/Unknown jump line/);
    for(const stop of stops) {
      const url=new URL(lineURL('https://park.invalid/?map=Old&line=old&local=a&args=[]&teleport=x&room=OK&playMods=power',map,stop.id));
      assert.deepEqual(Object.fromEntries(url.searchParams),{map:map.name,line:stop.id,room:'OK',playMods:'power'});
    }
  }
});

test('in-place travel preserves the original pack and all existing destinations',()=>{
  const {offset,size}=pack.travel,parts=pack.core.parts.map(part=>readFileSync(join(root,part)));
  const core=parts.length===1?parts[0]:Buffer.concat(parts);
  const before=Buffer.from(core);
  const read=()=>JSON.parse(core.toString('utf8',offset,offset+size)).destinations;
  const existing=read();
  assert.equal(addTravelStops({...pack,travel:{...pack.travel,offset:offset+1}},core,big[0]),false);
  assert.ok(core.equals(before));
  for(const map of big) {
    assert.equal(addTravelStops(pack,core,map),true);
    const after=read();
    assert.deepEqual(after.slice(0,existing.length),existing);
    assert.equal(after.length,existing.length+8);
    const additions=after.slice(existing.length);
    for(const [i,{label,start:[x,y,z]}] of destinations(map).entries()) {
      const d=additions[i];
      assert.equal(d.name,label);
      assert.equal(d.map,map.name);
      assert.deepEqual(d.matrix[3],[x,y-.48,z,1]);
      assert.deepEqual(d.matrix[2],[0,0,1,0]);
    }
    before.copy(core,offset,offset,offset+size);
    assert.ok(core.equals(before));
  }
});

for(const map of big)test(map.name+' has grounded starts and continuous jump approaches and landings',()=>{
  const raw=bytesFor(map),floor=readCollision(raw);
  const offset=16+raw.readUInt32LE(12);
  const broken=Buffer.from(raw);
  broken[16]=0;
  assert.throws(()=>setLineStart(map,broken,map.lines[0].id),/does not match/);
  assert.equal(setLineStart(map,Buffer.from(raw),'missing').id,map.lines[0].id);
  for(const stop of destinations(map)) {
    const bytes=Buffer.from(raw);
    assert.equal(setLineStart(map,bytes,stop.id).label,stop.label);
    const position=[0,4,8,12].map(n=>bytes.readFloatLE(offset+n));
    assert.deepEqual(position,stop.start.map(Math.fround));
    raw.copy(bytes,offset,offset,offset+16);
    assert.ok(bytes.equals(raw));
    const [x,h,z]=position;
    for(const dx of [-2,0,2])for(const dz of [-4,0,4,9,15]) {
      assert.ok(Math.abs(floor(x+dx,z+dz)+.48-h)<.0001,stop.label+' start and approach');
    }
  }
  for(const line of map.lines) {
    const [x,h,z]=line.upper.start, length=line.profile.at(-1)[0];
    assert.ok(length>=750 && h>100);
    const counts=[0,0];
    // Leave an 8m clear corridor. Sample two points per metre along each
    // lane and verify the observed launch count against the menu text.
    for(const dx of [-4,-3,-2.5,-1,0,1,2.5,3,4]) {
      let previous=h-.48,rising=false;
      for(let pos=z;pos<=length/2+60;pos+=.5) {
        const current=floor(x+dx,pos);
        const step=current-previous;
        assert.ok(Math.abs(step)<.62,line.title+' at '+[x+dx,pos]+' from '+previous+' to '+current);
        if(dx===0 && step>.03 && !rising){counts[pos<0?0:1]++;rising=true;}
        if(step<-.03)rising=false;
        previous=current;
      }
      assert.equal(previous,0);
    }
    assert.deepEqual(counts,[line.upper.jumps,line.lower.jumps],line.title);
  }
});
