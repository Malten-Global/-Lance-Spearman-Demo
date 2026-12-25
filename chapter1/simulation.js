import {initialize,advance,shift,selectGear} from './transmission.js?v=053';
// Chapter 1 simulation. Metres, seconds, +Y up, heading 0 looks down -Z.
export const clamp=(n,min,max)=>Math.min(max,Math.max(n,min));
export const angle=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
export const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const {sin,cos,abs,max,min,hypot,PI}=Math;
export const missions=[
 ['Arrival at the Market','Defeat the two guards, then meet the contact.',[['Contact',-5,-9]]],
 ['The Suspicious Package','Recover two receipts from the market.',[['Receipt',-5,0],['Receipt',-29,-6]]],
 ['Taxi Stand Pursuit','Drive through three checkpoints in order.',[['Checkpoint',2,-19],['Checkpoint',24,-34],['Checkpoint',34,-4]]],
 ['Warehouse Shadows','Disable the cameras, then rescue the informant.',[['Camera',-5,28],['Camera',-27,34],['Informant',-34,20]]],
 ['The Encrypted Ledger','Collect three fragments of the ledger.',[['Fragment',5,-8],['Fragment',31,2],['Fragment',34,25]]],
 ["Kane’s Security Compound",'Disable three signal jammers.',[['Jammer',-2,-25],['Jammer',-27,-34],['Jammer',-35,-53]]],
 ['Victor Kane','Disable the relays, then defeat Victor Kane.',[['Relay',4,-22],['Relay',26,-34],['Relay',35,-47]]]
];
export const vehicles=[
 {kind:'sedan',name:'Gold 504',x:2.35,z:13.2,r:1.0,len:1.21},
 {kind:'bike',name:'Motorcycle',x:-4.55,z:13.3,r:.48,len:.70},
 {kind:'landcruiser',name:'Toyota Land Cruiser',x:-2.9,z:17.4,r:1.05,len:1.40}
];
export function makeFighter(x,z,boss=false){
 return {x,z,homeX:x,homeZ:z,y:0,vy:0,a:PI,hp:boss?7:3,max:boss?7:3,boss,aggro:false,
  mode:'idle',t:0,duration:1,cd:0,speed:0,dead:0,flash:0,walk:0};
}
function pose(o,mode,duration){o.mode=mode;o.duration=duration;o.t=0;}
const isPunch=m=>m==='punchR'||m==='punchL';
const isStrike=m=>isPunch(m)||m==='kick';
const clear=o=>!['down','dodge','hurt','windup','shoot'].includes(o.mode)&&!isStrike(o.mode);
const activeGuard=g=>g.hp>0;
const spawn=[[-.05,12.33],[-3.8,-4.1]];
const points=(a,n)=>({x:a.x+sin(a.a)*n,z:a.z-cos(a.a)*n});
const collision=(p,r,box)=>hypot(max(0,abs(p.x-box.x)-box.w/2),max(0,abs(p.z-box.z)-box.d/2))<r;
const patrol=area=>area?.kind==='town'&&!!area.us;
const chase=area=>area?.kind==='chase';
const firearmPhase=area=>patrol(area)||(chase(area)&&(area.phase==='shoot'||area.phase==='vehicles'));
// Driving fire is limited to the live World Chase convoy. The driver
// stays seated and in control of the transmission throughout the shot.
const driverFire=s=>!!(s.riding&&chase(s.area)&&s.area.phase==='drive'&&!s.area.parking&&s.area.locked);
const meleePhase=area=>!chase(area)||area.phase==='fight';
const capacity=8,range=18,recoil=.24;
// Civilians are separate from the combat roster. They also obstruct a shot.
function inPath(a,b,person){
 const x=b.x-a.x,z=b.z-a.z;
 const u=((person.x-a.x)*x+(person.z-a.z)*z)/(x*x+z*z||1);
 return u>0&&u<=1&&hypot(a.x+u*x-person.x,a.z+u*z-person.z)<.5;
}
export function newGame(blocks=[],events=()=>{}){
 const s={blocks,events,time:0,practice:false,level:0,status:'title',cam:0,camAge:0};
 const result=(type,data={})=>events({type,...data});
 const tip=(text)=>result('tip',{text});
 function start(level=0,practice=false,area=null){
  level=clamp(Math.floor(Number(level)||0),0,6);
  const p=Object.assign(makeFighter(-.8,14),{a:0,hp:100,max:100,combo:0,lastPunch:-5,dodgeReady:0,block:false,next:null});
  if(patrol(area)||chase(area))Object.assign(p,{armed:firearmPhase(area),ammo:capacity,reload:0,shot:0});
  Object.assign(s,{level,practice,area,blocks:area?.blocks||blocks,status:'playing',hero:p,cam:0,camAge:0,time:0,riding:null,progress:0,combo:0,chain:0,
   cars:vehicles.map(v=>({...v,a:0,speed:0,steer:0,braking:false})),targets:[],guards:[],boss:false,impact:0,flash:0});
  for(const car of s.cars)initialize(car);
  if(area){result('start');return s;}
  if(!practice)s.targets=missions[level][2].map(([label,x,z])=>({label,x,z,done:false}));
  const enemies=practice||!level?spawn:level===2?[]:level===1?[[1,5],[-20,-2]]:
   level===3?[[-3,22],[-21,36],[-34,15]]:
   level===4?[[2,2],[23,2],[34,18]]:
   level===5?[[-1,-18],[-21,-37],[-31,-46],[-38,-52]]:
    [[2,-16],[18,-33],[32,-39],[39,-48]];
  s.guards=enemies.map(([x,z])=>makeFighter(x,z));
  result('start');return s;
 }
 function free(x,z,r,ignore=null){
  const limit=s.area?.bounds||73;
  if(abs(x)>limit-r||abs(z)>limit-r||s.blocks.some(b=>collision({x,z},r,b)))return false;
  for(const car of s.cars){
   if(car===ignore)continue;
   const dx=x-car.x,dz=z-car.z;
   const span=clamp(dx*sin(car.a)-dz*cos(car.a),-car.len,car.len);
   if(hypot(dx-span*sin(car.a),dz+span*cos(car.a))<r+car.r)return false;
  }
  return true;
 }
 function sight(a,b,ignore=null){
  const steps=Math.ceil(dist(a,b)*3);
  for(let i=1;i<steps;i++){
   const u=i/steps;
   if(!free(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u,.04,ignore))return false;
  }return true;
 }
 function move(o,dx,dz,r=.35){
  const limit=(s.area?.bounds||73)-1;
  const x=clamp(o.x+dx,-limit,limit),z=clamp(o.z+dz,-limit,limit);
  if(free(x,o.z,r))o.x=x;
  if(free(o.x,z,r))o.z=z;
 }
 function nearCar(which){
  if(chase(s.area))return;
  const p=s.hero;
  return s.cars.filter(v=>(!which||v.kind===which)&&dist(v,p)<4.75&&sight(p,v,v))
   .sort((a,b)=>dist(a,p)-dist(b,p))[0];
 }
 function drive(which){
  const p=s.hero,v=s.riding;
  if(v){
   if(abs(v.speed)>2.5)return tip('Slow down with Space to get out.');
   for(const offset of [PI/2,-PI/2,PI,0,PI*.75,-PI*.75]){
    const d=v.r+(abs(offset)===PI/2?.78:v.len+.85);
    const x=v.x+sin(v.a+offset)*d,z=v.z-cos(v.a+offset)*d;
    if(free(x,z,.45)&&!s.guards.some(g=>g.hp&&dist({x,z},g)<1)){
     Object.assign(p,{x,z,a:v.a,speed:0,block:false});pose(p,'idle',1);
     v.speed=v.steer=0;v.braking=false;initialize(v);s.riding=null;s.cam=v.a;result('ride');return;
    }
   }
   return tip('Move to an open spot to get out.');
  }
  if(p.y>0||p.vy>0||!clear(p))return tip('Finish your move first.');
  const car=nearCar(which);if(!car)return tip(which==='landcruiser'?'Move closer to the Land Cruiser or use Travel & jobs.':which==='bike'?'Get closer to the motorcycle.':'Move closer to a vehicle.');
  initialize(car);s.riding=car;s.cam=car.a;s.camAge=2;p.block=false;p.next=null;p.speed=0;pose(p,'idle',1);result('ride');
 }
 function complete(){
  s.status=s.level===6?'victory':'complete';result('complete');
 }
 function collect(t){
  t.done=true;s.progress++;result('collect',{target:t});
  if(s.progress===s.targets.length){
   if(s.level!==6)return complete();
   const boss=makeFighter(33,-54,true);s.guards.push(boss);s.boss=true;
   result('boss');tip('Relays down. Find Victor Kane and defeat him on foot.');
  }else tip(t.label+' secured   •   '+s.progress+' / '+s.targets.length);
 }
 function interact(){
  // The pursuit owns both the controlled roadside exit and the final handover.
  if(chase(s.area))return s.area.interact?.();
  if(s.riding)return drive();
  if(s.area&&s.area.interact?.())return;
  if(s.area)return nearCar()?drive():tip('Use T for routes and jobs.');
  const p=s.hero;
  if(s.practice){if(nearCar())return drive();return tip('Use R to reset the practice area.');}
  if(s.level===2)return nearCar()?drive():tip('Get in a vehicle and follow the gold checkpoints.');
  const t=s.targets.filter(t=>!t.done&&dist(p,t)<2.65).sort((a,b)=>dist(p,a)-dist(p,b))[0];
  if(!t)return nearCar()?drive():tip('Move closer to a gold marker.');
  if(!sight(p,t))return tip('Move around the obstacle.');
  if(!s.level&&s.guards.some(activeGuard))return tip('Defeat both guards before meeting the contact.');
  if(t.label==='Informant'&&s.progress<2)return tip('Disable both cameras first.');
  collect(t);
 }
 function target(reach=2.4){
  const p=s.hero;
  return s.guards.filter(g=>g.hp>0&&dist(p,g)<=reach&&sight(p,g))
    .sort((a,b)=>dist(a,p)-dist(b,p))[0];
 }
 function clearLane(a,b){
  return sight(a,b)&&!s.guards.some(g=>g.victim&&inPath(a,b,g.victim));
 }
 function equipSidearm(enabled){
  const p=s.hero;
  if(!p||!chase(s.area))return false;
  p.armed=!!enabled&&firearmPhase(s.area)&&!s.riding;
  if(!p.armed){
   p.reload=p.shot=0;
   if(p.mode==='shoot')pose(p,'idle',1);
  }
  return p.armed;
 }
 // Only active suspects in front of the camera are eligible for aim assist.
 function sidearmTarget(){
  const p=s.hero;
  if(!firearmPhase(s.area)||!p.armed||s.riding||s.status!=='playing'||!p.hp)return null;
  if(s.area.phase==='vehicles')return s.area.locked||null;
  let chosen=null,nearest=range;
  for(const g of s.guards){
   if(g.hp<=0||g.mode==='down'||!(g.armed||(patrol(s.area)&&g.disarmed)))continue;
   const d=dist(p,g);
   if(d>nearest||abs(turn(s.cam,angle(p,g)))>PI*.31||!clearLane(p,g))continue;
   chosen=g;nearest=d;
  }
  return chosen;
 }
 function reload(p){
  if(p.reload||p.ammo>=capacity)return;
  p.reload=1.25;
  result('reload');
 }
 function shoot(p){
  if(p.cd>0||p.reload||!clear(p))return;
  if(p.block)return tip('Release block to use the sidearm.');
  if(!p.ammo)return reload(p);
  const g=sidearmTarget();
  if(!g&&s.area.phase==='vehicles')return;
  if(!g)return tip('Face an active suspect within 18 m. Keep civilians clear.');
  p.a=angle(p,g);p.ammo--;p.cd=.38;p.shot=recoil;p.next=null;p.combo=0;
  pose(p,'shoot',recoil);
  if(s.area.phase==='vehicles'){
   s.area.hitVehicle(g);
   if(!p.ammo&&s.area.locked)reload(p);
   return;
  }
  const damage=chase(s.area)?g.hp:min(2,g.hp);
  g.hp-=damage;g.armed=false;g.disarmed=true;g.engaged=g.aggro=true;
  g.flash=.18;g.cd=.8;g.speed=0;g.knock=p.a;g.force=g.hp?0:1.3;g.shot=0;
  pose(g,g.hp?'hurt':'down',g.hp?.31:.65);
  s.impact=.1;
  result('shot',{shooter:p,target:g,guard:g,enemy:false,damage});
  if(!p.ammo)reload(p);
 }
 function strike(kind){
  const p=s.hero,kick=kind==='kick';
  const enemy=target(kick?2.7:2.36);
  if(enemy)p.a=angle(p,enemy);else p.a=s.cam;
  const left=!kick&&s.time-p.lastPunch<.85&&p.combo===1;
  p.combo=kick?0:left?2:1;p.lastPunch=s.time;p.cd=kick?.75:.35;p.hit=false;
  pose(p,kick?'kick':left?'punchL':'punchR',kick?.56:.32);
  // Step into range as the strike winds up, keeping the hand or foot at the point of impact.
  p.advance=enemy?max(0,dist(p,enemy)-(kick?1.9:1.84)):0;
  p.advanceSpeed=p.advance/(p.duration*.42);
  result('attack',{kind:p.mode});
 }
 function action(key){
  if(s.status!=='playing')return;
  const p=s.hero;
  if(key==='restart')return start(s.level,s.practice,s.area);
  if(key==='center'){s.cam=(s.riding||p).a;s.camAge=3;return;}
  if(key==='shiftUp'||key==='shiftDown'||/^gear(?:[0-5]|-1)$/.test(key)){
   const v=s.riding;if(!v?.manual)return;
   const message=key.startsWith('gear')?selectGear(v,Number(key.slice(4))):shift(v,key==='shiftUp'?1:-1);
   if(message)tip(message);else result('shift',{gear:v.gear});
   return;
  }
  if(key==='drive'||key==='bike'||key==='landcruiser'){
   if(chase(s.area))return key==='drive'&&s.riding?interact():undefined;
   return drive(key==='drive'?undefined:key);
  }
  if(key==='interact')return interact();
  if(driverFire(s)&&p.hp>0){
   if(key==='cycle')return s.area.cycle();
   if(key==='reload')return reload(p);
   if(key==='shoot'){
    if(p.cd>0||p.reload)return;
    if(!p.ammo)return reload(p);
    p.ammo--;p.cd=.48;p.shot=.32;
    s.area.hitVehicle(s.area.locked);
    if(!p.ammo&&s.area.locked)reload(p);
    return;
   }
  }
  if(key==='cycle'&&chase(s.area)&&s.area.phase==='vehicles'&&p.armed&&!s.riding&&p.hp>0)return s.area.cycle();
  if(s.riding||p.hp<=0||p.y>0||p.vy>0||p.mode==='hurt'||p.mode==='dodge')return;
  if(firearmPhase(s.area)&&p.armed){
   if(key==='shoot')return shoot(p);
   if(key==='reload'&&clear(p))return reload(p);
  }
  if(key==='punch'||key==='kick'){
   if(!meleePhase(s.area))return tip('Use the sidearm against armed bandits.');
   if(p.block)return tip('Release block to strike.');
   if(p.cd>.0001){if(p.cd<.16)p.next=key;return;}
   strike(key);
  }else if(key==='jump'&&clear(p)&&!p.block){p.next=null;p.vy=6.9;pose(p,'jump',.75);}
  else if(key==='dodge'&&p.cd<=0&&s.time>=p.dodgeReady){
   p.block=false;p.next=null;p.combo=0;p.dodgeReady=s.time+1.1;
   p.evade=p.speed>.2?p.moveDir:p.a+PI;pose(p,'dodge',.38);result('evade');
  }
 }
 function hit(){
  const p=s.hero,kick=p.mode==='kick',g=target(kick?2.7:2.36);
  p.hit=true;
  if(!meleePhase(s.area)||!g||abs(turn(p.a,angle(p,g)))>1.35)return;
  const damage=kick?2:1;g.hp=max(0,g.hp-damage);g.aggro=true;g.flash=.18;
  if(patrol(s.area)&&g.armed){
   g.engaged=true;g.shot=0;
   if(!g.hp){g.armed=false;g.disarmed=true;}
  }
  g.cd=g.boss?.45:.68;g.speed=0;g.knock=p.a;g.force=kick?3.0:1.2;
  pose(g,g.hp?'hurt':'down',g.hp?.31:.65);
  s.combo=s.chain>0?s.combo+1:1;s.chain=1.3;s.impact=kick?.16:.1;
  result('hit',{guard:g,damage,combo:s.combo,kind:p.mode});
  if(g.boss&&!g.hp&&!patrol(s.area)&&!chase(s.area))return complete();
  if(!g.hp&&!s.area&&!s.practice&&s.level===0&&!s.guards.some(activeGuard))tip('Area clear. Meet the contact at the gold marker.');
 }
 function hurt(g){
  const p=s.hero;
  if(dist(g,p)>2.1||!sight(g,p)||s.riding||p.mode==='dodge'||p.y>.75||p.mode==='hurt')return;
  const blocked=p.block&&abs(turn(p.a,angle(p,g)))<1.4,damage=blocked?4:g.boss?20:15;
  p.hp=max(s.practice?1:0,p.hp-damage);s.flash=blocked?.06:.24;
  if(!blocked){
   pose(p,'hurt',.27);p.next=null;s.combo=0;
   move(p,sin(g.a)*.22,-cos(g.a)*.22);
  }
  result('hurt',{blocked,damage});
  if(!p.hp){pose(p,'down',.65);s.status='down';result('down');}
 }
 function tickWeapon(p,dt){
  p.cd=max(0,p.cd-dt);
  if(p.armed||chase(s.area)){
   p.shot=max(0,p.shot-dt);
   if(p.reload>0){
    p.reload=max(0,p.reload-dt);
    if(!p.reload)p.ammo=capacity;
   }
  }
 }
 function tickHero(dt,c){
  const p=s.hero;
  p.t+=dt;tickWeapon(p,dt);
  if(p.mode==='shoot'&&p.t>=p.duration)pose(p,'idle',1);
  if(p.mode==='dodge'){
   const k=dt*8.7*(1-.65*p.t/p.duration);
   move(p,sin(p.evade)*k,-cos(p.evade)*k);
   if(p.t>=p.duration)pose(p,'idle',1);
   return;
  }
  if(isStrike(p.mode)){
   if(!p.hit&&p.advance>0){
    const step=min(p.advance,p.advanceSpeed*dt);
    move(p,sin(p.a)*step,-cos(p.a)*step);p.advance-=step;
   }
   if(!p.hit&&p.t>=p.duration*.42)hit();
   if(p.t>=p.duration)pose(p,'idle',1);
  }
  if(p.mode==='hurt'&&p.t>=p.duration)pose(p,'idle',1);
  if(p.next&&!p.cd){const k=p.next;p.next=null;if(meleePhase(s.area)&&!c.block&&clear(p)&&!p.y&&!p.vy)strike(k);}
  if(p.vy||p.y>0){p.vy-=18*dt;p.y=max(0,p.y+p.vy*dt);if(!p.y){p.vy=0;pose(p,'idle',1);result('land');}}
  p.block=!!c.block&&clear(p)&&p.y===0&&p.cd===0;
  const amount=min(1,hypot(c.x,c.y)),dir=Math.atan2(c.x,c.y)+s.cam;
  p.speed=amount*(p.block?2.15:isStrike(p.mode)?1.15:p.mode==='hurt'?0:c.sprint?8.4:4.7);
  if(p.speed>0){
   p.moveDir=dir;
   move(p,sin(dir)*dt*p.speed,-cos(dir)*dt*p.speed);
   if(!p.block&&clear(p))p.a+=turn(p.a,dir)*min(1,dt*18);
  }
  if(clear(p)&&p.y===0){
   if(p.block){const g=target(3.7);p.a=g?angle(p,g):s.cam;}
   p.mode=p.block?'block':p.speed>.15?(p.speed>5?'run':'walk'):'idle';
  }
 }
 function rangedGuard(g,d){
  const p=s.hero;
  if(g.mode==='shoot'){
   if(g.t<g.duration)return true;
   pose(g,'idle',1);
  }
  const exposed=!s.riding&&d<=14&&sight(g,p);
  if(!g.engaged&&g.victim&&!exposed){
   g.a=angle(g,g.victim);g.speed=0;
   if(g.mode!=='assault')pose(g,'assault',1.15);
   if(g.t>=g.duration)g.t%=g.duration;
   return true;
  }
  if(exposed){
   g.engaged=g.aggro=true;
   if(g.mode==='assault')pose(g,'idle',1);
  }
  if(g.mode==='aim'){
   if(s.riding||d>16||!clearLane(g,p)){
    pose(g,'idle',1);g.cd=.5;return true;
   }
   // Lock the aim for the last part of the telegraph, allowing a sidestep.
   if(g.t<g.duration-.5)g.a=angle(g,p);
   if(g.t<g.duration)return true;
   pose(g,'shoot',recoil);g.shot=recoil;g.cd=g.boss?1.6:2.15;
   const avoided=p.mode==='dodge'||p.mode==='hurt'||p.y>.75||
    p.dodgeReady>s.time+.5||abs(turn(g.a,angle(g,p)))>Math.atan2(.75,d);
   const damage=avoided?0:min(p.hp-1,g.boss?12:8);
   if(damage){
    p.hp-=damage;p.next=null;p.shot=0;p.block=false;s.flash=.17;s.combo=0;pose(p,'hurt',.22);
   }
   result('shot',{shooter:g,target:p,guard:g,enemy:true,damage});
   return true;
  }
  if(exposed&&d>2.35&&clearLane(g,p)){
   g.a=angle(g,p);g.speed=0;
   if(!g.cd)pose(g,'aim',g.boss?1.15:1.45);
   return true;
  }
  return false;
 }
 function tickGuard(g,dt){
  const p=s.hero;
  g.t+=dt;g.cd=max(0,g.cd-dt);g.flash=max(0,g.flash-dt);
  if(g.shot)g.shot=max(0,g.shot-dt);
  if(g.mode==='hurt'||g.mode==='down'){
   if(g.t<.25)move(g,sin(g.knock)*g.force*dt,-cos(g.knock)*g.force*dt);
   if(!g.hp){g.dead+=dt;
    if(s.practice&&g.dead>3.2&&dist(p,{x:g.homeX,z:g.homeZ})>1&&free(g.homeX,g.homeZ,.36)){
     Object.assign(g,makeFighter(g.homeX,g.homeZ));
    }return;
   }
   if(g.t<g.duration)return;pose(g,'idle',1);
  }
  const d=dist(g,p);
  if(g.mode==='windup'){
   if(g.t>=g.duration){
    pose(g,'punchR',.34);g.cd=g.boss?1.05:1.55;
    if(!s.riding&&d<4)result('guardSwing',{guard:g});
   }
   return;
  }
  if(g.mode==='punchR'){
   if(g.t>=g.duration*.42&&!g.hit){g.hit=true;hurt(g);}
   if(g.t<g.duration)return;pose(g,'idle',1);
  }
  if(firearmPhase(s.area)&&g.armed&&rangedGuard(g,d))return;
  const rushing=chase(s.area)&&s.area.phase==='fight';
  if(!s.riding&&(rushing||g.aggro||d<(s.practice?1.42:g.boss?10:7))&&d<(patrol(s.area)&&g.disarmed?22:16)&&sight(g,p)){
   g.a=angle(g,p);
   const waiting=!chase(s.area)&&(s.practice||s.level===0)&&g===s.guards[0]&&!g.aggro&&d>1.47&&dist(p,{x:-.8,z:14})<.45;
   if(!waiting)g.aggro=true;
   if(d<1.74&&!g.cd&&!waiting){g.speed=0;g.hit=false;pose(g,'windup',g.boss?.36:.56);return;}
   g.speed=d>1.53&&!waiting?(g.boss?3.8:2.65):0;
  }else{
   g.aggro=false;
   const point={x:g.homeX,z:g.homeZ};
   if(dist(g,point)>.25){g.a=angle(g,point);g.speed=1.6;}
   else{g.speed=0;g.a=angle(g,p);}
  }
  if(g.speed){move(g,sin(g.a)*dt*g.speed,-cos(g.a)*dt*g.speed);g.mode='walk';}
  else g.mode='idle';
  for(const o of [p,...s.guards]){
   if(o===g||!o.hp||o===p&&s.riding)continue;
   const d=dist(g,o);if(d<.94){
    const a=angle(o,g);move(g,sin(a)*(.94-d),-cos(a)*(.94-d));
   }
  }
 }
 function tickCar(v,dt,c){
  const bike=v.kind==='bike';
  advance(v,dt,c,s.area?.kind==='road'||chase(s.area));
  v.steer+=(c.x-v.steer)*min(1,dt*8);
  const sign=Math.sign(v.speed);
  const a=v.a+v.steer*dt*(bike?2.1:v.manual?1.42:1.65)*clamp(v.speed/4,-1,1)*(c.jump?1.5:1);
  const x=v.x+sin(a)*v.speed*dt,z=v.z-cos(a)*v.speed*dt;
  const test={x,z,a};
  if([-v.len,0,v.len].every(i=>{const b=points(test,i);return free(b.x,b.z,v.r,v);})){
   Object.assign(v,test);
  }else{
   if(abs(v.speed)>5){s.impact=.12;result('collision',{speed:abs(v.speed)});tip('Obstacle ahead. Reverse or steer away.');}
   v.speed=-sign*.15;
  }
  if(s.camAge>1.6)s.cam+=turn(s.cam,v.a)*min(1,dt*4.8);
  Object.assign(s.hero,{x:v.x,z:v.z,a:v.a});
  for(const g of s.guards){
   if(!g.hp)continue;
   const n=points(v,clamp((g.x-v.x)*sin(v.a)-(g.z-v.z)*cos(v.a),-v.len,v.len));
   if(dist(g,n)<v.r+.5){const side=turn(v.a,angle(v,g))>=0?1:-1;
    const pos=points({...n,a:v.a+side*PI/2},v.r+.51);if(free(pos.x,pos.z,.34))Object.assign(g,pos);
   }
  }
  if(s.level===2&&!s.practice){const t=s.targets[s.progress];if(t&&dist(v,t)<4)collect(t);}
 }
 function step(dt,c){
  if(s.status!=='playing')return;
  s.time+=dt;s.camAge+=dt;s.impact=max(0,s.impact-dt);s.chain=max(0,s.chain-dt);s.flash=max(0,s.flash-dt);
  if(s.riding){
   if(chase(s.area)){
    tickWeapon(s.hero,dt);
    if(c.shoot&&driverFire(s))action('shoot');
   }
   tickCar(s.riding,dt,c);
  }else tickHero(dt,c);
  for(const g of s.guards){if(s.status!=='playing')break;tickGuard(g,dt);}
 }
 Object.assign(s,{start,action,step,free,sight,nearCar,target,sidearmTarget,equipSidearm});
 return s;
}
