// Metres, seconds and radians. World north is -Z. See tests/aviation.mjs.
const {sin,cos,atan2,hypot,abs,min,max,PI}=Math;
export const clamp=(x,a,b)=>min(b,max(a,x));
const move=(x,y,d)=>x+clamp(y-x,-d,d);
const angle=a=>atan2(sin(a),cos(a));
export const modes=['Pilot assist','Gunner view','Auto gunner'];
export const padX=k=>k==='heli'?56:0;
export const padZ=k=>k==='heli'?310:145;
const floorSpeed=26;

export function sortie(kind,from,to,emit=()=>{}){
 const heli=kind==='heli',local=from.key===to.key;
 const s={
  kind,heli,from,to,place:from,local,phase:'ready',time:0,airtime:0,auto:false,assisted:false,
  x:padX(kind),y:0,z:heli?310:315,speed:0,vertical:0,heading:0,bank:0,pitch:0,rpm:0,
  heat:0,locked:false,shots:0,mode:0,target:0,firing:false,gunYaw:0,gunPitch:0,score:0,
  obstacles:[],drones:[],view:0,reason:'',notice:'',ttl:0,fade:0,distance:0,elapsed:0
 };
 let delay=0,cooldown=0,burst=0,landing=false,arrival=false;
 const alert=(t,seconds=2.4)=>{s.notice=t;s.ttl=seconds;};
 function patrol(){
  s.drones=heli?[[-19,29,134],[99,49,60],[5,42,-28],[99,64,-107],[45,72,-185]].map(([x,y,z],id)=>({
   x,y,z,bx:x,by:y,bz:z,id,hp:6,hit:0
  })):[];
  s.target=0;
 }
 patrol();
 const aim=d=>{
  const dx=d.x-s.x,dz=d.z-s.z,dy=d.y-s.y-1,r=hypot(dx,dz);
  return {yaw:angle(atan2(dx,-dz)-s.heading),pitch:atan2(dy,r),range:hypot(r,dy)};
 };
 const visible=d=>{
  const a=aim(d);
  return d.hp>0&&abs(a.yaw)<1.22&&a.pitch>-.97&&a.pitch<.73&&a.range<400;
 };
 function select(next=0){
  const list=s.drones.filter(visible);
  if(!list.length){s.target=-1;return;}
  let i=list.findIndex(d=>d.id===s.target);
  if(i<0)i=0;else i=(i+next)%list.length;
  s.target=list[i].id;
  if(s.mode===1&&next){const a=aim(list[i]);s.gunYaw=a.yaw;s.gunPitch=a.pitch;}
 }
 function shoot(dt,c){
  s.firing=false;
  if(!heli)return;
  for(const d of s.drones){
   d.x=d.bx+24*sin(s.time*.61+d.id);d.y=d.by+5*sin(s.time*.96+d.id*2);
   d.z=d.bz+14*cos(s.time*.42+d.id);d.hit=max(0,d.hit-dt);
  }
  const manual=s.mode===1;
  select();
  const target=s.drones[s.target],a=target&&aim(target);
  if(manual){
   s.gunYaw=clamp(s.gunYaw+c.aimX*dt*1.22,-1.32,1.32);
   s.gunPitch=clamp(s.gunPitch+c.aimY*dt*.93,-1,.76);
  }else{
   s.gunYaw=move(s.gunYaw,a?.yaw||0,dt*3.6);
   s.gunPitch=move(s.gunPitch,a?.pitch||0,dt*3.6);
  }
  cooldown=max(0,cooldown-dt);burst=max(0,burst-dt);
  const aligned=a&&hypot(s.gunYaw-a.yaw,s.gunPitch-a.pitch)<.04;
  const trigger=(c.fire||(s.mode===2&&aligned))&&s.y>3&&!s.locked&&!s.autoLand;
  s.heat=max(0,s.heat-dt*(trigger?.056:.37));
  if(s.heat<.22)s.locked=false;
  if(trigger&&cooldown<=0){
   cooldown=.098;burst=.072;s.shots++;s.heat=min(1,s.heat+.052);
   if(s.heat>=1)s.locked=true;
   let nearest=null,range=401;
   for(const d of s.drones){
    if(!visible(d))continue;
    const b=aim(d);
    if(hypot(angle(b.yaw-s.gunYaw)*cos(b.pitch),b.pitch-s.gunPitch)<.015+3.8/b.range&&b.range<range){
     nearest=d;range=b.range;
    }
   }
   emit('shot',nearest);
   if(nearest){
    nearest.hit=.16;
    if(--nearest.hp<=0){
     s.score++;emit('burst',nearest);
     if(s.drones.every(d=>!d.hp))alert('Airspace clear  /  Five drones down');
    }
   }
  }
  s.firing=burst>0;
 }
 function end(phase,reason){
  s.phase=phase;s.reason=reason;s.firing=false;s.auto=false;s.mode=0;
  s.speed=0;s.vertical=0;s.bank=0;s.pitch=0;s.ttl=0;
  emit(phase);
 }
 function transition(){
  s.phase='crossing';s.mode=0;delay=0;s.firing=false;s.ttl=0;
 }
 function approach(){
  if(arrival)s.place=to;
  s.phase='approach';s.heading=s.pitch=s.bank=s.vertical=0;s.mode=0;
  s.x=padX(kind);s.z=heli?715:1020;s.y=heli?48:68;
  s.speed=heli?36:49;s.autoLand=s.auto;s.firing=false;
  s.drones=[];emit('approach',s.place);
  alert(s.auto?'Final approach  /  Landing assist':'Final approach  /  E for landing assist',3);
 }
 function assist(){
  if(s.phase==='crossing'||['landed','crash'].includes(s.phase))return;
  if(s.mode===1)s.mode=0;
  if(s.auto){s.auto=s.autoLand=false;alert('Manual control');return;}
  if(s.phase==='approach'||s.airtime>1.2&&s.local){
   s.auto=s.autoLand=true;s.assisted=true;arrival=s.phase==='approach'&&arrival;
   transition();return;
  }
  s.auto=s.assisted=true;alert('Flight assist on  /  E for manual control',2);
 }
 function action(key){
  if(['crash','landed','crossing'].includes(s.phase))return;
  if(key==='assist')assist();
  if(key==='camera'){
   if(s.mode===1)s.mode=0;
   else s.view=(s.view+1)%4;
  }
  if(key==='seat'){s.view=s.mode===1||s.view!==1?1:0;if(s.mode===1)s.mode=0;}
  if(!heli)return;
  if(key==='mode'){
   s.mode=(s.mode+1)%modes.length;
   if(s.mode===1)s.auto=s.autoLand=false;
   alert(modes[s.mode]+(s.mode===1?'  /  Hover hold':''));
  }
  if(key==='target')select(1);
 }
 function step(dt,input={}){
  const c={thrust:0,turn:0,lift:0,aimX:0,aimY:0,fire:false,...input};
  s.ttl=max(0,s.ttl-dt);s.time+=dt;s.fade=max(0,s.fade-dt*2.2);
  if(s.phase==='landed'||s.phase==='crash'){s.rpm=max(0,s.rpm-dt*.6);return;}
  s.elapsed+=dt;
  if(s.phase==='crossing'){
   delay+=dt;s.fade=min(1,delay*2.2);
   if(delay>=1.15)approach();
   return;
  }
  const inbound=s.phase==='approach',turret=heli&&s.mode===1;
  let turn=c.turn,lift=c.lift,gas=c.thrust;
  if(s.auto){
   const desired=atan2(padX(kind)-s.x,max(90,s.z+650));
   turn=clamp(angle(desired-s.heading)*2.2,-1,1);
   gas=1;lift=0;
   if(!inbound&&s.y>20&&s.local){
    s.auto=false;alert(heli?'Hover ready  /  E to land':'Free flight  /  E to return',3);
   }
  }
  if(turret){
   // Changing seats on the pad must never start a flight by itself.
   const hover=s.phase!=='ready'||gas>0;
   turn=gas=0;
   lift=hover&&s.y<8?clamp((8-s.y)*.13,0,.7):0;
  }
  if(s.phase==='ready'&&(gas>0||heli&&lift>0))s.phase='depart';
  const targetRPM=s.phase==='ready'?.17:heli?.91+.09*abs(lift):.36+.64*clamp(s.speed/51+gas*.23,0,1);
  s.rpm=move(s.rpm,targetRPM,dt*1.1);
  const onGround=s.y<.01;
  if(heli){
   let desired=turret?0:gas>0?44*gas:gas*15;
   if(s.auto&&inbound)desired=clamp((s.z-310)*.43,0,38);
   s.speed=move(s.speed,onGround?0:desired,dt*(turret?19:12));
  }else{
   const throttle=gas>0?62*gas:gas<0?0:s.speed;
   const desired=s.auto&&inbound?clamp(29+max(0,s.z-355)*.04,29,49):throttle;
   s.speed=move(s.speed,onGround&&landing?0:desired,dt*(gas<0||landing?10:7.2));
  }
  const yawRate=heli?1.34:onGround?min(.44,s.speed*.035):.54;
  s.heading=angle(s.heading+turn*yawRate*dt);
  s.bank=move(s.bank,onGround?0:-turn*(heli?.28:.59),dt*1.32);
  let vertical=0;
  if(heli){
   if(s.rpm>.62)vertical=lift?lift*13:gas>0&&s.y<23&&!inbound?min(9,(23-s.y)*1.45):0;
  }else if(!landing){
   if(s.speed>=floorSpeed){
    vertical=lift?lift*14:!inbound&&s.y<48?min(8.6,(48-s.y)*1.3):0;
   }else if(!onGround)vertical=-clamp((floorSpeed-s.speed)*.66,1.5,16);
  }
  if(s.auto&&inbound){
   const distance=max(0,s.z-padZ(kind)),desired=heli?distance*.116:distance*.078;
   vertical=clamp((desired-s.y)*2.4-(heli?.116:.078)*s.speed,heli?-6:-5,1);
   if(distance<8)vertical=heli?-.96:-1.55;
  }
  if(!s.auto&&s.y<11&&abs(s.speed)<(heli?12:41)&&s.speed>=(heli?-12:26))vertical=max(-4.2,vertical);
  if(s.y>=420)vertical=min(vertical,0);
  s.vertical=move(s.vertical,vertical,dt*(heli?17:12));
  s.pitch=move(s.pitch,heli?-s.speed*.0048:clamp(s.vertical*.021,-.25,.27),dt*.66);
  const before=s.y;
  s.x+=sin(s.heading)*s.speed*dt;s.z-=cos(s.heading)*s.speed*dt;
  s.y=clamp(s.y+s.vertical*dt,0,420);s.distance+=abs(s.speed)*dt;
  if(s.y>0){s.airtime+=dt;landing=false;}
  if(s.y>=420)s.vertical=min(0,s.vertical);
  const runway=abs(s.x)<21&&abs(s.z)<390;
  const pad=hypot(s.x-56,s.z-310)<16;
  if(!heli&&s.y===0&&!runway&&s.speed>6)return end('crash','Runway excursion. Stay between the white lines.');
  for(const b of s.obstacles){
   if(s.y<b.h&&abs(s.x-b.x)<b.w/2+2&&abs(s.z-b.z)<b.d/2+2)
    return end('crash','Clipped an obstacle. Gain height over the runway first.');
  }
  if(s.y===0){
   if(before>0&&s.airtime>.35){
    if(s.vertical< -6.5||abs(s.bank)>.38||abs(s.speed)>(heli?12:41))
     return end('crash','Hard landing. Slow down and use E for landing assist.');
    if(!heli&&!runway)return end('crash','Land between the runway markings.');
    landing=true;s.mode=0;emit('touchdown');
   }
   s.vertical=0;
   if(landing&&abs(s.speed)<.85){
    const valid=arrival&&(pad||runway);
    if(arrival&&!valid){
     landing=false;alert('Land at the airfield to complete the route  /  E to line up');
    }else return end('landed',valid?'route':'local');
   }
  }
  if(!s.auto&&s.phase==='approach'&&s.z< -420&&s.y>0){
   alert('Runway behind you  /  E to line up again'); 
  }
  if(!inbound&&s.y>4&&s.phase==='depart')s.phase='flight';
  if(!inbound&&!local&&s.y>=12&&s.distance>=850){arrival=true;transition();return;}
  if(hypot(s.x,s.z)>1930){
   if(!inbound&&!local){arrival=true;}
   s.auto=s.autoLand=s.assisted=true;transition();return;
  }
  if(s.phase==='flight'&&s.local&&s.y>=12&&!heli&&s.speed<floorSpeed)alert('Low speed  /  Hold W to recover',1);
  shoot(dt,c);
 }
 return {s,step,action};
}
