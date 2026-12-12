// Original courses for the web edition. Distances are in metres.
import { Park } from './geometry.mjs';
import { chevrons, hip, ledge, perimeter } from './courses.mjs';

const sides = [-1,1], tau = 2*Math.PI;
const ramp = (n,fn) => Array.from({length:n+1}, (_,i) => fn(i/n));
const smooth = t => .5-.5*Math.cos(t*Math.PI);

// Basalt bluffs and an illuminated lava rim surround a three-lane descent.
// Banked strips join the high centre takeoff to the easier outside lines.
export function emberCrater() {
  const p = new Park('EmberCrater',[0,42.48,-122,0],17.6,'f69b72');
  Object.assign(p.colors,{basalt:'393049',ash:'725874',cinder:'9f444a',
    clay:'df936e',neonLava:'ff4d19',neonFire:'ffc452',sand:'ffdfad'});
  function run(height) {
    const path = [[-132,42],[-112,42]];
    function bend(z,y,fn=smooth) {
      const [a,b] = path.at(-1);
      path.push(...ramp(Math.max(15,Math.ceil(z-a)),t=>[a+t*(z-a),b+fn(t)*(y-b)]).slice(1));
    }
    bend(-52,13);
    path.push([-41,13]);
    bend(-28,13+height,t=>t*t);
    path.push([-10,13+height]);
    bend(26,6);
    path.push([39,6]);
    bend(50,6+height*.7,t=>t*t);
    path.push([64,6+height*.7]);
    bend(94,0);
    path.push([128,0]);
    return path;
  }
  const line=run(6), side=run(2.5);
  p.profile(-6,6,line,i=>i%10===0?'sand':'clay','cinder',null,'neonFire');
  p.box('basalt',-19,19,-132,-131,0,43.3);
  chevrons(p,0,-119,42,'white');
  for(const s of sides) {
    const x=s*14.5;
    p.profile(x-4.5,x+4.5,side,'light','basalt',null,'neonLava');
    for(let i=1;i<line.length;i++) {
      const [a,b]=line[i-1],[c,d]=line[i],[,e]=side[i-1],[,f]=side[i];
      const join=[[6*s,b,a],[6*s,d,c],[10*s,f,c],[10*s,e,a]];
      const wall=[[19*s,0,a],[19*s,0,c],[19*s,f,c],[19*s,e,a]];
      p.quad('cinder',...(s>0?join:join.reverse()));
      p.quad('basalt',...(s>0?wall.reverse():wall));
      const u=19.008*s;
      const band=[[u,e-1.3,a],[u,f-1.3,c],[u,f-.4,c],[u,e-.4,a]];
      if(e>1.3 && f>1.3)p.quad('neonFire',...(s>0?band.reverse():band),false);
    }
    for(const [a,b,h] of [[-129,-113,42],[-51,-42,13],[-27,-11,15.5],[27,38,6],[51,63,7.75],[100,121,0]]) {
      p.rail(x,a,b,h,h,'neonFire',.58);
    }
    // Lower tracks let a missed landing feed back into the finish area.
    const floor=s*26;
    p.strip('ash',floor-7,floor+7,-132,153,0);
    for(let i=0;i<5;i++) {
      const z=-121+i*51;
      hip(p,floor,z+9,5,8,2,'clay');
      p.rail(floor,z+24,z+39,0,0,'neonFire');
    }
    for(let j=0;j<24;j++) {
      const z=-141+j*13, u=s*(46+(j*7)%12), h=9+(j*19+(s+1)*5)%33;
      const rock=(i,k)=>{
        const a=(i%10)*tau/10,r=[11,7,4][k];
        return [u+r*Math.cos(a)+k*s*1.6,[-5,h*.64,h][k]+(i%5)*.64,z+r*Math.sin(a)];
      };
      for(let i=0;i<10;i++) {
        const hot=(i===(s>0?5:0) && j%3===1);
        for(let k=0;k<2;k++)p.quad(hot?'neonFire':(i+k)%3===0?'cinder':'basalt',
          rock(i,k),rock(i,k+1),rock(i+1,k+1),rock(i+1,k),false);
        p.tri('ash',[u+3*s,h+4,z],rock(i+1,2),rock(i,2),false);
      }
    }
    p.quarter(floor-6,floor+6,133,5,1,'sand','cinder');
  }
  p.strip('clay',-19,19,128,153,0);
  p.quarter(-19,19,128,12,1,'sand','neonLava');
  perimeter(p,33,-132,153,'neonFire');
  p.strip('neonLava',-180,180,-240,250,-3,-3,false);
  // Volcanic cone visible over the last landing.
  const point=(i,r,h)=>[r*Math.cos(i*tau/32)-12,h,217+r*Math.sin(i*tau/32)];
  for(let i=0;i<32;i++) {
    const toe=k=>point(k,76+(k%4)*4,-4), rim=k=>point(k,14,59+(k%4));
    const top=k=>point(k,10,63+(k%4));
    p.quad(i%5===0?'neonLava':i%2?'basalt':'ash',toe(i),rim(i),rim(i+1),toe(i+1),false);
    p.quad('neonFire',rim(i),top(i),top(i+1),rim(i+1),false);
  }
  return p;
}

// A converted aircraft shed with a central spine transfer, low practice
// transitions on one side and a 6 m halfpipe on the other.
export function hangarEleven() {
  const p = new Park('HangarEleven',[0,.48,-32,0],13.2,'badaf2');
  Object.assign(p.colors,{oxide:'cb4a30',racing:'204a72',deck:'dbab7e',ink:'182e46',
    skyglass:'a0dbef',neonTube:'fff6d5',neonApron:'7fe4ed'});
  p.strip('pavement',-33,33,-47,47,0);
  p.strip('racing',-7,7,-46,46,.009,.009,false);
  for(const s of sides) {
    for(let i=0;i<21;i++) {
      const x=s*6, z=-40+i*4;
      p.strip('white',x-.12,x+.12,z,z+2,.017,.017,false);
    }
    // Halfpipes share a flat bottom with the runway. The access lanes
    // between them have switchbacks, hips and opposing rails.
    const x=s*23;
    const r=s===1?6:3.4;
    for(const dir of sides) {
      p.quarter(x-7,x+7,dir*8,r,dir,'deck',s===1?'oxide':'racing');
      hip(p,x,dir*30,6.2,7,2.1,'oxide');
      ledge(p,s*9.5,dir*27-5,10,.85,.58,'racing');
      p.rail(s*13,dir*31-6,dir*31+6,0,0,'oxide',.7);
    }
    p.rail(s*12.6,-13,13,0,0,'lemon');
    p.quarter(-7,7,s*35,5,s,'deck','oxide');
    p.box('ink',s*33-.3,s*33+.3,-47,47,-.1,4);
    for(let i=0;i<8;i++) {
      const z=-48+i*12, x=s*33;
      p.box('skyglass',x-.12,x+.12,z,z+12,4,15);
      for(const h of [4,7.5,11,14.5])p.box('racing',x-.24,x+.24,z,z+12,h,h+.23,false);
    }
  }
  // A rideable spine with a short, grindable flat lip and two mellow
  // shoulders. Each approach starts tangent to the runway.
  for(const [x,r,w,trim] of [[0,3.5,3.8,'neonApron'],[-6,1.8,2.2,'oxide'],[6,1.8,2.2,'oxide']]) {
    const path=ramp(18,t=>[-.33-r+r*Math.sin(t*1.4),r*(1-Math.cos(t*1.4))]);
    const [z,h]=path.at(-1);
    p.profile(x-w,x+w,[...path,...path.map(([d,y])=>[-d,y]).reverse()],'deck','ink',0,trim);
    for(const lip of [z,-z])p.grind([[x-w,h,lip],[x+w,h,lip]]);
  }
  chevrons(p,0,-26,.01,'lemon');
  for(let i=0;i<=8;i++) {
    const z=-46+i*11.5;
    for(const x of [-32.5,32.5]) {
      p.box('racing',x-.45,x+.45,z-.45,z+.45,0,16);
      for(let j=0;j<3;j++)p.box('lemon',x-.5,x+.5,z-.5,z+.5,.5+j,.83+j,false);
    }
    p.box('ink',-33,33,z-.26,z+.26,14.8,15.35,false);
    for(const x of [-22,0,22]) {
      p.box('neonTube',x-5,x+5,z-.32,z+.32,14.6,14.83,false);
    }
    if(i<8)for(const s of sides) {
      const roof=[[0,22,z],[s*34,15,z],[s*34,15,z+11.5],[0,22,z+11.5]];
      p.quad(i%3===1?'skyglass':'slate',...(s===1?roof:roof.reverse()),false);
      for(let j=0;j<7;j++) {
        const x=s*(2+j*4.8);
        p.box('ink',x-.14,x+.14,z-.21,z+.21,15,22-Math.abs(x)*.2,false);
      }
    }
  }
  for(const s of sides) {
    const z=s*46.8;
    p.box('ink',-33,33,z-.25,z+.25,0,15);
    p.tri('racing',[-s*33,15,z],[0,22,z],[s*33,15,z],false);
    for(const x of [-21,21]) {
      p.box('oxide',x-8,x+8,z-.31,z+.31,0,11,false);
      for(let j=1;j<9;j++)p.box('racing',x-7,x+7,z-.38,z+.38,j,j+.16,false);
    }
    for(const x of [-1.55,1.55]) {
      p.box('white',x-.6,x+.6,z-.37,z+.37,6,13,false);
      p.box('white',x-1+s*.4,x+1+s*.4,z-.4,z+.4,11.7,13,false);
    }
    p.box('neonApron',-5,5,z-.41,z+.41,5.25,5.47,false);
  }
  return p;
}

// A stepped hillside market. Centre banks connect every terrace without
// requiring an ollie. The stair routes have rails from landing to landing.
export function marketSteps() {
  const p=new Park('MarketSteps',[0,4.08,-40,0],15.2,'8ed6fa');
  Object.assign(p.colors,{cream:'ffe6bd',tile:'d18263',ocean:'148f99',papaya:'ff784c',
    canvas:'fff8e4',pool:'4ccbdd',sage:'98be99',peach:'efa686',leaves:'478754'});
  const pads=[[-50,-23,3.6],[-15,1,1.8],[9,52,0]];
  for(const [z,end,y] of pads) {
    p.box('cream',-27,27,z,end,-.5,y);
    for(const x of [-20,-5.6,5.6,20])p.strip('tile',x-.16,x+.16,z,end,y+.01,y+.01,false);
  }
  for(const [z,high] of [[-23,3.6],[1,1.8]]) {
    const low=high-1.8;
    const line=ramp(20,t=>[z+8*t,high-1.8*smooth(t)]);
    p.profile(-6,6,line,'light','tile',low,'ocean');
    for(const s of sides) {
      const x=12*s;
      p.profile(22.5*s-4.5,22.5*s+4.5,line,'tile','cream',low,'canvas');
      // Twelve 15 cm risers, plus an uninterrupted ledge on each side.
      for(let i=0;i<12;i++) {
        const a=z+1+i*.5;
        p.box('cream',x-5,x+5,a,a+.5,-.5,high-i*.15);
        p.strip('orange',x-5,x+5,a+.44,a+.50,high-i*.15+.009,high-i*.15+.009,false);
      }
      p.box('cream',x-5,x+5,z,z+1,-.5,high);
      p.box('cream',x-5,x+5,z+7,z+8,-.5,low);
      for(const d of [-5.5,5.5]) {
        const u=x+d;
        p.profile(u-.5,u+.5,[[z,high+.38],[z+1,high+.38],[z+7,low+.38],[z+8,low+.38]],
          'light','ocean',-.5);
        for(const e of [-.5,.5]) p.grind([[u+e,high+.38,z],[u+e,high+.38,z+1],[u+e,low+.38,z+7],[u+e,low+.38,z+8]]);
      }
      p.rail(x,z+.45,z+7.55,high,low,'ocean',.83);
    }
  }
  for(const s of sides) {
    const x=8*s;
    p.rail(x,-41,-29,3.6,3.6,'ocean');
    p.rail(x,-12,-2,1.8,1.8,'papaya',.52);
    ledge(p,s*6.2,15,9,1,.52,'ocean');
    ledge(p,s*20.7,30,11,1,.48,'tile');
    p.quarter(s*18-6,s*18+6,43,3.1,1,'cream','ocean');
    for(let j=0;j<9;j++) {
      const z=-51+j*12, u=s*27.5, h=8+((j*7+s*4+9)%10);
      const tint=['cream','peach','sage','tile'][(j+1+s)%4];
      p.town(s>0?u:u-11,z,11,11.8,h+3,tint);
      // Scalloped striped shop awnings above the side lanes.
      const base=z < -21?3.6:z<6?1.8:0;
      for(let i=0;i<10;i++) {
        const a=z+1+i, b=u-s*3.5;
        const cloth=i%2?'canvas':j%2?'ocean':'papaya';
        const v=[[u,base+5,a],[u,base+5,a+1],[b,base+4,a+1],[b,base+4,a]];
        p.quad(cloth,...v,false);
        p.quad(cloth,...v.reverse(),false);
        p.box(cloth,b-.05,b+.05,a,a+1,base+3.6,base+4,false);
      }
    }
    for(const [z,y] of [[-34,3.6],[-7,1.8],[16,0],[35,0]]) {
      const u=24*s;
      p.box('tile',u-1.8,u+1.8,z-1.8,z+1.8,y,y+.63);
      p.box('leaves',u-1.65,u+1.65,z-1.65,z+1.65,y+.63,y+.84);
      p.tree(u,z,y+.84,1.65);
    }
  }
  // Curved paths around the fountain connect directly to its marble rim.
  const ring=(k,r,h)=>[-12+r*Math.cos(k*tau/32),h,29+r*Math.sin(k*tau/32)];
  for(let i=0;i<32;i++) {
    p.quad('ocean',ring(i,5,0),ring(i,5,.55),ring(i+1,5,.55),ring(i+1,5,0));
    p.quad('canvas',ring(i,4.4,.55),ring(i+1,4.4,.55),ring(i+1,5,.55),ring(i,5,.55));
    p.tri('pool',[-12,.48,29],ring(i+1,4.4,.48),ring(i,4.4,.48));
    if(i%8===0)p.grind(ramp(8,t=>ring(i+t*8,5,.55)));
  }
  p.box('cream',-12.7,-11.3,28.3,29.7,.48,2.9);
  p.box('ocean',-13.5,-10.5,27.5,30.5,2.8,3.25);
  hip(p,12,29,5,7,1.45,'tile');
  p.quarter(-10,10,43,4.1,1,'light','tile');
  for(let x=-38;x<38;x+=10) {
    p.town(x,55,9.95,11,8+(x+40)%7,'peach');
    const h=11+(x+40)%8;
    p.town(x,-67,9.94,12,h,['peach','sage','cream'][(x+38)/10%3]);
    for(let j=5;j<h-1;j+=3)for(const u of [x+1,x+4,x+7]) {
      p.box('ocean',u,u+1.8,-55.1,-54.9,j,j+1.7,false);
      p.box('cream',u-.12,u+1.92,-55.3,-54.7,j-.19,j,false);
    }
  }
  p.box('cream',-8,-1,55,62,0,26,false);
  p.box('tile',-8.5,-.5,54.5,62.5,24,25,false);
  p.box('ocean',-7,-2,56,61,26,29,false);
  for(const z of [-28,-3,20,42]) {
    const wire=x=>[x,9+(x/27)**2*3+(z<0?2:0),z];
    for(let x=-27;x<27;x+=1.5) {
      const a=wire(x), b=wire(x+1.5), c=wire(x+.75); c[1]-=1.22;
      const color=['papaya','ocean','lemon','canvas'][((x+27)/1.5)%4];
      p.tri(color,a,b,c,false);
      p.tri(color,a,c,b,false);
    }
  }
  chevrons(p,0,-35,3.6,'ocean');
  perimeter(p,27,-50,52,'ocean');
  // Rails on the two elevated terrace edges.
  for(const s of sides) p.box('ocean',27*s-.2,27*s+.2,-50,9,0,4.4);
  p.box('ocean',-27,27,-50,-49.8,0,4.6);
  return p;
}

// The station's circular halfpipe runs all the way around a central dome.
// Its inner wall flattens in two places for transfers into the middle.
export function orbitStation() {
  const p = new Park('OrbitStation',[0,.48,-21,0],21.5,'141835');
  Object.assign(p.colors,{midnight:'1a2146',alloy:'889abd',cloud:'dae7ff',violet:'6448b6',
    neonArc:'60f4ff',neonSun:'ff9851',neonStar:'f8f0ff',neonPlum:'ed60cf',
    peach:'ffac8c',plum:'b54b86',berry:'702763',coral:'ef7180'});
  const count=128;
  function at(i,r,h) {
    const a=(i%count)*tau/count;
    return [r*Math.cos(a),h,r*Math.sin(a)];
  }
  function wall(i,k,side) {
    const angle=1.46*k/16;
    const gate=side===1?1:smooth(Math.min(1,Math.max(0,(Math.abs(Math.cos(i*tau/count))-.13)/.32)));
    return at(i,21+side*(5+5*Math.sin(angle)),5*(1-Math.cos(angle))*gate);
  }
  for(let i=0;i<count;i++) {
    const ring=(r,h=0)=>at(i,r,h), next=(r,h=0)=>at(i+1,r,h);
    const band=(m,r1,r2,h=0,end=h,solid=true)=>
      p.quad(m,ring(r1,h),next(r1,h),next(r2,end),ring(r2,end),solid);
    const accent=i%32<16?'neonArc':'neonPlum';
    band('midnight',16,18);
    band('alloy',18,24);
    band('midnight',24,26);
    for(const radius of [18.25,23.55])band(accent,radius,radius+.2,.014,.014,false);
    if(i%4===0)band('cloud',20.92,21.08,.013,.013,false);
    for(const s of sides) {
      for(let k=0;k<16;k++) {
        const q=[wall(i,k,s),wall(i+1,k,s),wall(i+1,k+1,s),wall(i,k+1,s)];
        const mat=k===15?accent:k===12?'violet':k<2?'alloy':'cloud';
        p.quad(mat,...(s>0?q:q.reverse()));
      }
      if(i%8===0 && (s===1 || Math.abs(Math.cos((i+4)*tau/count))>.55)) {
        p.grind(ramp(8,t=>wall(i+8*t,16,s)));
      }
    }
    const height=wall(i,16,1)[1];
    p.quad('violet',wall(i,16,1),wall(i+1,16,1),next(37,height),ring(37,height));
    p.quad('midnight',ring(37,height),next(37,height),next(37,height+1.2),ring(37,height+1.2));
    band(accent,36.9,37.15,height+1.2);
    // Flatten the inner deck behind the two entry gaps and transition it
    // to a circular centre pad, with a small jump for crossing riders.
    p.quad('violet',ring(7),next(7),wall(i+1,16,-1),wall(i,16,-1));
    band('midnight',4.8,7);
    band('neonSun',4.65,4.8);
    band('cloud',1.75,4.65,1.25,0);
    p.tri('neonArc',[0,1.25,0],next(1.75,1.25),ring(1.75,1.25));
    if(i%8===0) {
      const [x,y,z]=ring(36.75,height);
      p.box('midnight',x-.25,x+.25,z-.25,z+.25,y,y+4);
      p.box(accent,x-.26,x+.26,z-.26,z+.26,y+3.95,y+6.8,false);
    }
  }
  // On each straight approach riders can choose a rail or enter the ring.
  for(const s of sides) {
    for(const x of [-1.3,1.3])p.rail(x,14*s-2.4,14*s+2.4,0,0,'neonSun',.48);
    p.rail(s*20,-7,7,0,0,'neonPlum',.62);
  }
  // A striped gas giant with tilted rings and a field of distant stars.
  const planet=(i,j,r=30)=>{
    const lon=i*tau/48, lat=(j/24-.5)*Math.PI;
    const x=r*Math.cos(lon)*Math.cos(lat), y=r*Math.sin(lat);
    return [x*.966-y*.259-18, y*.966+x*.259+25, r*Math.sin(lon)*Math.cos(lat)+104];
  };
  const stripes=['berry','plum','coral','peach','coral','peach','plum','berry'];
  for(let i=0;i<48;i++) {
    for(let j=0;j<24;j++)p.quad(stripes[Math.floor(j/2)%8],planet(i,j),planet(i,j+1),planet(i+1,j+1),planet(i+1,j),false);
    for(const [r,w,m] of [[35,3,'peach'],[39,5,'neonSun'],[46,1.2,'neonPlum']]) {
      const ring=[planet(i,12,r),planet(i+1,12,r),planet(i+1,12,r+w),planet(i,12,r+w)];
      p.quad(m,...ring,false);
      p.quad(m,...ring.reverse(),false);
    }
  }
  for(let i=0;i<220;i++) {
    const [x,y,z]=at(i*49,.25*(i%23)+147,4+((i*37)%71)), r=i%11===0?.56:.19;
    p.box(i%13?'neonStar':'neonArc',x-r,x+r,z-r,z+r,y-r,y+r,false);
  }
  return p;
}
