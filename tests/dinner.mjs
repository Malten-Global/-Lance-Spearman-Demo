// Sample the meal in world space on the existing hero rig.
import assert from 'node:assert/strict';
import {actor} from '../chapter1/actors.js';
import {createDinner} from '../chapter1/dinner.js';
import {PerspectiveCamera,Vector3} from '../chapter1/three.module.js';

const hero=actor(),camera=new PerspectiveCamera(44,16/9,.02,200);
globalThis.document={createElement:()=>({getContext(){return {canvas:this,fillRect(){}};}})};
const meal=createDinner({hero,camera});
delete globalThis.document;
const rig=hero.root,arms=[],head=rig.getObjectByName('head');
rig.traverse(part=>{if(part.name==='fore')arms.push(part);});
const closed=arms[0].geometry;
const point=(object,x=0,y=0,z=0)=>new Vector3(x,y,z).applyMatrix4(object.matrixWorld);
let fork,glass,lipContacts=0,sips=0,previous,clearance=1;
for(let i=0;i<=720;i++){
 const t=i/60;
 meal.draw(t);rig.updateMatrixWorld(true);meal.root.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 fork=rig.getObjectByName('dinner fork');
 glass=rig.getObjectByName('tumbler');
 assert.ok(fork.visible&&glass.visible);
 const tip=point(fork),mouth=point(head,0,-.074,-.125);
 const bite=rig.getObjectByName('steak bite'),slice=meal.root.getObjectByName('sirloin slice');
 assert.equal(slice.visible,t<1.46||t===12);
 assert.equal(bite.visible,t>=1.46&&t<3.57);
 if(t>=1.45&&t<=1.5)assert.ok(tip.distanceTo(point(slice))<.008,'fork must reach steak');
 if(t>=3.22&&t<=3.5){
  assert.ok(tip.distanceTo(mouth)<.01,'fork must reach lips');
  assert.ok(head.morphTargetInfluences[0]>.4,'jaw must open at bite');
  lipContacts++;
 }
 if(t>=7.75&&t<=9.18){
  assert.ok(point(glass,0,.115,.05).distanceTo(mouth)<.001,'rim must touch lips');
  sips++;
 }
 if(previous)assert.ok(previous.distanceTo(tip)<.017,'no abrupt changes');
 previous=tip;
 assert.ok(point(fork,-.226).distanceTo(point(arms[0],0,-.33))<.001,'fork grip');
 assert.ok(point(glass,.078,.023,.043).distanceTo(point(arms[1],0,-.33))<.001,'glass grip');
 for(const fore of arms)for(let k=0;k<=33;k++){
  const p=point(fore,0,-k*.01);
  if(p.z>.29)clearance=Math.min(clearance,p.y-.05);
 }
 for(const v of [point(head,0,.19),point(glass),point(fork),point(slice),new Vector3(0,.78,.595)]){
  v.project(camera);assert.ok(Math.abs(v.x)<.93&&Math.abs(v.y)<.9,'meal stays in frame');
 }
}
assert.ok(clearance>.73,'wrists must clear table '+clearance);
assert.ok(lipContacts>14&&sips>80);
hero.pose('sip',.5,3);
assert.ok(!fork.visible&&glass.visible&&arms[0].geometry===closed);
hero.pose('idle',0,2);
assert.ok(!fork.visible&&!glass.visible&&arms.every(arm=>arm.geometry===closed));
assert.equal(head.morphTargetInfluences[0],0);
console.log('Dinner passed 721 samples of plate pickup, bite, sip, camera framing, grip and prop cleanup.');
