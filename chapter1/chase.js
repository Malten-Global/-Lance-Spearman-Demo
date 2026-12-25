import {makeFighter,clamp,angle,dist,turn} from './simulation.js?v=056';
import {convoyFire} from './convoy-fire.js?v=056';
import {advance} from './transmission.js?v=056';
import {createPursuers} from './pursuers.js?v=058';
import {createDamageFX} from './player-damage.js?v=056';
import {chaseRoad} from './chase-roads.js?v=056';
const {sin,cos,PI,abs,min,max,sign,hypot,ceil}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const cash=n=>'KSh '+n.toLocaleString('en-US');
const $=id=>document.getElementById(id);
function write(id,value){if($(id).textContent!==value)$(id).textContent=value;}
const motions=['drive','shoot','vehicles','fight','secure','complete','escaped'];
const vehicle=(x,z)=>({x,z,a:0,speed:0,steer:0,braking:false});

// All driving and combat decisions use the simulation clock. Camera and mesh
// updates are separate so pausing or a slower renderer never advances the chase.
export function createChase({game,cars,add,begin,region,controls,rideUI,sound,toast,officer,business,openBoard},place,kind){
 const a={kind:'chase',place,ride:kind,phase:'drive',bounds:650,blocks:[],
  elapsed:0,metres:0,offset:0,parking:false,rear:null,warning:'',impacts:0};
 begin(a);
 const convoy=createPursuers();region.add(convoy.root);add(chaseRoad(place));
 const v=game.cars.find(car=>car.kind===kind),p=game.hero;
 const rig=cars?.[game.cars.indexOf(v)];
 const effects=rig&&createDamageFX(rig.root,kind);
 for(const car of game.cars)Object.assign(car,{x:90,z:72});
 Object.assign(v,{x:-2.1,z:0,a:0});game.riding=v;game.cam=0;
 Object.assign(p,{x:v.x,z:v.z,a:0});rideUI();
 const state={bikes:[vehicle(-4.8,3.2),vehicle(3.9,4.4)],car:vehicle(-1.8,8),backup:vehicle(2.6,11),
  heli:{x:3,y:5.9,z:14,a:0,visible:true},target:p};
 a.convoy=state;
 const fire=convoyFire(game,a,state,toast);
 const hull=a.damage;
 const all=[...state.bikes,state.car,state.backup];
 let side=-1,stopZ=0,parkStart,arrivals,brakeTime,parkTime,change=-1;
 const lunges=[{at:88,side:1},{at:172,side:-1},{at:258,side:1}];
 // When a bike tries to sideswipe Lance it commits to his current lane.
 // A change of lane dodges the impact. Each pass can only do damage once.
 function pressure(){
  a.warning='';
  for(const l of lunges){
   if(state.bikes[l.side===1?1:0].destroyed)continue;
   const left=l.at-a.metres;
   if(left<=43&&l.lane==null)l.lane=v.x;
   if(left>0&&left<=43){
    a.warning='Bike closing · Steer '+(l.lane>0?'left':'right');
   }
   if(left<=0&&!l.done){
    l.done=true;
    if(abs(v.x-l.lane)<1.55){
     a.impacts++;p.hp=max(1,p.hp-6);v.speed*=.84;game.flash=.13;game.impact=.24;
     sound.event?.({type:'collision',speed:16});toast('Sideswipe  /  −6 HP',1.1);
    }else toast('Bike evaded',.9);
   }
  }
 }
 function pursue(dt){
  const t=game.time,s=a.metres,rush=smooth(s/56),bob=sin(t*1.9);
  const lead=state.heli;
  // Sweeping forward from behind, the helicopter follows the player.
  const cross=smooth((s-27)/52);
  if(!lead.destroyed)Object.assign(lead,{x:mix(3.8,-5.2,cross)+sin(t*.77)*1.95,
   y:6.35+sin(t*.96)*.55+2.15*sin(cross*PI),z:v.z+mix(14,-13,cross)+sin(t*.91)*2.45,
   a:mix(-.23,2.77,cross)+sin(.85*t)*.15});
  let i=0;
  for(const o of all){
   if(o.destroyed){i++;continue;}
   const dir=i%2?1:-1;
   const bike=i<2;
   let x=dir*(bike?4.75:2.22)+.4*sin(t*1.5+i);
   let z=v.z+(bike?3.1+i*.7+2.55*rush*sin(t*1.43+i*3.1):8+(i-2)*2.6+1.3*bob);
   if(bike){
    const move=lunges.find(l=>l.side===dir&&l.lane!=null&&abs(l.at-s)<43);
    if(move){
     const f=smooth(1-abs(s-move.at)/43);
     x=mix(x,clamp(move.lane+dir*1.5,-6.2,6.2),f);
     z=mix(z,v.z+(move.at-s)*.12,f);
    }
    if(abs(z-v.z)<3.8&&abs(x-v.x)<1.54)x=v.x+dir*1.54;
   }
   o.a=clamp((x-o.x)/max(.12,v.speed*dt),-.24,.24);
   o.x=x;o.z=z;o.steer=o.a*1.5;o.speed=v.speed;o.braking=v.braking;i++;
  }
 }
 function drive(dt,c){
  // Arcade lane steering keeps forward motion on the straight escape road.
  const x=c.x||0,heading=x*.29;
  const control={...c,x:clamp(turn(v.a,heading)*3.25-v.steer*.5,-1,1)};
  if(v.z>=0&&control.y<0&&!v.manual)control.y=0;
  game.step(dt,control);
  if(v.z>0){v.z=0;v.speed=0;}
  // Repeat the scenery on a whole number of lane-marking periods. Vehicle
  // separation and the odometer stay continuous past the original turnout.
  if(v.z< -456){
   a.offset+=360;v.z+=360;
   for(const o of a.targets){
    o.z+=360;
    if(o.origin)o.origin.z+=360;
    if(o.impact)o.impact.z+=360;
   }
  }
  const edge=mix(5.68,11.6,smooth((a.offset-v.z-280)/30));
  if(abs(v.x)>edge){v.x=sign(v.x)*edge;if(v.a*v.x>0)v.a=0;}
  p.x=v.x;p.z=v.z;game.cam=0;
  a.metres=max(0,a.offset-v.z);
  if(a.phase==='escaped')return;
  pressure();pursue(dt);fire.drive();
  if(hull.burning){
   // Commit to a controlled skid immediately. Accept the exit command even
   // before stopping so all six seconds of the warning are usable.
   phase('fire');pullOver(true);return;
  }
  if(!a.locked&&a.metres>=300&&state.heli.wreckAge>1.58&&a.targets.every(o=>o.wreckAge>.5)){
   if(business.closeChase(a.ticket,true)){
    phase('escaped');a.shot=null;
    toast('Convoy cleared  /  +'+cash(place.reward),2);
   }
  }
 }
 function pullOver(emergency=false){
  if(a.parking||!a.locked)return;
  if(!emergency&&a.metres<300){toast('Reach the marked shoulder first',1.4);return;}
  side=v.x>0?1:-1;a.side=side;
  const x=side*10.3;
  const distance=abs(v.x-x);
  const forward=max(1.0,2.15*distance,abs(v.speed)*1.24);
  stopZ=v.z-forward;
  brakeTime=clamp(forward/max(6,abs(v.speed)*.47),1.7,3.4);
  if(emergency)brakeTime=min(2.25,brakeTime);
  parkTime=brakeTime+(emergency?.12:.48);
  a.parking=true;a.elapsed=0;a.shot=a.locked=null;p.shot=p.cd=0;
  parkStart={x:v.x,z:v.z,a:v.a,speed:max(0,v.speed)};
  const slots=[[8.35,12.2],[4.55,14.7],[-.55,15.6],[-5.9,10.1]];
  arrivals=all.map((o,i)=>({x:o.x,z:o.z,a:o.a,tx:side*slots[i][0],tz:stopZ-slots[i][1]}));
  controls.reset();
 }
 function park(dt){
  const t=a.elapsed/brakeTime,u=clamp(t,0,1),q=parkStart;
  const f=smooth(u),travel=smooth(u)+clamp(q.speed*brakeTime/(q.z-stopZ),0,2.35)*u*(1-u)**2;
  const x=mix(q.x,side*10.3,f),z=mix(q.z,stopZ,travel);
  const speed=hypot(v.x-x,v.z-z)/dt;
  v.a=mix(q.a,0,smooth(u*3))+Math.atan2(side*10.3-q.x,q.z-stopZ)*sin(PI*u);
  Object.assign(v,{x,z,speed,braking:true,steer:sin(2*PI*u)*.5*side});
  advance(v,0,{x:0,y:0,jump:true},true);
  Object.assign(p,{x,z,a:v.a});a.metres=a.offset-z;game.time+=dt;
  if(p.reload){p.reload=max(0,p.reload-dt);if(!p.reload)p.ammo=8;}
  for(const [i,o] of all.entries()){
   if(o.destroyed)continue;
   const from=arrivals[i],r=clamp(a.elapsed/(parkTime-.36+i*.12),0,1);
   const ease=1-(1-r)**1.55;
   const tx=mix(from.x,from.tx,smooth(max(0,r-.12)/.88)),tz=mix(from.z,from.tz,ease);
   o.a=mix(from.a,0,r)+sin(r*PI)*Math.atan2(from.tx-from.x,from.z-from.tz);
   o.speed=hypot(tx-o.x,tz-o.z)/dt;o.x=tx;o.z=tz;o.braking=true;
  }
  const heli=state.heli;
  if(!heli.destroyed){
   heli.z=mix(heli.z,stopZ-21,min(1,dt*3.5));heli.x=mix(heli.x,side*3,min(1,dt*3));
   heli.a=mix(heli.a,PI,min(1,dt*3));
  }
  if(a.elapsed>=parkTime){
   if(a.phase==='fire'){
    a.parking=false;v.speed=v.a=v.steer=0;
   }else exitVehicle();
  }
 }
 function phase(next){
  a.phase=next;a.elapsed=0;change=-1;
  document.body.dataset.chase=next;
 }
 function addBandit(x,z,armed,id){
  const g=makeFighter(side*x,stopZ-z);
  g.hp=g.max=armed?2:3;g.armed=armed;g.a=angle(g,p);g.identity=id;
  g.cd=armed?(game.guards.length===0?.55:1.34):.65;
  game.guards.push(g);
 }
 // Simulation time (not wall time) controls the fuse, blast and recovery.
 function emergency(dt){
  game.impact=max(0,game.impact-dt);game.flash=max(0,game.flash-dt);
  if(a.parking)park(dt);else game.time+=dt;
  if(!a.parking&&hull.bailed){
   if(game.riding){
    game.riding=null;controls.reset();rideUI();sound.event?.({type:'ride'});
    hull.run=0;
   }
   hull.run=min(1,hull.run+dt/1.05);
   const k=hull.run,r=kind==='bike'?.65:1.28;
   Object.assign(p,{x:side*(10.3-r-(4.7-r)*k),z:stopZ-2.6*k,a:-side*.91,
    mode:k===1?'idle':'run',speed:k===1?0:4.4,t:k});
  }
  if(!hull.exploded){
   hull.fuse=max(0,hull.fuse-dt);
   if(hull.fuse>1e-8)return;
   hull.fuse=0;hull.burning=false;hull.exploded=true;
   game.events({type:'blast',vehicle:v,player:true,bike:kind==='bike',air:false,pan:0});
   game.impact=.56;game.flash=.23;
   if(!hull.bailed){
    p.hp=0;game.riding=null;rideUI();p.mode='down';p.t=0;p.duration=.65;
   }
   return;
  }
  if(hull.age<1.65)return;
  if(hull.bailed)exitVehicle();
  else {game.status='down';game.events({type:'down'});}
 }
 function exitVehicle(){
  a.parking=false;phase('shoot');
  v.speed=v.steer=v.a=0;game.riding=null;controls.reset();rideUI();
  Object.assign(p,{x:side*(hull.bailed?5.6:8.47),z:stopZ-2.6,speed:0,a:-side*(hull.bailed?.16:.39),mode:'idle',t:0});
  if(hull.bailed)a.blocks.push({x:v.x,z:v.z,w:kind==='bike'?1:2.2,d:kind==='bike'?2.3:5});
  game.cam=p.a;game.camAge=0;game.equipSidearm(true);
  for(const b of state.bikes)b.empty=true;
  if(!state.bikes[0].destroyed)addBandit(6.95,12,true,'Rider 1');
  if(!state.bikes[1].destroyed)addBandit(3.25,13.9,true,'Rider 2');
  a.riders=game.guards.length;
  a.drivers=[state.car,state.backup].filter(o=>!o.destroyed);
  if(!a.riders){phase('vehicles');fire.engage();}
  if(!hull.bailed)sound.event?.({type:'ride'});
  // The vehicles are now parked. Keep their geometry out of the combat corridor.
  for(const o of all)if(!o.destroyed)a.blocks.push({x:o.x,z:o.z,w:o===state.car||o===state.backup?2.1:.82,
    d:o===state.car||o===state.backup?4.62:2.17});
 }
 function rush(){
  game.equipSidearm(false);
  if(!a.drivers.length){secure();return;}
  phase('fight');
  state.car.empty=state.backup.empty=true;
  if(a.drivers.includes(state.car))addBandit(1.15,14,false,'Driver 1');
  if(a.drivers.includes(state.backup))addBandit(-3.83,8.4,false,'Driver 2');
  game.cam=angle(p,game.guards[a.riders]);game.camAge=0;
  toast('Drivers closing in  /  Fight on foot',1.15);
 }
 function secure(){
  phase('secure');p.mode='idle';p.t=p.speed=p.y=p.vy=0;p.block=false;controls.reset();
 }
 function interact(){
  if(a.phase==='fire'){
   if(hull.burning&&!hull.bailed){hull.bailed=true;controls.reset();}
   return;
  }
  if(a.phase==='drive')return pullOver();
  if(a.phase==='secure'){
   if(business.closeChase(a.ticket)){
    phase('complete');toast('Police handover  /  +'+cash(place.reward),3);
   }
  }else if(a.phase==='complete'||a.phase==='escaped')openBoard();
  else toast(a.phase==='shoot'?'Stop the armed riders.':a.phase==='vehicles'?'Destroy the marked vehicles.':'Defeat the drivers.');
 }
 function step(dt,c){
  if(game.status!=='playing')return;
  a.elapsed+=dt;fire.tick(dt);
  for(const o of a.targets)if(o.destroyed&&o.coast){
   o.z-=o.coast*dt;o.coast=max(0,o.coast-dt*(o===state.heli?17:32));
  }
  if(hull.exploded)hull.age+=dt;
  if(a.phase==='fire'){emergency(dt);return;}
  if(a.phase==='drive'||a.phase==='escaped'){if(a.parking)park(dt);else drive(dt,c);return;}
  if(a.phase==='complete'||a.phase==='secure')game.time+=dt;
  else game.step(dt,c);
  if(game.status!=='playing')return;
  // Keep the roadside play area clear of the embankments.
  p.x=clamp(p.x,-14.9,14.9);p.z=clamp(p.z,stopZ-24,stopZ+6);
  if(a.phase==='shoot'||a.phase==='fight'){
   if(game.guards.every(g=>!g.hp)){
    if(change<0)change=a.elapsed;
    if(a.elapsed-change>.74){
     if(a.phase==='shoot'){phase('vehicles');fire.engage();}
     else secure();
    }
   }
  }
  const h=state.heli;
  if(!h.destroyed){
   h.x=side*(3.4+sin(game.time*.6)*2);
   h.z=stopZ-22-1.8*cos(game.time*.75);
   h.y=6.4+.52*sin(game.time*.8);
   h.a=PI+.21*sin(game.time);
  }
  if(a.phase==='vehicles'&&fire.battle(dt))rush();
 }
 function draw(dt){
  effects?.update(hull,game.status==='playing'?dt:0);
  convoy.update(state,game.status==='playing'?dt:0);
  if(a.phase==='secure'||a.phase==='complete'){
   const u=a.phase==='complete'?1:smooth(a.elapsed/1.7);
   officer.root.visible=true;
   officer.root.position.set(p.x-side*(5.5-3.8*u),0,p.z-1.95);
   officer.root.rotation.y=-angle(officer.root.position,p);
   officer.pose(u===1?'idle':'walk',0,game.time,u===1?0:2.2);
  }
 }
 function hud(){
  const active=game.guards.filter(g=>g.hp>0).length,manual=v.manual,ready=a.metres>=300;
  const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
  const index=motions.indexOf(a.phase),cleared=a.targets.filter(o=>o.destroyed).length;
  const paid=a.phase==='complete'||a.phase==='escaped';
  write('chapter',place.name+'  /  '+cash(paid?business.balance():place.reward));
  let title='',task='',press='',tip='';
  if(a.phase==='fire'){
   title=hull.exploded?(hull.bailed?'Escaped the blast':'Vehicle destroyed'):
    hull.bailed?'Getting clear':(kind==='bike'?'Motorcycle':'Vehicle')+' on fire';
   task=hull.exploded?(hull.bailed?'Face the remaining bandits':'Caught in the blast'):
    'Explosion in '+(ceil(hull.fuse*10)/10).toFixed(1)+' s';
   if(!hull.bailed&&!hull.exploded)press=touch?'Get out now':'E  ·  Get out now';
   write('mname',title);write('task',task);write('prompt','');
   $('usePlace').hidden=!press;if(press)write('usePlace',press);
   return;
  }
  if(a.phase==='drive'){
   title=a.parking?'Pulling over':!a.locked?'Convoy cleared':'Convoy pursuit  ·  '+cleared+' / 5';
   task=a.parking?'Braking on the shoulder':a.fireWarning||a.warning||
    (!a.locked&&ready?'Road clear':(ready?'Keep firing or pull over':ceil(300-a.metres)+' m to escape'));
   if(ready&&!a.parking&&a.locked)press=touch?'Pull over & exit':'E  ·  Pull over & exit';
   if(!a.parking&&!ready)tip=manual&&!v.gear?'Select first gear':!a.locked?'Keep driving to collect your reward':
    touch?'Hold Gas + Shoot':'W  Gas    Hold U  Fire    Y  Target';
  }else if(a.phase==='escaped'){
   title='Chase complete';task='Escaped  ·  +'+cash(place.reward);press=touch?'Next chase':'E  ·  Next chase';
  }else if(a.phase==='shoot'){
   title='Armed riders  ·  '+(a.riders-active)+' / '+a.riders;task='Stop the riders. Dodge when they aim.';
   tip=game.sidearmTarget()?(touch?'Tap Shoot':'U  Shoot     Q  Dodge'):'Face the riders within 18 m';
  }else if(a.phase==='vehicles'){
   title='Destroy the convoy  ·  '+cleared+' / 5';
   task=a.fireWarning||(a.locked?'Target locked  ·  '+a.locked.name:'Convoy down');
   if(a.locked)tip=p.reload?'Reloading…':touch?'Shoot  ·  Next target  ·  Dodge':'U  Shoot     Y  Next target     Q  Dodge';
  }else if(a.phase==='fight'){
   title='Fight the drivers  ·  '+(a.drivers.length-active)+' / '+a.drivers.length;task='Sidearm holstered · Finish the fight.';
   tip=touch?'Punch · Kick · Block · Dodge':'J  Punch   F  Kick   L  Block   Q  Dodge';
  }else if(a.phase==='secure'){
   title='Road secure';task=game.guards.length?'Hand the remaining crew to police.':'Report the cleared convoy to police.';press=touch?'Hand over':'E  ·  Hand over';
  }else{
   title='Chase complete';task='Police handover · +'+cash(place.reward);press=touch?'Next chase':'E  ·  Next chase';
  }
  write('mname',title);write('task',task);write('prompt',tip);
  $('usePlace').hidden=!press;if(press)write('usePlace',press);
  const bar=$('chaseBar');
  const track=$('chaseTrack');
  if(track.dataset)track.dataset.condition=a.phase!=='drive'||a.parking?'':hull.integrity<=25?'critical':hull.integrity<=65?'warn':'ok';
  if(a.phase==='drive'&&!a.parking){
   if(bar.style)bar.style.width=hull.integrity+'%';
  }else
  if(bar.style)bar.style.width=(a.phase==='drive'?min(1,a.metres/300)*30+cleared*6:
   index===1?30+6*cleared+6*(2-active):index===2?42+6*cleared:
   index===3?72+10*(2-active):index===4?92:100)+'%';
  write('chaseLeg',a.phase==='drive'&&!a.parking?(kind==='bike'?'Bike ':kind==='sedan'?'504 ':'4×4 ')+hull.integrity+'%':['01  Pursuit','02  Riders','03  Vehicles','04  Drivers','05  Handover','05  Paid','Escaped'][index]);
 }
 a.ticket=business.openChase(place.key,kind);a.interact=interact;
 phase('drive');pursue(0);hud();
 return {step,draw,hud,dispose:()=>{effects?.dispose();convoy.dispose();}};
}
