import { clamp, extent, rad, transform } from './park-model.js?v=studio1';

// Work from a common snapshot on each drag. Clamp the group together so
// dragging against the boundary never squashes the space between ramps.
export function boxOf(objects) {
  let left=Infinity,back=Infinity,right=-Infinity,front=-Infinity;
  for(const o of objects) {
    const [w,l]=extent(o);
    left=Math.min(left,o.x-w);right=Math.max(right,o.x+w);
    back=Math.min(back,o.z-l);front=Math.max(front,o.z+l);
  }
  return {left,right,back,front,x:(left+right)/2,z:(back+front)/2};
}

export function within(objects,lot) {
  if(!objects.length)return true;
  const b=boxOf(objects);
  return b.left>=1-lot.x-1e-6&&b.right<=lot.x-1+1e-6&&b.back>=1-lot.z-1e-6&&b.front<=lot.z-1+1e-6;
}

export function translate(objects,lot,dx,dz) {
  const b=boxOf(objects);
  const minX=1-lot.x-b.left,maxX=lot.x-1-b.right,minZ=1-lot.z-b.back,maxZ=lot.z-1-b.front;
  if(minX>maxX+1e-6||minZ>maxZ+1e-6)return null;
  dx=clamp(dx,minX,maxX);dz=clamp(dz,minZ,maxZ);
  return objects.map(o=>({...o,x:o.x+dx,z:o.z+dz}));
}

export function rotateGroup(objects,lot,delta) {
  const x=objects.reduce((sum,o)=>sum+o.x,0)/objects.length;
  const z=objects.reduce((sum,o)=>sum+o.z,0)/objects.length;
  const c=Math.cos(rad(delta)),s=Math.sin(rad(delta));
  return translate(objects.map(o=>({...o,x:x+(o.x-x)*c+(o.z-z)*s,z:z+(o.z-z)*c-(o.x-x)*s,
    yaw:(o.yaw+delta+360)%360})),lot,0,0);
}

export function copies(objects,lot) {
  const b=boxOf(objects),dx=b.right-b.left+1,dz=b.front-b.back+1;
  const dirs=[[b.x<=0?dx:-dx,0],[b.x>0?dx:-dx,0],[0,b.z<=0?dz:-dz],[0,b.z>0?dz:-dz]];
  for(const [x,z] of dirs) {
    const next=objects.map(o=>({...o,x:o.x+x,z:o.z+z}));
    if(within(next,lot))return next;
  }
  // Large sections may have no room side by side. Still make the copy
  // easy to grab, and refuse a completely overlapping duplicate.
  for(const [x,z] of dirs) {
    const next=translate(objects,lot,Math.sign(x)*4,Math.sign(z)*4);
    if(next&&Math.hypot(next[0].x-objects[0].x,next[0].z-objects[0].z)>.5)return next;
  }
  return null;
}

// Seek matching outward-facing edges in world space. Midpoints match even
// when the ramps have different widths or both were rotated off the grid.
function sockets(o) {
  return [[0,o.l/2],[o.w/2,0],[0,-o.l/2],[-o.w/2,0]].map(([u,v],i)=>{
    const [x,,z]=transform(o,[u,0,v]);
    return {x,z,angle:(o.yaw+90*i)%360};
  });
}
export function magnet(o,others,lot,distance) {
  if(o.kind==='spawn'||o.kind==='tree')return null;
  const ends=sockets(o);
  let best=null;
  for(const other of others) {
    if(other===o||other.kind==='tree')continue;
    if(Math.hypot(other.x-o.x,other.z-o.z)>distance+(Math.max(o.w,o.l)+Math.max(other.w,other.l))*.5)continue;
    for(const a of sockets(other))for(const b of ends) {
      if(Math.abs(Math.abs(a.angle-b.angle)-180)>.01)continue;
      const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz);
      if(d>distance || (best&&d>=best.d))continue;
      if(!within([{...o,x:o.x+dx,z:o.z+dz}],lot))continue;
      best={dx,dz,d,x:a.x,z:a.z};
    }
  }
  return best;
}

export function below(o,others) {
  // A single flat deck must support all four corners.
  for(const b of [...others].sort((a,b)=>b.h+b.lift-a.h-a.lift)) {
    if(b===o||!['deck','ledge'].includes(b.kind)||b.lift+b.h>36)continue;
    const a=rad(o.yaw-b.yaw),c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
    const dx=o.x-b.x,dz=o.z-b.z,t=rad(b.yaw);
    if(Math.abs(dx*Math.cos(t)-dz*Math.sin(t))+(o.w*c+o.l*s)*.5<=b.w*.5+.001 &&
       Math.abs(dx*Math.sin(t)+dz*Math.cos(t))+(o.l*c+o.w*s)*.5<=b.l*.5+.001)return b.lift+b.h;
  }
  return null;
}
