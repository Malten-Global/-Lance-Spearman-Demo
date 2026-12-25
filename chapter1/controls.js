// Keys, pointer capture and controller buttons share the same game commands.
const $=id=>document.getElementById(id);
const stickKeys={KeyZ:'shiftDown',KeyX:'shiftUp',KeyN:'gear0',Digit0:'gear-1',Digit1:'gear1',
 Digit2:'gear2',Digit3:'gear3',Digit4:'gear4',Digit5:'gear5'};
const keys={KeyY:'cycle',KeyU:'shoot',KeyI:'reload',KeyG:'landcruiser',KeyJ:'punch',KeyF:'kick',KeyK:'kick',KeyQ:'dodge',ControlLeft:'dodge',KeyV:'drive',KeyB:'bike',
 KeyE:'interact',KeyR:'restart',KeyP:'pause',Escape:'pause',KeyH:'help',KeyC:'center',Space:'jump',
 KeyW:'gas',KeyS:'reverse',ArrowUp:'gas',ArrowDown:'reverse',ArrowLeft:'left',KeyA:'left',
 ArrowRight:'right',KeyD:'right',KeyL:'block',ShiftLeft:'sprint',ShiftRight:'sprint'};
export function bind(game,send,look){
 const active=new Map(),view=$('view'),stick=$('stick'),thumb=$('thumb');
 let joystick=null,camera=null,jx=0,jy=0,prev=[],padIndex=-1;
 const rolling=()=>game.area?.kind==='chase'&&game.area.phase==='drive'&&!!game.riding&&!game.area.parking;
 const dispatch=key=>{if(!key)return;
  if(['cycle','shoot','reload','punch','kick','jump','dodge','interact','drive','bike','landcruiser','shiftUp','shiftDown','center'].includes(key)){
   const b=document.querySelector('.group:not([hidden]) [data-action="'+key+'"]');
   if(b){b.classList.add('held');clearTimeout(b.timeout);b.timeout=setTimeout(()=>b.classList.remove('held'),160);}
  }
  send(key);
 };
 const stopStick=()=>{joystick=null;jx=jy=0;thumb.style.transform='';};
 function reset(){
  active.clear();stopStick();camera=null;
  document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'));
 }
 window.addEventListener('keydown',e=>{
  if(e.target?.tagName==='INPUT'||e.metaKey||e.altKey||e.ctrlKey&&e.code!=='ControlLeft')return;
  if(e.code==='Enter'&&!e.repeat&&!e.target.closest('button')){dispatch('accept');return;}
  const k=keys[e.code]||(game.riding?.manual&&stickKeys[e.code.replace(/^Numpad/,'Digit')]);if(!k)return;
  if(game.status!=='playing'&&!['pause','help','restart'].includes(k))return;
  e.preventDefault();if(e.repeat||active.has(e.code))return;
  active.set(e.code,k);dispatch(k);
 });
 window.addEventListener('keyup',e=>active.delete(e.code));
 function deactivate(){reset();if(game.status==='playing')send('pause');}
 window.addEventListener('blur',deactivate);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)deactivate();});
 window.addEventListener('contextmenu',e=>e.preventDefault());
 view.addEventListener('pointerdown',e=>{
  if(game.status!=='playing')return;
  e.preventDefault();view.setPointerCapture(e.pointerId);
  if(e.button===0&&e.pointerType==='mouse'&&rolling()){
   active.set('p'+e.pointerId,'shoot');dispatch('shoot');return;
  }
  if(e.button===2){active.set('rightmouse','block');return;}
  if(!camera)camera={id:e.pointerId,x:e.clientX,y:e.clientY,dist:0,click:e.pointerType==='mouse'&&e.button===0};
 });
 view.addEventListener('pointermove',e=>{
  if(!camera||e.pointerId!==camera.id)return;
  const dx=e.clientX-camera.x,dy=e.clientY-camera.y;
  camera.dist+=Math.hypot(dx,dy);camera.x=e.clientX;camera.y=e.clientY;
  if(camera.dist>4)look(-dx*.007,dy*.006);
 });
 function release(e){
  if(e.pointerType==='mouse')active.delete('rightmouse');
  if(camera?.id===e.pointerId){
   if(e.type==='pointerup'&&camera.click&&camera.dist<=4&&!game.riding)dispatch(game.area?.kind==='chase'&&game.hero.armed?'shoot':'punch');
   camera=null;
  }
  if(joystick===e.pointerId)stopStick();
  active.delete('p'+e.pointerId);
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,release);
 function shiftStick(e){
  if(e.pointerId!==joystick)return;
  const b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2;
  const r=Math.hypot(x,y)||1,travel=b.width*.28,scale=Math.min(1,travel/r);
  thumb.style.transform='translate('+x*scale+'px,'+y*scale+'px)';
  const speed=Math.min(1,Math.max(0,(r-4)/(travel*.72)));
  jx=x*speed/r;jy=-y*speed/r;
 }
 stick.onpointerdown=e=>{
  if(joystick!==null)return;e.preventDefault();joystick=e.pointerId;stick.setPointerCapture(joystick);shiftStick(e);
 };
 stick.onpointermove=shiftStick;
 for(const button of document.querySelectorAll('#shiftGate [data-gear]')){
  button.addEventListener('click',()=>dispatch('gear'+button.dataset.gear));
 }
 const buttons=[...document.querySelectorAll('.group button')];
 for(const b of buttons){
  b.addEventListener('pointerdown',e=>{
   e.preventDefault();b.setPointerCapture(e.pointerId);
   if(b.dataset.hold)active.set('p'+e.pointerId,b.dataset.hold);
   if(b.dataset.action)dispatch(b.dataset.action);
  });
  b.addEventListener('click',e=>{if(!e.detail&&b.dataset.action)dispatch(b.dataset.action);});
 }
 const held=k=>{for(const v of active.values())if(v===k)return true;return false;};
 function read(dt){
  let pad=null;
  try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.connected&&p.mapping==='standard');}catch{}
  if(padIndex!==(pad?.index??-1)){prev=[];padIndex=pad?.index??-1;}
  const btn=i=>pad?.buttons[i]?.pressed||false,edge=i=>btn(i)&&!prev[i];
  const axis=i=>{const a=pad?.axes[i]||0;return Math.abs(a)>.16?Math.sign(a)*(Math.abs(a)-.16)/.84:0;};
  if(pad){
   if(game.status==='playing'){
    for(const [i,k] of [[0,'jump'],[1,rolling()?'shoot':'punch'],[2,'interact'],[3,game.area?.phase==='vehicles'||rolling()?'cycle':'kick'],[4,'shiftDown'],[5,game.riding?.manual?'shiftUp':'dodge'],[8,'pause'],[9,'restart'],[11,'center'],[12,'bike'],[14,'landcruiser'],[15,'drive']]){
     if(edge(i))dispatch(k);
    }
    if(rolling()&&edge(13))dispatch('reload');
    if((game.area?.us||game.area?.kind==='chase')&&!game.riding){
     if(edge(7))dispatch('shoot');
     if(edge(13))dispatch('reload');
    }
    if(axis(2)||axis(3))look(axis(2)*2.8*dt,axis(3)*1.65*dt);
   }else if(edge(0))dispatch('accept');else if(edge(8)||edge(1))dispatch('pause');
   else if(game.status==='title'&&edge(3))dispatch('practice');
   prev=pad.buttons.map(b=>b.pressed);
  }
  const drivePad=game.riding&&pad?(pad.buttons[7]?.value||0)-(pad.buttons[6]?.value||0):0;
  const inputs={
   x:Math.max(-1,Math.min(1,jx+axis(0)+held('right')-held('left'))),
   y:Math.max(-1,Math.min(1,jy-axis(1)+held('gas')-held('reverse')+drivePad)),
   jump:held('jump')||btn(0),block:held('block')||btn(6),
   sprint:held('sprint')||btn(4),shoot:rolling()&&(held('shoot')||btn(1))
  };
  for(const b of buttons)if(b.dataset.hold)b.classList.toggle('held',!!inputs[b.dataset.hold]||held(b.dataset.hold));
  return inputs;
 }
 return {read,reset};
}
