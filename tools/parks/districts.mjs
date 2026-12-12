import { district } from './lines.mjs';

const sides=[-1,1], tau=2*Math.PI;

// Local scenery follows the elevation of the two entry decks. Leave over
// 12 metres of clear space beyond the outer banks for the chase camera.
function hillside(z,half,summit,mid) {
  return z<0?mid+(summit-mid)*Math.min(1,-z/half):mid*Math.max(0,1-z/half);
}
function column(p,x,y,z,r,h,m,tip=r,count=12) {
  const point=(i,w,b)=>[x+w*Math.cos(i*tau/count),b,z+w*Math.sin(i*tau/count)];
  for(let i=0;i<count;i++) {
    const a=point(i,r,y),b=point(i+1,r,y),c=point(i,tip,y+h),d=point(i+1,tip,y+h);
    p.quad(m,a,c,d,b,false);
    p.tri(m,[x,y+h,z],d,c,false);
    p.tri(m,[x,y,z],a,b,false);
  }
}
function peaks(p,x,y,z,r,h,m,top) {
  const n=10;
  const ring=(k,i)=>{
    const a=i*tau/n, s=r*[1,.37+.06*(i%2),.09][k];
    return [x+Math.cos(a)*s+k*r*.1,y+h*[0,.68+.13*(i%2),1][k],z+Math.sin(a)*s];
  };
  for(let j=0;j<n;j++) {
    for(let k=0;k<2;k++)p.quad(k?top:m,ring(k,j),ring(k+1,j),ring(k+1,j+1),ring(k,j+1),false);
    p.tri(top,[x+.2*r,y+1.06*h,z],ring(2,j+1),ring(2,j),false);
  }
}
function pagoda(p,x,y,z,stories) {
  for(let i=0;i<stories;i++) {
    const w=9-i*.85,b=y+i*9;
    p.box('vermilion',x-w,x+w,z-w,z+w,b,b+6.7,false);
    p.box('gold',x-w-.1,x+w+.1,z-w-.1,z+w+.1,b+2,b+5,false);
    for(const s of sides)for(let j=-2;j<=2;j++) {
      const u=x+s*w,v=z+j*w*.42;
      p.box('lacquer',u-.26,u+.26,v-.26,v+.26,b,b+6.8,false);
      p.box('lacquer',x+j*w*.42-.26,x+j*w*.42+.26,z+s*w-.26,z+s*w+.26,b,b+6.8,false);
    }
    const rim=(radius,h)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([dx,dz])=>[x+dx*radius,b+h,z+dz*radius]);
    const eave=rim(w+4,6.7), ridge=rim(w-1,9.6);
    p.box('ocean',x-w-4,x+w+4,z-w-4,z+w+4,b+6,b+6.7,false);
    for(let k=0;k<4;k++) {
      const l=(k+1)%4;
      p.quad('patina',eave[k],ridge[k],ridge[l],eave[l],false);
      const [a,_,c]=eave[k];
      p.box('gold',a-.3,a+.3,c-.3,c+.3,b+6,b+7.9,false);
    }
  }
  column(p,x,y+stories*9,z,1.4,11,'gold',.12);
}
function mountainWorld(p,half,summit,mid) {
  p.strip('mist',-500,500,-700,750,-14,-14,false);
  for(const s of sides) {
    for(let i=0;i<15;i++) {
      const z=-half-14+i*66,y=hillside(z,half,summit,mid);
      const h=y+9+(17*i+3*s)%23;
      peaks(p,s*(209+((i+1)*19)%53),-15,z,83,h+48+(17*i)%56,'basalt','snow');
      const x=s*(146+((i+3)*7)%14);
      column(p,x,-15,z,29,h+2,'jade',22,8);
      column(p,x,h-13,z,23,2,'patina',23,8);
      if(i%3===1)pagoda(p,x,h-11,z,3+(i%4));
      else {
        for(let j=0;j<5;j++) {
          const a=x+(j%2?6:-10),d=z-11+5.5*j;
          p.tree(a,d,h-11,2+.45*(j%3));
        }
      }
      if(i%2) {
        const a=119*s;
        for(const d of [-10,10]) {
          column(p,a,-14,z+d,.98,y+31,'vermilion');
          column(p,a,y+13,z+d,1.38,.67,'gold');
          column(p,a,y+16,z+d,1.38,1,'lacquer');
        }
        p.box('vermilion',a-1,a+1,z-14,z+14,y+12,y+13.1,false);
        p.box('vermilion',a-1.2,a+1.2,z-16,z+16,y+17,y+18.7,false);
        p.box('lacquer',a-1.5,a+1.5,z-17,z+17,y+18.7,y+19.6,false);
      }
    }
  }
  for(const z of [-half,0]) {
    const h=z===0?mid:summit;
    for(const a of [-54,0,54]) {
      const w=2.3;
      p.box('lacquer',a-w,a+w,z+5,z+9,h,h+2);
      p.box('vermilion',a-.5,a+.5,z+6.5,z+7.5,h+2,h+13);
      p.box('gold',a-1.6,a+1.6,z+5.4,z+8.6,h+11,h+14,false);
      p.box('lacquer',a-2,a+2,z+5,z+9,h+14,h+14.65,false);
    }
  }
  pagoda(p,0,0,half+144,6);
}

export function dragonPeaks() {
  return district({
    name:'DragonPeaks',half:380,heights:[106,49],hour:10.8,sky:'a2d6ec',
    colors:{mist:'a9ced7',basalt:'476774',jade:'417c77',patina:'209486',ocean:'174958',
      gold:'ffc757',lacquer:'392c42',vermilion:'e4472e',rice:'f3e2c4',cedar:'d89365'},
    theme:{deck:'rice',table:'rice',bank:'patina',bridge:'jade',skirt:'ocean',light:'gold'},
    lines:[
      ['bamboo','Bamboo Run','flow','hips',4,3,'cedar','Mellow rollers into raised hips',3],
      ['lantern','Lantern Drift','slalom','rail',3,4,'light','Bending banks and long downrails',6],
      ['temple','Temple Walls','vert','double',3,3,'timber','Vert walls into paired step-ups',4],
      ['summit','Dragon Flight','mega','mega',2,2,'vermilion','Four huge launches off the ridge',1],
    ],
    environment:mountainWorld,
  });
}

function palm(p,x,y,z,h) {
  column(p,x,y,z,.68,h,'bark',.37,7);
  for(let i=0;i<9;i++) {
    const a=tau*i/9,r=h*(.57+.13*(i%2)),base=y+h;
    const leaf=(d,w,b)=>[x+r*(Math.cos(a)*d+Math.sin(a)*w),base+b*r,z+r*(Math.sin(a)*d-Math.cos(a)*w)];
    const tip=leaf(1,0,-.12),left=leaf(.46,-.13,.24),right=leaf(.46,.13,.24);
    const stem=leaf(0,0,0),ridge=leaf(.46,0,.32);
    for(const segment of [[left,tip,ridge],[right,ridge,tip],[left,ridge,stem],[stem,ridge,right]]) {
      p.tri(i%2?'palm':'frond',...segment,false);
      p.tri(i%2?'palm':'frond',...segment.reverse(),false);
    }
  }
}
function sail(p,x,z,y,h) {
  const scale=h/32;
  p.box('navy',x-2.5*scale,x+2.5*scale,z-10*scale,z+10*scale,y-1,y+1.5,false);
  column(p,x,y+1,z,.28,h,'white');
  for(const s of sides) {
    const l=s===1?.32:.47;
    const a=[x,y+2.2,z+s],b=[x,y+(s===1?.83:1)*h,z+s],c=[x,y+2.2,z+s*l*h];
    p.tri(s===1?'white':'coral',a,b,c,false);
    p.tri(s===1?'white':'coral',c,b,a,false);
  }
}
function islandWorld(p,half,summit,mid) {
  p.strip('lagoon',-2000,2000,-1400,2400,-26,-26,false);
  // Tiered lagoons follow the downhill piers. Islands and sails sit off the
  // rideable deck. Short boardwalks and ledges connect the lower shore.
  for(const s of sides) {
    for(let i=0;i<10;i++) {
      const z=-half+i*half/5, next=z+half/5;
      const y=hillside(next,half,summit,mid)-21;
      const x0=s===1?101:-520,x1=s===1?520:-101;
      p.strip(i%2?'bluewater':'lagoon',x0,x1,z,next,y,y,false);
      const previous=i===0?y:hillside(z,half,summit,mid)-21;
      p.quad('bluewater',[x0,y,z],[x0,previous,z],[x1,previous,z],[x1,y,z],false);
      p.quad('foam',[x0,y,z],[x1,y,z],[x1,previous,z],[x0,previous,z],false);
      p.strip('foam',x0,x1,z+.2,z+2,y+.08,y+.08,false);
      const u=s*(148+(i*23)%33), a=z+half/10;
      column(p,u,y-.5,a,26,2.6,'sand',20);
      column(p,u,y+2,a,18,1.8,'palm',16);
      for(let j=0;j<6;j++) {
        const b=j*tau/6;
        palm(p,u+Math.cos(b)*11,y+3.7,a+Math.sin(b)*11,13+(i*7+3*j)%11);
      }
      sail(p,s*(122+i%3*4),z+11,y,25+(i*9+7*s)%13);
      sail(p,s*218,z+37,y,38);
      for(let j=0;j<12;j++) {
        const x=s*(109+(j*37)%160),d=z+6*j;
        p.strip('foam',x-2,x+2,d,d+.29,y+.1,y+.1,false);
      }
      if(i%3===1) {
        const x=s*114;
        for(let j=0;j<6;j++)column(p,x,y+j*6,z+48,5-j*.39,6,j%2?'coral':'white',5-(j+1)*.39);
        column(p,x,y+36,z+48,4.7,1,'navy');
        column(p,x,y+37,z+48,2.7,4,'window');
        column(p,x,y+41,z+48,3.6,4,'coral',.4);
      }
    }
    for(let i=0;i<4;i++) {
      const x=s*120,z=half+20+i*22;
      column(p,x,-22,z,14,22,'sand',11);
      palm(p,x,0,z,15);
    }
  }
  p.strip('lagoon',-540,540,half,half+600,-21,-21,false);
  for(let i=0;i<8;i++)sail(p,-130+37*i,half+132+i%3*26,-21,45+i%3*6);
  for(const x of [-54,0,54]) {
    p.box('navy',x-3,x+3,3,9,mid,mid+1.25);
    p.box('sand',x-2.9,x+2.9,3.1,8.9,mid+1.25,mid+1.34);
    palm(p,x,mid+1.3,6,12);
  }
}

export function sunsetKeys() {
  return district({
    name:'SunsetKeys',half:420,heights:[120,60],hour:16.6,sky:'ffc693',
    colors:{lagoon:'21c3c8',bluewater:'19a7c0',coral:'ff6348',foam:'ddfffd',navy:'1a4c75',
      bark:'805437',palm:'219775',frond:'71c76e',sand:'f9d288',board:'e2aa75',tile:'80dbe6'},
    theme:{deck:'board',table:'sand',bank:'tile',bridge:'navy',skirt:'navy',light:'coral'},
    lines:[
      ['tide','Easy Tide','flow','flow',4,5,'light','Nine low jumps and wide landings',6],
      ['pier','Pier Grind','rail','double',4,3,'board','Twin rails into island step-ups',2],
      ['wave','Wave Rider','hips','vert',4,3,'bluewater','Alternate hips and deep walls',9],
      ['horizon','Horizon Launch','double','mega',3,2,'coral','Wide tables into two giant kickers',3],
    ],
    environment:islandWorld,
  });
}

function spaceport(p,half,summit,mid) {
  p.strip('dusk',-600,600,-700,800,-11,-11,false);
  for(const s of sides) {
    for(let i=0;i<16;i++) {
      const z=-half+i*66, h=hillside(z,half,summit,mid);
      const x=s*(132+(i%3)*14);
      const y=h-15;
      p.box('hull',x-16,x+16,z-24,z+24,-12,y,false);
      for(const d of [-11,11])p.box('neonTeal',x+d-1,x+d+1,z-24,z+24,y,y+.3,false);
      if(i%3===1) {
        const a=x+s*6;
        column(p,a,y,z,8,7,'ink',6);
        column(p,a,y+7,z,6,36,'snow');
        column(p,a,y+43,z,6,3,'ink');
        column(p,a,y+46,z,6,11,'alloy');
        column(p,a,y+57,z,6,12,'snow',.35);
        column(p,a,y+55,z,6.05,2,'neonCoral');
        for(const b of sides) {
          column(p,a,y+3,z+b*9,3.2,26,'orange');
          column(p,a,y+29,z+b*9,3.2,7,'snow',.3);
          column(p,a,y+1,z+b*9,3.6,4,'ink',3.3);
        }
        const u=x-s*8;
        for(const d of [-3,3])p.box('coral',u+d-.4,u+d+.4,z-19,z-18,y,y+58,false);
        for(let j=0;j<10;j++) {
          p.box(j%3?'hull':'neonCoral',u-4,u+4,z-20,z-17,y+j*6,y+j*6+.9,false);
        }
      } else {
        p.town(x-12,z-18,24,36,y+19,'alloy');
        for(let j=0;j<4;j++) {
          const b=x-s*12.24;
          p.box(j===0?'neonCoral':'neonTeal',b-.13,b+.13,z-17,z+17,y+1+j*4,y+2+j*4,false);
        }
      }
      const u=206*s;
      p.town(u-14,z-27,28,55,h+12+(i*47)%64,'ink');
    }
    for(const z of [-half,0]) {
      const y=z===0?mid:summit, x=s*54;
      p.box('ink',x-2,x+2,z+3,z+7,y,y+6);
      for(let i=0;i<3;i++)p.box('neonCoral',x-2.1,x+2.1,z+2.8,z+7.2,y+2*i+1,y+2*i+1.5,false);
    }
  }
  for(let i=0;i<11;i++)p.town(-178+33*i,half+128,30,54,28+(i*73)%63,'hull');
  for(let j=0;j<120;j++) {
    const a=tau*j/120,x=295*Math.cos(a),z=295*Math.sin(a),h=summit+40+j*17%84;
    p.box('neonTeal',x-.28,x+.28,z-.28,z+.28,h,h+.6,false);
  }
}

export function rocketWorks() {
  return district({
    name:'RocketWorks',half:480,heights:[138,69],hour:19.2,sky:'574d94',
    colors:{alloy:'b5c2d8',ink:'1f203c',hull:'4e5574',coral:'e14d48',dusk:'34275d',
      violet:'856fb9',neonTeal:'62e4ff',neonCoral:'ff503a'},
    theme:{deck:'hull',table:'light',bank:'ink',bridge:'violet',skirt:'ink',light:'neonTeal'},
    lines:[
      ['taxi','Taxiway','rail','flow',5,4,'alloy','Long rail pairs and easy rollers',7],
      ['tank','Fuel Loop','vert','vert',4,4,'violet','Two downhill pipes with grindable lips',5],
      ['booster','Afterburner','double','hips',4,4,'alloy','Tall step-ups and alternating kickers',4],
      ['countdown','Countdown','mega','double',2,3,'orange','Steep roll-in and five long jumps',6],
    ],
    environment:spaceport,
  });
}

function fallsWorld(p,half,summit,mid) {
  p.strip('river',-750,750,-800,800,-9,-9,false);
  for(const s of sides) {
    for(let i=0;i<20;i++) {
      const z=-half-14+i*51,y=hillside(z,half,summit,mid);
      const x=s*(148+(11*i)%22),h=y+((i*7+s*9+9)%21);
      const x1=x-s*23;
      p.box('basalt',x-22,x+22,z-25,z+25,-11,h,false);
      p.box('cliff',x-23,x+23,z-25,z+25,h-4,h+1,false);
      p.box('fern',x-23,x+23,z-25,z+25,h+1,h+2.5,false);
      if(i%3===1) {
        for(let j=0;j<10;j++) {
          const a=x1-s*(.4+(j*17%5)*.44), d=z-20+j*4;
          p.box(j%4===0?'foam':j%4===2?'river':'cascade',a-.54,a+.54,d,d+4,-9,h+2.9,false);
          p.box('foam',a-3,a+3,d-1,d+4,h+2,h+3.3+(j%4)*.5,false);
        }
      }
      for(let j=0;j<7;j++)p.tree(x+s*(4-j%2*12),z+7*j-21,h+2.5,3+((j*13+i)%6));
      if(i%2===0)peaks(p,x*1.5,-15,z,62,h+66,'cliff','fern');
    }
  }
  // A rainbow at the bottom of the valley and one at the half-way deck.
  for(const [z,y] of [[26,mid],[half+108,0]]) {
    const arc=(a,r)=>[Math.cos(a)*r,y+Math.sin(a)*r,z];
    for(const [i,m] of ['violet','blue','river','lemon','coral'].entries()) {
      const r=114+i*1.85;
      for(let k=0;k<54;k++) {
        const a=k*Math.PI/54,b=(k+1)*Math.PI/54;
        const quad=[arc(a,r),arc(b,r),arc(b,r+1.86),arc(a,r+1.86)];
        p.quad(m,...quad,false);
        p.quad(m,...quad.reverse(),false);
      }
    }
  }
  for(let i=0;i<14;i++) {
    const x=-171+25*i;
    peaks(p,x,-12,half+183,32,34+(i*29)%65,'cliff','fern');
    p.tree(x,half+132,0,5+i%5);
  }
}

export function prismFalls() {
  return district({
    name:'PrismFalls',half:440,heights:[124,64],hour:14.25,sky:'91d8f2',
    colors:{river:'28bece',cascade:'61def5',foam:'cffbff',fern:'64a85f',cliff:'416467',
      basalt:'263845',coral:'ff594b',violet:'9264d1',plank:'ce9861',spruce:'206852'},
    theme:{deck:'plank',table:'light',bank:'spruce',bridge:'fern',skirt:'basalt',light:'foam'},
    lines:[
      ['river','River Bend','slalom','flow',4,5,'light','Carve first, then link five jumps',8],
      ['cascade','Cascade','hips','rail',3,4,'plank','Transfer banks into a rail garden',3],
      ['timber','Timberline','rail','vert',5,3,'timber','Rail chains into a downhill pipe',9],
      ['rainbow','Rainbow Rush','mega','hips',3,4,'river','Three giant tables then four hips',1],
    ],
    environment:fallsWorld,
  });
}
