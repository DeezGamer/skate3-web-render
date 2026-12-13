import { piece, rad, validatePark, spawnCheck } from './park-model.js?v=studio1';

// A preset is the source of both the published level and its editable copy.
// Nothing from a player's local save is ever written back to these layouts.
export const presets={
  MetroExchange:{title:'Metro Exchange',theme:'metro',lot:'plaza',tagline:'Stacked bridges · Night trains · Neon rails',build:metro},
  PineRidge:{title:'Pine Ridge',theme:'ridge',lot:'xl',tagline:'38 m drop · Forest tunnel · Timber bowls',build:ridge},
  CarnivalPier:{title:'Carnival Pier',theme:'pier',lot:'plaza',tagline:'Ferris wheel · Twin pools · Boardwalk grinds',build:pier},
  DustCircuit:{title:'Dust Circuit',theme:'race',lot:'xl',tagline:'Banked speedway · Infield vert · Pit lane',build:circuit},
};

export function makePreset(key) {
  if(!Object.hasOwn(presets,key))throw Error('Unknown starter park.');
  const {title,theme,lot,build}=presets[key],pieces=[],stops=[];
  function add(kind,x,z,yaw,color,size,lift=0) {
    pieces.push({...piece(kind,x,z,yaw,color,size),lift});
  }
  function start(id,label,hint,x,z,yaw=0) {
    stops.push({id,label,hint,point:{kind:'spawn',x,z,yaw}});
  }
  build(add,start);
  const project=validatePark({version:1,title,theme,lot,pieces,spawn:stops[0].point});
  const spots=stops.map(({id,label,hint,point})=>{
    const clear=spawnCheck({...project,spawn:point});
    if(!clear.ok)throw Error('Obstructed start at '+label);
    return {id,label,hint,start:[point.x,clear.y+.48,point.z,rad(point.yaw)]};
  });
  return {project,spots};
}

function metro(add,start) {
  start('express','Upper express','High bridge over the crossing',-92,0,90);
  start('subway','Lower crossing','Ride below the express span',0,-60);
  start('steps','Station stairs','Two sets of down rails',-58,-105);
  start('pump','Light tunnel','Pipe into three rollers',64,106,180);
  start('bowl','Midnight bowl','Raised pool and ledges',-59,104,180);
  start('grind','Rail arcade','Choose a grind through the plaza',61,-106);
  add('bridge',0,0,90,'berry',[13,110,13]);
  add('bridge',0,0,0,'aqua',[10,66,4.5]);
  for(const s of [-1,1]) {
    add('quarter',s*100,0,90*s,'aqua',[32,12,7]);
    add('quarter',0,s*107,s>0?0:180,'berry',[44,12,6]);
    for(const side of [-1,1]) {
      add('bank',s*19,side*19,-s*45+(side===1?180:0),'sky',[12,12,2]);
      add('bench',s*13,side*59,0,'gold',[2,16,.54]);
      add('rainbow',s*54,side*13,90,'gold',[.22,23,1.9]);
    }
    add('stairs',-58+20*s,-51,0,'berry',[13,26,2.8]);
    add('ledge',-58+s*13,-83,0,'aqua',[2,18,.58]);
    add('rail',-58+s*8,-34,0,'lime',[.2,18,.68]);
    add('quarter',-99,s*68,-90,'berry',[52,13,7]);
    add('curve',-58+s*30,65,s<0?0:180,'aqua',[6,30,.62]);
    add('bank',63+s*25,69,90*s,'aqua',[47,9,3.8]);
    add('ledge',63+s*10,49,0,'sky',[2,18,.6]);
  }
  add('stairs',-58,-66,0,'gold',[20,40,5]);
  add('hip',-58,-32,0,'sky',[12,12,2]);
  add('bowl',-58,65,0,'berry',[42,47,5]);
  add('spine',-58,29,0,'aqua',[26,9,2]);
  add('tunnel',64,81,0,'aqua',[15,24,15]);
  add('rollers',64,43,0,'berry',[13,38,2.1]);
  for(let i=0;i<5;i++) {
    const x=31+i*15,m=['aqua','fire','lime','sky','gold'][i];
    add(['snake','curve','rainbow','stairs','ledge'][i],x,-69,0,m);
    add(i%2?'hip':'table',x,-36,0,m,[11,15,2.1]);
  }
  add('quarter',99,-62,90,'gold',[65,9,5]);
}

function ridge(add,start) {
  start('peak','Summit lodge','38 m descent into the pipe',0,-149);
  start('ring','Pine loop','Banked turns around the trees',-88,64);
  start('camp','Camp vert','Halfpipe with spine transfer',94,66);
  start('twin','Twin peaks','Pump track through the pines',-91,-145);
  start('climb','Lookout','Stairs and a bridge at the treeline',89,-148);
  start('pipe','Tunnel mouth','Full pipe and vert wall',0,12);
  add('mega',0,-105,0,'fire',[34,116,38]);
  add('table',0,-23,0,'gold',[31,46,8.7]);
  add('tunnel',0,54,0,'lime',[26,57,26]);
  add('quarter',0,142,0,'fire',[61,30,15]);
  add('loop',-88,64,0,'lime',[108,135,6]);
  for(let j=0;j<10;j++) {
    const a=j*Math.PI/5;
    add('tree',-88+25*Math.cos(a),64+31*Math.sin(a),0,'gold',[6,6,14+j%3*3]);
  }
  add('volcano',-88,86,0,'gold',[17,16,3.8]);
  add('bowl',-91,-44,0,'lime',[62,54,6]);
  add('rollers',-91,-101,0,'gold',[16,47,2.3]);
  add('bridge',89,-88,0,'fire',[15,76,8]);
  add('snake',89,-88,90,'sky',[8,45,.8]);
  add('stairs',89,-25,0,'lime',[28,33,4.7]);
  add('half',94,66,0,'gold',[62,76,11]);
  add('spine',94,59,0,'fire',[35,9,2.6]);
  add('bowl',96,139,0,'sky',[65,47,5.4]);
  for(const s of [-1,1]) {
    add('curve',89+s*26,-27,0,'gold',[7,37,.68]);
    add('rail',89+s*16,-115,0,'fire',[.24,30,.8]);
    add('hip',-91+s*30,-99,0,'fire',[22,26,4.5]);
    add('rail',s*23,46,0,'gold',[.25,51,.9]);
    add('rollers',s*30,99,0,'lime',[11,39,2.1]);
    add('bank',s*142,0,s*90,'lime',[43,14,5]);
    for(let i=0;i<7;i++) {
      const z=-146+47*i;
      add('tree',s*40,z,0,'lime',[8,8,15+(i%3)*3]);
      add('tree',s*146,z+(i===3?28:0),0,'gold',[6,6,12+i%2*4]);
    }
  }
  add('quarter',-90,153,0,'sky',[54,14,7]);
  add('deck',-31,-112,0,'gold',[14,24,6]);
  add('deck',31,-112,0,'gold',[14,24,6]);
}

function pier(add,start) {
  start('pier','Boardwalk','Roll in toward the giant wheel',0,-104);
  start('wheel','Ferris wheel','Drop into the west pool',-51,105,180);
  start('wave','Wave deck','Rollers and a curved grind',61,-102);
  start('transfer','Twin ramps','Spine into a high wall',-59,-101);
  start('stairs','Pier steps','Stair gap beside the pool',57,103,180);
  start('loop','Midway','Cross under the main bridge',-86,0,90);
  add('drop',0,-82,0,'aqua',[19,50,16]);
  add('kicker',0,-45,0,'gold',[15,13,4]);
  add('bridge',0,0,0,'fire',[16,65,6]);
  add('hip',0,62,0,'gold',[20,22,3]);
  add('quarter',0,102,0,'aqua',[37,17,10]);
  for(const s of [-1,1]) {
    const x=s*54;
    add('bowl',x,53,0,s<0?'aqua':'berry',[48,46,5.7]);
    add('quarter',100*s,0,s*90,'fire',[32,13,7]);
    add('bank',s*94,56,90*s,'aqua',[43,11,4]);
    add('curve',x,17,90,'gold',[5,31,.6]);
    for(const j of [-1,1]) {
      add('bench',s*86,j*93,0,'fire',[2,12,.56]);
      add('ledge',x,-13*j,90,'aqua',[1.5,18,.68]);
      add('rail',s*15,-60+19*j,0,'gold',[.21,20,.55]);
    }
    add('volcano',x,-30,0,'fire',[18,16,3.8]);
    add('rainbow',s*27,0,90,'sky',[.2,23,2.5]);
  }
  add('rollers',61,-65,0,'aqua',[15,45,2.2]);
  add('snake',37,-68,0,'berry',[9,38,.75]);
  add('stairs',57,86,180,'gold',[20,16,1.8]);
  add('spine',-59,-68,0,'berry',[31,13,3.5]);
  add('quarter',-59,-45,0,'sky',[27,10,6]);
  add('bank',-59,-110,180,'fire',[25,8,2.7]);
  add('half',-90,-69,90,'gold',[55,26,4]);
  add('bench',-69,91,90,'aqua',[2,19,.52]);
  add('table',-29,-78,0,'gold',[10,23,2.8]);
}

function circuit(add,start) {
  start('grid','Starting grid','Head out onto the banked oval',81,-4);
  start('vert','Pit bowl','Carve up the west bank',-38,-48);
  start('infield','Infield','Jump the center pyramid',0,0);
  start('paddock','Paddock','Ride the garage roof',-122,-48);
  start('straight','Back straight','Cross the rollers into vert',42,8);
  start('pit','Pit lane','Rails and bleacher steps',130,98,180);
  add('loop',0,0,0,'fire',[238,278,6]);
  add('bowl',-38,-48,0,'gold',[42,47,5.3]);
  add('half',31,-39,0,'fire',[38,52,8]);
  add('hip',0,32,0,'gold',[28,26,4.7]);
  add('rollers',42,39,0,'fire',[14,42,2.2]);
  add('quarter',32,68,0,'sky',[25,12,6]);
  add('curve',-13,-34,0,'lime',[6,36,.65]);
  add('rainbow',-34,13,0,'gold',[.2,28,3.4]);
  add('spine',-36,45,0,'sky',[21,10,3.3]);
  add('bridge',-124,0,0,'aqua',[8,63,7]);
  for(const s of [-1,1]) {
    add('quarter',0,158*s,s>0?0:180,'fire',[80,16,9]);
    add('table',s*94,-115,45*s,'gold',[24,38,4]);
    add('hip',s*96,119,0,'fire',[27,30,5]);
    add('stairs',s*134,66,180,'aqua',[16,32,4]);
    add('rail',s*135,4,0,'gold',[.22,54,.65]);
    add('bank',144*s,0,s*90,'berry',[46,12,4.5]);
    add('snake',s*139,-64,0,'lime',[9,46,.7]);
    add('ledge',s*51,151,90,'gold',[3,15,.75]);
    add('deck',s*129,-137,0,'fire',[14,34,4]);
    add('bank',s*129,-110,180,'fire',[14,20,4]);
    add('kicker',s*65,145,-90*s,'lime',[15,13,3.1]);
  }
}
