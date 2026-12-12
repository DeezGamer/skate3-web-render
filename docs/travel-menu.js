import { mapTitle } from './map-art.js';
import { lineURL } from './travel.js?v=lines1';

export const travelMenu=document.getElementById('travel-menu');
const parks=document.getElementById('travel-parks');
const list=document.getElementById('travel-lines');
const overview=document.getElementById('travel-overview');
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
    const current=map.name===globalThis.SKATE_MAP_NAME && globalThis.SKATE_LINE?.id===id;
    button.setAttribute('aria-label',line.title+' from '+position.toLowerCase()+' · '+n+' jumps');
    button.title='Start on '+(i?line.lower.style:line.upper.style).toLowerCase()+' terrain';
    button.querySelector('span').textContent=n+' jumps';
    if(current) {
      button.setAttribute('aria-current','true');
      button.title='Restart from here';
    }
    button.addEventListener('click',()=>{
      const href=lineURL(location.href,map,id);
      if(href===location.href)location.reload();
      else location.assign(href);
    });
  });
  return row;
}

export function pickLine(maps,current,paused=false) {
  const catalog=maps.filter(map=>map.lines?.length);
  if(!catalog.length || travelMenu.open)return;
  document.getElementById('travel-kicker').textContent=paused?'Teleport':'Park select';
  function select(map) {
    for(const b of parks.children)b.setAttribute('aria-pressed',String(b.dataset.name===map.name));
    document.getElementById('travel-name').textContent=mapTitle(map.name);
    document.getElementById('travel-details').textContent=map.tagline;
    overview.style.backgroundImage='linear-gradient(90deg,#061829f2,#061829af 42%,#06182915),url("'+map.preview+'")';
    list.replaceChildren(...map.lines.map((line,i)=>lineRow(map,line,i)));
    const instant=paused && map.name===globalThis.SKATE_MAP_NAME && globalThis.SKATE_NATIVE_TRAVEL;
    tip.textContent=paused
      ? 'Picking a start reloads the park with saved mods. R returns you there.'+
        (instant?' For instant travel here, resume and press Enter → Teleport.':'')
      : 'Choose Top for the full run or Midpoint for the lower jumps. Press P while skating to switch lines.';
  }
  parks.replaceChildren(...catalog.map(map=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=mapTitle(map.name);
    button.dataset.name=map.name;
    button.addEventListener('click',()=>select(map));
    return button;
  }));
  select(catalog.find(map=>map.name===current) || catalog[0]);
  travelMenu.showModal();
  travelMenu.scrollTop=0;
  parks.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
