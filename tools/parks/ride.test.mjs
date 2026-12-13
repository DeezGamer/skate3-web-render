import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { rideSample, RideBook, clockText, distanceText, speedText, courseFor, mapPoint, locate } from '../../docs/ride-stats.js';
import { destinations } from '../../docs/travel.js';

const dir=process.env.PARK_PACK_DIR||'docs';
const pack=JSON.parse(readFileSync(join(dir,'pack.json')));
const run={x:0,start:-195,finish:200,interval:100};
const tick=(t,z,state=100,v=20,bail=false)=>rideSample([t,0,1,z,v,state,+bail,0,0,0,0,0]);

test('wasm exports browser controls and never accepts unauthored positions',async()=>{
  // Isolate the exports from WebGPU initialization. This is the actual
  // compiled module, using only inert imports before the render loop runs.
  const module=await WebAssembly.compile(readFileSync(join(dir,'skate3rust_bg.wasm')));
  const imports={};
  for(const item of WebAssembly.Module.imports(module)) {
    assert.equal(item.kind,'function');
    (imports[item.module]??={})[item.name]=()=>{throw Error(item.name);};
  }
  const engine=new WebAssembly.Instance(module,imports).exports;
  for(const name of ['readRide','rideEvent','pickStart','returnToStart','markSpot','retrySpot'])
    assert.equal(typeof engine[name],'function');
  assert.equal(engine.markSpot(),0);
  assert.equal(engine.retrySpot(),0);
  assert.equal(engine.pickStart(1,0),0);
  engine.returnToStart();
});

test('every jump park has a valid timer for each advertised starting gate',()=>{
  const jumps=pack.maps.filter(m=>m.lines);
  assert.equal(jumps.length,7);
  assert.equal(jumps.flatMap(destinations).length,80);
  for(const park of jumps)for(const stop of destinations(park)) {
    const r=courseFor(park,stop);
    assert.equal(r.start,stop.start[2]+5);
    assert.ok(r.finish>r.start);
    if(park.marathon)assert.equal(r.finish,park.marathon.km*500);
  }
  assert.equal(courseFor(pack.maps.find(m=>m.spots),{}),null);
});

test('clock interpolates crossings, reports PB splits and discounts time standing at the start',()=>{
  const book=new RideBook();
  const race=(speed,wait)=>{
    const events=[];
    for(let i=0;i<=410;i+=2)
      events.push(...book.sample(tick(wait+i/speed,i-200,100,speed)));
    return events;
  };
  book.reset(run);
  const first=race(10,30);
  assert.deepEqual(first.map(e=>e.type),['start','split','split','split','finish']);
  assert.equal(first.at(-1).time,39.5);
  assert.equal(first.at(-1).record,true);
  const best=book.best;
  book.reset(run,best);
  const fast=race(20,150);
  assert.ok(fast[1].delta<0);
  assert.equal(fast.at(-1).time,19.75);
  assert.equal(book.best.time,19.75);
  book.reset(run,book.best);
  const slow=race(10,200);
  assert.ok(slow[1].delta>0);
  assert.equal(slow.at(-1).record,false);
  assert.equal(book.best.time,19.75);
  assert.equal(book.progress,1);
  assert.equal(clockText(59.99),'1:00.0');
});

test('no distance, time records or landing credit from teleports, bails or repeated samples',()=>{
  const b=new RideBook();
  b.reset(run);
  b.sample(tick(.1,-199));b.sample(tick(.6,-189));b.sample(tick(.6,-189));
  assert.equal(b.stats.distance,10);assert.equal(b.mode,'running');
  b.sample(tick(.8,180));
  assert.equal(b.mode,'practice');assert.equal(b.stats.distance,10);
  b.sample(tick(1,183));b.sample(tick(2,203));
  assert.equal(b.best,null);
  b.reset(run);b.sample(tick(3,-199));b.sample(tick(3.5,-189,200));
  b.interrupt();
  assert.equal(b.mode,'practice');
  b.sample(tick(5,2));b.sample(tick(6,22,200));
  b.sample(tick(7,42,200,20,true));b.sample(tick(8,62,500,20,true));
  assert.equal(b.stats.bails,1);assert.equal(b.stats.air,0);
  assert.equal(b.stats.landed,0);
});

test('landed air and grind records use real physical categories',()=>{
  const b=new RideBook();
  for(const [k,state] of [100,200,201,202,100,400,401,402,100].entries())
    b.sample(tick(k+1,k*10,state,10));
  assert.equal(b.stats.air,3);
  assert.equal(b.stats.grind,20);
  assert.equal(b.stats.landed,1);
  assert.equal(b.stats.speed,10);
  b.reset(null);assert.equal(b.stats.grind,20);
  assert.equal(speedText(10,false),36);
  assert.equal(speedText(10,true),22);
  assert.equal(distanceText(2200),'2.20 km');
});

test('world locator projects each named spot into the same overhead coordinate frame',()=>{
  assert.equal(rideSample([0]),null);
  assert.equal(rideSample([1,NaN,0,0,0,0,0,0,0,0,0,0]),null);
  for(const m of pack.maps.filter(m=>m.spots)) {
    const [l,r,b,f]=m.bounds;
    assert.deepEqual(mapPoint(m.bounds,l,f),[0,0]);
    assert.deepEqual(mapPoint(m.bounds,r,b),[100,100]);
    for(const spot of m.spots) {
      const [x,,z]=spot.start;
      assert.equal(locate(m.spots,x,z),spot);
      assert.ok(mapPoint(m.bounds,x,z).every(v=>v>=0&&v<=100));
    }
  }
});
