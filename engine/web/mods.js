const key = 'skate-physics-v1';
const names = ['gravity', 'power', 'rails'];
const params = new URLSearchParams(location.search);
export const online = !!params.get('room');
export const inPark = ['map','smap','mapurl','local'].some(name => params.has(name));

function preferences() {
  let stored = params.get('playMods');
  if (stored === null) {
    try { stored = localStorage.getItem(key); } catch { /* storage disabled */ }
  }
  return names.filter(name => stored?.split(',').includes(name));
}

export let selected = online ? [] : preferences();

export function saveMods(mods) {
  if (online) return;
  selected = names.filter(name => mods.includes(name));
  const value = selected.join(',');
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

// The loader hands us a fresh Uint8Array after Cache Storage has taken its
// own snapshot. Validate every field before writing to the session copy.
export function tuneSession(bytes, pack) {
  if (online || !selected.length) return;
  const {tuning, core} = pack;
  if (!tuning || tuning.hash !== core.hash || bytes.length !== core.size) {
    throw Error('Mod settings do not match the loaded engine');
  }
  const pending = [];
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  for (const name of selected) {
    const entries = tuning.changes[name];
    if (!entries?.length) throw Error('Missing settings for ' + name);
    for (const [at, before, after] of entries) {
      if (!Number.isSafeInteger(at) || at < 0 || at+8 > bytes.length ||
          !/^[0-9A-F]{8}$/.test(after) || decoder.decode(bytes.subarray(at,at+8)) !== before) {
        throw Error('Unexpected physics data for ' + name);
      }
      pending.push([at, encoder.encode(after)]);
    }
  }
  for (const [at, value] of pending) bytes.set(value, at);
}
