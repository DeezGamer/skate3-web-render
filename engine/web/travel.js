// Only catalog starts or ground-checked workshop ramps may be selected.
// A URL can pick one by ID, never supply coordinates or write arbitrary data.
export const destinations = map => map?.spots || (map?.lines || []).flatMap(line =>
  line.stops ? line.stops.map(({id,label,start})=>({id,label:line.title+' · '+label,start})) : [
  {id:line.id, label:line.title+' · Top', start:line.upper.start},
  {id:line.id+'-mid', label:line.title+' · Midpoint', start:line.lower.start},
]);

export function lineURL(href, map, id) {
  if (!destinations(map).some(stop=>stop.id===id)) throw Error(map?.spots?'Unknown spot':'Unknown jump line');
  const url=new URL(href);
  for (const name of ['local','smap','mapurl','args','teleport','show','line','spot']) url.searchParams.delete(name);
  if(map.custom) {
    url.searchParams.delete('map');
    url.searchParams.set('local','maker_'+map.custom);
  } else url.searchParams.set('map',map.name);
  url.searchParams.set(map.spots?'spot':'line',id);
  return url.href;
}

// The loader hands us a fresh session copy after caching. Only the four
// spawn floats in a matching SKATE14 header change. The geometry, map name,
// room identity, cached bytes and all other parks stay exactly as built.
export function setLineStart(map,bytes,id) {
  const stops=destinations(map);
  if (!stops.length) return null;
  const chosen=stops.find(stop=>stop.id===id) || stops[0];
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const decode=new TextDecoder();
  const offset=16+view.getUint32(12,true);
  if (bytes.length!==map.size || offset+16>bytes.length ||
      decode.decode(bytes.subarray(0,8))!=='SKATE14\0' ||
      view.getUint32(8,true)!==0x12345678 ||
      decode.decode(bytes.subarray(16,offset))!==map.name ||
      chosen.start.length!==4 || !chosen.start.every(Number.isFinite) ||
      !stops[0].start.every((v,i)=>view.getFloat32(offset+4*i,true)===Math.fround(v))) {
    throw Error('The start does not match this park. Reload the park list.');
  }
  chosen.start.forEach((v,i)=>view.setFloat32(offset+4*i,v,true));
  return chosen;
}

// Feed the same starts to the engine's own Teleport menu for in-place
// travel. Whitespace in the JSON asset provides enough space to preserve
// every existing destination and keep all SKPK1 offsets and lengths fixed.
export function addTravelStops(pack,core,map) {
  const stops=destinations(map);
  if (!stops.length) return false;
  const {offset,size,hash}=pack.travel || {};
  if (hash!==pack.core.hash || core.length!==pack.core.size ||
      !Number.isSafeInteger(offset) || offset<8 || !Number.isSafeInteger(size) ||
      size<1 || offset+size>core.length) return false;
  const view=new DataView(core.buffer,core.byteOffset,core.byteLength);
  const decoder=new TextDecoder(),file='assets/private/teleports.json';
  if (view.getBigUint64(offset-8,true)!==BigInt(size) ||
      decoder.decode(core.subarray(offset-8-file.length,offset-8))!==file) return false;
  const bytes=core.subarray(offset,offset+size);
  const catalog=JSON.parse(decoder.decode(bytes));
  if (catalog.version!==1 || !Array.isArray(catalog.destinations)) return false;
  for (const {id,label,start} of stops) {
    if (start.length!==4 || !start.every(Number.isFinite)) return false;
    const [x,y,z,heading]=start,c=Math.cos(heading),s=Math.sin(heading);
    // Engine destinations use ground elevation, while the .skate header
    // carries the skater's spawn point 48 cm above the deck.
    catalog.destinations.push({
      id:map.name+'_'+id, name:label, map:map.name,
      matrix:[[c,0,-s,0],[0,1,0,0],[s,0,c,0],[x,y-.48,z,1]],
    });
  }
  if(new Set(catalog.destinations.map(d=>d.id)).size!==catalog.destinations.length)return false;
  const compact=new TextEncoder().encode(JSON.stringify(catalog));
  if (compact.length>bytes.length)return false;
  bytes.set(compact);
  bytes.fill(32,compact.length);
  return true;
}
