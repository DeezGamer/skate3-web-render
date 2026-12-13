import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';

export function readCollision(bytes) {
  const offset=16+bytes.readUInt32LE(12);
  let pos=offset+16+180;
  const materials=bytes.readUInt32LE(pos),triangles=bytes.readUInt32LE(pos+16);
  pos+=36;
  for(let i=0;i<materials;i++)pos+=88+bytes.readUInt32LE(pos);
  for(let i=0;i<2;i++)pos+=8+bytes.readUInt32LE(pos+4);
  assert.equal(bytes.readUInt32LE(pos),1);
  const collision=inflateSync(bytes.subarray(pos+8,pos+8+bytes.readUInt32LE(pos+4)));
  assert.equal(collision.length,triangles*48);
  const bins=new Map();
  for(let i=0;i<collision.length;i+=48) {
    const pts=[0,12,24].map(a=>[0,4,8].map(b=>collision.readFloatLE(i+a+b)));
    assert.ok(pts.flat().every(Number.isFinite));
    const zs=pts.map(pt=>pt[2]);
    for(let z=Math.floor(Math.min(...zs));z<=Math.max(...zs);z++) {
      if(!bins.has(z))bins.set(z,[]);
      bins.get(z).push(pts);
    }
  }
  // Intersect a vertical ray with the actual encoded collision triangles.
  // Take the highest face so a stray rail post can't pass as a clear start.
  return (x,z,ceiling=Infinity)=>{
    let height=-Infinity;
    for(const [a,b,c] of bins.get(Math.floor(z)) || []) {
      const det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
      if(det>=-1e-7) continue;
      const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det;
      const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det;
      if(Math.min(u,v,1-u-v)>=-1e-5) {
        const y=u*a[1]+v*b[1]+(1-u-v)*c[1];
        if(y<=ceiling)height=Math.max(height,y);
      }
    }
    return height;
  };
}
