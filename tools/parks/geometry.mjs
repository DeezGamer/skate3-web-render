// Build portable SKATE14 maps with the same mesh for visuals and collision.
// Coordinates are metres, +Y is up, and heading zero looks along +Z.
import { deflateSync } from 'node:zlib';

const u32 = (...v) => {
  const b = Buffer.alloc(v.length * 4);
  v.forEach((n, i) => b.writeUInt32LE(n, i * 4));
  return b;
};
const floats = (...v) => {
  const b = Buffer.alloc(v.length * 4);
  v.forEach((n, i) => b.writeFloatLE(n, i * 4));
  return b;
};
const str = s => Buffer.concat([u32(Buffer.byteLength(s)), Buffer.from(s)]);
const block = data => {
  const compressed = deflateSync(data, { level: 9 });
  return Buffer.concat([u32(1, compressed.length), compressed]);
};
const difference = (a,b) => a.map((n,i) => n - b[i]);
export function normal(a,b,c) {
  const [x,y,z] = difference(b,a), [i,j,k] = difference(c,a);
  const n = [y*k-z*j,z*i-x*k,x*j-y*i], l = Math.hypot(...n);
  return l < 1e-7 ? null : n.map(v => v/l);
}
export function linear(hex) {
  return hex.match(/../g).map(pair => (parseInt(pair,16)/255)**2.2);
}
const palette = {
  pavement:'a8b2b8', light:'d0d8da', slate:'526477', graphite:'263343', steel:'9ba8b2',
  white:'fcf7da', lemon:'fed349', orange:'f46c37', teal:'12afa7', blue:'2865ac',
  red:'ca493b', timber:'d69b67', darkwood:'916143', grass:'72956c', pine:'225b50',
  mint:'41917a', trunk:'6b5143', glass:'7da1b3', brick:'ad6152', stone:'81909a',
  snow:'f2f5f5', ice:'b7cdd9', window:'f8ce85',
};

export class Park {
  constructor(name, spawn, hour, sky) {
    this.name = name;
    this.spawn = spawn;
    this.hour = hour;
    this.sky = linear(sky);
    this.faces = [];
    this.rails = [];
    this.colors = {...palette};
  }
  tri(m, a,b,c, solid=true) {
    if (!this.colors[m]) throw Error('Unknown material ' + m);
    if (!normal(a,b,c)) return; // Tapered banks terminate in a single point.
    this.faces.push({m, points:[a,b,c], solid});
  }
  quad(m, a,b,c,d, solid=true) {
    this.tri(m,a,b,c,solid);
    this.tri(m,a,c,d,solid);
  }
  // A strip running down the course, optionally sloped.
  strip(m,x0,x1,z0,z1,y0,y1=y0,solid=true) {
    this.quad(m,[x0,y0,z0],[x0,y1,z1],[x1,y1,z1],[x1,y0,z0],solid);
  }
  box(m,x0,x1,z0,z1,y0,y1,solid=true) {
    const a=[x0,y0,z0], b=[x1,y0,z0], c=[x1,y0,z1], d=[x0,y0,z1];
    const e=[x0,y1,z0], f=[x1,y1,z0], g=[x1,y1,z1], h=[x0,y1,z1];
    this.quad(m,e,h,g,f,solid);
    this.quad(m,a,b,c,d,solid);
    this.quad(m,a,e,f,b,solid);
    this.quad(m,b,f,g,c,solid);
    this.quad(m,c,g,h,d,solid);
    this.quad(m,d,h,e,a,solid);
  }
  // Profiles use [distance, height] samples. Edge paint sits on the riding
  // surface itself so a stripe never creates an extra collision seam.
  profile(x0,x1,path,m,side,base=0,trim=null) {
    for (let i=1;i<path.length;i++) {
      const [z,y]=path[i-1], [end,h]=path[i];
      if (end < z) throw Error('Profile runs backwards');
      const main=typeof m==='function' ? m(i) : m;
      const w=trim ? 0.19 : 0;
      this.strip(main,x0+w,x1-w,z,end,y,h);
      if (trim) {
        this.strip(trim,x0,x0+w,z,end,y,h);
        this.strip(trim,x1-w,x1,z,end,y,h);
      }
      if (base===null) continue;
      this.quad(side,[x0,base,z],[x0,base,end],[x0,h,end],[x0,y,z]);
      this.quad(side,[x1,base,end],[x1,base,z],[x1,y,z],[x1,h,end]);
    }
    if (base===null) return;
    const [a,b]=path[0], [c,d]=path.at(-1);
    this.quad(side,[x0,base,a],[x0,b,a],[x1,b,a],[x1,base,a]);
    this.quad(side,[x0,base,c],[x1,base,c],[x1,d,c],[x0,d,c]);
  }
  grind(points) {
    this.rails.push(points);
  }
  rail(x,z0,z1,y0,y1=y0,color='lemon',height=.62) {
    const a=y0+height, b=y1+height, w=.055;
    this.grind([[x,a,z0],[x,b,z1]]);
    this.strip(color,x-w,x+w,z0,z1,a,b);
    this.strip('graphite',x+w,x-w,z0,z1,a-.095,b-.095);
    for(const sign of [-1,1]) {
      const u=x+sign*w;
      const points=[[u,a-.095,z0],[u,a,z0],[u,b,z1],[u,b-.095,z1]];
      this.quad(color,...(sign===1 ? points : points.reverse()));
    }
    this.quad(color,[x-w,a-.095,z0],[x-w,a,z0],[x+w,a,z0],[x+w,a-.095,z0]);
    this.quad(color,[x-w,b-.095,z1],[x+w,b-.095,z1],[x+w,b,z1],[x-w,b,z1]);
    const intervals=Math.ceil((z1-z0)/3);
    for(let i=0;i<=intervals;i++) {
      const t=.055+.89*i/intervals, z=z0+(z1-z0)*t, y=y0+(y1-y0)*t;
      this.box('graphite',x-.037,x+.037,z-.037,z+.037,y-.08,y+height-.07);
    }
  }
  // An open-backed ramp with a smooth transition to a steep upper lip.
  quarter(x0,x1,start,radius,dir,material='light',paint='teal',base=0) {
    const path=Array.from({length:21},(_,k)=>{
      const a=k*Math.PI/42;
      return [start+dir*radius*Math.sin(a),base+radius*(1-Math.cos(a))];
    });
    const [z,y]=path.at(-1);
    path.push([z+dir*2.4,y]);
    this.profile(x0,x1,dir>0?path:path.reverse(),material,paint,base,paint);
    this.grind([[x0,y,z],[x1,y,z]]);
    this.box('steel',x0,x1,z-.043,z+.043,y-.022,y+.027,false);
  }
  tree(x,z,y,s) {
    this.box('trunk',x-s*.1,x+s*.1,z-s*.1,z+s*.1,y,y+1.7*s,false);
    for(const [i,m] of ['pine','mint','pine'].entries()) {
      const h=y+s*(1.15+i*1.09), r=s*(1.65-.32*i);
      const point=t=>[x+r*Math.cos(t),h,z+r*Math.sin(t)];
      for(let k=0;k<8;k++)this.tri(m, point((k+1)*Math.PI/4),point(k*Math.PI/4),[x,h+2.6*s,z],false);
    }
  }
  town(x,z,w,d,h,material) {
    this.box(material,x,x+w,z,z+d,-2,h,false);
    this.box('graphite',x-.18,x+w+.18,z-.18,z+d+.18,h,h+.35,false);
    this.box('slate',x+w*.55,x+w*.88,z+1,z+d*.62,h,h+1.6,false);
    for(let y=2;y<h-1.4;y+=3.4) {
      const glazing=(Math.floor(y*10)%5===0)?'window':'glass';
      for(const edge of [x-.04,x+w+.04]) {
        this.quad(glazing,[edge,y,z+1],[edge,y+1.45,z+1],[edge,y+1.45,z+d-1],[edge,y,z+d-1],false);
        this.quad(glazing,[edge,y,z+d-1],[edge,y+1.45,z+d-1],[edge,y+1.45,z+1],[edge,y,z+1],false);
      }
      this.quad(glazing,[x+1,y,z-.05],[x+1,y+1.45,z-.05],[x+w-1,y+1.45,z-.05],[x+w-1,y,z-.05],false);
    }
  }
  encode() {
    const names=[...new Set(this.faces.map(f=>f.m))], materials=[];
    const ids=new Map(names.map((m,i)=>[m,i+1]));
    for (const name of names) {
      const metal=['steel','lemon'].includes(name);
      const glow=name.startsWith('neon')?1.25:name==='window'?.55:0;
      materials.push(str(name),u32(metal?3:1),floats(.82,0,...linear(this.colors[name]),metal?.36:.78,glow),
        u32(0,0),floats(0),u32(0,0,0,0),floats(.5),u32(3,1,0,0,0));
    }
    const verts=[], indices=[], collision=[], lookup=new Map();
    for(const face of this.faces) {
      const {m,points,solid}=face, id=ids.get(m), n=normal(...points);
      for (const p of points) {
        const key=[id,...p,...n].join(',');
        if(!lookup.has(key)) {
          lookup.set(key,verts.length);
          verts.push(Buffer.concat([floats(...p,...n,p[0],p[2],0,0),u32(id),floats(p[0],p[2]),u32(0)]));
        }
        indices.push(lookup.get(key));
      }
      if(solid)collision.push(Buffer.concat([floats(...points.flat()),u32(1,id,0)]));
    }
    const environment=[.1,.35,.7,...this.sky,.16,.24,.33,120,this.hour,.78,18,0,
      .04,.1,.26,1,.32,.1,.05,.035,.06,.007,.015,.045,.045,.085,.17,.008,.014,.032,
      1,.93,.83,.42,.56,.92,1.25,.18,.36,.11,1,1,1];
    const indexBytes=Buffer.alloc(indices.length*4);
    indices.forEach((v,i)=>indexBytes.writeUInt32LE(v,i*4));
    return Buffer.concat([
      Buffer.from('SKATE14\0'),u32(0x12345678),str(this.name),floats(...this.spawn),floats(...environment),
      u32(names.length,0,verts.length,indices.length,collision.length,this.rails.length,0,0,0),
      ...materials,block(Buffer.concat(verts)),block(indexBytes),block(Buffer.concat(collision)),
      ...this.rails.flatMap((points,i)=>[str('grind_'+i),u32(0,0,points.length),floats(...points.flat())]),u32(0)
    ]);
  }
}
