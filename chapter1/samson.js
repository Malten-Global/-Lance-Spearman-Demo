// A close-quarters bout uses the same 90 Hz clock and character rigs as the
// street missions. No normal hit, collision, timeout or gun can award the pin.
import {angle,clamp,dist,makeFighter} from './simulation.js?v=056';
import {actor} from './actors.js?v=058';
import {chaseRoad} from './chase-roads.js?v=056';
import {studio,canvas,lettering,rect} from './architecture.js';
import * as T from './three.module.js';

const {sin,cos,hypot,min,max,PI}=Math;
const cash=n=>'KSh '+n.toLocaleString('en-US');
const $=id=>document.getElementById(id);
const write=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v;};
const ease=t=>t*t*(3-2*t);
function stance(o,mode,duration=1){
 if(o.mode!==mode){o.mode=mode;o.t=0;o.duration=duration;}
}
function slide(o,dx,dz){
 o.x=clamp(o.x+dx,-2.82,2.82);o.z=clamp(o.z+dz,-1.48,1.48);
}
function face(p,s){p.a=angle(p,s);s.a=angle(s,p);}
function close(p,s){
 const x=clamp((p.x+s.x)/2,-2.1,2.1),z=clamp((p.z+s.z)/2,-1,1);
 const v=sin(p.a)*.575,w=-cos(p.a)*.575;
 p.x=x-v;p.z=z-w;s.x=x+v;s.z=z+w;
}
// Keys are discrete. The defensive action must precede the counter. All
// consequences, including score changes, happen at the end of an animation.
export function duel(game,a,emit,score){
 const p=game.hero,s=a.samson=makeFighter(1.38,-.24,true);
 s.identity='Samson';s.hp=s.max=100;
 Object.assign(p,{x:-1.38,z:.24,hp:100,armed:false});face(p,s);
 let cooldown=0,avoid=0,guard=0,combo=0,move,notice='',ttl=0,impact=false;
 function phase(name,seconds=0){
  a.phase=name;a.elapsed=0;a.duration=seconds;impact=false;
  a.ready=name==='opening';notice='';ttl=0;
 }
 phase('intro');
 const tip=(msg,d=1)=>{notice=msg;ttl=d;};
 function strike(){
  move=['punchR','kick','judo'][combo++%3];
  phase('windup',move==='judo'?1.15:.89);
  stance(s,'windup',a.duration);
 }
 function grapple(win){
  phase(win?'pin':'throw',1.86);face(p,s);close(p,s);
  p.speed=s.speed=0;
  stance(p,win?'wrestle':'thrown',a.duration);
  stance(s,win?'pinned':'judo',a.duration);
  emit('linen');
 }
 function opening(){
  phase('opening',2.35);stance(s,'hurt',.52);stance(p,'block');
  p.speed=s.speed=0;cooldown=0;avoid=0;
 }
 function finish(win){
  phase(win?'won':'lost');
  if(!win){p.hp=0;if(p.mode!=='thrown')stance(p,'down',.9);}
  else s.hp=0;
  score(win);
 }
 function action(key){
  if(a.phase==='intro'){
   if(['interact','accept','jump'].includes(key))phase('advance');
   return;
  }
  if(['pin','throw','lost','won','fall'].includes(a.phase))return;
  if(key==='interact'){
   if(a.ready&&dist(p,s)<=2.25)grapple(true);
   else tip('Block or dodge his strike first');
   return;
  }
  if(key==='shoot'||key==='drive'||key==='bike'||key==='landcruiser'){
   tip('Hand to hand only');return;
  }
  if(key==='block'){guard=.32;return;}
  if(key==='dodge'&&cooldown<=0&&!a.ready){
   avoid=.68;cooldown=.87;stance(p,'dodge',.68);emit('evade');return;
  }
  if((key==='punch'||key==='kick')&&!cooldown){
   const mode=key==='kick'?'kick':'punchR';
   cooldown=key==='kick'?.56:.39;stance(p,mode,cooldown);emit('attack',mode);
   if(dist(p,s)<=2.2){
    if(a.ready){phase('recover',.28);combo=2;}
    if(a.phase!=='strike')stance(s,'block');
    emit('hurt','block');tip('Samson counters strikes. Wrestle him.',1.1);
   }
  }
 }
 function step(dt,c){
  game.time+=dt;game.flash=max(0,game.flash-dt);game.impact=max(0,game.impact-dt);
  a.elapsed+=dt;ttl-=dt;avoid=max(0,avoid-dt);guard=max(0,guard-dt);cooldown=max(0,cooldown-dt);
  for(const o of [p,s])o.t=min(o.duration,o.t+dt);
  if(['intro','won','lost'].includes(a.phase))return;
  const progress=a.elapsed/(a.duration||1);
  if(a.phase==='throw'||a.phase==='pin'){
   const win=a.phase==='pin';
   if(!impact&&progress>=.69){
    emit('slam');game.impact=.32;impact=true;
    if(!win){game.flash=.28;p.hp=0;}
   }
   if(progress>=1)finish(win);
   return;
  }
  if(a.phase==='fall'){if(progress>=1)finish(false);return;}
  if(a.ready){
   if(p.t>=p.duration)stance(p,'block');
   if(s.t>=s.duration)stance(s,'idle');
   if(progress>=1){phase('recover',.13);combo=2;}
   return;
  }
  const guarding=(c.block||guard>0)&&!cooldown;
  const x=c.x||0,y=c.y||0,n=hypot(x,y);
  p.speed=cooldown||p.mode==='hurt'&&p.t<p.duration?0:min(1,n)*(guarding?1.5:3.1);
  if(p.speed>.01)slide(p,x*p.speed*dt/n,-y*p.speed*dt/n);
  if(!cooldown&&(p.mode!=='hurt'||p.t>=p.duration))
   stance(p,guarding?'block':p.speed>.1?'walk':'idle');
  s.speed=0;face(p,s);
  let d=dist(p,s);
  if(d<1.08){
   const step=(1.08-d)*.51;
   slide(p,-sin(p.a)*step,cos(p.a)*step);
   slide(s,sin(p.a)*step,-cos(p.a)*step);
  }
  if(a.phase==='advance'){
   if(d>1.52){
    s.speed=3.42;stance(s,'run');
    slide(s,sin(s.a)*dt*s.speed,-cos(s.a)*dt*s.speed);
   }else strike();
  }else if(a.phase==='recover'){
   if(progress>=1){stance(s,'idle');phase('advance');}
  }else if(a.phase==='windup'){
   if(progress>=1){
    if(move==='judo'){
     if(d>2.1)phase('advance');
     else if(avoid>0)opening();
     else grapple(false);
    }else{
     phase('strike',move==='kick'?.59:.44);
     stance(s,move,a.duration);emit('attack',move);
    }
   }
  }else if(a.phase==='strike'){
   if(!impact&&progress>=.42){
    impact=true;
    if(d<=2.25){
     if(avoid>0||guarding){emit('hurt','block');opening();return;}
     p.hp=max(0,p.hp-(move==='kick'?38:28));game.flash=.21;game.impact=.21;
     emit('hit',move);stance(p,p.hp?'hurt':'down',p.hp?.43:.9);
     if(!p.hp){phase('fall',.96);emit('slam');return;}
    }
   }
   if(progress>=1){stance(s,'idle');phase('recover',.33);}
  }
 }
 function cue(){
  if(ttl>0)return notice;
  switch(a.phase){
   case 'opening':return 'Wrestle now!';
   case 'windup':return move==='judo'?'Judo throw! Dodge now':'Block or dodge now';
   case 'throw':return 'Samson   /   Judo throw';
   case 'pin':return 'Lance   /   Wrestling takedown';
   case 'fall':return 'Knockout';
   default:return 'Block a strike to open his guard';
  }
 }
 return {step,action,cue};
}

function court(place){
 const s=studio('Street bout • '+place.name);
 const {box,art}=s;
 // A stitched training mat laid across a closed lane.
 box(0,.061,0,8.5,.11,6.7,0x122236);
 for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
  const edge=Math.abs(i)===4||Math.abs(j)===3;
  box(i*.92,.127,j*.92,.915,.032,.915,edge?0x932f27:(i+j)%2?0x24505c:0x295663);
 }
 box(0,.15,0,.023,.009,4.55,0xffddaa);
 for(const side of [-1,1]){
  box(side*1.41,.15,0,.064,.009,1.05,side<0?0xffd16b:0xe56347);
  box(side*3.245,.15,0,.03,.01,4.57,0xf7deb1);
  box(0,.15,side*2.28,6.5,.01,.03,0xf7deb1);
  box(side*3.81,.86,-3.57,.106,1.72,.106,0x302328,'metal');
 }
 const sign=canvas(1024,144);
 rect(sign,0,0,1024,144,'#122534');rect(sign,0,132,1024,12,'#edaa51');
 for(const x of [38,754])for(let i=0;i<3;i++)rect(sign,x,56+i*13,232,4,'#bb884c');
 lettering(sign,place.name.toUpperCase(),512,67,87,434,'#ffda89','bold Barlow');
 box(0,1.23,-3.58,7.76,1.04,.098,0x122534);
 art(sign,0,1.23,-3.51,7.7,1.03,0);
 const root=s.done();
 for(const radius of [1.92,2.04]){
  const circle=new T.Mesh(new T.RingGeometry(radius,radius+.035,96),new T.MeshBasicMaterial({color:0xfacc80}));
  circle.rotation.x=-PI/2;circle.position.y=.157;root.add(circle);
 }
 return root;
}

export function createBout({game,begin,hero,cars,region,add,controls,sound,business,camera,launch,board},contract){
 const {place,ride,id}=contract;
 const a={kind:'samson',place,ride,contract,blocks:[]};
 begin(a);game.cars.length=0;
 const p=game.hero,enemy=actor('samson');
 region.add(enemy.root);add(chaseRoad(place));add(court(place));
 const fight=duel(game,a,(type,kind)=>sound.event?.({type,kind,blocked:kind==='block',guard:{hp:100}}),
  win=>{business.rival.resolve(id,win);controls.reset();});
 const s=a.samson;
 function action(key){
  if(game.status!=='playing')return;
  if(['interact','accept'].includes(key)){
   if(a.phase==='won'){launch(contract);return;}
   if(a.phase==='lost'){launch(contract,true);return;}
  }
  fight.action(key==='wrestle'?'interact':key);
  hud();
 }
 $('boutAction').onclick=()=>action('interact');
 $('boutBoard').onclick=board;
 const touch=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
 let previous='';
 function hud(){
  const phase=a.phase,win=phase==='won',loss=phase==='lost',intro=phase==='intro';
  const card=intro||win||loss;
  if(phase!==previous){
   previous=phase;document.body.dataset.bout=phase;
   $('boutCard').hidden=!card;
   $('boutCue').hidden=card;
   $('wrestle').disabled=!a.ready;
   if(card){
    const history=business.rival.snapshot();
    write('boutTitle',win?'Contract recovered':loss?'Samson wins':'Samson');
    write('boutFlag',win?'Lance wins by pin':loss?'Contract held by Samson':'Black belt  /  Judo');
    write('boutAction',win?contract.job?'Resume job':'Start chase':loss?'Rematch':'Fight Samson');
    write('boutInstructions',win?'Finish the assignment to earn '+cash(contract.reward)+'.':
     loss?'He kept the job. Hold '+(touch?'Block, then tap Wrestle.':'L, then press E to wrestle.'):
     'He stole your contract. '+(touch?'Hold Block, then tap Wrestle':'Hold L to block, then press E to wrestle')+' when the signal turns gold.');
    write('boutRecord',history.wins+' pins   /   '+history.losses+' losses');
   }
   write('chapter',place.name+'   /   '+cash(contract.reward));
   write('mname',contract.title);
   write('task',win?'Contract returned':loss?'Samson holds the contract':'Contract stolen by Samson');
  }
  if(!card){
   write('boutSignal',fight.cue());
   $('boutClock').style.transform='scaleX('+(a.ready?max(0,1-a.elapsed/a.duration):0)+')';
  }
 }
 function draw(){
  for(const car of cars)car.root.visible=false;
  const gap=dist(p,s);
  for(const [rig,o] of [[hero,p],[enemy,s]]){
   rig.root.visible=true;rig.root.position.set(o.x,.16,o.z);rig.root.rotation.set(0,-o.a,0);
   rig.pose(o.mode,min(1,o.t/o.duration),game.time,o.speed,gap);
  }
  const ground=['throw','pin','won','lost'].includes(a.phase);
  const down=ground?ease(clamp(a.elapsed*.86,0,1)):0;
  const weight=['won','lost'].includes(a.phase)?1:down;
  const aspect=camera.aspect,midX=(p.x+s.x)/2,midZ=(p.z+s.z)/2;
  const compact=aspect<1,width=max(ground?4.7:0,Math.abs(p.x-s.x)+(compact?1.28:1.87));
  const fov=compact?61:45;
  const range=max(compact?4.5:3.99,width/(2*aspect*Math.tan(fov*PI/360))*(compact?1.06:1.25));
  const shake=sin(game.time*120)*game.impact*.31;
  camera.position.set(midX+.15+shake,1.51+weight*1.64+shake,midZ+range+.38-weight*.34);
  camera.lookAt(midX,(compact?1.13:1)-weight*.52,midZ);
  camera.fov=fov;camera.updateProjectionMatrix();
 }
 return {step:fight.step,draw,action,hud,continueJob:()=>launch(contract),dispose(){
  $('boutAction').onclick=$('boutBoard').onclick=null;
  document.body.dataset.bout='';
  hero.pose('idle',0,game.time,0);hero.root.rotation.set(0,0,0);
 }};
}
