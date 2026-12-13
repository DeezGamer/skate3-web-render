import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {deflateSync} from 'node:zlib';
import {generateLine,styles} from '../../docs/line-builder.js';
import {launchPoint,lotOf,validatePark,piece,buildProject,spawnCheck,limit,fit} from '../../docs/park-model.js';
import {extras} from '../../docs/park-extra.js';
import {within} from '../../docs/park-edit.js';
import {workshopMap,workshopStops} from '../../docs/workshop-stops.js';
import {setLineStart,lineURL,addTravelStops} from '../../docs/travel.js';
import {readCollision} from './collision-test-helper.mjs';

test('line generator creates repeatable editable layouts on a 1.2 km lot',()=>{
  for(const style of Object.keys(styles))for(let lanes=1;lanes<=4;lanes++) {
    const options={style,lanes,seed:381+lanes,height:lanes===4?50:12};
    const park=generateLine(options),lot=lotOf(park);
    assert.deepEqual(lot,{x:210,z:600});
    assert.deepEqual(park,generateLine(options));
    assert.deepEqual(park,validatePark(JSON.parse(JSON.stringify(park))));
    assert.notDeepEqual(park.pieces,generateLine({...options,seed:9988}).pieces);
    assert.ok(park.pieces.length<=limit && within(park.pieces,lot));
    assert.equal(park.pieces.filter(o=>o.kind==='cascade').length,lanes);
    const start=spawnCheck(park);
    assert.ok(start.ok&&Math.abs(start.y-options.height)<.001);
    assert.ok(workshopStops(park).length>=lanes);
  }
  for(const bad of [{seed:0},{height:60},{style:'__proto__'},{lanes:5},{lanes:1.4}])
    assert.throws(()=>generateLine(bad));
});

test('secondary starts survive URL selection, session packing and the binary map codec',()=>{
  const project=generateLine({style:'air',lanes:4,seed:47,height:50});
  const p=buildProject(project),id='cba123456789aff0';
  p.name='Workshop_'+id;
  const raw=Buffer.from(p.encode(deflateSync));
  const map=workshopMap(project,id,p.name,raw.length);
  assert.equal(map.spots.length,4);
  const root=process.env.PARK_PACK_DIR||'docs';
  const pack=JSON.parse(readFileSync(join(root,'pack.json')));
  const core=Buffer.concat(pack.core.parts.map(path=>readFileSync(join(root,path))));
  assert.ok(addTravelStops(pack,core,map));
  const floor=readCollision(raw);
  for(const stop of map.spots) {
    const url=new URL(lineURL('https://example.org/?map=Old&line=z&playMods=time',map,stop.id));
    assert.deepEqual(Object.fromEntries(url.searchParams),{playMods:'time',local:'maker_'+id,spot:stop.id});
    assert.equal(setLineStart(map,Buffer.from(raw),stop.id).id,stop.id);
    const [x,y,z]=stop.start;
    for(const dx of [-1,0,1])for(const dz of [-2,0,3])assert.ok(Math.abs(floor(x+dx,z+dz)+.48-y)<.001);
    let prev=y-.48;
    for(let d=z;d<=-358;d+=.5) {
      const now=floor(x,d);
      assert.ok(Math.abs(now-prev)<.61,'Double jump discontinuity at '+d);
      prev=now;
    }
  }
});

test('maker offers only clear additional starts and caps the travel roster',()=>{
  const park=generateLine({lanes:2,style:'air'});
  const other=park.pieces.filter(o=>o.kind==='cascade')[1];
  const at=launchPoint(other,lotOf(park));
  assert.equal(workshopStops(park).length,2);
  park.pieces.push({...piece('rail',at.x,at.z),lift:other.h});
  assert.equal(workshopStops(park).length,1);
  assert.equal(workshopMap(park,'test','X',123),null);
  park.pieces=[];
  for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)park.pieces.push(piece('drop',40*i,80*j));
  assert.equal(workshopStops(park).length,12);
  assert.equal(workshopStops(park)[0].id,'flag');
});

test('extra pieces stay inside both old and large boundaries after rotation',()=>{
  assert.equal(Object.keys(extras).length,6);
  for(const [kind,def] of Object.entries(extras))for(const lot of [{x:60,z:100},{x:210,z:600}]) {
    const module=fit(piece(kind,-890,923,45,'fire',def[3]),lot);
    assert.ok(within([module],lot),kind);
    if(kind==='cascade')assert.ok(module.h<=module.l*.235+.001);
  }
});
