import {insideCabin,flightClock,CABIN_START,CABIN_SECONDS,FLIGHT_SECONDS} from '../chapter1/flight-timing.js?v=052';
// Only play the recorded foley shipped with the game. No live audio service.
const names = ['swish','jab','cross','sweep','kick','block','fall','scuff',
 'door','stand','sedan','bike','power','rumble','tires','brake','bump',
 'jet','cabin','chime','wheels','ice','sidearm','reload','rotor','blast','garden','steps','linen','night','splash','shower'];
const unit=n=>Math.max(0,Math.min(1,n));

// The tachometer, road physics and engine loops share one gearbox.
export function motorMix(v,throttle){
 const bike=v.kind==='bike',suv=v.kind==='landcruiser',speed=Math.abs(v.speed);
 const gas=v.braking?0:Math.abs(throttle);
 const rpm=unit((v.rpm-v.idleRPM)/(v.redline-v.idleRPM));
 const blend=unit(rpm*1.45+gas*.12);
 const load=(.75+.25*gas)*(v.shiftTime>0?.65:1);
 return {
  gear:v.gear,
  idle:{rate:(suv?.82:1)+rpm*(bike?.59:suv?.83:1.2),gain:(bike?.37:.34)*(1-.90*blend)},
  rev:{rate:bike?.69+rpm*.92:suv?.46+rpm*.71:.52+rpm*.84,gain:(bike?.56:.48)*blend*load},
  road:{rate:.74+speed*.024,gain:unit(speed/20)*(bike?.127:.106)}
 };
}

export function createSound(game,button){
 const Audio=window.AudioContext||window.webkitAudioContext;
 let ctx,master,bus,unavailable=!Audio,enabled=true,active=false;
 let residence=null;
 let flight=null,pursuers=null,motor=null,braked=false,brakeTime=-5,epoch=0;
 const buffers=new Map(), loading=new Map(), missing=new Set(), playing=new Set();
 try{enabled=localStorage.getItem('lance-sfx')!=='off';}catch{}
 function display(){
  const locked=enabled&&game.status==='playing'&&(!ctx||ctx.state!=='running');
  const state=unavailable?'error':!enabled?'muted':locked?'locked':
   missing.size?'partial':buffers.size===names.length?'ready':'loading';
  const message=unavailable?'Sound unavailable':!enabled?'Unmute sound (M)':
   locked?'Enable sound (M)':missing.size?'Mute sound (M) · Some effects unavailable':'Mute sound (M)';
  button.dataset.state=state;
  button.title=message;button.setAttribute('aria-label',message);
  button.setAttribute('aria-pressed',String(enabled&&!unavailable));
  button.disabled=unavailable;
 }
 // Warm the small WAV downloads from the title. Unlock playback only on interaction.
 function fetchClip(name){
  const url=new URL('../chapter1/audio/'+name+'.wav',import.meta.url);
  const data=fetch(url).then(r=>{
   if(!r.ok)throw Error('Missing clip');
   return r.arrayBuffer();
  }).catch(()=>{missing.add(name);display();return null;});
  loading.set(name,data);
 }
 function decode(name){
  const data=loading.get(name);
  if(!data)return;
  loading.delete(name);
  data.then(bytes=>bytes&&ctx.decodeAudioData(bytes)).then(buf=>{
   if(buf){buffers.set(name,buf);missing.delete(name);}
   display();
  }).catch(()=>{missing.add(name);display();});
 }
 const running=()=>['playing','flying'].includes(game.status)&&!document.hidden;
 function mix(){
  const on=enabled&&running();
  if(!master||active===on)return;
  active=on;
  master.gain.setTargetAtTime(on?.92:0,ctx.currentTime,.012);
 }
 function unlock(){
  if(unavailable||!enabled||document.hidden)return;
  try{
   if(!ctx){
    ctx=new Audio({latencyHint:'interactive'});
    bus=ctx.createDynamicsCompressor();
    bus.threshold.value=-9;bus.knee.value=6;bus.ratio.value=4;
    bus.attack.value=.003;bus.release.value=.14;
    master=ctx.createGain();master.gain.value=0;
    bus.connect(master);master.connect(ctx.destination);
    ctx.onstatechange=display;
    for(const name of names)decode(name);
   }
   if(ctx.state!=='running')ctx.resume().then(display,display);
   mix();
  }catch{unavailable=true;}
  display();
 }
 function toggle(){
  if(unavailable)return;
  if(button.dataset.state==='locked')unlock();
  else{
   enabled=!enabled;
   try{localStorage.setItem('lance-sfx',enabled?'on':'off');}catch{}
   if(enabled){
    for(const name of missing){fetchClip(name);if(ctx)decode(name);}
    unlock();
   }else silence();
  }
  mix();display();
 }
 button.addEventListener('click',toggle);
 function gesture(e){
  if(e.type==='keydown'){
   if(e.target?.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
   if(e.code==='KeyM'){e.preventDefault();toggle();return;}
  }
  if(!button.contains(e.target)&&ctx?.state!=='running')unlock();
 }
 for(const name of ['pointerdown','pointerup','keydown','click'])window.addEventListener(name,gesture,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();mix();});
 if(!unavailable)names.forEach(fetchClip);
 display();

 // All voices have a private gain so a restart can fade and cancel scheduled clips.
 function voice(name,amount,rate,loop=false,delay=0,pan=0,offset=0){
  const buffer=buffers.get(name);
  if(!ctx||!enabled||!buffer||document.hidden||unavailable)return;
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  const spatial=pan&&ctx.createStereoPanner?ctx.createStereoPanner():null;
  source.buffer=buffer;source.playbackRate.value=rate;source.loop=loop;
  gain.gain.value=amount;source.connect(gain);
  if(spatial){spatial.pan.value=pan;gain.connect(spatial);spatial.connect(bus);}
  else gain.connect(bus);
  const handle={source,gain};
  playing.add(handle);
  source.onended=()=>{
   playing.delete(handle);source.disconnect();gain.disconnect();spatial?.disconnect();
  };
  source.start(ctx.currentTime+delay,offset);
  return handle;
 }
 function stop(h){
  if(!h||!playing.delete(h))return;
  const now=ctx.currentTime;
  h.gain.gain.setTargetAtTime(0,now,.012);
  h.source.stop(now+.075);
 }
 function stopMotor(){
  if(motor){stop(motor.idle);stop(motor.rev);stop(motor.road);}
  motor=null;braked=false;
 }
 function silence(){
  residence=null;epoch++;stopMotor();flight=null;pursuers=null;
  for(const h of playing)stop(h);
 }
 function shot(name,gain,rate=1,pan=0,delay=0){
  if(!ctx||!enabled||document.hidden||unavailable)return;
  // A very early first action can arrive while decoding is still in flight.
  const due=performance.now()+delay*1000,version=epoch;
  function play(){
   if(version!==epoch||!enabled)return;
   const wait=(due-performance.now())/1000;
   if(!buffers.has(name)||ctx.state!=='running'){
    if(wait>-.2&&!missing.has(name))setTimeout(play,20);
    return;
   }
   voice(name,gain,rate*(.973+.054*Math.random()),false,Math.max(0,wait),pan);
  }
  play();
 }
 function event(e){
  if(e.type==='start'){
   silence();brakeTime=-5;mix();display();return;
  }
  if(e.type==='ride'){
   const kind=game.riding?.kind||motor?.kind;
   stopMotor();brakeTime=-5;
   if(kind)shot(kind==='bike'?'stand':'door',.65,game.riding?1:.94);
   return;
  }
  if(!enabled||!ctx)return;
  switch(e.type){
   case 'cannon':shot('sidearm',.34,1.24);break;
   case 'runway':shot('wheels',.47);break;
   case 'slam':shot('fall',.94,.9);shot('block',.48,.69);break;
   case 'footstep':shot('steps',e.outside?.65:.54,e.outside?1.16:1);break;
   case 'linen':shot('linen',.36,.96);break;
   case 'waterEntry':shot('splash',.89);break;
   case 'waterExit':voice('splash',.65,.96,false,0,0,.83);break;
   case 'stroke':voice('splash',.46,.91+.18*Math.random(),false,0,0,.77);break;
   case 'volley':{
    // The moving gunner's position determines which speaker carries the burst.
    const rate=e.air?1.13:.89;
    shot('sidearm',.44,rate,e.pan);
    shot('sidearm',.36,rate*1.04,e.pan,.113);
    if(e.damage)shot('bump',.34,1.37,0,.12);
    break;
   }
   case 'vehicleHit':
    shot('sidearm',.63,1,-.1);
    shot('bump',.35,1.49,e.pan,.065);break;
   case 'falling':shot('bump',.57,.73,e.pan);break;
   case 'blast':shot('blast',e.air?1:e.bike?.68:.87,e.air?.78:e.bike?1.21:.98,e.pan);break;
   case 'shot':shot('sidearm',e.enemy?.47:.63,e.enemy?.90:1,e.enemy?.17:-.11);break;
   case 'reload':shot('reload',.55);break;
   case 'attack':
    if(e.kind==='kick')shot('sweep',.32,.96,.14);
    else shot('swish',.28,1.06,e.kind==='punchL'?-.22:.22);
    break;
   case 'hit':{
    const left=e.kind==='punchL',kick=e.kind==='kick';
    shot(kick?'kick':left?'cross':'jab',kick?1:.90,kick?.93:left?.98:1.06,left?-.12:.12);
    if(e.guard.hp===0)shot('fall',.74,e.guard.boss?.84:.96,0,.34);
    break;
   }
   case 'guardSwing':shot('swish',.23,e.guard.boss?.86:.95,-.1);break;
   case 'hurt':
    if(e.blocked)shot('block',.62,1.09);
    else shot('cross',.85,.84);
    break;
   case 'down':shot('fall',.7,.95,0,.32);break;
   case 'evade':shot('scuff',.44,1.12);break;
   case 'land':shot('scuff',.34,.87);shot('block',.24,.65);break;
   case 'collision':shot('bump',.32+.58*unit(e.speed/18),.9);break;
  }
 }
 function updateLayer(slot,name,target){
  if(!motor[slot])motor[slot]=voice(name,0,target.rate,true);
  const layer=motor[slot];if(!layer)return;
  if(layer.rate!==target.rate){
   layer.source.playbackRate.setTargetAtTime(target.rate,ctx.currentTime,.078);
   layer.rate=target.rate;
  }
  if(layer.amount!==target.gain){
   layer.gain.gain.setTargetAtTime(target.gain,ctx.currentTime,.065);
   layer.amount=target.gain;
  }
 }
 function flightMix(a){
  if(!flight)flight={};
  const t=flightClock(a),air=a.phase==='flight',inside=insideCabin(a);
  const takeoff=air?unit(.21+t/2.9)*unit((FLIGHT_SECONDS-t)/3):0;
  const turboprop=a.carrier==='Jambojet';
  function ambient(name,amount,rate){
   if(!flight[name])flight[name]=voice(name,0,rate,true);
   const h=flight[name];if(!h)return;
   if(h.amount!==amount){h.gain.gain.setTargetAtTime(amount,ctx.currentTime,.105);h.amount=amount;}
   if(h.rate!==rate){h.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.1);h.rate=rate;}
  }
  ambient('jet',inside?.028:.195+takeoff*.5,(.68+.44*takeoff)*(turboprop?.85:1));
  ambient('cabin',inside?.58:.029,turboprop?.88:1);
  // Play each one-shot on the simulation clock. The flags survive pause and mute.
  if(a.phase==='boarding'&&!a.chimed&&t>.2){
   a.chimed=true;if(t<1.6)shot('chime',.45);
  }
  if(air&&!a.glassHeard&&t>CABIN_START+CABIN_SECONDS*.315){
   a.glassHeard=true;if(t<CABIN_START+CABIN_SECONDS*.42)shot('ice',.68,1,.15);
  }
  if(air&&!a.touchdown&&t>=FLIGHT_SECONDS*.86){
   a.touchdown=true;if(t<FLIGHT_SECONDS*.90)shot('wheels',.88);
  }
 }
 function convoyMix(a){
  if(!pursuers)pursuers={};
  const mixLayer=(name,level,rate,pan)=>{
   if(level<.002){stop(pursuers[name]);pursuers[name]=null;return;}
   const h=pursuers[name]||=voice(name,0,rate,true,0,pan);
   if(!h)return;
   h.gain.gain.setTargetAtTime(level,ctx.currentTime,.13);
   h.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.12);
  };
  const {heli,bikes,car}=a.convoy,p=game.hero;
  const d=Math.hypot(heli.x-p.x,heli.y,heli.z-p.z);
  const fall=heli.destroyed?unit(heli.wreckAge/1.55):0;
  mixLayer('rotor',heli.visible?Math.min(.67,10.5/d)*(1-fall*fall):0,1+.023*Math.sin(game.time*1.8)-fall*.54,0);
  const speed=unit(bikes[0].speed/32);
  mixLayer('rumble',a.phase==='drive'&&bikes.some(b=>!b.destroyed)?.14+.11*speed:0,.85+speed*.54,-.38);
  mixLayer('power',car.empty&&a.convoy.backup.empty?0:.095+.065*speed,.71+speed*.57,.41);
 }
 function homeMix(a){
  const night=a.activity==='sleep',pool=a.room==='pool',outside=a.kind==='home';
  const shower=a.activity==='shower';
  const name=shower?'shower':night?'night':'garden',gain=shower?.52:night?.135:pool||outside?.39:.255;
  if(!residence||residence.name!==name){
   stop(residence?.air);residence={name};
  }
  const h=residence.air||=voice(name,0,1,true);
  if(h&&h.amount!==gain){
   h.gain.gain.setTargetAtTime(gain,ctx.currentTime,.14);h.amount=gain;
  }
  // The guided camera and the playable table use the same dinner animation.
  const eating=a.room==='dinner'&&(!a.living||a.activity==='dinner');
  if(eating){
   const cycle=(a.roomTime||0)%12;
   if(cycle>=6.25&&(residence.phase??0)<6.25)shot('ice',.51,.98,.12);
   residence.phase=cycle;
  }else residence.phase=0;
 }
 function enable(on){
  if(enabled!==on)toggle();
  else if(on)unlock();
 }
 function tick(throttle){
  if(game.status==='victory'||game.status==='down'||game.status==='complete'){
   // Let a final blow and the delayed landing finish under the result card.
   if(pursuers)silence();else stopMotor();return;
  }
  mix();
  if(active&&ctx?.state==='running'&&['home','lounge'].includes(game.area?.kind))homeMix(game.area);
  if(game.area?.kind==='airport'){
   if(active&&ctx?.state==='running')flightMix(game.area);
   return;
  }
  if(active&&ctx?.state==='running'&&game.area?.kind==='chase')convoyMix(game.area);
  const suspect=game.area?.us&&game.guards[0];
  if(active&&suspect?.mode==='assault'){
   // Distant impacts follow the witness flinch, once per attack cycle.
   const phase=suspect.t/suspect.duration;
   if(phase<.25)suspect.foleyPlayed=false;
   if(phase>=.42&&phase<.6&&!suspect.foleyPlayed){
    suspect.foleyPlayed=true;
    shot('jab',.12,.94,.06);
   }
  }
  const v=game.riding;
  if(!active||!v||ctx?.state!=='running'){if(motor)stopMotor();return;}
  if(motor?.kind!==v.kind){stopMotor();motor={kind:v.kind};}
  const levels=motorMix(v,throttle);
  updateLayer('idle',v.kind==='bike'?'bike':'sedan',levels.idle);
  updateLayer('rev',v.kind==='bike'?'rumble':'power',levels.rev);
  updateLayer('road','tires',levels.road);
  if(v.braking&&!braked&&Math.abs(v.speed)>5&&game.time-brakeTime>1){
   shot('brake',.14+.29*unit(Math.abs(v.speed)/20),v.kind==='bike'?1.23:1);
   brakeTime=game.time;
  }
  braked=v.braking;
 }
 function sync(){
  if(game.status==='title'||game.status==='paused')silence();
  mix();display();
 }
 function airTick(s){
  mix();
  if(!active||ctx?.state!=='running')return;
  if(motor?.kind!==s.kind){stopMotor();motor={kind:s.kind};}
  const rev=s.rpm;
  updateLayer('idle',s.heli?'rotor':'power',{rate:(s.heli?.57:.48)+rev*(s.heli?.51:.55),gain:(s.heli?.55:.36)*rev});
  updateLayer('rev',s.heli?'jet':'rumble',{rate:.66+rev*.5,gain:.19*rev});
  updateLayer('road','cabin',{rate:1.2,gain:.13*unit(s.speed/55)});
 }
 return {airTick,silence,event,tick,sync,enable,state:()=>button.dataset.state};
}
