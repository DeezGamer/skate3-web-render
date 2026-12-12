import { mods } from './mod-list.js?v=tune1';

const key = 'skate-physics-v1';
const params = new URLSearchParams(location.search);
export const online = !!params.get('room');
export const inPark = ['map','smap','mapurl','local'].some(name => params.has(name));

export function defaults(preset = {}) {
  return Object.fromEntries(mods.map(({id,start}) =>
    [id, {on: Object.hasOwn(preset,id), value: preset[id] ?? start}]));
}

// Old saves are comma-separated names. Keep the short representation for
// switches at their default strength. A tilde retains a disabled slider.
function encode(settings) {
  return mods.flatMap(({id,start}) => {
    const {on, value} = settings[id];
    if (value === start) return on ? [id] : [];
    return [(on ? '' : '~') + id + ':' + value];
  }).join(',');
}
export function parseMods(text) {
  const settings = defaults();
  for (const part of (text || '').split(',')) {
    const match = /^(~?)([a-z]+)(?::(\d{1,3}))?$/.exec(part);
    if (!match) continue;
    const [,off,id,input] = match;
    const mod = mods.find(item => item.id === id);
    if (!mod) continue;
    const value = input === undefined ? mod.start : Math.round(Number(input) / 5) * 5;
    settings[id] = {on: !off, value: Math.max(mod.min, Math.min(mod.max, value))};
  }
  return settings;
}

function preferences() {
  if (online) return defaults();
  let stored = params.get('playMods');
  if (stored === null) {
    try { stored = localStorage.getItem(key); } catch { /* storage disabled */ }
  }
  return parseMods(stored);
}
export let settings = preferences();

export function saveMods(draft) {
  if (online) return;
  const value = encode(draft);
  settings = parseMods(value);
  const url = new URL(location.href);
  try {
    localStorage.setItem(key, value);
    url.searchParams.delete('playMods');
  } catch {
    // The picker, restart and change-park actions all retain query params.
    url.searchParams.set('playMods', value);
  }
  if (url.href !== location.href) history.replaceState(history.state,'',url);
}

// Integers in the pack are uppercase hex strings encoding big-endian floats.
function scaled(hex, percent) {
  const view = new DataView(new ArrayBuffer(4));
  view.setUint32(0, parseInt(hex,16));
  view.setFloat32(0, view.getFloat32(0) * (percent/100));
  if (!Number.isFinite(view.getFloat32(0))) throw Error('Invalid physics value');
  return view.getUint32(0).toString(16).toUpperCase().padStart(8, '0');
}

// The loader hands us a fresh Uint8Array after Cache Storage has taken its
// own snapshot. Validate every field before writing to the session copy.
export function tuneSession(bytes, pack) {
  const physics = mods.filter(m => !m.live && settings[m.id].on);
  if (online || !physics.length) return;
  const {tuning, core} = pack;
  if (!tuning || tuning.hash !== core.hash || bytes.length !== core.size) {
    throw Error('Mod settings do not match the loaded engine');
  }
  const pending = [];
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  for (const {id} of physics) {
    const entries = tuning.changes[id];
    if (!entries?.length) throw Error('Missing settings for ' + id);
    for (const [at, before] of entries) {
      if (!Number.isSafeInteger(at) || at < 0 || at+8 > bytes.length ||
          !/^[0-9A-F]{8}$/.test(before) || decoder.decode(bytes.subarray(at,at+8)) !== before) {
        throw Error('Unexpected physics data for ' + id);
      }
      pending.push([at, encoder.encode(scaled(before,settings[id].value))]);
    }
  }
  for (const [at, value] of pending) bytes.set(value, at);
}
