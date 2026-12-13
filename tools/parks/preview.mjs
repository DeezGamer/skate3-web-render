// Render lightweight menu shots from the actual level triangles at build time.
// No map downloads, 3D engine, or GPU are required to browse the menu.
import { deflateSync, inflateSync } from 'node:zlib';
import { normal, linear } from './geometry.mjs';

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=a=>a.map(x=>x/Math.hypot(...a));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];

function png(width,height,data) {
  const number=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n>>>0);return b;};
  const chunk=(tag,payload)=>{
    const body=Buffer.concat([Buffer.from(tag),payload]);
    let crc=-1;
    for(const b of body){
      crc^=b;
      for(let k=0;k<8;k++) crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return Buffer.concat([number(payload.length),body,number(~crc)]);
  };
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(width),number(height),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))]);
}

// Feature Park's pinned SKATE15 file has stream-separated vertex fields and
// zigzag delta indices. Only the positions, material IDs and indices are needed.
export function featureScene(bytes) {
  function unpack(at,method) {
    if(bytes.readUInt32LE(at)!==method)throw Error('Unexpected Feature Park encoding');
    return inflateSync(bytes.subarray(at+(method===1?8:12),at+8+bytes.readUInt32LE(at+4)));
  }
  const materials=unpack(272,1);
  const colors={};
  for(let i=1,at=0;i<=18;i++) {
    at+=4+materials.readUInt32LE(at);
    colors[i]=[12,16,20].map(offset=>materials.readFloatLE(at+offset)**1.7);
    at+=84;
  }
  const vertices=unpack(131762,8), indices=unpack(382205,9);
  const points=Array.from({length:29954},(_,i)=>[0,4,8].map(j=>vertices.readFloatLE(i*12+j)));
  const faces=[];
  let at=0, last=0;
  function index(){
    let n=0,k=0,b;
    do { b=indices[at++]; n|=(b&127)<<k; k+=7; } while(b&128);
    last+=(n>>>1)^-(n&1);
    return last;
  }
  for(let i=0;i<45216;i+=3) {
    const a=index(),b=index(),c=index();
    const m=vertices.readUInt32LE(29954*40+a*4);
    faces.push({m,points:[points[a],points[b],points[c]]});
  }
  return {colors,faces,sky:linear('b7dcfb')};
}

const views={
  FirelineRidge:[[-172,2393,-7963],[73,2160,-7486],83],
  AtlasMegaPark:[[137,1692,-5938],[-36,1487,-5580],77],
  NeonDivide:[[-91,1165,-3960],[41,1049,-3750],81],
  SunstoneMesa:[[190,531,-1370],[-102,290,-912],75],
  SkybreakCoast:[[156,411,-1098],[-72,234,-638],80],
  MetroExchange:[[71,42,-80],[-6,3,6],84],
  PineRidge:[[-92,83,-94],[20,3,39],87],
  CarnivalPier:[[42,41,-51],[-18,6,45],86],
  DustCircuit:[[102,104,-128],[-10,0,13],83],
  CrownMegaPark:[[83,91,-103],[-5,7,4],82],
  CivicSquare:[[-43,32,-50],[4,1,20],80],
  FreightHarbor:[[51,37,-69],[-12,1,4],79],
  MirageResort:[[-46,46,-68],[12,0,9],85],
  DragonPeaks:[[64,135,-297],[-35,66,-208],75],
  SunsetKeys:[[-38,135,-325],[-116,68,-198],74],
  RocketWorks:[[87,136,-356],[23,88,-251],76],
  PrismFalls:[[-80,122,-316],[-21,69,-224],80],
  EmberCrater:[[15,40,-78],[-5,22,-1],67],
  HangarEleven:[[11,10,-26],[-5,3,6],80],
  MarketSteps:[[-18,6,24],[0,2,-4],72],
  OrbitStation:[[18,10,-25],[-4,4.3,9],86],
  Cloudbreaker:[[33,64,-136],[-12,30,-37],68],
  GlacierRun:[[10,40,-88],[-1,20,-34],73],
  TidalLoop:[[32,28,-79],[0,12,-32],78],
  VoltageCity:[[26,43,-72],[-7,20,-7],70],
  CanyonRush:[[16,31,-43],[-3,10,14],64],
  NeonBasin:[[18,18,-25],[0,2,0],72],
  SkylineGap:[[15,26,-53],[-3,8,0],67],
  SnakeRun:[[10,50,-64],[-2,13,-8],65],
  SummitRun:[[21,26,-61],[-2,5,-7],59],
  SwitchyardPlaza:[[15,9,-24],[-2,0,-2],68],
  Riverpipe:[[6.5,6.7,-29],[0,3,-10],70],
  FeaturePark:[[21,13,38],[0,1,5],66],
};

export function preview(name,scene,overhead=false) {
  const [eye,target,fov]=views[name];
  const w=overhead?1280:1536,h=overhead?1280:864,focal=w*.5/Math.tan(fov*Math.PI/360);
  const f=unit(sub(target,eye)),right=unit(cross(f,[0,1,0])),up=cross(right,f);
  const depth=new Float32Array(w*h), pixels=Buffer.alloc(w*h*3);
  const colors=Object.fromEntries(Object.entries(scene.colors).map(([k,v])=>[k,typeof v==='string'?linear(v):v]));
  const light=unit([-.52,.76,-.39]);
  for(let y=0;y<h;y++){
    const sky=scene.sky.map(c=>Math.min(255,255*Math.pow(c,.4545)*(.83+.33*y/h)));
    for(let x=0;x<w;x++)for(let j=0;j<3;j++)pixels[(y*w+x)*3+j]=sky[j];
  }
  const project=p=>{
    if(overhead) {
      const [left,right,back,front]=scene.bounds;
      return [w*(p[0]-left)/(right-left),h*(front-p[2])/(front-back),1+p[1]/100];
    }
    const v=sub(p,eye),z=dot(v,f);
    return [w/2+focal*dot(v,right)/z,h/2-focal*dot(v,up)/z,1/z];
  };
  function draw([ax,ay,az],[bx,by,bz],[cx,cy,cz],color) {
    const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(d)<.00001)return;
    const xl=Math.max(0,Math.ceil(Math.min(ax,bx,cx))), xh=Math.min(w-1,Math.max(ax,bx,cx));
    const yl=Math.max(0,Math.ceil(Math.min(ay,by,cy))), yh=Math.min(h-1,Math.max(ay,by,cy));
    for(let y=yl;y<=yh;y++)for(let x=xl;x<=xh;x++){
      const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d;
      const b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d;
      if(a<-.000001||b<-.000001||a+b>1.000001)continue;
      const z=az*a+bz*b+cz*(1-a-b), i=y*w+x;
      if(z<=depth[i])continue;
      depth[i]=z;
      const haze=overhead ? 0 : Math.min(.58,(scene.marathon ? .00000057 : scene.districts ? .00000026 : scene.spots ? .000009 : .000041)/(z*z));
      for(let j=0;j<3;j++)pixels[3*i+j]=color[j]*(1-haze)+haze*[175,203,222][j];
    }
  }
  for(const {m,points} of scene.faces) {
    const n=normal(...points);
    if(!n || (overhead?n[1]<=0:dot(n,sub(eye,points[0]))<0))continue;
    const shade=.39+.16*n[1]+.61*Math.max(0,dot(n,light));
    const color=colors[m].map(c=>Math.min(255,Math.round(255*Math.pow(c*shade,.4545))));
    if(overhead) {
      draw(...points.map(project),color);
      continue;
    }
    const clipped=[];
    for(let i=0;i<3;i++) {
      const a=points[i],b=points[(i+1)%3];
      const da=dot(sub(a,eye),f)-.5, db=dot(sub(b,eye),f)-.5;
      if(da>=0)clipped.push(project(a));
      if((da>=0)!==(db>=0))clipped.push(project(a.map((x,k)=>x+(b[k]-x)*da/(da-db))));
    }
    for(let i=2;i<clipped.length;i++)draw(clipped[0],clipped[i-1],clipped[i],color);
  }
  const row=1+3*w/2, data=Buffer.alloc(h/2*row);
  for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2) {
    const i=y*w+x;
    const factor=overhead?1.003:1.012;
    const edge=depth[i+2]>depth[i]*factor || depth[i+w*2]>depth[i]*factor;
    for(let c=0;c<3;c++){
      const k=i*3+c;
      data[(y/2)*row+x*1.5+1+c]=(pixels[k]+pixels[k+3]+pixels[k+w*3]+pixels[k+w*3+3])*(edge?.185:.25);
    }
  }
  return png(w/2,h/2,data);
}
