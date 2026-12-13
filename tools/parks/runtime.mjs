// Reassemble the compiled browser engine at publish time. The game still
// fetches one WASM file and keys it by its uncompressed SHA-256 digest.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { mods } from '../../docs/mod-list.js';

export function bindGameClock(source) {
  const header = "import { gameClock } from './game-clock.js?v=tune1';\n";
  if (source.startsWith(header)) return source;
  for (const [original, replacement] of [
    ['getObject(arg0).now()', 'gameClock.now()'],
    ['getObject(arg0).requestAnimationFrame(getObject(arg1))', 'gameClock.request(getObject(arg0), getObject(arg1))'],
    ['getObject(arg0).cancelAnimationFrame(arg1)', 'gameClock.cancel(arg1)'],
    // R teleports to the start. Expose Y as the old right bumper to winit.
    ['getObject(arg1).code;', "(getObject(arg1).code === 'KeyY' ? 'KeyR' : getObject(arg1).code);"],
  ]) {
    if (source.split(original).length !== 2) throw Error('Unexpected engine binding for ' + original);
    source = source.replace(original, replacement);
  }
  return header + source;
}

// Find the settings within the pack directory. Resolve fields by type, class
// and mode, not by byte positions from a previous engine build.
function findAsset(bytes, path) {
  if (bytes.toString('ascii',0,5) !== 'SKPK1') throw Error('Unknown core pack');
  let pos = 12;
  for (let i = 0; i < bytes.readUInt32LE(8); i++) {
    const length = bytes.readUInt32LE(pos);
    pos += 4;
    const name = bytes.toString('utf8',pos,pos+length);
    pos += length;
    const size = Number(bytes.readBigUInt64LE(pos));
    pos += 8;
    if (pos+size > bytes.length) throw Error('Invalid pack length');
    if (name.endsWith(path)) {
      // latin1 keeps one code unit per byte for the ASCII field offsets.
      return [pos, bytes.toString('latin1',pos,pos+size)];
    }
    pos += size;
  }
  throw Error('Missing asset ' + path);
}

export function buildTuning(bytes, core) {
  if (bytes.length !== core.size ||
      !createHash('sha256').update(bytes).digest('hex').startsWith(core.hash)) {
    throw Error('Core pack does not match its manifest');
  }
  const [start, data] = findAsset(bytes,'/skater-collections.json');
  const defaults = Object.fromEntries(mods.filter(m => !m.live).map(m => [m.id, m.start/100]));
  const changes = Object.fromEntries(Object.keys(defaults).map(name => [name, []]));
  function scale(mod, group, mode, name, vector = false) {
    const section = '"class": "' + group + '", "key": "' + mode + '"';
    const begin = data.indexOf(section);
    const end = data.indexOf('"class":', begin+section.length);
    const chunk = data.slice(begin, end < 0 ? undefined : end);
    const type = vector ? 'Math::Vector3' : 'EA::Reflection::Float';
    const field = '"' + name + '": {"type": "' + type + '", "data": "';
    if (begin < 0 || chunk.split(field).length !== 2) throw Error('Missing or ambiguous ' + section + ' ' + name);
    const offset = begin + chunk.indexOf(field) + field.length + (vector ? 8 : 0);
    const before = data.slice(offset, offset+8);
    if (!/^[0-9A-F]{8}$/.test(before)) throw Error('Expected a float for ' + name);
    const value = Buffer.from(before, 'hex').readFloatBE();
    if (!Number.isFinite(value) || !value) throw Error('Invalid value for ' + name);
    const after = Buffer.alloc(4);
    after.writeFloatBE(value * defaults[mod]);
    changes[mod].push([start+offset, before, after.toString('hex').toUpperCase()]);
  }
  scale('gravity','physics','default','WorldGravity',true);
  for (const field of ['Gravity','MaxGravityAcceleration']) {
    scale('gravity','physics_speed_conservation','default',field);
  }
  scale('power','physics_push','default','MaxPushableSpeed');
  for (const field of ['AbsoluteMinHeight','JumpYBonusMax']) scale('pop','physics_jump','default',field);
  scale('spin','physics_airstates','default','MaxSpinSpeed');
  scale('spin','physics_reckoning','default','FlipBodySpinScalar');
  scale('carve','physics_heading','default','TurnTorqueScalar');
  for (const field of ['FootBrakeForce','TailBrakeForce']) scale('brakes','physics_brakes','default',field);
  for (const mode of ['default','easy','normal','hardcore']) {
    for (const field of ['MaxPushDVStart','MaxPushDVEnd']) scale('power','physics_mode',mode,field);
    scale('rails','physics_mode',mode,'GrindLockDist');
    for (const field of ['JumpMinHeight','JumpMaxHeight']) scale('pop','physics_mode',mode,field);
    scale('spin','physics_mode',mode,'MaxAutoBodySpinSpeed');
    scale('pump','physics_mode',mode,'PumpEffectFactor');
  }
  return {hash:core.hash, changes};
}

export function unpackEngine(manifest) {
  const parts=['00','01','02','03'].map(n=>
    readFileSync(new URL('../../engine/web-runtime/skate3rust.wasm.gz.'+n,import.meta.url)));
  const wasm=gunzipSync(Buffer.concat(parts));
  const hash=createHash('sha256').update(wasm).digest('hex').slice(0,16);
  if (hash!==manifest.hash || wasm.length!==manifest.size) throw Error('Web engine does not match pack.json');
  return wasm;
}

export function prepareRuntime(out, pack) {
  writeFileSync(join(out,'skate3rust_bg.wasm'),unpackEngine(pack.engine));
  const source = join(out,'skate3rust.js');
  const glue = bindGameClock(readFileSync(source,'utf8'));
  const parts = pack.core.parts.map(file => readFileSync(join(out,file)));
  const core = parts.length === 1 ? parts[0] : Buffer.concat(parts);
  pack.tuning = buildTuning(core, pack.core);
  const [offset, json] = findAsset(core,'/private/teleports.json');
  pack.travel = {offset, size:json.length, hash:pack.core.hash};
  writeFileSync(source,glue);
}
