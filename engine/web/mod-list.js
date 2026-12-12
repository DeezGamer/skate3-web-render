// Values are percentages of the stock setting. The browser and build use
// the same defaults so existing players can keep their saved switches.
export const mods = [
  {id:'gravity', name:'Low Gravity', hint:'Stay in the air longer', min:25, max:95, start:60},
  {id:'power', name:'Power Push', hint:'Push force and top speed', min:105, max:250, start:150},
  {id:'rails', name:'Magnet Rails', hint:'Grind lock distance', min:105, max:275, start:150},
  {id:'pop', name:'Super Pop', hint:'Raise your ollie height', min:105, max:300, start:175},
  {id:'spin', name:'Spin Boost', hint:'Faster aerial rotations', min:105, max:250, start:160},
  {id:'carve', name:'Sharp Turns', hint:'Steering response', min:105, max:200, start:135},
  {id:'brakes', name:'Power Brakes', hint:'Foot and tail braking', min:105, max:250, start:160},
  {id:'pump', name:'Pump Boost', hint:'Gain speed on transitions', min:105, max:225, start:150},
  {id:'time', name:'Slow Motion', hint:'Game speed · toggle with T', min:25, max:95, start:50, live:true},
  {id:'color', name:'Color Shift', hint:'Saturation · 0% for B&W', min:0, max:250, start:165, live:true},
];

export const presets = {
  'Big Air': {gravity:50, power:155, pop:200, spin:165},
  'Street Tech': {rails:180, pop:135, carve:145, brakes:155},
  'Full Speed': {power:215, carve:120, brakes:195, pump:165, color:140},
  'Slow Mo': {gravity:80, pop:150, spin:145, time:45, color:0},
};
