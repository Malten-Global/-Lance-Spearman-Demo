import {createBout} from '../chapter1/samson.js?v=058';
import {createChase} from '../chapter1/chase.js?v=058';
import {uscity,usApproach} from '../chapter1/uscity.js?v=052';
import {actor} from '../chapter1/actors.js?v=058';
import {manhattan} from '../chapter1/manhattan.js?v=052';
import {atlantic} from '../chapter1/atlantic.js?v=052';
import {airscape} from '../chapter1/airscapes.js?v=052';
import {cabin} from '../chapter1/cabin.js?v=052';
import {flightClock,overOcean,insideCabin,CABIN_START,CABIN_SECONDS,FLIGHT_SECONDS} from '../chapter1/flight-timing.js?v=052';
import {advance} from '../chapter1/transmission.js?v=052';
import * as T from '../chapter1/three.module.js';
import {stop,route,nextStop,centre} from '../chapter1/routes.js?v=050';
import {makeFighter,angle,turn,dist,clamp} from '../chapter1/simulation.js?v=056';
import {createBusiness,international} from '../chapter1/business.js?v=058';
import {setupAtlas} from '../chapter1/atlas.js?v=058';
import {countryside} from '../chapter1/countryside.js?v=050';
import {createHouse} from '../chapter1/house.js?v=058';
import {createTour} from '../chapter1/home-tour.js?v=057';
import {residence} from '../chapter1/residence.js?v=057';
import {town} from '../chapter1/town.js?v=050';
import {airport} from '../chapter1/airport.js?v=052';
import {aircraft} from '../chapter1/aircraft.js?v=052';
import {highway} from '../chapter1/highway.js?v=050';
import {makeStreets} from '../chapter1/streets.js?v=050';

const $=id=>document.getElementById(id);
const {abs,cos,sin,PI,min,max}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const cash=n=>'KSh '+n.toLocaleString('en-US');
const base=stop('Nairobi'),house=stop('Tatu City');
const ny={id:51,state:'NY',code:'JFK',name:'New York',county:'Manhattan',zone:'central'};
const scenery=(p,arrival)=>['NBO','JFK'].includes(p.code)?airscape(p,arrival):p.state?usApproach(p,arrival):natural(p);
const nyLots=[[-5.79,-16],[5.73,-23],[17.1,5.798],[-24.11,-5.78]].map(([x,z],i)=>({x,z,w:i<2?1.85:4.58,d:i<2?4.58:1.85}));
const townLots=[-17,17].flatMap(x=>[-17,17].map(z=>({x,z,w:16,d:16})));
const courtyard=[{x:0,z:0,w:19,d:11.2}];
const door={x:0,z:7};
const natural=p=>countryside(p.zone,81+p.id*293,p.name);
const write=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str;};

export function travelSystem({scene,cbd,blocks,game,controls,sound,toast,hero,cars,camera,rideUI}){
 const region=new T.Group();
 scene.add(region);
 const witness=actor('civilian',true),prisoner=actor('guard'),officer=actor('officer');
 for(const person of [witness,prisoner,officer]){scene.add(person.root);person.root.visible=false;}
 let pursuit=null,tour=null,bout=null;
 let jet,ramp,air,seats,ocean,departureView,arrivalView,action=null,disposeList=[],retainedGear=null;
 const where=()=>game.area?.place||base;
 const focus=()=>$('view').focus({preventScroll:true});
 const storage={getItem:key=>localStorage.getItem(key),setItem:(key,v)=>localStorage.setItem(key,v)};
 const business=createBusiness(storage,()=>where().name,accept,confront);
 const atlas=setupAtlas({game,controls,sound,business,where,depart,gate,home,focus,chase:requestChase});
 function requestChase(place,kind,challenge=false){
  const flag=business.rival.status(place.key);
  if(challenge||flag==='stolen'||flag==='risk')return confront(business.rival.take(place.key,kind));
  chase(place,kind);
 }
 function rival(){
  const ledger=business.rival,saved=ledger.snapshot();
  confront(ledger.take(ledger.latest(),saved.ride));
 }
 function confront(contract){
  if(!contract)return;
  atlas.close();
  const board=()=>atlas.open('world');
  function launch(c,again=false){
   if(again)return confront(c);
   if(!c.job)return requestChase(c.place,c.ride);
   const ok=c.job.us?business.acceptUS(c.job.id):business.accept(c.job.id);
   if(!ok){atlas.open('jobs');}
  }
  bout=createBout({game,begin,hero,cars,region,add,controls,sound,business,camera,launch,board},contract);
 }
 function chase(place,kind){
  pursuit=createChase({game,cars,add,begin,region,controls,rideUI,sound,toast,officer,business,
   openBoard:()=>atlas.open('world')},place,kind);
 }
 $('usePlace').onclick=()=>{if(game.status==='playing')use();};
 // Only the district currently occupied is resident. Keep the CBD and vehicle pools.
 function reset(){
  tour?.dispose();tour=null;
  bout?.dispose();bout=null;
  pursuit?.dispose();pursuit=null;document.body.dataset.chase='';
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
  witness.root.visible=prisoner.root.visible=officer.root.visible=false;ocean=null;document.body.dataset.patrol='';document.body.dataset.international='';
  $('airTrack').hidden=true;region.visible=true;region.clear();disposeList=[];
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
  document.body.dataset.international=a.intl?'yes':'';
  cbd.visible=a.kind==='town'&&a.place===base;
  document.body.dataset.patrol=a.us?'yes':'';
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
 function housePlay(room='lounge',welcome=false){
  begin({kind:'lounge',place:house,blocks:[],living:true});
  document.body.dataset.trip='house';
  function drive(kind){
   const outfit=game.area.outfit;
   home(kind);hero.outfit(outfit);
   sound.event?.({type:'ride'});
   toast(kind==='landcruiser'?'Land Cruiser   /   Select first gear':kind==='bike'?'Motorcycle   /   Automatic':'Gold 504   /   Automatic',1.3);
  }
  tour=createHouse({add,hero,camera,game,controls,sound,room,welcome,leave:()=>home(),tour:inside,drive});
 }
 function inside(){
  begin({kind:'lounge',place:house,blocks:[]});
  Object.assign(game.hero,{x:-1.25,z:.5,a:PI-.4});
  tour=createTour({add,hero,camera,game,leave:()=>home(),play:()=>housePlay(game.area.room)});
 }
 function assignment(){
  const phase=business.stageNY();
  if(phase==='search')return arrive(ny);
  if(phase==='return'||phase==='handover')return gate(ny,base,'KQ');
  gate(base,ny,'KQ');
 }
 function patrol(job){
  if(job.stage===1){
   if(!job.place.local)return gate(ny,job.place,'Delta',job);
   business.advanceUS(job,1);job=business.usCase(job.id);
  }
  begin({kind:'town',place:job.place,blocks:job.place.local?[...townLots,...nyLots]:townLots,job,us:true,bounds:34});
  add(job.place.local?manhattan():uscity(job.place));
  const g=makeFighter(job.x,job.z,job.boss),side=job.x<0?-1:1;
  g.identity=job.rival;g.hp=g.max=4;g.armed=true;
  g.victim={x:g.x+side*1.28,z:g.z,side};
  if(job.stage===3){
   Object.assign(g,{hp:0,armed:false,disarmed:true,engaged:true,mode:'down',t:1,dead:1});
   Object.assign(game.hero,{x:g.x,z:g.z+2.5});
   g.victim.x=side*7.4;
  }
  game.guards.push(g);
  toast(job.place.district+'  /  '+job.place.state,1.6);
 }
 function atJFK(){
  begin({kind:'town',place:ny,hub:true,blocks:[...townLots,...nyLots],bounds:34});
  add(manhattan());toast('New York  /  T opens USA jobs',3);
 }
 function accept(job){
  atlas.close();
  if(job.us)return patrol(job);
  if(job.id==='ny')return assignment();
  const p=stop(job.town);
  if(where().name===p.name)arrive(p);
  else depart(p,game.riding?.kind||'sedan',0,stop(where().name)||base);
 }
 function arrive(place,kind=null,retainSpeed=0){
  if(place===house)return home(kind);
  if(place===ny){
   begin({kind:'town',place:ny,blocks:[...townLots,...nyLots],job:international,intl:true,bounds:34});
   add(manhattan());
   const g=makeFighter(.36,-13);g.hp=g.max=6;g.identity=international.rival;game.guards.push(g);
   toast('Manhattan  /  34th Street',2.3);
   return;
  }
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
 function gate(place,to,carrier,usJob=null){
  const delta=carrier==='Delta',intl=!delta&&(place===ny||to===ny),custody=intl&&place===ny;
  air={kind:'airport',place,to,carrier,bounds:700,blocks:[],phase:'gate',t:0,intl,custody,usJob,usReturn:delta&&to===ny};
  const a=air;begin(a);air=a;
  departureView=scenery(place,false);add(departureView);
  if(intl){ocean=atlantic();ocean.root.visible=false;add(ocean.root);}
  seats=cabin(carrier);scene.add(seats.root);seats.root.visible=false;disposeList.push(seats.root);
  ramp=airport(place,carrier,to);jet=aircraft(carrier);
  add(ramp.root);add(jet.root);
  Object.assign(game.hero,{x:-5.8,z:-7.5,a:PI/2});
  if(custody&&business.stageNY()==='handover'){
   a.phase='handover';departureView.visible=false;arrivalView=scenery(base,true);add(arrivalView);
   ramp.stairs.visible=false;ramp.arrivalStairs.visible=true;jet.root.position.set(0,0,-522);
   Object.assign(game.hero,{x:-5.8,z:-529.5,a:-PI/2});
  }
  hud();
 }
 function use(){
  if(game.area?.kind==='chase')return game.area.interact();
  if(!game.area||game.riding)return false;
  const a=game.area;
  if(a.kind==='lounge'){if(a.living)tour.action('interact');else home();return true;}
  if(a.kind==='home'&&dist(game.hero,door)<3.05){housePlay();return true;}
  if(a.kind==='airport'){
   if(a.phase==='handover'&&business.progressNY('handover')){
    arrive(base);toast('Handover complete  /  +'+cash(international.reward),5);
   }else if(a.phase==='gate'){a.phase='boarding';a.t=0;}
   return true;
  }
  if(a.us){
   const g=game.guards[0],job=a.job;
   if(g?.hp===0&&dist(game.hero,g)<3.7&&game.sight(game.hero,g)&&business.advanceUS(job,3)){
    if(job.place.local)atJFK();else gate(job.place,ny,'Delta');
    toast('Handover complete  /  +'+cash(job.reward),5);
   }else toast(g.hp?'Stop the assault first.':'Approach the suspect to transfer custody.');
   return true;
  }
  if(a.hub){atlas.open('us');return true;}
  if(a.place===ny){
   const target=game.guards[0];
   if(target&&dist(game.hero,target)<3.7&&game.sight(game.hero,target)&&business.progressNY('search')){
    gate(ny,base,'KQ');toast('Suspect in custody  /  Return to Kenya',3);return true;
   }
   toast('Approach Silas on foot to make the arrest.');return true;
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
  if(a.kind==='samson'){
   if(a.phase==='won'){bout.continueJob();return true;}
   confront(a.contract);
  }else if(a.living)housePlay();
  else if(a.kind==='chase')chase(a.place,a.ride);
  else if(a.us)patrol(business.usCase(a.job.id));
  else if(a.hub)atJFK();
  else if(a.intl)assignment();
  else if(a.kind==='airport')gate(a.place,a.to,a.carrier,a.usJob);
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
   const f=clamp(flightClock(a)/FLIGHT_SECONDS,0,1),travel=smooth(f);
   if(insideCabin(a)&&!arrivalView){
    departureView.visible=false;arrivalView=scenery(a.to,true);add(arrivalView);
   }
   const lift=smooth((f-.15)/.24)*(1-smooth((f-.64)/.22));
   jet.root.position.set(0,34*lift,-522*travel);
   jet.root.rotation.set(.16*sin(2*PI*f)*lift,0,.12*sin(f*PI*3)*lift);
   if(f===1){a.phase='landed';a.t=0;ramp.arrivalStairs.visible=true;}
  }else if(a.phase==='landed'){
   const u=clamp(a.t/2.35,0,1);
   Object.assign(p,{x:-.85-4.95*u,y:.05+1.4*clamp((.77-u)/.66,0,1),z:-529.5,a:-PI/2});
   if(u>=1){
    if(a.usJob){
     business.advanceUS(a.usJob,1);patrol(business.usCase(a.usJob.id));
    }else if(a.usReturn)atJFK();
    else if(a.custody){business.progressNY('return');a.phase='handover';a.t=0;}
    else {if(a.to===ny)business.progressNY('outbound');arrive(a.to);}
   }
  }
 }
 function step(dt,c){
  const a=game.area;
  if(a?.kind==='samson')return bout.step(dt,c);
  if(a?.kind==='chase')return pursuit.step(dt,c);
  if(a?.kind==='airport')return board(dt);
  if(a?.kind==='lounge'){game.time+=dt;if(a.living)tour.step(dt,c);return;}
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
  if(a?.us){
   const g=game.guards[0],person=g.victim;
   if(g.engaged||!g.hp)person.x=person.side*min(7.4,abs(person.x)+dt*4.8);
   if(!g.hp){
    g.dead=min(g.dead,2.4);
    if(a.job.stage===2&&business.advanceUS(a.job,2))a.job.stage=3;
   }
   return;
  }
  if(a?.hub)return;
  if(a?.job&&game.guards.length){
   const g=game.guards[0];
   if(!g.hp&&a.job.type==='contract'&&g.dead>.69)finish(a,false);
   if(!g.hp&&a.job?.type==='bounty')g.dead=min(g.dead,2.4);
  }
  if(a?.intl)return;
  const threshold=a?.kind==='home'?18:a?.kind==='town'&&a.place!==base?37:66;
  if(max(abs(p.x),abs(p.z))>threshold){
   const side=abs(p.x)>abs(p.z)?(p.x>0?'east':'west'):(p.z>0?'south':'north');
   const target=stop(nextStop(where().name,side)),kind=v?.kind;
   if(v)depart(target,kind,v.manual?max(0,v.speed):max(2,v.speed));
   else arrive(target);
  }
 }
 function companion(person,x,y,z,heading,moving){
  person.root.visible=true;person.root.position.set(x,y,z);person.root.rotation.y=-heading;
  person.pose(moving?'walk':'idle',0,game.time,moving?1.9:0);
 }
 function drawSpecial(dt){
  const a=game.area;
  if(a?.kind==='samson'){bout.draw();return true;}
  if(a?.kind==='chase'){pursuit.draw(dt);return false;}
  if(a?.us){
   const g=game.guards[0],person=g.victim,moving=abs(person.x)<7.39;
   if(!g.engaged&&g.hp){
    witness.root.visible=true;
    witness.root.position.set(person.x,0,person.z);
    witness.root.rotation.y=-angle(person,g);
    witness.pose('cower',g.t/g.duration,game.time,0);
   }else{
    companion(witness,person.x,moving?0:.08,person.z,moving?person.side*PI/2:angle(person,g),moving);
    if(moving)witness.pose('run',0,game.time,4.8);
   }
   if(!g.hp){
    const u=smooth(g.dead/1.3);
    companion(officer,g.x-person.side*(4.6-2.74*u),0,g.z-.5,person.side*PI/2,u<1);
   }
  }
  if(a?.kind!=='airport'&&a?.kind!=='lounge')return false;
  for(const car of cars)car.root.visible=false;
  const p=game.hero;
  hero.root.visible=true;hero.root.position.set(p.x,p.y,p.z);hero.root.rotation.y=-p.a;
  if(a.kind==='lounge'){
   tour.draw(game.status==='playing'?dt:0);
  }else{
   const inFlight=a.phase==='flight',pos=jet.root.position;
   const wide=camera.aspect>.86,zoom=wide?1:1.5;
   const interior=insideCabin(a),crossing=overOcean(a);
   if(a.intl){
    ocean.root.visible=crossing;ramp.root.visible=!crossing;
    if(arrivalView)arrivalView.visible=!crossing;
    prisoner.root.visible=officer.root.visible=false;
    if(crossing){
     const u=(a.t-CABIN_START-CABIN_SECONDS)/12;
     hero.root.visible=false;region.visible=true;seats.root.visible=false;
     document.body.dataset.trip='special';ocean.update(9*u);
     jet.root.position.set(0,45,0);jet.root.rotation.set(.012*sin(6*u),0,.11*sin(6*u));
     jet.update(game.status==='playing'?dt:0,true);
     const yaw=-.6-u*.82,dist=29*zoom;
     camera.position.set(sin(yaw)*dist,55+2.5*cos(u*5),cos(yaw)*dist);
     camera.lookAt(0,46,-1.75);camera.fov=wide?50:63;camera.updateProjectionMatrix();return true;
    }
   }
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
   jet.update(game.status==='playing'?dt:0,inFlight&&flightClock(a)>4.5&&flightClock(a)<14.6);
   hero.root.visible=!inFlight;
   const walking=a.phase==='boarding'||a.phase==='landed';
   if(a.custody&&!inFlight){
    const atJFK=a.phase==='gate'||a.phase==='boarding';
    const x=atJFK?min(-.9,p.x+1.35):min(-.92,p.x+1.25);
    const h=.05+1.4*clamp((x+4.66)/3.27,0,1);
    companion(prisoner,x,h,p.z,atJFK?PI/2:-PI/2,walking);
    if(a.phase==='handover')companion(officer,-7.1,.05,p.z-.6,PI/2,false);
   }
   hero.pose(walking?'walk':'idle',0,game.time,walking?1.9:0);
   if(!inFlight){
    camera.position.set(-12*zoom,3.35,pos.z+2.4*zoom);
    camera.lookAt(-2.5,1.92,pos.z-5.4);camera.fov=wide?54:62;
    if(a.phase==='handover'){
     camera.position.set(-6.4,1.76,-529.5+4.1*zoom);camera.lookAt(-5.8,1.1,-529.55);
    }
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
  if(a?.kind==='samson')return bout.hud();
  if(a?.kind==='chase')return pursuit.hud();
  let hint='',label='',name='',task='',press='';
  if(!a)return;
  const v=game.riding,p=game.hero;
  label=a.place.county+'  /  '+cash(business.balance());
  const job=business.active();
  switch(a.kind){
   case 'lounge':return tour.hud();
   case 'home':
    name='Tatu City  /  Home';task='Enter the house or head out for a drive.';
    if(!v&&dist(p,door)<3.05)press='E  ·  Enter home';
    else if(!v)hint='V  ·  504     B  ·  Bike     G  ·  Land Cruiser';
    break;
   case 'airport':
    const tracing=(a.intl||a.carrier==='Delta')&&a.phase==='flight'&&!insideCabin(a);
    $('airTrack').hidden=!tracing;
    if(tracing&&$('routeJet').style){
     write('routeFrom',a.place.code);write('routeTo',a.to.code);
     $('routeJet').style.width=clamp(a.t/(a.intl?32:FLIGHT_SECONDS)*100,0,100)+'%';
    }
    label=a.carrier+'   /   '+a.place.code+' → '+a.to.code;
    if(a.usReturn)label+='   /   '+cash(business.balance());
    name=a.place.name+' to '+a.to.name;
    if(a.phase==='handover'){
     name='Nairobi  /  Arrivals';task='Inspector General · Transfer Silas to the waiting officer.';press='E  ·  Hand over suspect';
    }else if(a.phase==='gate'){
     task=a.intl?(a.custody?'Escort Silas back to Nairobi.':'Inspector General · Bring Silas Ndero back to Kenya.'):'Your flight is ready.';
     if(a.usJob)task=a.usJob.title+' · '+a.to.district+' · '+cash(a.usJob.reward);
     if(a.usReturn)task='Case closed · Return to New York for more jobs.';
     press='E  ·  Board '+a.carrier+(a.intl?' to '+a.to.name:'');
    }
    else if(a.phase==='boarding')task='Boarding';
    else if(a.phase==='landed')task='Welcome to '+a.to.name;
    else if(overOcean(a))task='Atlantic crossing  ·  '+Math.round(a.t/32*100)+'%  /  '+(a.custody?'In custody':'En route to JFK');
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
    if(a.hub){
     label='New York  /  '+cash(business.balance());name='Manhattan';
     task='Pick a new call from the dispatch board.';press='E  ·  USA jobs';break;
    }
    if(a.us){
     const g=game.guards[0],d=dist(g,p),near=!v&&d<3.7&&game.sight(p,g);
     label=a.place.name+', '+a.place.state+'  /  '+cash(a.job.reward);
     name=a.place.district+' · '+a.job.title;
     task=!g.hp?'Civilian safe · Hand over the suspect':g.armed?'Stop the armed attacker · Protect the civilian':'Disarmed · Subdue the attacker';
     if(!g.hp&&near)press='E  ·  Hand over to police';
     if(!v)hint=!g.hp?'Approach the suspect on foot':d>18?'Move toward the attacker':g.mode==='aim'?'Dodge incoming fire':game.sidearmTarget()?(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches?'Tap Shoot or move closer to fight':'U  Shoot   /   J  Punch    F  Kick'):'Face the attacker';
     break;
    }
    name=a.place.name;task='Explore on foot or by vehicle. Use T for more routes.';
    if(a.job){
     const g=game.guards[0],bounty=a.job.type==='bounty';
     label=(bounty?'Police bounty':'Protection')+'  /  '+cash(a.job.reward);
     name=a.job.rival;task=a.place.name+'  ·  '+(!g.hp?'Hand over to police':bounty?'Locate and subdue':'Defeat the rival')+'  ·  '+Math.ceil(dist(g,p))+' m';
     if(!g.hp&&bounty&&!v&&dist(g,p)<3.7)press='E  ·  Hand over to police';
     if(!g.hp&&bounty&&!press)hint='Approach on foot for handover';
     if(a.intl){
      label='Inspector General  /  '+cash(international.reward);
      const distance=dist(g,p);
      task='Manhattan · Approach the fugitive on foot · '+Math.ceil(distance)+' m';
      if(!v&&distance<3.7&&game.sight(p,g))press='E  ·  Arrest and escort to JFK';
      if(v)hint='Stop and get out to make the arrest';
     }
    }else if(job)task='Open case · '+job.town+' / '+job.rival;
    break;
  }
  write('chapter',label);write('mname',name);write('task',task);
  if(hint||a.kind==='airport'||a.kind==='lounge')write('prompt',hint);
  $('usePlace').hidden=!press;if(press)write('usePlace',press);
 }
 function landAt(place){
  if(place.country==='Kenya')arrive(stop(place.name));
  else requestChase(place,'sedan');
 }
 return {atlas,landAt,rival,boutAction:key=>bout?.action(key),inside,housePlay,houseAction:key=>tour?.action?.(key),room:dir=>tour?.next(dir),reset,step,drawSpecial,hud,frame,restart,where,business,focus:()=>seats?.root.visible?hero.root.position:jet?.root.position||game.hero};
}
