// Exercise the production journey, business and simulation modules via their
// public inputs. The stand-ins below only replace browser UI and drawing I/O.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from '../chapter1/three.module.js';
import {makeCity} from '../chapter1/city.js';
import {travelSystem} from '../chapter1/journey.js';
import {newGame,dist,angle,turn} from '../chapter1/simulation.js';
import {actor} from '../chapter1/actors.js';
import {vehicle} from '../chapter1/vehicles.js';

const noop=()=>{},elements=new Map(),storage=new Map();
function canvasContext(canvas){
 const gradient=()=>({addColorStop:noop});
 return new Proxy({canvas,createLinearGradient:gradient,createRadialGradient:gradient,
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
  getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),
  measureText:text=>({width:text.length*10})},{get:(o,key)=>o[key]??noop});
}
function element(id){
 return {id,hidden:id==='panel'||id==='atlas',value:id==='carrier'?'KQ':'',
  children:[],firstElementChild:{},dataset:{},style:{},textContent:'',innerHTML:'',
  addEventListener:noop,focus:noop,setAttribute:noop,
  replaceChildren(...nodes){this.children=nodes;this.value=nodes[0]?.value??'';},
  append(node){this.children.push(node);},getContext(){return canvasContext(this);}};
}
function ui(id){
 if(!elements.has(id))elements.set(id,element(id));
 return elements.get(id);
}
globalThis.document={body:element('body'),createElement:element,getElementById:ui,addEventListener:noop};
globalThis.window={addEventListener:noop};
globalThis.localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};

const cbd=new T.Group(),{blocks}=makeCity(cbd);
const gas={y:1},brake={jump:true};
function setup(){
 elements.clear();storage.clear();document.body.replaceChildren();
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1.6,.04,600);
 const hero=actor('hero'),cars=[vehicle('sedan'),vehicle('bike'),vehicle('landcruiser')],events=[];
 const game=newGame(blocks,e=>events.push(e));
 scene.add(cbd,hero.root,...cars.map(c=>c.root));
 const travel=travelSystem({scene,cbd,blocks,game,hero,cars,camera,rideUI:noop,
  toast:text=>events.push({type:'toast',text}),controls:{reset:noop},sound:{sync:noop}});
 const click=id=>ui(id).onclick();
 function select(id,value){
  const node=ui(id);
  if(node.children.length)assert.ok(node.children.some(o=>o.value===value),'Option '+value);
  node.value=value;node.onchange();
 }
 function tick(input={}){
  const dt=1/90;
  travel.step(dt,{x:0,y:0,...input});travel.frame(dt);
 }
 function until(predicate,controls={},timeout=35){
  for(let i=0;i<timeout*90;i++){
   if(predicate()){travel.hud();return;}
   tick(typeof controls==='function'?controls():controls);
  }
  throw Error('Trip stalled at '+JSON.stringify([game.area?.kind,travel.where().name,game.area?.phase,game.hero.x,game.hero.z,game.status]));
 }
 function sceneCheck(){
  let count=0;
  scene.updateMatrixWorld(true);
  scene.traverseVisible(o=>{
   assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name);
   if(!o.isMesh)return;
   assert.ok(o.geometry.attributes.position.count>0);
   if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
   count++;
  });
  assert.ok(count>10,'generated a populated scene');
  travel.hud();
 }
 return {click,select,game,travel,events,tick,until,sceneCheck,camera,scene};
}

test('Holding gas from practice leaves the Nairobi CBD and reaches Nakuru without the atlas',()=>{
 const {game:g,travel:t,until,sceneCheck}=setup();
 g.start(0,true);g.action('drive');
 assert.equal(g.riding?.kind,'sedan');assert.equal(g.area,null);
 until(()=>g.area?.kind==='road',gas,10);
 assert.equal(g.area.to.name,'Nakuru');assert.ok(g.riding.speed>2);sceneCheck();
 until(()=>g.area.kind==='town',gas);
 assert.equal(t.where().name,'Nakuru');assert.equal(g.riding.kind,'sedan');sceneCheck();
});

for(const kind of ['sedan','bike']){
 test(kind+' drives Nairobi to Nakuru, continues north to Eldoret, brakes and dismounts',()=>{
  const {game:g,travel:t,click,select,until,sceneCheck}=setup();
  click('explore');click('roadsTab');select('roadPlace','Nakuru');
  assert.match(ui('directions').textContent,/Nairobi.*Naivasha.*Nakuru/);
  click(kind==='bike'?'byBike':'byCar');
  assert.equal(g.area.kind,'road');assert.equal(g.riding.kind,kind);sceneCheck();
  until(()=>g.area.kind==='town',gas);
  assert.equal(t.where().name,'Nakuru');assert.equal(g.riding.kind,kind);sceneCheck();
  until(()=>g.area.kind==='road',gas,8);
  assert.equal(g.area.to.name,'Eldoret');
  assert.deepEqual(g.area.via,['Nakuru','Burnt Forest','Eldoret']);
  until(()=>g.area.kind==='town',gas);
  assert.equal(t.where().name,'Eldoret');assert.equal(g.riding.kind,kind);sceneCheck();
  until(()=>g.riding.speed===0,brake,2);
  g.action('drive');assert.equal(g.riding,null);assert.equal(g.status,'playing');
  g.action(kind==='bike'?'bike':'drive');assert.equal(g.riding.kind,kind);
 });
}

for(const [airline,destination] of [['KQ','Kisumu'],['Jambojet','Malindi']]){
 test(airline+' boards in Nairobi, takes off, lands in '+destination+' and drives',()=>{
  const {game:g,travel:t,click,select,until,sceneCheck,camera,tick}=setup();
  click('explore');click('airTab');select('carrier',airline);select('flightPlace',destination);click('toGate');
  assert.equal(g.area.phase,'gate');assert.equal(g.area.carrier,airline);
  assert.equal(t.drawSpecial(.016),true);sceneCheck();
  assert.match(ui('chapter').textContent,new RegExp(airline));
  assert.ok(ui('mname').textContent.includes(destination));
  g.action('interact');assert.equal(g.area.phase,'boarding');
  until(()=>g.area.phase==='flight'&&g.area.t>5.7,{},12);
  t.drawSpecial(.016);sceneCheck();
  assert.ok(t.focus().y>20);assert.ok(camera.position.y>20);
  until(()=>g.area.phase==='flight'&&g.area.t>10,{},7);
  t.drawSpecial(.016);sceneCheck();
  assert.equal(document.body.dataset.trip,'cabin');
  assert.ok(camera.position.y<3);
  until(()=>g.area.phase==='flight'&&g.area.t>14.5,{},6);
  t.drawSpecial(.016);sceneCheck();assert.equal(document.body.dataset.trip,'special');
  until(()=>g.area.phase==='landed',{},8);t.drawSpecial(.016);sceneCheck();
  assert.ok(Math.abs(t.focus().z+522)<.1);
  until(()=>g.area.kind==='town',{},4);sceneCheck();
  assert.equal(t.where().name,destination);assert.equal(g.riding,null);assert.equal(g.cars.length,3);
  g.action('drive');assert.equal(g.riding?.kind,'sedan');
  const z=g.riding.z;for(let i=0;i<90;i++)tick(gas);
  assert.ok(g.riding.z<z-3);
 });
}

test('Tatu City front door, lounge, exit and motorcycle',()=>{
 const {game:g,travel:t,click,sceneCheck}=setup();
 click('explore');click('homeVisit');sceneCheck();
 assert.equal(t.where().name,'Tatu City');assert.equal(g.area.kind,'home');
 g.action('interact');assert.equal(g.area.kind,'lounge');
 assert.equal(t.drawSpecial(.016),true);sceneCheck();
 g.action('interact');assert.equal(g.area.kind,'home');
 g.action('bike');assert.equal(g.riding?.kind,'bike');
});

function spar(g,until){
 const opponent=g.guards[0];assert.ok(opponent?.hp>0);
 until(()=>opponent.hp===0,()=>{
  const d=dist(g.hero,opponent);
  if(d<2.3&&!g.hero.cd)g.action('kick');
  if(d<1.85)return {};
  const a=turn(g.cam,angle(g.hero,opponent));
  return {x:Math.sin(a),y:Math.cos(a)};
 },20);
 assert.equal(g.status,'playing');
}

test('Nairobi bounty waits for custody and Eldoret protection pays once after a fight',()=>{
 const {game:g,travel:t,until,sceneCheck,events}=setup();
 const b=t.business,before=b.balance();
 const first=b.offers('bounty')[0];assert.ok(b.accept(first.id));
 assert.equal(t.where().name,'Nairobi');assert.equal(g.guards[0].identity,first.rival);sceneCheck();
 spar(g,until);
 assert.equal(b.balance(),before);assert.ok(b.active());
 g.action('interact');assert.equal(b.active(),null);assert.equal(g.guards.length,0);
 assert.equal(b.balance(),before+first.reward);
 assert.ok(events.some(e=>e.type==='toast'&&e.text.includes('police custody')));
 const second=b.offers('contract')[0];assert.ok(b.accept(second.id));
 assert.equal(g.area.to.name,'Eldoret');
 until(()=>g.area.kind==='town',gas);until(()=>!g.riding.speed,brake,2);
 g.action('drive');assert.equal(g.riding,null);assert.equal(g.guards[0].identity,second.rival);
 spar(g,until);until(()=>b.active()===null,{},2);
 assert.equal(b.finishFight(),0);assert.equal(b.balance(),before+first.reward+second.reward);
});

test('Land Cruiser starts in neutral and holds fifth through Nakuru and the next highway',()=>{
 const {game:g,travel:t,click,select,until,sceneCheck,tick}=setup();
 click('explore');click('roadsTab');select('roadPlace','Nakuru');click('byLandCruiser');
 assert.equal(g.riding.kind,'landcruiser');assert.equal(g.riding.gear,0);
 for(let i=0;i<90;i++)tick(gas);
 assert.equal(g.riding.speed,0);
 for(const [gear,target] of [[1,6],[2,11],[3,17],[4,23],[5,28]]){
  g.action('shiftUp');assert.equal(g.riding.gear,gear);
  until(()=>g.riding.speed>target,gas,5);
 }
 g.action('gear1');assert.equal(g.riding.gear,5);
 until(()=>g.area.kind==='town',gas);sceneCheck();
 assert.equal(t.where().name,'Nakuru');assert.equal(g.riding.gear,5);
 until(()=>g.area.kind==='road',gas,10);
 assert.equal(g.area.to.name,'Eldoret');assert.equal(g.riding.gear,5);
 until(()=>g.riding.speed===0,brake,3);
 assert.equal(g.riding.gear,5);
 tick(gas);assert.equal(g.riding.speed,0);
 g.action('gear1');tick(gas);assert.ok(g.riding.speed>0);
});

test('Manual SUV leaves the parking space at the house and in practice without hitting another vehicle',()=>{
 for(const fromHome of [false,true]){
  const {game:g,click,until,events}=setup();
  if(fromHome){click('explore');click('homeVisit');}else g.start(0,true);
  g.action('landcruiser');assert.equal(g.riding?.kind,'landcruiser');assert.equal(g.riding.gear,0);
  g.action('gear1');until(()=>g.area?.kind==='road',gas,20);
  assert.equal(g.riding.gear,1);assert.equal(events.some(e=>e.type==='collision'),false);
 }
});

test('Inspector General case needs two flights, arrest in Manhattan and a single Nairobi handover',()=>{
 const {game:g,travel:t,until,sceneCheck,camera}=setup(),b=t.business;
 assert.equal(b.progressNY('handover'),false);
 assert.ok(b.accept('ny'));assert.equal(g.area.phase,'gate');assert.equal(g.area.to.code,'JFK');
 for(const leg of ['outbound','return']){
  assert.equal(b.stageNY(),leg);assert.equal(b.balance(),24000);
  assert.equal(g.area.custody,leg==='return');
  g.action('interact');
  until(()=>g.area.phase==='flight'&&g.area.t>8,{},14);
  t.drawSpecial(.016);sceneCheck();
  assert.equal(document.body.dataset.trip,'cabin');
  until(()=>g.area.t>21,{},17);
  t.drawSpecial(.016);sceneCheck();
  assert.ok(camera.position.y>=50);
  assert.equal(g.area.phase,'flight');assert.equal(b.balance(),24000);
  until(()=>g.area.phase==='landed',{},15);
  t.drawSpecial(.016);sceneCheck();
  if(leg==='outbound'){
   until(()=>g.area.kind==='town',{},4);sceneCheck();
   assert.equal(g.area.place.code,'JFK');assert.equal(b.stageNY(),'search');
   assert.equal(g.guards.length,1);
   g.action('interact');assert.equal(b.stageNY(),'search','no distant arrests');
   until(()=>dist(g.hero,g.guards[0])<2.75,gas,10);
   g.action('interact');assert.equal(g.area.phase,'gate');assert.equal(g.area.to.code,'NBO');
  }else{
   until(()=>g.area.phase==='handover',{},4);
   assert.equal(b.balance(),24000);t.drawSpecial(.016);sceneCheck();
   g.action('interact');assert.equal(b.balance(),274000);
   assert.equal(g.area.place.code,'NBO');assert.equal(b.stageNY(),null);
   assert.equal(b.progressNY('handover'),false);assert.equal(b.balance(),274000);
  }
 }
});

test('Delta Baltimore rescue, payment on handover, flight back to JFK and next call',()=>{
 const {game:g,travel:t,until,sceneCheck,click,select,tick}=setup(),b=t.business;
 click('usQuick');assert.equal(ui('usCity').value,'MD-baltimore');
 ui('usSearch').value='cleveland';ui('usSearch').oninput();assert.equal(ui('usCity').value,'OH-cleveland');
 ui('usSearch').value='';ui('usSearch').oninput();select('usCity','MD-baltimore');
 click('usAccept');assert.equal(g.area.phase,'gate');assert.equal(g.area.carrier,'Delta');assert.equal(g.area.place.code,'JFK');
 assert.ok(!g.hero.armed);assert.equal(g.area.custody,false);g.action('interact');
 until(()=>g.area.phase==='flight'&&g.area.t>7);
 t.drawSpecial(.016);sceneCheck();assert.equal(document.body.dataset.trip,'cabin');
 until(()=>g.area.kind==='town');tick();t.drawSpecial(.016);sceneCheck();
 assert.ok(g.area.us);assert.equal(g.area.place.code,'BWI');assert.ok(g.hero.armed);assert.equal(g.hero.ammo,8);
 assert.equal(g.guards[0].mode,'assault');assert.equal(g.guards[0].victim.side,1);
 const target=g.guards[0];g.action('interact');assert.equal(b.balance(),24000);
 until(()=>dist(g.hero,target)<11,gas,5);assert.equal(target.mode,'aim');
 g.action('shoot');assert.equal(target.armed,false);assert.equal(g.hero.ammo,7);
 until(()=>!g.hero.cd);g.action('shoot');tick();assert.equal(target.hp,0);
 assert.equal(b.usCase().stage,3);assert.equal(b.balance(),24000);
 g.action('interact');assert.equal(b.balance(),24000);
 until(()=>dist(g.hero,target)<2.8,gas);t.drawSpecial(.016);sceneCheck();
 g.action('interact');assert.equal(b.balance(),69000);assert.equal(g.area.usReturn,true);assert.equal(g.area.to.code,'JFK');
 assert.ok(ui('chapter').textContent.includes('69,000'));assert.equal(b.usCase().stage,0);
 g.action('interact');until(()=>g.area.kind==='town');assert.ok(g.area.hub);assert.equal(g.area.place.code,'JFK');
 assert.ok(!g.hero.armed);assert.equal(b.balance(),69000);assert.equal(b.stageNY(),null);
 g.action('interact');assert.ok(t.atlas.visible);select('usCity','IL-chicago');click('usAccept');
 assert.equal(g.area.to.code,'ORD');assert.equal(g.area.carrier,'Delta');
});

test('Manhattan local patrol needs no flight and preserves the Inspector General case',()=>{
 const {game:g,travel:t,until,click,tick}=setup(),b=t.business;
 b.accept('ny');b.progressNY('outbound');
 b.acceptUS('NY-new-york');assert.equal(g.area.kind,'town');assert.ok(g.area.us);
 const v=g.guards[0];tick();assert.equal(v.mode,'assault');
 until(()=>dist(g.hero,v)<2.06,gas);
 for(let i=0;i<3&&v.hp;i++){
  g.action('kick');until(()=>!g.hero.cd&&g.hero.mode==='idle',{},2);
  if(v.hp)until(()=>dist(g.hero,v)<2.06,gas);
 }
 assert.equal(v.hp,0);assert.equal(g.hero.ammo,8);
 until(()=>dist(g.hero,v)<3,gas);g.action('interact');
 assert.equal(g.area.hub,true);assert.equal(b.stageNY(),'search');
 assert.equal(b.usCase().index,1);assert.ok(b.balance()>24000);
 b.accept('ny');assert.equal(g.area.job.id,'ny');assert.ok(!g.hero.armed);
});

import {courses} from '../chapter1/world.js';
test('Pursuit board offers unique courses across the six inhabited continents',()=>{
 assert.equal(new Set(courses.map(p=>p.key)).size,courses.length);
 assert.equal(new Set(courses.map(p=>p.region)).size,6);
 assert.equal(courses.length,313);
 for(const name of ['Nairobi','Eldoret','Tatu City','Baltimore','London','Tokyo','Sydney','Rio de Janeiro'])assert.ok(courses.some(p=>p.name===name));
});
function stopConvoy(g,t,until,tick,sceneCheck,manualReload){
 until(()=>g.area.phase==='vehicles',{},4);
 const {convoy,targets,volleyCount}=g.area;
 assert.ok(g.hero.armed);
 assert.deepEqual(targets.map(v=>v.max),[3,2,2,1,1]);
 for(const [i,v] of [convoy.heli,convoy.car,convoy.backup,...convoy.bikes].entries()){
  assert.equal(targets[i],v);
  assert.equal(v.hp,v.max);assert.ok(!v.destroyed);
 }
 assert.equal(g.area.locked,convoy.heli);
 for(const i of [1,2,3,4,0]){
  g.action('cycle');tick();
  assert.equal(g.area.locked,targets[i]);
 }
 assert.equal(g.hero.ammo,6);
 g.action('interact');g.action('kick');tick();
 assert.equal(g.area.phase,'vehicles');assert.equal(g.hero.ammo,6);
 let rounds=6,reloads=0;
 for(const [index,v] of targets.entries()){
  until(()=>g.area.locked===v&&!g.hero.cd&&g.hero.mode!=='hurt',{},4);
  if(manualReload&&index===1){
   g.action('reload');assert.ok(g.hero.reload>0);
   until(()=>!g.hero.reload,{},3);
   assert.equal(g.hero.ammo,8);rounds=8;reloads++;
  }
  for(let hp=v.max;hp>0;hp--){
   until(()=>!g.hero.cd&&g.hero.mode!=='hurt',{},3);
   if(!rounds){
    if(!g.hero.reload)g.action('shoot');
    assert.equal(v.hp,hp,'Empty magazine does not inflict damage');
    assert.ok(g.hero.reload>0);
    until(()=>!g.hero.reload,{},3);
    assert.equal(g.hero.ammo,8);rounds=8;reloads++;
   }
   until(()=>!g.hero.cd&&g.hero.mode!=='hurt',{},3);
   assert.equal(g.area.locked,v);
   g.action('shoot');tick();
   assert.equal(g.hero.ammo,--rounds);
   assert.equal(v.hp,hp-1);assert.equal(!!v.destroyed,hp===1);
   g.action('shoot');
   assert.equal(g.hero.ammo,rounds,'Cooldown prevents double firing');
  }
  if(index===0){
   until(()=>v.wreckAge>=.3,{},2);
   t.drawSpecial(.016);sceneCheck();
  }
  if(index===1||index===4){t.drawSpecial(.016);sceneCheck();}
 }
 assert.equal(reloads,1);assert.equal(rounds,manualReload?2:5);
 assert.ok(targets.every(v=>v.destroyed&&v.hp===0));
 assert.ok(g.area.volleyCount>volleyCount,'Remaining vehicles return fire on foot');
 return rounds;
}
for(const [city,kind,right] of [['Nairobi','sedan',false],['Baltimore','bike',true],['Tokyo','landcruiser',false]]){
 test('Pursuit, incoming fire, controlled stop, riders, five vehicle wrecks, melee and single payout in '+city,()=>{
  const {game:g,travel:t,until,tick,select,click,sceneCheck,events,scene}=setup(),b=t.business;
  const dest=courses.find(p=>p.name===city),before=b.balance();
  click('worldQuick');ui('worldSearch').value=city;ui('worldSearch').oninput();
  assert.equal(ui('worldCity').value,dest.key);
  select('worldRide',kind);click('startChase');
  assert.equal(g.riding.kind,kind);assert.ok(!g.hero.armed);
  g.action('drive');assert.ok(g.riding);assert.equal(g.hero.ammo,8);
  t.drawSpecial(.016);sceneCheck();
  if(kind==='landcruiser')g.action('shiftUp');
  until(()=>g.area.metres>=304,()=>{
   if(g.riding.manual&&g.riding.rpm>3700&&g.riding.gear<5)g.action('shiftUp');
   return {y:1,x:right&&g.area.metres<65?1:0};
  },38);
  assert.equal(g.area.phase,'drive');assert.ok(g.hero.hp>0);
  assert.equal(g.area.volleyCount,4);
  assert.deepEqual(g.area.targets.map(v=>v.shots),[2,1,1,0,0],'Helicopter and both cars fire on the road');
  const volleys=events.filter(e=>e.type==='volley');
  assert.equal(volleys.length,4);
  const lost=volleys.reduce((sum,e)=>sum+e.damage,0);
  assert.equal(g.hero.hp,100-6*g.area.impacts-lost,'Only hits and sideswipes decrease health');
  if(!right)assert.ok(lost>0,'Straight driving leaves Lance exposed to incoming fire');
  g.action('interact');assert.ok(g.area.parking);g.action('drive');
  assert.ok(g.riding);until(()=>g.area.phase==='shoot',{},6);
  assert.equal(g.riding,null);assert.ok(g.hero.armed);assert.equal(g.guards.length,2);
  const car=g.cars.find(c=>c.kind===kind);
  assert.ok(Math.abs(car.x)>7&&car.speed===0);assert.equal(Math.sign(car.x),right?1:-1);
  t.drawSpecial(.016);sceneCheck();g.action('interact');assert.equal(b.balance(),before);
  for(let i=0;i<2;i++){
   assert.ok(g.sidearmTarget());g.action('shoot');
   until(()=>!g.hero.cd);assert.equal(g.hero.ammo,7-i);
  }
  const remaining=stopConvoy(g,t,until,tick,sceneCheck,kind==='sedan');
  assert.equal(b.balance(),before);
  until(()=>g.area.phase==='fight',{},4);assert.equal(g.guards.length,4);
  assert.equal(events.filter(e=>e.type==='vehicleHit').length,9);
  assert.equal(events.filter(e=>e.type==='falling').length,1);
  const blasts=events.filter(e=>e.type==='blast');
  assert.equal(blasts.length,5);
  t.drawSpecial(.016);
  for(const id of ['Pursuit sedan','Pursuit bike','Pursuit helicopter']){
   const wreck=scene.getObjectByName(id);
   assert.ok(wreck);
   let checked=0;
   wreck.traverseVisible(o=>{
    if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
    const c=o.material.color;
    assert.ok(Math.max(c.r,c.g,c.b)<.17,id+' wreck has an overbright material');
    checked++;
   });
   assert.ok(checked>0,id+' should have a visible wreck');
  }
  assert.equal(new Set(blasts.map(e=>e.vehicle)).size,5,'One blast per destroyed target');
  assert.ok(!g.hero.armed);g.action('shoot');assert.equal(g.hero.ammo,remaining);
  t.drawSpecial(.016);sceneCheck();
  for(let n=0;n<14&&g.guards.some(v=>v.hp);n++){
   until(()=>!g.hero.cd&&g.hero.mode!=='hurt'&&!!g.target(2.3),{},9);
   g.action(n%2?'kick':'punch');for(let i=0;i<27;i++)tick();
  }
  until(()=>g.area.phase==='secure',{},2);
  assert.equal(b.balance(),before);t.drawSpecial(.016);sceneCheck();
  g.action('interact');assert.equal(g.area.phase,'complete');
  assert.equal(b.balance(),before+dest.reward);assert.equal(b.closeChase(g.area.ticket),false);
  assert.equal(b.chaseRecord().closed,1);
  g.action('interact');assert.ok(t.atlas.visible);
  click('atlasClose');assert.equal(g.status,'playing');
  t.restart();assert.equal(g.area.phase,'drive');assert.equal(g.riding.kind,kind);
  assert.equal(b.balance(),before+dest.reward);t.reset();
 });
}

function movingPursuit(kind){
 const run=setup(),{game:g,click,select}=run;
 click('worldQuick');select('worldRide',kind);click('startChase');
 const ride=g.riding,a=g.area,p=g.hero;
 assert.equal(ride.kind,kind);assert.equal(a.phase,'drive');
 assert.equal(a.locked,a.convoy.heli);assert.equal(p.ammo,8);
 if(ride.manual)g.action('shiftUp');
 function throttle(){
  assert.equal(g.riding,ride);assert.ok(!a.parking);
  if(ride.manual&&ride.rpm>3700&&ride.gear<5)g.action('shiftUp');
  return gas;
 }
 function target(v){
  for(let n=0;n<5&&a.locked!==v;n++)g.action('cycle');
  assert.equal(a.locked,v,'Live vehicles must be selectable from the driver’s seat');
 }
 function fire(){
  run.until(()=>!p.cd&&!p.reload,throttle,4);
  const v=a.locked,hp=v.hp,ammo=p.ammo;
  assert.ok(ride.speed>0&&ammo>0&&!v.destroyed);
  g.action('shoot');g.action('shoot');
  assert.equal(p.ammo,ammo-1,'Recoil prevents a second shot in the same tick');
  assert.equal(v.hp,hp-1);assert.equal(v.destroyed,hp===1);
  assert.equal(g.riding,ride);assert.ok(ride.speed>0);
  assert.ok(!a.locked||!a.locked.destroyed);
  run.tick(throttle());
 }
 return {...run,ride,a,p,throttle,target,fire};
}

for(const kind of ['sedan','bike','landcruiser']){
 test(kind+' clears the convoy while driving and collects a single automatic payout',()=>{
  const {game:g,travel:t,tick,until,sceneCheck,events,ride,a,p,throttle,target,fire}=movingPursuit(kind);
  const b=t.business,before=b.balance();
  // A late fight must also work after passing the old forced stop.
  const late=kind==='bike';
  // Weave away from each warning to keep the bike intact on the long run.
  until(()=>a.metres>=(late?430:12),()=>({...throttle(),x:late&&a.fireWarning?(a.volleyCount%2?-1:1):0}),35);
  if(late)assert.equal(a.damage.integrity,100,'Avoided fire must not damage the bike');
  assert.equal(a.phase,'drive');assert.ok(ride.speed>0);
  g.status='paused';g.action('shoot');g.action('cycle');
  assert.equal(p.ammo,8);assert.equal(a.locked,a.convoy.heli);g.status='playing';
  target(a.convoy.car);
  const start=a.metres;
  for(let i=0;i<9;i++){
   fire();
   if(i===0){
    assert.equal(a.convoy.car.hp,1);assert.equal(a.convoy.heli.hp,3);
    if(ride.manual){
     until(()=>!p.cd,throttle,2);g.action('reload');assert.ok(p.reload>0);
    }
   }
   if(i===7&&!ride.manual){
    assert.equal(p.ammo,0);assert.ok(p.reload>0,'Empty magazine triggers reload');
   }
   if(p.reload){
    const next=a.locked,hp=next.hp,m=a.metres;
    g.action('shoot');until(()=>!p.reload,throttle,3);
    assert.equal(next.hp,hp);assert.equal(p.ammo,8);assert.ok(a.metres>m);
   }
   if(i===3||i===8){t.drawSpecial(.016);sceneCheck();}
  }
  assert.ok(a.metres>start);assert.ok(a.targets.every(v=>v.destroyed));
  assert.equal(b.balance(),before);
  if(!late)assert.ok(a.metres<300,'Early clear still requires reaching the finish');
  const attacks=a.volleyCount,impacts=a.impacts;
  until(()=>a.phase==='escaped',throttle,30);
  assert.ok(a.metres>=300);assert.equal(g.riding,ride);assert.equal(g.guards.length,0);
  if(ride.manual)assert.equal(ride.gear,5);
  assert.equal(a.volleyCount,attacks);assert.equal(a.impacts,impacts);
  assert.equal(events.filter(e=>e.type==='blast').length,5);
  assert.equal(b.balance(),before+a.place.reward);assert.equal(b.chaseRecord().closed,1);
  const ammo=p.ammo;
  g.action('shoot');for(let i=0;i<100;i++)tick(gas);
  assert.equal(p.ammo,ammo);assert.equal(b.closeChase(a.ticket),false);
  assert.equal(b.balance(),before+a.place.reward);
  t.restart();assert.equal(g.hero.ammo,8);assert.ok(g.area.targets.every(v=>v.hp===v.max));
  assert.equal(b.balance(),before+a.place.reward);t.reset();
 });
}

test('Damage, surviving riders and drivers carry over to an optional roadside fight',()=>{
 const {game:g,travel:t,tick,until,events,a,p,throttle,target,fire}=movingPursuit('sedan');
 const b=t.business,before=b.balance(),{heli,car,bikes}=a.convoy;
 // Shooting from the starting position and then driving must share one magazine.
 g.action('shoot');assert.equal(heli.hp,2);assert.equal(p.ammo,7);
 until(()=>a.metres>=10,throttle);target(car);fire();fire();target(bikes[0]);fire();
 until(()=>a.metres>=305,throttle);
 assert.equal(car.shots,0,'A destroyed gunner cannot shoot from a wreck');
 assert.equal(heli.hp,2);assert.equal(p.ammo,4);
 g.action('interact');assert.ok(a.parking);
 const hp=a.targets.map(v=>v.hp);
 g.action('shoot');tick();assert.equal(p.ammo,4);
 until(()=>a.phase==='shoot',{},6);
 assert.deepEqual(a.targets.map(v=>v.hp),hp);
 assert.equal(g.riding,null);assert.equal(g.guards.filter(v=>v.hp&&v.armed).length,1);
 assert.ok(g.sidearmTarget());g.action('shoot');
 until(()=>a.phase==='vehicles',{},4);
 assert.equal(a.locked,heli);assert.equal(heli.hp,2);
 for(let i=0;i<5;i++){
  until(()=>!p.cd&&!p.reload&&p.mode!=='hurt',{},4);
  assert.ok(a.locked&&!a.locked.destroyed);
  g.action('shoot');tick();
 }
 until(()=>a.phase==='fight',{},5);
 assert.equal(g.guards.filter(v=>v.hp).length,1);
 assert.equal(events.filter(e=>e.type==='blast').length,5);
 for(let n=0;n<5&&g.guards.some(v=>v.hp);n++){
  until(()=>!p.cd&&p.mode!=='hurt'&&g.target(2.3),{},9);
  g.action('kick');for(let i=0;i<27;i++)tick();
 }
 until(()=>a.phase==='secure',{},3);assert.equal(b.balance(),before);
 g.action('interact');assert.equal(a.phase,'complete');
 assert.equal(b.balance(),before+a.place.reward);assert.equal(b.chaseRecord().closed,1);
 t.reset();
});

// Only normal game inputs. Leave every enemy alive and hold a straight line.
for(const [kind,hits] of [['bike',4],['sedan',5],['landcruiser',6]]){
 for(const bail of [true,false])test(kind+' takes progressive damage and '+(bail?'escapes on foot':'explodes with Lance inside'),()=>{
  const {game:g,travel:t,until,tick,sceneCheck,events,a,p,throttle,scene}=movingPursuit(kind);
  const balance=t.business.balance(),d=a.damage;
  let hp=100;
  for(let i=1;i<=hits;i++){
   until(()=>d.hits>=i,throttle,30);
   assert.ok(d.integrity<hp);hp=d.integrity;
   assert.equal(d.burning,i===hits);t.drawSpecial(.05);sceneCheck();
   assert.ok(scene.getObjectByName('Engine smoke and flames').visible);
  }
  assert.equal(a.phase,'fire');assert.equal(d.integrity,0);assert.equal(d.fuse,6);
  assert.equal(ui('usePlace').hidden,false);
  g.status='paused';g.action('interact');for(let n=0;n<120;n++)tick();
  assert.equal(d.fuse,6);assert.equal(d.bailed,false);g.status='playing';
  if(bail){
   if(kind==='landcruiser')until(()=>d.fuse<.05);
   g.action(kind==='bike'?'drive':'interact');
   assert.ok(d.bailed);
  }
  until(()=>d.exploded,{},7);t.drawSpecial(.02);sceneCheck();
  assert.equal(d.burning,false);assert.equal(d.fuse,0);
  assert.equal(g.riding,null);
  until(()=>g.status==='down'||a.phase==='shoot',{},3);
  assert.equal(events.filter(e=>e.type==='blast'&&e.player).length,1);
  assert.equal(t.business.balance(),balance);
  if(bail){
   assert.ok(p.hp>0&&p.armed);assert.equal(g.status,'playing');
   assert.equal(g.guards.length,2);
   assert.ok(g.sidearmTarget());g.action('shoot');until(()=>!p.cd);g.action('shoot');
   until(()=>a.phase==='vehicles',{},5);assert.equal(a.locked,a.convoy.heli);
  }else{
   assert.equal(g.status,'down');assert.equal(p.hp,0);
   g.action('interact');assert.equal(d.bailed,false);
  }
  t.restart();
  assert.ok(g.riding&&g.status==='playing');assert.equal(g.area.damage.integrity,100);
  assert.ok(!g.area.damage.exploded);t.drawSpecial(.016);sceneCheck();
  t.reset();assert.ok(!scene.getObjectByName('Vehicle damage'));
 });
}

test('Home tour visits five rooms, loops, pauses and cleans up on exit',()=>{
 const {travel:t,game:g,scene,sceneCheck,tick}=setup();
 t.inside();const a=g.area;
 assert.ok(a.guided);
 const seen=new Set();
 for(let i=0;i<410;i++){
  tick();t.drawSpecial(.1);
  if(!seen.has(a.room)){seen.add(a.room);sceneCheck();}
  if(a.room==='dinner')assert.ok(scene.getObjectByName('grilled sirloin').visible);
 }
 assert.deepEqual([...seen],['lounge','dinner','study','suite','pool']);
 assert.equal(a.room,'lounge');t.room(-1);assert.equal(a.room,'pool');
 assert.equal(a.guided,false);t.room(2);assert.equal(a.room,'dinner');
 t.drawSpecial(3.27);
 const time=a.roomTime;t.drawSpecial(0);assert.equal(a.roomTime,time);
 assert.ok(scene.getObjectByName('steak bite').visible);
 g.action('interact');assert.equal(g.area.kind,'home');
 assert.ok(!scene.getObjectByName('grilled sirloin'));
 assert.equal(scene.getObjectByName('dinner fork').visible,false);
});

test('Walk each way through the doors, avoid furniture, change, swim, sleep and return to the driveway',()=>{
 const {game:g,travel:t,tick,until,sceneCheck,scene}=setup();
 t.housePlay('lounge',true);
 const p=g.hero,a=g.area;
 const walk=(x,y,n)=>{for(let i=0;i<n;i++)tick({x,y});};
 const button=id=>{
  const find=e=>e.id===id?e:e.children?.map(find).find(Boolean);
  const el=find(document.body);assert.ok(el,id);el.onclick();
 };
 const render=()=>{t.drawSpecial(1/60);sceneCheck();};
 walk(1,0,10);assert.equal(p.x,0);
 button('homeStart');assert.ok(!a.welcome);
 for(const expected of ['dinner','study','pool','bath','suite','garage','lounge']){
  until(()=>a.room===expected,{x:1},5);render();
 }
 walk(1,0,115);walk(0,1,250);
 assert.ok(p.z>0&&p.z<.5,'Lounge table stops movement');
 walk(0,-1,132);
 for(const room of ['garage','suite','bath','pool'])until(()=>a.room===room,{x:-1},6);
 t.houseAction('interact');assert.equal(a.activity,'swim');render();
 walk(0,1,570);assert.ok(p.z< -6&&p.z> -6.5);
 walk(1,0,600);assert.ok(p.x>2&&p.x<2.8);render();
 t.houseAction('interact');assert.equal(a.activity,'walk');assert.ok(p.z>1.9);
 t.houseAction('center');assert.equal(a.room,'suite');render();
 button('wear-sport');assert.equal(a.outfit,'sport');render();
 t.houseAction('interact');render();assert.equal(a.activity,'sleep');
 assert.equal(scene.getObjectByName('Turned-down quilt').visible,true);
 button('homeAct');render();assert.equal(a.activity,'walk');assert.equal(a.outfit,'sport');
 button('house-dinner');button('homeAct');walk(0,0,295);render();
 assert.equal(a.activity,'dinner');assert.ok(scene.getObjectByName('steak bite').visible);
 button('leaveHouse');assert.equal(g.area.kind,'home');assert.ok(!scene.getObjectByName('Moving water'));
 g.action('interact');assert.equal(g.area.outfit,'sport');render();t.reset();
});

test('Samson can steal the selected world contract, throw Lance, and only lose to a pin',()=>{
 const {game:g,travel:t,until,sceneCheck,click,select,tick}=setup();
 const b=t.business;
 const place=courses.find(o=>o.name==='Baltimore');
 click('worldQuick');select('worldCity',place.key);select('worldRide','bike');click('challengeSamson');
 assert.equal(g.area.place.name,place.name);assert.equal(g.area.kind,'samson');
 const draw=()=>{t.drawSpecial(1/60);sceneCheck();};
 draw();assert.equal(b.rival.status(place.key),'stolen');
 const hit=t.boutAction;
 hit('interact');hit('interact');hit('shoot');
 const f=g.area.samson;
 until(()=>g.area.phase==='throw',()=>{
  if(g.time%.5<.012)hit(g.time%1<.5?'punch':'kick');
  assert.equal(f.hp,100);return {};
 },12);draw();
 until(()=>g.area.phase==='lost',{},3);draw();
 assert.equal(g.hero.hp,0);assert.equal(g.hero.mode,'thrown');
 assert.equal(b.balance(),24000);assert.equal(b.rival.snapshot().losses,1);
 hit('interact');assert.equal(g.area.phase,'intro');
 hit('interact');until(()=>g.area.ready,{block:true},4);draw();hit('interact');
 assert.equal(g.area.phase,'pin');assert.equal(g.hero.mode,'wrestle');
 assert.equal(g.area.samson.mode,'pinned');until(()=>g.area.phase==='won',{},3);draw();
 assert.equal(b.rival.status(place.key),'returned');assert.equal(b.balance(),24000);
 assert.equal(b.rival.snapshot().wins,1);
 hit('interact');tick();assert.equal(g.area.kind,'chase');assert.equal(g.riding.kind,'bike');
 assert.equal(g.area.place.key,place.key);assert.equal(g.area.phase,'drive');draw();t.reset();
});

test('Samson intercepts the next chase and a protection job, including through board changes',()=>{
 const {game:g,travel:t,until,click,select}=setup(),b=t.business;
 const first=b.openChase(courses[0].key,'sedan');
 assert.ok(b.closeChase(first));
 const place=courses.find(o=>o.name==='Tokyo');
 click('worldQuick');select('worldCity',place.key);click('startChase');
 assert.equal(g.area.kind,'samson');assert.equal(b.rival.status(place.key),'stolen');
 click('boutBoard');assert.equal(ui('startChase').textContent,'Recover contract');click('startChase');
 assert.equal(g.area.kind,'samson');
 assert.ok(b.accept('c2'));assert.equal(g.area.contract.id,'protection/c2');
 assert.equal(g.area.place.name,'Thika');assert.ok(!b.active());assert.equal(b.finishFight('c2'),0);
 t.boutAction('interact');until(()=>g.area.phase==='windup',{},3);
 until(()=>g.area.elapsed>.73,{},2);t.boutAction('dodge');
 until(()=>g.area.ready,{},3);t.boutAction('interact');
 until(()=>g.area.phase==='won',{},3);t.boutAction('interact');
 assert.equal(b.active().id,'c2');assert.equal(g.area.place.name,'Thika');
 assert.equal(g.area.kind,'town');assert.equal(b.rival.status(place.key),'stolen');t.reset();
});
