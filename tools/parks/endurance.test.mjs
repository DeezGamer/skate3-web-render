import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readCollision } from './collision-test-helper.mjs';
import { destinations, lineURL, setLineStart, addTravelStops } from '../../docs/travel.js';
import { unpackEngine } from './runtime.mjs';

const read=name=>readFileSync(join(process.env.PARK_PACK_DIR||'docs',name));
const pack=JSON.parse(read('pack.json'));
const additions=pack.maps.filter(m=>m.newPark);
const bytesFor=m=>read(m.parts[0]);

test('browser engine matches the manifest and exposes a live teleport',async()=>{
  const binary=unpackEngine(pack.engine);
  assert.ok(read('skate3rust_bg.wasm').equals(binary));
  const mod=await WebAssembly.compile(binary);
  assert.ok(WebAssembly.Module.exports(mod).some(e=>e.kind==='function'&&e.name==='returnToStart'));
  assert.match(read('skate3rust.js').toString(),/export function returnToStart\(\)\s*\{\s*wasm.returnToStart\(\);/);
});

test('new starting decks are available through both travel menus',()=>{
  assert.deepEqual(additions.map(m=>m.name),['FirelineRidge','AtlasMegaPark','NeonDivide','SunstoneMesa']);
  const core=Buffer.concat(pack.core.parts.map(read)),{offset,size}=pack.travel;
  const backup=Buffer.from(core.subarray(offset,offset+size));
  for(const map of additions) {
    const stops=destinations(map);
    assert.equal(new Set(stops.map(s=>s.id)).size,map.marathon?16:25);
    assert.equal(new Set(stops.map(s=>s.start.join(','))).size,stops.length);
    assert.ok(addTravelStops(pack,core,map),map.name);
    const rows=JSON.parse(core.toString('utf8',offset,offset+size)).destinations.filter(d=>d.map===map.name);
    assert.deepEqual(rows.map(d=>d.name),stops.map(s=>s.label));
    backup.copy(core,offset);
    const bytes=bytesFor(map),at=16+bytes.readUInt32LE(12);
    const original=Buffer.from(bytes.subarray(at,at+16));
    for(const stop of stops) {
      const link=new URL(lineURL('https://example.org/?room=here&spot=x&line=y',map,stop.id));
      assert.equal(link.searchParams.get(map.spots?'spot':'line'),stop.id);
      assert.equal(link.searchParams.get('room'),'here');
      assert.equal(setLineStart(map,bytes,stop.id).id,stop.id);
      assert.deepEqual([0,4,8,12].map(d=>bytes.readFloatLE(at+d)),stop.start.map(Math.fround));
      original.copy(bytes,at);
    }
  }
});

function verifyDecks(map,floor) {
  for(const {start:[x,h,z],label} of destinations(map)) {
    for(const dx of [-2,0,2])for(let t=-4;t<=14;t+=.5)
      assert.ok(Math.abs(floor(x+dx,z+t)+.48-h)<.002,label+' at '+[x+dx,z+t]);
  }
}
for(const map of additions.filter(m=>m.marathon))test(map.name+' runs continuously across all four routes and all shared decks',()=>{
  const floor=readCollision(bytesFor(map));
  verifyDecks(map,floor);
  const {km,drop}=map.marathon,half=km*500;
  assert.equal(map.lines.length,4);
  for(const line of map.lines) {
    const x=line.stops[0].start[0];
    assert.deepEqual(line.profile[0],[0,drop]);
    assert.deepEqual(line.profile.at(-1),[2*half,0]);
    for(const dx of [-4,0,4]) {
      let previous=drop,rising=false;
      const counts=[0,0,0,0];
      for(let z=-half+10;z<=half+60;z+=.5) {
        const h=floor(x+dx,z),delta=h-previous;
        if(!(Math.abs(delta)<.63))assert.fail(line.title+' discontinuity '+[x+dx,z,previous,h]);
        if(dx===0&&delta>.03&&!rising) {
          counts[Math.floor((z+half)*2/half)]++;
          rising=true;
        }
        if(delta<-.03)rising=false;
        previous=h;
      }
      assert.equal(previous,0);
      if(dx===0)for(const [i,stop] of line.stops.entries()) {
        assert.equal(stop.start[2],-half+10+i*half/2);
        assert.equal(counts.slice(i).reduce((a,b)=>a+b),stop.jumps,line.title);
      }
    }
  }
  for(let z=1000-half;z<half;z+=1000) {
    const height=floor(0,z-22);
    const width=map.name==='NeonDivide'?99:117;
    for(let x=-width;x<=width;x+=.5)assert.ok(Math.abs(floor(x,z-22)-height)<.002,'deck '+[x,z]);
  }
  if(map.name==='AtlasMegaPark') {
    for(const s of [-1,1])for(const x of [139,189,312,430]) {
      let prev=drop;
      for(let z=-half+1;z<half;z+=1) {
        const h=floor(s*x,z,prev+3);
        assert.ok(Math.abs(h-prev)<1.4,'outer valley '+[x,z,h,prev]);
        prev=h;
      }
    }
  }
});

test('Sunstone Mesa has clear approaches, continuous terrain and five sets of destinations',()=>{
  const world=additions.find(m=>m.name==='SunstoneMesa'),floor=readCollision(bytesFor(world));
  verifyDecks(world,floor);
  assert.deepEqual(world.bounds,[-1500,1500,-1500,1500]);
  assert.equal(world.districts.length,5);
  for(const d of world.districts)assert.equal(world.spots.filter(s=>s.district===d).length,5);
  for(let z=-1490;z<1500;z+=17)for(let x=-1490;x<=1490;x+=17)
    assert.ok(Number.isFinite(floor(x,z)),'gap '+[x,z]);
});
