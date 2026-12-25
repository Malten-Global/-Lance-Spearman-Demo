import {courses,courseByKey} from '../chapter1/world.js?v=058';
import {sortie,modes,clamp} from './air-sim.js?v=061';
import {airView} from './air-view.js?v=061';

const $=id=>document.getElementById(id);
const write=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s;};
const storeKey='lance-hangar-v1';
const shortcut={KeyC:'camera',KeyV:'seat',KeyG:'mode',KeyY:'target',KeyE:'assist'};
const held={KeyW:'gas',KeyS:'brake',KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',
 ArrowUp:'up',ArrowDown:'down',KeyU:'fire',Space:'fire'};
const sorted=courses.slice().sort((a,b)=>a.label.localeCompare(b.label));
const find=name=>courses.find(c=>c.name===name);
const num=x=>String(Math.round(x));
export function createAviation({renderer,environment,controls,sound,game,view,travel}){
 const ui=$('aviation'),selector=$('afDest'),hangar=$('hangar'),hud=$('airHUD'),box=$('afDialog');
 let directSeat=new URLSearchParams(location.search).get('view')==='cockpit',quiet=false;
 let requestedAircraft=new URLSearchParams(location.search).get('aircraft');
 let panel='',sort,origin,kind,previous,from,saved={},graphics,acc=0,drag=null,prevKeys=[],debrief=0;
 const keys=new Map();
 try{saved=JSON.parse(localStorage.getItem(storeKey))||{};}catch{}
 const remember=()=>{try{localStorage.setItem(storeKey,JSON.stringify(saved));}catch{}};
 const markers=Array.from({length:6},(_,i)=>{
  const node=document.createElement('div');node.className=i===5?'af-pad':'af-mark';
  const b=document.createElement('b');b.textContent=i===5?'LAND':'';node.append(b);node.hidden=true;
  $('afMarkers').append(node);return node;
 });
 function reset(){
  drag=null;keys.clear();controls.reset();acc=0;
  for(const btn of ui.querySelectorAll('.held'))btn.classList.remove('held');
 }
 function switchTo(mode){
  reset();panel=mode;
  const flying=mode==='play',menu=mode==='hangar';
  game.status=flying?'flying':'hangar';
  sound.silence();sound.sync();
  hangar.hidden=!menu;hud.hidden=!flying;box.hidden=flying||menu;
  document.body.dataset.air=mode;
  if(!flying){
   quiet=false;delete document.body.dataset.pilot;delete document.body.dataset.clean;
   write('afSeatLabel','Cockpit');
  }
  if(flying)view.focus({preventScroll:true});
 }
 function open(){
  if(panel)return;
  travel.atlas.close();
  previous=game.status;
  const here=travel.where();
  origin=game.area?(courseByKey(here.key)||courses.find(p=>p.name===here.name&&(!here.state||here.state===p.sub))):courseByKey(saved.place);
  origin||=courses[0];
  kind=requestedAircraft==='helicopter'?'heli':requestedAircraft==='cessna'?'plane':saved.kind==='heli'?'heli':'plane';
  requestedAircraft=null;
  ui.hidden=false;
  graphics=airView(renderer,environment);menu();
  if(directSeat){directSeat=false;selector.value=origin.key;launch(false,true);}
 }
 function exit(place){
  const p=place||null;
  reset();panel='';ui.hidden=true;
  delete document.body.dataset.air;
  graphics.dispose();graphics=null;sort=null;
  game.status=previous;sound.silence();sound.sync();view.focus({preventScroll:true});
  if(p)travel.landAt(p);
 }
 function menu(){
  switchTo('hangar');
  $('afBase').textContent=origin.name;
  $('afBack').textContent=$('afExit').textContent=previous==='title'?'Main menu':'Back to game';
  selector.replaceChildren(new Option('Free flight  ·  '+origin.name,origin.key),
   ...sorted.filter(p=>p!==origin).map(p=>new Option(p.label,p.key)));
  $('afPicks').replaceChildren();
  const quick=[origin,...['Eldoret','New York','London','Nairobi','Tokyo'].map(find).filter(p=>p!==origin)].slice(0,4);
  for(const p of quick){
   const b=document.createElement('button');b.textContent=p===origin?'Free flight':p.name;b.dataset.place=p.key;
   b.onclick=()=>{selector.value=p.key;highlight();};$('afPicks').append(b);
  }
  selector.value=courseByKey(saved.route)?.key||origin.key;
  highlight();configure(kind);
 }
 function highlight(){
  for(const b of $('afPicks').children)b.setAttribute('aria-pressed',String(selector.value===b.dataset.place));
 }
 function configure(type){
  kind=type;
  const heli=kind==='heli';
  $('afPlane').setAttribute('aria-pressed',String(!heli));$('afHeli').setAttribute('aria-pressed',String(heli));
  write('afName',heli?'Helicopter':'Cessna 172');
  write('afDetails',heli?'5Y-LS2   /   Vertical lift   /   Machine gun':'5Y-LS1   /   Single engine   /   Four seats');
  sort=sortie(kind,origin,origin);
  graphics.load(origin,kind);
 }
 function event(type,d){
  if(type==='shot'){graphics.shot(sort.s,d);sound.event({type:'cannon'});}
  if(type==='burst'){graphics.burst(d);sound.event({type:'blast',air:true,pan:0});}
  if(type==='touchdown')sound.event({type:'runway'});
  if(type==='approach')sort.s.obstacles=graphics.load(d,kind);
  if(type==='crash')sound.event({type:'collision',speed:15});
  if(type==='landed'){
   saved.place=sort.s.place.key;saved.route=saved.place;saved.kind=kind;remember();
  }
 }
 function launch(retry=false,preview=false){
  const inSeat=preview||retry&&sort.s.view===1;
  if(!retry){
   from=origin;
   if(!preview){saved.route=selector.value;saved.kind=kind;remember();}
  }
  const to=retry?sort.s.to:courseByKey(selector.value);
  sort=sortie(kind,from,to,event);sort.s.obstacles=graphics.load(from,kind);
  const s=sort.s;debrief=0;quiet=false;
  if(inSeat)s.view=1;
  switchTo('play');$('afGuns').hidden=$('afFireInfo').hidden=!s.heli;
  write('afRouteName',s.local?from.name+'  /  Free flight':from.name+'  →  '+s.to.name);
  $('afCloud').style.opacity=0;
 }
 function dialog(mode){
  const s=sort.s,isPause=mode==='pause',landed=mode==='landed';
  switchTo(mode);
  if(landed)origin=s.place;
  write('afHeading',isPause?'Flight paused':landed?s.place.name:'Flight interrupted');
  write('afKicker',isPause?(s.heli?'Helicopter':'Cessna 172'):landed?'Touchdown   /   '+s.place.country:'Back to the airfield');
  write('afHint',isPause?'W / S controls speed. A / D turns. ↑ / ↓ changes altitude. E toggles assistance. V toggles the pilot seat. C cycles views. H hides or restores the controls. Drag to look around. '+
   (s.heli?'G switches between pilot assist, manual gunner view with hover hold and automatic fire. Y selects a drone. Hold U or the mouse button to fire. Allow the gun to cool.':'Hold W on the runway for automatic liftoff. Slow to 95–145 km/h to land.'):
   landed?(s.local?'Local flight complete. ':'Flight from '+s.from.name+' complete. ')+(s.heli?s.score+' of 5 drones down. ':'')+
    'Your next flight can depart from '+s.place.name+'.':s.reason);
  write('afContinue',isPause?'Resume':landed?(s.place.country==='Kenya'?'Explore '+s.place.name:'World chase in '+s.place.name):'Try again');
  $('afRetry').hidden=!isPause;$('afContinue').focus({preventScroll:true});
 }
 function resume(){
  if(panel==='pause')switchTo('play');else if(panel==='landed')exit(sort.s.place);else launch(true);
 }
 function action(k){
  if(panel!=='play'||debrief>0)return;
  if(k==='pause')return dialog('pause');
  if(k==='restart')return launch(true);
  if(k==='clean'){quiet=!quiet;return;}
  if(['seat','camera','mode'].includes(k))quiet=false;
  graphics.resetLook();sort.action(k);
 }
 const btn=(id,fn)=>$(id).onclick=fn;
 btn('airQuick',open);btn('hangarTab',open);
 btn('afPlane',()=>configure('plane'));btn('afHeli',()=>configure('heli'));
 btn('afFly',()=>launch());selector.onchange=highlight;
 btn('afRetry',()=>launch(true));btn('afHangar',menu);btn('afContinue',resume);
 btn('afExit',()=>exit());btn('afBack',()=>exit());
 for(const [id,op] of Object.entries({afAssist:'assist',afPause:'pause',afView:'camera',afSeat:'seat',afMode:'mode',afTarget:'target'}))btn(id,()=>action(op));
 function interact(){
  if(panel==='hangar')launch();else if(panel==='play')action('assist');else resume();
 }
 function back(){
  if(panel==='play')action('pause');else if(panel==='pause')resume();else if(panel==='hangar')exit();else menu();
 }
 window.addEventListener('keydown',e=>{
  if(!panel||e.ctrlKey||e.altKey||e.metaKey)return;
  e.stopImmediatePropagation();
  if(e.code==='KeyM')return;
  if(e.target===selector&&e.code!=='Escape')return;
  if(e.code==='Tab'||(e.target.closest?.('button')&&['Space','Enter'].includes(e.code)&&panel!=='play'))return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code==='Escape'||e.code==='KeyP')back();
  else if(e.code==='Enter')interact();
  else if(panel==='hangar'&&['Digit1','Digit2'].includes(e.code))configure(e.code==='Digit1'?'plane':'heli');
  else if(panel==='play'){
   if(e.code==='KeyH')action('clean');
   if(shortcut[e.code])action(shortcut[e.code]);
   if(e.code==='KeyR')action('restart');
   if(held[e.code])keys.set(e.code,held[e.code]);
  }
 },true);
 window.addEventListener('keyup',e=>keys.delete(e.code));
 const blur=()=>{if(panel==='play')action('pause');};
 window.addEventListener('blur',blur);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});
 function press(e){
  if(!panel)return;
  const b=e.target.closest('[data-hold]');
  if(b){
   e.preventDefault();b.setPointerCapture(e.pointerId);keys.set(e.pointerId,b.dataset.hold);b.classList.add('held');return;
  }
  if(e.target!==view)return;
  view.setPointerCapture(e.pointerId);
  if(panel==='play'&&sort.s.heli&&e.button===0&&e.pointerType==='mouse')keys.set(e.pointerId,'fire');
  if(!drag)drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 }
 function dragMove(e){
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  const s=sort.s;
  if(s.mode===1){s.gunYaw=clamp(s.gunYaw+dx*.0033,-1.32,1.32);s.gunPitch=clamp(s.gunPitch-dy*.0033,-1,.76);}
  else graphics.rotate(dx,dy,panel==='hangar',s.view===1);
 }
 function release(e){
  if(!panel)return;
  keys.delete(e.pointerId);if(drag?.id===e.pointerId)drag=null;
  e.target.closest?.('[data-hold]')?.classList.remove('held');
 }
 ui.addEventListener('pointerdown',press);view.addEventListener('pointerdown',press);
 view.addEventListener('pointermove',dragMove);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,release);
 function read(){
  let pad;
  try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard');}catch{}
  const down=i=>pad?.buttons[i]?.pressed||false,edge=i=>down(i)&&!prevKeys[i];
  const axis=i=>Math.abs(pad?.axes[i]||0)>.16?pad.axes[i]:0;
  if(edge(1)||edge(9))back();
  else if(edge(0))interact();
  else if(panel==='play'){
   if(edge(2))action('mode');if(edge(3))action('target');if(edge(11))action('camera');
  }else if(panel==='hangar'){
   if(edge(14)||edge(15))configure(kind==='plane'?'heli':'plane');
   if(edge(12)||edge(13)){
    selector.selectedIndex=(selector.selectedIndex+(edge(12)?-1:1)+selector.length)%selector.length;highlight();
   }
  }
  prevKeys=pad?pad.buttons.map(b=>b.pressed):[];
  const k=new Set(keys.values()),manual=sort?.s.mode===1;
  const turn=clamp(k.has('right')-k.has('left')+axis(0),-1,1);
  const lift=clamp(k.has('up')-k.has('down')-axis(1),-1,1);
  return {turn,lift:manual?0:lift,thrust:clamp(k.has('gas')-k.has('brake')+(manual?0:(pad?.buttons[7]?.value||0))-(pad?.buttons[6]?.value||0),-1,1),
   aimX:manual?turn+axis(2):0,aimY:manual?lift-axis(3):0,fire:k.has('fire')||down(5)||(manual&&down(7))};
 }
 function instruments(s){
  const pilot=s.view===1&&s.mode!==1;
  if(pilot!==document.body.hasAttribute('data-pilot')){
   document.body.toggleAttribute('data-pilot',pilot);
   write('afSeatLabel',pilot?'Outside':'Cockpit');
  }
  if(quiet!==document.body.hasAttribute('data-clean'))document.body.toggleAttribute('data-clean',quiet);
  write('afSpeed',num(Math.abs(s.speed)*3.6));write('afAlt',num(s.y));write('afCourse',String((Math.round(s.heading*180/Math.PI)+360)%360).padStart(3,'0')+'°');
  const inbound=s.phase==='approach',mingun=s.mode===1;
  const phase=({ready:'On the ground',depart:'Takeoff',flight:s.local?'Local flight':'Departure',crossing:'Transit',approach:'Final approach',landed:'Landed',crash:'Stopped'})[s.phase];
  write('afLeg',phase+(s.auto?'   /   Assisted':mingun?'   /   Hover hold':'   /   Manual'));
  const progress=s.local&&!inbound?s.y/420:inbound?.5+.5*(1-(s.z-(s.heli?310:145))/(s.heli?405:875)):s.distance/1700;
  $('afProgress').firstElementChild.style.width=(100*clamp(progress,0,1))+'%';
  let hint='';
  if(s.ttl>0)hint=s.notice;
  else if(s.phase==='ready')hint=mingun?'Hold Throttle to hover or use Assist':s.heli?'Hold Climb to hover or Throttle to fly':'Hold Throttle for takeoff or use Assist';
  else if(mingun)hint='Drag to aim   /   Hold Fire MG   /   G to change seat';
  else if(s.auto)hint='Flight assist on   /   E for manual control';
  else if(inbound)hint=s.heli?'Hover over H and descend or use Assist':'Line up with the runway or use landing assist';
  else if(s.heli&&s.y>3&&s.score===0)hint='U fires at the marked drone   /   G switches gunner';
  else if(s.local)hint='Free flight   /   E to return to the airfield';
  else hint=s.y<12?'Climb to 12 m to continue':num(Math.max(0,850-s.distance))+' m until transit';
  if(pilot&&s.phase==='ready')hint='E to take off   /   H to hide controls';
  if(s.phase==='crossing')hint='';
  write('afMessage',hint);
  write('afAssist',s.auto?'E   Manual':inbound||s.local&&s.airtime>1.2?'E   Land':'E   Assist');
  $('afAssist').disabled=s.phase==='crossing';$('afReticle').hidden=!mingun;
  $('afCloud').style.opacity=s.fade.toFixed(2);
  if(s.heli){
   write('afWeapon',(s.locked?'Cooling':s.y<=3?'MG safe':'MG heat')+'   /   '+s.score+' of 5 drones');
   const heat=$('afFireInfo').querySelector('i');heat.style.width=(100*s.heat)+'%';
   heat.style.background=s.locked?'#ff693e':'#ffbf42';
   $('afMode').querySelector('span').textContent=modes[s.mode];
  }
 }
 function frame(dt){
  const input=read();if(!panel)return;
  const s=sort.s;
  if(panel==='play'){
   acc+=dt;
   while(acc>=1/90){sort.step(1/90,input);acc-=1/90;}
   sound.airTick(s);instruments(s);
   if(['landed','crash'].includes(s.phase)){debrief+=dt;if(debrief>.78)dialog(s.phase);}
  }
  graphics.draw(dt,s,panel==='hangar',markers,panel!=='play'&&panel!=='hangar');
 }
 return {get active(){return !!panel;},frame,open};
}
