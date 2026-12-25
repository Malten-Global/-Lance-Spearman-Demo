// Run from the repo root with node tests/flight-edition.mjs. No renderer required.
import assert from 'node:assert/strict';
import {sortie, modes} from '../flight/air-sim.js';
import {courses, courseByKey} from '../chapter1/world.js';

const hz = 90, dt = 1/hz;
const nairobi = courses.find(p=>p.name==='Nairobi');
const nyc = courses.find(p=>p.name==='New York');
const types = ['plane','heli'];
const ended = s=>s.phase==='landed'||s.phase==='crash';
const runway = s=>Math.abs(s.x)<21 && Math.abs(s.z)<390;
const helipad = s=>Math.hypot(s.x-56,s.z-310)<16;

function fly(f, seconds, input={}){
  for(let n=0;n<Math.round(seconds*hz);n++) f.step(dt,input);
}
function until(f, condition, timeout, input={}){
  for(let n=0;n<timeout*hz;n++){
    if(condition(f.s))return;
    f.step(dt,typeof input==='function'?input(f.s):input);
  }
  const {kind,phase,reason,to}=f.s;
  assert.fail(`${kind} to ${to.label} timed out in ${phase} ${reason}`);
}

// The destination of each leg is the departure of the next, including the
// return to Nairobi. Check the actual cities carried by the approach events.
assert.equal(courses.length,313);
assert.equal(new Set(courses.map(p=>p.key)).size,313);
assert.ok(nairobi && nyc);
for(const kind of types){
  let from=courses.at(-1);
  for(const to of courses){
    assert.equal(courseByKey(to.key),to);
    const events=[];
    const f=sortie(kind,from,to,(event,p)=>events.push([event,p]));
    const {s}=f;
    assert.equal(s.place,from);
    assert.equal(s.phase,'ready');
    f.action('assist');
    until(f,t=>t.phase==='crossing',35);
    assert.ok(s.y>=12 && s.distance>=850);
    assert.equal(s.place,from);
    until(f,t=>t.phase==='approach',3);
    assert.equal(s.place,to);
    assert.equal(s.autoLand,true);
    until(f,ended,40);
    assert.equal(s.phase,'landed',kind+' at '+to.label+' '+s.reason);
    assert.equal(s.reason,'route');
    assert.equal(s.y,0);
    assert.equal(s.speed,0);
    assert.ok(kind==='heli'?helipad(s):runway(s));
    assert.deepEqual(events.map(([event])=>event),['approach','touchdown','landed']);
    assert.equal(events[0][1],to);
    assert.equal(s.shots,0);
    from=to;
  }
}

// Full manual trip: accelerate, fly the compressed leg, align, descend and
// come to rest. Use the same digital and analog inputs as the controls.
for(const kind of types){
  const f=sortie(kind,nairobi,nyc);
  until(f,s=>s.phase==='approach',32,{thrust:1});
  assert.equal(f.s.place,nyc);
  until(f,ended,45,s=>{
    if(kind==='plane'){
      // Bleed airspeed and pulse descent to hold a shallow glide path.
      return {thrust:s.speed>34?-1:0,lift:s.y>(s.z-220)*.09?-1:0};
    }
    // Coast to a hover over the landing pad and lower the collective.
    return {thrust:s.z>390?1:0,lift:s.z<370?-.24:0};
  });
  assert.equal(f.s.assisted,false);
  assert.equal(f.s.phase,'landed',kind+' '+f.s.reason);
  assert.equal(f.s.reason,'route');
  assert.ok(kind==='heli'?helipad(f.s):runway(f.s));
}

for(const kind of types){
  const f=sortie(kind,nairobi,nairobi);
  const {s}=f;
  fly(f,1);
  assert.equal(s.phase,'ready');
  assert.equal(s.distance,0);
  f.action('assist');
  until(f,t=>!t.auto,10);
  assert.equal(s.phase,'flight');
  const altitude=s.y;
  fly(f,.5,{turn:1,lift:1});
  assert.ok(s.heading>0 && s.bank<0 && s.x>(s.heli?56:0));
  assert.ok(s.y>altitude);
  fly(f,1,{turn:-1});
  assert.ok(s.heading<0 && s.bank>0);
  f.action('camera');
  assert.equal(s.view,1);
  for(const next of [2,3,0]){
    f.action('camera');
    assert.equal(s.view,next);
  }
  f.action('seat');
  assert.equal(s.view,1);
  f.action('seat');
  assert.equal(s.view,0);
  f.action('assist');
  until(f,ended,40);
  assert.equal(s.phase,'landed');
  assert.equal(s.reason,'local');
  assert.equal(s.place,nairobi);
  fly(f,2,{thrust:1,fire:true});
  assert.equal(s.rpm,0);
  assert.equal(s.phase,'landed');

  // Both craft must collide with solid scenery, and stay stopped afterward.
  const g=sortie(kind,nairobi,nyc);
  g.s.obstacles.push({x:g.s.x,z:230,h:100,w:30,d:20});
  until(g,ended,10,{thrust:1});
  assert.equal(g.s.phase,'crash');
  assert.match(g.s.reason,/obstacle/i);
  const z=g.s.z;
  g.action('assist');
  fly(g,1,{thrust:1});
  assert.equal(g.s.z,z);
  assert.equal(g.s.auto,false);
}

// A plane needs a run-up. It has no rotorcraft armament or gunner controls.
{
  const f=sortie('plane',nairobi,nairobi);
  f.action('mode');
  fly(f,2,{lift:1,thrust:1,fire:true});
  assert.equal(f.s.y,0);
  assert.ok(f.s.speed>0);
  fly(f,5,{thrust:1,fire:true});
  assert.ok(f.s.y>5);
  assert.equal(f.s.shots,0);
  assert.equal(f.s.mode,0);
  assert.equal(f.s.drones.length,0);
}

function hover(){
  const f=sortie('heli',nairobi,nairobi);
  fly(f,1,{fire:true});
  assert.equal(f.s.shots,0);
  fly(f,2,{lift:1});
  fly(f,1);
  assert.ok(f.s.y>10);
  assert.equal(f.s.speed,0);
  assert.equal(f.s.distance,0);
  assert.equal(f.s.vertical,0);
  return f;
}

assert.deepEqual(modes,['Pilot assist','Gunner view','Auto gunner']);
// Selecting the gunner seat while parked keeps the helicopter on the pad.
{
  const f=sortie('heli',nairobi,nairobi);
  f.action('mode');
  fly(f,3,{fire:true,aimY:1});
  assert.equal(f.s.phase,'ready');
  assert.equal(f.s.y,0);
  assert.equal(f.s.shots,0);
  fly(f,1,{thrust:1});
  fly(f,4);
  assert.ok(Math.abs(f.s.y-8)<.2);
  assert.equal(f.s.speed,0);
}
// Pilot assist tracks the selected drone but waits for the player's trigger.
{
  const f=hover(), {s}=f;
  assert.equal(s.mode,0);
  const target=s.target;
  assert.ok(target>=0);
  f.action('target');
  assert.notEqual(s.target,target);
  fly(f,1);
  assert.equal(s.shots,0);
  until(f,t=>t.locked,4,{fire:true});
  assert.ok(s.score>=1);
  const shots=s.shots;
  fly(f,.6,{fire:true});
  assert.equal(s.shots,shots);
  until(f,t=>!t.locked,4);
  fly(f,.25,{fire:true});
  assert.ok(s.shots>shots);
}

// Gunner view holds position, allows manual aim, and snaps to a new target.
{
  const f=hover(), {s}=f;
  f.action('mode');
  assert.equal(s.mode,1);
  const {x,z,heading,gunPitch,gunYaw}=s;
  fly(f,.35,{thrust:1,turn:1,aimX:1,aimY:-1});
  assert.deepEqual([s.x,s.z,s.heading],[x,z,heading]);
  assert.ok(s.gunPitch<gunPitch && s.gunYaw>gunYaw);
  fly(f,.3,{fire:true});
  assert.ok(s.shots>0 && s.drones.every(d=>d.hp===6));
  f.action('target');
  const lockedOn=s.drones[s.target];
  assert.ok(lockedOn);
  fly(f,.25,{fire:true});
  assert.ok(lockedOn.hp<6);
  f.action('camera');
  assert.equal(s.mode,0);
  assert.equal(s.view,0);
  f.action('seat'); f.action('mode'); f.action('camera');
  assert.equal(s.mode,0); assert.equal(s.view,1);
}

// AI gunner fires only at targets. No player trigger is held on this flight.
{
  const events=[];
  const f=sortie('heli',nairobi,nairobi,e=>events.push(e)), {s}=f;
  f.action('mode');
  f.action('mode');
  assert.equal(s.mode,2);
  until(f,t=>t.score===5,15,{thrust:1});
  assert.ok(s.drones.every(d=>d.hp===0));
  const shots=s.shots;
  fly(f,1);
  assert.equal(s.shots,shots);
  assert.equal(s.target,-1);
  assert.equal(events.filter(e=>e==='shot').length,shots);
  assert.equal(events.filter(e=>e==='burst').length,5);
  f.action('mode');
  assert.equal(s.mode,0);
}
console.log('Aviation passed: 626 assisted legs, both manual routes, local flights, collisions and all three gunner modes.');
