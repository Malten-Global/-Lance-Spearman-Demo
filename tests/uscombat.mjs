// Check the licensed sidearm through the same actions and fixed steps used by the game.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newGame,makeFighter,dist,angle} from '../chapter1/simulation.js?v=052';

const mission={kind:'town',us:true,bounds:34};
function fixture(distance=12,boss=false,area=mission){
 const events=[],game=newGame([],e=>events.push(e));
 game.start(0,false,area);
 const hero=game.hero;
 function suspect(d=distance,x=hero.x){
  const g=makeFighter(x,hero.z-d,boss);
  Object.assign(g,{hp:4,max:4,armed:true,victim:{x:x+1.3,z:g.z}});
  game.guards.push(g);
  return g;
 }
 const guard=suspect();
 const step=(seconds,input={})=>{
  for(let i=0;i<Math.round(90*seconds);i++)game.step(1/90,{x:0,y:0,...input});
 };
 return {game,hero,guard,suspect,step,log:type=>events.filter(e=>e.type===type)};
}

test('No gun on flights, roads, Kenya jobs, the Inspector General case or practice',()=>{
 for(const area of [{kind:'airport',us:true},{kind:'road'},{kind:'town'},{kind:'town',intl:true},null]){
  const {game,hero,guard,log}=fixture(9,false,area);
  assert.ok(!hero.armed);
  assert.equal(game.sidearmTarget(),null);
  game.action('shoot');game.action('reload');
  assert.equal(guard.hp,4);
  assert.equal(log('shot').length+log('reload').length,0);
 }
 const {game}=fixture();
 game.start(0,true);
 game.action('shoot');
 assert.ok(!game.hero.armed);
 assert.equal(game.guards[0].hp,3);
});
test('Suspect starts facing the civilian and telegraphs an attack on approach',()=>{
 const {game,hero,guard,step,log}=fixture(20);
 step(2.4);
 assert.equal(guard.mode,'assault');
 assert.equal(guard.a,angle(guard,guard.victim));
 assert.ok(!guard.aggro&&guard.t<guard.duration);
 game.action('shoot');
 assert.equal(hero.ammo,8);
 assert.equal(log('shot').length,0);
 step(1.5,{y:1});
 assert.ok(dist(hero,guard)<14);
 assert.equal(guard.mode,'aim');
 assert.equal(guard.aggro,true);
 assert.equal(hero.hp,100);
 step(1.45);
 assert.equal(guard.mode,'shoot');
 assert.ok(guard.shot>0);
 assert.equal(hero.hp,92);
 assert.equal(log('shot').length,1);
 assert.equal(log('shot')[0].enemy,true);
 assert.equal(log('shot')[0].target,hero);
 step(1);
 assert.equal(log('shot').length,1);
});
test('Assisted fire ignores downed, unarmed bystanders, obstacles and targets behind camera',()=>{
 const {game,hero,guard,suspect,step}=fixture(10);
 const down=suspect(3);down.hp=0;down.mode='down';
 const bystander=makeFighter(.9,7);
 game.guards.push(bystander);
 const behind=suspect(-2);
 const near=suspect(6,.25);
 assert.equal(game.sidearmTarget(),near);
 game.blocks.push({x:hero.x,z:hero.z-3,w:8,d:1});
 assert.equal(game.sidearmTarget(),null);
 game.action('shoot');
 assert.equal(hero.ammo,8);
 game.blocks.length=0;
 game.cam=Math.PI;
 assert.equal(game.sidearmTarget(),behind);
 game.cam=0;
 game.action('shoot');
 assert.equal(near.hp,2);assert.equal(hero.a,angle(hero,near));
 assert.equal(guard.hp,4);assert.equal(bystander.hp,3);
 step(.4);
 game.action('shoot');
 assert.equal(near.hp,0);
 assert.equal(game.sidearmTarget(),guard);
});
test('Civilian obstructs both directions and cannot be targeted',()=>{
 const {game,hero,guard,step,log}=fixture();
 step(.5);
 assert.equal(guard.mode,'aim');
 guard.victim={x:hero.x,z:hero.z-4};
 step(1.1);
 assert.equal(game.sidearmTarget(),null);
 game.action('shoot');
 assert.equal(log('shot').length,0);
 assert.equal(hero.hp,100);assert.equal(hero.ammo,8);
 assert.equal(guard.hp,4);
 guard.victim.x+=1.2;
 assert.equal(game.sidearmTarget(),guard);
});
test('Only on foot, not while paused, riding, blocking or airborne',()=>{
 const {game,hero,guard,step,log}=fixture();
 game.status='paused';game.action('shoot');game.status='playing';
 step(.1,{block:true});game.action('shoot');
 step(.1);game.action('jump');game.action('shoot');step(.9);
 game.action('drive');assert.ok(game.riding);
 game.action('shoot');step(3);
 assert.equal(log('shot').length,0);
 assert.equal(hero.ammo,8);assert.equal(guard.hp,4);
});
test('One shot disarms, second subdues, no repeated shots or damage after surrender',()=>{
 const {game,hero,guard,step,log}=fixture();
 step(1.4);assert.equal(guard.mode,'aim');
 game.action('shoot');game.action('shoot');
 assert.equal(guard.hp,2);
 assert.ok(!guard.armed&&guard.disarmed);
 assert.equal(hero.mode,'shoot');assert.ok(hero.shot>0);
 assert.equal(hero.ammo,7);assert.equal(log('shot').length,1);
 step(.2);game.action('shoot');assert.equal(hero.ammo,7);
 step(.2);game.action('shoot');
 assert.equal(guard.hp,0);assert.equal(guard.mode,'down');
 step(.5);game.action('shoot');
 assert.equal(hero.hp,100);assert.equal(hero.ammo,6);
 assert.deepEqual(log('shot').map(e=>[e.enemy,e.damage]),[[false,2],[false,2]]);
 assert.equal(game.sidearmTarget(),null);
 assert.equal(game.status,'playing');
});
test('Manual reload respects pause, can’t be stacked and prevents firing',()=>{
 const {game,hero,guard,step,log}=fixture();
 game.action('reload');assert.equal(log('reload').length,0);
 game.action('shoot');step(.45);game.action('reload');game.action('reload');
 assert.equal(log('reload').length,1);
 assert.ok(hero.reload>1);
 game.status='paused';step(3);game.status='playing';
 step(.95);game.action('shoot');assert.equal(guard.hp,2);assert.equal(hero.ammo,7);
 step(.35);assert.equal(hero.reload,0);assert.equal(hero.ammo,8);
 game.action('shoot');assert.equal(guard.hp,0);
});
test('Empty magazine reloads automatically after eight successful shots',()=>{
 const {game,hero,suspect,step,log}=fixture(17);
 for(let i=0;i<4;i++)suspect(16-i);
 for(let i=0;i<8;i++){
  game.action('shoot');
  assert.equal(hero.ammo,7-i);
  step(.41);
 }
 assert.equal(log('reload').length,1);
 assert.equal(hero.ammo,0);game.action('shoot');
 assert.equal(log('shot').filter(e=>!e.enemy).length,8);
 step(.95);assert.equal(hero.ammo,8);
});
for(const boss of [false,true]){
 test('Dodge avoids the telegraphed shot, difficulty '+(boss?'hard':'standard'),()=>{
  const {game,hero,guard,step,log}=fixture(10,boss);
  step(.3);assert.equal(guard.mode,'aim');assert.equal(guard.duration,boss?1.15:1.45);
  step(guard.duration-.48);
  game.action('dodge');step(.4);
  assert.equal(hero.hp,100);
  assert.equal(log('shot').length,1);
  assert.equal(log('shot')[0].damage,0);
 });
 test('Hand-to-hand approach can secure the arrest without gunfire, '+(boss?'hard':'standard'),()=>{
  const {game,hero,guard,step,log}=fixture(20,boss);
  for(let i=0;i<6*90&&guard.hp;i++){
   if(dist(hero,guard)<2.2&&!hero.cd)game.action('kick');
   step(1/90,{y:dist(hero,guard)>2?1:0,sprint:true});
  }
  assert.equal(log('shot').filter(e=>!e.enemy).length,0);
  assert.equal(guard.hp,0);assert.equal(guard.armed,false);
  assert.equal(game.status,'playing');
  assert.equal(hero.ammo,8);
 });
}
