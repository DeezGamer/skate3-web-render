// Ride analysis uses completed physics ticks. The clock is already scaled
// by the game, so slow motion and an open pause dialog add no wall time.
export const clockText=seconds=>{
  const t=Math.max(0,Math.round(seconds*10));
  return Math.floor(t/600)+':'+String(Math.floor(t/10)%60).padStart(2,'0')+'.'+t%10;
};
export const distanceText=m=>m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m';
export const speedText=(mps,miles)=>Math.round(mps*(miles?2.2369363:3.6));

export function rideSample(a) {
  if(!a || a.length!==12 || a[0]<=0 || !a.every(Number.isFinite))return null;
  const [t,x,y,z,speed,state,bail,marked,mx,mz,blocked,heading]=a;
  return {t,x,y,z,speed,state,bail:!!bail,marked:!!marked,mx,mz,blocked:!!blocked,heading,
    air:state>=200&&state<300, grind:state>=400&&state<=405,
    riding:state>=100&&state<500&&!bail};
}

export function courseFor(map,stop) {
  if(!map?.lines||!stop)return null;
  const line=map.lines.find(row=>row.stops?row.stops.some(s=>s.id===stop.id):
    [row.id,row.id+'-mid'].includes(stop.id));
  if(!line)return null;
  const finish=line.profile.at(-1)[0]/2;
  return {start:stop.start[2]+5,finish,x:stop.start[0],title:line.title,color:line.color,
    interval:map.marathon?1000:100};
}

export function locate(spots,x,z) {
  let best,range=Infinity;
  for(const stop of spots||[]) {
    const d=Math.hypot(x-stop.start[0],z-stop.start[2]);
    if(d<range){best=stop;range=d;}
  }
  return best;
}

export function mapPoint([left,right,back,front],x,z) {
  const clamp=t=>Math.max(0,Math.min(100,t));
  return [clamp(100*(x-left)/(right-left)),clamp(100*(front-z)/(front-back))];
}

// Best times belong to a specific start, map version and physics setup.
// Location changes and discontinuities break the attempt. Riding across a
// transfer deck is a valid shortcut, and navigating the menu is always free.
export class RideBook {
  constructor() {
    this.stats={speed:0,air:0,grind:0,distance:0,landed:0,bails:0};
    this.reset(null);
  }
  reset(route,best=null) {
    this.route=route;
    this.best=best&&Number.isFinite(best.time)&&best.time>0&&Array.isArray(best.splits)?best:null;
    this.mode=route?'ready':'free';
    this.previous=null;
    this.air=null;
    this.rail=null;
    this.progress=this.elapsed=0;
    this.splits=[];
    this.delta=null;
    this.nextGate=route?Math.ceil((route.start+route.finish)/route.interval)*route.interval-route.finish:0;
    this.origin=null;
  }
  interrupt() {
    this.previous=null;
    this.air=this.rail=null;
    if(this.mode==='running')this.mode='practice';
  }
  sample(v) {
    const events=[];
    if(v.blocked){this.previous=null;this.air=this.rail=null;return events;}
    const a=this.previous;
    this.previous=v;
    if(!a||v.t===a.t)return events;
    const dt=v.t-a.t, ds=Math.hypot(v.x-a.x,v.y-a.y,v.z-a.z);
    // Reject large position discontinuities, including native bail warps.
    if(dt<=0 || ds>Math.max(9,4+dt*(Math.max(a.speed,v.speed)+9)*1.65)) {
      this.interrupt();
      return events;
    }
    const stats=this.stats;
    if(v.bail&&!a.bail)stats.bails++;
    if(v.riding) {
      stats.speed=Math.max(stats.speed,v.speed);
      if(a.riding&&v.speed>.18)stats.distance+=ds;
    }
    if(v.air&&v.riding) {
      if(!this.air)this.air={t:v.t};
    } else if(this.air) {
      const duration=v.t-this.air.t;
      if(v.riding&&duration>=.3) {
        stats.landed++;
        const record=duration>stats.air;
        stats.air=Math.max(stats.air,duration);
        if(duration>=1.2)events.push({type:'air',value:duration,record});
      }
      this.air=null;
    }
    if(v.grind&&v.riding) {
      if(!this.rail)this.rail={distance:0};
      else this.rail.distance+=ds;
    } else if(this.rail) {
      const d=this.rail.distance;
      if(v.riding&&d>0) {
        const record=d>stats.grind;
        stats.grind=Math.max(stats.grind,d);
        if(d>=5)events.push({type:'grind',value:d,record});
      }
      this.rail=null;
    }
    const r=this.route;
    if(!r)return events;
    const cross=z=>a.t+dt*(z-a.z)/(v.z-a.z);
    this.progress=Math.max(0,Math.min(1,(v.z-r.start)/(r.finish-r.start)));
    if(this.mode==='ready' && a.z<=r.start && v.z>r.start && v.riding &&
       Math.abs(v.x-r.x)<24) {
      this.origin=cross(r.start);
      this.mode='running';
      events.push({type:'start'});
    }
    if(this.mode!=='running')return events;
    if(v.state===702) {
      this.interrupt();
      return events;
    }
    this.elapsed=v.t-this.origin;
    while(this.nextGate<r.finish&&a.z<this.nextGate&&v.z>=this.nextGate) {
      const time=cross(this.nextGate)-this.origin;
      const previous=this.best?.splits[this.splits.length];
      this.delta=Number.isFinite(previous)?time-previous:null;
      this.splits.push(time);
      events.push({type:'split',distance:this.nextGate+r.finish,time,delta:this.delta});
      this.nextGate+=r.interval;
    }
    if(a.z<r.finish&&v.z>=r.finish) {
      if(!v.riding||Math.abs(v.x)>100) {
        this.mode='practice';
        return events;
      }
      this.elapsed=cross(r.finish)-this.origin;
      this.mode='finished';
      this.delta=this.best?this.elapsed-this.best.time:null;
      const record=!this.best||this.elapsed<this.best.time;
      if(record)this.best={time:this.elapsed,splits:this.splits.slice()};
      events.push({type:'finish',time:this.elapsed,delta:this.delta,record});
    }
    return events;
  }
}
