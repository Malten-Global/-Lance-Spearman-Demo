import {cabin} from './cabin.js?v=051';
import {insideCabin,CABIN_START,CABIN_SECONDS,FLIGHT_SECONDS} from './flight-timing.js?v=051';
import {advance} from './transmission.js?v=051';
import * as T from './three.module.js';
import {stop,route,nextStop,centre} from './routes.js?v=050';
import {makeFighter,angle,turn,dist,clamp} from './simulation.js?v=051';
import {createBusiness} from './business.js?v=050';
import {setupAtlas} from './atlas.js?v=051';
import {countryside} from './countryside.js?v=050';
import {residence,lounge} from './residence.js?v=050';
import {town} from './town.js?v=050';
import {airport} from './airport.js?v=050';
import {aircraft} from './aircraft.js?v=050';
import {highway} from './highway.js?v=050';
import {makeStreets} from './streets.js?v=050';

const $=id=>document.getElementById(id);
const {abs,cos,sin,PI,min,max}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const cash=n=>'KSh '+n.toLocaleString('en-US');
const base=stop('Nairobi'),house=stop('Tatu City');
const townLots=[-17,17].flatMap(x=>[-17,17].map(z=>({x,z,w:16,d:16})));
const courtyard=[{x:0,z:0,w:19,d:11.2}];
const door={x:0,z:7};
const natural=p=>countryside(p.zone,81+p.id*293,p.name);
const write=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str;};

export function travelSystem({scene,cbd,blocks,game,controls,sound,toast,hero,cars,camera,rideUI}){
 const region=new T.Group();
 scene.add(region);
 let jet,ramp,air,seats,departureView,arrivalView,action=null,disposeList=[],retainedGear=null;
 const where=()=>game.area?.place||base;
 const focus=()=>$('view').focus({preventScroll:true});
 const storage={getItem:key=>localStorage.getItem(key),setItem:(key,v)=>localStorage.setItem(key,v)};
 const business=createBusiness(storage,()=>where().name,accept);
 const atlas=setupAtlas({game,controls,sound,business,where,depart,gate,home,focus});
 $('usePlace').onclick=()=>{if(game.status==='playing')use();};
 // Only the district currently occupied is resident. Keep the CBD and vehicle pools.
 function reset(){
  const textures=new Set(),geometries=new Set(),materials=new Set();
  for(const child of disposeList)child.traverse(o=>{
   if(o.geometry)geometries.add(o.geometry);
   if(o.isInstancedMesh)o.dispose();
   if(o.material)for(const m of [o.material].flat()){
    materials.add(m);if(m.map&&!m.map.userData.shared)textures.add(m.map);
   }
  });
  for(const resource of [...textures,...geometries,...materials])resource.dispose();
  if(seats)scene.remove(seats.root);
  region.visible=true;region.clear();disposeList=[];
  seats=jet=ramp=air=departureView=arrivalView=action=null;
  cbd.visible=true;document.body.dataset.trip='';$('usePlace').hidden=true;
 }
 function add(obj){region.add(obj);disposeList.push(obj);}
 function begin(a,kind){
  // Keep a held key or captured touch button down through a district change.
  const throughDrive=!!kind&&game.riding?.kind===kind;
  retainedGear=throughDrive?game.riding.gear:null;
  reset();a.interact=use;
  if(!throughDrive)controls.reset();
  cbd.visible=a.kind==='town'&&a.place===base;
  a.throughDrive=throughDrive;
  game.start(0,false,a);
  delete a.throughDrive;
  if(a.kind==='airport'||a.kind==='lounge'){
   document.body.dataset.trip=a.kind==='lounge'?'room':'special';
   game.cars.length=0;
  }else document.body.dataset.trip=a.kind;
 }
 function equipped(kind,x,z,a,speed=0){
  const v=game.cars.find(c=>c.kind===kind);
  // Keep a manually selected ratio on continuous journeys, even in town.
  if(retainedGear!==null&&(v.manual||speed>0))v.gear=retainedGear;
  Object.assign(v,{x,z,a,speed});advance(v,0,{y:0},game.area.kind==='road');game.riding=v;game.cam=a;game.camAge=3;
  Object.assign(game.hero,{x,z,a});rideUI();
 }
 function home(kind=null){
  begin({kind:'home',place:house,blocks:courtyard},kind);
  add(natural(house));add(residence());
  Object.assign(game.hero,{x:0,z:9});
  for(const v of game.cars){
   const [x,z]=v.manual?[2.25,12.8]:[v.kind==='bike'?4.45:-4,10.4];
   Object.assign(v,{x,z,a:PI});
   if(kind===v.kind)equipped(kind,x,z,PI);
  }
 }
 function inside(){
  begin({kind:'lounge',place:house,blocks:[]});add(lounge());
  Object.assign(game.hero,{x:-1.25,z:.5,a:PI-.4});
  toast('Home  /  Health restored',1.8);
 }
 function accept(job){
  atlas.close();
  const p=stop(job.town);
  if(where()===p)arrive(p);
  else depart(p,game.riding?.kind||'sedan');
 }
 function arrive(place,kind=null,retainSpeed=0){
  if(place===house)return home(kind);
  const job=business.active()?.town===place.name?business.active():null;
  const a={kind:'town',place,blocks:place===base?blocks:townLots,job};
  begin(a,kind);
  if(place!==base){
   add(natural(place));const district=new T.Group();makeStreets(district,true);
   district.add(town(place));add(district);
  }
  if(kind){
   equipped(kind,-2,21,0,min(8,max(0,retainSpeed)));
   // The two parked vehicles stay clear of the inbound lane.
   for(const [i,v] of game.cars.filter(v=>v!==game.riding).entries())
    Object.assign(v,{x:i?4.65:-5.7,z:15,a:0});
  }
  if(job){
   const g=makeFighter(.36,-1.4);g.hp=g.max=job.type==='bounty'?4:5;
   g.identity=job.rival;game.guards.push(g);
  }
  toast(place.name+'  /  '+place.county+' County',2);
 }
 function depart(to,kind='sedan',speed=0,from=where()){
  if(to===from)return arrive(to,kind);
  begin({kind:'road',place:from,to,bounds:700,blocks:[],via:route(from.name,to.name)},kind);
  add(natural(to));add(highway(from,to));
  equipped(kind,-2.25,0,0,max(0,speed));
  for(const [i,v] of game.cars.filter(v=>v!==game.riding).entries())
   Object.assign(v,{x:7.5,z:25+i*7});
 }
 function gate(place,to,carrier){
  air={kind:'airport',place,to,carrier,bounds:700,blocks:[],phase:'gate',t:0};
  const a=air;begin(a);air=a;
  departureView=natural(place);add(departureView);
  seats=cabin(carrier);scene.add(seats.root);seats.root.visible=false;disposeList.push(seats.root);
  ramp=airport(place,carrier,to);jet=aircraft(carrier);
  add(ramp.root);add(jet.root);
  Object.assign(game.hero,{x:-5.8,z:-7.5,a:PI/2});hud();
 }
 function use(){
  if(!game.area||game.riding)return false;
  const a=game.area;
  if(a.kind==='lounge'){home();return true;}
  if(a.kind==='home'&&dist(game.hero,door)<3.05){inside();return true;}
  if(a.kind==='airport'){
   if(a.phase==='gate'){a.phase='boarding';a.t=0;}
   return true;
  }
  if(a.job&&a.job.type==='bounty'&&game.guards[0]?.hp===0&&dist(game.hero,game.guards[0])<3.7){
   finish(a,true);return true;
  }
  return false;
 }
 function finish(a,arrest){
  const payout=business.finishFight(a.job.id);
  a.job=null;game.guards.length=0;$('pins').replaceChildren();
  if(payout)toast((arrest?'In police custody':'Contract complete')+'  /  +'+cash(payout),4);
 }
 function restart(){
  const a=game.area;if(!a)return false;
  if(a.kind==='airport')gate(a.place,a.to,a.carrier);
  else if(a.kind==='road')depart(a.to,game.riding?.kind||'sedan',0,a.place);
  else arrive(a.place);
  return true;
 }
 function board(dt){
  const a=air,p=game.hero;
  game.time+=dt;a.t+=dt;
  if(a.phase==='boarding'){
   const u=clamp(a.t/2.6,0,1);
   p.x=-5.8+4.95*u;p.y=.05+1.4*clamp((u-.23)/.66,0,1);
   if(u>=1){a.phase='flight';a.t=0;ramp.stairs.visible=false;}
  }else if(a.phase==='flight'){
   const f=clamp(a.t/FLIGHT_SECONDS,0,1),travel=smooth(f);
   if(insideCabin(a)&&!arrivalView){
    departureView.visible=false;arrivalView=natural(a.to);add(arrivalView);
   }
   const lift=smooth((f-.15)/.24)*(1-smooth((f-.64)/.22));
   jet.root.position.set(0,34*lift,-522*travel);
   jet.root.rotation.set(.16*sin(2*PI*f)*lift,0,.12*sin(f*PI*3)*lift);
   if(f===1){a.phase='landed';a.t=0;ramp.arrivalStairs.visible=true;}
  }else if(a.phase==='landed'){
   const u=clamp(a.t/2.35,0,1);
   Object.assign(p,{x:-.85-4.95*u,y:.05+1.4*clamp((.77-u)/.66,0,1),z:-529.5,a:-PI/2});
   if(u>=1)arrive(a.to);
  }
 }
 function step(dt,c){
  const a=game.area;
  if(a?.kind==='airport')return board(dt);
  if(a?.kind==='lounge'){game.time+=dt;return;}
  if(a?.kind==='road'&&game.riding&&game.riding.gear>0&&!c.x&&c.y>0){
   const v=game.riding;
   // A gentle lane assist on straight-through drives. Steering always overrides it.
   if(Math.cos(v.a)>.45){
    const look=6+Math.abs(v.speed)*.38;
    const lane=Math.atan2(centre(v.z-look)-2.25-v.x,look);
    c={...c,x:clamp(turn(v.a,lane)*2.85,-.65,.65)};
   }
  }
  game.step(dt,c);
  if(game.status!=='playing'||a!==game.area)return;
  const v=game.riding,p=v||game.hero;
  if(a?.kind==='road'){
   if(p.z<=-520)return arrive(a.to,v?.kind,v?.speed);
   if(p.z>48)return arrive(a.place,v?.kind);
   if(abs(p.x)>46){
    const x=centre(p.z)-2.25;
    Object.assign(p,{x,a:0,speed:0});Object.assign(game.hero,{x,a:0});game.cam=0;
    toast('Back on the highway');
   }
   return;
  }
  if(a?.job&&game.guards.length){
   const g=game.guards[0];
   if(!g.hp&&a.job.type==='contract'&&g.dead>.69)finish(a,false);
   if(!g.hp&&a.job?.type==='bounty')g.dead=min(g.dead,2.4);
  }
  const threshold=a?.kind==='home'?18:a?.kind==='town'&&a.place!==base?37:66;
  if(max(abs(p.x),abs(p.z))>threshold){
   const side=abs(p.x)>abs(p.z)?(p.x>0?'east':'west'):(p.z>0?'south':'north');
   const target=stop(nextStop(where().name,side)),kind=v?.kind;
   if(v)depart(target,kind,v.manual?max(0,v.speed):max(2,v.speed));
   else arrive(target);
  }
 }
 function drawSpecial(dt){
  const a=game.area;
  if(a?.kind!=='airport'&&a?.kind!=='lounge')return false;
  for(const car of cars)car.root.visible=false;
  const p=game.hero;
  hero.root.visible=true;hero.root.position.set(p.x,p.y,p.z);hero.root.rotation.y=-p.a;
  if(a.kind==='lounge'){
   hero.pose('idle',0,game.time,0);camera.position.set(0,1.46,4.7);
   camera.lookAt(0,1.21,-2.15);camera.fov=camera.aspect<.85?63:53;
  }else{
   const inFlight=a.phase==='flight',pos=jet.root.position;
   const wide=camera.aspect>.86,zoom=wide?1:1.5;
   const interior=insideCabin(a);
   seats.root.visible=interior;region.visible=!interior;
   const mode=interior?'cabin':'special';
   if(document.body.dataset.trip!==mode)document.body.dataset.trip=mode;
   if(interior){
    const elapsed=a.t-CABIN_START;
    hero.root.position.set(0,0,0);hero.root.rotation.y=0;
    hero.pose('sip',elapsed/CABIN_SECONDS,game.time,0);
    seats.update(elapsed,camera);camera.updateProjectionMatrix();
    return true;
   }
   jet.update(game.status==='playing'?dt:0,inFlight&&a.t>4.5&&a.t<14.6);
   hero.root.visible=!inFlight;
   const walking=a.phase!=='gate';
   hero.pose(walking?'walk':'idle',0,game.time,walking?1.9:0);
   if(!inFlight){
    camera.position.set(-12*zoom,3.35,pos.z+2.4*zoom);
    camera.lookAt(-2.5,1.92,pos.z-5.4);camera.fov=wide?54:62;
   }else{
    const blend=smooth(a.t/3);
    camera.position.set((-15-3*sin(a.t*.5))*zoom,pos.y+5+6*blend,pos.z+(6+20*blend)*zoom);
    camera.lookAt(0,pos.y+1.4,pos.z-2.6);
    camera.fov=wide?55:64;
   }
  }
  camera.updateProjectionMatrix();return true;
 }
 function frame(dt){
  if(atlas.visible||game.status==='playing'||game.status==='title'){
   const update=business.tick(dt);
   if(update&&game.status==='playing')toast(update,3);
   if(atlas.visible)write('balance',cash(business.balance()));
  }
 }
 function hud(){
  const a=game.area;
  let hint='',label='',name='',task='',press='';
  if(!a)return;
  const v=game.riding,p=game.hero;
  label=a.place.county+'  /  '+cash(business.balance());
  const job=business.active();
  switch(a.kind){
   case 'lounge':name='Tatu City  /  Lounge';task='Home base · Check your jobs or leave for the next trip.';press='E  ·  Leave home';break;
   case 'home':
    name='Tatu City  /  Home';task='Your house · Drive out or open Travel & jobs.';
    if(!v&&dist(p,door)<3.05)press='E  ·  Enter home';
    else if(!v)hint='V  ·  504     B  ·  Bike     G  ·  Land Cruiser';
    break;
   case 'airport':
    label=a.carrier+'   /   '+a.place.code+' → '+a.to.code;
    name=a.place.name+' to '+a.to.name;
    if(a.phase==='gate'){task='Your flight is ready.';press='E  ·  Board '+a.carrier;}
    else if(a.phase==='boarding')task='Boarding';
    else if(a.phase==='landed')task='Welcome to '+a.to.name;
    else task=insideCabin(a)?'In flight  ·  Whisky on the rocks':a.t<4.9?'Takeoff':a.t<14.2?'In flight':'Landing';
    break;
   case 'road':{
    const left=clamp((520+p.z)/520,0,1);
    const via=a.via[Math.min(a.via.length-1,Math.floor((1-left)*(a.via.length-1))+1)];
    name=a.place.name+' → '+a.to.name;
    task='Next · '+via+'   /   '+Math.floor((1-left)*100)+'%';
    hint=v?'Hold W or Gas   ·   A / D to steer':'Get back in your vehicle';
    break;
   }
   case 'town':
    name=a.place.name;task='Explore on foot or by vehicle. Use T for more routes.';
    if(a.job){
     const g=game.guards[0],bounty=a.job.type==='bounty';
     label=(bounty?'Police bounty':'Protection')+'  /  '+cash(a.job.reward);
     name=a.job.rival;task=a.place.name+'  ·  '+(!g.hp?'Hand over to police':bounty?'Locate and subdue':'Defeat the rival')+'  ·  '+Math.ceil(dist(g,p))+' m';
     if(!g.hp&&bounty&&!v&&dist(g,p)<3.7)press='E  ·  Hand over to police';
     if(!g.hp&&bounty&&!press)hint='Approach on foot for handover';
    }else if(job)task='Open case · '+job.town+' / '+job.rival;
    break;
  }
  write('chapter',label);write('mname',name);write('task',task);
  if(hint||a.kind==='airport'||a.kind==='lounge')write('prompt',hint);
  $('usePlace').hidden=!press;if(press)write('usePlace',press);
 }
 return {atlas,reset,step,drawSpecial,hud,frame,restart,where,business,focus:()=>seats?.root.visible?hero.root.position:jet?.root.position||game.hero};
}
