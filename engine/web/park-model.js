import { extras, extraMesh } from './park-extra.js?v=build2';
import { Park } from './park-kit.js?v=maker1';
import { addFeature, addBackdrop } from './park-features.js?v=build2';

export const bounds = {x:60,z:100};
export const lots={classic:bounds, plaza:{x:110,z:120}, xl:{x:155,z:175},mega:{x:210,z:600}};
export const lotOf=park=>lots[park.lot]||bounds;
export const limit = 240;
export const themes = {
  coast:['Seaside',14.8,'a8dcf2','97a4b1','f9bd65','3e677d','56dbc9'],
  night:['Night plaza',20.5,'302a60','4e5678','7f9dbe','292c50','67f4eb'],
  autumn:['Sunset',17.9,'ffc494','ba9e95','e59a57','784c49','ffb266'],
  alpine:['Glacier',10.2,'c8edff','91afc2','e7f6ff','316089','87daff'],
  metro:['Midnight metro',20.2,'232443','394164','7986b2','222646','5bffe2'],
  ridge:['Pine valley',13.3,'8ac4e4','9bb3ae','dfae70','365147','a6eb80'],
  race:['Desert speedway',16.6,'ffbf89','676579','f6b872','783746','ffe283'],
  pier:['Ocean pier',11.5,'82c9ed','d6bb98','e9986a','286889','5deacf'],
};
export const paints = {aqua:'27ddc9', gold:'ffbc38', fire:'ff6547', berry:'f1549c', sky:'439fff', lime:'a3dd59'};
export const rad = degrees => Math.PI*degrees/180;
export const clamp = (v,lo,hi) => Math.min(hi,Math.max(lo,v));
// Labels, starting dimensions in metres and the permitted dimension ranges.
export const parts = {
  drop:['Roll-in',[14,33,13],[4,12,1],[40,88,38]],
  kicker:['Kicker',[8,7,2],[2,2,.3],[42,36,15]],
  table:['Tabletop',[10,16,2.6],[3,6,.3],[40,62,16]],
  quarter:['Quarter pipe',[12,7,4],[3,3,1],[48,22,16]],
  half:['Halfpipe',[13,23,4],[4,9,1],[48,70,18]],
  spine:['Spine',[9,8,2.7],[2,4,.5],[40,38,12]],
  rail:['Flat rail',[.16,12,.65],[.1,2,.2],[.6,65,3]],
  ledge:['Grind box',[2,10,.75],[.4,2,.25],[18,55,5]],
  stairs:['Stair set',[10,17,2.4],[4,9,.6],[28,60,8]],
  hip:['Pyramid',[11,13,2.2],[4,4,.4],[42,42,13]],
  bank:['Bank',[10,10,2.8],[3,4,.3],[38,56,20]],
  deck:['Platform',[12,12,2],[1,1,.2],[60,90,35]],
  mega:['Mega jump',[17,69,21],[8,35,5],[42,118,40]],
  tunnel:['Full pipe',[12,27,12],[6,6,6],[34,72,34]],
  bowl:['Bowl',[32,36,4.5],[14,14,1],[80,86,12]],
  bridge:['Bridge',[9,42,4.6],[4,18,2.7],[26,110,18]],
  rollers:['Pump rollers',[10,42,1.8],[3,18,.4],[46,95,9]],
  volcano:['Volcano',[14,14,3.5],[5,5,.4],[48,48,15]],
  rainbow:['Rainbow rail',[.2,16,2],[.1,4,.7],[.8,48,6]],
  snake:['S rail',[5,22,.7],[1,6,.2],[20,66,4]],
  curve:['Curved ledge',[7,18,.75],[2,5,.25],[31,52,5]],
  loop:['Oval track',[64,76,4],[32,36,.5],[250,280,12]],
  tree:['Pine tree',[6,6,11],[2,2,3],[17,17,30]],
  bench:['Bench',[1.2,4,.6],[.5,1.5,.35],[4,15,2]],
  ...extras,
};
export const partKeys=Object.keys(parts);
export const palette=Object.keys(paints);
export const gridStep=(v,s)=>Math.round(v/s)*s;
export function piece(kind,x=0,z=0,yaw=0,color='aqua',size=parts[kind][1]) {
  const [w,l,h]=size;
  return {kind,x,z,yaw,color,w,l,h,lift:0};
}
export function extent(item) {
  const a=rad(item.yaw), c=Math.abs(Math.cos(a)), s=Math.abs(Math.sin(a));
  return [(item.w*c+item.l*s)/2,(item.w*s+item.l*c)/2];
}
export function fit(item,lot=bounds) {
  item.yaw=(item.yaw%360+360)%360;
  if (item.kind==='spawn') {
    item.x=clamp(item.x,3-lot.x,lot.x-3); item.z=clamp(item.z,3-lot.z,lot.z-3);
    return item;
  }
  const [, ,lo,hi]=parts[item.kind];
  for (const [i,k] of ['w','l','h'].entries()) item[k]=clamp(item[k],lo[i],hi[i]);
  if (item.kind==='tunnel') item.h=item.w;
  if (item.kind==='tree') item.l=item.w;
  item.lift=clamp(item.lift,0,36);
  const [dx,dz]=extent(item);
  if (dx>lot.x-1||dz>lot.z-1) {
    // Scale toward the minimum valid dimensions. Proportional shrinking
    // alone can push a very long track below its minimum width on reload.
    const [minX,minZ]=extent({yaw:item.yaw,w:lo[0],l:lo[1]});
    const t=Math.min(dx>lot.x-1?(lot.x-1-minX)/(dx-minX):1,
      dz>lot.z-1?(lot.z-1-minZ)/(dz-minZ):1);
    item.w=lo[0]+(item.w-lo[0])*t;
    item.l=lo[1]+(item.l-lo[1])*t;
  }
  if(item.kind==='cascade')item.h=Math.min(item.h,item.l*.235);
  const [a,b]=extent(item);
  item.x=clamp(item.x,a+1-lot.x,lot.x-1-a);
  item.z=clamp(item.z,b+1-lot.z,lot.z-1-b);
  return item;
}

export function newPark(starter=true) {
  return {version:1,title:starter?'Breakwater':'Untitled park',theme:'coast',lot:'classic',
    spawn:{kind:'spawn',x:0,z:starter?-39:-20,yaw:0},
    pieces:starter?[
      piece('drop',0,-28,0,'aqua',[14,32,12]),piece('kicker',0,-1,0,'gold',[10,8,2.2]),
      piece('table',0,17,0,'aqua',[11,16,2.2]),piece('quarter',0,39,0,'gold',[26,9,6]),
      piece('rail',-10,6,0,'fire',[.22,15,.65]),piece('ledge',10,7,0,'sky'),
      piece('half',-24,-10,0,'sky',[16,36,6.5]),piece('hip',-24,22,0,'berry'),
      piece('stairs',24,8,0,'gold',[13,22,3]),piece('quarter',24,-22,180,'fire',[15,8,5]),
      piece('bank',24,31,0,'aqua'),piece('rail',11,-18,0,'gold'),
    ]:[]};
}

export function validatePark(value) {
  const fail=()=>{throw Error('This file is not a valid map maker project.')};
  if (value?.version!==1 || !Array.isArray(value.pieces) || value.pieces.length>limit ||
      typeof value.theme!=='string' || !Object.hasOwn(themes,value.theme) ||
      typeof value.title!=='string' || !value.spawn) fail();
  const lot=value.lot??'classic';
  if(typeof lot!=='string'||!Object.hasOwn(lots,lot))fail();
  const read=(obj,spawn=false)=>{
    if (!obj || (!spawn && !partKeys.includes(obj.kind))) fail();
    const item=spawn?{kind:'spawn'}:{kind:obj.kind,color:obj.color};
    if (!spawn && !palette.includes(obj.color)) fail();
    for (const k of spawn?['x','z','yaw']:['x','z','yaw','w','l','h','lift']) {
      if (!Number.isFinite(obj[k]) || Math.abs(obj[k])>10000) fail();
      item[k]=obj[k];
    }
    return fit(item,lots[lot]);
  };
  return {version:1,title:value.title.trim().slice(0,36)||'Untitled park',theme:value.theme,lot,
    spawn:read(value.spawn,true),pieces:value.pieces.map(obj=>read(obj))};
}

export function transform(o,[x,y,z]) {
  const c=Math.cos(rad(o.yaw)),s=Math.sin(rad(o.yaw));
  return [o.x+c*x+s*z,y+(o.lift||0),o.z-s*x+c*z];
}
export function launchPoint(o,lot=bounds) {
  const [x,,z]=transform(o,[0,0,-o.l*.386]);
  return fit({kind:'spawn',x,z,yaw:o.yaw},lot);
}

function materials(theme) {
  const [,hour,sky,pad,wood,side]=themes[theme];
  const p=new Park('Workshop',[0,.48,0,0],hour,sky);
  Object.assign(p.colors,{pad,wood,side},paints);
  for(const [k,v] of Object.entries(paints)) p.colors['neon'+k]=v;
  return p;
}

export function pieceMesh(o,theme) {
  const p=materials(theme),x=o.w/2,z=o.l/2,h=o.h,L=o.l;
  const accent=(theme==='night'||theme==='metro'?'neon':'')+o.color;
  const path=(list,top='wood',edge=accent)=>p.profile(-x,x,list,top,accent,0,edge);
  const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const lip=(d,y)=>{
    p.grind([[-x,y,d],[x,y,d]]);
    p.box('steel',-x,x,d-.046,d+.046,y-.02,y+.02,false);
  };
  switch (o.kind) {
    default:
      if(Object.hasOwn(extras,o.kind))extraMesh(p,o,accent);
      else addFeature(p,o,accent);
      break;
    case 'drop': {
      path([[-z,h],...curve(22,t=>[-z+L*(.23+.77*t),h*(1+Math.cos(t*Math.PI))/2])]);
      break;
    }
    case 'mega': {
      path([[-z,h],...curve(25,t=>[-z+L*(.22+.56*t),h*(1+Math.cos(t*Math.PI))/2]),
        ...curve(14,t=>[-z+L*(.84+.16*t),h*.235*t*t])]);
      break;
    }
    case 'kicker':path(curve(14,t=>[-z+L*t,h*t*t]));lip(z,h);break;
    case 'bank':path([[-z,0],[z-L*.28,h],[z,h]],'light');lip(z,h);break;
    case 'table':path([[-z,0],[-z*.32,h],[z*.32,h],[z,0]]);break;
    case 'quarter': {
      const a=curve(18,t=>[-z+L*.74*Math.sin(t*1.48)/Math.sin(1.48),h*(1-Math.cos(t*1.48))/(1-Math.cos(1.48))]);
      path([...a,[z,h]]);lip(a.at(-1)[0],h);break;
    }
    case 'half': {
      const b=curve(16,t=>[z*(.36+.5*Math.sin(t*1.48)/Math.sin(1.48)),h*(1-Math.cos(t*1.48))/(1-Math.cos(1.48))]);
      path([[-z,h],...b.map(([d,y])=>[-d,y]).reverse(),...b,[z,h]]);
      for(const s of [-1,1])lip(s*z*.86,h);
      break;
    }
    case 'spine': {
      const ramp=curve(13,t=>[-z+z*t,h*t*t]);
      path([...ramp,...ramp.slice(0,-1).reverse().map(([d,y])=>[-d,y])],'light');
      lip(0,h);break;
    }
    case 'rail': {
      p.rail(0,-z,z,0,0,accent,h);
      // A vertex can be shared by several triangles.
      const seen=new Set();
      for(const f of p.faces)for(const v of f.points)if(!seen.has(v)){v[0]*=o.w/.11;seen.add(v)}
      break;
    }
    case 'ledge':
    case 'deck': {
      p.box('side',-x,x,-z,z,0,h*.76);
      p.box(accent,-x,x,-z,z,h*.76,h*.93);
      p.box('light',-x,x,-z,z,h*.93,h);
      for(const s of [-1,1]) {
        p.grind([[s*x,h,-z],[s*x,h,z]]);
        if(o.kind==='deck')lip(z*s,h);
      }
      break;
    }
    case 'stairs': {
      const count=Math.max(3,Math.min(24,Math.round(h/.22)));
      const start=-z+L*.58, step=L*.42/count;
      p.profile(-x,x,[[-z,0],[-z+L*.36,h],[start,h]],'light','side',0,accent);
      for(let i=0;i<count;i++) {
        const d=start+step*i, y=h*(1-i/count);
        p.box(i%2?'light':'pavement',-x,x,d,d+step,0,y);
      }
      for(const s of [-1,1])p.rail(s*x*.53,start-.3,z,h,0,accent,.78);
      break;
    }
    case 'hip': {
      const ring=(k,y)=>[[-x*k,y,-z*k],[-x*k,y,z*k],[x*k,y,z*k],[x*k,y,-z*k]];
      const a=ring(1,0),b=ring(.29,h);
      for(let i=0;i<4;i++)p.quad(i%2?'wood':accent,a[i],a[(i+1)%4],b[(i+1)%4],b[i]);
      p.quad('light',...b);break;
    }
    case 'tunnel': {
      const ring=(k,d,r)=>[r*Math.sin(k*Math.PI/24),x-r*Math.cos(k*Math.PI/24),d];
      for(let i=-24;i<24;i++) {
        const a=ring(i,-z,x),b=ring(i,z,x),c=ring(i+1,z,x),d=ring(i+1,-z,x);
        p.quad(i%6===0?accent:'light',a,b,c,d);
        const r=x+.21;
        p.quad('side',ring(i+1,-z,r),ring(i+1,z,r),ring(i,z,r),ring(i,-z,r));
        p.quad(accent,a,d,ring(i+1,-z,r),ring(i,-z,r));
        p.quad(accent,c,b,ring(i,z,r),ring(i+1,z,r));
      }
      break;
    }
  }
  p.faces=p.faces.map(f=>({...f,points:f.points.map(pt=>transform(o,pt))}));
  p.rails=p.rails.map(line=>line.map(pt=>transform(o,pt)));
  return p;
}

// A stable start needs a flat patch large enough for the skater. Cast down
// onto the same triangles that are exported, including raised platforms.
function ground(faces,x,z) {
  let y=0;
  for(const {solid,points:[a,b,c]} of faces) {
    if(!solid)continue;
    const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
    if(det>=-1e-7)continue;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det;
    const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det;
    if(Math.min(u,v,1-u-v)>=-1e-6)y=Math.max(y,u*a[1]+v*b[1]+(1-u-v)*c[1]);
  }
  return y;
}

export function spawnCheck(project,meshes) {
  const {x,z}=project.spawn;
  const faces=[];
  for(let i=0;i<project.pieces.length;i++) {
    const o=project.pieces[i], [w,l]=extent(o);
    if(Math.abs(x-o.x)>w+2 || Math.abs(z-o.z)>l+2)continue;
    faces.push(...(meshes?.[i]||pieceMesh(o,project.theme)).faces);
  }
  const y=ground(faces,x,z);
  for(const dx of [-1,0,1])for(const dz of [-1,0,1]) {
    if(Math.abs(ground(faces,x+dx,z+dz)-y)>.03)return {ok:false,y};
  }
  // A handrail or the edge of a vertical wall can fall between sample points.
  for(const face of faces)if(face.solid&&face.points.some(([a,b,c])=>
    Math.abs(x-a)<1.1&&Math.abs(z-c)<1.1&&b>y+.04&&b<y+2.1)) return {ok:false,y};
  return {ok:true,y};
}

export function buildProject(value) {
  const project=validatePark(value),{spawn,theme,pieces}=project;
  const meshes=pieces.map(o=>pieceMesh(o,theme));
  const start=spawnCheck(project,meshes);
  if(!start.ok)throw Error('Move the start flag to a flat spot with at least 1 m of space on every side.');
  const p=materials(theme);
  p.spawn=[spawn.x,start.y+.48,spawn.z,rad(spawn.yaw)];
  const {x:X,z:Z}=lotOf(project);
  const slabs=project.lot==='mega'?12:1;
  for(let i=0;i<slabs;i++)p.strip('pad',-X,X,-Z+2*Z*i/slabs,-Z+2*Z*(i+1)/slabs,0);
  const color=theme==='night'||theme==='metro'?'neonaqua':'aqua';
  for (const side of [-1,1]) {
    const x=side*X,z=side*Z;
    p.box('side',x-.2,x+.2,-Z,Z,-.2,1.3);
    p.box(color,x-.22,x+.22,-Z,Z,1.3,1.45);
    p.box('side',-X,X,z-.2,z+.2,-.2,1.3);
    p.box(color,-X,X,z-.22,z+.22,1.3,1.45);
  }
  addBackdrop(p,theme,X,Z);
  for(const mesh of meshes) {
    p.faces.push(...mesh.faces);
    p.rails.push(...mesh.rails);
  }
  return p;
}

const prefix='skate-park-v1:';
export const validId=id=>typeof id==='string' && /^[a-f0-9]{16}$/.test(id);
export const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
export const localId=raw=>raw?.startsWith('maker_') && validId(raw.slice(6))?raw.slice(6):null;

export function readProject(id) {
  if (!validId(id)) throw Error('Invalid project ID');
  let value;
  try { value=JSON.parse(localStorage.getItem(prefix+id)); } catch { /* storage blocked */ }
  if(!value)throw Error('Open this park on the device where you saved it, or import its project file.');
  return validatePark(value.project);
}

export function listProjects() {
  const entries=[];
  try {
    for(let i=0;i<localStorage.length;i++) {
      const key=localStorage.key(i);
      if(!key?.startsWith(prefix))continue;
      const id=key.slice(prefix.length);
      try {
        const project=readProject(id);
        const {updated}=JSON.parse(localStorage.getItem(key));
        entries.push({id,title:project.title,count:project.pieces.length,updated,theme:project.theme});
      } catch { /* one damaged entry should not hide the others */ }
    }
  } catch { /* editing and downloads remain available */ }
  return entries.sort((a,b)=>b.updated-a.updated);
}

export function saveProject(id,value) {
  if(!validId(id))throw Error('Invalid project ID');
  const project=validatePark(value);
  localStorage.setItem(prefix+id,JSON.stringify({project,updated:Date.now()}));
}

export function removeProject(id) {
  if(validId(id))localStorage.removeItem(prefix+id);
}

export function skateUrl(id) {
  const url=new URL('./',location.href);
  url.searchParams.set('v','build2');
  url.searchParams.set('local','maker_'+id);
  const override=new URLSearchParams(location.search).get('playMods');
  if(override!==null)url.searchParams.set('playMods',override);
  return url.href;
}
