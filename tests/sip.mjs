// Check the seated passenger's joint and tumbler trajectories in actor space.
import assert from 'node:assert/strict';
import {actor} from '../chapter1/actors.js';
import {Vector3} from '../chapter1/three.module.js';

const hero=actor(),root=hero.root,feet=[],arms=[];
const point=(part,...xyz)=>new Vector3(...xyz).applyMatrix4(part.matrixWorld);
root.traverse(o=>{
 if(o.name==='foot')feet.push(o);
 if(o.name==='fore')arms.push(o);
});
const head=root.getObjectByName('head'),right=arms[1],fist=right.geometry;
const startY=root.getObjectByName('pelvis').position.y;
let glass,rest,peak,previous,contact=0;
for(let i=0;i<=240;i++){
 const t=i/240;
 hero.pose('sip',t,8.2*t,0);root.updateMatrixWorld(true);
 if(!glass)glass=root.getObjectByName('tumbler');
 assert.ok(glass.visible);
 assert.notEqual(right.geometry,fist);
 const wrist=point(right,0,-.33,0);
 const grip=point(glass,.078,.023,.043);
 assert.ok(wrist.distanceTo(grip)<.0001,'hand lost its grip');
 const rim=point(glass,0,.115,.05);
 const lip=point(head,0,-.074,-.125);
 const separation=rim.distanceTo(lip);
 if(t>=.39&&t<=.6){
  assert.ok(separation<.001,'drinking rim missed lips');
  contact++;
 }
 if(i===0){rest=rim.y;assert.ok(separation>.35);}
 if(i===120){peak=rim.y;assert.ok(glass.rotation.x>.8);}
 if(i===240){assert.ok(separation>.35);assert.ok(Math.abs(rest-rim.y)<.01);}
 if(previous)assert.ok(previous.distanceTo(wrist)<.023,'abrupt change in wrist location');
 previous=wrist;
 assert.equal(root.getObjectByName('pelvis').position.y,.53);
 for(const foot of feet){
  const sole=point(foot,0,-.109,0);
  assert.ok(Math.abs(sole.y)<.001&&sole.z<-.45,'passenger feet should rest on the floor');
 }
 // Sample the whisky's free surface at opposite ends of its X diameter.
 const liquid=glass.getObjectByName('whisky'),buffer=liquid.geometry.attributes.position;
 const sample=index=>new Vector3().fromBufferAttribute(buffer,index).applyMatrix4(liquid.matrixWorld);
 assert.ok(Math.abs(sample(9).y-sample(27).y)<.0001);
 const y0=sample(0).y,y1=sample(18).y;
 assert.ok(Math.abs(y0-y1)<.006,'whisky should stay level');
 root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
}
assert.ok(peak>rest+.3&&contact>=50);
for(const state of ['idle','walk','ride','punchL','kick']){
 hero.pose(state,.42,10,0);
 assert.ok(!glass.visible);assert.equal(right.geometry,fist);
}
hero.pose('idle');assert.equal(root.getObjectByName('pelvis').position.y,startY);
hero.pose('sip',.5,14);assert.equal(root.getObjectByName('tumbler'),glass);
console.log('Passenger pose passed 241 samples, rim contact, grip, liquid level, feet and prop reuse.');
