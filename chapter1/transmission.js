// Arcade drivetrain. Speeds are m/s. Each ratio pairs a redline speed with
// its available wheel acceleration. Only automatic boxes have shift points.
const boxes={
 sedan:{idle:850,redline:6100,city:22,road:29.7,reverse:7.5,
  limit:[8,15,22,28,34],pull:[8.3,7.7,6.9,5.9,5.1],up:[7,13,19,24]},
 bike:{idle:1100,redline:8500,city:26,road:35.1,reverse:7.5,
  limit:[10,19,26,31,36,42],pull:[11,10,9,8,7,6],up:[9,17,23,27,31]},
 landcruiser:{idle:750,redline:4500,city:27,road:32,reverse:6,
  limit:[7,13,19,25,32],pull:[7.8,6.7,5.5,4.6,3.9]}
};
const {abs,min,max,sign,round}=Math;

// Model a clutch that opens at idle. Neutral can rev freely but transmits
// no torque. At a stop the manual requires first or reverse to pull away.
function instruments(v,box,gas,dt){
 v.needFirst=v.manual&&v.gear>1&&v.speed===0;
 if(v.gear===0||v.needFirst){
  const target=box.idle+gas*(box.redline-box.idle);
  v.rpm=round(target+(v.rpm-target)*Math.exp(-dt*7));
 }else{
  const limit=v.gear<0?box.reverse:box.limit[v.gear-1];
  const coupled=abs(v.speed)/limit*box.redline;
  v.rpm=round(min(box.redline,max(box.idle+gas*box.redline*.1,coupled)));
 }
}
function automatic(v,box){
 if(v.speed<=0){v.gear=v.speed<0?-1:1;return;}
 let ratio=max(1,v.gear);
 // Leave a dead band between upshifts and downshifts to prevent hunting.
 while(ratio<box.limit.length&&v.speed>box.up[ratio-1])ratio++;
 while(ratio>1&&v.speed<box.up[ratio-2]-1.5)ratio--;
 if(ratio>v.gear&&v.gear>0)v.shiftTime=.08;
 v.gear=ratio;
}

export function initialize(v){
 const box=boxes[v.kind];
 v.speed??=0;
 v.manual=!box.up;
 v.idleRPM=v.rpm=box.idle;
 v.redline=box.redline;
 v.gear=v.manual?0:1;
 v.braking=false;
 if(!v.manual)automatic(v,box);
 v.shiftTime=0;
 instruments(v,box,0,0);
 return v;
}

export function selectGear(v,gear){
 if(!v.manual)return 'Automatic transmission';
 const box=boxes[v.kind];
 if(!Number.isInteger(gear)||gear< -1||gear>box.limit.length)return 'Select R, N or 1–5';
 if(v.gear===gear)return '';
 if(gear===-1&&v.speed!==0)return 'Stop before selecting reverse';
 if(gear>0&&v.speed<0)return 'Stop before selecting a forward gear';
 if(gear>0&&v.speed>box.limit[gear-1])return 'Slow down before selecting '+gear;
 v.shiftTime=v.gear>0&&gear>0&&v.speed>0?.1:0;
 v.gear=gear;
 instruments(v,box,0,0);
 return '';
}
export function shift(v,delta){
 if(delta!==1&&delta!==-1)return 'Shift one gear at a time';
 return selectGear(v,v.gear+delta);
}

export function advance(v,dt,c,highway=false){
 const box=boxes[v.kind],input=max(-1,min(1,c.y||0));
 const direction=v.manual?sign(v.gear):sign(input);
 const pedal=v.manual?max(0,input):abs(input);
 const opposite=direction*v.speed<0;
 const brake=c.jump?21:v.manual&&input<0?-input*18:opposite?pedal*18:0;
 v.braking=brake>0;
 const gas=v.braking?0:pedal;
 const canDrive=gas&&direction&&!(v.manual&&v.gear>1&&v.speed===0);
 const speed=abs(v.speed);
 if(!canDrive){
  const drag=brake||(v.gear===0?1.65:3.9);
  v.speed=speed<=drag*dt?0:sign(v.speed)*(speed-drag*dt);
 }else{
  const index=direction<0?0:max(0,v.gear-1);
  const limit=direction<0?box.reverse:min(box.limit[index],highway?box.road:box.city);
  // Re-engage smoothly after a shift. Crossing a lower speed zone should
  // not instantly remove momentum from a moving car.
  const pull=box.pull[index]*gas*(v.shiftTime>0?.25:1);
  v.speed=direction*(speed>limit?max(limit,speed-5*dt):min(limit,speed+pull*dt));
 }
 v.shiftTime=max(0,v.shiftTime-dt);
 if(!v.manual)automatic(v,box);
 instruments(v,box,gas,dt);
}
