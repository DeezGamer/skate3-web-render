// Four connected runs with separate profiles and a common transfer deck.
// All measurements use metres. The two launch decks and finish plaza line
// up across all routes even when the jumps are at different distances.
import { Park } from './geometry.mjs';
import { chevrons, hip, ledge } from './courses.mjs';

const sides = [-1,1];
const smooth = t => (1-Math.cos(t*Math.PI))/2;
const clamp = t => Math.max(0,Math.min(1,t));
const centers = [-81,-27,27,81];
const markers = ['66f3b0','54cdff','ffca4c','ff7088'];

// Each row below describes a discipline. Adjacent lanes join above the
// banks, with no gaps, shared vertical walls or collision-only barriers.
const styles = {
  boost:  {pitch:1.02,bank:5.5, width:13, bend:1, rail:0, drop:.64, label:'Sky jump'},
  carve:  {pitch:.58, bank:9.5, width:13, bend:7, rail:0, drop:.45, label:'Superpipe'},
  doubleset:{pitch:.66,bank:2.8,width:12, bend:2, rail:1, drop:.46, label:'Six pack'},
  flow:   {pitch:.52, bank:2.0, width:13, bend:2, rail:0, drop:.43, label:'Flow'},
  hips:   {pitch:.71, bank:3.9, width:10, bend:4, rail:1, drop:.53, label:'Hips'},
  vert:   {pitch:.78, bank:7.8, width:10, bend:1, rail:1, drop:.48, label:'Halfpipe'},
  rail:   {pitch:.59, bank:2.6, width:12, bend:1, rail:2, drop:.46, label:'Grind'},
  slalom: {pitch:.65, bank:4.6, width:11, bend:7, rail:0, drop:.44, label:'Slalom'},
  double: {pitch:.86, bank:3.3, width:11, bend:3, rail:1, drop:.53, label:'Step-ups'},
  mega:   {pitch:.97, bank:4.1, width:12, bend:0, rail:0, drop:.59, label:'Big air'},
};

// From the flat entry, roll down a cosine transition, then join parabolic
// takeoffs to solid tables with curved landings. A rider can roll the whole
// line without jumping. Deterministic spacing gives each run its own rhythm.
function section(origin,height,base,distance,type,count,seed,long=false) {
  const style=styles[type], fall=height-base;
  const rows=[], jumps=[];
  const rollStart=origin+(long?42:28);
  const rollEnd=rollStart+Math.max(fall*style.drop*2.02,distance*(.18+.014*(seed%4)));
  const finish=origin+distance-(long?31:13);
  function add(z,y,part,flare=0,side=0) {
    const phase=clamp((z-rollStart)/(finish-rollStart));
    const turn=phase*Math.PI*(type==='slalom'?4:2)+(seed%2)*Math.PI;
    const bend=style.bend*Math.sin(turn)*Math.sin(phase*Math.PI);
    const blend=smooth(clamp(Math.min(z-rollStart,finish-z)/38));
    const bank=blend*style.bank*(.88+.12*Math.cos(turn*2));
    rows.push({z,y,part,bend,bank,flare,side});
  }
  function curve(to,end,shape,part,side=0) {
    const {z,y}=rows.at(-1);
    // Keep tight sampling at lips. On long descents, scale with the
    // radius of curvature so distant sections stay inexpensive to load.
    const step=long && part!=='launch'?Math.max(2.1,(to-z)/19):2.1;
    const n=Math.max(10,Math.ceil((to-z)/step));
    for(let i=1;i<=n;i++) {
      const t=i/n,k=shape(t);
      const flare=part==='launch'?k:part==='landing'?1-k:0;
      add(z+(to-z)*t,y+(end-y)*k,part,flare,side);
    }
  }
  add(origin,height,'start');
  add(rollStart,height,'start');
  curve(rollEnd,height-fall*style.drop,smooth,'drop');
  const weights=Array.from({length:count},(_,i)=>1+.135*Math.sin(seed*3+i*1.72));
  const total=weights.reduce((sum,v)=>sum+v,0);
  let t=0;
  for(let i=0;i<count;i++) {
    const first=rows.at(-1),span=weights[i]/total*(finish-rollEnd);
    t+=weights[i]/total;
    const end=i===count-1?finish:first.z+span;
    const floor=i===count-1?base:height-fall*(style.drop+(1-style.drop)*t);
    const approach=span*(type==='rail'?.22:.15);
    const length=Math.min(type==='boost'?45:long && type==='mega'?39:27,span*(type==='double' && i%2===0?.162:.205));
    const pitch=style.pitch*(.94+.09*Math.sin((seed+1)*1.4+i*2.5));
    const lip=first.z+approach+length;
    const rise=length*pitch/2, crest=first.y+rise;
    const table=lip+.207*span;
    const side=type==='hips'?(i%2===0?1:-1):type==='double'?(i%2===0?-1:1):0;
    add(first.z+approach,first.y,'flat');
    curve(lip,crest,x=>x*x,'launch',side);
    add(table,crest,'table',1,side);
    curve(end,floor,smooth,'landing',side);
    jumps.push({lip,table,crest,rise,pitch});
  }
  add(origin+distance,base,'deck');
  return {rows,jumps,style,type};
}

function corner(row,x,style,s,k) {
  // A raised shoulder is a second takeoff for transfers. Taper it out on
  // landing before the next jump. Lateral changes keep the middle clear.
  const fraction=k===0?0:Math.sin(k*Math.PI*.47);
  const offset=style.width+(20-style.width)*fraction;
  const edge=x+row.bend*(1-.42*fraction)+s*offset;
  const lift=row.side===s?row.flare*3.3:0;
  const h=row.y+row.bank*(1-Math.cos(k*Math.PI*.47))+lift*fraction;
  return [edge,h,row.z];
}
function surface(p,material,a,b,c,d,s=1,solid=true) {
  if(s===1)p.quad(material,a,b,c,d,solid);
  else p.quad(material,d,c,b,a,solid);
}

function ride(p,x,course,paint,mat) {
  const {rows,style,type}=course, edges=[[],[]];
  const banks=type==='vert'||type==='carve'?[0,.24,.45,.64,.79,.9,1]:[0,.38,.7,1];
  for(let i=0;i<rows.length;i++) {
    const row=rows[i],previous=rows[i-1];
    const edge=(s,k)=>corner(row,x,style,s,k);
    const last=(s,k)=>corner(previous,x,style,s,k);
    for(const [j,s] of sides.entries())edges[j].push(edge(s,1));
    if(!i)continue;
    const lip=row.part==='launch' && row.flare===1;
    const main=lip?paint:row.part==='table'?p.theme.table:
      row.part==='start'||row.part==='deck'?p.theme.deck:mat;
    p.quad(main,last(-1,0),edge(-1,0),edge(1,0),last(1,0));
    for(const s of sides) {
      for(let j=1;j<banks.length;j++) {
        const u=banks[j-1],v=banks[j];
        const material=j===banks.length-1?paint:j===1?main:p.theme.bank;
        surface(p,material,last(s,u),edge(s,u),edge(s,v),last(s,v),s);
      }
      const stripe=(r,d)=>[x+r.bend+s*(style.width-d),r.y+.027,r.z];
      surface(p,paint,stripe(previous,1.05),stripe(row,1.05),stripe(row,.72),stripe(previous,.72),s,false);
    }
  }
  // Rail runs follow the sampled board surface. Supports are inset to
  // leave a clean entry. The centre lane stays open for straight shots.
  const runs = [];
  for (const [i,row] of rows.entries()) {
    if (row.part==='drop' && rows[i-1]?.part!=='drop' && style.rail===2) {
      const end=rows.findIndex((r,j)=>j>i&&r.part!=='drop');
      runs.push([i+1,end-2,1]);
    }
    if(row.part!=='table')continue;
    const end=rows.findIndex((r,j)=>j>i&&r.part!=='landing');
    if(style.rail)runs.push([i-1,Math.max(i+1,end-2),runs.length%2?-1:1]);
    else if(type!=='mega'&&type!=='boost') {
      // Put the table rail on the outside of the turn. Following the
      // inside edge can carry it across the rider's straight landing path.
      const outside=Math.sign(rows[i-1].bend+row.bend)||-1;
      runs.push([i-1,i,outside]);
    }
  }
  for(const [a,b,side] of runs) {
    for(const s of style.rail===2?sides:[side]) {
      const pts=rows.slice(a,b+1).map(r=>[x+s*Math.max(4.8,7.4+s*r.bend),r.y+.74,r.z]);
      ribbonRail(p,pts,paint,true,p.marathon?7:3);
    }
  }
  if(type==='vert'||type==='carve') {
    for(const rim of edges) {
      const run=rim.filter(([,,z])=>z>rows[0].z+64 && z<rows.at(-1).z-50);
      ribbonRail(p,run.map(([u,v,w])=>[u,v+.06,w]),paint,false);
    }
  }
  return edges;
}

function ribbonRail(p,pts,paint,posts=true,minSpacing=3) {
  p.grind(pts);
  let lastPost=-Infinity;
  for(let i=1;i<pts.length;i++) {
    const [x,y,z]=pts[i-1],[u,v,w]=pts[i];
    p.quad(paint,[x-.08,y,z],[u-.08,v,w],[u+.08,v,w],[x+.08,y,z]);
    for(const s of sides) {
      const a=x+s*.08,b=u+s*.08;
      surface(p,paint,[a,y-.12,z],[a,y,z],[b,v,w],[b,v-.12,w],s);
    }
    if(!posts)continue;
    const n=Math.ceil((w-z)/4);
    for(let k=0;k<n;k++) {
      const t=(k+.5)/n, d=z+(w-z)*t;
      if(d-lastPost<minSpacing && i<pts.length-1)continue;
      const a=x+(u-x)*t,h=y+(v-y)*t;
      p.box('graphite',a-.04,a+.04,d-.04,d+.04,h-.74,h-.11);
      lastPost=d;
    }
  }
}

// Stitch two runs in distance order. Every rim vertex occurs on both
// surfaces, even where one line has twice as many takeoffs as its neighbour.
function connect(p,left,right) {
  let i=0,j=0;
  while(i<left.length-1||j<right.length-1) {
    const a=left[i],b=right[j];
    if(j===right.length-1 || (i<left.length-1 && left[i+1][2]<=right[j+1][2])) {
      p.tri(p.theme.bridge,a,left[++i],b);
    } else p.tri(p.theme.bridge,a,right[++j],b);
  }
}

function fence(p,edge,s) {
  const up=([x,y,z],n)=>[x,y+n,z];
  for(let i=1;i<edge.length;i++) {
    const a=edge[i-1],b=edge[i];
    // Face the rider. The decorative skirt only closes the visible exterior.
    surface(p,p.theme.bank,a,b,up(b,1.65),up(a,1.65),s);
    surface(p,p.theme.light,up(a,1.65),up(b,1.65),up(b,1.9),up(a,1.9),s);
    surface(p,p.theme.skirt,[a[0],-8,a[2]],[b[0],-8,b[2]],up(b,1.9),up(a,1.9),-s,false);
  }
}

// Bars on the starting deck carry the route number in the same colour
// as its card, lane lines and coping. No overhead geometry on flight paths.
function markersAt(p,x,z,h,paint,index) {
  chevrons(p,x,z+18,h,paint);
  for(const s of sides) {
    const a=x+s*15;
    p.box(p.theme.skirt,a-.5,a+.5,z+21,z+22,h,h+6.5);
    p.box(paint,a-.55,a+.55,z+20.95,z+22.05,h+6.5,h+7.7,false);
    for(let i=0;i<=index;i++) {
      p.box(paint,a-.5,a+.5,z+20.91,z+21,h+5.1-i*1.1,h+5.7-i*1.1,false);
    }
  }
  for(let i=0;i<=index;i++) {
    const u=x+(i-index/2)*2.2;
    p.strip(paint,u-.78,u+.78,z+26,z+27,h+.02,h+.02,false);
  }
}
// An oval tunnel caps the spaceport pipe. The existing plaza surface
// forms its flat base so there is no seam across the approach.
function tunnel(p,x,z,paint) {
  const path=(r,d)=>{
    const points=[];
    for(const s of sides)for(let i=0;i<=32;i++) {
      const a=Math.PI*(s===1?i:32-i)/32;
      points.push([x+s*(5+r*Math.sin(a)),11-r*Math.cos(a),z+d]);
    }
    return points;
  };
  const joins=[5,6,17,18,29,30,41,42];
  const rings=joins.map(d=>[path(11,d),path(11.45,d)]);
  for(let j=1;j<joins.length;j++) {
    const [a,b]=rings[j-1],[c,d]=rings[j];
    for(let i=1;i<a.length;i++) {
      p.quad(j%2?paint:i%5?'alloy':'ink',a[i-1],c[i-1],c[i],a[i]);
      p.quad(j%2?paint:'hull',b[i-1],b[i],d[i],d[i-1],false);
      if(j===1)p.quad('neonCoral',a[i-1],a[i],b[i],b[i-1]);
      if(j===joins.length-1)p.quad('neonCoral',c[i-1],d[i-1],d[i],c[i]);
    }
  }
}
function finishPark(p,z,width) {
  p.strip(p.theme.deck,-width,width,z,z+99,0);
  // The first edge is also the exact timing plane used by the ride HUD.
  for(let row=0;row<2;row++)for(let j=0;j<96;j++) {
    const cell=2*width/96, left=-width+cell*j;
    p.strip((j+row)%2?'graphite':'white',left,left+cell,z+row*cell,z+(row+1)*cell,.027,.027,false);
  }
  for(let col=0;col<4;col++) {
    const x=centers[col],paint='neonLine'+col;
    p.quarter(x-18,x+18,z+61,8+col*3,1,p.theme.table,paint);
    if(p.name==='RocketWorks' && col===1) {
      tunnel(p,x,z,paint);
      continue;
    }
    for(const s of sides) {
      if(p.name==='PrismFalls') {
        ribbonRail(p,Array.from({length:25},(_,i)=>[x+s*(9+2.7*Math.sin(i*Math.PI/12)),.69,z+6+i*1.6]),paint);
      } else p.rail(x+s*8,z+12,z+35,0,0,paint);
      if(p.name==='SunsetKeys') {
        p.profile(x+s*13-2.65,x+s*13+2.65,[[z+23,0],[z+31,2.5],[z+35,2.5],[z+45,0]],'board','navy',0,paint);
        p.rail(x+s*13,z+35,z+45,2.5,0,paint,.68);
      } else ledge(p,x+s*14,z+26,18,.85,.62,p.theme.skirt);
      hip(p,x+s*20,z+17,5,11,2.35,paint);
    }
    chevrons(p,x,z+41,0,paint);
  }
  for(const s of sides)p.box(p.theme.bank,s*width-.16,s*width+.16,z,z+99,0,2);
  p.box(p.theme.bank,-width,width,z+98,z+99,0,2);
}

export function district(spec) {
  const {name,half,heights:[summit,mid],hour,sky,lines,theme,colors,environment}=spec;
  const p=new Park(name,[centers[0],summit+.48,-half+10,0],hour,sky);
  Object.assign(p.colors,colors);
  p.theme=theme;
  p.lines=[];
  const sidesByLine=[];
  for(const [i,[id,title,upper,lower,n1,n2,mat,hint,seed]] of lines.entries()) {
    const x=centers[i],paint='neonLine'+i;
    p.colors[paint]=markers[i];
    const top=section(-half,summit,mid,half,upper,n1,seed);
    const bottom=section(0,mid,0,half,lower,n2,seed+3);
    const a=ride(p,x,top,paint,mat);
    const b=ride(p,x,bottom,paint,mat);
    const edge=a.map((path,k)=>path.concat(b[k].slice(1)));
    sidesByLine.push(edge);
    if(i)connect(p,sidesByLine[i-1][1],edge[0]);
    markersAt(p,x,-half,summit,paint,i);
    markersAt(p,x,0,mid,paint,i);
    // The front end plots actual samples, including the launch lip and
    // landing table. Only metre-scaled coordinates go in the manifest.
    const profile=[...top.rows,...bottom.rows.slice(1)].filter((r,j,rows)=>
      j===0 || j===rows.length-1 || rows[j+1].part!==r.part || j%5===0
    ).map(({z,y})=>[Math.round(z+half),Math.round(y*10)/10]);
    p.lines.push({
      id,title,hint,color:markers[i],profile,
      upper:{start:[x,summit+.48,-half+10,0],style:top.style.label,jumps:n1},
      lower:{start:[x,mid+.48,10,0],style:bottom.style.label,jumps:n2},
    });
  }
  fence(p,sidesByLine[0][0],-1);
  fence(p,sidesByLine[3][1],1);
  const width=sidesByLine[3][1].at(-1)[0];
  p.box(theme.skirt,-width,width,-half-.6,-half,-9,summit+1.9);
  finishPark(p,half,width);
  environment(p,half,summit,mid);
  return p;
}

// Marathon courses join these surfaces at shared flat decks.
export { section, ride, connect, markersAt, fence, centers, markers, finishPark };
