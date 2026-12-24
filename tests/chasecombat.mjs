// Exercise pursuit controls and combat at the game clock's fixed step.
// The road controller owns the exit conditions, encounter roster and payout.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newGame,makeFighter,dist} from '../chapter1/simulation.js?v=053';

function setup(kind='sedan'){
 const events=[],calls=[],game=newGame([],event=>events.push(event));
 const area={kind:'chase',phase:'drive',bounds:610,blocks:[],interact(){
  calls.push(this.phase);
  // An unapproved exit must not fall back to the normal dismount.
  return false;
 }};
 game.start(0,false,area);
 const hero=game.hero,car=game.cars.find(v=>v.kind===kind);
 Object.assign(car,{x:-2.1,z:0,a:0});game.riding=car;
 const step=(seconds,c={})=>{
  for(let n=0;n<Math.round(seconds*90);n++)game.step(1/90,{x:0,y:0,...c});
 };
 function dismount(){
  area.phase='shoot';
  Object.assign(car,{x:-10,z:-340,speed:0});
  game.riding=null;
  Object.assign(hero,{x:-8,z:-340,a:0});
  game.cam=0;
  assert.equal(game.equipSidearm(true),true);
 }
 function attacker(x,z,armed=true){
  const g=makeFighter(hero.x+x,hero.z+z);
  if(armed)Object.assign(g,{armed:true,hp:2,max:2});
  game.guards.push(g);return g;
 }
 return {game,area,hero,car,calls,step,dismount,attacker,log:type=>events.filter(e=>e.type===type)};
}

for(const [kind,limit] of [['sedan',29.7],['bike',35.1],['landcruiser',32]]){
 test(kind+' obeys highway speed and cannot exit or exchange vehicles before the signal',()=>{
  const {game,hero,car,step,calls,log}=setup(kind);
  if(car.manual){
   step(.6,{y:1});assert.equal(car.speed,0);
   for(let i=1;i<=5;i++){
    game.action('shiftUp');step(1.7,{y:1});assert.equal(car.gear,i);
   }
   step(.8,{y:1});
  }else step(8,{y:1});
  assert.equal(car.speed,limit);assert.ok(car.z<-140);
  assert.equal(game.equipSidearm(true),false);
  game.action('interact');game.action('drive');
  game.action('bike');game.action('landcruiser');
  game.action('punch');game.action('kick');game.action('shoot');
  assert.equal(log('shot').length+log('attack').length,0);
  assert.equal(game.riding,car);assert.equal(hero.armed,false);
  step(2,{jump:true});assert.equal(car.speed,0);
  game.action('drive');game.action('interact');
  assert.deepEqual(calls,['drive','drive','drive','drive']);
  assert.equal(game.riding,car);
 });
}

test('Roadside shootout only selects living, armed, unobstructed attackers',()=>{
 const {game,area,hero,dismount,attacker,log,step}=setup();dismount();
 const unarmed=attacker(0,-5,false),disabled=attacker(1,-4,false);
 disabled.disarmed=true;
 const first=attacker(1,-10),second=attacker(2,-13);
 assert.equal(game.sidearmTarget(),first);
 area.blocks.push({x:-7,z:-347,w:5,d:.5});
 assert.equal(game.sidearmTarget(),null);game.action('shoot');assert.equal(hero.ammo,8);
 area.blocks.length=0;
 game.status='paused';game.action('shoot');game.status='playing';
 assert.equal(hero.ammo,8);
 game.action('shoot');game.action('shoot');
 assert.equal(first.hp,0);assert.ok(!first.armed&&first.disarmed);
 assert.equal(first.mode,'down');assert.equal(second.hp,2);
 assert.equal(game.sidearmTarget(),second);
 step(.4);game.action('shoot');step(.5);
 assert.equal(second.hp,0);assert.equal(hero.ammo,6);
 assert.equal(game.sidearmTarget(),null);
 game.action('shoot');assert.equal(hero.ammo,6);
 assert.deepEqual([unarmed.hp,disabled.hp],[3,3]);
 assert.deepEqual(log('shot').map(e=>[e.enemy,e.damage]),[[false,2],[false,2]]);
 game.action('reload');step(1.4);assert.equal(hero.ammo,8);
});

test('Armed riders telegraph shots and Lance can dodge incoming fire',()=>{
 const {game,hero,dismount,attacker,step,log}=setup();dismount();
 const guard=attacker(0,-9);step(.3);
 assert.equal(guard.mode,'aim');
 step(1.25);assert.equal(hero.hp,92);assert.equal(log('shot')[0].enemy,true);
 step(3.2);assert.equal(guard.mode,'aim');
 game.action('dodge');step(.5);assert.equal(hero.hp,92);
 assert.equal(log('shot')[1].damage,0);
});

test('No melee bypass or vehicle escape during the shootout',()=>{
 const {game,hero,car,dismount,attacker,step,log,calls}=setup();dismount();
 const guard=attacker(0,-1.6);
 assert.ok(dist(car,hero)<3);
 game.action('punch');game.action('kick');step(.4);
 assert.equal(guard.hp,2);assert.equal(log('attack').length,0);
 for(const key of ['bike','drive','landcruiser','interact'])game.action(key);
 assert.equal(game.riding,null);assert.deepEqual(calls,['shoot']);
 game.action('shoot');assert.equal(guard.hp,0);
});

test('Fight wave rushes Lance, takes normal melee hits and allows a single handover action',()=>{
 const {game,hero,area,dismount,attacker,step,log,calls}=setup();dismount();
 attacker(0,-8);attacker(1,-10);
 game.action('shoot');step(.41);game.action('shoot');
 assert.equal(hero.mode,'shoot');
 game.equipSidearm(false);area.phase='fight';
 assert.equal(hero.mode,'idle');assert.equal(hero.armed,false);
 assert.equal(game.equipSidearm(true),false);
 const left=attacker(-1,-9,false),right=attacker(1,-13,false);
 game.action('shoot');game.action('reload');game.action('drive');
 assert.equal(game.riding,null);assert.equal(log('reload').length,0);
 step(.5);assert.ok(left.aggro&&right.aggro);assert.ok(dist(hero,left)<9);
 for(let frame=0;frame<900&&(left.hp||right.hp);frame++){
  const near=game.target(2.2);
  if(near&&!hero.cd)game.action(near.hp===3?'punch':'kick');
  step(1/90);
 }
 assert.equal(left.hp+right.hp,0);assert.equal(hero.ammo,6);
 assert.equal(log('shot').length,2);assert.ok(log('hit').length>=4);
 assert.equal(game.status,'playing');
 area.phase='handover';game.action('interact');
 assert.deepEqual(calls,['handover']);assert.equal(game.riding,null);
});

test('Phase checks protect hand-to-hand combat even if equipped status is stale',()=>{
 const {game,area,hero,attacker,dismount,step}=setup();dismount();
 attacker(0,-10);game.action('shoot');
 area.phase='fight';const fighter=attacker(0,-1.65,false);fighter.armed=true;
 assert.equal(game.sidearmTarget(),null);
 hero.armed=false;step(.45);
 game.action('punch');step(.2);
 assert.equal(fighter.hp,2);
 game.start(0,false);assert.ok(!game.hero.armed);
 assert.equal(game.equipSidearm(true),false);
});
