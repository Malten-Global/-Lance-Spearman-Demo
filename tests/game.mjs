// Run with node tests/game.mjs. Exercises the production simulation directly.
// These checks do not synthesize browser/device events or inspect rendered frames.
import { initialize,advance,selectGear } from '../chapter1/transmission.js';
import { motorMix } from '../chapter1/sound.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newGame, missions, dist, turn, angle, clamp } from '../chapter1/simulation.js';

const blocks = [-51,-17,17,51].flatMap(x =>
  [-51,-17,17,51].map(z => ({ x, z, w:16, d:16 })));

function match(level=0, practice=false, obstacles=blocks) {
  const events=[];
  const s=newGame(obstacles, e=>events.push(e));
  s.start(level, practice);
  const step=(seconds,controls={},fps=60)=>{
    const axes={x:0,y:0,...controls};
    for(let i=0;i<Math.round(seconds*fps);i++)s.step(1/fps,axes);
  };
  function act(key, seconds=0, controls={}, fps=60) {
    s.action(key);
    step(seconds,controls,fps);
  }
  // Isolate mission gates by placing the player at specific objective markers.
  // Movement, combat and driving have separate tests using real time steps.
  const place=(target,offset=0)=>{
    assert.ok(s.free(target.x,target.z+offset,.35),'fixture must be reachable');
    Object.assign(s.hero,{x:target.x,z:target.z+offset});
  };
  return {s,step,act,place,events,log:type=>events.filter(e=>e.type===type)};
}

for(const fps of [30,60,120]){
  test('Punch alternation, hit timing and single damage at '+fps+' Hz',()=>{
    const {s,act,step,log}=match();
    const guard=s.guards[0];
    for(const [i,hand] of ['punchR','punchL','punchR'].entries()){
      act('punch',.10,{},fps);
      assert.equal(s.hero.mode,hand);
      assert.equal(guard.hp,3-i);
      act('kick',.10,{},fps); // Too early to queue a follow-up.
      assert.equal(guard.hp,2-i);
      assert.equal(log('attack').length,i+1);
      step(.20,{},fps);
      assert.equal(guard.hp,2-i);
    }
    assert.deepEqual(log('hit').map(e=>e.combo),[1,2,3]);
    assert.equal(guard.mode,'down');
    assert.equal(s.guards[1].hp,3);
    assert.equal(s.hero.hp,100);
  });

  test('Kick, recovery, buffered punch and guard defeat at '+fps+' Hz',()=>{
    const {s,act,step,log}=match();
    act('kick',.3,{},fps);
    assert.equal(s.guards[0].hp,1);
    act('kick',.35,{},fps);
    assert.equal(log('attack').length,1);
    act('punch'); // Queue within the last 160 ms of recovery.
    assert.equal(log('attack').length,1);
    step(.4,{},fps);
    assert.deepEqual(log('hit').map(e=>[e.kind,e.damage]),[['kick',2],['punchR',1]]);
    assert.equal(s.guards[0].hp,0);
  });
}

test('A wall stops attacks in both directions and blocks movement',()=>{
  const wall={x:-.5,z:13.15,w:3.5,d:.22};
  const {s,act,step,log}=match(0,false,[wall]);
  assert.equal(s.sight(s.hero,s.guards[0]),false);
  act('punch',.5);
  act('kick',1);
  step(1,{y:1,sprint:true});
  assert.ok(s.hero.z>13.55);
  assert.equal(log('attack').length,2);
  assert.equal(log('hit').length,0);
  assert.equal(s.hero.hp,100);
  assert.equal(s.guards[0].hp,3);
});

test('Guard windup, normal strike, held block and release',()=>{
  for(const blocked of [false,true]){
    const {s,step,act,log}=match();
    step(.2,{y:1});
    assert.equal(s.guards[0].mode,'windup');
    step(.7,{block:blocked});
    assert.equal(s.hero.hp,blocked?96:85);
    assert.equal(log('guardSwing').length,1);
    assert.equal(log('hurt')[0].blocked,blocked);
    act('kick');
    assert.equal(log('attack').length,0,'no attack during block or hit reaction');
    step(.3);
    act('punch',.2);
    assert.equal(s.guards[0].hp,2);
  }
});

test('Dodge avoids a live swing, respects cooldown, restores held block',()=>{
  const {s,step,act}=match();
  step(.2,{y:1});
  step(.4,{block:true});
  act('dodge',.26,{block:true});
  assert.equal(s.hero.mode,'dodge');
  assert.equal(s.hero.hp,100);
  act('punch');
  assert.equal(s.hero.mode,'dodge');
  step(.25,{block:true});
  assert.equal(s.hero.block,true);
  act('dodge');
  assert.equal(s.hero.mode,'block');
  step(.7);
  act('dodge');
  assert.equal(s.hero.mode,'dodge');
});

test('Walk, sprint, camera-relative movement, turn and recenter',()=>{
  const {s,step,act}=match(2);
  const start={...s.hero};
  step(.5,{y:1});
  const walked=dist(start,s.hero);
  assert.ok(walked>2&&walked<3);
  const next={...s.hero};
  step(.5,{y:1,sprint:true});
  assert.ok(dist(next,s.hero)>walked*1.5);
  s.cam=Math.PI/2;
  step(.5,{y:1});
  assert.ok(s.hero.x>start.x+2);
  step(.25,{x:1});
  assert.ok(s.hero.z>next.z-4);
  act('center');
  assert.ok(Math.abs(turn(s.cam,s.hero.a))<1e-8);
});

test('Jump, prohibit new airborne attacks and vehicle entry, land',()=>{
  const {s,step,act,log}=match();
  act('jump',.25);
  assert.ok(s.hero.y>.8);
  const vy=s.hero.vy;
  for(const key of ['kick','punch','jump','drive','bike','dodge'])act(key);
  assert.equal(s.hero.vy,vy);
  assert.equal(log('attack').length,0);
  assert.equal(s.riding,null);
  step(.7);
  assert.equal(s.hero.y,0);
  assert.equal(log('land').length,1);
  act('kick',.3);
  assert.equal(s.guards[0].hp,1);
});

test('Defeat is terminal until a fresh mission starts',()=>{
  const {s,step,act,log}=match();
  step(.2,{y:1});
  step(20);
  assert.equal(s.status,'down');
  assert.equal(s.hero.hp,0);
  assert.equal(log('down').length,1);
  const before={...s.hero};
  for(const key of ['punch','jump','drive','interact','dodge','kick'])act(key,1,{y:1});
  assert.deepEqual(s.hero,before);
  s.start(s.level);
  assert.equal(s.hero.hp,100);
  assert.equal(s.status,'playing');
  assert.equal(s.guards[0].hp,3);
});

test('Practice respawns a guard, prevents death, and preserves practice on restart',()=>{
  const {s,step,act}=match(0,true);
  assert.equal(s.targets.length,0);
  act('punch',.4);
  act('kick',.6);
  assert.equal(s.guards[0].hp,0);
  step(3.5);
  assert.equal(s.guards[0].hp,3);
  step(.2,{y:1});
  step(22);
  assert.equal(s.hero.hp,1);
  assert.equal(s.status,'playing');
  act('restart');
  assert.equal(s.practice,true);
  assert.equal(s.hero.hp,100);
  assert.equal(s.time,0);
});

for(const [kind,key] of [['sedan','drive'],['bike','bike']]){
  test(kind+' entry, throttle, steering, brake, reverse, dismount and reset',()=>{
    const {s,step,act,log}=match();
    act(key);
    const v=s.riding;
    assert.equal(v.kind,kind);
    const parked={...v};
    step(.75,{y:1});
    assert.ok(v.z<parked.z-2&&v.speed>5);
    act('drive');
    assert.equal(s.riding,v,'refuse high-speed dismount');
    for(const k of ['kick','punch','dodge','jump'])act(k);
    assert.equal(log('attack').length,0);
    step(.3,{y:1,x:1});
    assert.ok(v.x>parked.x&&v.a>.2);
    assert.equal(dist(s.hero,v),0);
    step(1,{jump:true});
    assert.ok(v.braking);
    assert.equal(v.speed,0);
    const stopped={...v};
    step(.5,{y:-1});
    assert.ok(v.speed<0&&v.z>stopped.z);
    step(.6,{jump:true});
    act('interact');
    assert.equal(s.riding,null);
    assert.ok(s.free(s.hero.x,s.hero.z,.45));
    assert.ok(dist(s.hero,v)>v.r);
    act(key);
    assert.equal(s.riding,v);
    act('restart');
    assert.equal(s.riding,null);
    assert.deepEqual(s.cars.find(car=>car.kind===kind),parked);
    assert.equal(s.hero.hp,100);
  });

  test(kind+' stops at a solid obstruction, then reverses',()=>{
    const {s,step,act,log}=match(2,false,[{x:0,z:4,w:15,d:1}]);
    act(key);
    const v=s.riding;
    step(2,{y:1});
    assert.ok(v.z>=4.5+v.len+v.r-1e-6);
    assert.ok(Math.abs(v.speed)<1);
    assert.equal(log('collision').length,1,'one impact, no chatter while trapped');
    const atWall=v.z;
    step(.75,{y:-1});
    assert.ok(v.z>atWall+1);
  });
}

test('Mission 1 requires both guards, close range and contact interaction',()=>{
  const {s,act,place,log}=match();
  const t=s.targets[0],p={...s.hero};
  place(t);act('interact');
  assert.equal(s.progress,0);
  place(p);act('punch',.4);act('kick',.6);
  assert.equal(s.guards[0].hp,0);
  place(t);act('interact');
  assert.equal(s.progress,0);
  place(s.guards[1],1.48);act('punch',.42);act('kick',.6);
  assert.equal(s.guards[1].hp,0);
  act('interact');
  assert.equal(s.progress,0);
  place(t);act('interact');
  assert.equal(s.status,'complete');
  assert.equal(log('complete').length,1);
});

test('Missions 2, 4, 5 and 6 enforce unique pickups and camera prerequisites',()=>{
  assert.equal(missions.length,7);
  for(const level of [1,3,4,5]){
    const {s,act,place,log}=match(level);
    assert.equal(s.targets.length,level===1?2:3);
    if(level===3){
      place(s.targets[2]);act('interact');
      assert.equal(s.progress,0);
    }
    s.targets.forEach((t,i)=>{
      place(t);act('interact');act('interact');
      assert.equal(t.done,true);
      assert.equal(s.progress,i+1);
    });
    assert.equal(s.status,'complete');
    assert.equal(log('complete').length,1);
  }
});

test('Mission 3 requires a vehicle and ordered drive-through checkpoints',()=>{
  const {s,step,act,place}=match(2);
  place(s.targets[0]);act('interact');
  assert.equal(s.progress,0);
  s.start(2);
  act('drive');
  const v=s.riding;
  const parkAt=({x,z})=>Object.assign(v,{x,z,speed:0,a:0});
  parkAt(s.targets[1]);step(.1);
  assert.equal(s.progress,0);
  s.targets.forEach((t,i)=>{
    parkAt({x:t.x,z:t.z+4.5});
    step(.5,{y:1});
    assert.equal(s.progress,i+1);
  });
  assert.equal(s.status,'complete');
});

test('Mission 7 spawns Kane only after three relays, then requires defeating him',()=>{
  const {s,place,act,log}=match(6);
  for(const t of s.targets){
    assert.equal(s.guards.some(g=>g.boss),false);
    place(t);act('interact');
  }
  const boss=s.guards.find(g=>g.boss);
  assert.equal(boss.hp,7);
  assert.equal(log('boss').length,1);
  place(boss,1.48);act('interact');
  assert.equal(s.status,'playing');
  for(const hp of [5,3,1,0]){
    act('kick',.8);
    assert.equal(boss.hp,hp);
  }
  assert.equal(s.status,'victory');
  assert.equal(log('complete').length,1);
});

test('Jump prevents same-frame entry before the first physics step',()=>{
  for(const key of ['drive','bike','interact']){
    const {s,act,step}=match();
    act('jump');
    act(key);
    assert.equal(s.riding,null);
    step(1);
    act(key);
    assert.ok(s.riding);
    act('drive',.15);
    assert.equal(s.riding,null);
    assert.equal(s.hero.y,0);
    assert.equal(s.hero.vy,0);
  }
});

test('Jump cancels a buffered follow-up strike before it can fire in air',()=>{
  const {s,act,step,log}=match();
  act('kick',37/60);
  act('punch');
  act('jump',16/60);
  assert.ok(s.hero.y>.75);
  assert.equal(s.hero.mode,'jump');
  assert.equal(log('attack').length,1);
  step(.6);
  assert.equal(log('attack').length,1);
  assert.equal(s.guards[0].hp,1);
});

// Full routes, with no repositioning, health edits, or changes to guard state.
// Use the same analogue controls a thumbstick supplies to the simulation.
for(const key of ['drive','bike']){
  test('Drive the entire taxi pursuit from spawn using '+key,()=>{
    const {s,act,log}=match(2);
    act(key);
    const v=s.riding;
    const [first,second,third]=s.targets;
    for(const point of [first,{x:1,z:-33.8},second,{x:34,z:-33.8},third]){
      for(let t=0;t<720&&dist(v,point)>2.5&&s.status==='playing';t++){
        const x=clamp(turn(v.a,angle(v,point))*2,-1,1);
        s.step(1/60,{x,y:v.speed<5.5?1:0});
      }
    }
    assert.equal(s.status,'complete');
    assert.deepEqual(log('collect').map(e=>e.target),[first,second,third]);
    assert.equal(s.progress,3);
  });
}

for(const level of [0,1,3,4,5,6]){
  test('Walk and fight through mission '+(level+1)+' from spawn',()=>{
    const {s,act,log}=match(level);
    for(let frame=0;frame<3600&&s.status==='playing';frame++){
      const target=s.targets.find(t=>!t.done)??s.guards.find(g=>g.boss);
      assert.ok(target,'there must be an active objective');
      let x=0,y=0;
      if(s.target(2.45)){
        if(!s.hero.cd)act('kick');
      }else if(!target.boss&&dist(s.hero,target)<.85){
        act('interact');
      }else{
        const heading=angle(s.hero,target)-s.cam;
        x=Math.sin(heading);y=Math.cos(heading);
      }
      s.step(1/60,{x,y});
    }
    assert.equal(s.status,level===6?'victory':'complete');
    assert.equal(log('complete').length,1);
    assert.equal(s.progress,s.targets.length);
    assert.ok(s.hero.hp>0);
  });
}

for (const [kind,limit] of [['sedan',7],['bike',9],['landcruiser',6.9]]) {
  test(kind+' sound follows real engine RPM, shifts, braking and reverse',()=>{
    const v=initialize({kind});
    const idle=motorMix(v,0);
    assert.equal(idle.road.gain,0);
    assert.equal(idle.rev.gain,0);
    assert.ok(idle.idle.gain>0);
    if(v.manual)selectGear(v,1);
    const at=(speed,gas,braking=false)=>{
      v.speed=speed;
      advance(v,0,{y:gas,jump:braking});
      const mix=motorMix(v,gas);
      assert.equal(mix.gear,v.gear);
      return mix;
    };
    const rolling=at(3,0),accelerating=at(3,1);
    assert.ok(rolling.road.gain>0);
    assert.ok(accelerating.rev.gain>rolling.rev.gain);
    assert.ok(at(3,1,true).rev.gain<accelerating.rev.gain);
    const before=at(limit,1);
    assert.ok(before.rev.rate>rolling.rev.rate);
    if(v.manual)selectGear(v,2);
    const after=at(limit+.1,1);
    assert.equal(after.gear,2);
    assert.ok(after.rev.rate<before.rev.rate);
    v.speed=0;
    if(v.manual)selectGear(v,-1);
    const reverse=at(-3,v.manual?1:-1);
    assert.equal(reverse.gear,-1);
    assert.ok(reverse.road.gain>0);
    assert.ok(reverse.rev.rate>idle.rev.rate);
  });
}
test('One dodge cue, no phantom impact when a guard misses',()=>{
  const {act,step,log}=match();
  step(.2,{y:1});step(.4);
  act('dodge',.26);act('dodge',.15);
  assert.equal(log('evade').length,1);
  assert.equal(log('guardSwing').length,1);
  assert.equal(log('hurt').length,0);
});
