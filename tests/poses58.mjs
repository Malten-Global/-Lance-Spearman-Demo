import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from '../chapter1/three.module.js';
import {actor} from '../chapter1/actors.js';

const at=(node,y=0)=>new Vector3(0,y,0).applyMatrix4(node.matrixWorld);
function rig(kind){
  const {root,pose,outfit}=actor(kind);
  const skin=[];
  root.traverse(o=>{if(o.geometry?.attributes.color)skin.push(o);});
  const joints=name=>skin.filter(o=>o.name===name);
  function sample(mode,t,d=1.15){
    const receiving=mode==='thrown'||mode==='pinned';
    root.position.z=(receiving?-1:1)*d/2;
    root.rotation.y=receiving?Math.PI:0;
    pose(mode,t,1.86*t,0,d);
    root.updateMatrixWorld(true);
    let floor=Infinity;
    for(const node of skin){
      const m=node.matrixWorld.elements,xyz=node.geometry.attributes.position.array;
      for(let i=0;i<xyz.length;i+=3)
        floor=Math.min(floor,m[1]*xyz[i]+m[5]*xyz[i+1]+m[9]*xyz[i+2]+m[13]);
    }
    assert.ok(floor>-.003,mode+' sinks into floor at '+t);
  }
  return {sample,outfit,head:joints('head')[0],hips:joints('pelvis')[0],
    hands:joints('fore'),feet:joints('foot'),shoulders:joints('upper')};
}

test('Shower rinses both sides and keeps both feet on the floor',()=>{
  const lance=rig('hero');
  assert.equal(lance.outfit('swim'),'swim');
  const high=[0,0],low=[0,0];
  for(let i=0;i<=260;i++){
    lance.sample('shower',i/60);
    assert.ok(lance.feet.every(f=>Math.abs(at(f).y-.109)<.002));
    lance.hands.forEach((h,j)=>{
      const grip=at(h,-.392);
      if(grip.distanceTo(at(lance.head))<.21)high[j]++;
      if(grip.y<1.45)low[j]++;
    });
  }
  assert.ok([...high,...low].every(n=>n>35));
});

test('Samson is visibly taller and broader, and flips Lance over his hip',()=>{
  const lance=rig('hero'),samson=rig('samson');
  const width=r=>at(r.shoulders[0]).distanceTo(at(r.shoulders[1]));
  for(const r of [lance,samson])r.sample('idle',0);
  assert.ok(at(samson.head).y>at(lance.head).y+.24);
  assert.ok(width(samson)>width(lance)*1.3);
  let inverted=0;
  for(let i=0;i<=168;i++){
    lance.sample('thrown',i/168);samson.sample('judo',i/168);
    if(lance.feet.every(f=>at(f).y>at(lance.head).y+.4))inverted++;
  }
  assert.ok(inverted>10&&at(lance.head).y<.27&&at(samson.head).y>1.7);
});

test('Double-leg ends with both shoulders pinned, independent of starting distance',()=>{
  const lance=rig('hero'),samson=rig('samson');
  for(const d of [.85,1.15,1.86]){
    for(let i=0;i<=168;i++){
      lance.sample('wrestle',i/168,d);samson.sample('pinned',i/168,d);
    }
    assert.ok(at(lance.hips).y<.5&&at(samson.hips).y<.23);
    for(const shoulder of samson.shoulders){
      assert.ok(at(shoulder).y<.24);
      assert.ok(lance.hands.some(h=>at(h,-.392).distanceTo(at(shoulder))<.18));
    }
  }
});
