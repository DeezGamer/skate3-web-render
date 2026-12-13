// The four main lines run between two winding lava channels. On each
// side, a long sloped halfpipe crosses a set of kicker terraces, then
// opens onto the next flat transfer deck. All lit surfaces are rideable.
import { place, turn, bridge, arc } from './roam-kit.mjs';
import { peaks, column } from './vistas.mjs';
import { curvedGrind, flag, tunnel, waves, tabletop, rail, spine, turbine } from './coast.mjs';
import { chevrons, hip } from './courses.mjs';
import { connect } from './lines.mjs';

const sides=[-1,1],tau=2*Math.PI;
export const fireline={
  name:'FirelineRidge',hour:17.75,sky:'ffae79',
  drops:[166,156,124,141,121,147,133,161,137,119,152,159,129,149,142,163],
  routes:[
    ['ignition','Ignition','Oversized kickers into double tables','shale','boost mega double hips boost flow doubleset vert mega boost double hips flow boost double mega'],
    ['ash','Ash Run','Deep pipes and carve sections','mist','carve vert slalom carve vert hips rail vert carve slalom vert hips carve vert slalom vert'],
    ['quartz','Quartz','Long grinds and staggered transfers','agate','rail hips rail doubleset hips rail double rail slalom rail hips rail vert rail double rail'],
    ['comet','Comet','Roller sets into wide takeoffs','sand','flow doubleset flow slalom mega doubleset slalom flow boost flow doubleset mega slalom flow doubleset boost'],
  ],
  colors:{ink:'22243c',basalt:'42334a',neonGold:'ffdb59',neonFire:'ff622b',lava:'e64921',sand:'f1bf88',
    slate:'516379',ash:'8a6170',mist:'b8c8dc',shale:'c66b54',agate:'8197af',sun:'ffca79',
    jade:'228d88',ocean:'397090',ivory:'fffde1',aqua:'64f4d5',neonTeal:'69fff3',neonPink:'ff798f'},
  theme:{deck:'ink',table:'ivory',bridge:'ash',skirt:'basalt',bank:'basalt',light:'neonGold'},
  stageNames:['Crater Rim','The Narrows','Torch Valley','Glass Flats','Caldera','Jetty','Obsidian','Fire Tower',
    'West Foundry','Twin Flares','Driftwood','Switchyard','Cloud Shelf','Copper Falls','Kiln','Last Light'],
};

function outpost(p,s,z,h,k) {
  const m='neonLine'+((k+(s>0?2:0))%4);
  // A broad clear approach on the uphill end of each deck connects the
  // skate islands. Bridges run across the course above an open underpass.
  place(p,s*280,z,0,q=>{
    for(const dir of sides) {
      flag(q,dir*140,28,19,m);
      chevrons(q,dir*88,25,0,m);
    }
    if(k===0) {
      for(const x of [-110,0,110])hip(q,x,19,11,14,3.5,m);
      return;
    }
    switch((k+(s>0?4:0))%8) {
      case 0:
        tunnel(q,7,17,49,m);break;
      case 1:
        bridge(q,0,9,turn,11,30,m);break;
      case 2:
        for(const dir of sides)arc(q,dir*21,6,18,1,.7,0,tau,m);
        break;
      case 3:
        spine(q,0,9,51,20,9,m);break;
      case 4:
        for(const x of [-37,0,37])curvedGrind(q,x,8,0,m,22,47);
        break;
      case 5:
        waves(q,0,-16,35,37,3,3,m);break;
      case 6:
        for(const dir of sides)q.quarter(-45,45,9+dir*11,11,dir,'light',m);
        break;
      case 7:
        for(const dir of sides)tabletop(q,dir*26,9,15,52,6,m);
    }
    for(const dir of sides) {
      rail(q,dir*108,-12,31,m);
      hip(q,dir*129,6,9,17,6,m);
    }
  },h);
}

export function lavaChannel(p,edge,s,z,h,drop,k) {
  const region=Math.floor(k/4),accent=['neonFire','neonTeal','neonGold','neonPink'][region];
  const top=['ash','ocean','sand','basalt'][region];
  const points=[0,42,...Array.from({length:72},(_,i)=>42+927*(i+1)/72),1000];
  const at=d=>{
    const t=Math.max(0,Math.min(1,(d-42)/927));
    const y=h-drop*(t-Math.sin(t*tau)/tau);
    const b=Math.sin(t*Math.PI)**2;
    // Low-frequency bends are phase-shifted across the canyon. Heights
    // and slopes flatten as the channel meets a shared transfer deck.
    const wave=16*(1-Math.cos((3+k%3)*tau*t))*.5;
    const sway=b*36*Math.sin(t*tau*2+k);
    const crest=16*b,bank=22*b;
    const point=(x,lift=0)=>[x*s,y+lift,z+d];
    return [point(146),point(160),point(181,wave),point(222,wave),point(242),
      point(260+sway*.25,crest),point(277+sway*.72,bank),
      point(282+sway*.72,bank*.42),point(293+sway*.72,bank*.1),point(306+sway*.72),
      point(337+sway*.72),point(350+sway*.72,bank*.1),point(361+sway*.72,bank*.42),
      point(366+sway*.72,bank),point(388+sway*.36,crest),point(417),point(454)];
  };
  const rows=points.map(at),inner=rows.map(row=>row[0]);
  if(s===1)connect(p,edge,inner);else connect(p,inner,edge);
  const colors=[top,accent,'timber','shale',top,'basalt',accent,'ink',top,'slate',top,'ink',accent,'basalt',top,'ash'];
  for(let i=1;i<rows.length;i++) {
    const a=rows[i-1],b=rows[i];
    for(const [j,m] of colors.entries()) {
      const pts=[a[j],b[j],b[j+1],a[j+1]];
      p.quad(m,...(s===1?pts:pts.reverse()));
    }
    const raise=([x,y,z])=>[x,y+3,z];
    const wall=[a.at(-1),b.at(-1),raise(b.at(-1)),raise(a.at(-1))];
    p.quad(accent,...(s===1?wall:wall.reverse()));
  }
  outpost(p,s,z,h,k);
  if(k===0||k===15) {
    const d=k?1000:0,y=k?0:h,[l,r]=[s*100,s*454].sort((a,b)=>a-b);
    p.box('basalt',l,r,z+d-.24,z+d+.24,y-.5,y+3);
  }
  for(let i=0;i<8;i++) {
    const d=69+i*125,y=at(d)[0][1],scale=96+76*(.5+.5*Math.sin(k*3+i));
    peaks(p,s*(640+18*Math.cos(i)),y-90,z+d,148,scale+99,'basalt',region===3?'snow':top);
    if(i%2) {
      column(p,s*492,y-53,z+d,22,scale,'ink',17,8);
      column(p,s*492,y+scale-53,z+d,17,7,accent,16,8);
    } else if(region===1)place(p,s*444,z+d,0,q=>turbine(q,0,0,i),y);
    else {
      const x=s*435;
      p.box('basalt',x-3,x+3,z+d-4,z+d+4,y-8,y+22);
      p.box(accent,x-3.2,x+3.2,z+d-4.2,z+d+4.2,y+22,y+32);
    }
  }
}

export function beacons(p,z,h,k) {
  const tone=['neonFire','neonTeal','neonGold','neonPink'][Math.floor(k/4)];
  for(const s of sides) {
    const x=s*123;
    p.box('basalt',x-4,x+4,z+3,z+9,h-4,h+65);
    p.box(tone,x-4.2,x+4.2,z+2.8,z+9.2,h+65,h+77);
    for(let i=0;i<1+k%4;i++)p.box(tone,x-4.15,x+4.15,z+2.9,z+9.1,h+49-i*8,h+53-i*8);
  }
  // High, illuminated arches mark each quarter of the mountain.
  if(k%4===0)for(const d of [6,19,32]) {
    const point=(i,r)=>[r*Math.cos(i*Math.PI/32),h+62+r*.44*Math.sin(i*Math.PI/32),z+d];
    for(let i=0;i<32;i++) {
      const m=i%4?'ink':tone;
      const quad=[point(i,119),point(i+1,119),point(i+1,127),point(i,127)];
      p.quad(m,...quad,false);
      p.quad(m,...quad.reverse(),false);
      p.quad(tone,point(i,119),point(i+1,119),point(i+1,119).map((v,j)=>j===2?v+3:v),point(i,119).map((v,j)=>j===2?v+3:v),false);
    }
  }
}
