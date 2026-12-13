const tau=2*Math.PI;
export function column(p,x,y,z,r,h,m,tip=r,count=12) {
  const point=(i,w,b)=>[x+w*Math.cos(i*tau/count),b,z+w*Math.sin(i*tau/count)];
  for(let i=0;i<count;i++) {
    const a=point(i,r,y),b=point(i+1,r,y),c=point(i,tip,y+h),d=point(i+1,tip,y+h);
    p.quad(m,a,c,d,b,false);
    p.tri(m,[x,y+h,z],d,c,false);
    p.tri(m,[x,y,z],a,b,false);
  }
}
export function peaks(p,x,y,z,r,h,m,top) {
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
