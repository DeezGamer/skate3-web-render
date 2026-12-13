import { parts, launchPoint, lotOf, spawnCheck, rad, paints, themes } from './park-model.js?v=build2';

export const drops=['drop','mega','cascade'];
export function workshopStops(project) {
  const lot=lotOf(project),spots=[];
  function add(id,label,flag,kind) {
    const {x,z,yaw}=flag, {ok,y}=spawnCheck({...project,spawn:flag});
    if(!ok||spots.some(({start})=>Math.hypot(start[0]-x,start[2]-z)<2.5))return;
    spots.push({id,label,hint:Math.round(y)+' m high · '+(kind?parts[kind][0]:Math.round(yaw)+'°'),start:[x,y+.48,z,rad(yaw)]});
  }
  add('flag','Start flag',project.spawn);
  const ramps=project.pieces.map((part,i)=>({part,i})).filter(({part})=>drops.includes(part.kind));
  ramps.sort((a,b)=>(b.part.h+b.part.lift)-(a.part.h+a.part.lift));
  for(const {i,part} of ramps) {
    if(spots.length===12)break;
    add('ramp-'+i,'Drop-in '+(spots.length+1),launchPoint(part,lot),part.kind);
  }
  return spots;
}

// The travel diagram is generated locally from numeric piece footprints.
// No user title, file name or project text is interpolated into the SVG.
export function workshopMap(project,id,name,size) {
  const spots=workshopStops(project);
  if(spots.length<2||spots[0].id!=='flag')return null;
  const {x,z}=lotOf(project),background=themes[project.theme][3];
  const shapes=project.pieces.map(o=>{
    const w=Math.max(o.w,x/85);
    return '<rect transform="translate('+o.x+' '+(-o.z)+') rotate('+o.yaw+')" x="'+(-w/2)+'" y="'+(-o.l/2)+'" width="'+w+'" height="'+o.l+'" fill="#'+paints[o.color]+'" stroke="#163043" stroke-width=".6"/>';
  });
  const art='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[-x,-z,2*x,2*z].join(' ')+'" preserveAspectRatio="none"><rect x="'+(-x)+'" y="'+(-z)+'" width="100%" height="100%" fill="#'+background+'"/>'+shapes.join('')+'</svg>';
  const overview='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art);
  return {custom:id,name,title:project.title,size,spots,bounds:[-x,x,-z,z],overview,preview:overview,tagline:'My park · '+spots.length+' drop-ins'};
}
