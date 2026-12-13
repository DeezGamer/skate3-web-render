import { recordVisit } from './park-finder.js?v=ride1';
import { RideBook, clockText, distanceText, speedText, courseFor, locate, rideSample, mapPoint } from './ride-stats.js?v=ride1';
import { destinations, lineURL } from './travel.js?v=build2';
import { settings, online } from './mods.js?v=tune1';
import { gameClock } from './game-clock.js?v=tune1';
import { mapTitle } from './map-art.js';

const $=id=>document.getElementById(id);
const storage={
  read(key) { try {return JSON.parse(localStorage.getItem('skate-'+key));} catch {return null;} },
  write(key,value) { try { localStorage.setItem('skate-'+key,JSON.stringify(value)); } catch { /* session-only */ } },
};
const deltaText=d=>d===null?'':(d>0?'+':d<0?'−':'')+Math.abs(d).toFixed(1)+' s';
const put=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};
const pin=(el,bounds,x,z)=>{
  const [left,top]=mapPoint(bounds,x,z);
  el.style.left=left+'%';
  el.style.top=top+'%';
};

export function rideControls({showNotice,closeMenu,focusGame}) {
  let api,map,latest,serial,lastSpot,recordKey;
  let miles=storage.read('mph')===true,hidden=storage.read('hide-ride')===true;
  const book=new RideBook();
  const hud=$('ride-hud');
  const records=new Map();
  const goals=new Set();
  const stops=()=>destinations(map);
  const messages={
    saved:'Marker saved · G to return',unsafe:'Find clear, level ground to save a marker.',
    retry:'Back at your marker',missing:'Press M on level ground to save a marker first.',
    blocked:'Finish your current action and try again.',travel:'Free skate · R returns to your selected start',
  };
  function arm() {
    const stop=globalThis.SKATE_LINE;
    const route=courseFor(map,stop);
    const mods=globalThis.SKATE_MOD_WARNING?'stock':Object.entries(settings).filter(([key,item])=>
      item.on&&!['color','time'].includes(key)).map(([k,v])=>k+v.value).join('-')||'stock';
    recordKey=['record',map?.hash,stop?.id,mods,online?'room':'solo'].join('-');
    book.reset(route,records.get(recordKey)||storage.read(recordKey));
    latest=null;
    lastSpot=null;
    $('ride-meter').hidden=!route;
    $('ride-hud').style.setProperty('--ride-color',route?'#'+route.color:'#9af4da');
    put('ride-label',route?.title||stop?.label||globalThis.SKATE_CUSTOM?.title||mapTitle(globalThis.SKATE_MAP_NAME||'FreeSkate'));
    put('ride-note',route?'Roll forward to start':'M  Save marker    G  Return');
    $('ride-fill').style.width='0%';
    $('next-drop').hidden=!map?.lines;
  }
  function request(kind) {
    if(!api)return;
    if(kind==='hud') {
      hidden=!hidden;
      storage.write('hide-ride',hidden);
      hud.hidden=hidden||!!latest?.blocked;
      put('toggle-hud',hidden?'Show HUD · H':'Hide HUD · H');
      return;
    }
    if(kind==='units') {
      miles=!miles;
      storage.write('mph',miles);
      refreshPanel();
      return;
    }
    if(kind==='next') {
      const row=map?.lines?.find(l=>(l.stops||[l,{id:l.id+'-mid'}]).some(s=>s.id===globalThis.SKATE_LINE?.id));
      if(!row)return;
      const marks=row.stops||[{id:row.id,start:row.upper.start},{id:row.id+'-mid',start:row.lower.start}];
      const pos=latest?.z??globalThis.SKATE_LINE.start[2];
      const to=marks.find(m=>m.start[2]>pos+12)||marks[0];
      return select(map,to.id);
    }
    closeMenu();
    focusGame();
    if(!api[kind]())showNotice('Return to skating before using a marker.');
  }
  function select(park,id) {
    const href=lineURL(location.href,park,id);
    if(park.name!==map?.name||!api||!globalThis.SKATE_NATIVE_TRAVEL) {
      location.assign(href);
      return;
    }
    closeMenu();
    focusGame();
    // Commit the URL and restart target only after the engine confirms.
    if(!api.pickStart(map.name+'_'+id))showNotice('Travel unavailable. Close the in-game menu and try again.');
  }
  function received(message) {
    if(!message)return;
    if(message==='start') {arm();return;}
    if(message.startsWith('stop:')) {
      const target=stops().find(stop=>'stop:'+map.name+'_'+stop.id===message);
      if(!target)return;
      globalThis.SKATE_LINE=target;
      try { history.replaceState(history.state,'',lineURL(location.href,map,target.id)); } catch {}
      arm();
      showNotice(target.label+' · R returns here');
      return;
    }
    if(message==='travel'||message==='retry') {
      book.interrupt();
      if(book.route)book.mode='practice';
    }
    if(messages[message])showNotice(messages[message]);
  }
  function achievement(id,condition,text) {
    if(!condition||goals.has(id))return;
    goals.add(id);
    showNotice('Goal complete · '+text);
  }
  function update(v) {
    latest=v;
    hud.hidden=hidden||v.blocked;
    const events=book.sample(v);
    if(v.blocked)return;
    for(const e of events) {
      if(e.type==='finish') {
        if(e.record) {
          records.set(recordKey,book.best);
          storage.write(recordKey,book.best);
        }
        showNotice((e.record?'Personal best':'Finished')+' · '+clockText(e.time)+'  '+deltaText(e.delta));
      } else if(e.type==='split'&&book.route.interval>=1000) {
        showNotice(distanceText(e.distance)+' · '+clockText(e.time)+'  '+deltaText(e.delta));
      } else if(e.type==='air'&&e.record)showNotice(e.value.toFixed(1)+' s air · Session best');
      else if(e.type==='grind'&&e.record)showNotice(distanceText(e.value)+' grind · Session best');
    }
    const s=book.stats;
    achievement('air',s.air>=2,'Land 2 seconds of air');
    achievement('rail',s.grind>=20,'Grind 20 metres');
    achievement('ride',s.distance>=1000,'Skate 1 km');
    if(hidden)return;
    put('ride-speed',String(speedText(v.riding?v.speed:0,miles)));
    put('ride-unit',miles?'MPH':'KM/H');
    if(book.route) {
      $('ride-fill').style.width=(book.progress*100).toFixed(2)+'%';
      const remaining=Math.max(0,book.route.finish-v.z);
      if(map?.marathon?.stages) {
        const names=map.marathon.stages;
        const k=Math.min(names.length-1,Math.max(0,Math.floor((v.z+book.route.finish)/1000)));
        put('ride-label',(k+1)+' / '+names.length+' · '+names[k]);
      }
      const prompt={ready:'Ready',practice:'Practice',finished:'Finish'}[book.mode];
      put('ride-value',prompt||clockText(book.elapsed));
      const d=book.delta;
      const note=book.mode==='finished'?clockText(book.elapsed)+'  '+deltaText(d)
        :book.mode==='practice'?'R to start a timed run'
        :distanceText(remaining)+' left'+(d!==null?'  ·  '+deltaText(d):book.best?'  ·  PB '+clockText(book.best.time):'');
      put('ride-note',note);
      $('ride-note').dataset.pace=d===null?'':d>0?'behind':'ahead';
    } else {
      const spot=locate(map?.spots,v.x,v.z);
      if(spot&&spot!==lastSpot) {
        lastSpot=spot;
        put('ride-label',spot.label);
      }
      put('ride-value',distanceText(s.distance));
      put('ride-note',v.marked?'G  Marker · '+distanceText(Math.hypot(v.x-v.mx,v.z-v.mz)):'M  Save marker    G  Return');
    }
    const trick=book.air?(v.t-book.air.t).toFixed(1)+' s  AIR':book.rail?distanceText(book.rail.distance)+'  GRIND':'';
    $('ride-trick').hidden=!trick;
    if(trick)put('ride-trick',trick);
    if(map?.overview) {
      pin($('ride-pointer'),map.bounds,v.x,v.z);
      $('ride-pointer').style.transform='translate(-50%,-50%) rotate('+v.heading+'rad)';
      $('ride-marker').hidden=!v.marked;
      if(v.marked)pin($('ride-marker'),map.bounds,v.mx,v.mz);
    }
  }
  function refreshPanel() {
    if(!api)return;
    const s=book.stats;
    put('stat-distance',distanceText(s.distance));
    put('stat-speed',speedText(s.speed,miles)+(miles?' mph':' km/h'));
    put('stat-air',s.air.toFixed(1)+' s');
    put('stat-rail',distanceText(s.grind));
    put('stat-landed',String(s.landed));
    put('stat-bails',String(s.bails));
    put('ride-units',miles?'Use km/h':'Use mph');
    put('toggle-hud',hidden?'Show HUD · H':'Hide HUD · H');
    put('stat-best',book.route?(book.best?'Best time  '+clockText(book.best.time):'Ride through the finish for a best time'):'Free skate');
    $('retry-marker').disabled=!latest?.marked;
    for(const el of $('ride-goals').children) {
      const done=goals.has(el.dataset.goal);
      el.classList.toggle('earned',done);
      el.firstChild.textContent=done?'✓':'○';
    }
  }
  function tick() {
    if(!api||gameClock.paused||document.hidden)return;
    const event=api.rideEvent();
    if(event)received(event);
    const v=rideSample(api.readRide());
    if(!v)return;
    // Don't arm the watch until the deck arrives at the chosen start.
    if(!latest&&book.route&&Math.abs(v.z-globalThis.SKATE_LINE.start[2])>55&&book.mode==='ready')return;
    update(v);
    if(online&&$('session-menu').open)refreshPanel();
  }
  function start() {
    api=globalThis.SKATE_RIDE;
    if(!api)return;
    recordVisit(globalThis.SKATE_CUSTOM?'Custom_'+globalThis.SKATE_CUSTOM.id:globalThis.SKATE_MAP_NAME);
    map=globalThis.SKATE_TRAVEL_PARKS?.find(m=>m.name===globalThis.SKATE_MAP_NAME);
    $('ride-map').hidden=!map?.overview;
    if(map?.overview)$('ride-image').src=map.overview;
    $('ride-panel').hidden=false;
    arm();
    refreshPanel();
    clearInterval(serial);
    serial=setInterval(tick,80);
  }
  for(const [id,kind] of [['mark-here','markSpot'],['retry-marker','retrySpot'],['ride-units','units'],['toggle-hud','hud'],['next-drop','next']])
    $(id).addEventListener('click',()=>request(kind));
  window.addEventListener('skate-ready',start);
  window.addEventListener('skate-travel',e=>select(e.detail.map,e.detail.id));
  if(globalThis.SKATE_GAME_READY)start();
  return {request,refreshPanel,get location(){return latest;}};
}
