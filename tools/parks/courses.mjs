import { Park } from './geometry.mjs';

export function perimeter(p, half, back, front, m) {
  for(const x of [-half,half]) {
    p.box('graphite',x-.18,x+.18,back,front,-.25,1.05);
    p.box(m,x-.21,x+.21,back,front,1.05,1.19);
  }
  for(const z of [back,front]) p.box(m,-half,half,z-.17,z+.17,-.25,1.24);
}

export function hip(p,x,z,w,l,h,m) {
  const ring=(width,len,y)=>[[-width,-len],[-width,len],[width,len],[width,-len]].map(([dx,dz])=>[x+dx,y,z+dz]);
  const bottom=ring(w,l,0), top=ring(w*.33,l*.28,h);
  for(let j=0;j<4;j++) {
    const k=(j+1)%4;
    p.quad(j%2?m:'pavement',bottom[j],bottom[k],top[k],top[j]);
  }
  p.quad('light',...top);
}

export function ledge(p,x,z,len,w,height,m) {
  p.box(m,x-w,x+w,z,z+len,0,height-.06);
  p.box('light',x-w-.03,x+w+.03,z,z+len,height-.06,height);
  for(const side of [-1,1]) {
    const a=x+side*(w+.03);
    p.grind([[a,height,z],[a,height,z+len]]);
    p.box('steel',a-.035,a+.035,z,z+len,height-.035,height+.01,false);
  }
}

export function chevrons(p,x,z,y,m) {
  for(let i=0;i<3;i++) for(const s of [-1,1]) {
    const a=z+i*1.55, b=y+.012;
    const corners=[[x,b,a+.95],[x+s*1.45,b,a],[x+s*1.45,b,a+.38],[x,b,a+1.33]];
    p.quad(m,...(s>0?corners.reverse():corners),false);
  }
}

// Woodward West's choice of roll-ins and big-air landings inspired this
// downhill course. The tabletop between each lip and landing catches short jumps.
export function summitRun() {
  const p=new Park('SummitRun',[0,18.48,-53,0],10.3,'badbf6');
  const path=[[-61,18],[-48,18]];
  // Cosine transitions meet the flats tangentially.
  function roll(z0,z1,y0,y1,count=25) {
    for(let i=1;i<=count;i++) path.push([z0+(z1-z0)*i/count,y0+(y1-y0)*(.5-.5*Math.cos(i*Math.PI/count))]);
  }
  roll(-48,-10,18,5);
  path.push([-4,5]);
  for(let i=1;i<=14;i++) path.push([-4+i/2,5+2.35*(i/14)**2]);
  path.push([13,7.35]);
  roll(13,33,7.35,1.5,18);
  path.push([41,1.5]);
  for(let i=1;i<=12;i++) path.push([41+i/2,1.5+1.65*(i/12)**2]);
  path.push([53,3.15]);
  roll(53,69,3.15,0,16);
  path.push([101,0]);
  // Three connected lanes. The left line has a longer flat ramp and mellow
  // lips, while the centre and right share a faster uninterrupted roll-in.
  const pathLeft=path.map(([z,y])=> {
    if(z>=-4 && z<=13) return [z,5+(y-5)*.44];
    if(z>13 && z<=33) return [z,1.5+(y-1.5)*(4.534/5.85)];
    return [z,y];
  });
  // Only the exposed sides are solid. A shared wall under two runs can
  // otherwise catch wheels when crossing from one lane to the next.
  p.profile(-12,-4,pathLeft,i=>i%7===0?'light':'pavement','slate',null,'teal');
  p.profile(-4,4,path,i=>i%7===0?'darkwood':'timber','slate',null,'lemon');
  p.profile(4,12,path,'light','slate',null,'orange');
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1], [c,d]=path[i], h=pathLeft[i-1][1], k=pathLeft[i][1];
    p.quad('slate',[-12,0,a],[-12,0,c],[-12,k,c],[-12,h,a]);
    p.quad('slate',[12,0,c],[12,0,a],[12,b,a],[12,d,c]);
    p.quad('orange',[-4,h,a],[-4,k,c],[-4,d,c],[-4,b,a]);
  }
  p.quad('slate',[-12,0,-61],[-12,18,-61],[12,18,-61],[12,0,-61]);
  // Long smooth downhill without intermediate obstacles in the running lane.
  for(const x of [-8,8]) {
    p.rail(x,-59,-49,18,18,'graphite');
    p.rail(x,73,90,0,0,'orange');
  }
  p.rail(7.5,3.5,12.5,7.35,7.35,'lemon');
  chevrons(p,0,-52,18,'white');
  chevrons(p,0,78,0,'orange');
  p.quarter(-12,12,101,7.2,1,'timber','orange');
  // Level runouts on either side let a missed line roll away.
  p.strip('slate',-24,-12,-64,116,0);
  p.strip('slate',12,24,-64,116,0);
  p.strip('slate',-12,12,110.58,116,0);
  p.strip('slate',-12,12,-64,-61,0);
  for(const sign of [-1,1]) {
    const x=sign*17.8;
    p.profile(x-3.5,x+3.5,[[8,0],[13,1.5],[17,1.5],[22,0]],'light','blue');
    p.profile(x-3.5,x+3.5,[[42,0],[48,1.8],[52,1.8],[58,0]],'light','orange');
    p.quarter(x-4,x+4,84,3.7,1,'pavement','teal');
    p.quarter(x-4,x+4,-36,3.7,-1,'pavement','teal');
    for(let i=0;i<27;i++)p.tree(sign*(27+(i*13)%12),-58+i*6.55,0,1.75+(i%4)*.38);
    for(let i=0;i<11;i++) {
      const z=-105+i*30, height=27+(i*17)%29;
      const base=[sign*55,0,z], end=[sign*55,0,z+48], peak=[sign*86,height,z+23];
      const a=base.map((v,k)=>v*.27+peak[k]*.73), b=end.map((v,k)=>v*.27+peak[k]*.73);
      const pts=[base,end,b,a], cap=[a,b,peak];
      p.quad(i%2?'stone':'ice',...(sign>0?pts:pts.reverse()),false);
      p.tri('snow',...(sign>0?cap:cap.reverse()),false);
    }
  }
  p.strip('grass',-120,120,-126,162,-.08,-.08,false);
  p.box('graphite',-12,12,-61,-60.75,18,19.2);
  perimeter(p,24,-64,116,'lemon');
  return p;
}

// A street plaza with a six-stair and a separate bank on each side.
// Feature mix inspired by the street area at Glenhaven Park in Portland.
export function switchyard() {
  const p=new Park('SwitchyardPlaza',[0,1.56,-31,0],15.6,'fee1bf');
  const width=23;
  p.strip('pavement',-width,width,-41,-12,1.08);
  p.strip('pavement',-width,width,-8.4,46,0);
  for (const [left,right] of [[-width,-5],[5,width]]) {
    p.strip('brick',left,right,-12,-8.4,1.08,0);
  }
  for(let i=0;i<6;i++) {
    const z=-12+i*.6, y=1.08-i*.18;
    p.strip(i%2?'light':'pavement',-5,5,z,z+.6,y);
    p.quad('slate',[-5,y-.18,z+.6],[5,y-.18,z+.6],[5,y,z+.6],[-5,y,z+.6]);
  }
  for(const x of [-5,5]) {
    p.profile(x-.39,x+.39,[[-13.4,1.47],[-12,1.47],[-8.4,.39],[-6.8,.39]],'light','red');
    p.grind([[x,1.47,-13.4],[x,1.47,-12],[x,.39,-8.4],[x,.39,-6.8]]);
  }
  for(const x of [-2.5,2.5]) p.rail(x,-12.7,-7.6,1.08,0,'orange',.68);
  chevrons(p,0,-23,1.08,'white');
  p.quarter(-15,15,-34,3.4,-1,'light','red',1.08);
  p.quarter(-20,-7.5,37,3.7,1,'light','red');
  p.quarter(-6.8,6.8,37,4.4,1,'timber','blue');
  p.quarter(7.5,20,37,3.7,1,'light','red');
  for(const s of [-1,1]) {
    hip(p,s*12,7,5.5,6.2,1.46,'brick');
    ledge(p,s*4.75,2,9,.65,.46,'blue');
    ledge(p,s*16,20,9,1.2,.38,'red');
    p.rail(9.5*s,18,30,0,0,'orange',.48);
    p.rail(s*12,-31,-19,1.08,1.08,'blue',.55);
    for(let i=0;i<7;i++) {
      const x=s*32-6,z=-44+i*14;
      p.town(x,z,11,12,10+((i*19+(s+1)*2)%22),['slate','brick','stone'][i%3]);
      p.tree(24.9*s,z+3,0,1.1+.25*(i%3));
    }
    for(const z of [-29,-15,-4,12,32]) {
      const x=s*21;
      p.box('graphite',x-.11,x+.11,z-.11,z+.11,0,7.5);
      p.box('graphite',x-1.15,x+1.15,z-.29,z+.29,7.48,7.7,false);
      p.box('window',x-1,x+1,z-.23,z+.23,7.4,7.5,false);
    }
  }
  p.profile(-2.95,2.95,[[15,0],[19,1.1],[23,1.1],[27,0]],'light','blue',0,'orange');
  p.rail(0,18.8,23.2,1.1,1.1,'blue',.42);
  for(let i=0;i<6;i++)p.town(i*12-36,51,11,9,12+(i*7)%15,i%2?'stone':'brick');
  p.strip('grass',-90,90,-90,90,-.05,-.05,false);
  perimeter(p,23,-41,46,'orange');
  for(const x of [-22.95,22.95])p.box('graphite',x-.18,x+.18,-41,-12,1.07,2.1);
  p.box('graphite',-23,23,-41,-40.75,1.07,2.1);
  return p;
}

// Inward facing shell with a smooth, tangent floor at the centre line.
// The 24-foot full pipe at Louisville's David Armstrong Extreme Park was the
// starting point. The flanking halfpipes give players two alternate lines.
export function riverpipe() {
  const p=new Park('Riverpipe',[0,3.68,-34,0],13.65,'97d7e7');
  const r=3.66, outer=r+.23, step=Math.PI/32;
  const ring=(i,z,radius)=>[radius*Math.sin(i*step),r-radius*Math.cos(i*step),z];
  const spans=[[-14,-13.5],[-13.5,-7],[-7,-6.6],[-6.6,.6],[.6,1],[1,8],[8,8.45],[8.45,15.5],[15.5,16]];
  for(let i=-32;i<32;i++) {
    for(const [j,[a,b]] of spans.entries()) {
      const coat=j%2===0?'teal':Math.abs(i+.5)<5?'light':Math.abs(i+.5)<20?'pavement':'ice';
      p.quad(coat,ring(i,a,r),ring(i,b,r),ring(i+1,b,r),ring(i+1,a,r));
      p.quad(j%2?'blue':'lemon',ring(i+1,a,outer),ring(i+1,b,outer),ring(i,b,outer),ring(i,a,outer));
    }
    for (const z of [-14,16]) {
      const cap=[ring(i,z,r),ring(i+1,z,r),ring(i+1,z,outer),ring(i,z,outer)];
      p.quad('lemon',...(z>0 ? cap.reverse() : cap));
    }
  }
  // Keep the concrete under the full pipe clear of its inner riding surface.
  p.strip('slate',-4.1,4.1,-14,16,-.25);
  const runIn=[[-40,3.2],[-31,3.2]];
  for (let k=1;k<=20;k++)runIn.push([-31+k*.675,1.6+1.6*Math.cos(k*Math.PI/20)]);
  runIn.push([-14,0]);
  p.profile(-4.1,4.1,runIn,'light','blue',0,'teal');
  p.box('slate',-4.1,4.1,-40,-39.7,3.2,4.3);
  p.strip('pavement',-4.1,4.1,16,48,0);
  chevrons(p,0,-34,3.2,'teal');
  chevrons(p,0,19,0,'teal');
  p.quarter(-5,5,37,4.9,1,'light','teal');
  for(const side of [-1,1]) {
    const x=side*13.6;
    p.strip('pavement',side<0?-23:4.1,side<0?-4.1:23,-40,48,0);
    p.quarter(x-7.5,x+7.5,38,3.25,1,'light','blue');
    p.quarter(x-7.5,x+7.5,-32,3.25,-1,'light','blue');
    for(const wall of [-1,1]) {
      const flat=x+wall*2.8, radius=side>0?3.5:2.3;
      const pt=(i,z)=>[flat+wall*radius*Math.sin(i*step),radius*(1-Math.cos(i*step)),z];
      for(let i=0;i<15;i++) {
        const q=[pt(i,-14),pt(i,16),pt(i+1,16),pt(i+1,-14)];
        p.quad(i===14?'lemon':side>0?'timber':'light',...(wall>0?q:q.reverse()));
        for(const z of [-14,16]) {
          const a=pt(i,z), b=pt(i+1,z);
          const face=[a,b,[b[0],0,z],[a[0],0,z]];
          p.quad('teal',...(wall*(z===16?1:-1)>0?face.reverse():face));
        }
      }
      const lip=pt(15,-14), edge=lip[0]+wall*1.42;
      p.grind([lip,pt(15,16)]);
      p.box('blue',Math.min(lip[0],edge),Math.max(lip[0],edge),-14,16,0,lip[1]);
      p.box('steel',lip[0]-.045,lip[0]+.045,-14,16,lip[1]-.02,lip[1]+.025,false);
    }
    p.rail(side*9.2,21,32,0,0,'teal');
    p.rail(side*16,-27,-18,0,0,'orange');
    ledge(p,side*15,23,7,1,.44,'blue');
    for(let i=0;i<7;i++) {
      const z=-35+i*13;
      p.box('red',side*29-1.4,side*29+1.4,z-1,z+1,-2,12,false);
      p.box('graphite',side*29-3,side*29+3,z-1.2,z+1.2,12,13,false);
      p.tree(side*25,z+4,0,1.3+(i%3)*.27);
    }
    p.box('slate',side*29-3,side*29+3,-44,54,13,14.4,false);
    p.box('lemon',side*29-3.05,side*29+3.05,-44,54,14.35,14.65,false);
  }
  p.strip('teal',-120,120,-120,155,-1.15,-1.15,false);
  for(let i=0;i<9;i++)p.town(i*13-55,72,10,12,10+(i*13)%24,i%3?'stone':'blue');
  perimeter(p,23,-40,48,'teal');
  return p;
}
