import { Park } from './geometry.mjs';
import { chevrons, hip, ledge, perimeter } from './courses.mjs';

const pi = Math.PI;
const smooth = t => .5 - .5 * Math.cos(t*pi);

// Elevated rooftops. The blue bridges bypass both launches, and the
// recessed orange banks catch short jumps without a wall on the far side.
export function skylineGap() {
  const p = new Park('SkylineGap',[0,13.48,-48,0],17.4,'ffc592');
  p.colors.coral = 'f95e45';
  p.colors.roof = '627694';
  const roofs = [[-56,-26,13],[-20,9,9.5],[15,35,6]];
  for (const [i,[a,b,y]] of roofs.entries()) {
    const end = i < 2 ? b-5 : b;
    p.profile(-13,13,[[a,y],[end,y]],'pavement','roof',0,'white');
    for (const side of [-1,1]) {
      const x = side*13;
      for (let h=1.3;h<y-1;h+=2.8) {
        for (let z=a+1;z<end-2;z+=3.2) {
          p.box((Math.floor(z+h)%3)?'glass':'window',x-.06,x+.06,z,z+2.1,h,h+1,false);
        }
      }
      p.rail(side*5.7,a+3,end-3,y,y,i===1?'blue':'coral',.52);
      const ledge=side*10.7;
      p.profile(ledge-.8,ledge+.8,[[a+4,y],[a+6,y+.52],[end-5,y+.52],[end-3,y]],
        'light','blue',y,'coral');
      p.grind([[ledge-.79,y+.52,a+6],[ledge-.79,y+.52,end-5]]);
    }
    chevrons(p,0,end-6,y,'coral');
    if (i===2) continue;
    const next = roofs[i+1][2];
    const lip = [[end,y]];
    for(let k=1;k<=10;k++) lip.push([end+k*.5,y+1.1*(k/10)**2]);
    p.profile(-5,5,lip,'timber','roof',0,'lemon');
    p.profile(-5,5,[[b,next-1.55],[b+6,next]],'light','roof',0,'coral');
    for (const x of [-13,5]) {
      p.profile(x,x+8,[[end,y],[b+6,next]],'blue','roof',0,'white');
      p.rail(x+4,end,b+6,y,next,'lemon',.67);
    }
  }
  const finish=[[35,6]];
  for(let i=1;i<=28;i++) finish.push([35+i*.65,6*(1-smooth(i/28))]);
  p.profile(-13,13,finish,'pavement','roof',0,'coral');
  p.strip('slate',-13,13,53.2,76,0);
  p.quarter(-12,12,65,5,1,'timber','coral');
  p.box('blue',-13,13,-56,-55.72,13,14.2);
  for (const sign of [-1,1]) {
    const x=sign*19.5;
    p.strip('slate',x-6.5,x+6.5,-56,76,0);
    p.quarter(x-5,x+5,-46,4,-1,'light','blue');
    ledge(p,x,-34,14,.95,.48,'coral');
    hip(p,x,-9,5,7,1.7,'blue');
    p.rail(x-2.6,6,23,0,0,'lemon');
    p.rail(x+2.6,6,23,0,0,'coral');
    p.profile(x-4,x+4,[[31,0],[36,1.3],[40,1.3],[45,0]],'pavement','blue',0,'white');
    for(let i=0;i<10;i++) {
      const z=-68+i*15, h=16+(i*13+(sign+1)*5)%33;
      p.town(sign*(37+i%2*4)-6,z,12,13,h,['slate','stone','roof','brick'][i%4]);
      p.town(sign*63-9,z,18,14,h+12,'glass');
    }
  }
  for(let i=0;i<8;i++)p.town(-54+i*14,81,13,13,16+((i*11)%36),'roof');
  p.strip('graphite',-95,95,-85,116,-.12,-.12,false);
  perimeter(p,26,-56,76,'coral');
  return p;
}

// A single closed bowl with two different lobes. Both the flat and deck
// use the transition's exact edge vertices. The coping follows the lip.
export function neonBasin() {
  const p = new Park('NeonBasin',[0,.48,-8,0],19.75,'312c61');
  Object.assign(p.colors,{neonRose:'ff389a',neonIce:'5ff6fa',indigo:'433f80',
    orchid:'795cb9',pool:'80a5cd',tile:'a5d8fa',dusk:'1f2946'});
  const count=96, radius=4.45, steps=18;
  const theta=i=>pi*2*(i%count)/count;
  function rim(i,u) {
    const a=theta(i), x=Math.cos(a), z=Math.sin(a);
    const width=6.1+5*z*z+1.3*z;
    const b=u*(pi*.47/steps);
    return [x*(width+radius*Math.sin(b)),radius*(1-Math.cos(b)),z*(12.7+radius*Math.sin(b))];
  }
  const height=rim(0,steps)[1];
  const outer=i=>{
    const a=theta(i),x=Math.cos(a),z=Math.sin(a),m=Math.max(Math.abs(x),Math.abs(z));
    return [x*25/m,height,z*30/m];
  };
  for(let i=0;i<count;i++) {
    p.tri('pool',[0,0,0],rim(i+1,0),rim(i,0));
    const accent=i%24<12?'neonRose':'neonIce';
    for(let k=0;k<steps;k++) {
      const mat=k===steps-1 ? accent : k===steps-2 ? 'dusk' :
        k===steps-4 ? (i%2?'indigo':'tile') : k<3?'pool':'tile';
      p.quad(mat,rim(i,k),rim(i+1,k),rim(i+1,k+1),rim(i,k+1));
    }
    p.quad(i%12<6?'indigo':'orchid',rim(i,steps),rim(i+1,steps),outer(i+1),outer(i));
    // Separate the loop into long arcs to keep entry possible in either direction.
    if(i%12===0) p.grind(Array.from({length:13},(_,k)=>rim(i+k,steps)));
  }
  for(const side of [-1,1]) {
    const x=side*18, c=side<0?'neonIce':'neonRose';
    p.quarter(x-5,x+5,-21,4.6,-1,'pool',c,height);
    p.quarter(x-5,x+5,21,4.6,1,'pool',c,height);
    p.rail(x-2,-14,14,height,height,c,.61);
    p.profile(x+1,x+4.7,[[-12,height],[-7,height+1],[7,height+1],[12,height]],'tile','dusk',height,c);
    p.rail(x+3,-7,7,height+1,height+1,'neonRose',.44);
    for (const z of [-20,20]) p.rail(side*6,z-2.5,z+2.5,height,height,c,.5);
    for(let i=0;i<11;i++) {
      const z=-30+i*6, h=8+(i*11)%16, a=side*27;
      p.box('dusk',a-1,a+1,z-2.95,z+2.95,0,h,false);
      p.box(c,a-1.04,a+1.04,z-2.95,z+2.95,h-.45,h,false);
      p.box(c,a-1.06,a+1.06,z-.15,z+.15,1,h,false);
    }
    const z=side*26;
    p.box('dusk',-25,25,side*30-.3,side*30+.3,height,height+1.25);
    p.box(c,-25,25,side*30-.33,side*30+.33,height+1.25,height+1.4);
    p.box('dusk',side*25-.3,side*25+.3,-30,30,height,height+1.25);
    p.box(c,side*25-.34,side*25+.34,-30,30,height+1.25,height+1.4);
    p.quarter(-10,10,side*20,4.7,side,'tile',c,height);
    for(let j=0;j<3;j++) {
      const wide=11.8+j*1.6, h=height+7+j*1.5;
      for(const post of [-wide,wide])p.box(c,post-.17,post+.17,z-.18,z+.18,height,h,false);
      p.box(c,-wide-.17,wide+.17,z-.18,z+.18,h,h+.34,false);
    }
    for(let k=0;k<12;k++) {
      const h=10+(k*17)%25, x=k*8-44;
      p.town(x,side*54,7,13,h,'dusk');
    }
  }
  return p;
}

// A winding concrete channel. A wide floor and banked sides give riders
// room to carve, with a smooth rise through each of the three rollers.
export function snakeRun() {
  const p=new Park('SnakeRun',[0,21.48,-76,0],11.85,'a8d7ee');
  Object.assign(p.colors,{fern:'328575',moss:'9bc060',green:'164f49'});
  const edges=[-33,-12,-11.7,-11,-10,-9,-8,-7,-6,-5,-4,4,5,6,7,8,9,10,11,11.7,12,33];
  function section(z) {
    const t=Math.max(0,Math.min(1,(z+66)/158));
    const centre=11*Math.sin(4*pi*t)*(Math.sin(pi*t)**.82);
    let y=21*(1-smooth(t));
    for(const mark of [-47,1,48]) {
      if(Math.abs(z-mark)<7) y+=.57*(1+Math.cos((z-mark)*pi/7));
    }
    const bank=3.5*Math.min(1,Math.max(0,(z+66)/14),Math.max(0,(92-z)/14));
    return edges.map(dx=>{
      const gap=Math.abs(dx);
      const x=gap===33?dx:centre+dx;
      return [x,y+bank*Math.max(0,Math.min(1,(gap-4)/8))**2,z];
    });
  }
  for(let z=-84;z<92;z++) {
    const front=section(z+1), back=section(z);
    for(let i=0;i<edges.length-1;i++) {
      const distance=Math.abs((edges[i]+edges[i+1])/2);
      const m=distance>12?'grass':distance>11.7?'lemon':distance>11?'green':
        distance>7?'fern':distance>4?'light':z%10===0?'ice':'pavement';
      p.quad(m,back[i],front[i],front[i+1],back[i+1]);
    }
    for(const x of [-33,33]) {
      const y0=back[0][1],y1=front[0][1];
      const wall=[[x,y0,z],[x,y0+1.2,z],[x,y1+1.2,z+1],[x,y1,z+1]];
      p.quad('green',...(x<0?wall:wall.reverse()));
      if(z%4===0) {
        const sign=Math.sign(x);
        const pos=back[1][0]+12+sign*(15+(Math.abs(z)*5)%7);
        p.tree(pos,z,y0,1.35+Math.abs(z%9)*.15);
        p.tree(x+sign*(3+Math.abs(z%5)),z+2,y0-1,2.4+Math.abs(z%6)*.2);
      }
    }
    if([-61,-38,-16,8,28,54,81].includes(z)) {
      for (const side of [-1,1]) {
        const x=back[1][0]+12+side*12.45,y=back[0][1];
        p.box('green',x-.13,x+.13,z-.14,z+.14,y-.5,y+3);
        p.box('lemon',x-.3,x+.3,z-.32,z+.32,y+2.1,y+3.35,false);
        p.box('orange',x-.85,x+.85,z-.17,z+.17,y+3.32,y+4.65,false);
      }
    }
  }
  p.box('green',-33,33,-84,-83.7,21,22.4);
  chevrons(p,0,-74,21,'orange');
  p.strip('pavement',-33,33,92,137,0);
  p.quarter(-12,12,122,7.2,1,'timber','fern');
  for(const s of [-1,1]) {
    p.rail(s*7,-81,-67,21,21,'orange');
    p.rail(s*7,98,116,0,0,'orange');
    ledge(p,s*12,97,14,.78,.52,'green');
    hip(p,s*21,103,6.2,7.4,2,'fern');
    p.quarter(s*21-8,s*21+8,121,4.2,1,'light','lemon');
    for(let i=0;i<12;i++)p.tree(s*35,94+i*4,0,1.8+(i%4)*.3);
    p.box('green',s*33-.15,s*33+.15,92,137,0,1.2);
  }
  for(let i=0;i<24;i++)p.tree(-43+i*3.6,140+i%3*3,0,1.8+i%4*.4);
  p.box('green',-33,33,136.7,137,0,1.3);
  p.strip('grass',-140,140,-125,210,-1,-1,false);
  return p;
}

// Eroded sandstone columns. Each layer tapers independently.
function mesa(p,x,z,r,d,h) {
  const layers=[[-2,1,'clay'],[h*.32,.83,'rust'],[h*.38,.8,'sand'],
    [h*.44,.76,'clay'],[h*.76,.7,'rust'],[h*.93,.62,'clay'],[h,.6,'sand']];
  const point=(k,l)=>{
    const [y,w]=layers[l], a=k*pi/5, scale=(1+.11*Math.sin(3*a+z))*w;
    return [x+r*Math.cos(a)*scale,y,z+d*Math.sin(a)*scale];
  };
  for(let k=0;k<10;k++) {
    for(let l=0;l<layers.length-1;l++) {
      p.quad(layers[l][2],point(k,l),point(k,l+1),point(k+1,l+1),point(k+1,l),false);
    }
    p.tri('sand',[x,h,z],point(k+1,6),point(k,6),false);
  }
}

export function canyonRush() {
  const p=new Park('CanyonRush',[0,30.48,-82,0],16.3,'f5c799');
  Object.assign(p.colors,{sand:'efb97a',clay:'c56d41',rust:'963e31',aqua:'2dc8ba',cactus:'397263'});
  const path=[[-92,30],[-75,30]];
  function down(z,y,n) {
    const [a,b]=path.at(-1);
    for(let i=1;i<=n;i++)path.push([a+(z-a)*i/n,b+(y-b)*smooth(i/n)]);
  }
  function jump(z,length,height,table) {
    const y=path.at(-1)[1];
    path.push([z,y]);
    for(let k=1;k<=16;k++)path.push([z+length*k/16,y+height*(k/16)**2]);
    path.push([z+length+table,y+height]);
  }
  down(-21,8,50);
  jump(-14,10,4.2,11);
  down(33,4,24);
  jump(39,8,3.1,8);
  down(76,1.6,22);
  jump(83,7,2.3,6);
  down(114,0,20);
  path.push([149,0]);
  // Leave the central racing line unobstructed. The shoulders provide
  // long grinds and two separate paths through the finish area.
  p.profile(-12,12,path,i=>i%12===0?'darkwood':'timber','rust',0,'aqua');
  for(let i=1;i<path.length;i++) {
    const [z,y]=path[i-1],[b,h]=path[i];
    for(const x of [-6.5,6.5]) p.strip('white',x-.07,x+.07,z,b,y+.016,h+.016,false);
  }
  chevrons(p,0,-80,30,'white');
  chevrons(p,0,124,0,'aqua');
  p.box('rust',-12,12,-92,-91.7,30,31.3);
  p.strip('sand',-12,12,-95,-92,0);
  p.strip('sand',-12,12,149,167,0);
  p.quarter(-12,12,149,9,1,'timber','aqua');
  for (const side of [-1,1]) {
    const x=side*18.5;
    p.strip('sand',x-6.5,x+6.5,-95,167,0);
    for (const [z,b,y] of [[-89,-76,30],[-4,7,12.2],[47,55,7.1],[90,96,3.9],[117,142,0]]) {
      p.rail(side*9.3,z+.2,b-.2,y,y,'aqua',.63);
    }
    for(const z of [-70,-22,23,73,113]) {
      p.profile(x-4.8,x+4.8,[[z,0],[z+6,1.8],[z+11,1.8],[z+17,0]],'light','rust',0,'orange');
      p.rail(x,z+6,z+11,1.8,1.8,'orange',.4);
    }
    p.quarter(x-5,x+5,150,4.4,1,'pavement','rust');
    for(let i=0;i<15;i++) {
      const z=-109+i*21,h=19+(i*13+(side+1)*3)%30;
      mesa(p,side*(39+i%3*2),z,12,14,h);
      mesa(p,side*(68-i%2*3),z+8,18,23,h+14);
      const u=side*26.7;
      p.box('cactus',u-.25,u+.25,z-.25,z+.25,-.4,3.7,false);
      for(const arm of [-1,1]) {
        const y=1.55+arm*.52;
        p.box('cactus',Math.min(u,u+arm),Math.max(u,u+arm),z-.2,z+.2,y,y+.45,false);
        p.box('cactus',u+arm-.2,u+arm+.2,z-.2,z+.2,y,y+1.5,false);
      }
    }
    p.box('rust',side*27-1.1,side*27+1.1,59,63,0,23,false);
  }
  p.box('graphite',-44,44,58,64,22,23,false);
  p.box('rust',-44,44,57.9,64.1,23,24,false);
  for(const z of [58,64]) {
    p.box('rust',-44,44,z-.17,z+.17,29,29.5,false);
    for(let i=-42;i<=42;i+=6) {
      p.box('rust',i-.23,i+.23,z-.16,z+.16,24,29.5,false);
      const a=i%12?24:29,b=i%12?29:24;
      const brace=[[i,a,z],[i,a+.56,z],[i+6,b+.56,z],[i+6,b,z]];
      p.quad('rust',...(z===58?brace:brace.reverse()),false);
    }
  }
  p.strip('sand',-145,145,-148,230,-.25,-.25,false);
  perimeter(p,25,-95,167,'aqua');
  return p;
}
