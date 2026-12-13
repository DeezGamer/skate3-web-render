// The editor, project downloads and built-in parks use these same surfaces.
const tau=Math.PI*2;

// Sweep a riding profile around an ellipse. Both edges meet the ground.
// There is an outside bank for entering the raised bowl from the plaza.
function radial(p,{kind,w,l,h,lift},accent) {
  const count=kind==='loop'?72:40;
  let cross;
  if(kind==='bowl') {
    cross=Array.from({length:10},(_,i)=>{
      const t=i/9*Math.PI/2;
      return [.34+.33*Math.sin(t),1-Math.cos(t),i>=7?accent:'light'];
    });
    cross.push([.74,1,accent],[.79,.91,'wood'],[.96,.045,'wood'],[1,0,accent]);
  } else if(kind==='volcano') {
    cross=[[0,1,accent],[.27,1,accent],[.38,.74,'wood'],[.55,.4,'wood'],[.78,.09,'light'],[1,0,'light']];
  } else {
    cross=[[.60,0,'side'],[.635,.08,accent],[.665,.08,'slate'],[.72,.08,'light'],
      [.738,.14,'white'],[.8,.26,'slate'],[.84,.43,'slate'],[.88,.71,'light'],
      [.9,.91,accent],[.915,1,'white'],[.94,1,accent],[1,0,'side']];
  }
  const point=(i,j)=>{
    const [r,y]=cross[j],a=tau*i/count;
    return [w*.5*r*Math.cos(a),y*h,l*.5*r*Math.sin(a)];
  };
  for(let i=0;i<count;i++) {
    // The bottom of a lifted bowl or track stays rideable at its lift.
    if((kind==='bowl'||kind==='loop')&&lift>0) {
      p.tri(kind==='bowl'?'pavement':'pad',[0,0,0],point(i+1,0),point(i,0));
    } else if(kind==='bowl') {
      // Use the existing floor for physics. Paint the basin just above it.
      const pad=j=>{const [x,,z]=point(j,0);return [x,.012,z];};
      p.tri('pavement',[0,.012,0],pad(i+1),pad(i),false);
    }
    for(let j=1;j<cross.length;j++) {
      const m=kind==='loop'&&j===4&&i%3?'slate':cross[j][2];
      p.quad(m,point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j));
    }
    if(kind==='bowl'&&i%10===0)p.grind(Array.from({length:11},(_,k)=>point(i+k,9)));
  }
}

function ribbon(p,{kind,w,l,h},accent) {
  const n=32,rail=kind!=='curve',radius=kind==='rainbow'?w/2:rail ? .08 : Math.min(.7,w*.2);
  const path=[];
  for(let i=0;i<=n;i++) {
    const t=i/n,z=l*(t-.5);
    const x=kind==='rainbow'?0:(w/2-radius)*(kind==='snake'?Math.sin(t*tau):-Math.cos(t*tau));
    const y=kind==='rainbow' ? .38+(h-.38)*Math.sin(Math.PI*t) : h;
    path.push([x,y,z]);
    if(rail && i%8===0)p.box('side',x-.045,x+.045,z-.046,z+.046,0,y-.06);
  }
  const edge=(i,s,low=false)=>{
    const [x,y,z]=path[i];
    return [x+radius*s,low?(rail?y-.11:0):y,z];
  };
  for(let i=0;i<n;i++) {
    p.quad(rail?accent:'light',edge(i,-1),edge(i+1,-1),edge(i+1,1),edge(i,1));
    for(const s of [-1,1]) {
      const pts=[edge(i,s,true),edge(i,s),edge(i+1,s),edge(i+1,s,true)];
      p.quad(accent,...(s<0?pts.reverse():pts));
    }
    if(rail)p.quad('side',edge(i,1,true),edge(i+1,1,true),edge(i+1,-1,true),edge(i,-1,true));
  }
  for(const i of [0,n]) {
    const pts=[edge(i,-1,true),edge(i,-1),edge(i,1),edge(i,1,true)];
    p.quad(accent,...(i===n?pts.reverse():pts));
  }
  if(rail)p.grind(path);
  else for(const s of [-1,1])p.grind(path.map((_,i)=>edge(i,s)));
}

export function addFeature(p,o,m) {
  const x=o.w/2,z=o.l/2,h=o.h;
  switch(o.kind) {
    case 'loop':case 'bowl':case 'volcano':return radial(p,o,m);
    case 'rainbow':case 'snake':case 'curve':return ribbon(p,o,m);
    case 'rollers': {
      const path=Array.from({length:55},(_,i)=>[-z+i*o.l/54,h*(1-Math.cos(tau*i/18))*.5]);
      p.profile(-x,x,path,i=>i%18===9?m:'wood','side',0,m);
      break;
    }
    case 'bridge': {
      const span=z*.36;
      p.profile(-x,x,[[-z,0],[-span,h]],'wood','side',0,m);
      p.profile(-x,x,[[span,h],[z,0]],'wood','side',0,m);
      p.box('light',-x,x,-span,span,h-.42,h);
      for(const s of [-1,1]) {
        p.rail(s*(x-.2),-span,span,h,h,m,.68);
        p.box(m,s*x-.03,s*x+.03,-span,span,h-.42,h-.12,false);
      }
      break;
    }
    case 'bench': {
      for(const s of [-1,1]) {
        p.box('side',-x*.87,x*.87,z*s*.77-.11,z*s*.77+.11,0,h*.8);
        p.grind([[s*x,h,-z],[s*x,h,z]]);
      }
      p.box(m,-x,x,-z,z,h*.8,h);
      break;
    }
    case 'tree': {
      p.box('trunk',-x*.1,x*.1,-x*.1,x*.1,0,h*.55);
      for(let j=0;j<3;j++) {
        const u=h*(.25+j*.19),r=x*(1-.21*j);
        const pt=i=>[r*Math.cos(i*tau/9),u,r*Math.sin(i*tau/9)];
        for(let i=0;i<9;i++) {
          p.tri(j===1?'pine':'mint',pt(i+1),pt(i),[0,u+h*.37,0],false);
          p.tri('pine',[0,u,0],pt(i),pt(i+1),false);
        }
      }
      p.box(m,-x*.13,x*.13,-x*.13,x*.13,h*.13,h*.16,false);
      break;
    }
    default: throw Error('Unknown park piece');
  }
}

// Surroundings are outside the playable footprint. Their positions follow
// the lot edges so every theme can be used on a blank or resized park.
function wheel(p,x,z,r) {
  const point=(i,d=r,j=0)=>[x+Math.cos(i*tau/36)*d,r+5+Math.sin(i*tau/36)*d,z+j];
  for(const j of [-2,2])for(let i=0;i<36;i++) {
    const section=[point(i,r,j),point(i+1,r,j),point(i+1,r-1.6,j),point(i,r-1.6,j)];
    p.quad('white',...section,false);
    p.quad('white',...section.reverse(),false);
    if(i%3===0) {
      const [a,b]=point(i);
      p.box(['fire','sky','gold','aqua'][i/3%4],a-2.8,a+2.8,z-3,z+3,b-4,b-1,false);
      p.box('glass',a-2.5,a+2.5,z-2.5,z+2.5,b-1,b+.5,false);
      const spoke=[point(i,r,j),point(i+.14,r,j),[x,r+5,z+j]];
      p.tri('white',...spoke,false);p.tri('white',...spoke.reverse(),false);
    }
  }
  for(const s of [-1,1]) {
    const foot=x+s*r*.58;
    for(const j of [-1,1]) {
      const plane=z+4*j;
      const pts=[[foot-2,-2,plane],[foot+2,-2,plane],[x+2,r+5,plane],[x-2,r+5,plane]];
      p.quad('sky',...pts,false);p.quad('sky',...pts.reverse(),false);
    }
  }
  p.box('gold',x-4,x+4,z-5,z+5,r+1,r+9,false);
}

export function addBackdrop(p,theme,X,Z) {
  const water=['coast','pier'].includes(theme);
  const env=water?'teal':theme==='ridge'?'grass':theme==='alpine'?'snow':theme==='race'?'timber':'slate';
  p.strip(env,-600,600,-Math.max(600,Z+300),Math.max(600,Z+300),water?-3:-.65,water?-3:-.65,false);
  for(const s of [-1,1]) {
    if(theme==='metro') {
      for(let j=-6;j<=6;j++) {
        const h=27+((j+12)*(s+5)%13)*5;
        p.town(s*(X+32)-12,j*Z/6-11,24,23,h,'side');
        p.town(j*X/6-12,s*(Z+35)-12,24,24,h*.8,'graphite');
        p.box(j%2?'neonberry':'neonaqua',s*(X+32)-12,s*(X+32)+12,j*Z/6-12,j*Z/6+13,h,h+1.7,false);
      }
      // Elevated commuter train beyond the deck.
      const z=s*(Z+11);
      p.box('graphite',-X-25,X+25,z-4,z+4,10,12,false);
      for(let i=-5;i<=5;i++) {
        const x=i*X/5;
        p.box('slate',x-1.1,x+1.1,z-2,z+2,-2,10,false);
        p.box('light',x-9,x+9,z-3,z+3,12,18,false);
        p.box('berry',x-9,x+9,z-3.12,z+3.12,12.7,13.4,false);
        for(let j=-2;j<=2;j++)p.box('window',x+j*3.5-1.38,x+j*3.5+1.38,z-3.1,z+3.1,14.2,16.7,false);
      }
    } else if(theme==='pier') {
      for(let i=-5;i<=5;i++) {
        const x=i*X/5,z=s*(Z+13),m=['berry','fire','aqua','gold'][(i+5)%4];
        p.box('darkwood',x-1,x+1,z-1,z+1,-4,1,false);
        p.box('white',x-6,x+6,z-6,z+6,0,5,false);
        p.box('sky',x-5,x+5,z-6.1,z+6.1,1.5,4.5,false);
        for(let j=-3;j<3;j++)p.box(j%2?m:'white',x+j*2.4,x+(j+1)*2.4,z-7,z+7,5,6.4,false);
      }
      for(let i=-5;i<=5;i++) {
        const x=s*(X+35+(i%3)*5),z=Z*i/5;
        p.box('white',x-2.6,x+2.6,z-6,z+6,-3.4,-1,false);
        const sail=[[x,-1,z-6],[x,17,z],[x,-1,z+5]];
        p.tri(i%2?'white':'gold',...sail,false);
        p.tri(i%2?'white':'gold',...sail.reverse(),false);
      }
    } else if(theme==='race') {
      for(let j=0;j<9;j++) {
        const x=s*(X+7+j*3);
        p.box(j%3?'graphite':'fire',x-1.6,x+1.6,-Z*.9,Z*.9,-1,j*1.75+2,false);
        for(let k=-5;k<=5;k++) {
          const z=Z*k/6;
          p.box((k+j)%2?'gold':'white',x-1,x+1,z-Z/15,z+Z/15,j*1.75+2,j*1.75+2.7,false);
        }
      }
      for(let i=-5;i<=5;i++) {
        const x=X*i/5,z=s*(Z+7);
        p.box('graphite',x-.22,x+.22,z-.22,z+.22,0,22,false);
        for(let a=0;a<6;a++)for(let b=0;b<4;b++)
          p.box((a+b)%2?'white':'graphite',x+a*1.8,x+(a+1)*1.8,z-.08,z+.08,15+b*1.75,16.75+b*1.75,false);
      }
    } else {
      const count=Math.ceil(Z/6.6);
      for(let i=0;i<count;i++) {
        const z=Z*((i+.5)/count*2-1);
        if(theme==='night'||theme==='autumn')p.town(s*(X+17)-6,z-7,12,13,10+i*17%32,i%2?'slate':'stone');
        else p.tree(s*(X+6+i%3*3),z,0,1.6+(i%4)*.5);
      }
    }
    if(theme==='ridge'||theme==='race') {
      for(let i=-5;i<=5;i++) {
        const x=i*X/4,z=s*(Z+99+11*(i%3)),h=43+((i+6)*11%7)*8;
        const ring=(j,r,y)=>[x+r*Math.cos(j*tau/9),y,z+r*Math.sin(j*tau/9)];
        for(let j=0;j<9;j++) {
          const a=ring(j,24,h*.67),b=ring(j+1,24,h*.67);
          p.quad(theme==='ridge'?'stone':'brick',ring(j,73,-1),a,b,ring(j+1,73,-1),false);
          p.tri(theme==='ridge'?'snow':'darkwood',b,a,[x,h,z],false);
        }
        if(theme==='ridge')for(let k=0;k<4;k++)p.tree(x+k*8,z-s*62,0,3+(i+k+7)%4);
      }
    }
  }
  if(theme==='pier')wheel(p,-X*.48,Z+26,38);
}
