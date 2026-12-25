// Check the real pool meshes and particle buffers, without requiring WebGL.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vehicle} from '../chapter1/vehicles.js?v=056';
import {createDamageFX} from '../chapter1/player-damage.js?v=056';

for(const kind of ['sedan','bike','landcruiser']){
 test(kind+' visibly degrades, burns, explodes and returns clean to the vehicle pool',()=>{
  const v=vehicle(kind),parts=[];
  v.root.traverse(o=>{if(o.isMesh)parts.push([o,o.geometry,o.material,o.visible]);});
  const fixture=v.root.children.slice();
  const find=name=>v.root.getObjectByName(name);
  for(const mode of ['damage','blast']){
   const fx=createDamageFX(v.root,kind);
   const hull={integrity:100,hits:0,burning:false,fuse:6,age:0,exploded:false};
   const smoke=find('Engine smoke and flames'),scars=find('Chipped paint and star fractures');
   fx.update(hull,0);assert.ok(!smoke.visible&&!scars.visible);
   Object.assign(hull,{integrity:80,hits:1});fx.update(hull,.05);
   assert.ok(smoke.visible&&scars.visible);
   fx.update(hull,.08);fx.update(hull,.02);
   assert.ok(find('Tracers and sparks').visible);
   const first=scars.geometry.drawRange.count;
   Object.assign(hull,{integrity:40,hits:3});fx.update(hull,.1);
   assert.ok(scars.geometry.drawRange.count>first);
   if(mode==='blast'){
    const smokeCount=smoke.geometry.instanceCount;
    Object.assign(hull,{integrity:0,hits:5,burning:true});fx.update(hull,.2);
    assert.ok(smoke.geometry.instanceCount>smokeCount);
    const before=smoke.geometry.attributes.centre.array.slice();
    fx.update(hull,0);assert.deepEqual(smoke.geometry.attributes.centre.array,before);
    Object.assign(hull,{burning:false,exploded:true,fuse:0,age:.28});fx.update(hull,.1);
    assert.ok(!smoke.visible&&!scars.visible);
    assert.ok(find('Bodywork fragments').visible&&find('Flame and flash').visible);
    assert.ok(v.mount.parent.position.y>0);
    hull.age=3;fx.update(hull,.1);
    assert.ok(!find('Bodywork fragments').visible);
    assert.ok(!!find('Turbulent smoke').visible);
    if(kind==='bike')assert.ok(v.mount.parent.rotation.z>1.3);
   }
   v.root.traverse(o=>{
    for(const a of Object.values(o.geometry?.attributes||{}))assert.ok(a.array.every(Number.isFinite));
   });
   fx.dispose();fx.dispose();
   assert.deepEqual(v.root.children,fixture);
   assert.equal(find('Vehicle damage'),undefined);
   for(const [o,geometry,material,visible] of parts){
    assert.equal(o.geometry,geometry);assert.equal(o.material,material);assert.equal(o.visible,visible);
   }
  }
 });
}
