import * as T from '../chapter1/three.module.js';
import {buildCockpit} from './cockpit.js?v=061';
import {airframe} from './airframes.js';
import {airfield} from './airfield.js';
import {clamp,padX,padZ} from './air-sim.js?v=061';

const {PI,sin,cos,max,min}=Math;
const vector=(...v)=>new T.Vector3(...v);

function release(group){
 group.removeFromParent();
 const resources=new Set();
 group.traverse(obj=>{
  if(obj.isInstancedMesh)obj.dispose();
  if(obj.geometry)resources.add(obj.geometry);
  if(obj.material)for(const m of [obj.material].flat()){
   resources.add(m);if(m.map&&!m.map.userData.shared)resources.add(m.map);
  }
 });
 resources.forEach(r=>r.dispose());
}
function sky(){
 const c=document.createElement('canvas');c.width=3072;c.height=1536;
 const a=c.getContext('2d'),g=a.createLinearGradient(0,0,0,1536);
 for(const [n,v] of [[0,'#074374'],[.30,'#257fc0'],[.397,'#68b6de'],[.464,'#cae0df'],[.498,'#ffdeb2'],[.56,'#d9b888'],[1,'#6a735c']])g.addColorStop(n,v);
 a.fillStyle=g;a.fillRect(0,0,c.width,c.height);
 let seed=158;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
 for(let i=0;i<92;i++){
  const x=rand()*3072,y=495+rand()*245,w=40+rand()*175;
  const h=(777-y)*(.1+rand()*.39);
  a.save();a.translate(x,y);a.scale(1,.53);
  for(let j=0;j<36;j++){
   const t=rand(),r=(.08+rand()*.57)*h*(.18+sin(t*PI)),u=t*w,v=rand()*h*.18-r*.51;
   const grad=a.createRadialGradient(u,v,r*.12,u,v,max(.5,r*1.38));
   grad.addColorStop(0,'rgba(255,247,223,.52)');grad.addColorStop(.64,'rgba(255,251,244,.21)');grad.addColorStop(1,'rgba(255,241,215,0)');
   a.fillStyle=grad;a.fillRect(u-r*2,v-r*2,4*r,4*r);
  }
  a.restore();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
 const dome=new T.Mesh(new T.SphereGeometry(4800,56,32),new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,depthWrite:false}));
 dome.renderOrder=-10;
 return dome;
}
function drone(i){
 const group=new T.Group(),hull=new T.MeshLambertMaterial({color:0x182433}),red=new T.MeshBasicMaterial({color:0xff3932});
 const part=(m,x,y,z,w,h,d)=>{
  const block=new T.Mesh(new T.BoxGeometry(w,h,d),m);block.position.set(x,y,z);group.add(block);return block;
 };
 part(hull,0,0,0,3,1.75,3.1);part(red,0,.05,1.6,2.4,.47,.15);
 for(const s of [-1,1]){
  part(hull,0,.1,0,10,.36,.64).rotation.y=s*.62;
  for(const d of [-1,1]){
   const rotor=new T.Mesh(new T.CylinderGeometry(1.82,1.82,.15,14),hull);
   rotor.position.set(s*3.87,.56,d*2.78);group.add(rotor);
   part(red,s*3.87,.65,d*2.78,.85,.36,.85);
  }
 }
 return {group,hull};
}
function shadow(kind){
 // A blurred silhouette anchors the aircraft without a second full scene pass.
 const c=document.createElement('canvas');c.width=c.height=256;
 const a=c.getContext('2d');a.translate(128,128);a.scale(16,16);a.fillStyle='#101821';
 a.shadowColor='#101821';a.shadowBlur=6;
 function oval(x,y,w,h){a.beginPath();a.ellipse(x,y,w,h,0,0,2*PI);a.fill();}
 if(kind==='heli'){
  oval(0,.1,1.4,3.5);a.fillRect(-.28,2,.56,5.3);a.fillRect(-1.2,6.3,2.4,.64);
  for(let i=0;i<4;i++){a.rotate(PI*.5);a.fillRect(-.16,0,.32,5.5);}
 }else{
  oval(0,.75,.72,4.25);a.fillRect(-5.5,-.77,11,1.63);a.fillRect(-1.65,3.98,3.3,.86);
 }
 const m=new T.Mesh(new T.PlaneGeometry(16,16),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
 m.rotation.order='YXZ';m.rotation.x=-PI/2;return m;
}

export function airView(renderer,environment){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.14,5400);
 scene.environment=environment;
 scene.fog=new T.Fog(0xf6dbb6,510,3160);
 const sun=new T.DirectionalLight(0xffebc6,2.75),fill=new T.DirectionalLight(0xddeeff,.74);
 sun.position.set(-33,36,21);fill.position.set(7,12,-22);
 const dome=sky();
 scene.add(new T.HemisphereLight(0xddecff,0xd7bc95,1.68),sun,fill,dome);
 const drones=Array.from({length:5},(_,i)=>drone(i));
 drones.forEach(d=>scene.add(d.group));
 let cockpit,seatAspect=0;
 function releaseCockpit(){if(cockpit)release(cockpit.cabin);cockpit=null;}
 let field,site,model,shade,kind,time=0,orbit=-2.10,tilt=.136,chase=0,drift=0;
 const origin=vector(),target=vector(),end=vector(),delta=vector();
 const flashes=[],rounds=[];
 function effect(geo,color){
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}));
  scene.add(mesh);mesh.visible=false;return mesh;
 }
 for(let i=0;i<4;i++)rounds.push({mesh:effect(new T.BoxGeometry(1,1,1),0xffe483),age:5});
 for(let i=0;i<36;i++)flashes.push({mesh:effect(new T.IcosahedronGeometry(1,0),[0xffad23,0xffebac,0x343743][i%3]),age:5,v:vector()});
 let weaponIndex=0,flareIndex=0;
 function shot(s,d){
  if(!model?.muzzle)return;
  const b=rounds[weaponIndex++%rounds.length];b.age=0;
  model.muzzle.getWorldPosition(origin);
  const h=s.heading+s.gunYaw,p=s.gunPitch;
  if(d)end.set(d.x,d.y,d.z);
  else end.set(sin(h)*cos(p),sin(p),-cos(h)*cos(p)).multiplyScalar(300).add(origin);
  delta.subVectors(end,origin);b.dist=delta.length();b.start=origin.clone();b.dir=delta.normalize().clone();
  b.mesh.position.copy(origin);b.mesh.lookAt(end);
 }
 function burst(d){
  for(let j=0;j<18;j++){
   const f=flashes[flareIndex++%flashes.length];
   f.age=0;f.mesh.position.set(d.x,d.y,d.z);
   f.v.set(2*Math.random()-1,2*Math.random()-.68,2*Math.random()-1).multiplyScalar(16);
  }
 }
 function resetLook(){orbit=-2.1;tilt=.136;chase=drift=0;}
 function load(place,type){
  if(site!==place){
   if(field)release(field);
   field=airfield(place);site=place;scene.add(field);
  }
  if(type!==kind){
   if(model){release(model.root);release(shade);releaseCockpit();}
   kind=type;model=airframe(type);shade=shadow(type);scene.add(model.root,shade);
  }
  rounds.concat(flashes).forEach(f=>f.age=5);
  resetLook();return field.userData.obstacles;
 }
 function rotate(dx,dy,hangar,pilot){
  if(pilot){chase=clamp(chase+dx*.002,-.19,.19);drift=clamp(drift+dy*.002,-.21,.16);return;}
  if(hangar){orbit+=dx*.008;tilt=clamp(tilt+dy*.004,.045,.56);}
  else {chase+=dx*.007;drift=clamp(drift+dy*.004,-.09,.8);}
 }
 function draw(dt,s,hangar,markers,paused){
  const w=innerWidth,h=innerHeight,aspect=w/h,tall=aspect<.93;
  const heli=kind==='heli',manual=!hangar&&s.mode===1;
  const {x,y,z}=s;
  if(!paused)time+=dt;
  camera.aspect=aspect;camera.clearViewOffset();
  const pilot=!hangar&&!manual&&s.view===1;
  model.root.visible=!manual&&!pilot;
  model.root.position.set(x,y+.02,z);
  model.root.rotation.set(s.pitch,-s.heading,s.bank,'YXZ');
  model.update(paused?0:dt,hangar?{rpm:.018,time}:s);
  shade.material.opacity=.5/(1+y*.085);
  shade.position.set(x+(y+1)*.75,.079,z-(y+1)*.45);shade.rotation.y=-s.heading;
  if(hangar){
   const alpha=orbit+.096*sin(time*.29);
   const screen=tall?.82:aspect<1.35?.47:.54;
   const r=(heli?13.6:11.4)/(screen*aspect*2*Math.tan(.34));
   const radius=max(heli?10.6:9.85,r);
   target.set(x,heli?1.94:1.45,z+(heli?1:.5));
   camera.position.set(sin(alpha)*radius,tilt*radius,cos(alpha)*radius).add(target);
   camera.fov=39;camera.lookAt(target);
   camera.setViewOffset(w,h,tall?0:-w*.18,tall?h*.225:0,w,h);
  }else if(pilot){
   if(!cockpit||seatAspect!==aspect){
    releaseCockpit();cockpit=buildCockpit(heli,aspect);seatAspect=aspect;
   }
   // Local seat offsets are measured from the landing gear origin.
   camera.position.set(heli?.33:-.285,heli?1.93:1.84,heli?-1.94:-.68);
   camera.position.applyQuaternion(model.root.quaternion).add(model.root.position);
   camera.fov=53.13;
   camera.rotation.set(-.16+s.pitch*.52,-s.heading,s.bank,'YXZ');
   camera.rotateY(-chase);camera.rotateX(drift);
   cockpit.update(s,chase,drift);
  }else if(manual){
   camera.fov=44;
   camera.position.set(x+sin(s.heading)*4.55,y+.64,z-cos(s.heading)*4.55);
   camera.rotation.set(s.gunPitch,-s.heading-s.gunYaw,0,'YXZ');
  }else{
   const a=s.heading+chase+(s.view===2?-.99:0),dist=(heli?18:15)*(s.view===3?1.7:1)*max(1,.96/aspect);
   const level=.225+min(.135,y*.003)+drift+(s.view===3?.25:0);
   camera.position.set(x-sin(a)*dist*cos(level),y+1.9+sin(level)*dist,z+cos(a)*dist*cos(level));
   camera.fov=54+clamp(s.speed/9,0,6);
   camera.lookAt(x+sin(a)*3,y+2.53,z-cos(a)*3);
   camera.rotateZ(s.bank*.19);
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  dome.position.copy(camera.position);
  const project=(tag,u,v,t)=>{
   target.set(u,v,t).project(camera);
   const show=(!pilot||target.y>-.015)&&target.z>-1&&target.z<1&&Math.abs(target.x)<.975&&Math.abs(target.y)<.94;
   tag.hidden=!show;
   if(show)tag.style.transform='translate(-50%,-50%) translate('+((target.x+1)*w*.5).toFixed(1)+'px,'+((1-target.y)*h*.5).toFixed(1)+'px)';
  };
  for(const [i,d] of drones.entries()){
   const b=s.drones[i],tag=markers[i];
   d.group.visible=!hangar&&!!b?.hp;
   if(!d.group.visible){tag.hidden=true;continue;}
   d.hull.emissive.set(b.hit>0?0xff6d1a:0);
   d.group.position.set(b.x,b.y,b.z);d.group.rotation.z=.13*sin(s.time*2+i);
   project(tag,b.x,b.y,b.z);
   tag.classList.toggle('lock',s.target===i&&!manual);tag.classList.toggle('impact',b.hit>0);
   tag.firstChild.textContent=Math.round(camera.position.distanceTo(d.group.position))+' m';
  }
  if(!hangar&&s.phase==='approach'&&s.y>3)project(markers[5],padX(kind),3,padZ(kind));
  else markers[5].hidden=true;
  for(const b of rounds){
   if(!paused)b.age+=dt;
   const t=b.age/.15;
   b.mesh.visible=t<1;
   if(t<1){
    b.mesh.position.copy(b.start).addScaledVector(b.dir,b.dist*(.14+t*.72));
    b.mesh.scale.set(.096,.096,b.dist*.27);b.mesh.material.opacity=1-t*.7;
   }
  }
  for(const f of flashes){
   if(!paused)f.age+=dt;
   f.mesh.visible=f.age<.94;
   if(!f.mesh.visible)continue;
   if(!paused){f.v.y-=dt*16;f.mesh.position.addScaledVector(f.v,dt);}
   f.mesh.scale.setScalar(1+3.5*f.age);f.mesh.material.opacity=1-f.age;
  }
  renderer.render(scene,camera);
  if(pilot){
   const wasAutoClear=renderer.autoClear;
   renderer.autoClear=false;
   try{renderer.clearDepth();renderer.render(cockpit.cabin,cockpit.eye);}
   finally{renderer.autoClear=wasAutoClear;}
  }
 }
 return {load,draw,rotate,resetLook,shot,burst,dispose:()=>{releaseCockpit();release(scene);}};
}
