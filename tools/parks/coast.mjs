// One continuous 2.4 km square. Each terrace has five local riding areas.
// Local Z increases toward the sea. Open avenues connect each terrace to
// the next one, and the gold route runs all the way down the middle.
import { hip, ledge, chevrons } from './courses.mjs';
import { SkatePark, arc, bowl, bridge, paint, place, ring, spot, stairs, turn } from './roam-kit.mjs';
import { addFeature } from '../../docs/park-features.js';

const pitch=480,edge=1200,half=150;
const heights=[272,182,108,48,0];
const names=['Summit','Highlands','Downtown','Shipyards','Seafront'];
const tones=['blue','jade','rose','orange','ocean'];
const base=['ice','sage','marble','stone','sand'];
const sides=[-1,1],tau=2*Math.PI;
const center=i=>(i-2)*pitch;

// Calls are in travel-menu order within each district. The default start
// is deliberately the very top of the route, 382 m above the waterfront.
const starts=[
  [[2,'peak','Skybreak','110 m roll-in · Coast run',-210,110],
   [0,'glacier','Glacier bowl','Ice-blue clover pool',-94],
   [1,'timber','Timber ridge','Twin rollers and pine jumps',-156],
   [3,'wind','Wind farm','Turbines and a banked oval',-136],
   [4,'cloud','Cloud pipe','A giant pipe above the valley',-159]],
  [[2,'rapids','The rapids','Four rolling launch ramps',-101],
   [0,'temple','Bell garden','Pagodas and red stair rails',-97],
   [1,'quarry','Red quarry','Deep cut with an escape bank',-92],
   [3,'ranch','Switchback ranch','Staggered hips and ledges',-98],
   [4,'viaduct','The viaduct','Cross two levels of bridges',-93]],
  [[2,'central','Grand Central','Coast run under the skyway',-103],
   [0,'roofs','Sky gardens','Raised roof decks with ramps',-99],
   [1,'court','Court steps','Three stair sets and manuals',-98],
   [3,'arena','The amphitheater','Circular coping and a bowl',-100],
   [4,'college','City campus','Quad, benches and handrails',-104]],
  [[2,'jet','Jet tunnel','Gold-striped full pipe',-104],
   [0,'alloy','Alloy works','Double halfpipe and spine',-102],
   [1,'cargo','Cargo lift','Ride the shipping containers',-99],
   [3,'dry','Dry dock','Empty basin under the cranes',-100],
   [4,'switch','Rail depot','Switch rails and grind boxes',-96]],
  [[2,'breaker','Breakwater','Launch into a 25 m vert wall',-102],
   [0,'bay','Lagoon','Palm-lined kidney pool',-102],
   [1,'pier','Sunset pier','Pier stage and boardwalk grinds',-99],
   [3,'jetty','Coral circuit','Banked laps by the ocean',-98],
   [4,'dunes','Sand waves','Triple spines and beach banks',-97]],
];

function terrain(p,r,holes) {
  const z=center(r),first=r===0?-edge:z-half,last=r===4?edge:z+half;
  const y=heights[r],m=base[r];
  function panel(l,h,a,b) {
    // Shorter triangles keep local ground queries inexpensive.
    if(h-l<.001)return;
    const count=Math.ceil((h-l)/100);
    for(let j=0;j<count;j++)p.strip(m,l+(h-l)*j/count,l+(h-l)*(j+1)/count,a,b,y);
  }
  const cuts=[...new Set([first,last,z,...holes.flatMap(h=>h.slice(2))])].sort((a,b)=>a-b);
  for(let k=1;k<cuts.length;k++) {
    const a=cuts[k-1],b=cuts[k];
    let x=-edge;
    for(const [l,h] of holes.filter(g=>g[2]<b&&g[3]>a).sort((u,v)=>u[0]-v[0])) {
      if(l<x||h>edge||a<first||b>last)throw Error('Invalid cut in '+names[r]);
      panel(x,l,a,b);x=h;
    }
    panel(x,edge,a,b);
  }
}

// The contours on either side share exactly the same sample rows.
// Optional jump ribbons on the slopes leave a full-width flat shoulder.
function descent(p,r) {
  const z=center(r)+half,top=heights[r],bottom=heights[r+1],n=36;
  const level=i=>top+(bottom-top)*(.5-.5*Math.cos(i*Math.PI/n));
  // Smooth downhill grind paths run beside the roads. Keep the middle
  // lanes open so riders can take the descent without touching a rail.
  for(let j=0;j<5;j++) {
    const x=center(j),side=(j+r)%2?1:-1;
    const line=[],m=j===2?'gold':tones[r];
    for(let k=0;k<=n;k++) {
      const u=x+side*(57+18*Math.cos(k*tau/n));
      const h=level(k),d=z+5*k;
      line.push([u,h+.84,d]);
      if(k%3===0)p.box('ink',u-.105,u+.105,d-.105,d+.105,h-.28,h+.8);
      if(k===0)continue;
      const [v,y,a]=line[k-1];
      const at=(v,y,z,s)=>[v+.135*s,y,z];
      p.quad(m,at(v,y,a,-1),at(u,h+.84,d,-1),at(u,h+.84,d,1),at(v,y,a,1));
      for(const s of sides) {
        const wall=[at(v,y-.18,a,s),at(v,y,a,s),at(u,h+.84,d,s),at(u,h+.66,d,s)];
        p.quad(m,...(s===1?wall:wall.reverse()));
      }
      const l=level(k-1)+.025,b=h+.025;
      p.quad(j===2?'gold':'aqua',[v-7,l,a],[u-7,b,d],[u+7,b,d],[v+7,l,a],false);
      p.quad('midnight',[v-6.2,l+.015,a],[u-6.2,b+.015,d],[u+6.2,b+.015,d],[v+6.2,l+.015,a],false);
    }
    p.grind(line);
  }
  const route=(x,w,i,y,v,m)=>{
    const a=z+i*5;
    p.strip(m,x-w,x+w,a,a+5,y+.035,v+.035,false);
  };
  for(let i=0;i<n;i++) {
    const y=level(i),v=level(i+1),a=z+i*5;
    for(let j=0;j<5;j++) {
      const x=center(j);
      for(let t=-240;t<240;t+=120)p.strip(i%12===0?'light':base[r],x+t,x+t+120,a,a+5,y,v);
      route(x,19,i,y,v,j===2?'ink':'slate');
      for(const s of sides) {
        route(x+17*s,.8,i,y,v,j===2?'gold':'white');
        if(i%6<3)route(x+10*s,.23,i,y,v,'white');
      }
      // A smooth pop over the last third of the hill, on alternating
      // shoulders. The through roads stay clear even at high speed.
      if(i>=16&&i<34) {
        const u=x+((j+r)%2?-86:86);
        const kick=k=>6.7*Math.sin((k-16)*Math.PI/18)**2;
        const b=y+kick(i),c=v+kick(i+1);
        p.strip(i===24||i===25?'gold':'timber',u-16,u+16,a,a+5,b,c);
        p.quad(tones[r],[u-16,y,a],[u-16,v,a+5],[u-16,c,a+5],[u-16,b,a]);
        p.quad(tones[r],[u+16,v,a+5],[u+16,y,a],[u+16,b,a],[u+16,c,a+5]);
      }
    }
    for(let j=1;j<5;j++){
      const x=-edge+j*pitch;
      route(x,21,i,y,v,'midnight');
      for(const s of sides)route(x+s*18,.54,i,y,v,'aqua');
    }
    for(const s of sides) {
      const x=s*edge;
      const face=[[x,y,a],[x,y+3,a],[x,v+3,a+5],[x,v,a+5]];
      p.quad('ink',...(s<0?face:face.reverse()));
      route(x-s,1,i,y,v,'white');
    }
  }
}

function rail(p,x,a,b,m,h=.74) {
  // A single spline per rail. Space supports farther apart on long grinds.
  p.box(m,x-.083,x+.083,a,b,h-.14,h);
  p.grind([[x,h,a],[x,h,b]]);
  const n=Math.ceil((b-a)/10);
  for(let i=0;i<=n;i++) {
    const z=a+.32+(b-a-.64)*i/n;
    p.box('ink',x-.068,x+.068,z-.075,z+.075,0,h-.13);
  }
}
function waves(p,x,a,b,w,h,n,m) {
  const count=n*16;
  const path=Array.from({length:count+1},(_,i)=>[a+(b-a)*i/count,h*(1-Math.cos(i*Math.PI/8))*.5]);
  p.profile(x-w,x+w,path,i=>i%16===8?m:'timber',m,0,m);
}
function spine(p,x,z,w,d,h,m) {
  p.profile(x-w,x+w,[[z-d,0],[z-d*.55,h*.16],[z-1,h],[z+1,h],[z+d*.55,h*.16],[z+d,0]],'light',m,0,m);
  for(const v of [-1,1])p.grind([[x-w,h,z+v],[x+w,h,z+v]]);
}
function tunnel(p,z,r,length,m) {
  // Faceted ribs are painted directly onto the cylindrical surface.
  const point=(i,d,w)=>[w*Math.sin(i*tau/48),r-w*Math.cos(i*tau/48),z+d];
  const a=-length/2,b=length/2;
  for(let i=0;i<48;i++) {
    const k=i+1;
    for(let j=0;j<9;j++) {
      const u=a+length*j/9,v=a+length*(j+1)/9;
      p.quad(j%4===0&&i%12<6?m:i%12===0?'aqua':'light',point(i,u,r),point(i,v,r),point(k,v,r),point(k,u,r));
    }
    const w=r+.7;
    p.quad('slate',point(k,a,w),point(k,b,w),point(i,b,w),point(i,a,w));
    p.quad(m,point(i,a,r),point(k,a,r),point(k,a,w),point(i,a,w));
    p.quad(m,point(k,b,r),point(i,b,r),point(i,b,w),point(k,b,w));
  }
}
function tabletop(p,x,z,w,len,h,m) {
  const a=len*.5;
  p.profile(x-w,x+w,[[z-a,0],[z-.36*a,h],[z+.36*a,h],[z+a,0]],'light',m,0,m);
  for(const s of sides)p.grind([[x+s*w,h,z-.36*a],[x+s*w,h,z+.36*a]]);
}

// Downhill launch with a continuous landing and a flat runout.
function launch(p,a,w,start,roll,down,kick,len,deck,land,m) {
  const track=[[a,start],[a+roll,start]];
  function blend(d,h) {
    const [z,y]=track.at(-1);
    for(let i=1;i<=32;i++)track.push([z+i*d/32,y+(h-y)*(.5-.5*Math.cos(Math.PI*i/32))]);
  }
  blend(down,kick*.38);
  const lip=track.at(-1)[0]+10;
  for(let i=0;i<=16;i++)track.push([lip+i*len/16,kick*(.38+.62*(i/16)**2)]);
  track.push([lip+len+deck,kick]);
  blend(land,0);
  p.profile(-w,w,track,i=>i===50?'gold':i===51?m:i%9===0?'light':'timber','ink',0,m);
  for(const s of sides) {
    const x=s*(w-2);
    for(let i=1;i<track.length;i++) {
      const [u,y]=track[i-1],[v,h]=track[i];
      p.strip('gold',x-.65,x+.65,u,v,y+.045,h+.045,false);
    }
    railOnDeck(p,s*w,a+1,a+roll-1,start,m);
  }
  chevrons(p,0,a+roll-7,start,'gold');
}
function railOnDeck(p,x,z0,z1,y,m) {
  place(p,x,0,0,q=>rail(q,0,z0,z1,m,1.1),y);
}
function crosswalk(p,z,m) {
  paint(p,'midnight',-240,240,z-13,z+13);
  for(const s of sides) {
    paint(p,m,-240,240,z+s*11-.48,z+s*11+.48,.016);
    for(let x=-210;x<215;x+=35)paint(p,'white',x-6,x+6,z+s*1.6-.24,z+s*1.6+.24,.019);
  }
}

function tower(p,x,z,w,d,h,m) {
  p.box(m,x-w,x+w,z-d,z+d,0,h);
  p.box('ink',x-w-.6,x+w+.6,z-d-.6,z+d+.6,h,h+1.6);
  p.box('stone',x-w*.7,x+w*.4,z-d*.7,z+d*.38,h+1.6,h+5.6);
  for(let y=5;y<h-2;y+=7) {
    const tint=y%3?'glass':'window';
    for(const s of sides) {
      const a=x+s*(w+.065),b=z+s*(d+.065);
      const west=[[a,y,z-d+1],[a,y+3,z-d+1],[a,y+3,z+d-1],[a,y,z+d-1]];
      const front=[[x-w+1,y,b],[x+w-1,y,b],[x+w-1,y+3,b],[x-w+1,y+3,b]];
      p.quad(tint,...(s===1?west:west.reverse()),false);
      p.quad(tint,...(s===1?front:front.reverse()),false);
    }
  }
}

function flag(p,x,z,y,m) {
  p.box('ink',x-.18,x+.18,z-.18,z+.18,0,y);
  p.box(m,x,x+8,z-.08,z+.08,y-6,y,false);
  p.box('white',x,x+8,z-.1,z+.1,y-2,y-1.3,false);
}

function gate(p,z,w,h,m) {
  for(const s of sides) {
    const x=w*s;
    p.box('ink',x-1.3,x+1.3,z-1.1,z+1.1,0,h);
    p.box(m,x-1.35,x+1.35,z-1.15,z+1.15,1,h*.55);
  }
  p.box(m,-w-3,w+3,z-1.5,z+1.5,h,h+4);
  for(let i=-3;i<=3;i++)p.box('white',i*4-1,i*4+1,z-1.6,z+1.6,h+.35,h+3.65,false);
}

function pine(p,x,z,size) {
  // A collidable trunk and a low-poly canopy.
  p.box('trunk',x-.4,x+.4,z-.4,z+.4,0,size*2.2);
  for(let j=0;j<2;j++) {
    const pt=i=>[x+size*(1.45-.35*j)*Math.cos(i*tau/7),size*(1+j*1.23),z+size*(1.45-.35*j)*Math.sin(i*tau/7)];
    for(let i=0;i<7;i++)p.tri(j?'mint':'pine',pt(i+1),pt(i),[x,size*(3.7+1.12*j),z],false);
  }
}

function palm(p,x,z,h) {
  p.box('trunk',x-.4,x+.4,z-.4,z+.4,0,h);
  for(let i=0;i<8;i++) {
    const a=tau*i/8;
    const leaf=(u,v,y)=>[x+Math.sin(a)*u+Math.cos(a)*v,h+y,z+Math.cos(a)*u-Math.sin(a)*v];
    const pts=[leaf(0,0,0),leaf(4,-1.8,.8),leaf(9,0,i%2?-.7:-3),leaf(4,1.8,.8)];
    p.quad('mint',...pts,false);p.quad('pine',...pts.reverse(),false);
  }
}

function crane(p,x,z,m) {
  p.box('ink',x-5,x+5,z-5,z+5,0,6);
  p.box(m,x-2,x+2,z-2,z+2,6,61);
  p.box('slate',x-20,x+68,z-1.4,z+1.4,53,57);
  p.box('glass',x-3,x+8,z-4,z+4,47,53);
  p.box(m,x-22,x-12,z-3,z+3,47,60);
  for(let i=-1;i<=7;i++)p.box(m,x+i*8,x+i*8+4,z-1.6,z+1.6,53,57,false);
  for(const dx of [43,55])p.box('graphite',x+dx-.12,x+dx+.12,z-.1,z+.1,31,55,false);
  p.box('fire',x+40,x+58,z-4,z+4,24,31,false);
}

function turbine(p,x,z,phase) {
  p.box('white',x-1.4,x+1.4,z-1.4,z+1.4,0,82);
  p.box('ocean',x-3,x+3,z-3,z+3,80,86);
  for(let j=0;j<3;j++) {
    const a=j*tau/3+phase;
    const point=(r,w)=>[x+Math.sin(a)*r+Math.cos(a)*w,83+Math.cos(a)*r-Math.sin(a)*w,z-3.2];
    const blade=[point(0,0),point(10,-3),point(37,-.3),point(11,2)];
    p.quad('snow',...blade,false);p.quad('snow',...blade.reverse(),false);
  }
}

// Secondary yards frame each spot. The inner aprons are open for transfers.
// Leave the two cross streets and both outside avenues unobstructed.
function yards(p,r,col) {
  const m=tones[r];
  for(const s of sides) {
    const x=s*150;
    const variation=(r*3+col*2+(s>0?2:0))%7;
    place(p,x,0,0,q=>{
      if(variation===0) {
        q.quarter(-30,30,52,12,1,'light',m);
        q.quarter(-30,30,-52,9,-1,'light','coral');
        spine(q,0,0,25,20,5,m);
      } else if(variation===1) {
        for(const j of sides) {
          hip(q,j*18,j*30,15,17,3.6,m);
          ledge(q,j*23,-j*33-18,36,2.1,.72,'slate');
        }
        rail(q,0,-33,33,'gold');
      } else if(variation===2) {
        waves(q,0,-63,63,16,3.6,4,m);
        for(const j of sides)rail(q,j*23,-50,50,m);
      } else if(variation===3) {
        bridge(q,0,0,0,8.2,18,m);
        for(const j of sides)place(q,0,j*9,turn,t=>rail(t,0,-32,32,'coral'));
      } else if(variation===4) {
        place(q,0,0,s*turn,t=>t.quarter(-58,58,11,12,1,'light',m));
        for(const z of [-34,34])hip(q,-16*s,z,12,21,3.8,'gold');
        rail(q,0,-26,26,m);
      } else if(variation===5) {
        for(const j of sides) {
          tabletop(q,17*j,26*j,11,45,4.5,m);
          rail(q,-j*19,26*j-22,26*j+22,'ink');
        }
        rail(q,0,-55,55,'gold');
      } else {
        for(let i=-2;i<=2;i++) {
          if(i%2===0)ledge(q,i*12,-48+i*8,80,1.5,.45+.1*(2+i),m);
          else rail(q,i*12,-54,48,'gold');
        }
      }
    });
    for(const t of sides) {
      const z=t*91;
      if(r===0) {
        for(let i=0;i<4;i++)pine(p,s*(111+i*27),z+t*(i%2*8),4+(i+col)%3);
      } else if(r===1) {
        if(t===1)tower(p,x,z,18,13,14+(col%3)*7,'brick');
        else for(const i of [-1,0,1])pine(p,x+34*i,z,4.5);
      } else if(r===2) {
        tower(p,x,z,25,16,34+((col*5+s*3+t*2+11)%9)*14,(s===t?'slate':'light'));
        if(s===t)tower(p,x-s*42,z,12,13,27+13*col,'brick');
      } else if(r===3) {
        if(s===-1&&t===-1)crane(p,x-21,z,'gold');
        else {
          p.box('ink',x-17,x+17,z-9,z+9,0,9);
          p.box(s===t?'coral':'jade',x-17,x+17,z-9,z+9,9,17);
          for(let k=-14;k<=14;k+=4)p.box('white',x+k,x+k+.22,z-9.08,z+9.08,10,16,false);
        }
      } else {
        for(const j of [-1,0,1]) {
          palm(p,x+j*32,z,11+3*((j+col+2)%3));
          ledge(p,x+j*32+6,z-6,12,1,.54,'ocean');
        }
      }
      hip(p,s*97,t*63,9,16,2.6,t===s?m:'gold');
    }
    // Angled transfer to the next block plus two long grind approaches.
    for(const t of sides) {
      place(p,s*197,t*57,-t*s*.34,q=>ledge(q,0,-21,42,1.1,.62,'ink'));
      rail(p,s*93,t*23-15,t*23+15,'gold');
    }
    paint(p,'midnight',s>0?219:-240,s>0?240:-219,-150,150);
    paint(p,'aqua',s*222-.65,s*222+.65,-150,150,.016);
    for(let z=-95;z<105;z+=25)paint(p,'white',s*231-.22,s*231+.22,z,z+11,.018);
  }
}

function mainRoute(p,r) {
  // Wide central gold corridor. The bridge in Downtown and tube in
  // Shipyards deliberately leave the surface below open end to end.
  for(const s of sides) {
    paint(p,'ink',s*26-5,s*26+5,-150,r===4?218:150,.024);
    paint(p,'gold',s*26-1,s*26+1,-150,r===4?218:150,.04);
    if(r!==0)rail(p,37*s,-68,62,'gold');
    for(const t of sides)hip(p,s*62,t*47,18,22,4.3,tones[r]);
  }
  if(r===0) {
    launch(p,-233,23,110,44,160,22,36,36,62,'blue');
    for(const s of sides) {
      for(let i=0;i<5;i++)flag(p,s*32,-201+29*i,46-i*5,'gold');
      turbine(p,s*67,-155,s*.4);
    }
  } else if(r===1) {
    waves(p,0,-79,81,19,4.1,4,'gold');
    gate(p,96,25,24,'jade');
  } else if(r===2) {
    bridge(p,0,0,turn,15,25,'gold');
    for(const s of sides) {
      gate(p,s*88,22,19,'rose');
      place(p,0,s*49,0,q=>tabletop(q,0,0,13,36,2.7,'gold'));
    }
  } else if(r===3) {
    tunnel(p,0,22,146,'gold');
    for(const s of sides)crane(p,s*60,-83,'orange');
  } else {
    tabletop(p,0,-43,17,48,4,'gold');
    waves(p,0,18,86,15,4,2,'ocean');
    p.quarter(-73,73,151,25,1,'timber','gold');
    for(const s of sides)palm(p,53*s,119,19);
  }
}

function curvedGrind(p,x,z,yaw,m,w=12,l=42) {
  place(p,x,z,yaw,q=>addFeature(q,{kind:'snake',w,l,h:.73},m));
}
function street(p,m) {
  for(let i=-2;i<=2;i++) {
    const x=i*27;
    if(i%2)curvedGrind(p,x,-16,0,m,15,102);
    else {
      rail(p,x,-61,-13,m);
      ledge(p,x,3,53,1.5,.69,'ink');
    }
    tabletop(p,x,82,9,22,1.8,m);
  }
}
function circuit(p,m,trees=false) {
  addFeature(p,{kind:'loop',w:161,l:174,h:6,lift:0},m);
  for(let k=0;k<6;k++) {
    const x=Math.cos(k*tau/6)*37,z=Math.sin(k*tau/6)*38;
    if(trees)pine(p,x,z,4.7);
    else palm(p,x,z,15);
  }
  addFeature(p,{kind:'volcano',w:33,l:33,h:6.6},'gold');
  for(const s of sides)place(p,s*23,0,0,q=>rail(q,0,-16,16,'gold'));
}
function cut(p,style,m,h,w=62) {
  bowl(p,0,0,w,69,h,style,m,'light',turn);
  for(const s of sides) {
    rail(p,s*75,-49,29,m);
    place(p,0,s*80,turn,q=>{
      ledge(q,0,19,28,1.2,.6,'ink');
      ledge(q,0,-47,28,1.2,.6,'ink');
    });
  }
}
function peakSide(p,col) {
  for(const s of sides) {
    pine(p,s*62,-162,5.2);pine(p,s*88,-198,4);
    place(p,s*153,-180,turn,q=>spine(q,0,0,24,29,7,'blue'));
  }
  if(col===0) {
    cut(p,'clover','blue',11);
    p.quarter(-49,49,-176,12,-1,'snow','blue');
  } else if(col===1) {
    for(const s of sides) {
      waves(p,28*s,-101,64,19,5+s,4,'jade');
      for(let i=0;i<4;i++)pine(p,68*s,-78+i*47,4);
    }
    rail(p,0,-77,64,'gold');
    spine(p,0,89,57,14,5,'jade');
  } else if(col===3) {
    circuit(p,'blue',true);
    for(const s of sides)turbine(p,75*s,-137,s*.5);
  } else {
    tunnel(p,-35,26,154,'aqua');
    for(const s of sides) {
      rail(p,s*43,-83,54,'blue');
      tabletop(p,s*65,7,12,62,5,'aqua');
    }
    hip(p,0,76,22,22,5.1,'blue');
  }
}
function highland(p,col) {
  if(col===0) {
    stairs(p,0,-31,0,15,'coral',18);
    stairs(p,0,66,0,10,'gold',12);
    for(const s of sides) {
      for(const z of [-29,47]) {
        const x=54*s;
        for(let k=0;k<3;k++) {
          const w=16-k*3,y=k*11;
          p.box('brick',x-w,x+w,z-w,z+w,y,y+10);
          p.box('ink',x-w-4,x+w+4,z-w-4,z+w+4,y+10,y+11);
        }
        flag(p,x,z,50,'coral');
      }
      ledge(p,s*25,-18,46,1.8,.7,'ink');
    }
  } else if(col===1) {
    cut(p,'kidney','rust',14,67);
    for(const s of sides)place(p,0,s*94,turn,q=>hip(q,0,55,8,16,3,'brick'));
  } else if(col===3) {
    for(let j=0;j<4;j++) {
      const x=j%2?16:-16,z=-61+j*41;
      hip(p,x,z,24,18,3.4+j*.8,j%2?'gold':'jade');
      rail(p,-x*2,z-13,z+13,'ink');
    }
    for(const s of sides)waves(p,64*s,-72,72,10,3.5,5,'jade');
  } else {
    bridge(p,0,0,0,6,17,'jade');bridge(p,0,0,turn,17,21,'gold');
    for(const s of sides)for(const t of sides) {
      hip(p,s*45,t*46,21,24,4,'stone');
      ledge(p,s*45,t*77-8,16,1.2,.55,'ink');
    }
  }
}
function downtown(p,col) {
  if(col===0) {
    for(const i of [-1,0,1]) {
      const h=i===0?12:7,x=i*47;
      p.profile(x-16,x+16,[[-77,0],[-36,h],[29,h],[71,0]],'light','ink',0,'rose');
      for(const s of sides)railOnDeck(p,x+14*s,-34,27,h,'gold');
      place(p,x,0,0,q=>hip(q,0,0,10,13,2.35,'rose'),h);
    }
  } else if(col===1) {
    for(const i of [-1,0,1]) {
      const x=i*48;
      stairs(p,x,-28+9*i,0,13+i*4,'rose',17);
      stairs(p,x,54-10*i,0,8-i*3,'gold',15);
      rail(p,x+9,69,97,'ink');
    }
  } else if(col===3) {
    cut(p,'round','rose',8,59);
    for(let i=0;i<4;i++)arc(p,0,0,76,3,.65,i*turn+.31,(i+1)*turn-.31,'rose');
  } else {
    for(let i=0;i<4;i++) {
      arc(p,0,0,34,2,.55,i*turn+.18,(i+1)*turn-.18,'brick');
      place(p,0,0,turn*i,q=>{
        for(const s of sides)ledge(q,s*17,45,30,1.5,.56,'ink');
        hip(q,0,59,10,14,2.4,'rose');
        pine(q,43,42,4);
      });
    }
    place(p,0,0,turn,q=>rail(q,0,-18,18,'gold'));
  }
}
function docks(p,col) {
  if(col===0) {
    for(const s of sides)place(p,0,0,s*turn,q=>{
      q.quarter(-84,84,45,15,1,'timber','orange');
      rail(q,-65,7,33,'gold');
    });
    spine(p,0,0,39,18,6.8,'orange');
    for(const z of [-51,55])hip(p,0,z,16,13,3.5,'slate');
  } else if(col===1) {
    for(let i=-3;i<=3;i++) {
      const x=i*21,h=4.2*(1+(i+3)%3),m=['rust','gold','blue'][ (i+3)%3 ];
      p.profile(x-7,x+7,[[-81,0],[-41,h],[39,h],[79,0]],'light',m,0,m);
      for(const s of sides) {
        p.grind([[x+7*s,h,-41],[x+7*s,h,39]]);
        for(let j=-39;j<39;j+=6) {
          const u=x+7*s;
          p.box('ink',u-.05,u+.05,j,j+.35,0,h-.3,false);
        }
      }
      railOnDeck(p,x+4,-38,34,h,'ink');
    }
  } else if(col===3) {
    cut(p,'lagoon','orange',9.6);
    crane(p,-82,59,'gold');
  } else {
    street(p,'gold');
    gate(p,13,77,17,'orange');
  }
}
function beach(p,col) {
  if(col===0)cut(p,'kidney','jade',6.8);
  if(col===1) {
    street(p,'coral');
    for(const s of sides)place(p,s*64,-4,0,q=>q.quarter(-12,12,99,6,1,'timber','ocean'));
  }
  if(col===3)circuit(p,'coral');
  if(col===4) {
    for(const j of [-1,0,1])spine(p,0,j*56,43,17,4.5+j,'ocean');
    for(const s of sides)waves(p,s*64,-73,73,12,3.7,4,'coral');
  }
  for(const s of sides) {
    p.quarter(s*61-33,s*61+33,188,13,1,'timber','ocean');
    place(p,s*60,155,turn,q=>curvedGrind(q,0,0,0,'coral',9,64));
  }
}
function boardwalk(p,col) {
  paint(p,'timber',-219,219,211,236);
  for(let i=-204;i<=204;i+=12)paint(p,'darkwood',i,i+.3,211,236,.015);
  place(p,0,222,turn,q=>rail(q,0,-172,172,'ocean'));
  for(const s of sides) {
    hip(p,s*132,160,21,19,5,'coral');
    palm(p,s*170,176,17);
    palm(p,s*192,197,12);
    ledge(p,s*193,133,33,1.5,.58,'ocean');
    flag(p,s*190,235,14,col%2?'ocean':'coral');
  }
}

function lighthouse(p,x,z) {
  // Red and ivory beacons mark both ends of the long seaside promenade.
  const pt=(i,h,r)=>[x+r*Math.cos(i*tau/16),h,z+r*Math.sin(i*tau/16)];
  for(let j=0;j<7;j++)for(let i=0;i<16;i++) {
    const y=j*11-5,r=20-j*1.45;
    p.quad(j%2?'coral':'ivory',pt(i,y,r),pt(i,y+11,r-1.45),pt(i+1,y+11,r-1.45),pt(i+1,y,r),false);
  }
  for(let i=0;i<16;i++) {
    p.quad('ink',pt(i,72,15),pt(i,76,15),pt(i+1,76,15),pt(i+1,72,15),false);
    p.quad('neonWhite',pt(i,76,9),pt(i,88,9),pt(i+1,88,9),pt(i+1,76,9),false);
    p.tri('coral',pt(i+1,88,15),pt(i,88,15),[x,101,z],false);
  }
}
function vista(p) {
  // Snow ridge beyond the summit, distant harbor and sailboats at the sea.
  p.strip('deep',-3300,3300,-2400,3900,-5,-5,false);
  for(let j=-7;j<=7;j++) {
    const x=j*208,z=-1440-40*(j%2),h=200+Math.abs(j*37)%170;
    const pt=(a,t)=>[x+Math.cos(a*tau/9)*234*(1-t),260+t*h,z+Math.sin(a*tau/9)*219*(1-t)];
    for(let i=0;i<9;i++) {
      p.quad('slate',pt(i,0),pt(i,.68),pt(i+1,.68),pt(i+1,0),false);
      p.tri('snow',pt(i+1,.68),pt(i,.68),pt(0,1),false);
    }
    const b=1325+(j*j%7)*32;
    p.box('ivory',x-24,x+24,b-5,b+5,-6,2,false);
    const sail=[[x-18,2,b],[x,44,b],[x+22,2,b]];
    p.tri(j%2?'white':'coral',...sail,false);
    p.tri('ivory',...sail.reverse(),false);
  }
  for(const s of sides) {
    lighthouse(p,s*945,1249);
    for(let j=-5;j<=5;j++)p.town(s*1275-36,j*80,70,61,82+Math.abs(j*91)%140,j%2?'slate':'stone');
    for(let j=0;j<4;j++)place(p,s*1240,-1000+j*110,0,q=>turbine(q,0,0,s*.24),heights[0]);
    const x=s*edge;
    for(let i=0;i<5;i++) {
      const a=center(i)-(i===0?240:150),b=center(i)+(i===4?240:150);
      p.box('ink',x-1,x+1,a,b,-5,heights[i]+2.5);
      p.box(tones[i],x-1.1,x+1.1,a,b,heights[i]+2.5,heights[i]+3);
    }
  }
  p.box('ink',-edge,edge,-edge-1,-edge+1,-5,heights[0]+3);
  p.box('ocean',-edge,edge,edge-1,edge+1,-5,1.4);
}

export function skybreakCoast() {
  const spots=starts.flatMap((group,r)=>group.map(([col,id,label,hint,z,lift=0])=>({
    ...spot(id,label,hint,center(col),center(r)+z,0,heights[r]+lift),district:names[r],
  })));
  const p=new SkatePark('SkybreakCoast',edge,-edge,edge,15.5,'8bc7ee',spots);
  Object.assign(p.colors,{sage:'a8c6b1',marble:'d1d6df',deep:'288ca3',fire:'df643d',side:'394659',wood:'d69b67'});
  p.districts=names;
  const identity=[peakSide,highland,downtown,docks,beach];
  for(let r=0;r<5;r++) {
    const holes=[],z=center(r);
    for(let col=0;col<5;col++) {
      const x=center(col);
      place(p,x,z,0,q=>{
        q.holes=[];
        crosswalk(q,-129,tones[r]);
        crosswalk(q,129,tones[r]);
        yards(q,r,col);
        if(col===2)mainRoute(q,r);
        else identity[r](q,col);
        if(r===4)boardwalk(q,col);
        if(r===0&&col===2) {
          for(const s of sides)for(let k=0;k<5;k++)pine(q,s*(116+21*k),-173-k*8,6);
        }
        for(const [a,b,c,d] of q.holes)holes.push([x+a,x+b,z+c,z+d]);
        if(r>0||col!==2)chevrons(q,0,-138,.06,col===2?'gold':'aqua');
        if(r<4)chevrons(q,0,130,.06,col===2?'gold':'aqua');
        if(r<4&&col!==2)for(const s of sides)flag(q,s*27,140,16,tones[r]);
      },heights[r]);
    }
    terrain(p,r,holes);
    if(r<4)descent(p,r);
  }
  vista(p);
  return p;
}

export { launch, tabletop, waves, spine, tunnel, gate, flag, pine, palm, curvedGrind, rail, turbine, tower, crane, circuit };
