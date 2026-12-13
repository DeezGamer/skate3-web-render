// Geometry for parks that can be crossed in either direction. All positions
// (including the markers on the overview) share the engine's X/Z ground plane.
import { Park } from './geometry.mjs';
import { perimeter } from './courses.mjs';

export const turn=Math.PI/2;

export class SkatePark extends Park {
  holes=[];
  constructor(name,half,back,front,time,sky,spots) {
    super(name,spots[0].start,time,sky);
    this.spots=spots;
    this.bounds=[-half,half,back,front];
    Object.assign(this.colors,{
      ink:'122943',jade:'009d97',aqua:'53dacc',coral:'f25856',gold:'ffc034',
      sand:'efc998',plum:'683e6e',rose:'e05283',ivory:'fff1ce',pool:'79c7df',
      ocean:'1e627f',midnight:'1d354e',rust:'b0482a',leaf:'50835d',
      neonWhite:'fffbea',neonPink:'ff7693',neonTeal:'6bffdc',
    });
  }
  // Slabs stop at the edges of the recessed pools. A single floor under
  // the whole park would seal the bowls and catch the board at ground level.
  pave(material,edge) {
    const [left,right,back,front]=this.bounds;
    const breaks=[...new Set([back,front,...this.holes.flatMap(h=>h.slice(2))])].sort((a,b)=>a-b);
    for(let i=1;i<breaks.length;i++) {
      const z0=breaks[i-1],z1=breaks[i];
      let x=left;
      for(const [a,b] of this.holes.filter(h=>h[2]<z1 && h[3]>z0).sort((a,b)=>a[0]-b[0])) {
        if(a<x || b>right || z0<back || z1>front)throw Error('Overlapping or out-of-bounds pool');
        if(a>x)this.strip(material,x,a,z0,z1,0);
        x=b;
      }
      if(x<right)this.strip(material,x,right,z0,z1,0);
    }
    perimeter(this,right,back,front,edge);
    return this;
  }
}

export function spot(id,label,hint,x,z,yaw=0,y=0) {
  return {id,label,hint,start:[x,y+.48,z,yaw]};
}

// Transform an entire skate feature, including collision and grind splines.
export function place(p,x,z,yaw,make,y=0) {
  const local=new Park('piece',[0,0,0,0],12,'ffffff');
  local.colors=p.colors;
  make(local);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const world=([u,h,v])=>[x+u*c+v*s,y+h,z+v*c-u*s];
  for(const face of local.faces)p.tri(face.m,...face.points.map(world),face.solid);
  for(const rail of local.rails)p.grind(rail.map(world));
}

export function paint(p,m,x0,x1,z0,z1,y=0) {
  p.strip(m,x0,x1,z0,z1,y+.014,y+.014,false);
}

export function ring(p,m,x,z,y,r0,r1,count=64) {
  const pt=(i,r)=>[x+r*Math.cos(i*2*Math.PI/count),y,z+r*Math.sin(i*2*Math.PI/count)];
  for(let i=0;i<count;i++)p.quad(m,pt(i,r0),pt(i+1,r0),pt(i+1,r1),pt(i,r1),false);
}

// The outermost ring matches the rectangular pavement cut exactly. Changing
// the radius around the perimeter makes linked lobes with a shared bottom.
// The shallow side is an exit bank. The far wall approaches vertical.
export function bowl(p,x,z,rx,rz,depth,style,band,bed,phase=0) {
  p.holes.push([x-rx,x+rx,z-rz,z+rz]);
  const count=80,levels=16;
  const columns=Array.from({length:count},(_,i)=>{
    const a=i*2*Math.PI/count,c=Math.cos(a),s=Math.sin(a);
    const lobe=style==='clover'?.86+.13*Math.cos(a*3+phase)
      :style==='kidney'?.86+.09*Math.cos(a*2+phase)+.07*Math.sin(3*a)
      :style==='lagoon'?.87+.12*Math.cos(2*a+phase):.93;
    const slope=Math.max(0,Math.cos(a-phase))**4;
    const maxAngle=1.49-.74*slope;
    const reach=Math.min(depth*(1.18+1.6*slope),.73*Math.min(rx,rz)*lobe);
    const pts=[];
    for(let k=0;k<=levels;k++) {
      const t=k*maxAngle/levels;
      const d=reach*(1-Math.sin(t)/Math.sin(maxAngle));
      const h=depth*(Math.cos(maxAngle)-Math.cos(t))/(1-Math.cos(maxAngle));
      pts.push([x+c*(rx*lobe-d),h,z+s*(rz*lobe-d)]);
    }
    for(const offset of [.43,1.15])pts.push([x+c*(rx*lobe+offset),0,z+s*(rz*lobe+offset)]);
    const f=Math.max(Math.abs(c),Math.abs(s));
    pts.push([x+rx*c/f,0,z+rz*s/f]);
    return pts;
  });
  for(let i=0;i<count;i++) {
    const a=columns[i],b=columns[(i+1)%count];
    p.tri(bed,[x,-depth,z],b[0],a[0]);
    for(let k=0;k<a.length-1;k++) {
      const m=k===levels?'white':k===levels+1?band:k===levels+2?'slate':
        k>=levels-3?(i%5===0?'white':band):k===3?'white':bed;
      p.quad(m,a[k],b[k],b[k+1],a[k+1]);
    }
    if(i%10===0)p.grind(Array.from({length:11},(_,j)=>columns[(i+j)%count][levels]));
  }
  const logo=Math.min(rx,rz)*.14;
  ring(p,band,x,z,-depth+.012,logo*.72,logo);
  ring(p,'white',x,z,-depth+.012,logo*1.1,logo*1.18);
}

// One continuous curved curb, with a skateable cap and grind paths split
// into arcs so a skater can join from multiple directions.
export function arc(p,x,z,r,width,h,from,to,m) {
  const n=8*Math.max(1,Math.ceil((to-from)/turn));
  const pt=(i,rad,y)=>[x+Math.cos(from+(to-from)*i/n)*rad,y,z+Math.sin(from+(to-from)*i/n)*rad];
  for(let i=0;i<n;i++) {
    p.quad('ivory',pt(i,r-width,h),pt(i+1,r-width,h),pt(i+1,r,h),pt(i,r,h));
    for(const rad of [r,r-width]) {
      const side=[pt(i,rad,0),pt(i,rad,h),pt(i+1,rad,h),pt(i+1,rad,0)];
      p.quad(m,...(rad===r?side:side.reverse()));
      if(i%8===0)p.grind(Array.from({length:9},(_,j)=>pt(i+j,rad,h)));
    }
  }
  if(to-from<2*Math.PI)for(const i of [0,n]) {
    const end=[pt(i,r,0),pt(i,r-width,0),pt(i,r-width,h),pt(i,r,h)];
    p.quad(m,...(i?end.reverse():end));
  }
}

// Low bank up, long manual pad, stairs down the middle, continuous sloped
// shoulders on both sides for the return trip.
export function stairs(p,x,z,yaw,steps,m,w=10) {
  place(p,x,z,yaw,q=>{
    const y=.2*steps,len=.46*steps;
    q.profile(-w,w,[[-19-y*3,0],[-19,y],[0,y]],'light',m,0,m);
    for(let i=0;i<steps;i++) {
      const h=y*(1-i/steps),a=.46*i;
      q.box(i%2?'pavement':'light',-w*.64,w*.64,a,a+.46,0,h);
      paint(q,'white',-w*.64,w*.64,a+.38,a+.46,h);
    }
    for(const s of [-1,1]) {
      q.profile(s<0?-w:w*.64,s<0?-w*.64:w,[[0,y],[len,0]],'slate',m,0,m);
      q.rail(s*w*.5,-.6,len+.6,y,0,m,.76);
      q.rail(s*(w-.7),-16,-3,y,y,m,.55);
    }
    q.rail(0,-1,len+1,y,0,m,.75);
  });
}

// Joined elevated span, with a real underside and no sidewall across
// the opening. The central aisle can be skated underneath at ground level.
export function bridge(p,x,z,yaw,h,halfSpan,m) {
  place(p,x,z,yaw,q=>{
    const b=halfSpan,a=b+h*3.5;
    q.profile(-5,5,[[-a,0],[-b,h]],'pavement',m,0,m);
    q.profile(-5,5,[[b,h],[a,0]],'pavement',m,0,m);
    q.box('slate',-5,5,-b,b,h-.55,h);
    for(const s of [-1,1]) {
      q.rail(s*4.7,-b,b,h,h,m,.7);
      paint(q,m,s*4-.2,s*4+.2,-b,b,h);
      for(let z=-b;z<b-1;z+=4)paint(q,'white',-.12,.12,z,z+1.8,h);
    }
  });
}
