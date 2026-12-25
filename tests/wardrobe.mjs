import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../chapter1/three.module.js';
import {actor} from '../chapter1/actors.js';

function rig(){
  const hero=actor('hero'),root=hero.root;
  const hands=[],feet=[];
  root.traverse(o=>{
    if(o.name==='fore')hands.push(o);
    if(o.name==='foot')feet.push(o);
  });
  const head=root.getObjectByName('head'),chest=root.getObjectByName('chest');
  function sample(pose,time,speed=0){
    hero.pose(pose,0,time,speed);root.updateMatrixWorld(true);
    root.traverseVisible(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name+' '+pose));
  }
  return {hero,root,hands,feet,head,chest,sample};
}
const at=(mesh,y=0)=>new T.Vector3(0,y,0).applyMatrix4(mesh.matrixWorld);

test('Five outfits share the existing skeleton, change visibly, and retain the default costume',()=>{
 const {hero,head,chest,sample,root}=rig(),other=actor('hero');
 const classic=chest.geometry,otherBody=other.root.getObjectByName('chest'),outfits=new Set();
 assert.equal(hero.outfit(),'classic');
 for(const key of ['classic','casual','sport','sleep','swim']){
   assert.equal(hero.outfit(key),key);
   outfits.add(chest.geometry);
   root.traverse(o=>{
     if(!o.geometry)return;
     for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
   });
   assert.equal(head.morphTargetInfluences.length,1);
   for(let i=0;i<60;i++)sample('walk',i/60,2);
   sample('dinner',3.2);sample('idle',0);
   assert.ok(!root.getObjectByName('dinner fork').visible);
   assert.equal(otherBody.geometry,classic);
 }
 assert.equal(outfits.size,5);
 assert.equal(hero.outfit('missing'),'swim');
 hero.outfit('classic');assert.equal(chest.geometry,classic);
});

test('Swimmer treads with face clear, uses alternating crawl strokes and flutter kicks, and stops',()=>{
 const {hero,head,hands,feet,sample}=rig();hero.outfit('swim');
 let lastHead=null;
 const recover=[0,0],submerged=[0,0],extensions=[0,0],lifts=[0,0];
 for(let i=0;i<=540;i++){
   const moving=i>=60&&i<450;
   sample('swim',i/60,moving?1.1:0);
   const pos=at(head);
   if(!moving&&(i<60||i>480))assert.ok(pos.y>.15&&Math.abs(pos.z)<.25);
   if(lastHead)assert.ok(pos.distanceTo(lastHead)<.073,'transition from tread to crawl');
   lastHead=pos;
   if(i<=95||i>=450)continue;
   for(const [j,hand] of hands.entries()){
     const p=at(hand,-.392);
     if(p.y>.08)recover[j]++;
     if(p.y<-.38)submerged[j]++;
     if(p.z<-.94)extensions[j]++;
     if(at(feet[j]).y>-.17)lifts[j]++;
     const other=at(hands[1-j],-.392);
     assert.ok(Math.abs(p.x)<.82&&p.z>-1.2);
     assert.ok(p.y<.1||other.y<0,'arms must alternate');
   }
 }
 for(const pair of [recover,submerged,extensions,lifts])assert.ok(pair.every(v=>v>12),String(pair));
});

test('Sleeping pose puts head on pillow, lifts chest with breath, and opens eyes upon waking',()=>{
 const {hero,head,chest,feet,sample}=rig();hero.outfit('sleep');
 const awake=head.geometry,heights=[];
 for(let i=0;i<300;i++){
   sample('sleep',i/60);
   assert.notEqual(head.geometry,awake);
   const pos=at(head);
   assert.ok(pos.z<-.65&&pos.z>-.75&&pos.y>.21&&pos.y<.26);
   assert.ok(feet.every(foot=>at(foot).z>.8&&at(foot).y<.12));
   heights.push(at(chest,.4).y);
 }
 assert.ok(Math.max(...heights)-Math.min(...heights)>.006);
 sample('idle',5);assert.equal(head.geometry,awake);assert.ok(at(head).y>1.5);
});
