import { normal } from './park-kit.js?v=maker1';
import { pieceMesh, themes, rad, transform, spawnCheck, clamp, lotOf } from './park-model.js?v=build2';

// Orthographic editor, rendered entirely in the browser. A depth and pick
// buffer keep the visible triangle and the draggable object in agreement.
function camera(w,h,view) {
  const c=Math.cos(rad(view.turn)),s=Math.sin(rad(view.turn));
  const t=Math.sin(rad(view.tilt)),u=Math.cos(rad(view.tilt)),k=view.zoom;
  function project([x,y,z]) {
    x-=view.x; z-=view.z;
    const f=-s*x+c*z;
    return [w/2+(c*x+s*z)*k,h/2-(f*t+y*u)*k,-f*u+y*t];
  }
  function floor(x,y) {
    const side=(x-w/2)/k,f=(h/2-y)/(k*t);
    return [view.x+side*c-f*s,view.z+side*s+f*c];
  }
  return {project,floor,eye:[s*u,t,-c*u],scale:k};
}

const toRGB=hex=>hex.match(/../g).map(v=>parseInt(v,16));
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
function line(ctx,points,color,width=1,fill=false) {
  ctx.beginPath();
  for(const [x,y] of points)ctx.lineTo(x,y);
  if(fill) {ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  else {ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();}
}

function slab(ctx,cam,theme,{x:X,z:Z}) {
  const {project:p,scale:k}=cam, night=theme==='night'||theme==='metro';
  const box=[[-X,0,-Z],[X,0,-Z],[X,0,Z],[-X,0,Z]];
  const top=box.map(p);
  for(let i=0;i<4;i++) {
    const a=top[i],b=top[(i+1)%4];
    line(ctx,[a,b,[b[0],b[1]+k*1.8],[a[0],a[1]+k*1.8]],'#20354b',0,true);
  }
  const color={coast:'#697f94',night:'#343755',autumn:'#987671',alpine:'#7296ad',
    ridge:'#779590',metro:'#303752',race:'#605f76',pier:'#ba9b7c'}[theme];
  line(ctx,top,color,0,true);
  const inc=k<.75?20:k<2?10:k>=5?2:5;
  for(let x=-Z;x<=Z;x+=inc) {
    const major=x%10===0;
    const c=major?'#b5ddf438':'#d6eaff19';
    const width=major?1.15:.85;
    if(Math.abs(x)<=X)line(ctx,[p([x,0,-Z]),p([x,0,Z])],c,width);
    line(ctx,[p([-X,0,x]),p([X,0,x])],c,width);
  }
  line(ctx,[...top,top[0]],'#'+themes[theme][5],2);
  if(!night)line(ctx,[p([-X,0,0]),p([X,0,0])],'#e7f5ff32',1);
}

function raster(scene,w,h,cam,ctx,selected=-2,ghost=-3,icons=false) {
  const ids=new Set(Array.isArray(selected)?selected:selected>=0?[selected]:[]);
  const image=ctx.getImageData(0,0,w,h);
  const zbuf=new Float32Array(w*h).fill(-Infinity);
  const pick=new Int16Array(w*h).fill(-1);
  const pixels=image.data, light=[-.43,.8,-.39];
  function fill([ax,ay,az],[bx,by,bz],[cx,cy,cz],rgb,id) {
    const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(den)<1e-6)return;
    const xl=Math.max(0,Math.floor(Math.min(ax,bx,cx))),xr=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
    const yl=Math.max(0,Math.floor(Math.min(ay,by,cy))),yr=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
    const du=(by-cy)/den,dv=(cy-ay)/den;
    for(let y=yl;y<=yr;y++) {
      let a=(xl-cx)*du+(cx-bx)*(y-cy)/den,b=(xl-cx)*dv+(ax-cx)*(y-cy)/den;
      for(let x=xl;x<=xr;x++,a+=du,b+=dv) {
        if(a<-.0001||b<-.0001||a+b>1.0001)continue;
        const dep=cz+(az-cz)*a+(bz-cz)*b,i=y*w+x;
        if(dep<=zbuf[i])continue;
        zbuf[i]=dep;pick[i]=id;
        const o=4*i;
        pixels[o]=rgb[0];pixels[o+1]=rgb[1];pixels[o+2]=rgb[2];pixels[o+3]=255;
      }
    }
  }
  for(const [id,p] of scene.entries()) {
    const colors=new Map();
    const active=ids.has(id);
    for(const f of p.faces) {
      const n=normal(...f.points);
      if(!n||dot(n,cam.eye)<=0)continue;
      if(!colors.has(f.m))colors.set(f.m,toRGB(p.colors[f.m]));
      const shade=f.m.startsWith('neon')?1.2:.61+.53*Math.max(0,dot(n,light))+.035*n[1];
      const rgb=colors.get(f.m).map((c,k)=>id===ghost?c*.45+[50,140,118][k]:c*shade+(active?16:0));
      fill(...f.points.map(cam.project),rgb,id);
    }
  }
  // A silhouette stays legible over ramps of the same colour.
  if (!icons && (ids.size||ghost>=0)) {
    for(let i=w;i<pick.length-w;i++) {
      const id=pick[i];
      if(id<0||(!ids.has(id)&&id!==ghost))continue;
      if(id===pick[i-1]&&id===pick[i+1]&&id===pick[i-w]&&id===pick[i+w])continue;
      const k=i*4;pixels[k]=id===ghost?99:231;pixels[k+1]=255;pixels[k+2]=253;
    }
  }
  ctx.putImageData(image,0,0);
  return pick;
}

function footprint(o) {
  const x=o.w/2,z=o.l/2;
  return [[-x,0,-z],[-x,0,z],[x,0,z],[x,0,-z]].map(pt=>transform(o,pt));
}

function shadow(ctx,p,o) {
  const base=footprint(o);
  const h=Math.min(o.h+o.lift,20);
  const points=base.concat(base.map(([x,y,z])=>[x+h*.36,y,z+h*.27]))
    .map(([x,,z])=>p([x,0,z])).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const hull=pts=>{
    const out=[];
    for(const pt of pts) {
      while(out.length>=2) {
        const a=out.at(-2),b=out.at(-1);
        if((b[0]-a[0])*(pt[1]-a[1])-(b[1]-a[1])*(pt[0]-a[0])>0)break;
        out.pop();
      }
      out.push(pt);
    }
    out.pop();return out;
  };
  line(ctx,[...hull(points),...hull(points.reverse())],'#04192e48',0,true);
}

export function drawIcon(canvas,part,theme='coast') {
  const w=canvas.width=172,h=canvas.height=92;
  const ctx=canvas.getContext('2d');
  const o={...part,x:0,z:0,yaw:0,lift:0};
  if(o.kind==='rail') {o.w=.38;o.h=1.4;}
  const p=pieceMesh(o,theme);
  const view={turn:56,tilt:26,zoom:1,x:0,z:0};
  const unit=camera(0,0,view);
  const pts=p.faces.flatMap(f=>f.points.map(unit.project));
  const range=i=>[Math.min(...pts.map(a=>a[i])),Math.max(...pts.map(a=>a[i]))];
  const [l,r]=range(0),[a,b]=range(1);
  view.zoom=Math.min((w-25)/(r-l),(h-15)/(b-a));
  const cam=camera(w-(l+r)*view.zoom,h-(a+b)*view.zoom,view);
  raster([p],w,h,cam,ctx,-2,-3,true);
}

export function createView(canvas) {
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const view={turn:34,tilt:39,zoom:1,x:0,z:0};
  const cache=new WeakMap();
  let cam, pick, startPos, density=1;
  function getMesh(o,theme) {
    const key=theme+JSON.stringify(o),old=cache.get(o);
    if(old?.key===key)return old.p;
    const p=pieceMesh(o,theme);cache.set(o,{p,key});return p;
  }
  function resize() {
    const width=canvas.clientWidth, height=canvas.clientHeight;
    density=Math.min(1.6,devicePixelRatio||1,Math.sqrt(1800000/Math.max(1,width*height)));
    const w=Math.max(1,Math.round(width*density)),h=Math.max(1,Math.round(height*density));
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    cam=camera(w,h,{...view,zoom:view.zoom*density});
  }
  function fit(project,whole=false,indices=[]) {
    const {clientWidth:w,clientHeight:h}=canvas;
    const {x:X,z:Z}=lotOf(project);
    const all=whole||!project.pieces.length;
    const objects=indices.length?indices.map(i=>project.pieces[i]):project.pieces;
    const pts=all?[[-X,0,-Z],[-X,0,Z],[X,0,-Z],[X,0,Z]]:
      objects.flatMap(o=>footprint(o).flatMap(([x,y,z])=>[[x,y,z],[x,y+o.h,z]]));
    if(!indices.length)pts.push([project.spawn.x,0,project.spawn.z]);
    const unit=camera(0,0,{...view,zoom:1,x:0,z:0});
    const pix=pts.map(unit.project);
    const [left,top]=[0,1].map(i=>Math.min(...pix.map(p=>p[i])));
    const [right,bottom]=[0,1].map(i=>Math.max(...pix.map(p=>p[i])));
    [view.x,view.z]=unit.floor((left+right)/2,(top+bottom)/2);
    view.zoom=clamp(Math.min(w*.83/Math.max(16,right-left),h*.78/Math.max(16,bottom-top)),.07,40);
    resize();
  }
  function draw(project,selected=-2,ghost=null,indices=[],joint=null) {
    resize();
    const w=canvas.width,h=canvas.height;
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#1b3247');sky.addColorStop(1,'#0c1927');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    slab(ctx,cam,project.theme,lotOf(project));
    const scene=project.pieces.map(o=>getMesh(o,project.theme));
    const start=spawnCheck(project,scene);
    for(const o of project.pieces)shadow(ctx,cam.project,o);
    const placing=ghost&&ghost.kind!=='spawn';
    if(placing)scene.push(getMesh(ghost,project.theme));
    pick=raster(scene,w,h,cam,ctx,indices.length?indices:selected,placing?scene.length-1:-3);
    if(joint) {
      const [x,y]=cam.project([joint.x,0,joint.z]);
      ctx.beginPath();ctx.arc(x,y,7*density,0,Math.PI*2);
      ctx.strokeStyle='#132537';ctx.lineWidth=5*density;ctx.stroke();
      ctx.strokeStyle='#99ffdf';ctx.lineWidth=3*density;ctx.stroke();
    }
    const target=placing?ghost:project.pieces[selected];
    if(target&&indices.length<=1) {
      const base=footprint(target).map(cam.project);
      ctx.setLineDash([5*density,4*density]);
      line(ctx,[...base,base[0]],placing?'#83f9d7':'#e2fffbd8',1.5*density);
      ctx.setLineDash([]);
      const arrow=cam.project(transform(target,[0,0,target.l/2]));
      const tip=cam.project(transform(target,[0,0,target.l/2+1]));
      const angle=Math.atan2(tip[1]-arrow[1],tip[0]-arrow[0]);
      ctx.save();ctx.translate(arrow[0],arrow[1]);ctx.rotate(angle);ctx.scale(density,density);
      line(ctx,[[13,0],[1,-6],[1,6]],'#cdffe6',1,true);ctx.restore();
    }
    const flag=ghost?.kind==='spawn'?ghost:project.spawn;
    const check=flag===project.spawn?start:spawnCheck({...project,spawn:flag},scene);
    const pos=cam.project([flag.x,check.y,flag.z]);
    const guide=cam.project(transform(flag,[0,check.y,8]));
    const angle=Math.atan2(guide[1]-pos[1],guide[0]-pos[0]);
    startPos=pos;
    ctx.save();ctx.translate(pos[0],pos[1]);ctx.scale(density,density);
    const c=check.ok?'#92ffcf':'#ff9584';
    ctx.save();ctx.rotate(angle);
    line(ctx,[[0,-6],[16,-6],[16,-12],[32,0],[16,12],[16,6],[0,6]],'#112d40',0,true);
    line(ctx,[[0,-4],[18,-4],[18,-8],[28,0],[18,8],[18,4],[0,4]],c,0,true);
    ctx.restore();
    ctx.beginPath();ctx.arc(0,0,selected===-1?10:8,0,Math.PI*2);ctx.fillStyle='#0b2835';ctx.fill();
    ctx.strokeStyle=c;ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,3.5,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
    ctx.fillStyle='#0b2535';ctx.beginPath();ctx.roundRect(-26,-36,52,19,5);ctx.fill();
    ctx.fillStyle=c;ctx.font='800 10px system-ui';ctx.textAlign='center';ctx.fillText('START',0,-23);
    ctx.restore();
    return start;
  }
  function hit(x,y) {
    if(!pick)return -2;
    x*=density;y*=density;
    if(Math.hypot(x-startPos[0],y-startPos[1])<14*density ||
      Math.abs(x-startPos[0])<26*density && Math.abs(y-startPos[1]+26*density)<10*density)return -1;
    for(let r=0;r<=4*density;r+=1)for(const [dx,dy] of [[r,0],[0,r],[-r,0],[0,-r]]) {
      const id=pick[Math.floor(x+dx)+Math.floor(y+dy)*canvas.width];
      if(id>=0)return id;
    }
    return -2;
  }
  function floor(x,y) {
    return camera(canvas.clientWidth,canvas.clientHeight,view).floor(x,y);
  }
  function zoom(f,x=canvas.clientWidth/2,y=canvas.clientHeight/2) {
    const [a,b]=floor(x,y); view.zoom=clamp(view.zoom*f,.07,56);
    const [c,d]=floor(x,y);view.x+=a-c;view.z+=b-d;
  }
  function inBox(a,b) {
    const ids=new Set(),w=canvas.width;
    const x0=Math.max(0,Math.floor(Math.min(a.x,b.x)*density)),x1=Math.min(w,Math.ceil(Math.max(a.x,b.x)*density));
    const y0=Math.max(0,Math.floor(Math.min(a.y,b.y)*density)),y1=Math.min(canvas.height,Math.ceil(Math.max(a.y,b.y)*density));
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++) {
      const i=pick[y*w+x];
      if(i>=0)ids.add(i);
    }
    return [...ids];
  }
  return {view,draw,fit,hit,inBox,floor,zoom};
}
