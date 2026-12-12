// node --test tools/parks/test.mjs
// Use PARK_PACK_DIR to run against a prepared build or a split-pack fixture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bindGameClock, buildTuning } from './runtime.mjs';
import { GameClock } from '../../docs/game-clock.js';
import * as courses from './expansion.mjs';

test('pausing keeps queued frames and excludes elapsed time, including repeated pauses', () => {
  let time = 0, seq = 0;
  const scheduled = new Map(), times = [];
  const host = {
    requestAnimationFrame(cb) { scheduled.set(++seq,cb); return seq; },
    cancelAnimationFrame(id) { scheduled.delete(id); },
  };
  const clock = new GameClock(() => time);
  const tick = ms => times.push(ms);
  clock.request(host,tick);
  const stale = scheduled.get(seq);
  time = 17;
  clock.setPaused(true);
  clock.setPaused(true);
  assert.equal(scheduled.size,0);
  time += 50000;
  assert.equal(clock.now(),17);
  const cancel = clock.request(host,tick);
  clock.request(host,tick);
  clock.cancel(cancel);
  clock.setPaused(false);
  stale(); // A late native callback must not consume the resumed frame.
  time += 16;
  assert.equal(scheduled.size,2);
  for (const cb of scheduled.values()) cb();
  assert.deepEqual(times,[33,33]);
  assert.equal(clock.frames.size,0);
  clock.setPaused(true); time += 23000; clock.setPaused(false);
  assert.equal(clock.now(),33);
});

test('the shipped WASM bindings actually use the common clock', async () => {
  const source = bindGameClock(readFileSync('docs/skate3rust.js','utf8'));
  assert.equal(bindGameClock(source),source);
  const clockPath = new URL('../../docs/game-clock.js?v=mods1',import.meta.url).href;
  const body = source.replace('./game-clock.js?v=mods1',clockPath) +
    '\nexport { gameClock, __wbg_get_imports, addHeapObject };';
  const mod = await import('data:text/javascript;base64,' + Buffer.from(body).toString('base64'));
  const bindings = mod.__wbg_get_imports()['./skate3rust_bg.js'];
  const get = key => Object.entries(bindings).find(([name,fn]) =>
    name.startsWith('__wbg_'+key+'_') && String(fn).includes('gameClock'))[1];
  const frames = new Map();
  const host = mod.addHeapObject({
    requestAnimationFrame(cb) { frames.set(91,cb); return 91; },
    cancelAnimationFrame(id) { frames.delete(id); },
  });
  const id = get('requestAnimationFrame')(host, mod.addHeapObject(()=>{}));
  assert.equal(frames.size,1);
  mod.gameClock.setPaused(true);
  assert.equal(get('now')(host),mod.gameClock.pausedAt);
  assert.equal(frames.size,0);
  mod.gameClock.setPaused(false);
  assert.equal(frames.size,1);
  get('cancelAnimationFrame')(host,id);
  assert.equal(frames.size,0);
});

test('physics tuning is atomic, changes only requested fields and stays offline', async () => {
  const dir = process.env.PARK_PACK_DIR || 'docs';
  const pack = JSON.parse(readFileSync(join(dir,'pack.json')));
  const parts = pack.core.parts.map(name => readFileSync(join(dir,name)));
  const bytes = parts.length===1 ? parts[0] : Buffer.concat(parts);
  const tuning = buildTuning(bytes,pack.core);
  if (pack.tuning) assert.deepEqual(tuning,pack.tuning);
  pack.tuning = tuning;
  const {gravity, power, rails} = tuning.changes;
  assert.deepEqual([gravity.length, power.length, rails.length],[3,9,4]);
  const proposed = [gravity[0],power[0],rails[0]].map(row=>Number(Buffer.from(row[2],'hex').readFloatBE().toFixed(3)));
  assert.deepEqual(proposed,[-5.88,12.75,1.35]);
  try {
    globalThis.location = {search:'?map=StartPark&playMods=gravity,rails,power'};
    const solo = await import('../../docs/mods.js?solo');
    const original = Buffer.from(bytes);
    const [pos] = rails.at(-1);
    bytes[pos] = 0;
    assert.throws(()=>solo.tuneSession(bytes,pack), /Unexpected physics/);
    bytes[pos] = original[pos];
    assert.ok(bytes.equals(original));
    globalThis.location.search += '&room=TEST';
    const online = await import('../../docs/mods.js?online');
    online.tuneSession(bytes,pack);
    assert.ok(bytes.equals(original));
    solo.tuneSession(bytes,pack);
    for(const [index,before,after] of [...gravity,...power,...rails]) {
      assert.equal(bytes.toString('ascii',index,index+8),after);
      bytes.write(before,index,'ascii');
    }
    assert.ok(bytes.equals(original));
  } finally { delete globalThis.location; }
});

test('each course has a clear spawn, finite geometry, a unique name and grind paths', () => {
  const names = new Set();
  for (const make of Object.values(courses)) {
    const p = make();
    names.add(p.name);
    assert.ok(p.rails.length > 8);
    for (const {points} of p.faces) for (const pt of points) assert.ok(pt.every(Number.isFinite));
    const [x,y,z] = p.spawn;
    // Test a grid under the skater. Use the highest upward-facing surface.
    for (const dx of [-.8,0,.8]) for(const dz of [-.8,0,.8]) {
      let high = -Infinity;
      for (const {solid,points:[a,b,c]} of p.faces) {
        if (!solid) continue;
        const det = (b[2]-c[2])*(a[0]-c[0]) + (c[0]-b[0])*(a[2]-c[2]);
        if (det>=-1e-7) continue;
        const u = ((b[2]-c[2])*(x+dx-c[0])+(c[0]-b[0])*(z+dz-c[2])) / det;
        const v = ((c[2]-a[2])*(x+dx-c[0])+(a[0]-c[0])*(z+dz-c[2])) / det;
        if (Math.min(u,v,1-u-v) >= -1e-6) high = Math.max(high,u*a[1]+v*b[1]+(1-u-v)*c[1]);
      }
      assert.ok(Math.abs(high+.48-y) < .001,p.name);
    }
  }
  assert.equal(names.size,4);
});
