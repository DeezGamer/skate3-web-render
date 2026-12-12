import { Park } from './geometry.mjs';
import { chevrons, perimeter, hip, ledge } from './courses.mjs';
const pi=Math.PI;
const sides=[-1,1];
const smooth=t=>(1-Math.cos(pi*t))/2;

// The same longitudinal samples drive the visible surface, side panels,
// lane markings and collision. Landing tables also catch short transfers.
class Line {
  constructor(z,y,run) { this.path=[[z,y],[z+run,y]]; }
  flat(distance) {
    const [z,y]=this.path.at(-1);
    this.path.push([z+distance,y]);return this;
  }
  change(distance,h,fn) {
    const [z,y]=this.path.at(-1),n=Math.max(16,Math.ceil(distance/1.5));
    for(let i=1;i<=n;i++)this.path.push([z+distance*i/n,y+(h-y)*fn(i/n)]);
    return this;
  }
  down(distance,y) {return this.change(distance,y,smooth);}
  launch(distance,rise,table) {
    return this.change(distance,this.path.at(-1)[1]+rise,t=>t*t).flat(table);
  }
}
function stripe(p,path,x,m,width=.15) {
  for(let i=1;i<path.length;i++) {
    const [z,y]=path[i-1],[d,h]=path[i];
    p.strip(m,x-width,x+width,z,d,y+.018,h+.018,false);
  }
}
function start(p,w,z,h,color) {
  p.box('graphite',-w,w,z,z+.29,h,h+1.42);
  p.box(color,-w,w,z,z+.29,h+1.42,h+1.58);
  chevrons(p,0,z+11,h,'white');
}
function gates(p,x,z,y,h,m) {
  for(const sign of sides) {
    const u=x*sign;
    p.box('graphite',u-.24,u+.24,z-.25,z+.25,y-1,y+h);
    for(let i=0;i<3;i++)p.box(m,u-.29,u+.29,z-.3,z+.3,y+h-2.5+i,y+h-1.83+i,false);
    p.box(m,u-.9,u+.9,z-.17,z+.17,y+h,y+h+2.3,false);
  }
}

// Cloudbreaker. Three crest heights on a 400+ metre course, with a long
// launch lane flanked by two mellower jumps that merge on every landing.
export function cloudbreaker() {
  const p=new Park('Cloudbreaker',[0,68.48,-171,0],13.1,'9fdafa');
  Object.assign(p.colors,{azure:'246aad',poppy:'ff5338',butter:'ffe089',denim:'405e87',fog:'e4f3ff'});
  function aerial(boost) {
    return new Line(-182,68,19).down(87,24).flat(11)
      .launch(16,8*boost,23).down(47,15).flat(12)
      .launch(14,6.4*boost,18).down(44,7).flat(16)
      .launch(12,5*boost,13).down(42,0).flat(53).path;
  }
  const fast=aerial(1),easy=aerial(.46);
  p.profile(-9,9,fast,i=>i%16===0?'darkwood':'timber','denim',null,'lemon');
  for(const s of sides) {
    const x=s*15;
    p.profile(x-6,x+6,easy,'light','azure',null,'poppy');
    for(let i=1;i<fast.length;i++) {
      const [z,y]=fast[i-1],[d,h]=fast[i],[,j]=easy[i-1],[,k]=easy[i];
      const inside=[[9*s,j,z],[9*s,k,d],[9*s,h,d],[9*s,y,z]];
      const outer=[[21*s,0,z],[21*s,0,d],[21*s,k,d],[21*s,j,z]];
      p.quad('poppy',...(s>0?inside.reverse():inside));
      p.quad('denim',...(s>0?outer.reverse():outer));
    }
    stripe(p,fast,6.6*s,'white');
    stripe(p,easy,19.4*s,'azure',.27);
    for(const [z,end,y] of [[-180,-165,68],[-49,-26,24+8*.46],[47,65,15+6.4*.46],[137,150,7+5*.46],[199,235,0]]) {
      p.rail(x,z+1,end-1,y,y,'poppy',.7);
    }
    // Long lower freeride lanes and ground-level recovery area.
    const lane=s*30;
    p.strip('azure',lane-9,lane+9,-182,266,0);
    for(let i=0;i<7;i++) {
      const z=-150+i*54;
      p.profile(lane-6,lane+6,[[z,0],[z+9,3],[z+16,3],[z+25,0]],'light','denim',0,'lemon');
      p.rail(lane,z+27,z+44,0,0,'lemon');
    }
    p.quarter(lane-8,lane+8,239,6,1,'pavement','poppy');
    for(let i=0;i<10;i++) {
      const z=-190+i*51,u=s*(55+i*13%27),y=12+(i*31+(s+1)*9)%57;
      balloon(p,u,y,z,6+i%4,i%2?'poppy':'azure');
      for(let j=0;j<3;j++) {
        const a=u+s*(j*14+10);
        p.box('fog',a-11,a+11,z-17+j*6,z+22+j*6,1+i%3*6,8+j*3.4+i%3*6,false);
      }
    }
  }
  for(const [z,y] of [[-165,68],[-67,24],[-39,27.68],[29,15],[117,7],[208,0]])gates(p,20.2,z,y,5,'poppy');
  const last=fast.at(-1)[0];
  p.quad('denim',[-21,0,-182],[-21,68,-182],[21,68,-182],[21,0,-182]);
  start(p,21,-182,68,'poppy');
  p.strip('light',-21,21,last,266,0);
  p.quarter(-21,21,last,13,1,'timber','poppy');
  chevrons(p,0,207,0,'poppy');
  p.strip('ice',-165,165,-260,300,-3,-3,false);
  perimeter(p,39,-182,266,'poppy');
  return p;
}

function balloon(p,x,y,z,r,paint) {
  const profile=[[.11,0],[.5,.45],[.92,1],[1,1.45],[.84,1.93],[.51,2.21],[0,2.34]];
  const point=(i,k)=>{
    const [w,h]=profile[k],a=2*pi*i/16;
    return [x+w*r*Math.cos(a),y+h*r,z+w*r*Math.sin(a)];
  };
  for(let i=0;i<16;i++)for(let j=1;j<profile.length;j++)
    p.quad(i%2?paint:'white',point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1),false);
  p.box('darkwood',x-1.4,x+1.4,z-1.4,z+1.4,y-3.4,y-1.7,false);
  for(const side of sides)p.box('graphite',x+side-.07,x+side+.07,z-.07,z+.07,y-2,y+2,false);
}

// A continuous downhill halfpipe. The walls and floor share the entire
// vertical profile, so carving across the flat does not hit an interior seam.
export function glacierRun() {
  const p=new Park('GlacierRun',[0,54.48,-157,0],10.35,'c4e1fc');
  Object.assign(p.colors,{frost:'c4ecff',lagoon:'1f99d1',polar:'385b90',safety:'f44434',crystal:'6bbfec'});
  const path=new Line(-168,54,20).down(76,20).flat(12).launch(10,3.6,12)
    .down(43,15).flat(14).launch(11,4.4,16).down(46,8).flat(17)
    .launch(10,3.8,16).down(50,0).flat(48).path;
  const [finish]=path.at(-1);
  const wall=(k,s,z,y)=>{
    const a=k/16*1.48;
    return [s*(7+8*Math.sin(a)),y+8*(1-Math.cos(a)),z];
  };
  const end=wall(16,1,0,0),edge=end[0],rise=end[1];
  p.profile(-7,7,path,'snow','frost',null);
  for(const s of sides) {
    stripe(p,path,s*5.8,'lagoon',.16);
    for(let i=1;i<path.length;i++) {
      const [z,y]=path[i-1],[d,h]=path[i];
      for(let k=0;k<16;k++) {
        const face=[wall(k,s,z,y),wall(k,s,d,h),wall(k+1,s,d,h),wall(k+1,s,z,y)];
        p.quad(k===15?'safety':k===13?'polar':k<5?'snow':k<9?'frost':'crystal',...(s>0?face:face.reverse()));
      }
      const q=[[s*edge,y+rise,z],[s*edge,h+rise,d],[s*35,h+rise,d],[s*35,y+rise,z]];
      p.quad('frost',...(s>0?q:q.reverse()));
      const border=[[s*35,y+rise,z],[s*35,y+rise+1.6,z],[s*35,h+rise+1.6,d],[s*35,h+rise,d]];
      p.quad('lagoon',...(s>0?border.reverse():border));
      if(d-z>8)p.rail(s*22,z+.7,d-.7,y+rise,h+rise,'polar');
    }
    // Avoid very long grind splines on the transitions.
    for(let i=0;i<path.length-1;i+=16)p.grind(path.slice(i,i+17).map(([z,y])=>wall(16,s,z,y)));
    for(let i=0;i<35;i++) {
      const z=-182+i*13,y=path.find(a=>a[0]>=z)?.[1]||0;
      p.tree(s*(29+Math.abs(i*17%5)),z,y+rise-2,1.6+i%4*.42);
      const x=s*(44+Math.abs(i*23%24)),h=y+23+i*13%31;
      const ring=k=>[x+16*Math.cos(k*pi/4),-2,z+18*Math.sin(k*pi/4)];
      for(let k=0;k<8;k++)p.tri(k%3?'frost':'crystal',ring(k+1),ring(k),[x+s*9,h,z+6],false);
    }
  }
  start(p,7,-168,54,'lagoon');
  for(const [z,y] of [[-57,20],[8,15],[98,8],[194,0]]) {
    for (let j=0;j<3;j++) arch(p,z+j*3.2,y-1,24,22,2.1,j===1?'lagoon':'crystal','snow');
  }
  p.quarter(-14.98,14.98,finish,10,1,'snow','lagoon');
  p.strip('frost',-35,35,finish,finish+26,0);
  p.box('lagoon',-35,35,finish+25,finish+26,0,2);
  for(const s of sides)p.box('lagoon',s*35-.22,s*35+.22,finish,finish+26,0,2);
  p.box('lagoon',-35,35,-168,-167.7,0,54);
  p.strip('snow',-150,150,-230,300,-1,-1,false);
  return p;
}

function arch(p,z,y,w,h,depth,outer,edge) {
  const pt=(i,k,d)=>{
    const a=i*pi/18;
    return [(w+k)*Math.cos(a),y+(h+k)*Math.sin(a),z+d];
  };
  for(let i=0;i<18;i++) {
    const j=i+1;
    p.quad(edge,pt(j,0,0),pt(j,2,0),pt(i,2,0),pt(i,0,0),false);
    p.quad(edge,pt(i,0,depth),pt(i,2,depth),pt(j,2,depth),pt(j,0,depth),false);
    p.quad(outer,pt(i,0,depth),pt(j,0,depth),pt(j,0,0),pt(i,0,0),false);
    p.quad(outer,pt(j,2,0),pt(j,2,depth),pt(i,2,depth),pt(i,2,0),false);
  }
}

// Drop from a pier tower, choose a 64 m tube or one of two exposed
// boardwalks, then reconnect for two launches over the water.
export function tidalLoop() {
  const p=new Park('TidalLoop',[0,46.48,-154,0],15.1,'8cd8ff');
  Object.assign(p.colors,{sea:'259ab3',surf:'3dcbd2',peach:'fa7745',navy:'204862',deck:'edc681',leaf:'50a768'});
  const approach=new Line(-165,46,19).down(83,6).flat(23).path;
  const exit=new Line(24,6,21).launch(13,5.4,14).down(42,2.4).flat(16).launch(12,4.9,10).down(39,0).flat(41).path;
  const finish=exit.at(-1)[0];
  for(const path of [approach,exit]) {
    p.profile(-27,27,path,'deck','navy',0,'surf');
    for(const s of sides) {
      stripe(p,path,s*11,'peach',.29);stripe(p,path,s*24,'white',.28);
    }
  }
  const r=10.5;
  const ring=(i,z,offset)=>[(r+offset)*Math.sin(i*pi/40),6+r-(r+offset)*Math.cos(i*pi/40),z];
  const spans=[-40,-39.3,-25,-24.3,-9,-8.3,7,7.7,23.3,24];
  for(let i=-40;i<40;i++) {
    for(let j=1;j<spans.length;j++) {
      const a=spans[j-1],b=spans[j],t=i+1;
      const lining=j%2?'peach':Math.abs(i+.5)<10?'white':i%6===0?'surf':'light';
      p.quad(lining,ring(i,a,0),ring(i,b,0),ring(t,b,0),ring(t,a,0));
      p.quad(j%2?'peach':'sea',ring(t,a,.48),ring(t,b,.48),ring(i,b,.48),ring(i,a,.48));
    }
    for(const z of [-40,24]) {
      const cap=[ring(i,z,0),ring(i+1,z,0),ring(i+1,z,.48),ring(i,z,.48)];
      p.quad('peach',...(z<0?cap:cap.reverse()));
    }
  }
  // A continuous safety deck under the pipe, with a small recess below
  // its lower shell to avoid coplanar triangles along the centre line.
  const middle=[[-40,6],[-32,5.25],[16,5.25],[24,6]];
  p.profile(-11,11,middle,'navy','navy');
  for(const s of sides) {
    const x=s*19;
    const sidePath=new Line(-40,6,8).launch(8,2.4,7).down(15,6).flat(26).path;
    p.profile(x-8,x+8,sidePath,'light','navy',0,'surf');
    p.rail(x,-1,21,6,6,'peach',.62);
    for(const [a,b,h] of [[-162,-148,46],[-60,-43,6],[25,44,6],[59,71,11.4],[116,128,2.4],[194,222,0]]) {
      p.rail(s*17,a,b,h,h,'navy',.8);
      p.rail(s*22,a,b,h,h,'peach',.44);
    }
    for(let i=0;i<23;i++) {
      const z=-156+i*18, x=s*31;
      p.box('navy',x-1,x+1,z-1,z+1,-6,1,false);
      p.box('white',x-1.3,x+1.3,z-1.3,z+1.3,.8,1.4,false);
      if(i%2===0)palm(p,x,1.4,z,9+i%5);
      if(i%4===2) {
        const u=s*(55+i%4*5);
        p.box('peach',u-2,u+2,z-6,z+6,-4.5,-2.7,false);
        p.box('navy',u-.1,u+.1,z-.1,z+.1,-3,13,false);
        const sail=[[u,12.9,z],[u,-1.7,z],[u,-1.7,z+8]];
        p.tri('white',...sail,false);p.tri('white',...sail.reverse(),false);
      }
    }
    // A return strip prevents a missed line from ending in empty water.
    p.strip('navy',s<0?-29:27,s<0?-27:29,-165,253,0);
    hip(p,s*18,210,5,8,2,'peach');
  }
  start(p,27,-165,46,'peach');
  chevrons(p,0,-57,6,'peach');
  chevrons(p,0,32,6,'peach');
  p.strip('deck',-27,27,finish,253,0);
  p.quarter(-26,26,finish,12,1,'deck','peach');
  p.strip('sea',-410,410,-380,460,-4,-4,false);
  for(let i=0;i<135;i++) {
    const x=(i*79)%245-123,z=i*101%470-185;
    p.strip('surf',x,x+4+i%8,z,z+.7,-3.95,-3.95,false);
  }
  perimeter(p,29,-165,253,'peach');
  return p;
}
function palm(p,x,y,z,h) {
  p.box('darkwood',x-.31,x+.31,z-.31,z+.31,y,y+h,false);
  for(let k=0;k<9;k++) {
    const a=k*2*pi/9, u=Math.cos(a),v=Math.sin(a),r=4+k%3;
    const middle=[x+u*r*.5,y+h+1.7,z+v*r*.5],end=[x+r*u,y+h-k%2,z+r*v];
    for(const s of sides) {
      const corner=[middle[0]+v*s*.92,middle[1]-.3,middle[2]-u*s*.92];
      const leaf=[[x,y+h,z],middle,end,corner];
      p.quad(k%2?'leaf':'mint',...leaf,false);
      p.quad('pine',...leaf.reverse(),false);
    }
  }
}

// A three-tier city festival. Broad central launches are flanked by
// separate flights of stairs and long down rails on a direct bank.
export function voltageCity() {
  const p=new Park('VoltageCity',[0,50.48,-155,0],20.25,'3d3668');
  Object.assign(p.colors,{neonAqua:'39f1eb',neonRose:'ff318b',neonSun:'f9cb49',
    royal:'59489e',ink:'252d51',plaza:'939fcd',asphalt:'434771',mist:'c5d4ff'});
  const first=new Line(-166,50,20).down(70,23).flat(12).path;
  p.profile(-33,33,first,'asphalt','ink',0,'neonAqua');
  for(const x of [-28,-10,10,28])stripe(p,first,x,'neonRose',.23);
  start(p,33,-166,50,'neonRose');
  const districts=[[-64,23,14,0],[20,14,6,1],[104,6,0,2]];
  for(const [a,y,b,i] of districts) {
    const tint=['neonAqua','neonSun','neonRose'][i];
    const path=new Line(a,y,9).launch(13,5.5-i*.7,13).down(36,b).flat(13).path;
    p.profile(-10,10,path,'plaza','royal',null,tint);
    stripe(p,path,-7.4,tint,.24);stripe(p,path,7.4,tint,.24);
    chevrons(p,0,a+2,y,'ink');
    const count=26-4*i;
    for(const s of sides) {
      const x=16*s, lane=27.5*s;
      p.strip('royal',x-6,x+6,a,a+22,y);
      p.strip('asphalt',x-6,x+6,a+48,a+84,b);
      const slope=[[a,y],[a+22,y],[a+48,b],[a+84,b]];
      p.profile(lane-5.5,lane+5.5,slope,'asphalt','ink',null,tint);
      for(let k=0;k<count;k++) {
        const d=a+22+26*k/count, end=a+22+26*(k+1)/count;
        const h=y+(b-y)*k/count, v=y+(b-y)*(k+1)/count;
        p.strip(k%2?'mist':'plaza',x-6,x+6,d,end,h);
        p.quad(k%4?'royal':tint,[x-6,v,end],[x+6,v,end],[x+6,h,end],[x-6,h,end]);
      }
      p.rail(x,a+21.4,a+48.4,y,b,tint,.92);
      p.rail(lane-2,a+21.5,a+48.5,y,b,'neonAqua',.62);
      p.rail(lane+2,a+21.5,a+48.5,y,b,'neonRose',.92);
      p.rail(lane,a+55,a+75,b,b,tint,.57);
      p.profile(x-3,x+3,[[a+54,b],[a+60,b+1.8],[a+66,b+1.8],[a+73,b]],'plaza','royal',b,tint);
      // Solid exposed walls under the fast line and outer edge.
      const panel=(u,line)=>{
        for(let k=1;k<line.length;k++) {
          const [d,h]=line[k-1],[e,v]=line[k];
          const quad=[[u,0,d],[u,0,e],[u,v,e],[u,h,d]];
          p.quad('ink',...(s>0?quad.reverse():quad));
        }
      };
      panel(s*10,path);panel(s*33,slope);
      for(let k=0;k<4;k++) {
        const z=a+5+k*20;
        const h=k===0?y:k>=2?b:(y+b)*.5;
        const u=s*34;
        p.box('ink',u-.5,u+.5,z-.5,z+.5,0,h+15,false);
        p.box(tint,u-.58,u+.58,z-.56,z+.56,h+2,h+15,false);
      }
    }
    arch(p,a+7,y,37,26,1.8,'royal',tint);
  }
  p.strip('asphalt',-33,33,188,252,0);
  p.quarter(-12,12,232,13.6,1,'plaza','neonRose');
  for(const s of sides) {
    p.strip('ink',s<0?-42:33,s<0?-33:42,-166,252,0);
    p.quarter(s*23-9,s*23+9,233,7,1,'mist','neonAqua');
    ledge(p,s*17,194,22,1.4,.72,'neonRose');
    hip(p,s*27,206,5.6,8,2,'neonSun');
    for(let i=0;i<24;i++) {
      const z=-182+i*19,h=25+i*29%41+(i<7?21:0),x=(53+i%3*3)*s;
      p.town(x-8,z,16,17,h,i%2?'ink':'royal');
      const color=['neonRose','neonAqua','neonSun'][i%3];
      for(let k=0;k<3;k++) {
        const u=x-8.1*s;
        p.box(color,u-.12,u+.12,z+2+k*2,z+2.7+k*2,h*.32,h+4-k*3,false);
      }
      p.box(color,x-8.4,x+8.4,z-.25,z+17,h,h+.52,false);
      p.town(82*s-10,z-3,20,19,h+20,'ink');
    }
  }
  p.strip('ink',-145,145,-225,300,-1,-1,false);
  perimeter(p,42,-166,252,'neonAqua');
  return p;
}
