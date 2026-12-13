import { piece, lotOf, lots, launchPoint, validatePark, themes } from './park-model.js?v=build2';

// A layout number reproduces a complete editable design, including its
// side routes. No random state leaks into the game or the saved project.
function random(seed) {
  let n=seed>>>0;
  return ()=>{
    n=(Math.imul(1664525,n)+1013904223)>>>0;
    return n/4294967296;
  };
}
export const styles={
  air:['Big air',['speedbox','table','hip','speedbox','rollers','spine']],
  rails:['Rail yard',['kink','snake','curve','rail','speedbox','stairs']],
  flow:['Flow park',['channel','rollers','canyon','bridge','speedbox','tunnel']],
  mix:['All terrain',['speedbox','table','kink','rollers','canyon','channel','stairs','bridge','hill']],
};
export function generateLine({theme='ridge',style='mix',lanes=3,height=42,seed=1}={}) {
  if(!Object.hasOwn(styles,style)||!Object.hasOwn(themes,theme)||!Number.isInteger(lanes)||lanes<1||lanes>4||
     !Number.isInteger(seed)||seed<1||seed>9999||!Number.isFinite(height)||height<12||height>50)
    throw Error('Check the line settings and choose a layout number between 1 and 9999.');
  const roll=random(seed),pick=items=>items[Math.floor(roll()*items.length)];
  const park={version:1,lot:'mega',title:styles[style][0]+' '+seed,theme,pieces:[]};
  const add=(kind,x,z,color,size,yaw=0)=>{
    const o=piece(kind,x,z,yaw,color,size);
    park.pieces.push(o);
    return o;
  };
  const spacing=lanes===1?0:Math.min(115,300/(lanes-1));
  const centers=Array.from({length:lanes},(_,i)=>(i-(lanes-1)/2)*spacing);
  for(const [i,x] of centers.entries()) {
    const color=['aqua','gold','berry','lime'][i];
    const wide=24+Math.floor(roll()*7);
    const top=add('cascade',x,-466,color,[wide,216,height]);
    if(!i)park.spawn=launchPoint(top,lots.mega);
    // Leave room to move sideways between consecutive features.
    // Rails live to the side so each baseline works without an ollie.
    for(let j=0;j<10;j++) {
      const z=-302+87*j;
      const kind=pick(styles[style][1]);
      const h=.6+height/50*.4;
      switch(kind) {
        case 'speedbox': add(kind,x,z,color,[20,54,5*h]);break;
        case 'table': add(kind,x,z,color,[19,55,7*h]);break;
        case 'hip': add(kind,x,z,color,[25,40,5*h]);break;
        case 'rollers': add(kind,x,z,color,[23,72,3*h]);break;
        case 'spine': add(kind,x,z,color,[20,23,3*h]);break;
        case 'channel': add(kind,x,z,color,[32,74,7*h]);break;
        case 'canyon': add(kind,x,z,color,[39,72,6*h]);break;
        case 'bridge': add(kind,x,z,color,[18,73,6*h]);break;
        case 'hill': add('drop',x+27,z,color,[13,65,19]);break;
        case 'stairs': for(const s of [-1,1])add(kind,x+s*12,z,color,[14,42,4.2]);break;
        case 'tunnel': add(kind,x,z,color,[23,55,23]);break;
        default: for(const s of [-1,1])add(kind,x+s*10,z,color,
          kind==='kink'?[.2,42,1.8]:kind==='rail'?[.2,51,.7]:[8,55,.72]);break;
      }
      const lateral=kind==='hill'?-1:roll()>.5?1:-1;
      add(pick(['rail','kink','curve','snake','bench','ledge']),x+lateral*26,z,color);
      if(j%2===0)add('wallride',x-38,z,color,[9,54,7],180);
      else if(kind!=='hill')add('hip',x+34,z,color,[11,22,3]);
    }
    add('quarter',x,548,color,[42,20,12]);
    for(const s of [-1,1]) {
      add('kink',x+s*12,507,color,[.25,42,2.2]);
      add('tree',x+s*41,-536,color,[7,7,17]);
      add('tree',x+s*41,529,color,[7,7,14]);
    }
  }
  // Fill the unused sides on narrower courses with linked freestyle spots.
  if(lanes<4)for(const s of [-1,1]) {
    const x=s*165;
    for(let j=0;j<9;j++) {
      const z=-460+115*j;
      add(pick(['loop','half','bowl','volcano','tunnel','bridge']),x,z,'sky');
      add('ledge',x-23*s,z,'lime');
    }
  }
  return validatePark(park);
}

export function initBuilder({camera,open}) {
  const $=id=>document.getElementById(id),modal=$('line-builder');
  const inputs=['style','lanes','height','theme','seed'];
  const stage=camera($('builder-view'));
  stage.view.turn=-67;stage.view.tilt=31;
  let preview=null,frame=0;
  function update() {
    const options=Object.fromEntries(inputs.map(k=>{
      const field=$('builder-'+k);
      return [k,field.type==='range'||k==='seed'||k==='lanes'?Number(field.value):field.value];
    }));
    $('builder-rise').textContent=options.height+' m';
    try {
      preview=generateLine(options);
      $('builder-create').disabled=false;
      $('builder-status').textContent=lotOf(preview).z*2+' m lot · '+preview.pieces.length+' editable pieces';
      if(!frame)frame=requestAnimationFrame(()=>{
        frame=0;
        if(!preview||!modal.open)return;
        stage.fit(preview);
        stage.draw(preview);
      });
    } catch(e) {
      preview=null;
      $('builder-create').disabled=true;
      $('builder-status').textContent=e.message;
    }
  }
  for(const [key,[name]] of Object.entries(themes))$('builder-theme').add(new Option(name,key));
  $('builder-theme').value='ridge';
  for(const k of inputs)$('builder-'+k).addEventListener('input',update);
  $('builder-shuffle').onclick=()=>{
    $('builder-seed').value=1+Math.floor(Math.random()*9999);update();
  };
  $('builder-create').onclick=()=>{
    if(preview&&open(preview))modal.close();
  };
  const begin=()=>{
    if($('starters').open)$('starters').close();
    modal.showModal();update();
  };
  $('build-lines').onclick=begin;
  $('template-lines').onclick=begin;
  new ResizeObserver(()=>{if(modal.open)update();}).observe($('builder-view'));
}
