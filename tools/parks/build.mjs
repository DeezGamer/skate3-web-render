// Run from the repository root after preparing the normal web pack.
// The build only touches the publish directory. No changes to core.pack.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { summitRun, riverpipe, switchyard } from './courses.mjs';
import { canyonRush, neonBasin, skylineGap, snakeRun } from './expansion.mjs';
import { cloudbreaker, glacierRun, tidalLoop, voltageCity } from './mega.mjs';
import { emberCrater, hangarEleven, marketSteps, orbitStation } from './bonus.mjs';
import { dragonPeaks, sunsetKeys, rocketWorks, prismFalls } from './districts.mjs';
import { crownMegaPark, civicSquare, freightHarbor, mirageResort } from './roam.mjs';
import { firelineRidge, atlasMegaPark, neonDivide } from './endurance.mjs';
import { sunstoneMesa } from './mesa.mjs';
import { skybreakCoast } from './coast.mjs';
import { presets, makePreset } from '../../docs/park-presets.js';
import { buildProject, lotOf } from '../../docs/park-model.js';
import { deflateSync } from 'node:zlib';
import { prepareRuntime } from './runtime.mjs';
import { featureScene, preview } from './preview.mjs';

const out = process.argv[2] || 'docs';
const manifest = join(out, 'pack.json');
const pack = JSON.parse(readFileSync(manifest, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const exportMap = (name, bytes, tagline, scene, fresh = false) => {
  const key = hash(bytes).slice(0,16);
  const file = 'maps/'+name+'.'+key+'.skate';
  const item = {name, size:bytes.length, parts:[file], hash:key, tagline};
  writeFileSync(join(out,file),bytes);
  if(scene) {
    const shot = preview(name,scene);
    item.preview = 'images/'+name+'.'+hash(shot).slice(0,10)+'.png';
    writeFileSync(join(out,item.preview),shot);
    if (fresh) item.newPark = true;
    if (scene.districts) item.districts=scene.districts;
    if (scene.remix) {
      item.remix=true;
      writeFileSync(join(out,'images',name+'-template.png'),shot);
    }
    if (scene.marathon) item.marathon=scene.marathon;
    if (scene.lines) item.lines=scene.lines;
    if (scene.spots) {
      const plan=preview(name,scene,true);
      item.overview='images/'+name+'.'+hash(plan).slice(0,10)+'.png';
      item.bounds=scene.bounds;
      item.spots=scene.spots;
      writeFileSync(join(out,item.overview),plan);
    }
  }
  const i=pack.maps.findIndex(m=>m.name===name);
  if(i>=0)pack.maps[i]=item;
  else pack.maps.push(item);
  console.log('Park',name,key,bytes.length);
};

mkdirSync(join(out,'images'),{recursive:true});
prepareRuntime(out,pack);

// The older clean pack starts over a void. Use the documented stadium floor
// locator, facing down the clear approach. Guard binary offsets by full SHA.
const mega=readFileSync(join(out,'maps','MegaPark.skate'));
if(hash(mega)!=='0c540ff1173e4dec4fd13ca2a19a3b16d71080a05e3c6724b7f1b4194956f3f4') {
  throw Error('Mega Park source changed. Check its spawn before rebuilding.');
}
[230.63,.48,-73.08,-Math.PI/2].forEach((v,i)=>mega.writeFloatLE(v,24+i*4));
exportMap('MegaPark',mega,'Stadium floor · Open approach');

for(const [make,label,fresh] of [
  [summitRun,'18 m roll-in · Double jump · Vert finish'],
  [switchyard,'Six-stair · Handrails · Twin hips'],
  [riverpipe,'Full pipe · Twin halfpipes · Riverside rails'],
  [canyonRush,'30 m drop · Three launches · Desert bridge'],
  [neonBasin,'Night session · Deep bowl · Glowing coping'],
  [skylineGap,'Roof gaps · Bridge grinds · Lower street'],
  [snakeRun,'Banked S-turns · Forest descent · Vert finish'],
  [cloudbreaker,'68 m drop · Triple big air · Balloon valley'],
  [glacierRun,'54 m drop · Downhill halfpipe · Ice gates'],
  [tidalLoop,'46 m drop · 64 m full pipe · Pier jumps'],
  [voltageCity,'50 m drop · Three stair sets · Neon rails'],
  [orbitStation,'Ring halfpipe · Dome transfers · Night session'],
  [emberCrater,'42 m drop · Twin launches · Volcano run'],
  [marketSteps,'Twin stair sets · Handrails · Fountain grinds'],
  [hangarEleven,'Indoor vert · Double coping · Spine transfers'],
  [dragonPeaks,'760 m · 106 m drop · Mountain temples'],
  [sunsetKeys,'840 m · 120 m drop · Island piers'],
  [rocketWorks,'960 m · 138 m drop · Spaceport at dusk'],
  [prismFalls,'880 m · 124 m drop · Forest waterfalls'],
  [crownMegaPark,'52 m drop · Twin towers · Clover bowl · Street plaza'],
  [civicSquare,'Courthouse stairs · Fountain grinds · Skywalk'],
  [freightHarbor,'Container roofs · Crane bridge · Dry dock'],
  [mirageResort,'Palm loop · Two empty pools · Wave boardwalk'],
  [skybreakCoast,'2.4 × 2.4 km · 382 m descent · 25 spots'],
  [firelineRidge,'16 km · Volcanic channels · Four lines and 16 stages',true],
  [atlasMegaPark,'12 km · 1,612 m drop · Four lines and twin side valleys',true],
  [neonDivide,'8 km · 1,100 m drop · Neon halfpipes and rooftop rails',true],
  [sunstoneMesa,'3 × 3 km · Canyon plazas · 25 spots',true],
]) {
  const park=make();
  exportMap(park.name,park.encode(),label,park,fresh);
}

for(const [name,{tagline}] of Object.entries(presets)) {
  const {project,spots}=makePreset(name);
  const park=buildProject(project),{x,z}=lotOf(project);
  Object.assign(park,{name,spots,bounds:[-x,x,-z,z],remix:true});
  exportMap(name,park.encode(bytes=>deflateSync(bytes,{level:9})),tagline,park);
}

// Fetch only the original author's pinned Blender Feature Park, never an
// executable. A changed, truncated, or HTML response cannot be published.
const upstream='https://raw.githubusercontent.com/SK8-ENGINE/SK8-Engine/311cd40e8a8f2c824586e4485f79d8aee8dcde8b/maps/blender_bake_showcase.skate';
const source = process.argv[3] ? readFileSync(process.argv[3]) : execFileSync('curl',
  ['--fail','--silent','--show-error','--retry','2','--max-time','35',upstream],{maxBuffer:1000000});
if(hash(source)!=='f5d4147368f6fbfdd93a730c29a4acf032a5ffbf4604a1349f1c431f783f87bb') {
  throw Error('Incorrect Feature Park version');
}
// Omit the single moving return door. Retain every static object, material,
// rail and light. The browser runtime has no door controller and rejects it.
const feature=Buffer.concat([source.subarray(0,443204),source.subarray(477776)]);
feature.writeUInt32LE(0,256);
feature.writeFloatLE(Math.PI,48); // face the obstacles instead of the perimeter
exportMap('FeaturePark',feature,'Grind lab · 41 rail paths · Surface tests',featureScene(source));
if(pack.maps.length!==new Set(pack.maps.map(m=>m.name)).size)throw Error('Duplicate park');
writeFileSync(manifest,JSON.stringify(pack,null,1)+'\n');
copyFileSync('ATTRIBUTION.md',join(out,'ATTRIBUTION.md'));
