// Four connected courses. Each kilometre ends with a 73 m transfer deck,
// so the next descent can be reached from any of the routes on foot or board.
import { fireline, lavaChannel, beacons } from './fireline.mjs';
import { Park } from './geometry.mjs';
import { section, ride, connect, markersAt, fence, centers, markers, finishPark } from './lines.mjs';
import { hip, ledge, chevrons } from './courses.mjs';
import { place, stairs, bridge, turn, arc } from './roam-kit.mjs';
import { tabletop, spine, waves, tunnel, curvedGrind, palm, pine, flag } from './coast.mjs';
import { peaks, column } from './vistas.mjs';

const sides=[-1,1], km=1000;
const atlas={
  name:'AtlasMegaPark',hour:15,sky:'91cef0',
  // Vertical metres per stage, from the ice shelf to sea level.
  drops:[158,134,142,118,155,128,140,128,150,118,138,103],
  routes:[
    ['altitude','Altitude','Big air, long tables and double kickers','ice','mega mega double hips mega flow mega double mega hips vert mega'],
    ['switch','Switchback','Slalom banks and side transfers','pavement','slalom flow hips slalom double slalom rail hips slalom flow double hips'],
    ['rim','Rim Runner','Deep halfpipes and high coping','light','vert vert hips double vert hips vert slalom vert mega hips vert'],
    ['iron','Iron Trail','Long rail drops and technical landings','timber','rail hips rail vert rail double flow rail hips rail slalom rail'],
  ],
  colors:{ink:'1c3650',ridge:'506978',neonGold:'ffbc39',plaza:'ddbe92',tile:'218796',
    rust:'c04e37',lava:'e07834',desert:'ecab66',jade:'39ab87',ivory:'fffde1',ocean:'2688ac',
    neonTeal:'43f4ef',aqua:'65e1cd',sand:'ecc888',neonPink:'ff6e92'},
  theme:{deck:'slate',table:'snow',bridge:'tile',skirt:'ink',bank:'ridge',light:'neonGold'},
};
const neon={
  name:'NeonDivide',hour:19.45,sky:'615ba0',
  drops:[125,155,134,164,119,140,143,120],
  routes:[
    ['strobe','Strobe','Fast doubles into wide launches','alloy','double hips double mega double slalom double mega'],
    ['pulse','Pulse','Long grinds into halfpipes','carbon','rail rail vert hips rail vert rail double'],
    ['eclipse','Eclipse','Biggest launches and deep banks','violet','mega vert mega double mega hips mega vert'],
    ['drift','Drift','Mellow rollers and slalom turns','glass','flow slalom flow hips slalom flow slalom flow'],
  ],
  colors:{ink:'14152c',haze:'423c7c',alloy:'a4bde3',violet:'9b81d6',carbon:'495276',
    neonPink:'ff488d',neonTeal:'49efed',neonGold:'ffa839',neonTube:'9062ff',ivory:'ffdfcc',aqua:'45d2c2'},
  theme:{deck:'ink',table:'alloy',bridge:'haze',skirt:'ink',bank:'carbon',light:'neonPink'},
};
const styleCount={boost:3,carve:4,doubleset:6,mega:3,vert:4,flow:4,rail:4,slalom:4,hips:4,double:5};

function transfer(p,z,h,stage) {
  for(const [i,x] of [-54,0,54].entries()) {
    const m='neonLine'+((i+stage)%4);
    place(p,x,z+(stage?0:10),0,q=>{
      // Only the middle of the gap between tracks carries a feature.
      // The back of the platform is a clear cross-route alley.
      switch((stage+i)%6) {
        case 0: hip(q,0,10,7,15,4.5,m); break;
        case 1: stairs(q,0,18,0,11,m,6);break;
        case 2: curvedGrind(q,0,9,0,m,9,31); break;
        case 3: tabletop(q,0,11,7,36,4,m);break;
        case 4: spine(q,0,13,7,14,5,m);break;
        case 5: for(const s of sides)ledge(q,s*4,-6,33,1.1,.74,m);break;
      }
    },h);
  }
  for(const s of sides)for(const x of centers) {
    p.strip('white',x+s*10-.28,x+s*10+.28,z-(stage?23:0),z+30,h+.04,h+.04,false);
  }
}

// Side valleys follow the same vertical drop as the main park. Every
// landing returns to the height of the next plaza. Climb in or out across
// the wide bank on either side of the four courses.
function valley(p,edge,side,z,h,drop,stage) {
  const region=Math.floor(stage/3),tone=['ice','jade','desert','ocean'][region];
  const ground=['snow','grass','sand','plaza'][region];
  const yAt=d=>{
    const t=Math.min(1,Math.max(0,(d-42)/927));
    return h-drop*(t-Math.sin(2*Math.PI*t)/(2*Math.PI));
  };
  // One shared cross section avoids seams under both the loop lanes
  // and the outer expressway. The shoulder kickers alternate by stage.
  const path=[0,42,...Array.from({length:100},(_,i)=>42+(i+1)*927/100),1000];
  const link=path.map(d=>[side*139,yAt(d),z+d]);
  if(side===1)connect(p,edge,link);else connect(p,link,edge);
  function cross(d) {
    const y=yAt(d);
    const wave=(n,offset)=>{
      const t=(d-42)/927;
      return t<=0||t>=1 ? 0 : (1-Math.cos(2*Math.PI*n*t))*offset;
    };
    const f=(x,lift=0)=>[side*x,y+lift,z+d];
    const jump=wave(4+stage%3,8+stage%3);
    const bend=22*Math.sin(d*Math.PI/184)*Math.sin(Math.PI*d/km);
    const bank=wave(1,4.5);
    return [f(139),f(155),f(170,jump),f(215,jump),f(236),f(270+bend,bank),
      f(298+bend),f(355+bend),f(377+bend,bank),f(420),f(442),f(465),f(518)];
  }
  const materials=[tone,ground,'timber',tone,ground,tone,'light',tone,ground,'slate','steel',ground];
  let prev=cross(0);
  for(const d of path.slice(1)) {
    const next=cross(d);
    for(let j=0;j<materials.length;j++) {
      const corners=[prev[j],next[j],next[j+1],prev[j+1]];
      p.quad(materials[j],...(side===1?corners:corners.reverse()));
    }
    const a=prev.at(-1),b=next.at(-1);
    const lift=([x,y,w])=>[x,y+3,w];
    const outer=[a,b,lift(b),lift(a)];
    p.quad(tone,...(side===1?outer:outer.reverse()));
    prev=next;
  }
  const paintColor='neonLine'+((stage+(side>0?1:0))%4);
  place(p,side*326,z,0,q=>{
    chevrons(q,0,26,0,paintColor);
    // The starting deck has no negative-Z apron.
    if(stage) {
      switch((stage+(side>0?2:0))%5) {
        case 0: bridge(q,0,3,turn,8,56,paintColor);break;
        case 1: tunnel(q,3,15,60,paintColor);break;
        case 2: for(const s of sides)stairs(q,s*40,5,s*turn,16,paintColor);break;
        case 3: arc(q,0,5,25,2,.79,.18,Math.PI*1.84,paintColor);break;
        case 4: waves(q,0,-24,20,18,3,2,paintColor);break;
      }
      for(const s of sides) {
        curvedGrind(q,s*91,2,0,paintColor,14,49);
        hip(q,s*125,9,14,18,5,paintColor);
      }
    }
    for(const s of sides)flag(q,s*25,32,22,paintColor);
  },h);
  // Landmarks sit off the slalom and roller paths.
  for(let k=0;k<9;k++) {
    const d=80+k*107,x=side*(480+17*Math.cos(k*3+stage));
    const y=yAt(d);
    const m=['ridge','pine','rust','tile'][region];
    if(region<3)peaks(p,side*(674+50*Math.sin(k)),y-100,z+d,133,165+100*Math.sin(k*1.2)**2,m,region===2?'lava':'snow');
    else column(p,side*590,y-80,z+d,42,80+k*6,'ocean',28);
    place(p,x,z+d,0,q=>{
      if(region===1)pine(q,0,0,8+k%3);
      else if(region===3)palm(q,0,0,19);
      else q.box(m,-4,4,-5,5,-6,3+k%4);
    },y);
  }
  if(stage===0 || stage===p.marathon.km-1) {
    for(const [d,y] of stage===0?[[0,h]]:[[1000,0]]) {
      const span=[side*100,side*518].sort((a,b)=>a-b);
      p.box(tone,...span,z+d-.3,z+d+.3,y-2,y+3);
    }
  }
}

function skyline(p,z,h,drop,stage) {
  // The track passes through a changing skyline. Towers and light hoops
  // are outside the playing surface, well clear of the banks and camera.
  for(const side of sides)for(let i=0;i<12;i++) {
    const d=40+i*82,base=h-(drop*d/km),t=stage*12+i;
    const m=['neonPink','neonTeal','neonTube','neonGold'][t%4];
    const x=side*(144+19*Math.sin(t*3.6));
    const top=base+25+68*Math.sin(1.84*t+side)**2;
    p.box('ink',x-17,x+17,z+d-22,z+d+22,base-140,top);
    for(let k=0;k<7;k++) {
      const u=x-side*17.1,j=top-5-12*k;
      p.box(m,u-.1,u+.1,z+d-19,z+d+17,j,j+1.2,false);
    }
    p.box(m,x-17,x+17,z+d-22,z+d+22,top,top+2,false);
    if(i%3===0) {
      column(p,x,top+2,z+d,2,22,'carbon',.55);
      column(p,x,top+24,z+d,2.6,3,m);
    }
  }
  for(const d of [24,36,48]) {
    const point=(i,r)=>[r*Math.cos(i*Math.PI/24),h-2+r*Math.sin(i*Math.PI/24),z+d];
    for(let i=0;i<24;i++) {
      const m=i%3===0?'neonTube':'neonLine'+stage%4;
      p.quad(m,point(i,116),point(i+1,116),point(i+1,121),point(i,121),false);
      p.quad(m,point(i,121),point(i+1,121),point(i+1,116),point(i,116),false);
    }
  }
}

function marathon(spec) {
  const {name,drops,hour,sky,routes,colors,theme}=spec;
  const total=drops.length,half=km*total/2;
  const level=Array.from({length:total+1},(_,i)=>drops.slice(i).reduce((a,b)=>a+b,0));
  const p=new Park(name,[centers[0],level[0]+.48,-half+10,0],hour,sky);
  Object.assign(p.colors,{side:'384562',wood:'b6886e'},colors);
  p.theme=theme;
  p.marathon={km:total,drop:level[0]};
  if(spec.stageNames)p.marathon.stages=spec.stageNames;
  p.lines=[];
  const outer=[];
  for(const [i,[id,title,hint,mat,sequence]] of routes.entries()) {
    const x=centers[i],paint='neonLine'+i,styles=sequence.split(' ');
    p.colors[paint]=markers[i];
    if(styles.length!==total)throw Error('Missing terrain for '+id);
    const stages=[],profile=[];
    for(const [k,type] of styles.entries()) {
      const z=k*km-half,h=level[k];
      const seed=k*17+i*7+(spec===atlas?3:42);
      const run=section(z,h,level[k+1],km,type,styleCount[type],seed,true);
      const banks=ride(p,x,run,paint,mat);
      stages.push(banks);
      if(i)connect(p,outer[i-1][k][1],banks[0]);
      markersAt(p,x,z,h,paint,i);
      for(const [j,r] of run.rows.entries()) {
        if(j===0&&k)continue;
        if(j%12===0 || r.part!==run.rows[j+1]?.part)
          profile.push([Math.round(r.z+half),Math.round(r.y)]);
      }
    }
    outer.push(stages);
    const count=(a,b=total)=>styles.slice(a,b).reduce((n,type)=>n+styleCount[type],0);
    const stops=[0,total/4,total/2,3*total/4].map((k,j)=>({
      id:id+['','-quarter','-mid','-last'][j], label:j?k+' km':'Top',
      start:[x,level[k]+.48,k*km-half+10,0],jumps:count(k),
    }));
    p.lines.push({id,title,hint,color:markers[i],profile,stops});
  }
  const width=outer[3][0][1][0][0];
  for(const [k,drop] of drops.entries()) {
    const z=k*km-half,h=level[k];
    transfer(p,z,h,k);
    for(const side of sides) {
      const edge=side===1?outer[3][k][1]:outer[0][k][0];
      if(spec===fireline)lavaChannel(p,edge,side,z,h,drop,k);
      else if(spec===atlas)valley(p,edge,side,z,h,drop,k);
      else fence(p,edge,side);
    }
    if(spec===fireline)beacons(p,z,h,k);
    if(spec===neon)skyline(p,z,h,drop,k);
  }
  p.box(theme.skirt,-width,width,-half-.6,-half,-9,level[0]+1.9);
  finishPark(p,half,width);
  return p;
}
export const firelineRidge=()=>marathon(fireline);
export const atlasMegaPark=()=>marathon(atlas);
export const neonDivide=()=>marathon(neon);
