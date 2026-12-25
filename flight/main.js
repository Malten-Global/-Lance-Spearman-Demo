import {createAviation} from './aviation.js?v=061';
import * as THREE from '../chapter1/three.module.js';
import {actor} from '../chapter1/actors.js?v=058';
import {vehicle} from '../chapter1/vehicles.js?v=058';
import {makeCity} from '../chapter1/city.js?v=050';
import {newGame,missions,vehicles,clamp,dist,angle,turn} from '../chapter1/simulation.js?v=056';
import {createSound} from './sound.js?v=060';
import {daylight} from '../chapter1/daylight.js?v=056';
import {travelSystem} from './journey.js?v=060';
import {makeStreets,curbHeight} from '../chapter1/streets.js?v=050';
import {bind} from '../chapter1/controls.js?v=056';

const $=id=>document.getElementById(id);
const {sin,cos,abs,PI,min,max}=Math;
const view=$('view'),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.065,520);
const renderer=new THREE.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.outputColorSpace=THREE.SRGBColorSpace;
const drawSky=daylight(scene,renderer);
const cbd=new THREE.Group();
const {blocks}=makeCity(cbd);makeStreets(cbd);scene.add(cbd);
const hero=actor('hero'),cars=vehicles.map(v=>vehicle(v.kind));
const guards=Array.from({length:4},()=>actor('guard')),boss=actor('boss'),contact=actor('contact');
const cast=[hero,...guards,boss,contact];
for(const item of [...cast,...cars])scene.add(item.root);
const pedestrians=Array.from({length:6},(_,i)=>{
 const npc=actor('civilian');scene.add(npc.root);
 npc.root.scale.setScalar(.91+(i%3)*.04);return npc;
});
const traffic=[
 [vehicle('matatu',0x06817a),-34,1],[vehicle('sedan',0x9b4232),34,-1],
 [vehicle('matatu',0xcb5530),-68,-1],[vehicle('sedan',0xf0ecd5),68,1]
];
for(const [m] of traffic)cbd.add(m.root);
const gold=new THREE.MeshBasicMaterial({color:0xffc044});
const footprints=Array.from({length:3},()=>{
 const root=new THREE.Group();scene.add(root);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.84,1,36),gold);
 ring.rotation.x=-PI/2;ring.position.y=.085;
 const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.26),gold);
 root.add(ring,gem);return {root,ring,gem};
});
function place(item,x,z,a,y=0){
 item.root.position.set(x,y,z);item.root.rotation.y=-a;
}
function visible(obj,value){obj.root.visible=value;}
const v3=new THREE.Vector3(),lookAt=new THREE.Vector3();
let pitch=0,fogtime=0,last=performance.now(),saved=0,noticeUntil=0,description='',dialog='',beforeHelp='',was='',visualTime=0;
try{saved=clamp(parseInt(localStorage.getItem('lance-level'),10)||0,0,6);}catch{}
export const game=newGame(blocks,onEvent);
const sound=createSound(game,$('sound'));
const controls=bind(game,command,(dx,dy)=>{
 if(game.status!=='playing')return;
 game.cam+=dx;game.camAge=0;pitch=clamp(pitch+dy,-.28,.62);
});
const travel=travelSystem({scene,cbd,blocks,game,hero,cars,controls,sound,camera,rideUI,toast});
let density=1;
function resize(){
 const ratio=innerWidth/innerHeight;
 camera.aspect=ratio;
 renderer.setPixelRatio(density*min(devicePixelRatio||1,1.5,Math.sqrt(2000000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
 camera.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();
function title(){
 travel.reset();hero.outfit('classic');game.area=null;game.riding=null;cars[0].setDriver(false);cars[2].setDriver(false);
 controls.reset();game.status='title';document.body.dataset.screen='title';dialog='';
 sound.sync();
 $('hud').hidden=true;$('panel').hidden=true;$('play').textContent=saved?'Continue 0'+(saved+1):'Start mission';
 $('notice').textContent='';$('prompt').textContent='';$('pins').replaceChildren();$('pause').hidden=true;
 scene.add(hero.root);
 for(const obj of [...guards,boss,contact,...footprints])visible(obj,false);
 for(const obj of [hero,...cars])visible(obj,true);
 visible(cars[2],false);
 place(cars[0],.46,10.85,-2.22);place(cars[1],-4.2,8,2.7);
 cars[0].update(0,0,false,.1);cars[1].update(0,0,false,.1);
}
function toast(msg,seconds=1.55){
 $('notice').textContent=msg;noticeUntil=game.time+seconds;
}
function onEvent(e){
 sound.event(e);
 switch(e.type){
  case 'start':
   if(!game.area){travel.reset();controls.reset();hero.outfit('classic');}
   dialog='';pitch=0;was='';noticeUntil=0;
   document.body.dataset.screen='play';$('hud').hidden=false;$('panel').hidden=true;$('pause').hidden=false;
   $('notice').textContent='';$('pins').replaceChildren();
   $('chapter').textContent=game.practice?'Nairobi CBD    /    Free practice':'Chapter 01    /    Mission 0'+(game.level+1)+' of 07';
   $('mname').textContent=game.practice?'Combat & driving':missions[game.level][0];
   $('task').textContent=game.practice?'Try the 504, motorcycle or manual Land Cruiser.':missions[game.level][1];
   if(!game.area?.throughDrive)rideUI();
   view.focus({preventScroll:true});break;
  case 'ride':controls.reset();pitch=0;rideUI();toast(game.riding?game.riding.name+'   /   Drive':'On foot');break;
  case 'shift':$('notice').textContent='';break;
  case 'tip':toast(e.text,2.3);break;
  case 'hit':toast((e.kind==='kick'?'Kick':e.kind==='punchL'?'Left punch':'Right punch')+'  −'+e.damage+' HP'+(e.guard.hp===0?'   /   Knockout':e.combo>1?'   /   '+e.combo+'× combo':''),1);break;
  case 'shot':
   toast(e.enemy?e.damage?'Incoming fire   −'+e.damage+' HP':'Dodged':e.guard.hp?'Suspect disarmed':'Suspect subdued',.8);
   break;
  case 'hurt':toast(e.blocked?'Blocked   −4 HP':'Guard strike   −'+e.damage+' HP',.7);break;
  case 'complete':
   saved=game.status==='victory'?0:game.level+1;
   try{localStorage.setItem('lance-level',String(saved));}catch{}
   openDialog(game.status);break;
  case 'down':openDialog('down');break;
 }
}
function rideUI(){
 const v=game.riding;
 cars[0].setDriver(v?.kind==='sedan');cars[2].setDriver(v?.kind==='landcruiser');
 $('speed').classList.toggle('manual',!!v?.manual);
 $('inCar').classList.toggle('manual',!!v?.manual);
 $('shiftGate').hidden=!v?.manual;
 $('reverseKey').hidden=!!v?.manual;
 $('shiftDown').hidden=$('shiftUp').hidden=!v?.manual;
 $('driveLabel').textContent=v?.manual?'Land Cruiser  /  5 MT':v?.kind==='bike'?'Motorcycle  /  6 AT':'Gold 504  /  5 AT';
 $('onfoot').hidden=!!v;$('inCar').hidden=!v;$('speed').hidden=!v;
 visible(hero,!v||v.kind==='bike');
 if(v?.kind==='bike'){cars[1].mount.add(hero.root);place(hero,0,0,0);hero.pose('ride',0,game.time,0);}
 else scene.add(hero.root);
}
function start(practice=false){game.start(saved,practice);}
function retry(){controls.reset();if(!travel.restart())game.start(game.level,game.practice);}
function command(action){
 if(travel.atlas.visible)return;
 if(action==='help'){if(dialog==='help')closeDialog();else openDialog('help');return;}
 if(action==='pause'){
  if(dialog==='help'||dialog==='paused')closeDialog();
  else if(game.status==='playing')openDialog('paused');
  return;
 }
 if(game.area?.kind==='samson'&&!dialog&&action!=='restart')return travel.boutAction(action);
 if(action==='accept'){
  if(dialog)closeDialog();else if(game.status==='title')start();return;
 }
 if(action==='practice'){if(!dialog)start(true);return;}
 if(action==='restart'&&game.status!=='title'&&dialog!=='help'){retry();return;}
 if(game.area?.living&&!dialog)return travel.houseAction(action);
 if(game.area?.kind==='lounge'&&!dialog&&['left','right'].includes(action))return travel.room(action==='left'?-1:1);
 if(['airport','lounge'].includes(game.area?.kind)&&action!=='interact')return;
 if(game.area?.phase==='fire'&&!['interact','drive'].includes(action))return;
 if(action==='center'){
  pitch=0;
  if(game.area?.kind==='chase'&&game.riding){
   const a=game.area;a.rear=!(a.rear??a.metres<40);return;
  }
 }
 if(game.area?.kind==='chase'&&['secure','complete'].includes(game.area.phase)&&action!=='interact')return;
 if(!dialog)game.action(action);
}
function openDialog(which){
 if(which==='help')beforeHelp=dialog;
 controls.reset();
 if(game.status==='playing')game.status='paused';
 if(game.status==='paused')sound.sync();
 dialog=which;
 const settings={
  help:['Field guide','Controls','', 'Back'],
  paused:[game.area?game.area.place.name+(game.area.place.country?', '+game.area.place.country:game.area.place.state?', USA':', Kenya'):'Nairobi, Kenya','Paused',game.area?'Resume your trip or restart this stop.':'Pick up where you left off or restart this mission.','Resume'],
  down:['Agent down','Mission failed',game.area?.damage?.exploded&&!game.area.damage.bailed?'Your vehicle exploded. Press E or tap Get out now before the timer ends.':game.area?.kind==='chase'?'Change lanes to avoid gunfire. Dodge on foot, then strike as the drivers move in.':'Block incoming strikes or dodge as the guard winds up.','Try again'],
  complete:['Mission 0'+(game.level+1)+' complete','Case updated','Next mission — '+(missions[game.level+1]?.[0]||''),'Next mission'],
  victory:['Chapter 01 complete','Kane defeated','The courier network is secure. All seven Nairobi missions are complete.','Play again']
 }[which];
 $('overline').textContent=settings[0];$('ptitle').textContent=settings[1];$('desc').textContent=settings[2];$('resume').textContent=settings[3];
 $('helpcontent').hidden=which!=='help';$('retry').hidden=which!=='paused'&&which!=='complete';$('menu').hidden=which==='help';
 $('panel').hidden=false;$('panel').querySelector('section').scrollTop=0;
 $('resume').focus({preventScroll:true});
}
function closeDialog(){
 if(dialog==='help'&&beforeHelp)return openDialog(beforeHelp);
 if(dialog==='complete'||dialog==='victory')return start();
 if(dialog==='down')return retry();
 dialog='';$('panel').hidden=true;controls.reset();
 if(game.status==='paused'){game.status='playing';view.focus({preventScroll:true});}
 sound.sync();
}
$('lookBack').onclick=()=>command('center');
$('play').onclick=()=>start();$('practice').onclick=()=>start(true);
$('help').onclick=()=>command('help');$('pause').onclick=()=>command('pause');
$('resume').onclick=closeDialog;$('menu').onclick=title;$('retry').onclick=retry;
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{try{
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement);
}catch{$('full').hidden=true;}};
const aviation=createAviation({renderer,environment:scene.environment,controls,sound,game,view,travel});
title();
if(!location.hash||location.hash==='#air')aviation.open();
// Direct links use the same entry points as the home door and chase board.
if(location.hash==='#samson')travel.rival();
if(location.hash==='#tour')travel.inside();
if(location.hash==='#home')travel.housePlay('lounge',true);
if(location.hash==='#chase')travel.atlas.open('world');
function ambience(dt){
 const populated=!game.area||game.area.kind==='town';
 for(const {root} of pedestrians)root.visible=populated;
 if(!populated)return;
 for(let i=0;i<pedestrians.length;i++){
  const npc=pedestrians[i],cycle=(visualTime*1.05+12*i)%28;
  const z=[1,1,-33,-33,35,35][i]+(cycle<=14?cycle:28-cycle);
  place(npc,i%2?7.65:-7.65,z,cycle<14?PI:0,.075);
  npc.pose('walk',0,visualTime+i,1.1);
 }
 if(!cbd.visible)return;
 for(const [car,z,dir] of traffic){
  const x=((visualTime*6+z*1.3+240)%150-75)*dir;
  const visibleHere=game.status==='title'||Math.hypot(x-game.hero.x,z-game.hero.z)>5;
  // Background traffic uses the outer lanes, yielding to the play area.
  if(!visibleHere&&car.root.visible){car.update(0,0,true,dt);continue;}
  place(car,x,z+dir*2,dir*PI/2);car.update(6,0,false,dt);
 }
}
function intro(){
 const portrait=camera.aspect<.8;
 const a=sin(visualTime*.34)*.035;
 const x=portrait?.39:Math.min(camera.aspect*.675,1.84);
 place(hero,x,14,PI+.39+a);hero.pose('portrait',0,visualTime,0);
 camera.fov=portrait?48:38;
 camera.position.set(.05+sin(visualTime*.20)*.14,portrait?.92:1.32,17.16);
 camera.lookAt(portrait?.09:0,portrait?.45:1.14,14);camera.updateProjectionMatrix();
}
function follow(){
 const focus=game.riding||game.hero,wide=camera.aspect>.88;
 const a=game.cam,h=game.riding?.manual?1.85:game.riding?1.55:game.area?.kind==='home'?1.68:1.24;
 const atHome=game.area?.kind==='home';
 if(game.area?.phase==='fire'){
  const a=game.area,v=game.cars.find(o=>o.kind===a.ride),d=a.damage;
  // A low three-quarter view keeps the damaged end and the escape route in shot.
  const drift=clamp((6-d.fuse)*.34,0,1),off=a.side*(wide?6.8:8.5);
  const shake=game.impact*.49;
  camera.position.set(v.x-off+sin(game.time*99)*shake,2.48+.72*drift+shake,v.z-(wide?5.35:7.15)-drift*1.9);
  camera.lookAt(v.x-a.side*(d.bailed?1.95:.42),1.06,v.z-.28);
  camera.fov=wide?48:64;camera.updateProjectionMatrix();return;
 }
 if(game.area?.kind==='chase'&&game.riding){
  const chase=game.area,front=(chase.rear??chase.metres<40)&&!chase.parking;
  const x=focus.x,z=focus.z,shake=game.impact*.55,camX=x*.65+sin(game.time*115)*shake;
  if(front){
   camera.position.set(camX+.58,3.05+shake,z-(wide?8.5:13.4));
   camera.lookAt(.5*x,1.73,z+3.15);
  }else{
   const park=chase.parking?clamp(chase.elapsed*.48,0,1):0;
   const zoom=chase.damage.hits?clamp(1-chase.damage.integrity/100,0,1):0;
   const range=(wide?18.9:24.8)-zoom*(wide?7.4:9.8);
   camera.position.set(camX,6.25+shake-park*1.4-zoom*1.6,z+range-park*(range-9.9));
   camera.lookAt(x*.79,1.08,z-5.35+zoom*2.1);
  }
  camera.fov=front?(wide?53:68):(wide?64:72);camera.updateProjectionMatrix();return;
 }
 if(game.area?.phase==='vehicles'){
  // Keep the locked vehicle and Lance in view, including above street level.
  const lock=game.area.locked,shake=game.impact*.31;
  const off=wide?1.18:.62,range=wide?2.97:3.78;
  const x=focus.x+cos(a)*off,z=focus.z+sin(a)*off;
  camera.position.set(x-sin(a)*range+shake*sin(game.time*114),2.04+shake,z+cos(a)*range);
  const lift=lock?((lock.y||lock.aimHeight)-2.04)/max(4,dist(focus,lock)+range):-.06;
  camera.lookAt(x+sin(a)*10-cos(a)*off*.72,1.34+clamp(lift,-.48,.74)*8,z-cos(a)*10-sin(a)*off*.72);
  camera.fov=wide?59:72;camera.updateProjectionMatrix();return;
 }
 const armed=(game.area?.us||game.area?.phase==='shoot')&&!game.riding;
 const d=game.riding?.manual?(wide?7.8:9.4):game.riding?(wide?6.55:8.2):atHome?(wide?9.05:10.5):armed?(wide?2.46:3.58):wide?3.86:5;
 const tilt=(game.riding?.255:atHome?.081:.216)+pitch;
 const cosA=cos(a),sinA=sin(a);
 const offset=game.riding?0:armed?(wide?1.36:.55):wide?.66:.095;
 const cx=focus.x+cosA*offset,cz=focus.z+sinA*offset;
 let r=d;
 for(let l=.4;l<=d;l+=.2){
  const x=cx-sinA*l,z=cz+cosA*l;
  if(game.blocks.some(b=>abs(x-b.x)<b.w/2+.28&&abs(z-b.z)<b.d/2+.28)){r=max(.42,l-.24);break;}
 }
 const shake=game.impact*.31;
 camera.position.set(cx-sinA*r+sin(game.time*203)*shake,h+Math.tan(tilt)*r+.13+shake,cz+cosA*r);
 const converge=armed?offset*.34:0;
 camera.lookAt(cx+sinA*1.7-cosA*converge,h+.12,cz-cosA*1.7-sinA*converge);
 camera.fov=(wide?59:68)+(game.riding?min(10,abs(focus.speed)*.44):0);
 camera.updateProjectionMatrix();
}
function figure(item,o){
 visible(item,true);
 const curb=(!game.area||game.area.kind==='town')?curbHeight(o.x,o.z):game.area.kind==='home'?.03:0;
 const onPatrol=game.area?.us||game.area?.kind==='chase';
 const foe=o.mode==='assault'?o.victim:o===game.hero?game.target(3.2):game.hero;
 const range=foe?dist(o,foe):Infinity;
 const aim=onPatrol&&o===game.hero&&o.mode==='idle'&&!o.reload&&game.sidearmTarget();
 place(item,o.x,o.z,aim?angle(o,aim):o.a,o.y+curb);
 item.pose(o.mode,clamp(o.t/o.duration,0,1),game.time,o.speed,range);
 if(onPatrol){
  const lift=o===game.hero&&game.area.phase==='vehicles'?
   (aim?Math.atan2((aim.y||aim.aimHeight)-1.42,dist(o,aim)):o.aimPitch||0):0;
  item.sidearm(!!o.armed&&!!o.hp,!!aim||o.mode==='aim'||o.mode==='shoot',o.shot>.14,!!o.reload,lift);
 }
}
function world(dt){
 for(const g of [...guards,boss,contact,...footprints])visible(g,false);
 const drivingChase=game.area?.kind==='chase'&&game.riding;
 if(!drivingChase&&travel.drawSpecial(dt))return;
 if(game.area?.phase==='fire'&&!game.hero.hp)visible(hero,false);
 else if(!game.riding)figure(hero,game.hero);
 else if(game.riding.kind==='bike')hero.pose('ride',0,game.time,game.riding.speed);
 for(let i=0;i<cars.length;i++){
  const v=game.cars[i];
  if(game.area?.kind==='chase'&&v.kind!==game.area.ride){visible(cars[i],false);continue;}
  visible(cars[i],true);
  const height=(!game.area||game.area.kind==='town')?curbHeight(v.x,v.z):game.area.kind==='home'?.025:0;
  place(cars[i],v.x,v.z,v.a,height);
  cars[i].update(v.speed,v.steer,v.braking,dt);
 }
 if(drivingChase){
  const {shot}=game.area;
  // Resolve the tracer origin after placing both the rider and the vehicle.
  if(shot&&game.hero.shot>0){
   const rig=game.riding.kind==='bike'?hero:cars[game.cars.indexOf(game.riding)];
   const muzzle=rig.ridingShot(shot.yaw,shot.elevation,1-game.hero.shot/.32,shot.side);
   if(muzzle&&shot.target.incoming>0){
    muzzle.getWorldPosition(v3);
    Object.assign(shot.target.origin,{x:v3.x,y:v3.y,z:v3.z});
   }
  }
  travel.drawSpecial(dt);
 }
 game.guards.forEach((g,i)=>{if(g.hp||g.dead<2.7)figure(g.boss&&!game.area?.us?boss:guards[i],g);});
 game.targets.forEach((obj,i)=>{
  if(obj.done||game.level===2&&game.progress!==i)return;
  const m=footprints[i],agent=obj.label==='Contact'||obj.label==='Informant';
  visible(m,true);place(m,obj.x,obj.z,0);
  m.gem.visible=!agent&&game.level!==2;
  m.gem.position.y=1.26+.13*sin(game.time*3);m.gem.rotation.y=game.time*1.35;
  m.ring.scale.setScalar((game.level===2?3.8:1)+.04*sin(game.time*3));
  if(agent){visible(contact,true);place(contact,obj.x,obj.z,angle(obj,game.hero));contact.pose('idle',0,game.time,0);}
 });
 follow();
}
const radar=$('map').getContext('2d');
function map(){
 const c=radar,p=game.hero,scale=game.riding?2.4:3.75;
 c.clearRect(0,0,300,300);c.save();c.translate(150,150);c.rotate(-game.cam);
 c.scale(scale,scale);c.translate(-p.x,-p.z);
 c.fillStyle='#455361';c.fillRect(-73,-73,146,146);
 for(const b of game.blocks){
  c.fillStyle='#1a2a37';c.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d);
 }
 c.strokeStyle='#879198';c.lineWidth=.24;c.setLineDash([2,2]);
 for(const n of [-68,-34,0,34,68]){
  c.beginPath();c.moveTo(n,-73);c.lineTo(n,73);c.moveTo(-73,n);c.lineTo(73,n);c.stroke();
 }
 c.setLineDash([]);
 function dot(o,r,col,diamond=false){
  const d=dist(o,p)||1,k=min(1,130/(d*scale)),sz=r/scale;
  c.save();c.translate(p.x+(o.x-p.x)*k,p.z+(o.z-p.z)*k);
  c.fillStyle=col;c.lineWidth=2/scale;c.strokeStyle='#0a1929';c.beginPath();
  if(diamond){c.rotate(PI/4);c.rect(-sz,-sz,2*sz,2*sz);}
  else c.arc(0,0,sz,0,PI*2);
  c.fill();c.stroke();c.restore();
 }
 for(const v of game.cars)if(v!==game.riding)dot(v,8,'#72d7ff');
 for(const g of game.guards)if(g.hp)dot(g,g.boss?13:8,'#ff6055');
 game.targets.forEach((t,i)=>{if(!t.done&&(game.level!==2||game.progress===i))dot(t,9,'#ffc247',true);});
 c.restore();c.save();c.translate(150,150);c.rotate(p.a-game.cam);
 c.fillStyle='#fff';c.strokeStyle='#081522';c.lineWidth=3;c.beginPath();c.moveTo(0,-18);c.lineTo(14,15);c.lineTo(0,10);c.lineTo(-14,15);c.closePath();c.fill();c.stroke();c.restore();
 c.fillStyle='#f5f3eb';c.font='bold 24px Arial';c.textAlign='center';c.fillText('N',150-sin(game.cam)*125,158-cos(game.cam)*125);
}
function pin(o,y,label,type,pct,force=false){
 let el=o.pin;
 if(!el){el=document.createElement('div');el.innerHTML='<span></span><i></i>';$('pins').append(el);o.pin=el;}
 v3.set(o.x,y,o.z).project(camera);
 const behind=v3.z>1||v3.z< -1;
 if(!force&&(behind||abs(v3.x)>1||abs(v3.y)>1)){el.hidden=true;return;}
 const off=behind||abs(v3.x)>.88||abs(v3.y)>.94;
 const relative=turn(game.cam,angle(game.hero,o));
 const pad=type==='lock moving'?min(innerWidth*.26,85):63;
 const x=off?(relative>0?innerWidth-pad:pad):clamp((v3.x+1)*.5*innerWidth,pad,innerWidth-pad);
 const sy=off?innerHeight*.45:clamp((1-v3.y)*.5*innerHeight,50,innerHeight-35);
 el.hidden=false;el.className='pin '+type;
 const text=off?(relative>0?label+'  ›':'‹  '+label):label;
 if(el.firstChild.textContent!==text)el.firstChild.textContent=text;
 el.style.transform='translate(-50%,-100%) translate('+Math.round(x)+'px,'+Math.round(sy)+'px)';
 if(pct!=null)el.style.setProperty('--p',pct+'%');
}
function unpin(o){if(o.pin)o.pin.hidden=true;}
const touch=matchMedia('(pointer:coarse)').matches||innerWidth<760;
const gateButtons=document.querySelectorAll('#shiftGate [data-gear]');
function updateHUD(){
 const p=game.hero,v=game.riding;
 const vehicleBattle=game.area?.phase==='vehicles';
 const driveFire=game.area?.kind==='chase'&&game.area.phase==='drive'&&v&&!game.area.parking;
 for(const id of ['driveShoot','driveCycle','driveReload'])$(id).hidden=!driveFire;
 if(driveFire){
  $('driveShoot').disabled=$('driveCycle').disabled=!game.area.locked;
  $('driveReload').disabled=!game.area.locked||!!p.reload||p.ammo===8;
  const label=p.reload?'Reloading':p.ammo+' / 8';
  if($('driveRounds').textContent!==label)$('driveRounds').textContent=label;
 }
 const sidearm=!!(game.area?.us||game.area?.phase==='shoot'||vehicleBattle)&&p.armed&&!v;
 $('cycle').hidden=!vehicleBattle||!game.area.locked;
 if(game.area?.kind==='chase'){
  for(const o of game.area.targets){
   if((vehicleBattle||driveFire)&&o===game.area.locked){
    const altitude=o.y?o.y+1.56:o.max===1?1.57:1.98;
    pin(o,altitude,o.name+'  ·  '+o.hp+' / '+o.max,driveFire?'lock moving':'lock',100*o.hp/o.max,true);
   }else unpin(o);
  }
  $('mission').classList.toggle('underFire',!!game.area.fireWarning||game.area.phase==='fire');
 }else $('mission').classList.remove('underFire');
 $('ammo').hidden=$('shoot').hidden=$('reload').hidden=!sidearm;
 if(sidearm){
  const line=p.reload?'Reloading…':'Licensed  ·  '+p.ammo+' / 8';
  if($('ammo').textContent!==line)$('ammo').textContent=line;
  $('shoot').disabled=!!p.reload;
  $('reload').disabled=!!p.reload||p.ammo===8;
 }
 if(game.time>noticeUntil)$('notice').textContent='';
 $('flash').style.opacity=game.flash*2.1;
 $('hp').textContent=Math.ceil(p.hp);
 $('health').style.width=p.hp+'%';$('health').style.background=p.hp<30?'#fe6956':'#77e2a1';
 if(v){
  $('kmh').textContent=Math.round(abs(v.speed)*3.6);
  const manual=v.manual;
  const ratio=v.gear<0?'R':v.gear===0?'N':(manual?'':'D')+v.gear;
  if($('gear').textContent!==ratio){
   $('gear').textContent=ratio;
   for(const button of gateButtons)button.setAttribute('aria-pressed',String(+button.dataset.gear===v.gear));
  }
  const revs=Math.round(v.rpm/50)*50;
  $('rpm').textContent=revs+' RPM';
  const pct=clamp(v.rpm/v.redline,0,1);
  $('revFill').style.transform='scaleX('+pct+')';
  $('speed').classList.toggle('redline',pct>.91);
  const message=!manual?'Automatic':!v.gear?(touch?'Select 1 or R':'X to start  /  Z for R'):v.needFirst?'Select 1 to start':
   v.gear<0?'Reverse':pct>.89&&v.gear<5?'Shift up':pct<.31&&v.gear>1?'Shift down':'Manual';
  if($('driveHint').textContent!==message)$('driveHint').textContent=message;
 }
 let close=null,nearest=Infinity;
 for(const g of game.guards){
  if(!g.hp){
   if(game.area?.job?.type==='bounty')pin(g,.63,'Custody','gold',null,true);
   else unpin(g);
   continue;
  }
  const d=dist(g,p);
  const alert=g.mode==='windup'||g.mode==='aim',focus=!game.practice&&(g.boss||game.level===0);
  const tag=g.identity?(game.area.job?.type==='bounty'?'Wanted':'Rival'):'Guard';
  const title=game.area?.kind==='chase'?(g.mode==='aim'?'Dodge!':g.mode==='windup'?'Block!':g.flash?'Hit':g.identity+' · '+Math.ceil(d)+' m'):game.area?.us?(g.mode==='aim'?'Dodge!':g.mode==='windup'?'Block!':g.flash?'Hit':
   (g.armed?'Armed':'Disarmed')+'  '+Math.ceil(d)+' m'):g.boss?'Kane':g.flash?'Hit':alert?'Block!':d>5?tag+'  '+Math.round(d)+' m':tag;
  if(d<16||focus)pin(g,2.09,title,'red'+(alert?' warn':g.flash?' hit':''),100*g.hp/g.max,focus&&d>4);
  else unpin(g);
  if(d<nearest){nearest=d;close=g;}
 }
 const targetList=game.targets.filter(t=>!t.done);
 const next=targetList[0];
 let task=game.practice?'Try the 504, motorcycle or manual Land Cruiser.':missions[game.level][1];
 if(!game.practice&&!game.area){
  if(game.level===0)task=close?'Defeat both guards  ·  '+(2-game.guards.filter(g=>g.hp).length)+'/2':'Meet the market contact.';
  else if(game.boss)task='Defeat Victor Kane on foot.';
  else task+='  '+game.progress+'/'+game.targets.length;
 }
 if(!game.area&&was!==task){$('task').textContent=task;was=task;}
 for(const t of game.targets){
  const locked=(t.label==='Contact'&&!!close)||(t.label==='Informant'&&game.progress<2);
  if(t.done||locked||t!==next&&game.level===2)unpin(t);
  else pin(t,2.39,t.label+'  '+Math.ceil(dist(p,t))+' m','gold',null,t===next);
 }
 for(const car of game.cars){
  if(game.area?.kind!=='chase'&&!v&&dist(p,car)<14)pin(car,car.manual?2.48:car.kind==='bike'?1.45:1.85,car.name,'blue');
  else unpin(car);
 }
 let prompt='';
 if(v)prompt=abs(v.speed)>2.5?(touch?'Steer with joystick  ·  Brake to exit':'A / D  Steer    ·    Space  Brake'):(touch?'Gas to go   ·   Exit to dismount':'W / S  Drive    ·    V  Exit');
 else if(p.block)prompt='Blocking   ·   Release to attack';
 else if(next&&dist(p,next)<2.65&&game.level!==2&&!(game.level===0&&close))prompt=touch?'Tap Intel to interact':'E    Interact';
 else if(nearest<2.5)prompt=touch?'Tap Punch or Kick':'J  Punch     /     F  Kick';
 else if(game.nearCar())prompt=touch?'Choose a nearby vehicle':'V  Drive    /    B  Bike    /    G  4×4';
 else if(game.practice)prompt=touch?'Use the stick to move':'WASD  Move     /     R  Reset';
 if($('prompt').textContent!==prompt)$('prompt').textContent=prompt;
 if(game.area)travel.hud();
 if(v?.manual)$('prompt').textContent='';
 if(!['airport','lounge','road','chase','samson'].includes(game.area?.kind))map();
}
let accumulator=0,sampleTime=0,frames=0;
function frame(time){
 const raw=max(0,(time-last)*.001),dt=min(.1,raw);last=time;
 if(!document.hidden&&raw<1){
  sampleTime+=raw;frames++;
  if(frames===16){
   const next=sampleTime>1.2?.66:sampleTime>.74?.83:sampleTime<.37?1:density;
   if(next!==density){density=next;resize();}
   sampleTime=frames=0;
  }
 }
 if(aviation.active){
  aviation.frame(min(raw,.25));
  if(!document.body.dataset.ready){document.body.dataset.ready='yes';$('loading').hidden=true;}
  requestAnimationFrame(frame);return;
 }
 const c=controls.read(dt);
 travel.frame(dt);
 if(!dialog&&!travel.atlas.visible){visualTime+=dt;ambience(dt);}
 if(game.status==='title')intro();
 else{
  if(game.status==='playing'){
   accumulator+=dt;
   while(accumulator>=1/90){
    travel.step(1/90,c);accumulator-=1/90;
   }
  }
  world(dt);
 }
 sound.tick(c.y);
 drawSky(camera,game.status==='title'?{x:0,z:13}:travel.focus(),game.area?.kind);
 renderer.render(scene,camera);
 if(game.status!=='title')updateHUD();
 if(!document.body.dataset.ready){
  document.body.dataset.ready='yes';$('loading').hidden=true;
 }
 requestAnimationFrame(frame);
}
view.addEventListener('webglcontextlost',e=>{e.preventDefault();window.showFailure();});
requestAnimationFrame(frame);
