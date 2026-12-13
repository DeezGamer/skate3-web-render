import { initBuilder } from './line-builder.js?v=build2';
import { drops } from './workshop-stops.js?v=build2';
import {
  themes,parts,paints,palette,partKeys,limit,piece,fit,gridStep,clamp,launchPoint,
  newPark,validatePark,spawnCheck,readProject,listProjects,saveProject,removeProject,
  newId,validId,skateUrl,buildProject,lots,lotOf
} from './park-model.js?v=build2';
import { createView,drawIcon } from './park-view.js?v=build2';
import { boxOf, within, translate, rotateGroup, copies, magnet, below } from './park-edit.js?v=build2';
import { presets, makePreset } from './park-presets.js?v=build2';

const $=id=>document.getElementById(id);
const canvas=$('world'), camera=createView(canvas), view=camera.view;
const url=new URL(location.href);
let id=url.searchParams.get('id');
let project,selected=-2,brush=null,ghost=null,drag=null,frame=0,flashTimer;
let picks=[],clipboard=[],boxing=false,joint=null,inPark=false,section='all';
let historyBack=[],historyNext=[],editFrom=null,dirty=false;
const partButtons=new Map(),metrics=new Map();
const filePicker=$('file');
const library=$('library');
const item=()=>brush||(selected===-1?project.spawn:project.pieces[selected]);
const snap=v=>gridStep(v,Number($('snap').value));
const tip=text=>{$('tip').textContent=text;};
const state=()=>JSON.stringify({project,selected,picks});
const objects=()=>picks.map(i=>project.pieces[i]);
const lot=()=>lotOf(project);
const confine=o=>fit(o,lot());
function mark(indices=[],fallback=-2) {
  picks=indices;
  selected=picks.at(-1)??fallback;
}
function applyGroup(next) {
  if(!next)return flash('This selection needs more space. Try a larger park size.');
  picks.forEach((i,j)=>Object.assign(project.pieces[i],next[j]));
}

function flash(text) {
  clearTimeout(flashTimer);
  $('message').textContent=text;
  $('message').hidden=false;
  flashTimer=setTimeout(()=>$('message').hidden=true,3000);
}
function draw() {
  if(frame)return;
  frame=requestAnimationFrame(()=>{
    frame=0;
    const start=camera.draw(project,selected,ghost,picks,joint);
    const safety=$('safety');
    safety.classList.toggle('bad',!start.ok);
    safety.textContent=start.ok?'✓ Start is clear · '+Number(start.y.toFixed(1))+' m high':
      'Move Start to flat ground with at least 1 m of clearance.';
    $('play').disabled=!start.ok;
  });
}

function save(manual=false) {
  try {
    saveProject(id,project);
    url.searchParams.delete('template');
    url.searchParams.set('id',id);
    history.replaceState(null,'',url.href);
    document.querySelector('.back').href='./?v=build2&show='+id;
    dirty=false;
    $('saved').textContent='Saved on device';
    if(manual)flash('Saved to My parks');
    return true;
  } catch {
    $('saved').textContent='Could not save';
    flash('Storage is unavailable. Export your project from My parks.');
    return false;
  }
}
function changed(before) {
  if(!before || JSON.stringify(JSON.parse(before).project)===JSON.stringify(project))return;
  historyBack.push(before);
  if(historyBack.length>70) historyBack.shift();
  historyNext=[];
  dirty=true;save();syncUndo();draw();
}
function change(fn) {
  const before=state();
  fn();
  changed(before);
  refresh();
}
function syncUndo() {
  $('undo').disabled=!historyBack.length;
  $('redo').disabled=!historyNext.length;
}
function travel(from,to) {
  if(!from.length)return;
  to.push(state());
  const prior=JSON.parse(from.pop());
  const resized=project.lot!==prior.project.lot;
  project=prior.project;mark(prior.picks,prior.selected);
  brush=ghost=drag=editFrom=joint=null;boxing=false;
  if(resized)camera.fit(project,true);
  dirty=true;save();refresh();
}
function choose(index=-2) {
  brush=ghost=joint=null;boxing=false;
  mark(index>=0?[index]:[],index);refresh();
}
function togglePick(index) {
  brush=ghost=joint=null;boxing=false;
  mark(picks.includes(index)?picks.filter(i=>i!==index):[...picks,index]);refresh();
}
function setBrush(kind) {
  if(brush?.kind===kind){choose();return;}
  if(project.pieces.length>=limit&&kind!=='spawn')return flash('Remove a piece before adding another.');
  mark();ghost=joint=null;boxing=false;
  brush=kind==='spawn'?{...project.spawn}:piece(kind,0,0,0,palette[partKeys.indexOf(kind)%palette.length]);
  refresh();
}
function switchProject(next,nextId=null,isSaved=false) {
  project=next;id=nextId||newId();
  dirty=false;historyBack=[];historyNext=[];editFrom=drag=brush=ghost=null;
  mark(project.pieces.length?[0]:[]);
  boxing=inPark=false;section='all';$('search').value='';joint=null;
  url.searchParams.delete('template');
  if(isSaved) {
    url.searchParams.set('id',id);$('saved').textContent='Saved on device';
  } else {
    url.searchParams.delete('id');$('saved').textContent='Autosave on edit';
  }
  history.replaceState(null,'',url.href);
  document.querySelector('.back').href='./?v=build2'+(isSaved?'&show='+id:'');
  view.turn=34;view.tilt=39;
  camera.fit(project);
  refresh();
  if(library.open)library.close();
  if($('starters').open)$('starters').close();
}

function rotate(delta) {
  const obj=item();
  if(!obj)return;
  change(()=>{
    if(picks.length>1)applyGroup(rotateGroup(objects(),lot(),delta));
    else {obj.yaw+=delta;confine(obj);}
  });
}
function duplicate(source=objects()) {
  if(!source.length)return;
  if(project.pieces.length+source.length>limit)return flash('This park has reached the piece limit.');
  const next=copies(source,lot());
  if(!next)return flash('This selection needs a larger park.');
  change(()=>{
    brush=ghost=joint=null;boxing=false;
    mark(next.map(o=>project.pieces.push(o)-1));
  });
}
function remove() {
  if(picks.length)change(()=>{
    const ids=new Set(picks);
    project.pieces=project.pieces.filter((_,i)=>!ids.has(i));mark();
  });
}
function refresh() {
  const obj=item();
  $('title').value=project.title;$('theme').value=project.theme;
  $('lot').value=project.lot;
  $('lot-label').textContent=lot().x*2+' × '+lot().z*2+' m'+(picks.length>1?'  ·  '+picks.length+' selected':'');
  $('count').textContent=project.pieces.length+' / '+limit;
  $('select').setAttribute('aria-pressed',String(!brush&&!boxing));
  $('marquee').setAttribute('aria-pressed',String(boxing));
  $('focus').disabled=!picks.length;
  canvas.classList.toggle('box',boxing);
  $('spawn').setAttribute('aria-pressed',String(brush?.kind==='spawn'));
  for(const [name,button] of partButtons)button.setAttribute('aria-pressed',String(name===brush?.kind));
  for(const b of $('paint').children)b.setAttribute('aria-pressed',String(b.dataset.color===obj?.color&&objects().every(o=>o.color===obj.color)));
  canvas.classList.toggle('placing',!!brush);
  const isSpawn=obj?.kind==='spawn';
  const name=isSpawn?'Start flag':obj?parts[obj.kind][0]:'Park settings';
  const group=picks.length>1;
  $('object-name').textContent=group?picks.length+' pieces':name;
  $('group-tip').hidden=!group;
  $('metrics').hidden=group;
  $('position').hidden=!!brush;
  if(obj&&!brush) {
    const center=group?boxOf(objects()):obj;
    for(const k of ['x','z'])$('pos-'+k).value=Number(center[k].toFixed(2));
  }
  $('editor').hidden=!obj;
  $('help').hidden=!!obj;
  $('paint').hidden=isSpawn;
  $('set-start').hidden=!!brush||group||!drops.includes(obj?.kind);
  $('stack').hidden=!!brush||group||isSpawn||!obj||below(obj,project.pieces)===null;
  $('delete').parentNode.hidden=isSpawn||!!brush;
  if(obj)for(const [key,{row,number,range}] of metrics) {
    const angle=key==='yaw',lift=key==='lift';
    row.hidden=(isSpawn&&!angle)||(obj.kind==='tunnel'&&key==='h')||(obj.kind==='tree'&&key==='l');
    if(row.hidden)continue;
    const idx=['w','l','h'].indexOf(key);
    for(const input of [range,number]) {
      input.min=angle||lift?0:parts[obj.kind][2][idx];
      input.max=angle?360:lift?36:parts[obj.kind][3][idx];
      input.step=angle ? 1 : (['rail','rainbow','snake','kink'].includes(obj.kind)||lift ? .05 : .1);
      input.value=+obj[key].toFixed(2);
    }
  }
  if(boxing)tip('Drag a box around pieces · Esc cancels');
  else if(brush)tip('Place '+name.toLowerCase()+' · Q/E rotate · Esc cancels');
  else if(group)tip('Drag to move selection · Q/E rotate · F focus');
  else if(isSpawn)tip('Drag Start to move it · Q/E turn the arrow');
  else if(obj)tip('Shift-click to group · Q/E rotate · Right-drag to orbit');
  else tip('Drag to pan · Right-drag to orbit · Scroll to zoom');
  $('orbit').setAttribute('aria-pressed',String(view.tilt!==90));
  $('plan').setAttribute('aria-pressed',String(view.tilt===90));
  updatePalette();syncUndo();draw();
}

const categories={
  ramps:['drop','kicker','table','quarter','spine','bank','hip','mega','volcano','cascade','speedbox'],
  street:['stairs','rail','rainbow','snake','ledge','curve','deck','bench','tree','kink'],
  flow:['half','bowl','bridge','loop','tunnel','rollers','channel','wallride','canyon'],
};
function updatePalette() {
  const query=$('search').value.trim().toLowerCase();
  const matches=kind=>((parts[kind][0]+' '+kind).toLowerCase().includes(query))
    &&(inPark||section==='all'||categories[section].includes(kind));
  $('build-tab').setAttribute('aria-pressed',String(!inPark));
  $('scene-tab').setAttribute('aria-pressed',String(inPark));
  $('parts').hidden=$('categories').hidden=inPark;
  $('scene-list').hidden=!inPark;
  for(const b of $('categories').children)b.setAttribute('aria-pressed',String(b.dataset.section===section));
  let visible=0;
  if(inPark) {
    const list=$('scene-list');
    list.replaceChildren();
    project.pieces.forEach((o,i)=>{
      if(!matches(o.kind))return;
      const b=document.createElement('button'),swatch=document.createElement('b'),n=document.createElement('small');
      swatch.style.setProperty('--tone','#'+paints[o.color]);n.textContent='#'+(i+1);
      b.append(swatch,parts[o.kind][0],n);
      b.setAttribute('aria-pressed',String(picks.includes(i)));
      b.onclick=e=>e.shiftKey?togglePick(i):choose(i);
      list.append(b);visible++;
    });
  } else for(const [key,b] of partButtons) {
    b.hidden=!matches(key);if(!b.hidden)visible++;
  }
  $('empty').hidden=visible>0;
}
$('build-tab').onclick=()=>{inPark=false;updatePalette();};
$('scene-tab').onclick=()=>{inPark=true;brush=ghost=joint=null;boxing=false;refresh();};
$('search').oninput=updatePalette;
for(const b of $('categories').children)b.onclick=()=>{section=b.dataset.section;updatePalette();};
for(const [key,[label]] of Object.entries(parts)) {
  const button=document.createElement('button'),icon=document.createElement('canvas');
  icon.setAttribute('aria-hidden','true');
  button.type='button';button.append(icon,label);button.title='Place '+label.toLowerCase();
  button.addEventListener('click',()=>setBrush(key));
  $('parts').append(button);
  partButtons.set(key,button);
  drawIcon(icon,piece(key,0,0,0,palette[partKeys.indexOf(key)%palette.length]));
}
for(const [key,hex] of Object.entries(paints)) {
  const b=document.createElement('button');
  b.dataset.color=key;b.style.setProperty('--paint','#'+hex);
  b.setAttribute('aria-label','Paint '+key);b.title=key;
  b.onclick=()=>{if(item())change(()=>{for(const o of brush?[brush]:objects())o.color=key;});};
  $('paint').append(b);
}
for(const [k,[name]] of Object.entries(themes))$('theme').add(new Option(name,k));
$('theme').onchange=()=>change(()=>project.theme=$('theme').value);
$('lot').onchange=()=>{
  const size=$('lot').value,d=lots[size];
  if(!within(project.pieces,d)||Math.abs(project.spawn.x)>d.x-3||Math.abs(project.spawn.z)>d.z-3) {
    $('lot').value=project.lot;
    return flash('Move pieces and Start inside the smaller park first.');
  }
  change(()=>{project.lot=size;if(brush)confine(brush);camera.fit(project,true);});
};
for(const k of ['x','z'])$('pos-'+k).onchange=()=>change(()=>{
  const next=$('pos-'+k).valueAsNumber;
  if(!Number.isFinite(next))return;
  if(selected===-1) {project.spawn[k]=next;confine(project.spawn);return;}
  const delta=next-boxOf(objects())[k];
  applyGroup(translate(objects(),lot(),k==='x'?delta:0,k==='z'?delta:0));
});
for(const [key,label] of Object.entries({w:'Width (m)',l:'Length (m)',h:'Height (m)',lift:'Lift (m)',yaw:'Rotation (°)'})) {
  const row=document.createElement('label'),number=document.createElement('input'),range=document.createElement('input');
  number.type='number';range.type='range';
  number.setAttribute('aria-label',label);range.setAttribute('aria-label','Adjust '+label);
  row.append(label,number,range);$('metrics').append(row);
  metrics.set(key,{row,number,range});
  function apply(source) {
    const obj=item();if(!obj||!Number.isFinite(source.valueAsNumber))return;
    obj[key]=source.valueAsNumber;confine(obj);
    if(source===range)number.value=+obj[key].toFixed(2);
    draw();
  }
  range.oninput=()=>{editFrom??=state();apply(range);};
  range.onchange=()=>{changed(editFrom);editFrom=null;refresh();};
  number.onchange=()=>change(()=>apply(number));
}
$('title').onchange=()=>change(()=>project.title=$('title').value.trim()||'Untitled park');
$('select').onclick=()=>choose();
$('spawn').onclick=()=>setBrush('spawn');
$('undo').onclick=()=>travel(historyBack,historyNext);
$('redo').onclick=()=>travel(historyNext,historyBack);
$('ccw').onclick=()=>rotate(-15);
$('cw').onclick=()=>rotate(15);
$('duplicate').onclick=()=>duplicate();
$('delete').onclick=remove;
$('set-start').onclick=()=>change(()=>{
  project.spawn=launchPoint(item(),lot());
  mark([],-1);
});
$('stack').onclick=()=>change(()=>{
  const h=below(item(),project.pieces);if(h!==null)item().lift=h;
});
$('marquee').onclick=()=>{boxing=!boxing;brush=ghost=joint=null;refresh();};
$('focus').onclick=()=>{if(picks.length){camera.fit(project,false,picks);draw();}};
$('plan').onclick=()=>{view.turn=0;view.tilt=90;camera.fit(project);refresh();};
$('orbit').onclick=()=>{view.turn=34;view.tilt=39;camera.fit(project);refresh();};
$('fit').onclick=()=>{camera.fit(project,true);draw();};
$('plus').onclick=()=>{camera.zoom(1.3);draw();};
$('minus').onclick=()=>{camera.zoom(1/1.3);draw();};
$('left').onclick=()=>{view.turn-=30;draw();};
$('right').onclick=()=>{view.turn+=30;draw();};
$('save').onclick=()=>save(true);
$('play').onclick=()=>{
  if(!spawnCheck(project).ok)return flash('Move the start flag to level ground.');
  if(save())location.assign(skateUrl(id));
};
$('shortcuts').onclick=()=>$('guide').showModal();
for(const b of document.querySelectorAll('.close'))b.onclick=()=>b.closest('dialog').close();

function spot(event) {
  const r=canvas.getBoundingClientRect();
  const x=event.clientX-r.left,y=event.clientY-r.top;
  const [a,b]=camera.floor(x,y);
  return {x,y,a,b};
}
function snapJoint(target,alt=false) {
  joint=null;
  if(!alt&&$('magnet').checked&&target.kind!=='spawn') {
    joint=magnet(target,project.pieces,lot(),clamp(11/view.zoom,.25,2));
    if(joint){target.x+=joint.dx;target.z+=joint.dz;}
  }
  return target;
}
function place(target,pos,alt=false) {
  target.x=snap(pos.a);target.z=snap(pos.b);
  return snapJoint(confine(target),alt);
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  if(drag||!e.isPrimary)return;
  e.preventDefault();
  canvas.focus({preventScroll:true});
  const pos=spot(e),hit=camera.hit(pos.x,pos.y);
  if(!brush&&!boxing&&e.shiftKey&&e.button===0&&hit>=0) {
    togglePick(hit);return;
  }
  const mode=e.button===2?'orbit':e.button===1?'pan':brush?'place':
    boxing||e.shiftKey?'box':hit>=-1?'move':'pan';
  if(mode==='move'&&!picks.includes(hit))choose(hit);
  const current=item();
  drag={mode,hit,id:e.pointerId,start:pos,x:view.x,z:view.z,turn:view.turn,tilt:view.tilt,
    itemX:current?.x,itemZ:current?.z,before:state(),moved:false,add:e.shiftKey,
    source:mode==='move'?objects().map(o=>({...o})):[]};
  if(mode==='place')ghost=place(brush,pos,e.altKey);
  canvas.setPointerCapture(e.pointerId);draw();
};
canvas.onpointermove=e=>{
  const pos=spot(e);
  $('coords').textContent='X '+Number(snap(pos.a).toFixed(2))+'   Z '+Number(snap(pos.b).toFixed(2));
  if(!drag) {
    if(brush){ghost=place(brush,pos,e.altKey);draw();}
    return;
  }
  if(drag.id!==e.pointerId)return;
  const dx=pos.x-drag.start.x,dy=pos.y-drag.start.y;
  if(!drag.moved&&Math.hypot(dx,dy)<3)return;
  drag.moved=true;
  if(drag.mode==='box') {
    const box=$('marquee-box');
    box.hidden=false;
    Object.assign(box.style,{left:Math.min(pos.x,drag.start.x)+'px',top:Math.min(pos.y,drag.start.y)+'px',
      width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'});
    return;
  }
  if(drag.mode==='pan') {
    view.x=drag.x;view.z=drag.z;
    const [a,b]=camera.floor(pos.x,pos.y),d=lot();
    view.x=clamp(drag.x+drag.start.a-a,-d.x-40,d.x+40);
    view.z=clamp(drag.z+drag.start.b-b,-d.z-55,d.z+55);
  } else if(drag.mode==='orbit') {
    view.turn=drag.turn+dx*.37;view.tilt=clamp(drag.tilt-dy*.28,12,90);
  } else if(drag.mode==='move') {
    const x=snap(drag.itemX+pos.a-drag.start.a),z=snap(drag.itemZ+pos.b-drag.start.b);
    if(picks.length>1)applyGroup(translate(drag.source,lot(),x-drag.itemX,z-drag.itemZ));
    else {
      const o=item();o.x=x;o.z=z;snapJoint(confine(o),e.altKey);
    }
  } else if(drag.mode==='place')ghost=place(brush,pos,e.altKey);
  draw();
};
canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;
  if(d.mode==='place') {
    const target={...place(brush,spot(e),e.altKey)};
    if(target.kind==='spawn'){project.spawn=target;mark([],-1);brush=null;}
    else {
      const index=project.pieces.push(target)-1;
      if(!$('stamp').checked||project.pieces.length>=limit){mark([index]);brush=null;}
    }
    ghost=null;changed(d.before);
  } else if(d.mode==='box') {
    const found=d.moved?camera.inBox(d.start,spot(e)):d.hit>=0?[d.hit]:[];
    mark([...new Set([...(d.add?picks:[]),...found])]);
    boxing=false;$('marquee-box').hidden=true;
  } else if(d.mode==='move')changed(d.before);
  else if(d.mode==='pan'&&!d.moved&&d.hit===-2&&!brush)mark();
  joint=null;refresh();
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.mode==='move')project=JSON.parse(drag.before).project;
  $('marquee-box').hidden=true;drag=ghost=joint=null;refresh();
};
canvas.onpointerleave=()=>{if(!drag){ghost=joint=null;$('coords').textContent='';draw();}};
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  const pos=spot(e);
  camera.zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0028),pos.x,pos.y);
  if(brush)ghost=place(brush,spot(e),e.altKey);
  draw();
},{passive:false});

document.addEventListener('keydown',e=>{
  if(drag||e.target.matches('input,select,textarea')||document.querySelector('dialog[open]'))return;
  const ctrl=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
  const arrow={arrowup:[0,1],arrowdown:[0,-1],arrowleft:[-1,0],arrowright:[1,0]}[key];
  if(ctrl&&(key==='z'||key==='y')) {
    e.preventDefault();
    if(key==='y'||e.shiftKey)travel(historyNext,historyBack);else travel(historyBack,historyNext);
  } else if(ctrl&&key==='s'){e.preventDefault();save(true);}
  else if(ctrl&&key==='d'){e.preventDefault();duplicate();}
  else if(ctrl&&key==='a') {
    e.preventDefault();brush=ghost=joint=null;boxing=false;
    mark(project.pieces.map((_,i)=>i));refresh();
  }
  else if(ctrl&&key==='c'&&picks.length) {
    e.preventDefault();clipboard=objects().map(o=>({...o}));
    flash('Copied '+clipboard.length+(clipboard.length===1?' piece':' pieces'));
  }
  else if(ctrl&&key==='v'&&clipboard.length){e.preventDefault();duplicate(clipboard);}
  else if(!ctrl&&!e.altKey){
    if(key==='escape')choose();
    else if(key==='b')$('marquee').click();
    else if(key==='f')$('focus').click();
    else if(key==='q'||key==='e'||key==='r')rotate(key==='q'?-15:key==='r'?90:15);
    else if(key==='delete'||key==='backspace'){e.preventDefault();remove();}
    else if(arrow&&item()&&!brush) {
      e.preventDefault();
      const step=Math.max(.1,Number($('snap').value))*(e.shiftKey?5:1);
      change(()=>{
        if(picks.length)applyGroup(translate(objects(),lot(),step*arrow[0],step*arrow[1]));
        else {const o=item();o.x+=step*arrow[0];o.z+=step*arrow[1];confine(o);}
      });
    }
  }
});

function showFiles() {
  $('file-note').textContent='';$('files').replaceChildren();
  for(const entry of listProjects()) {
    const row=document.createElement('div'),open=document.createElement('button'),del=document.createElement('button');
    const meta=document.createElement('small');
    row.className='file';
    meta.textContent=themes[entry.theme][0]+' · '+entry.count+' pieces'+(entry.id===id?' · Current':'');
    open.append(entry.title,meta);
    open.onclick=()=>{
      try {switchProject(readProject(entry.id),entry.id,true);}
      catch(e){$('file-note').textContent=e.message;}
    };
    del.textContent='Delete';del.className='danger';del.setAttribute('aria-label','Delete '+entry.title);
    del.onclick=()=>{
      if(!confirm('Delete “'+entry.title+'” from this browser?'))return;
      removeProject(entry.id);
      if(entry.id===id)switchProject(newPark(false));else showFiles();
    };
    row.append(open,del);$('files').append(row);
  }
  if(!$('files').childElementCount) {
    const p=document.createElement('p');
    p.textContent='No saved parks yet. Changes save automatically.';$('files').append(p);
  }
}
initBuilder({camera:createView,open:generated=>{
  if(dirty&&!save())return false;
  switchProject(generated);
  view.turn=-67;
  view.tilt=31;
  camera.fit(project);
  if(save())flash('Line park saved · Select any piece to edit it');
  return true;
}});
function openTemplate(key) {
  if(dirty&&!save())return;
  const {project:copy}=makePreset(key);
  copy.title+=' remix';
  switchProject(copy);
  url.searchParams.set('template',key);
  history.replaceState(null,'',url.href);
  flash('Editing a copy · Your changes save to My parks');
}
for(const [key,preset] of Object.entries(presets)) {
  const tile=document.createElement('button'),img=document.createElement('img');
  const label=document.createElement('strong'),desc=document.createElement('small');
  img.alt='';img.src='./images/'+key+'-template.png?v=build2';img.loading='lazy';
  label.textContent=preset.title;desc.textContent=preset.tagline;
  tile.append(img,label,desc);tile.onclick=()=>openTemplate(key);
  $('starter-grid').append(tile);
}
$('templates').onclick=()=>$('starters').showModal();
$('projects').onclick=()=>{showFiles();library.showModal();};
$('empty-park').onclick=()=>switchProject(newPark(false));
$('breakwater').onclick=()=>switchProject(newPark());
$('blank').onclick=()=>switchProject(newPark(false));
$('starter').onclick=()=>switchProject(newPark());
function download(payload,extension) {
  const link=document.createElement('a');link.href=URL.createObjectURL(payload);
  link.download=(project.title.replace(/[^a-z0-9_-]+/gi,'-')||'MyPark')+extension;
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
$('download').onclick=()=>{
  download(new Blob([JSON.stringify(validatePark(project),null,2)],{type:'application/json'}),'.park.json');
  $('file-note').textContent='Exported a copy of this park.';
};
$('export-skate').onclick=()=>{
  try {
    download(new Blob([buildProject(project).encode()],{type:'application/octet-stream'}),'.skate');
    $('file-note').textContent='Open the .skate file from the park list to play it.';
  } catch(err){$('file-note').textContent=err.message;}
};
$('upload').onclick=()=>filePicker.click();
filePicker.onchange=async()=>{
  const file=filePicker.files[0];filePicker.value='';
  if(!file)return;
  try {
    if(file.size>512000)throw Error('Project files must be smaller than 512 KB.');
    const imported=validatePark(JSON.parse(await file.text()));
    switchProject(imported);save(true);
  } catch (err) {
    $('file-note').textContent=err instanceof SyntaxError?'Choose a .park.json project file.':err.message;
  }
};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true;}});
new ResizeObserver(()=>draw()).observe(canvas);
try {
  const template=url.searchParams.get('template');
  if(template&&Object.hasOwn(presets,template))openTemplate(template);
  else if(validId(id))switchProject(readProject(id),id,true);
  else {
    const latest=listProjects()[0];
    if(latest)switchProject(readProject(latest.id),latest.id,true);
    else switchProject(newPark());
  }
} catch(err) {switchProject(newPark());flash(err.message);}
