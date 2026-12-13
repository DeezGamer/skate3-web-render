// A 3 km basin with a pair of high rim roads. Each terrace has a downhill
// avenue, cross-town links and five independent sessions within its bounds.
import { SkatePark, spot, place, turn, stairs, arc, bridge, paint, ring } from './roam-kit.mjs';
import { hip, ledge, chevrons } from './courses.mjs';
import { launch, tabletop, waves, spine, tunnel, gate, flag, palm, curvedGrind, rail, turbine, tower, crane, circuit } from './coast.mjs';
import { addFeature } from '../../docs/park-features.js';
import { peaks } from './vistas.mjs';

const regions=['High Rim','Wind Farm','Old Town','Quarry','Oasis'];
const colors=['orange','jade','rose','blue','neonTeal'];
const base=['sand','terracotta','ivory','stone','pavement'];
const heights=[330,236,143,70,0],sides=[-1,1];
const spots=[
  [['sun','Sun Gate','96 m roll-in to a gold lip'],['kiln','Kiln Bowl','Wide raised basin'],['ribbon','Ribbon Rocks','S rails and pump bumps'],['ridge','Ridge Race','Oval circuit with an inside line'],['arch','Arch Pass','Three tunnel sections']],
  [['fan','Fan Alley','Two sets of launch rollers'],['copper','Copper Spine','Vert walls and sharp spines'],['split','Split Level','Cross the bridge or skate below'],['array','Solar Array','Roof pads and rainbow grinds'],['mill','Mill Court','High banks and stair rails']],
  [['viaduct','Viaduct','Crossing skyways over a low road'],['square','Clay Square','Double street stair sets'],['palace','Palace Pool','Oval basin with sunken centre'],['forum','The Forum','Concentric grind arcs'],['terrace','Arcade Walk','Long manuals and hubbas']],
  [['chute','The Chute','120 m full pipe'],['haul','Haul Road','Five table transfers'],['spiral','Spiral Yard','Volcano in a high-turn circuit'],['depot','Freight Depot','Loading ramps and crate grinds'],['pit','Stone Pit','Large vertical bowl']],
  [['beach','Beach Run','Poolside finish and a wall ride'],['garden','Palm Garden','Four manual islands'],['lagoon','Lagoon Ring','Carve a wide banked oval'],['canal','Dry Canal','Halfpipe with a grind spine'],['hotel','Grand Hotel','Split hotel stairs and long ledges']],
];
const columns=[0,-2,-1,1,2];
const elevation=i=>i===0?0:Math.abs(i)===1?32:77;
function feature(p,kind,w,l,h,m,x=0,z=0) {
  place(p,x,z,0,q=>addFeature(q,{kind,w,l,h,lift:0},m));
}
function plaza(p,id,m) {
  switch(id) {
    case 'sun': launch(p,-248,26,96,40,157,23,41,37,76,m);break;
    case 'kiln': feature(p,'bowl',181,196,13,m);break;
    case 'ribbon':
      for(const x of [-60,0,60]) {
        curvedGrind(p,x,-43,0,m,32,114);
        waves(p,x,24,126,18,4,3,m);
      }
      break;
    case 'ridge': circuit(p,m,true);break;
    case 'arch': for(let i=-1;i<=1;i++)tunnel(p,i*79,15+4*i,55,m);break;
    case 'fan': waves(p,0,-110,-14,19,6.2,2,m);waves(p,0,3,123,19,5,3,m);break;
    case 'copper':
      for(const s of sides) {
        p.quarter(-75,75,91*s,17,s,'timber',m);
        spine(p,0,s*31,48,17,6.8,m);
      }
      break;
    case 'split':
      bridge(p,0,0,0,19,49,m);
      for(const x of [-30,30])rail(p,x,-90,90,'gold');
      break;
    case 'array':
      for(let k=-1;k<=1;k++){
        tabletop(p,k*47,-51,16,103,5,m);
        feature(p,'rainbow',10,67,4,m,k*47,54);
      }break;
    case 'mill':
      stairs(p,0,-47,0,22,m,22);
      for(const s of sides)place(p,s*53,42,-turn*s,q=>q.quarter(-51,51,-16,22,-1,'light',m));
      break;
    case 'viaduct':
      for(const s of sides)bridge(p,0,s*61,turn,11,69,m);
      bridge(p,0,0,0,6,38,'gold');break;
    case 'square':
      for(const z of [-50,60])for(const x of [-57,0,57])stairs(p,x,z,0,11+x/19,m,16);
      break;
    case 'palace':
      feature(p,'bowl',186,153,9,'jade');
      for(const s of sides)arc(p,0,0,105,1.8,.64,s*turn-.83,s*turn+.83,m);
      break;
    case 'forum':
      for(let k=1;k<=4;k++)for(const s of sides) {
        const a=s>0?0:Math.PI;
        arc(p,0,0,24*k,1.25,.5+.13*k,a-1.26,a+1.26,m);
      }
      feature(p,'volcano',28,28,6,'gold');break;
    case 'terrace':
      for(let i=-3;i<=3;i++) {
        if(i%2)ledge(p,i*25,-95,188,3,.61,'rust');
        else for(const z of [-55,53])stairs(p,i*25,z,0,12,m,9);
      }break;
    case 'chute': tunnel(p,0,29,120,m);break;
    case 'haul':
      for(let i=0;i<5;i++)tabletop(p,0,-90+i*48,23,41,3.2+i*.7,m);
      break;
    case 'spiral': circuit(p,m);break;
    case 'depot':
      for(let i=-3;i<=3;i++) {
        const x=i*27;
        if(i%2)ledge(p,x,-71,136,4,1.1,'ocean');
        else tabletop(p,x,0,10,161,6+Math.abs(i),m);
      }
      break;
    case 'pit': feature(p,'bowl',213,200,18,m);break;
    case 'beach':
      for(const s of sides)feature(p,'bowl',91,154,6,m,67*s);
      p.quarter(-40,40,89,20,1,'light',m);break;
    case 'garden':
      for(const s of sides)for(const k of sides) {
        hip(p,s*37,k*53,22,35,3,m);
        palm(p,s*83,k*53,20);
        rail(p,s*12,k*53-26,k*53+26,m);
      }break;
    case 'lagoon': feature(p,'loop',221,198,12,m);break;
    case 'canal':
      place(p,0,0,turn,q=>{
        for(const s of sides)q.quarter(-110,110,39*s,19,s,'light',m);
        spine(q,0,0,62,11,4,m);
      });break;
    case 'hotel':
      for(const x of [-45,0,45])stairs(p,x,0,0,x?11:24,m,13);
      for(const x of [-74,74])ledge(p,x,-83,168,3,.58,'plum');
      break;
    default: throw Error(id);
  }
}

// Terrain is the sum of two elevation curves. Shared sample rows leave
// every diagonal crossing continuous, including between the two rim roads.
function axis(levels) {
  const out=[[-1500,levels[0]]];
  for(let k=0;k<5;k++) {
    const center=(k-2)*600,h=levels[k];
    for(const d of [-160,-90,-26,26,90,160,185])out.push([center+d,h]);
    if(k===4)break;
    for(let i=1;i<=24;i++)out.push([center+185+i*230/24,h+(levels[k+1]-h)*(.5-.5*Math.cos(i*Math.PI/24))]);
  }
  return [...out,[1500,levels[4]]];
}
function floor(p) {
  const x=axis([-2,-1,0,1,2].map(elevation)),z=axis(heights);
  const point=(i,j)=>[x[i][0],x[i][1]+z[j][1],z[j][0]];
  const wall=(a,b)=>p.quad('rust',a,b,[b[0],b[1]+3,b[2]],[a[0],a[1]+3,a[2]]);
  for(let j=1;j<z.length;j++)for(let i=1;i<x.length;i++) {
    const [u,h]=x[i], [v,y]=z[j];
    const cx=(u+x[i-1][0])/2,cz=(v+z[j-1][0])/2;
    const dx=Math.abs(cx-Math.round(cx/600)*600),dz=Math.abs(cz-Math.round(cz/600)*600);
    const r=2+Math.round(cz/600);
    const m=dx<26 && dz>160?'slate':dz<26&&dx>160?'rust':
      dx>185||dz>185?'goldstone':base[r];
    const a=point(i-1,j-1),b=point(i-1,j),c=point(i,j),d=point(i,j-1);
    p.quad(m,a,b,c,d);
    if(i===1)wall(b,a);
    if(i===x.length-1)wall(d,c);
    if(j===1)wall(a,d);
    if(j===z.length-1)wall(c,b);
    if(dx<26&&dz>185&&j%3===1)p.strip('gold',u-26.45,u-25.55,z[j-1][0],v,z[j-1][1]+h+.04,y+h+.04,false);
  }
}

export function sunstoneMesa() {
  const starts=spots.flatMap((row,r)=>row.map(([id,label,hint],k)=>{
    const col=columns[k],top=id==='sun';
    return {...spot(id,label,hint,col*600,(r-2)*600-(top?237:147),0,heights[r]+elevation(col)+(top?96:0)),district:regions[r]};
  }));
  const p=new SkatePark('SunstoneMesa',1500,-1500,1500,16.7,'ffc090',starts);
  p.districts=regions;
  Object.assign(p.colors,{goldstone:'b86a43',terracotta:'de9766',fire:'db501e',side:'4f353a',wood:'da9664'});
  floor(p);
  for(const [r,row] of spots.entries())for(const [k,[id]] of row.entries()) {
    const col=columns[k],x=col*600,z=(r-2)*600,m=colors[r];
    place(p,x,z,0,q=>{
      plaza(q,id,m);
      if(id!=='sun')chevrons(q,0,-135,0,m);
      if(r!==4)chevrons(q,0,156,0,'gold');
      for(const s of sides) {
        const u=s*145;
        paint(q,m,u-17,u+17,-132,132);
        if((k+r)%2===0) {
          curvedGrind(q,u,-63,0,'gold',19,99);
          hip(q,u,56,11,25,5,m);
        } else {
          waves(q,u,-111,-18,11,4,2,m);
          rail(q,u,16,115,'gold');
        }
        flag(q,s*34,168,18,m);
        if(r===1)turbine(q,s*105,-122,k);
        if(r===2)tower(q,s*113,103,12,15,29+12*k,'rust');
        if(r===3&&s===1)crane(q,87,119,m);
        if(r===4)for(let i=0;i<5;i++)palm(q,u+s*28,i*45-90,17+i);
        if(r===0)for(let i=0;i<3;i++) {
          const v=-225+65*i;
          q.box('rust',u-11,u+11,v-12,v+12,0,30+k*6+i*13);
          q.box('goldstone',u-16,u+16,v-17,v+17,30+k*6+i*13,34+k*6+i*13);
        }
        // Cross-town skate lanes remain open on both sides of each block.
        if(id!=='sun')for(const d of sides) {
          place(q,s*90,d*153,turn,t=>rail(t,0,-32,32,m));
        }
      }
      if(r===4) {
        gate(q,191,29,28,'gold');
        ring(q,'gold',0,232,.04,24,27);
        q.quarter(-61,61,261,25,1,'light',m);
      }
    },heights[r]+elevation(col));
  }
  for(let i=-9;i<=9;i++)for(const s of sides) {
    const h=268+183*Math.cos(i*1.8)**2;
    peaks(p,s*1700,90-i*19,i*173,188,h,'rust','goldstone');
    peaks(p,i*181,s===1?-60:276,s*1692,179,h,'goldstone','sand');
  }
  return p;
}
