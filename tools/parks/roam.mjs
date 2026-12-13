// Four open parks. Each has a traversable deck, with the same ground plane
// connecting street obstacles, transitions and the elevated riding surfaces.
import { chevrons, hip, ledge } from './courses.mjs';
import { SkatePark, arc, bowl, bridge, paint, place, ring, spot, stairs, turn } from './roam-kit.mjs';

function launch(p,width,top,lip,run,drop,kick,table,down,mat,trim) {
  const path=[[0,top],[run,top]];
  function transition(length,height) {
    const [z,h]=path.at(-1);
    for(let i=1;i<=36;i++)path.push([z+length*i/36,h+(height-h)*(.5-.5*Math.cos(i*Math.PI/36))]);
  }
  transition(drop,lip*.42);
  const flat=run+drop+8;
  path.push([flat,lip*.42]);
  for(let i=1;i<=20;i++)path.push([flat+kick*i/20,lip*(.42+.58*(i/20)**2)]);
  path.push([flat+kick+table,lip]);
  transition(down,0);
  // Broad tabletop catches shorter jumps, with a clean runout to the plaza.
  p.profile(-width,width,path,i=>i===58?'gold':i===59?trim:i%10===0?'light':mat,'ink',0,trim);
  for(const s of [-1,1]) {
    const x=s*(width-1.4);
    for(let i=1;i<path.length;i++) {
      const [a,h]=path[i-1],[b,j]=path[i];
      p.strip(i===59?'white':trim,x-.58,x+.58,a,b,h+.025,j+.025,false);
    }
    p.rail(s*(width-.4),.5,run-.5,top,top,trim,.94);
  }
  chevrons(p,0,run-6,top,trim);
  chevrons(p,0,flat-6,lip*.42,trim);
}

function bleachers(p) {
  for(let j=0;j<4;j++) {
    const side=j%2===1,extent=side?159:144;
    place(p,0,-10,j*turn,q=>{
      const start=side?148:168;
      for(let i=0;i<11;i++) {
        const z=start+i*2.9,y=2+i*1.75;
        q.box(i%4===1?'ink':i%4===3?'teal':'slate',-extent,extent,z,z+2.92,-2,y,false);
        for(let k=-6;k<=6;k++) {
          const mid=k*extent/6.5;
          q.box((k+7+Math.floor(i/3))%3===0?'coral':'aqua',mid-9,mid+9,z+.5,z+2.1,y,y+.78,false);
        }
      }
      q.box('ink',-extent,extent,start+32,start+34,0,25,false);
      for(let i=-4;i<=4;i++) {
        const x=i*32,post=start+26;
        q.box('white',x-.22,x+.22,post,post+.5,14,35,false);
        q.box(i%2?'gold':'coral',x,x+8,post,post+.2,30,35,false);
        if(i%3)continue;
        q.box('ink',x-.65,x+.65,post-2,post-.5,12,47,false);
        q.box('slate',x-9,x+9,post-3,post-.8,45,51,false);
        for(let k=-4;k<=4;k++)q.box('neonWhite',x+1.9*k-.78,x+1.9*k+.78,post-3.2,post-3,45.5,50.5,false);
      }
    });
  }
  // Oversized crown scoreboard silhouettes above both ends of the stadium.
  for(const [z,y] of [[153,25],[-176,58]]) {
    p.box('ink',-26,26,z-1,z+1,y,y+16,false);
    for(const x of [-24,24])p.box('slate',x-.8,x+.8,z-1,z+1,0,y,false);
    for(let j=-2;j<=2;j++) {
      const base=j*10;
      const v=[[base-5,y+2,z-1.1],[base,y+(j===0?21:j%2?11:17),z-1.1],[base+5,y+2,z-1.1]];
      p.tri('gold',...v,false);
      p.tri('gold',...v.reverse().map(([x,h])=>[x,h,z+1.1]),false);
    }
    p.box('gold',-25,25,z-1.2,z+1.2,y+.7,y+3,false);
  }
}

export function crownMegaPark() {
  const p=new SkatePark('CrownMegaPark',145,-175,155,15.2,'92c6ec',[
    spot('summit','Crown drop','52 m roll-in to the arena',0,-160,0,52),
    spot('west','West tower','Cross the plaza sideways',-130,66,turn,30),
    spot('clover','Clover bowl','Three pockets · 8 m deep',-81,26,2*turn),
    spot('terrace','Rail terrace','Stairs, hips and manuals',87,-142),
    spot('spine','Spine court','Twin pipes and transfers',88,92),
    spot('arena','Center court','Big vert wall and curved ledges',0,66),
  ]);
  bleachers(p);
  place(p,0,-171,0,q=>launch(q,15,52,18,25,91,23,25,43,'timber','jade'));
  place(p,-142,66,turn,q=>launch(q,11,30,9,21,52,12,12,22,'light','coral'));
  p.quarter(-36,36,103,20,1,'timber','jade');
  place(p,0,66,turn,q=>q.quarter(-15,15,78,13,1,'light','coral'));
  // The two ramps intersect on the flat, leaving four wide cuts to the
  // rest of the park and a direct return from either vert wall.
  for(const [r,m] of [[10,'gold'],[11,'white'],[26,'ink']])ring(p,m,0,66,.02,r,r+.55);
  for(let i=0;i<4;i++)arc(p,0,66,31,2,.62,i*turn+.51,(i+1)*turn-.51,'jade');
  bowl(p,-81,-46,49,60,8,'clover','jade','light',-turn);
  bowl(p,91,3,32,34,4.8,'kidney','coral','pool',0);
  // Open west loop and back wall, with two hips one can skate across.
  for(const s of [-1,1]) {
    hip(p,-81+s*25,-133,16,14,s===1?4:2.8,'coral');
    p.rail(-81+s*5,-148,-120,0,0,'gold');
    place(p,-81+s*27,115,turn*.4*s,q=>{
      q.quarter(-12,12,12,7,1,'timber','jade');
      hip(q,0,-9,9,9,2.7,'jade');
    });
  }
  p.quarter(-115,-47,-154,7,-1,'light','jade');
  place(p,-136,-38,-turn,q=>q.quarter(-30,30,0,4.5,1,'light','gold'));
  // Street deck feeds the small pool, with open paths on both sides.
  stairs(p,87,-96,0,13,'coral',17);
  for(const s of [-1,1]) {
    const x=87+s*35;
    ledge(p,x,-129,25,1.6,.62,'ink');
    p.rail(x+s*5,-89,-73,0,0,'gold');
    hip(p,x,-55,11,11,2.9,'coral');
    ledge(p,32*s,-36,31,1.3,.5,'jade');
    hip(p,40*s,18,10,13,3,'gold');
    place(p,39*s,88,turn*s*.52,q=>q.rail(0,-9,9,0,0,'jade'));
  }
  place(p,87,-64,turn,q=>ledge(q,0,-12,24,2,.43,'ink'));
  p.quarter(62,112,-154,8,-1,'light','coral');
  for(const [x,w] of [[68,18],[108,18]]) {
    p.quarter(x-w,x+w,94,5,-1,'timber','jade');
    p.quarter(x-w,x+w,130,7,1,'timber','coral');
  }
  // Low connected spine with a grindable ridge across the two pipe bays.
  p.profile(53,123,[[105,0],[109,.95],[112,2.6],[115,2.6],[118,.95],[122,0]],'light','jade',0,'jade');
  p.grind([[53,2.6,112],[123,2.6,112]]);
  p.grind([[53,2.6,115],[123,2.6,115]]);
  for(const x of [114,124])p.rail(x,40,76,0,0,'coral');
  return p.pave('pavement','jade');
}

function plazaTree(p,x,z,s) {
  // Square seat walls double as four approach ledges.
  const r=s+1;
  p.box('slate',x-r,x+r,z-r,z+r,0,.48);
  p.box('ivory',x-r,x+r,z-r,z+r,.48,.61);
  p.box('leaf',x-r+.45,x+r-.45,z-r+.45,z+r-.45,.61,.68);
  p.box('trunk',x-.32,x+.32,z-.32,z+.32,.68,s*2.3);
  p.tree(x,z,.6,s);
  for(const side of [-1,1]) {
    p.grind([[x-r,.61,z+side*r],[x+r,.61,z+side*r]]);
    p.grind([[x+side*r,.61,z-r],[x+side*r,.61,z+r]]);
  }
}

function city(p) {
  for(let i=0;i<4;i++)place(p,0,0,i*turn,q=>{
    for(let j=-5;j<=5;j++) {
      const x=j*23,mat=['brick','stone','slate','light'][(i*7+j+9)%4];
      q.town(x-10,125+Math.abs(j%3),21,22,17+((j+7)*(i+5)%11)*4,mat);
      q.town(x-13,158,29,28,58+(j*j+3*i)%7*8,'slate');
      q.box('ink',x-10,x+11,124,128,3,4,false);
      q.box(j%2?'coral':'jade',x-9,x+10,123.8,124,3.1,3.85,false);
    }
  });
  // Clock tower above the courthouse steps.
  p.box('brick',-10,10,123,139,0,48,false);
  for(let y=6;y<=47;y+=8)p.box('ivory',-10.6,10.6,122.8,139.5,y,y+.85,false);
  p.box('ink',-9,9,122.45,125,29,46,false);
  place(p,0,0,0,q=>{
    const face=(i,r)=>[r*Math.cos(i*Math.PI/24),37.5+r*Math.sin(i*Math.PI/24),122.3];
    for(let i=0;i<48;i++)q.tri('gold',[0,37.5,122.3],face(i+1,7),face(i,7),false);
    q.box('ink',-.35,.35,122,122.2,37,43.5,false);
    q.box('ink',0,4,122,122.2,37,37.7,false);
  });
  p.box('ink',-12,12,121,141,48,50,false);
  p.box('brick',-5,5,127,135,50,64,false);
  p.box('gold',-.5,.5,130,132,64,80,false);
}

export function civicSquare() {
  const p=new SkatePark('CivicSquare',114,-114,114,11.4,'abcdee',[
    spot('court','Courthouse','16 steps and three down rails',0,85,2*turn,3.2),
    spot('circle','Sundial','Circular grinds and curved seats',0,-39),
    spot('walkway','Skywalk','Overpass to the west plaza',-65,94,2*turn),
    spot('banks','Library banks','Long bank and stair transfers',95,60,-turn),
    spot('alley','Art alley','Slanted rails and wall rides',-97,-83,turn),
    spot('terrace','Garden steps','Two-level tree plaza',68,-95),
  ]);
  city(p);
  // Four crosswalks and the traffic circle link four distinct blocks.
  for(let i=0;i<4;i++)place(p,0,0,turn*i,q=>{
    paint(q,'slate',-10,10,28,113.8);
    for(const s of [-1,1]) {
      paint(q,'gold',s*.27-.08,s*.27+.08,36,111,.009);
      paint(q,'ivory',s*9.6-.16,s*9.6+.16,28,113,.009);
      for(let z=38;z<=102;z+=23) {
        if(i===0 && z>50)continue;
        q.box('ink',s*12-.13,s*12+.13,z-.13,z+.13,0,6);
        q.box('ink',s*12-1,s*12+1,z-.21,z+.21,5.6,5.97);
        q.box('neonWhite',s*12-1,s*12+1,z-.2,z+.2,5.4,5.62,false);
      }
    }
    for(let x=-8;x<=8;x+=2)paint(q,'white',x-.6,x+.6,29,34,.012);
    arc(p,0,0,19,1.5,.54,i*turn+.32,(i+1)*turn-.32,'brick');
    place(p,0,0,turn*i+turn/2,b=>{
      paint(b,'sand',-9,9,22,43);
      b.profile(-6,6,[[23,0],[27,1.2],[32,1.2],[36,0]],'light','brick',0,'rust');
      b.rail(0,27,32,1.2,1.2,'ink');
    });
  });
  ring(p,'slate',0,0,.012,20,30);
  ring(p,'white',0,0,.024,20.4,20.65);
  ring(p,'gold',0,0,.024,25,25.25);
  // Sunken fountain center and eight grind segments around the rim.
  bowl(p,0,0,10,10,1.7,'round','gold','pool',turn);
  arc(p,0,0,11.4,.78,.48,0,4*turn,'brick');
  stairs(p,0,69,2*turn,16,'rust',19);
  for(const s of [-1,1]) {
    for(const z of [55,86])plazaTree(p,26*s,z,2.3);
    ledge(p,s*8,40,14,1.3,.55,'brick');
    p.rail(s*4.5,39,49,0,0,'ink');
  }
  // Raised west crossing and a long quarter to turn back underneath.
  bridge(p,-65,59,0,4.8,11,'rust');
  p.quarter(-96,-37,101,5,1,'light','brick');
  for(const s of [-1,1]) {
    place(p,-66,59+s*6,turn,q=>q.rail(0,-24,22,0,0,'gold'));
    ledge(p,-65+s*19,31,16,1.3,.65,'brick');
    plazaTree(p,-65+s*26,81,2.5);
  }
  // East plaza uses a shared long bank like a sloping library forecourt.
  stairs(p,61,60,-turn,10,'ink',15);
  for(const x of [47,65,85]) {
    plazaTree(p,x,28,2.1);
    place(p,x,87,.27,q=>ledge(q,0,-8,15,1.7,.62,'ink'));
  }
  place(p,0,58,turn,q=>q.quarter(-36,36,103,4,1,'light','rust'));
  for(const s of [-1,1]) {
    hip(p,-67+s*20,-47,11,10,2.25,'brick');
    place(p,-66+s*11,-81,turn+s*.26,q=>{
      q.rail(0,-10,10,0,0,'rust');
      ledge(q,-5,-9,15,1.4,.45,'ink');
    });
  }
  p.quarter(-94,-38,-101,5,-1,'pavement','brick');
  // Retaining walls, separated by a 14 m archway for diagonal approaches.
  for(const z of [-75,-39])place(p,-104,z,-turn,q=>{
    q.quarter(-11,11,0,4,1,'light','jade');
    for(let i=0;i<5;i++)q.box(i%2?'coral':'gold',-11+i*4.4,-6.6+i*4.4,6.2,6.7,3.7,7+i%3);
  });
  stairs(p,68,-57,0,8,'jade',13);
  stairs(p,34,-63,0,5,'rust',8);
  for(const x of [39,66,93]) {
    plazaTree(p,x,-26,2.4);
    ledge(p,x,-48,12,1.25,.48,'jade');
  }
  for(const z of [-48,-80])plazaTree(p,96,z,2.8);
  for(const x of [-35,35,-87,87])place(p,x,0,turn,q=>ledge(q,0,-8,16,1,.5,'brick'));
  for(const x of [-6,6]) {
    p.rail(x,-79,-49,0,0,'gold');
    hip(p,x,-98,5,6,1.2,'brick');
  }
  return p.pave('light','brick');
}

function container(p,x,z,yaw,h,m) {
  place(p,x,z,yaw,q=>{
    q.box(m,-3.5,3.5,-10,10,.01,3.18);
    q.box('ink',-3.55,3.55,-10,10,3.18,3.3);
    paint(q,m,-3.15,3.15,-9.65,9.65,3.3);
    for(const s of [-1,1]) {
      for(let j=-9;j<=9;j++)q.box('slate',3.51*s-.04,3.51*s+.04,j-.055,j+.055,.18,3.01,false);
      q.box('ivory',-3,3,10*s-.03,10*s+.03,1.15,2.15,false);
      q.grind([[3.55*s,3.3,-10],[3.55*s,3.3,10]]);
    }
  },h);
}

function gantry(p,x,z,yaw,m) {
  place(p,x,z,yaw,q=>{
    for(const s of [-1,1]) {
      const u=24*s;
      for(const v of [-8,8]) {
        q.box('ink',u-1.4,u+1.4,v-2,v+2,0,2);
        q.box(m,u-.9,u+.9,v-.9,v+.9,2,37);
        for(let y=2;y<8;y+=2)q.box('white',u-.96,u+.96,v-.95,v+.95,y,y+.94,false);
      }
      q.box(m,u-1.5,u+1.5,-10,10,35,38);
      q.box('ink',-29,47,s*8-1.2,s*8+1.2,34,37);
      for(let j=-27;j<=44;j+=4)q.box(m,j,j+2,s*8-1.4,s*8+1.4,34,37,false);
    }
    q.box(m,-12,-4,-10,10,36,41);
    q.box('glass',-12,-4,-4,4,30,36);
    for(const a of [33,41])q.box('ink',a-.1,a+.1,-.1,.1,18,37,false);
    q.box('gold',31,43,-2,2,14,18,false);
    q.box('ink',31,43,-2,2,14,15,false);
  });
}

function harborScenery(p) {
  p.box('ocean',-550,550,-550,550,-10,-8,false);
  for(const s of [-1,1])place(p,0,0,s*turn,q=>{
    q.box('ink',-83,78,162,195,-9,6,false);
    q.box('rust',-83,78,162,195,-3,1,false);
    q.box('ivory',-77,-51,163,194,6,25,false);
    q.box('glass',-78,-50,162,194,20,23,false);
    q.box('rust',-70,-62,169,187,25,35,false);
    for(let i=0;i<10;i++) {
      const x=i*12-45;
      for(let y=0;y<2+i%3;y++) {
        const h=6+y*4;
        q.box(['rust','blue','jade','gold'][(i*3+y)%4],x,x+11.5,164,189,h,h+3.8,false);
      }
    }
  });
  for(let j=-3;j<=3;j++)for(const s of [-1,1]) {
    p.town(j*40-18,s*179,36,22,22+(j+7)%3*6,'stone');
    p.box('rust',j*40-18,j*40+18,s*179-1,s*179+23,12,14,false);
  }
}

export function freightHarbor() {
  const p=new SkatePark('FreightHarbor',130,-130,130,17.3,'f8ba84',[
    spot('gantry','Gantry bridge','Up the span or under the crane',-48,0,turn),
    spot('dock','Dry dock','Deep bowl with a banked exit',-69,-111),
    spot('roofs','Box tops','Ride the container rooftops',74,-96,0,6.6),
    spot('yard','Loading yard','Stair gaps and pallet grinds',76,105,2*turn),
    spot('pipes','Shipyard vert','Wide halfpipe and a hip',-66,51),
    spot('wharf','Wharf rail','Concrete pier along the water',-118,109,2*turn),
  ]);
  harborScenery(p);
  // A continuous perimeter promenade connects the ships, crane and dry dock.
  for(let i=0;i<4;i++)place(p,0,0,i*turn,q=>{
    paint(q,'midnight',-129,129,113,129);
    for(let j=-128;j<128;j+=4)paint(q,'gold',j,j+2.15,114,115,.012);
    for(const x of [-87,-28,28,87]) {
      ledge(q,x,120,5,1.3,.42,'rust');
      q.box('gold',x-.35,x+.35,126,127,0,1.6);
    }
    for(const x of [-58,58])place(q,x,119,turn,t=>t.rail(0,-16,16,0,0,'gold'));
  });
  gantry(p,0,0,turn,'orange');
  bridge(p,0,0,turn,7.2,14,'gold');
  // Channel below the bridge stays open in both directions.
  paint(p,'slate',-6,6,-112,112);
  for(const s of [-1,1]) {
    paint(p,'gold',s*6-.19,s*6+.19,-112,112,.009);
    p.rail(s*3.8,-18,18,0,0,'orange');
    for(const x of [-21,21]) {
      p.rail(x,s*68-14,s*68+14,0,0,'gold');
      ledge(p,x+5,s*68-9,18,1.25,.47,'rust');
    }
    chevrons(p,0,s*83,.03,'white');
    p.quarter(-23,23,99*s,8,s,'pavement','gold');
  }
  bowl(p,-69,-59,37,39,6.8,'round','gold','pavement',turn);
  for(const x of [-91,-48]) {
    place(p,x,-9,turn,q=>q.rail(0,-13,13,0,0,'rust'));
    ledge(p,x,5,18,1.8,.56,'blue');
  }
  // Two parallel stacks connect at the top and split into independent
  // descent banks. The outside stacks have banks at both ends.
  for(const [x,m] of [[67,'blue'],[74,'rust'],[81,'orange'],[88,'jade']]) {
    for(const z of [-95,-75]) {
      container(p,x,z,0,0,'slate');
      container(p,x,z,0,3.3,m);
    }
    const end=x<78?-40:-46;
    p.profile(x-3.5,x+3.5,[[-65,6.6],[end,0]],'pavement',m,0,m);
  }
  for(const s of [-1,1]) {
    const x=77.5+26*s;
    container(p,x,-65,0,0,s===1?'jade':'rust');
    p.profile(x-3.5,x+3.5,[[-88,0],[-75,3.3]],'light','slate',0,'gold');
    p.profile(x-3.5,x+3.5,[[-55,3.3],[-43,0]],'light','slate',0,'gold');
    hip(p,x,-21,10,9,2.7,'orange');
    container(p,x,73,0,0,s===1?'orange':'blue');
    p.profile(x-3.5,x+3.5,[[49,0],[63,3.3]],'light','slate',0,'gold');
    p.profile(x-3.5,x+3.5,[[83,3.3],[97,0]],'light','slate',0,'gold');
    place(p,x,30,s*.3,q=>ledge(q,0,-13,26,2,.62,'rust'));
  }
  place(p,86,0,turn,q=>q.quarter(-12,12,0,8,1,'light','rust'));
  stairs(p,76,53,2*turn,12,'orange',13);
  hip(p,76,17,11,10,2.6,'blue');
  // Two open ends to the halfpipe, with the crane spanning its approach.
  gantry(p,-69,32,0,'gold');
  for(const s of [-1,1])place(p,-67,76,s*turn,q=>q.quarter(-30,30,22,10,1,'light','rust'));
  hip(p,-67,78,12,13,3.6,'gold');
  return p.pave('stone','gold');
}

function palm(p,x,z,h) {
  p.box('trunk',x-.29,x+.29,z-.29,z+.29,0,h);
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    const pt=(a,b,y)=>[x+a*Math.sin(angle)+b*Math.cos(angle),h+y,z+a*Math.cos(angle)-b*Math.sin(angle)];
    const peak=1.1+i%2,tip=i%2?-.3:-1.8;
    const a=pt(0,0,0),b=pt(2.9,-1.2,peak-.55),c=pt(5.6,0,tip),d=pt(2.9,1.2,peak-.55);
    for(const [u,v] of [[a,b],[b,c],[c,d],[d,a]]) {
      const e=pt(2.9,0,peak);
      p.tri(i%2?'pine':'mint',u,v,e,false);
      p.tri('leaf',v,u,e,false);
    }
  }
}

function shade(p,x,z,m) {
  p.box('ink',x-.12,x+.12,z-.12,z+.12,0,4.9);
  const rim=i=>[x+4.1*Math.sin(i*Math.PI/6),3.6,z+4.1*Math.cos(i*Math.PI/6)];
  for(let i=0;i<12;i++) {
    p.tri(i%2?m:'ivory',rim(i),rim(i+1),[x,5,z],false);
    p.tri('ivory',rim(i+1),rim(i),[x,5,z],false);
  }
  for(const s of [-1,1])ledge(p,x+s*2,z-2,4,.9,.45,m);
}

function resort(p) {
  p.box('ocean',-800,800,-800,800,-12,-9,false);
  p.box('sand',-115,212,-160,190,-10,-8,false);
  for(const [x,z,yaw] of [[0,135,0],[133,0,turn]])place(p,x,z,yaw,q=>{
    for(const j of [-2,-1,0,1,2]) {
      const u=j*47,h=22+8*(2-Math.abs(j));
      q.box('ivory',u-22,u+22,0,21,-9,h,false);
      for(let y=4;y<h-1;y+=4) {
        q.box(j%2?'jade':'ocean',u-20,u+20,-.2,0,y,y+2.7,false);
        q.box(j%2?'rose':'ivory',u-22,u+22,-2,0,y-.35,y+.24,false);
        for(let k=-4;k<=4;k++)q.box('ivory',u+k*4.5-.18,u+k*4.5+.18,-.3,.1,y,y+2.7,false);
      }
      q.box('rose',u-23,u+23,-1,21,h,h+.75,false);
    }
  });
  // Sailboats remain outside the entire skateable deck.
  for(let j=-3;j<=3;j++) {
    const x=-158-(j*j%4)*27,z=j*44;
    p.box('white',x-4,x+4,z-14,z+14,-10,-5,false);
    p.box('ink',x-.2,x+.2,z-.2,z+.2,-5,21,false);
    for(const s of [-1,1]) {
      const sail=[[x,-4,z],[x,20,z],[x,-4,z+s*13]];
      p.tri(s===1?'white':'rose',...sail,false);
      p.tri(s===1?'white':'rose',...sail.reverse(),false);
    }
  }
}

// A banked loop with six rollers. The profile goes to zero at both
// edges at every angle so you can drop in or cut across anywhere.
function lagoonLoop(p,x,z) {
  const sections=144,lanes=14;
  const point=(i,j)=>{
    const a=i*2*Math.PI/sections,v=j/lanes;
    const r=28+25*v+2.5*Math.cos(3*a);
    const y=(j===0 || j===lanes)?0:
      (1.35+2.8*v+.98*Math.cos(6*a))*(Math.sin(v*Math.PI)**2);
    return [x+Math.cos(a)*r,y,z+Math.sin(a)*r];
  };
  for(let i=0;i<sections;i++)for(let j=0;j<lanes;j++) {
    const m=(j===0 || j===lanes-1)?'rose':j===10?'aqua':j===3?'gold':
      (i%24===12?'white':j>10?'jade':'light');
    p.quad(m,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
  }
  for(let i=0;i<4;i++) {
    arc(p,x,z,20,1.4,.62,i*turn+.4,(i+1)*turn-.4,'rose');
    palm(p,x+15*Math.cos(i*turn+.8),z+15*Math.sin(i*turn+.8),8+i%2*3);
  }
  ring(p,'rose',x,z,.015,6,6.7);
  ring(p,'gold',x,z,.015,7,8.6);
}

function waveWalk(p) {
  // Twin rounded grind paths follow the same S as the elevated boardwalk.
  const path=Array.from({length:65},(_,i)=>{
    const t=i/64;
    return [-89+168*t,Math.min(1,t*9,(1-t)*9)*1.85,-80+7*Math.sin(t*4*Math.PI)];
  });
  const pt=(i,w,ground=false)=>[path[i][0],ground?0:path[i][1],path[i][2]+w];
  for(let i=0;i<64;i++) {
    p.quad(i%5?'timber':'darkwood',pt(i,-5),pt(i,5),pt(i+1,5),pt(i+1,-5));
    for(const s of [-1,1]) {
      const side=[pt(i,5*s,true),pt(i+1,5*s,true),pt(i+1,5*s),pt(i,5*s)];
      p.quad('rose',...(s===1?side:side.reverse()));
      if(i%16===0)p.grind(Array.from({length:17},(_,k)=>pt(i+k,5*s)));
    }
  }
}

export function mirageResort() {
  const p=new SkatePark('MirageResort',116,-116,116,16.4,'ffb7a1',[
    spot('loop','Lagoon loop','Six rollers around the palms',-49,13,turn),
    spot('kidney','Dive club','Deep kidney pool',55,103,2*turn),
    spot('boardwalk','Wave walk','Curving deck with two grind edges',-101,-80,turn),
    spot('spa','Spa pool','Low coping and a shallow bank',91,-22,-turn),
    spot('cabana','Cabanas','Lounger ledges and low rails',-101,94,turn),
    spot('pier','Sunset pier','Beach banks and handrails',0,-106,turn),
  ]);
  resort(p);
  lagoonLoop(p,-49,13);
  bowl(p,56,60,37,33,6.2,'kidney','rose','pool',.82);
  bowl(p,49,-22,33,30,3.35,'lagoon','jade','light',0);
  waveWalk(p);
  for(const z of [-92,-52,0,47,94])palm(p,108,z,10);
  for(const x of [-95,-64,-27,7,35,72,95])palm(p,x,110,9+x%3);
  for(const x of [-93,-54,-8,43,86])palm(p,x,-111,9);
  for(const x of [-80,-47,-14,19,52,85]) {
    shade(p,x,-59,x%2?'rose':'jade');
    place(p,x,-100,turn,q=>q.rail(0,-11,11,0,0,'gold'));
  }
  for(const x of [-84,-60,-36,-12]) {
    shade(p,x,83,x%8?'rose':'jade');
    place(p,x,98,turn,q=>{
      q.rail(0,-8,8,0,0,'rose');
      ledge(q,5,-7,14,1.35,.46,'jade');
    });
  }
  for(const x of [28,71])hip(p,x,17,9,7,1.85,'jade');
  p.rail(50,9,25,0,0,'rose');
  place(p,94,58,turn,q=>q.quarter(-25,25,2,6,1,'light','rose'));
  place(p,101,-22,turn,q=>q.quarter(-20,20,0,4,1,'light','jade'));
  p.quarter(15,49,-108,4,-1,'timber','rose');
  for(const x of [-107,10]) {
    p.rail(x,2,32,0,0,'jade');
    ledge(p,x,-42,27,1.35,.55,'rose');
  }
  stairs(p,98,-74,0,9,'rose',10);
  return p.pave('sand','rose');
}
