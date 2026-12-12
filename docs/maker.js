import {
  themes,parts,paints,palette,partKeys,limit,piece,fit,gridStep,clamp,launchPoint,
  newPark,validatePark,spawnCheck,readProject,listProjects,saveProject,removeProject,
  newId,validId,skateUrl
} from './park-model.js?v=maker1';
import { createView,drawIcon } from './park-view.js?v=maker1';

const $=id=>document.getElementById(id);
const canvas=$('world'), camera=createView(canvas), view=camera.view;
const url=new URL(location.href);
let id=url.searchParams.get('id');
let project,selected=-2,brush=null,ghost=null,drag=null,frame=0,flashTimer;
let historyBack=[],historyNext=[],editFrom=null,dirty=false;
const partButtons=new Map(),metrics=new Map();
const filePicker=$('file');
const library=$('library');
const item=()=>brush||(selected===-1?project.spawn:project.pieces[selected]);
const snap=v=>gridStep(v,Number($('snap').value));
const tip=text=>{$('tip').textContent=text;};
const state=()=>JSON.stringify({project,selected});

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
    const start=camera.draw(project,selected,ghost);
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
    url.searchParams.set('id',id);
    history.replaceState(null,'',url.href);
    document.querySelector('.back').href='./?v=maker1&show='+id;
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
  project=prior.project;selected=prior.selected;
  brush=ghost=drag=editFrom=null;
  dirty=true;save();refresh();
}
function choose(index=-2) {
  brush=ghost=null;selected=index;refresh();
}
function setBrush(kind) {
  if(brush?.kind===kind){choose();return;}
  if(project.pieces.length>=limit&&kind!=='spawn')return flash('Remove a piece before adding another.');
  selected=-2;ghost=null;
  brush=kind==='spawn'?{...project.spawn}:piece(kind,0,0,0,palette[partKeys.indexOf(kind)%palette.length]);
  refresh();
}
function switchProject(next,nextId=null,isSaved=false) {
  project=next;id=nextId||newId();
  dirty=false;historyBack=[];historyNext=[];editFrom=drag=brush=ghost=null;
  selected=project.pieces.length?0:-2;
  if(isSaved) {
    url.searchParams.set('id',id);$('saved').textContent='Saved on device';
  } else {
    url.searchParams.delete('id');$('saved').textContent='Autosave on edit';
  }
  history.replaceState(null,'',url.href);
  document.querySelector('.back').href='./?v=maker1'+(isSaved?'&show='+id:'');
  view.turn=34;view.tilt=39;
  camera.fit(project);
  refresh();
  if(library.open)library.close();
}

function rotate(delta) {
  const obj=item();
  if(!obj)return;
  change(()=>{obj.yaw+=delta;fit(obj);});
}
function duplicate() {
  if(selected<0 || brush)return;
  if(project.pieces.length>=limit)return flash('This park has reached the piece limit.');
  change(()=>{
    const o={...item()};
    const spacing=Math.max(2,o.w+1);
    o.x+=o.x<=0?spacing:-spacing;
    selected=project.pieces.push(fit(o))-1;
  });
}
function remove() {
  if(selected>=0&&!brush)change(()=>{project.pieces.splice(selected,1);selected=-2;});
}
function refresh() {
  const obj=item();
  $('title').value=project.title;$('theme').value=project.theme;
  $('count').textContent=project.pieces.length+' / '+limit;
  $('select').setAttribute('aria-pressed',String(!brush));
  $('spawn').setAttribute('aria-pressed',String(brush?.kind==='spawn'));
  for(const [name,button] of partButtons)button.setAttribute('aria-pressed',String(name===brush?.kind));
  for(const b of $('paint').children)b.setAttribute('aria-pressed',String(b.dataset.color===obj?.color));
  canvas.classList.toggle('placing',!!brush);
  const isSpawn=obj?.kind==='spawn';
  const name=isSpawn?'Start flag':obj?parts[obj.kind][0]:'Park settings';
  $('object-name').textContent=name;
  $('editor').hidden=!obj;
  $('help').hidden=!!obj;
  $('paint').hidden=isSpawn;
  $('set-start').hidden=!!brush||!['drop','mega'].includes(obj?.kind);
  $('delete').parentNode.hidden=isSpawn||!!brush;
  if(obj)for(const [key,{row,number,range}] of metrics) {
    const angle=key==='yaw',lift=key==='lift';
    row.hidden=(isSpawn&&!angle)||(obj.kind==='tunnel'&&key==='h');
    if(row.hidden)continue;
    const idx=['w','l','h'].indexOf(key);
    for(const input of [range,number]) {
      input.min=angle||lift?0:parts[obj.kind][2][idx];
      input.max=angle?360:lift?36:parts[obj.kind][3][idx];
      input.step=angle?1:obj.kind==='rail'||lift?.05:.1;
      input.value=+obj[key].toFixed(2);
    }
  }
  if(brush)tip('Click to place '+name.toLowerCase()+' · Q/E rotate · Esc cancels');
  else if(isSpawn)tip('Drag Start to move it · Q/E turn the arrow');
  else if(obj)tip('Drag to move · Q/E rotate · Right-drag to orbit');
  else tip('Drag to pan · Right-drag to orbit · Scroll to zoom');
  $('orbit').setAttribute('aria-pressed',String(view.tilt!==90));
  $('plan').setAttribute('aria-pressed',String(view.tilt===90));
  syncUndo();draw();
}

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
  b.onclick=()=>{if(item())change(()=>{item().color=key;});};
  $('paint').append(b);
}
for(const [k,[name]] of Object.entries(themes))$('theme').add(new Option(name,k));
$('theme').onchange=()=>change(()=>project.theme=$('theme').value);
for(const [key,label] of Object.entries({w:'Width (m)',l:'Length (m)',h:'Height (m)',lift:'Lift (m)',yaw:'Rotation (°)'})) {
  const row=document.createElement('label'),number=document.createElement('input'),range=document.createElement('input');
  number.type='number';range.type='range';
  number.setAttribute('aria-label',label);range.setAttribute('aria-label','Adjust '+label);
  row.append(label,number,range);$('metrics').append(row);
  metrics.set(key,{row,number,range});
  function apply(source) {
    const obj=item();if(!obj||!Number.isFinite(source.valueAsNumber))return;
    obj[key]=source.valueAsNumber;fit(obj);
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
$('duplicate').onclick=duplicate;
$('delete').onclick=remove;
$('set-start').onclick=()=>change(()=>{
  project.spawn=launchPoint(item());
  selected=-1;
});
$('plan').onclick=()=>{view.turn=0;view.tilt=90;camera.fit(project);refresh();};
$('orbit').onclick=()=>{view.turn=34;view.tilt=39;camera.fit(project);refresh();};
$('fit').onclick=()=>{camera.fit(project);draw();};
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
function place(target,pos) {
  target.x=snap(pos.a);target.z=snap(pos.b);
  return fit(target);
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  if(drag||!e.isPrimary)return;
  e.preventDefault();
  canvas.focus({preventScroll:true});
  const pos=spot(e);
  const hit=camera.hit(pos.x,pos.y);
  const mode=e.button===2?'orbit':e.button===1||e.shiftKey?'pan':brush?'place':hit>=-1?'move':'pan';
  if(mode==='move')choose(hit);
  const current=item();
  drag={mode,hit,id:e.pointerId,start:pos,x:view.x,z:view.z,turn:view.turn,tilt:view.tilt,
    itemX:current?.x,itemZ:current?.z,before:state(),moved:false};
  if(mode==='place')ghost=place(brush,pos);
  canvas.setPointerCapture(e.pointerId); draw();
};
canvas.onpointermove=e=>{
  const pos=spot(e);
  $('coords').textContent='X '+Number(snap(pos.a).toFixed(2))+'   Z '+Number(snap(pos.b).toFixed(2));
  if(!drag) {
    if(brush) {ghost=place(brush,pos);draw();}
    return;
  }
  if(drag.id!==e.pointerId)return;
  const dx=pos.x-drag.start.x,dy=pos.y-drag.start.y;
  if(!drag.moved&&Math.hypot(dx,dy)<3)return;
  drag.moved=true;
  if(drag.mode==='pan') {
    view.x=drag.x;view.z=drag.z;
    const [a,b]=camera.floor(pos.x,pos.y);
    view.x=clamp(drag.x+drag.start.a-a,-95,95);
    view.z=clamp(drag.z+drag.start.b-b,-150,150);
  } else if(drag.mode==='orbit') {
    view.turn=drag.turn+dx*.37;view.tilt=clamp(drag.tilt-dy*.28,12,90);
  } else if(drag.mode==='move') {
    const o=item();
    o.x=snap(drag.itemX+pos.a-drag.start.a);
    o.z=snap(drag.itemZ+pos.b-drag.start.b);
    fit(o);
  } else if(drag.mode==='place')ghost=place(brush,pos);
  draw();
};
canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;
  if(d.mode==='place') {
    const target=place(brush,spot(e));
    if(target.kind==='spawn'){project.spawn=target;selected=-1;}
    else selected=project.pieces.push(target)-1;
    ghost=brush=null;changed(d.before);
  } else if(d.mode==='move')changed(d.before);
  else if(d.mode==='pan'&&!d.moved&&d.hit===-2&&!brush)selected=-2;
  refresh();
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(drag.mode==='move')project=JSON.parse(drag.before).project;
  drag=ghost=null;refresh();
};
canvas.onpointerleave=()=>{if(!drag){ghost=null;$('coords').textContent='';draw();}};
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  const pos=spot(e);
  camera.zoom(Math.exp(-clamp(e.deltaY,-200,200)*.0028),pos.x,pos.y);
  if(brush)ghost=place(brush,spot(e));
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
  else if(!ctrl&&!e.altKey){
    if(key==='escape')choose();
    else if(key==='q'||key==='e'||key==='r')rotate(key==='q'?-15:key==='r'?90:15);
    else if(key==='delete'||key==='backspace'){e.preventDefault();remove();}
    else if(arrow&&item()&&!brush) {
      e.preventDefault();
      const step=Math.max(.1,Number($('snap').value))*(e.shiftKey?5:1);
      change(()=>{const o=item();o.x+=step*arrow[0];o.z+=step*arrow[1];fit(o);});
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
$('projects').onclick=()=>{showFiles();library.showModal();};
$('blank').onclick=()=>switchProject(newPark(false));
$('starter').onclick=()=>switchProject(newPark());
$('download').onclick=()=>{
  const payload=new Blob([JSON.stringify(validatePark(project),null,2)],{type:'application/json'});
  const link=document.createElement('a');link.href=URL.createObjectURL(payload);
  link.download=(project.title.replace(/[^a-z0-9_-]+/gi,'-')||'MyPark')+'.park.json';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  $('file-note').textContent='Exported a copy of this park.';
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
  if(validId(id))switchProject(readProject(id),id,true);
  else {
    const latest=listProjects()[0];
    if(latest)switchProject(readProject(latest.id),latest.id,true);
    else switchProject(newPark());
  }
} catch(err) {switchProject(newPark());flash(err.message);}
