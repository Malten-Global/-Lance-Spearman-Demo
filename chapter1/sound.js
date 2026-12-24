// Only play the recorded foley shipped with the game. No live audio service.
const names = ['swish','jab','cross','sweep','kick','block','fall','scuff',
 'door','stand','sedan','bike','power','rumble','tires','brake','bump'];
const unit=n=>Math.max(0,Math.min(1,n));

// Keep the current gear across a small speed band so a steady turn doesn't hunt.
export function motorMix(v,throttle,gear=0){
 const bike=v.kind==='bike', speed=Math.abs(v.speed);
 const up=bike?[9,17,23]:[7,13,19];
 if(v.speed<=0)gear=0;
 while(gear<up.length&&v.speed>up[gear])gear++;
 while(gear>0&&speed<up[gear-1]-1.5)gear--;
 const gas=v.braking?0:Math.abs(throttle);
 const rpm=unit(speed/(bike?[10,18,25,32]:[8,15,22,28])[gear]+.085*gas);
 const blend=unit(rpm*1.65-.21);
 const load=.75+.25*gas;
 return {
  gear,
  idle:{rate:1+rpm*(bike?.59:1.2),gain:(bike?.37:.34)*(1-.90*blend)},
  rev:{rate:bike?.69+rpm*.92:.52+rpm*.84,gain:(bike?.56:.48)*blend*load},
  road:{rate:.74+speed*.024,gain:unit(speed/20)*(bike?.127:.106)}
 };
}

export function createSound(game,button){
 const Audio=window.AudioContext||window.webkitAudioContext;
 let ctx,master,bus,unavailable=!Audio,enabled=true,active=false;
 let motor=null,gear=0,braked=false,brakeTime=-5,epoch=0;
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
  const url=new URL('audio/'+name+'.wav',import.meta.url);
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
 const running=()=>game.status==='playing'&&!document.hidden;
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
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
   if(e.code==='KeyM'){e.preventDefault();toggle();return;}
  }
  if(!button.contains(e.target)&&ctx?.state!=='running')unlock();
 }
 for(const name of ['pointerdown','pointerup','keydown','click'])window.addEventListener(name,gesture,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();mix();});
 if(!unavailable)names.forEach(fetchClip);
 display();

 // All voices have a private gain so a restart can fade and cancel scheduled clips.
 function voice(name,amount,rate,loop=false,delay=0,pan=0){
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
  source.start(ctx.currentTime+delay);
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
  motor=null;gear=0;braked=false;
 }
 function silence(){
  epoch++;stopMotor();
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
 function tick(throttle){
  if(game.status==='victory'||game.status==='down'||game.status==='complete'){
   // Let a final blow and the delayed landing finish under the result card.
   stopMotor();return;
  }
  mix();
  const v=game.riding;
  if(!active||!v||ctx?.state!=='running'){if(motor)stopMotor();return;}
  if(motor?.kind!==v.kind){stopMotor();motor={kind:v.kind};}
  const levels=motorMix(v,throttle,gear);gear=levels.gear;
  updateLayer('idle',v.kind,levels.idle);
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
 return {event,tick,sync};
}
