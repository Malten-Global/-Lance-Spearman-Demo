// Geometry and motion checks. Run with node tests/actors.mjs from web/.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {actor} from '../chapter1/actors.js';
import {Vector3} from '../chapter1/three.module.js';

const hero=actor();
const guard=actor('guard');
const free=['jump','ride','down'];
const clips=['idle','walk','run','windup','punchR','punchL','kick','block','dodge','hurt',...free];
const near=(a,b,tolerance=.0001)=>assert.ok(Math.abs(a-b)<tolerance,`${a} expected ${b} ± ${tolerance}`);
const position=(mesh,y=0)=>new Vector3(0,y,0).applyMatrix4(mesh.matrixWorld);
function meshes(actor){
  const parts=[];
  actor.root.traverse(x=>{if(x.geometry?.attributes.color)parts.push(x);});
  return parts;
}
function sample(actor,state,t,distance=1.9,time=t){
  actor.pose(state,t,time,state==='run'?8.4:state==='walk'?4.7:0,distance);
  actor.root.updateMatrixWorld(true);
}
// Exact extrema in world coordinates, including articulated heels and knuckles.
function min(mesh,k){
  const a=mesh.geometry.attributes.position.array,m=mesh.matrixWorld.elements;
  let low=Infinity;
  for(let i=0;i<a.length;i+=3)
    low=Math.min(low,m[k]*a[i]+m[k+4]*a[i+1]+m[k+8]*a[i+2]+m[k+12]);
  return low;
}
for(const who of [hero,guard,actor('boss'),actor('contact'),actor('civilian')]){
  const parts=meshes(who);
  assert.equal(parts.length,13);
  assert.ok(parts.reduce((a,x)=>a+x.geometry.index.count/3,0)<16000);
  for(const x of parts)for(const attribute of Object.values(x.geometry.attributes)){
    assert.ok(attribute.array.every(Number.isFinite),x.name);
  }
}
const parts=meshes(hero),feet=parts.filter(x=>x.name==='foot'),hands=parts.filter(x=>x.name==='fore');
for(const state of clips)for(let i=0;i<=60;i++){
  sample(hero,state,i/60);
  for(const x of parts){
    assert.ok(x.matrixWorld.elements.every(Number.isFinite),state);
    assert.ok(min(x,1)>-.003,`${state} frame ${i} ${x.name} intersects the ground`);
  }
  if(!free.includes(state))
    assert.ok(Math.min(...feet.map(f=>min(f,1)))<.004,`${state} frame ${i} missed ground`);
}
for(const who of [hero,guard])for(const state of ['punchL','punchR','kick']){
  const kick=state==='kick';
  const limb=meshes(who).filter(x=>x.name===(kick?'foot':'fore'))[state==='punchL'?0:1];
  for(const range of [1.16,1.53,kick?1.96:1.90]){
    sample(who,state,.42,range,0);
    const contact=-min(limb,2),point=position(limb,kick?0:-.392);
    assert.ok(Math.abs(point.x)<.095 && point.y>(kick?.94:1.25),state+' misses torso');
    near(contact,range-.115,.085);
    for(const t of [.11,.26,.69,.94,1]){
      sample(who,state,t,range,0);
      assert.ok(-min(limb,2)<contact-.075,state+' should make contact on the damage frame');
    }
  }
}
sample(hero,'idle',0,4);
assert.ok(hands.every(m=>position(m,-.392).y<.87));
sample(hero,'idle',0,1.75);
assert.ok(hands.every(m=>position(m,-.392).y>1.38));
sample(hero,'ride',0);
for(const [i,s] of [-1,1].entries()){
  const grip=position(hands[i],-.392),peg=position(feet[i]);
  near(grip.x,s*.32);near(grip.y,1.10);near(grip.z,-.43);
  near(peg.x,s*.265);near(min(feet[i],1),.302);near(peg.z,-.20);
}
const start=performance.now(),count=12000;
for(let i=0;i<count;i++)hero.pose(clips[i%clips.length],i%100/100,i/60,3,1.8);
const cost=(performance.now()-start)/count;
assert.ok(cost<1,`Pose evaluation took ${cost.toFixed(2)} ms`);
console.log(`Actors passed. ${clips.length} clips, five wardrobes, ${(cost*1000).toFixed(1)} µs per CPU pose.`);
