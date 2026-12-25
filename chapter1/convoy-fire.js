// Vehicle encounters run on the same fixed clock as driving and hand-to-hand
// combat. A vehicle only leaves the firing and lock queues once, on its last hit.
import {angle,turn,clamp,dist} from './simulation.js?v=056';
const {abs,max,min,sin,cos}=Math;
export function convoyFire(game,a,state,toast){
 const {heli,car,backup,bikes}=state,p=game.hero;
 // Only a volley that connects can damage the player's vehicle. The hero
 // keeps a separate health pool, including during a roadside firefight.
 const hull=a.damage={integrity:100,hits:0,burning:false,exploded:false,fuse:6,age:0,bailed:false};
 const losses={bike:[22,28],sedan:[18,24],landcruiser:[15,19]};
 const targets=a.targets=[heli,car,backup,...bikes];
 a.volleyCount=0;a.locked=null;a.fireWarning='';
 for(const [i,v] of targets.entries()){
  const hp=[3,2,2,1,1][i];
  const name=['Helicopter','Black car','Red car','Bike 1','Bike 2'][i];
  Object.assign(v,{name,hp,max:hp,destroyed:false,wreckAge:0,flash:0,aiming:0,
   firing:0,incoming:0,aimHeight:i===0?0:i<=2?1.04:.72,shots:0});
 }
 const emit=(type,v,more)=>game.events({type,vehicle:v,air:v===heli,bike:v.max===1,
  pan:clamp(sin(angle(p,v)-game.cam)*.8,-.75,.75),...more});
 function blast(v){
  game.impact=max(game.impact,v===heli?.34:v.max===1?.14:.23);
  emit('blast',v);
 }
 function tick(dt){
  for(const v of targets){
   v.flash=max(0,v.flash-dt);v.firing=max(0,v.firing-dt);
   v.incoming=max(0,v.incoming-dt);v.aiming=0;
   if(!v.destroyed)continue;
   const age=v.wreckAge;
   v.wreckAge+=dt;
   if(v===heli&&age<1.55&&v.wreckAge>=1.55)blast(v);
  }
  a.fireWarning='';
 }
 function select(after=null){
  const start=targets.indexOf(after);
  a.locked=null;
  for(let i=1;i<=targets.length;i++){
   const v=targets[(start+i)%targets.length];
   if(v.destroyed)continue;
   a.locked=v;break;
  }
 }
 select();
 const driveFire=()=>a.phase==='drive'&&!a.parking&&!!game.riding;
 a.cycle=()=>{if((a.phase==='vehicles'||driveFire())&&a.locked)select(a.locked);};
 a.hitVehicle=v=>{
  const driving=driveFire();
  if(v!==a.locked||v.destroyed||(!driving&&a.phase!=='vehicles'))return;
  const seat=driving?(game.riding.manual?1.52:game.riding.kind==='bike'?1.37:1.23):1.42;
  const elevation=Math.atan2((v.y||v.aimHeight)-seat,dist(p,v));
  const bearing=angle(p,v);
  p.aimPitch=elevation;
  v.origin={x:p.x+.75*sin(bearing)*cos(elevation),y:seat+.06+.75*sin(elevation),z:p.z-.75*cos(bearing)*cos(elevation)};
  if(driving){
   const yaw=turn(game.riding.a,bearing);
   a.shot={yaw,elevation,side:game.riding.kind==='bike'&&yaw<0?-1:1,target:v};
  }
  v.incoming=.22;v.flash=.21;v.hp--;
  game.impact=.09;
  emit('vehicleHit',v);
  if(v.hp)return;
  v.destroyed=true;v.empty=true;v.aiming=v.firing=0;
  // Wrecks coast briefly, then remain at the point of impact as Lance drives away.
  if(driving){
   v.coast=max(0,game.riding.speed);
   v.steer=v.speed=0;
  }
  if(v===heli)emit('falling',v);else blast(v);
  toast(v.name+(v===heli?' down':' destroyed'),.68);
  select(v);
 };
 function volley(v,aimX,aimZ,moving){
  if(v.destroyed)return;
  const evaded=moving?abs(p.x-aimX)>1.3:
   p.mode==='dodge'||p.dodgeReady>game.time+.48||p.y>.72||Math.hypot(aimX-p.x,aimZ-p.z)>.98;
  v.impact={x:aimX,y:evaded?.08:moving?.97:1.15,z:moving?p.z:aimZ};
  v.aiming=0;v.firing=.26;v.shots++;a.volleyCount++;a.fireWarning='';
  // Driving volleys are tied to distance, so stopping or using first gear
  // cannot trigger an unlimited number of shots.
  const damage=evaded?0:min(p.hp,v===heli?6:4);
  if(damage){
   p.hp-=damage;game.flash=.18;game.impact=.13;
   if(moving){
    hull.hits++;
    hull.integrity=max(0,hull.integrity-losses[a.ride][v===heli?1:0]);
    if(!hull.integrity)hull.burning=true;
   }
  }
  emit('volley',v,{damage});
  if(moving&&!evaded&&hull.integrity<=25)toast(hull.burning?'Fire!':'Critical damage  /  '+hull.integrity+'%',1.1);
  else toast(v.name+(evaded?'  /  Missed':'  /  −'+damage+' HP'),.71);
  if(!p.hp){
   p.mode='down';p.duration=.65;p.t=0;game.status='down';game.events({type:'down'});
  }
 }
 const passes=[[car,45],[heli,130],[backup,215],[heli,296]];
 let pass=0,lane;
 function drive(){
  for(const v of [heli,car,backup])if(v.firing)v.impact.z=p.z;
  if(!a.locked)return;
  const [source,at]=passes[pass%passes.length],left=at+Math.floor(pass/passes.length)*300-a.metres;
  if(source.destroyed){
   if(left<=0){pass++;lane=null;}
   return;
  }
  if(left>35)return;
  if(lane==null)lane=p.x;
  source.aiming=clamp(1-left/35,.01,1);
  a.fireWarning=source.name+' aiming  ·  Steer '+(lane>0?'left':'right');
  if(left<=0){volley(source,lane,p.z,true);pass++;lane=null;}
 }
 const guns=[backup,heli,car];
 let gun=0,aim=null,next=.33;
 function returnFire(){
  if(aim?.source.destroyed){aim=null;next=a.elapsed+.24;}
  if(!aim&&a.elapsed>=next){
   for(let i=0;i<guns.length;i++){
    const source=guns[gun++%guns.length];
    if(source.destroyed)continue;
    aim={source,x:p.x,z:p.z,at:a.elapsed+1.34};break;
   }
  }
  if(!aim)return;
  const {source,x,z,at}=aim,left=at-a.elapsed;
  source.aiming=clamp(1-left/1.34,.01,1);
  a.fireWarning=source.name+(left<.57?' firing  ·  Dodge!':' aiming  ·  Move away');
  if(left<=0){volley(source,x,z,false);aim=null;next=a.elapsed+1.1;}
 }
 function engage(){
  select();
  if(a.locked)game.cam=angle(p,a.locked);game.camAge=0;
 }
 function battle(dt){
  if(a.locked){
   const bearing=angle(p,a.locked);
   game.cam+=turn(game.cam,bearing)*min(1,dt*7.4);
   if(p.mode==='idle')p.a=bearing;
   returnFire();
   return false;
  }
  // Wait for the helicopter to reach the road even if it was targeted last.
  return heli.wreckAge>1.98&&targets.every(o=>o.wreckAge>1.02);
 }
 return {tick,drive,engage,battle};
}
