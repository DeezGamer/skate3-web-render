import { mapTitle } from './map-art.js';
import { lineURL } from './travel.js?v=roam1';

export const travelMenu=document.getElementById('travel-menu');
const parks=document.getElementById('travel-parks');
const list=document.getElementById('travel-lines');
const overview=document.getElementById('travel-overview');
const modes=document.getElementById('travel-mode');
const districts=document.getElementById('travel-districts');
const category=map=>map.districts?'world':map.spots?'spots':'lines';
const spots=document.getElementById('travel-spots');
const pins=document.getElementById('spot-pins');
const rows=document.getElementById('spot-list');
const tip=document.getElementById('travel-tip');
document.getElementById('travel-back').addEventListener('click',()=>travelMenu.close());
for(const name of ['keydown','keyup'])travelMenu.addEventListener(name,event=>event.stopPropagation());

function drawProfile(svg,profile) {
  const distance=profile.at(-1)[0], height=profile[0][1];
  const points=profile.map(([z,y])=>[3+122*z/distance,39-34*y/height]);
  const plot=points.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' ');
  svg.querySelector('polygon').setAttribute('points','3,41 '+plot+' 125,41');
  svg.querySelector('polyline').setAttribute('points',plot);
  const marker=svg.querySelector('circle');
  marker.setAttribute('cx',64);
  marker.setAttribute('cy',points.find(([x])=>x>=64)[1]);
}

function destinationButton(button,map,id) {
  if(map.name===globalThis.SKATE_MAP_NAME && globalThis.SKATE_LINE?.id===id) {
    button.setAttribute('aria-current','true');
    button.title='Restart from here';
  }
  button.addEventListener('click',()=>{
    const href=lineURL(location.href,map,id);
    if(href===location.href)location.reload();
    else location.assign(href);
  });
}

function lineRow(map,line,index) {
  const row=document.getElementById('line-row').content.firstElementChild.cloneNode(true);
  row.style.setProperty('--accent','#'+line.color);
  row.querySelector('strong').textContent='0'+(index+1)+'  '+line.title;
  row.querySelector('small').textContent=line.hint;
  drawProfile(row.querySelector('svg'),line.profile);
  const count=line.upper.jumps+line.lower.jumps;
  const targets=[[line.id,'Top',count],[line.id+'-mid','Midpoint',line.lower.jumps]];
  row.querySelectorAll('button').forEach((button,i)=>{
    const [id,position,n]=targets[i];
    button.setAttribute('aria-label',line.title+' from '+position.toLowerCase()+' · '+n+' jumps');
    button.title='Start on '+(i?line.lower.style:line.upper.style).toLowerCase()+' terrain';
    button.querySelector('span').textContent=n+' jumps';
    destinationButton(button,map,id);
  });
  return row;
}

function showSpots(map) {
  const [left,right,back,front]=map.bounds;
  const image=spots.querySelector('img');
  image.src=map.overview;
  image.alt='Overhead map of '+mapTitle(map.name);
  pins.replaceChildren();
  rows.replaceChildren();
  districts.replaceChildren();
  function focusDistrict(name) {
    for(const b of districts.children)b.setAttribute('aria-pressed',String(name===b.textContent));
    map.spots.forEach(({district},i)=>{
      rows.children[i].hidden=name!==district;
      pins.children[i].classList.toggle('outside',name!==district);
    });
  }
  for(const [i,{id,label,hint,district,start:[x,,z]}] of map.spots.entries()) {
    const pin=document.createElement('button'),row=document.createElement('button');
    pin.textContent=String(i+1);
    pin.title=label;
    pin.setAttribute('aria-label','Start at '+label);
    pin.style.left=100*(x-left)/(right-left)+'%';
    pin.style.top=100*(front-z)/(front-back)+'%';
    const number=document.createElement('span'),text=document.createElement('strong');
    const detail=document.createElement('small');
    number.textContent=pin.textContent;
    text.textContent=label;
    detail.textContent=hint;
    row.append(number,text,detail);
    if(district) {
      pin.title=district+' · '+label;
      // The entire map remains clickable. Hovering a pin reveals the
      // corresponding local directory without starting a new session.
      pin.addEventListener('pointerenter',()=>focusDistrict(district));
      pin.addEventListener('focus',()=>focusDistrict(district));
    }
    for(const button of [pin,row]) {
      button.type='button';
      destinationButton(button,map,id);
      for(const event of ['pointerenter','pointerleave','focus','blur']) {
        button.addEventListener(event,()=>{
          const on=event==='pointerenter'||event==='focus';
          for(const target of [pin,row])target.classList.toggle('highlight',on);
        });
      }
    }
    pins.append(pin);
    rows.append(row);
  }
  if(map.districts) {
    for(const name of map.districts) {
      const b=document.createElement('button');
      b.type='button';
      b.textContent=name;
      b.addEventListener('click',()=>focusDistrict(name));
      districts.append(b);
    }
    const current=map.name===globalThis.SKATE_MAP_NAME && globalThis.SKATE_LINE?.district;
    focusDistrict(current||map.districts[0]);
  }
}

export function pickDestination(maps,current,paused=false) {
  const catalog=maps.filter(map=>map.spots?.length || map.lines?.length);
  if(!catalog.length || travelMenu.open)return;
  document.getElementById('travel-kicker').textContent=paused?'Teleport':'Park select';
  const initial=catalog.find(map=>map.name===current) || catalog.find(map=>map.spots) || catalog[0];
  const last={};
  function select(map) {
    const free=!!map.spots;
    last[category(map)]=map;
    travelMenu.classList.toggle('world',!!map.districts);
    districts.hidden=!map.districts;
    parks.hidden=!!map.districts;
    for(const b of parks.children)b.setAttribute('aria-pressed',String(b.dataset.name===map.name));
    document.getElementById('travel-name').textContent=mapTitle(map.name);
    document.getElementById('travel-details').textContent=map.tagline;
    overview.style.backgroundImage='linear-gradient(90deg,#061829f2,#061829af 42%,#06182915),url("'+map.preview+'")';
    spots.hidden=!free;
    list.hidden=free;
    if(free)showSpots(map);
    else list.replaceChildren(...map.lines.map((line,i)=>lineRow(map,line,i)));
    const instant=paused && map.name===globalThis.SKATE_MAP_NAME && globalThis.SKATE_NATIVE_TRAVEL;
    tip.textContent=paused
      ? 'Choosing a start reloads the park and saves it for R.'+
        (instant?' For instant travel here, resume and press Enter → Teleport.':'')
      : map.districts?'Start at Skybreak and follow the gold route to the sea. Pick any pin to drop in. P → Teleport opens this map.'
        : free?'Pick a pin or a spot to start skating. Press P → Teleport to switch spots or R to restart.'
        :'Choose Top for the full run or Midpoint for the lower jumps. Press P while skating to switch lines.';
  }
  function switchMode(mode) {
    const group=catalog.filter(map=>category(map)===mode).sort((a,b)=>Number(!!b.newPark)-Number(!!a.newPark));
    for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    document.getElementById('travel-title').textContent=mode==='world'?'World map':mode==='spots'?'Choose a spot':'Choose a jump line';
    parks.replaceChildren(...group.map(map=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=mapTitle(map.name);
      b.dataset.name=map.name;
      b.addEventListener('click',()=>select(map));
      return b;
    }));
    select(last[mode] || (group.includes(initial)?initial:group[0]));
  }
  for(const button of modes.children) {
    const mode=button.dataset.mode;
    button.hidden=!catalog.some(map=>category(map)===mode);
    button.onclick=()=>switchMode(mode);
  }
  switchMode(category(initial));
  travelMenu.showModal();
  travelMenu.scrollTop=0;
  (parks.hidden?districts:parks).querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
