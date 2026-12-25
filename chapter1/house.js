import {makeHomeRoom,roomsAtHome as names} from './home-rooms.js?v=058';
import {bays} from './home-extension.js?v=058';
import {createDinner} from './dinner.js?v=056';

const {PI,sin,cos,hypot,abs,min,max}=Math;
const clamp=(v,l,h)=>max(l,min(v,h));
const outfits={classic:'Safari suit',casual:'Linen shirt',sport:'Track jacket'};
const keys=Object.keys(names),lookKey='lance-home-look-v1';
const label=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
function node(parent,tag,id,text){
 const el=document.createElement(tag);el.id=id;
 if(text)el.textContent=text;
 parent.append(el);return el;
}

// The hero, dinner props and pooled rooms share the same clock and scene as
// the rest of the game. A room is built only when its door is first opened.
export function createHouse({add,hero,camera,game,controls,sound,room,welcome,leave,tour,drive}){
 const a=game.area,p=game.hero,rooms=new Map();
 let here,dinner,back,foot=0,preview=0;
 let outfit='classic';
 try{
  const saved=localStorage.getItem(lookKey);
  if(Object.hasOwn(outfits,saved))outfit=saved;
 }catch{}
 Object.assign(a,{outfit,room,activity:'walk',welcome,roomTime:0,guided:false,bay:'sedan',walkToGarage:false});
 const panel=node(document.body,'section','housePlay');
 panel.setAttribute('aria-label','Tatu City home');
 const control=(parent,id,text,fn)=>{
  const button=node(parent,'button',id,text);button.type='button';
  button.onclick=()=>{if(game.status==='playing'&&game.area===a)fn();};
  return button;
 };
 const top=node(panel,'div','houseTop');
 control(top,'leaveHouse','‹  Driveway',leave);
 control(top,'showTour','Guided tour',tour);
 const bottom=node(panel,'div','houseBottom');
 const info=node(bottom,'div','houseInfo');
 const eyebrow=node(info,'div','houseAddress','Tatu City  /  No. 54');
 const title=node(info,'h2','houseTitle');title.setAttribute('aria-live','polite');
 const nav=node(bottom,'nav','houseNav');nav.setAttribute('aria-label','Choose a room');
 const tabs=keys.map(key=>control(nav,'house-'+key,names[key],()=>enter(key)));
 const actions=node(bottom,'div','houseActions');
 const change=control(actions,'changeClothes','Wardrobe',closet);
 change.title='Change clothes (C)';
 const rinse=control(actions,'rinseNow','Shower',shower);
 const go=control(actions,'walkGarage','Walk to garage',()=>{
  preview=0;controls.reset();a.walkToGarage=true;hud();
 });
 const act=control(actions,'homeAct','',interact);
 const hint=node(panel,'div','houseHint');
 const lot=node(panel,'div','garageBays');
 lot.setAttribute('role','group');lot.setAttribute('aria-label','Select a vehicle');
 const bayButtons=bays.map(({kind,name,key,transmission})=>{
  const button=control(lot,'bay-'+kind,name,()=>selectBay(kind));
  button.dataset.kind=kind;
  button.title=key+' · '+name+' · '+transmission;
  node(button,'small','spec-'+kind,transmission);
  return button;
 });
 const drawer=node(panel,'section','houseWardrobe');
 node(drawer,'small','wardrobeLocation','Tatu City  /  Bedroom');
 node(drawer,'h2','wardrobeTitle','Wardrobe');
 const choices=Object.entries(outfits).map(([key,name])=>{
  const b=control(drawer,'wear-'+key,name,()=>wear(key));b.dataset.look=key;
  b.onmouseenter=()=>{if(a.activity==='wardrobe'&&game.status==='playing')hero.outfit(key);};
  b.onmouseleave=()=>{if(a.activity==='wardrobe')hero.outfit(a.outfit);};
  return b;
 });
 control(drawer,'closeWardrobe','Back',()=>finish());
 const card=node(panel,'section','houseWelcome');
 node(card,'small','homeNumber','Tatu City  /  Residence 54');
 node(card,'h2','homeWelcomeTitle','Welcome home');
 node(card,'p','homeWelcomeText','Swim, take a shower and change clothes, then walk to the garage for a drive.');
 const start=control(card,'homeStart','Enter with sound',()=>begin(true));
 control(card,'homeSilent','Play muted',()=>begin(false));
 if(sound.state?.()==='error')start.textContent='Enter home';
 function emit(type,details={}){sound.event?.({type,...details});}
 function begin(on){
  sound.enable?.(on);a.welcome=false;controls.reset();hud();
 }
 function move(to,speed=0){
  Object.assign(p,{x:to.x,z:to.z,y:to.y??here.floor,a:to.a??PI,speed});
 }
 function activity(value){
  a.activity=value;a.roomTime=0;foot=preview=0;a.walkToGarage=false;
  document.body.dataset.living=value;
  panel.dataset.activity=value;
  if(here.blanket)here.blanket.visible=value==='sleep';
  hero.outfit(value==='sleep'?'sleep':value==='swim'||value==='shower'?'swim':a.outfit);
  hero.root.visible=true;
  if(value!=='walk')p.speed=0;
  controls.reset();
 }
 function enter(key,dir=0){
  a.walkToGarage=false;
  if(here){here.root.visible=false;if(here.blanket)here.blanket.visible=false;}
  if(!rooms.has(key)){
   const r=makeHomeRoom(key);
   if(key==='dinner'){
    dinner=createDinner({hero,camera});r.root.add(dinner.root);
   }
   rooms.set(key,r);add(r.root);
  }
  here=rooms.get(key);here.root.visible=true;
  a.room=panel.dataset.room=key;
  if(key==='garage')here.root.userData.highlight(a.bay);
  a.blocks=game.blocks=here.blocks;
  // A held walk input carries through the doorway. Spawn inside the opposite
  // door, outside its trigger, facing the direction of travel.
  if(dir){
   a.roomTime=foot=preview=0;
   move({x:-dir*2.85,z:here.spawn.z,a:dir*PI/2});
  }else{
   activity('walk');move(here.spawn);
  }
  back=null;
  tabs.forEach((b,i)=>b.setAttribute('aria-current',keys[i]===key?'page':'false'));
  hud();
 }
 function finish(){
  const from=a.activity;
  if(from==='shower'){closet();return;}
  activity('walk');
  if(from==='sleep')emit('linen');
  if(from==='swim'){emit('waterExit');move({x:clamp(p.x,-2.8,2.8),z:2.35});}
  else if(back)move(back);
  back=null;hud();
 }
 function closet(){
  if(a.activity==='wardrobe'){finish();return;}
  if(a.room!=='suite'||a.activity!=='walk')enter('suite');
  back={...here.closet,a:PI+.19};move(back);activity('wardrobe');
  emit('linen');hud();
 }
 function wear(key){
  if(a.activity!=='wardrobe'||!Object.hasOwn(outfits,key))return;
  a.outfit=key;
  try{localStorage.setItem(lookKey,key);}catch{}
  finish();preview=2.8;emit('linen');hud();
 }
 function shower(){
  if(a.activity==='swim')emit('waterExit');
  if(a.room!=='bath')enter('bath');
  activity('shower');move(here.shower);hud();
 }
 function selectBay(kind){
  if(a.room!=='garage')return;
  a.bay=kind;here.root.userData.highlight(kind);hud();
 }
 function interact(){
  if(a.welcome){begin(true);return;}
  if(a.activity!=='walk'){finish();return;}
  back={x:p.x,z:p.z,a:p.a};
  switch(a.room){
   case 'lounge':leave();return;
   case 'study':tour();return;
   case 'bath':shower();return;
   case 'garage':drive(a.bay);return;
   case 'suite':activity('sleep');move({...here.bed,a:0});emit('linen');break;
   case 'dinner':activity('dinner');move({x:0,z:0,y:0});break;
   case 'pool':
    activity('swim');
    move({x:clamp(p.x,-2.42,2.42),z:here.water.maxZ-1.26,y:here.water.y,a:0});
    emit('waterEntry');break;
  }
  hud();
 }
 function action(key){
  if(a.welcome){
   if(['interact','accept','gas','reverse','left','right','jump','center'].includes(key))begin(true);
   return;
  }
  if(key==='center')closet();
  if(a.room==='garage'){
   const kind={drive:'sedan',bike:'bike',landcruiser:'landcruiser'}[key];
   if(kind)selectBay(kind);
  }
  if(key==='interact'||(key==='jump'&&a.room==='pool'))interact();
 }
 function next(dir){enter(keys[(keys.indexOf(a.room)+dir+keys.length)%keys.length],dir);}
 function step(dt,c){
  if(a.welcome)return;
  a.roomTime+=dt;
  const swim=a.activity==='swim';
  if(!swim&&a.activity!=='walk')return;
  preview=max(0,preview-dt);
  let x=c.x||0,y=c.y||0;
  if(a.walkToGarage){
   // The clear aisle in front of the bed leads to the east door. Use the
   // normal stride and collision checks, and yield to the player's stick.
   if(hypot(x,y)>.05){a.walkToGarage=false;hud();}
   else if(abs(p.z-here.right.z)>.06)y=Math.sign(p.z-here.right.z);
   else x=1;
  }
  const n=hypot(x,y),walking=n>.05;
  if(!walking){p.speed=foot=0;return;}
  preview=0;
  const stride=(swim?1.66:c.sprint?3.75:2.24)*dt/max(1,n);
  const dx=stride*x,dz=-stride*y,ox=p.x,oz=p.z;
  const facing=Math.atan2(x,y);
  p.a+=Math.atan2(sin(facing-p.a),cos(facing-p.a))*min(1,dt*(swim?7:13));
  if(swim){
   const w=here.water,r=1.23;
   p.x=clamp(ox+dx,w.minX+r,w.maxX-r);p.z=clamp(oz+dz,w.minZ+r,w.maxZ-r);
  }else{
   const [left,right,far,near]=here.bounds;
   const clear=(xx,zz)=>!here.blocks.some(b=>abs(xx-b.x)<b.w/2+.32&&abs(zz-b.z)<b.d/2+.32);
   const tx=clamp(ox+dx,left,right),tz=clamp(oz+dz,far,near);
   if(clear(tx,oz))p.x=tx;
   if(clear(p.x,tz))p.z=tz;
   if(a.room==='garage'&&p.z<1.87&&dz<0){
    const near=bays.reduce((best,b)=>abs(b.x-p.x)<abs(best.x-p.x)?b:best);
    if(near.kind!==a.bay)selectBay(near.kind);
   }
   for(const dir of [-1,1]){
    const door=dir<0?here.left:here.right;
    if(dx*dir>0&&hypot(p.x-door.x,p.z-door.z)<.55){next(dir);return;}
   }
  }
  const moved=hypot(p.x-ox,p.z-oz);
  p.speed=moved/dt;
  if(moved>0){
   foot-=moved;
   if(foot<=0){
    foot=swim?1.26:c.sprint?1.04:.83;
    if(!swim||a.roomTime>.7)emit(swim?'stroke':'footstep',{outside:a.room==='pool'});
   }
  }
 }
 const titles={lounge:'The lounge',dinner:'Dining room',suite:'Main bedroom',study:'The study',pool:'Pool terrace',bath:'Rain shower',garage:'The garage'};
 const activities={wardrobe:'Wardrobe',sleep:'Sleeping',swim:'Swimming',dinner:'Steak & whisky',shower:'Showering'};
 const work={lounge:'Driveway',study:'Start tour',suite:'Sleep',dinner:'Eat dinner',pool:'Swim',bath:'Take shower'};
 const stop={sleep:'Wake up',swim:'Leave pool',dinner:'Stand up',wardrobe:'Back',shower:'Finish & change'};
 function hud(){
  const state=a.activity,walking=state==='walk',choose=state==='wardrobe';
  const parked=a.room==='garage',bay=bays.find(b=>b.kind===a.bay);
  card.hidden=!a.welcome;drawer.hidden=!choose;
  bottom.hidden=choose||a.welcome;top.hidden=choose||a.welcome;
  hint.hidden=choose||a.welcome||parked||(!walking&&state!=='swim');
  change.hidden=!walking||parked;
  rinse.hidden=a.room!=='pool';
  go.hidden=a.room!=='suite'||!walking||a.walkToGarage;
  lot.hidden=!parked||a.welcome;
  act.hidden=walking&&a.room==='lounge';
  label(act,parked?(a.bay==='bike'?'Ride bike':'Drive '+bay.name):walking?work[a.room]:stop[state]);
  label(eyebrow,parked?'Garage  /  '+bay.transmission:state==='sleep'?'Tatu City  /  Night':walking&&preview>0?'Wearing  /  '+outfits[a.outfit]:'Tatu City  /  No. 54');
  label(title,parked?bay.name:walking?titles[a.room]:activities[state]);
  label(hint,a.walkToGarage?'Walking to the garage     /     WASD to take control':state==='swim'?'WASD  ·  Swim     /     E  ·  Leave pool':
   'WASD  ·  Walk through the side doors     /     C  ·  Wardrobe');
  if(parked)bayButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===a.bay)));
  choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.look===a.outfit)));
  document.body.dataset.welcome=a.welcome?'yes':'';
 }
 // Each camera is on the open side of the room. The swim camera keeps the
 // stroke and the near tiles visible even when Lance is at the deep end.
 function draw(){
  const key=a.room,mode=a.activity,w=camera.aspect,slim=clamp((1.27-w)/.83,0,1);
  const at=(x,y,z,tx,ty,tz,fov)=>{
   camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.fov=fov;
  };
  hero.root.visible=true;hero.root.rotation.set(0,-p.a,0);hero.root.position.set(p.x,p.y,p.z);
  if(mode==='dinner'){dinner.draw(a.roomTime);return;}
  if(mode==='shower'){
   hero.pose('shower',0,game.time,0);
   at(.91,1.57,.82+slim*.84,0,1.26,-2.8,49+slim*9);
  }else if(mode==='sleep'){
   hero.pose('sleep',0,game.time,0);
   at(1.47+slim*.12,3.12+slim*.88,-.43+slim*.72,0,.94,-2.2,48+slim*20);
  }else if(mode==='swim'){
   hero.pose('swim',0,game.time,p.speed);
   at(p.x*.88,2.27+slim*.85,p.z+3.11+slim*1.14,p.x,.075,p.z-.27,53+slim*11);
  }else if(key==='garage'){
   hero.pose(p.speed>2.55?'run':p.speed>.05?'walk':'idle',0,game.time,p.speed);
   const eye=clamp(p.x*1.38,-4.3,4.3);
   at(eye,3.61+slim*.82,p.z*.65+7.57+slim*1.24,p.x*(.58+slim*.085),.87+slim*.36,2.36,48+slim*26);
  }else if(mode==='wardrobe'||preview>0){
   hero.pose('portrait',0,game.time,0);
   const left=mode==='wardrobe'&&w>1?-.6:0;
   at(p.x-.55,1.13,p.z+3.49+slim*.45,p.x+left,.94+(mode==='wardrobe'&&w<=1?-.21:.06),p.z,43+slim*12);
  }else{
   hero.pose(p.speed>2.55?'run':p.speed>.05?'walk':'idle',0,game.time,p.speed);
   // Use a centred camera on wide screens, then follow the player toward
   // each doorway. Keep the player's feet above the touch controls.
   const near=key==='pool';
   const eyeX=p.x*(.56+.42*slim);
   const range=near?6.56:5.68;
   at(eyeX,near?4.54:3.13+slim*.64,p.z+range+slim*.48,
    p.x*(.7+.3*slim),near?.56:.98,p.z-(near?2.08:.91),51+slim*16);
  }
  here.root.userData.shimmer?.(game.time,mode==='swim'?hero.root.position:null,p.speed);
  here.root.userData.shower?.(a.roomTime,mode==='shower');
  camera.updateProjectionMatrix();
 }
 function dispose(){
  rooms.get('garage')?.root.userData.release();
  panel.remove?.();hero.outfit('classic');hero.root.visible=true;
  hero.root.rotation.set(0,0,0);hero.pose('idle',0,game.time,0);
  document.body.dataset.living=document.body.dataset.welcome='';
 }
 enter(room);
 return {step,draw,dispose,action,hud,enter};
}
