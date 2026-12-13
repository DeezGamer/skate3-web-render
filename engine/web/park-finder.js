import { mapTitle, mapPhoto, mapArtwork } from './map-art.js';
const $=id=>document.getElementById(id);
const legacyMega=new Set(['MegaPark','CrownMegaPark','Cloudbreaker','GlacierRun','TidalLoop','VoltageCity','EmberCrater','SummitRun','CanyonRush']);
const nameOf=m=>m.title||mapTitle(m.name);
const normalize=text=>text.toLowerCase().replace(/[^a-z0-9]/g,'');
const categories=[
  ['all','All'],['mega','Mega parks'],['lines','Jump lines'],['world','Worlds'],
  ['street','Free skate'],['edit','Editable'],['recent','Recent'],['star','★ Favorites'],
];
function loadList(key) {
  try {
    const v=JSON.parse(localStorage.getItem('skate-'+key));
    if(Array.isArray(v))return v.filter(x=>typeof x==='string').slice(0,250);
  } catch {}
  return [];
}
function saveList(key,items) {
  try {localStorage.setItem('skate-'+key,JSON.stringify(items));}catch {}
}
export function recordVisit(name) {
  if(name)saveList('visits',[name,...loadList('visits').filter(n=>n!==name)].slice(0,12));
}

export function finder({maps,current,choose}) {
  const panel=$('park-finder'),open=$('browse-parks'),query=$('find-park'),filters=$('park-filters'),list=$('park-gallery');
  const favorites=new Set(loadList('stars'));
  let filter='all';
  const marks=map=>{
    const types=new Set(['all']);
    if(map.lines)types.add('lines');
    if(map.marathon||legacyMega.has(map.name))types.add('mega');
    if(map.districts)types.add('world');
    else if(!map.lines&&!map.marathon&&!legacyMega.has(map.name))types.add('street');
    if(map.custom||map.remix)types.add('edit');
    if(favorites.has(map.name))types.add('star');
    return types;
  };
  function starButton(button,map) {
    const saved=favorites.has(map.name);
    button.textContent=saved?'★':'☆';
    button.setAttribute('aria-pressed',String(saved));
    const action=(saved?'Unfavorite ':'Favorite ')+nameOf(map);
    button.setAttribute('aria-label',action);
    button.title=action;
  }
  function toggle(button,map) {
    if(favorites.has(map.name))favorites.delete(map.name);else favorites.add(map.name);
    saveList('stars',Array.from(favorites));
    starButton(button,map);
    sync();
    if(filter==='star'&&panel.open) {
      render();
      query.focus();
    }
  }
  function sync() {
    const map=maps()[current()];
    if(map)starButton($('save-park'),map);
    open.disabled=$('save-park').disabled=$('shuffle-park').disabled=!map;
  }
  function select(i) {
    if(panel.open)panel.close();
    choose(i);
    $('start-game').focus({preventScroll:true});
  }
  function render() {
    const recent=loadList('visits'),terms=query.value.split(/\s+/).map(normalize);
    const rows=maps().map((m,i)=>({m,i})).filter(({m})=>{
      if(filter==='recent'?!recent.includes(m.name):!marks(m).has(filter))return false;
      const index=normalize([nameOf(m),m.tagline||'',m.marathon?'mega park':'',
        ...(m.spots||[]).map(s=>[s.label,s.hint,s.district].join(' ')),
        ...(m.lines||[]).map(l=>l.title+' '+l.hint),...(m.marathon?.stages||[])].join(' '));
      return terms.every(t=>index.includes(t));
    });
    if(filter==='recent')rows.sort((a,b)=>recent.indexOf(a.m.name)-recent.indexOf(b.m.name));
    else rows.sort((a,b)=>Number(!!b.m.newPark)-Number(!!a.m.newPark));
    for(const b of filters.children)b.setAttribute('aria-pressed',String(b.dataset.tab===filter));
    $('finder-count').textContent=rows.length+(rows.length===1?' park':' parks');
    $('finder-empty').hidden=rows.length>0;
    $('finder-empty').textContent=query.value?'No match. Try a park, spot or feature name.':filter==='star'?'Select a star to save a favorite.':'Parks you skate will appear here.';
    const cards=rows.map(({m,i})=>{
      const card=$('park-tile').content.firstElementChild.cloneNode(true);
      const thumb=card.querySelector('.tile-photo'),photo=m.preview||mapPhoto(m.name)?.src;
      if(photo) {
        const img=new Image();
        img.alt='';
        img.loading='lazy';
        img.src=photo;
        thumb.append(img);
      } else if(m.custom) {
        thumb.classList.add('tile-custom');
        thumb.textContent=m.count+' pieces';
      } else {
        // Built-in SVGs share their definitions with the carousel. Keep IDs unique.
        thumb.innerHTML=mapArtwork(m.name).replaceAll('sky-','tile-sky-').replaceAll('ground-','tile-ground-');
      }
      const label=m.marathon?m.marathon.km+' KM':m.custom?'MY PARK':m.districts?'WORLD':m.remix?'REMIX':m.lines?'4 LINES':m.newPark?'NEW':'';
      if(label) {
        const tag=document.createElement('span');
        tag.textContent=label;
        thumb.append(tag);
      }
      card.querySelector('strong').textContent=nameOf(m);
      card.querySelector('small').textContent=m.tagline||'Open session';
      const button=card.querySelector('.tile-open'),star=card.querySelector('.tile-star');
      button.setAttribute('aria-current',String(i===current()));
      button.addEventListener('click',()=>select(i));
      starButton(star,m);
      star.addEventListener('click',()=>toggle(star,m));
      return card;
    });
    list.replaceChildren(...cards);
    list.scrollTop=0;
  }
  for(const [tab,name] of categories) {
    const button=document.createElement('button');
    button.type='button';
    button.dataset.tab=tab;
    button.textContent=name;
    button.addEventListener('click',()=>{filter=tab;render();});
    filters.append(button);
  }
  query.addEventListener('input',render);
  query.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing) {
      e.preventDefault();
      list.querySelector('.tile-open')?.click();
    }
  });
  panel.addEventListener('keydown',e=>e.stopPropagation());
  $('close-finder').addEventListener('click',()=>panel.close());
  $('save-park').addEventListener('click',e=>toggle(e.currentTarget,maps()[current()]));
  $('shuffle-park').addEventListener('click',()=>{
    const n=maps().length;
    if(n>1)select((current()+1+Math.floor(Math.random()*(n-1)))%n);
  });
  open.addEventListener('click',()=>{
    if(!maps().length||panel.open)return;
    filter='all';query.value='';
    panel.showModal();
    render();query.focus();
  });
  return {panel,sync};
}
