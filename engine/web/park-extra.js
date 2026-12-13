// Editable modules. Each surface feeds the same preview, collision and
// download pipeline as the classic parts. Dimensions use metres.
export const extras={
  cascade:['Double mega',[24,166,32],[10,78,6],[55,280,62]],
  speedbox:['Speed box',[11,27,2.8],[4,12,.6],[42,80,10]],
  kink:['Kink rail',[.18,19,1.5],[.12,6,.65],[.6,60,5]],
  channel:['Vert channel',[28,56,6],[12,14,1.5],[68,145,14]],
  wallride:['Wall ride',[12,32,7],[4,10,1],[35,100,22]],
  canyon:['S canyon',[34,91,5],[17,36,1],[84,190,12]],
};

const ease=t=>(1-Math.cos(Math.PI*t))/2;
const signs=[-1,1];

function cascade(p,x,z,h,m) {
  // All heights derive from the same input. Both tables can be rolled
  // from end to end and the last transition touches the floor.
  const points=[[-z,h]],colors=[];
  const span=(end,height,n,curve,color)=>{
    const [a,b]=points.at(-1);
    for(let i=1;i<=n;i++) {
      const t=i/n;
      points.push([a+(end*2*z-z-a)*t,b+(height*h-b)*curve(t)]);
      colors.push(color);
    }
  };
  span(.17,1,1,ease,'slate');
  span(.45,.29,24,ease,'wood');
  span(.49,.29,1,ease,'light');
  span(.58,.47,12,t=>t*t,'wood');
  span(.648,.47,1,ease,m);
  span(.77,.12,16,ease,'light');
  span(.8,.12,1,ease,'wood');
  span(.87,.25,12,t=>t*t,'wood');
  span(.908,.25,1,ease,m);
  span(1,0,15,ease,'light');
  p.profile(-x,x,points,i=>colors[i-1], 'side',0,m);
  for(const s of signs)p.rail(s*(x-.5),-z+.5,-z*.67,h,h,m,.8);
}

function kink(p,w,z,h,m) {
  // A single continuous grind spline avoids dropping lock at the joints.
  const pts=[[-z,h],[-z*.42,h],[z*.46,.48],[z,.48]];
  p.grind(pts.map(([d,y])=>[0,y,d]));
  for(let i=1;i<pts.length;i++) {
    const [a,b]=pts[i-1],[c,d]=pts[i];
    p.strip(m,-w,w,a,c,b,d);
    p.strip('side',w,-w,a,c,b-.12,d-.12);
    for(const s of signs) {
      const x=w*s;
      const face=[[x,b,a],[x,d,c],[x,d-.12,c],[x,b-.12,a]];
      p.quad(m,...(s>0?face:face.reverse()));
    }
    const n=Math.ceil((c-a)/4.5);
    for(let j=0;j<n;j++) {
      const t=(j+.5)/n,pos=a+(c-a)*t;
      p.box('graphite',-.04,.04,pos-.045,pos+.045,0,b+(d-b)*t-.1);
    }
  }
  for(const [d,y] of [pts[0],pts[3]])p.box(m,-w,w,d-.012,d+.012,y-.12,y);
}

function sides(p,o,x,z,h,m) {
  const bend=o.kind==='canyon',single=o.kind==='wallride';
  const n=bend?40:8,levels=bend?7:13;
  const lanes=single?[1]:signs;
  for(const s of lanes) {
    const row=i=>{
      const t=i/n;
      const curve=bend?x*.25*Math.sin(2*Math.PI*t):0;
      const end=bend?x*.72:x;
      const base=single?-x:x*.45;
      const a=1.48;
      return Array.from({length:levels+1},(_,j)=>{
        const k=j/levels;
        const u=base+(end-base)*Math.sin(k*a)/Math.sin(a);
        const y=h*(1-Math.cos(k*a))/(1-Math.cos(a));
        return [s*u+curve,y,(2*t-1)*z];
      });
    };
    let a=row(0);
    const rim=[a.at(-1)];
    const ground=pt=>[pt[0],0,pt[2]];
    for(let i=1;i<=n;i++) {
      const b=row(i);
      for(let j=1;j<=levels;j++) {
        const color=j===levels?m:j===levels-1?'white':i%4?'light':'wood';
        const corners=[a[j-1],b[j-1],b[j],a[j]];
        p.quad(color,...(s>0?corners:corners.reverse()));
        for(const c of [i===1?a:null,i===n?b:null])if(c) {
          const face=[c[j-1],c[j],ground(c[j]),ground(c[j-1])];
          p.quad('side',...((c===a)===(s>0)?face:face.reverse()));
        }
      }
      const l=a.at(-1),r=b.at(-1);
      const wall=[ground(l),l,r,ground(r)];
      p.quad('side',...(s>0?wall:wall.reverse()));
      if(!single) {
        const edge=pt=>[pt[0]-s*x*.45,0,pt[2]];
        // On the ground use the lot floor, and cover the central gap
        // with a real deck if the whole module has been raised.
        if(o.lift) {
          const gap=[edge(a[0]),edge(b[0]),b[0],a[0]];
          p.quad('wood',...(s>0?gap:gap.reverse()));
        }
      }
      rim.push(r);
      a=b;
    }
    p.grind(rim);
  }
}

export function extraMesh(p,o,m) {
  const x=o.w/2,z=o.l/2,h=o.h;
  switch(o.kind) {
    case 'cascade':return cascade(p,x,z,h,m);
    case 'kink':return kink(p,x,z,h,m);
    case 'speedbox':
      p.profile(-x,x,[[-z,0],[-.38*z,h],[.38*z,h],[z,0]],'light','side',0,m);
      for(const s of signs) {
        const u=s*x*.84;
        p.rail(u,-z*.34,z*.34,h,h,m,.58);
        p.grind([[s*x,h,-z*.38],[s*x,h,z*.38]]);
      }
      return;
    default:return sides(p,o,x,z,h,m);
  }
}
