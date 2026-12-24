// Exercise the same gearbox functions used by the vehicle simulation.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialize,selectGear,shift,advance} from '../chapter1/transmission.js';

const vehicle=kind=>initialize({kind,speed:0});
const manual=()=>vehicle('landcruiser');
const gas={y:1},opposite={y:-1},brake={jump:true};
function run(v,seconds,input=gas,road=true,hz=90){
 for(let i=0;i<Math.round(seconds*hz);i++)advance(v,1/hz,input,road);
}

for(const [kind,count,city,road,first] of [['sedan',5,22,29.7,7],['bike',6,26,35.1,9]]){
 test(kind+' uses each ratio, drops RPM on shifts and downshifts to rest',()=>{
  for(const hz of [30,90,120]){
   const v=vehicle(kind);
   assert.equal(v.manual,false);
   assert.equal(v.gear,1);
   assert.equal(v.rpm,v.idleRPM);
   assert.ok(shift(v,1));
   assert.ok(selectGear(v,-1));
   const forward=[v.gear];
   for(let i=0;i<8*hz;i++){
    const previous=v.gear,rpm=v.rpm;
    advance(v,1/hz,gas,true);
    assert.ok(v.rpm>=v.idleRPM&&v.rpm<=v.redline);
    if(v.gear!==previous){
     assert.ok(v.rpm<rpm);
     forward.push(v.gear);
    }
   }
   assert.deepEqual(forward,Array.from({length:count},(_,i)=>i+1));
   assert.equal(v.speed,road);
   advance(v,1/hz,gas,false);
   assert.ok(v.speed<road&&v.speed>city,'the town limit must not teleport speed');
   run(v,3,gas,false,hz);
   assert.equal(v.speed,city);
   run(v,2,brake,false,hz);
   assert.equal(v.speed,0);assert.equal(v.gear,1);
   assert.equal(v.rpm,v.idleRPM);
   assert.equal(v.braking,true);
  }
 });
 test(kind+' shift dead band, opposite pedal brake and reverse',()=>{
  const v=vehicle(kind);
  v.speed=first+.1;advance(v,0,{},true);
  assert.equal(v.gear,2);
  run(v,.2,{});assert.ok(v.speed<first);assert.equal(v.gear,2);
  run(v,.3,{});assert.equal(v.gear,1);
  advance(v,1/90,opposite,true);
  assert.ok(v.braking&&v.speed>0&&v.gear===1);
  for(let i=0;i<90&&v.speed>0;i++)advance(v,1/90,opposite,true);
  assert.equal(v.speed,0);
  run(v,2,opposite);
  assert.equal(v.speed,-7.5);assert.equal(v.gear,-1);
  advance(v,1/90,gas,true);assert.ok(v.braking&&v.speed<0);
  run(v,1,gas);assert.ok(v.speed>0&&v.gear===1);
 });
}

test('Land Cruiser neutral revs without motion, clutch assist requires first from rest',()=>{
 const v=manual();
 assert.equal(v.gear,0);assert.equal(v.manual,true);
 run(v,1);assert.equal(v.speed,0);assert.ok(v.rpm>v.idleRPM);
 assert.equal(selectGear(v,3),'');
 assert.equal(v.needFirst,true);run(v,1);assert.equal(v.speed,0);
 assert.equal(selectGear(v,1),'');assert.equal(v.needFirst,false);
 run(v,.5);assert.ok(v.speed>3);
 const moving=v.speed;assert.equal(selectGear(v,0),'');
 run(v,.5);assert.ok(v.speed>0&&v.speed<moving,'coast in neutral');
 assert.equal(v.gear,0);
});

test('Every manual gear limits speed at redline until a player shifts',()=>{
 const v=manual();
 for(const [i,limit] of [7,13,19,25,32].entries()){
  const before=v.rpm,speed=v.speed;
  assert.equal(shift(v,1),'');
  assert.equal(v.gear,i+1);assert.equal(v.speed,speed);
  if(i)assert.ok(v.rpm<before,'RPM must fall at the upshift');
  run(v,4);assert.equal(v.speed,limit);assert.equal(v.rpm,v.redline);
  assert.equal(v.gear,i+1);
 }
 assert.ok(shift(v,1));assert.ok(shift(v,-1));
 assert.equal(v.gear,5);
 run(v,2,brake);assert.equal(v.speed,0);assert.equal(v.gear,5);
 assert.equal(v.needFirst,true);run(v,1);assert.equal(v.speed,0);
 assert.equal(selectGear(v,1),'');run(v,.5);assert.ok(v.speed>0);
});

test('Direct lever selection rejects over-rev and unsafe direction changes',()=>{
 const v=manual();shift(v,1);run(v,1);
 assert.equal(selectGear(v,3),'');run(v,3);
 assert.equal(v.gear,3);assert.equal(v.speed,19);
 const copy={...v};
 for(const gear of [-1,1,2,6,1.2,NaN,undefined,'2']){
  assert.ok(selectGear(v,gear));assert.deepEqual(v,copy);
 }
 assert.equal(selectGear(v,0),'');
 assert.ok(shift(v,-1));assert.equal(v.gear,0);
 run(v,1.5,opposite);assert.equal(v.speed,0);
 assert.equal(shift(v,-1),'');run(v,1);assert.equal(v.speed,-6);
 assert.ok(shift(v,-1));assert.ok(selectGear(v,1));
 assert.equal(v.gear,-1);
 run(v,1,opposite);assert.equal(v.speed,0);assert.equal(v.gear,-1);
 assert.equal(shift(v,1),'');assert.equal(v.gear,0);
 assert.equal(shift(v,1),'');run(v,1);assert.ok(v.speed>0);
 run(v,1,opposite);assert.equal(v.speed,0);assert.equal(v.gear,1);
});

test('Manual downshift increases RPM when safe, stopping never changes the stick',()=>{
 const v=manual();shift(v,1);run(v,1);shift(v,1);run(v,.5);
 assert.ok(shift(v,-1));run(v,.25,brake);
 const speed=v.speed,rpm=v.rpm;
 assert.ok(speed>0&&speed<7);assert.equal(shift(v,-1),'');
 assert.ok(v.rpm>rpm);assert.equal(v.speed,speed);
 run(v,1,{y:1,jump:true});assert.equal(v.speed,0);assert.equal(v.gear,1);
 initialize(v);assert.deepEqual(v,manual());
});
