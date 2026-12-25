// Chase cast. All coordinates are metres. A zero heading looks along -Z.
// Vehicle and actor factories retain their shared geometry across encounters.
import * as T from './three.module.js';
import {chaseEffects,fallSeconds,fallingPosition} from './chase-effects.js?v=055';
import {vehicle} from './vehicles.js?v=057';
import {actor} from './actors.js?v=057';

const {cos,sin,PI,hypot,min,max}=Math,tau=PI*2,sides=[-1,1],V=T.Vector3;
const coal=0x141c25,graphite=0x27343f,steel=0x81909a,alloy=0xc3c7c3,
      ink=0x0c1017,rust=0xb3261d,scarlet=0xef4531,gold=0xffba40,cream=0xfff0ca;
const series=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));

// Bake rigid components into a single indexed mesh. Smooth normals within a
// patch, crease at the joints, keep the moving hubs in their own reference frames.
function hull(){
 const pos=[],rgb=[],index=[],color=new T.Color();
 function vertex(p){pos.push(...p);rgb.push(color.r,color.g,color.b);}
 function patch(c,rows){
  color.set(c);
  const start=pos.length/3,n=rows[0].length;
  for(const row of rows)for(const p of row)vertex(p);
  for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){
   const a=start+(i-1)*n+j-1;
   index.push(a,a+1,a+n,a+1,a+n+1,a+n);
  }
 }
 function face(c,a,b,d,e){patch(c,[[a,b],[e,d]]);}
 function plate(c,ring){
  color.set(c);
  const base=pos.length/3;
  for(const p of ring)vertex(p);
  for(let i=2;i<ring.length;i++)index.push(base,base+i-1,base+i);
 }
 function prism(c,ring,vector){
  const rim=ring.map(v=>v.map((x,i)=>x+vector[i]));
  plate(c,ring);plate(c,rim);
  for(let i=0;i<ring.length;i++){
   const j=(i+1)%ring.length;
   face(c,ring[i],ring[j],rim[j],rim[i]);
  }
 }
 function box(c,x,y,z,w,h,d){
  prism(c,[[x-w/2,y-h/2,z-d/2],[x+w/2,y-h/2,z-d/2],
   [x+w/2,y-h/2,z+d/2],[x-w/2,y-h/2,z+d/2]],[0,h,0]);
 }
 function rod(c,a,b,r,n=8,endRadius=r){
  const dir=new V(...b).sub(new V(...a)).normalize();
  const u=new V().crossVectors(dir,Math.abs(dir.y)<.95?new V(0,1,0):new V(1,0,0)).normalize();
  const v=new V().crossVectors(dir,u);
  const rows=[a,b].map((origin,k)=>series(n,t=>{
   const radius=k?endRadius:r;
   return u.clone().multiplyScalar(radius*cos(t*tau)).addScaledVector(v,radius*sin(t*tau)).add(new V(...origin)).toArray();
  }));
  patch(c,rows);
  for(const row of rows)plate(c,row.slice(0,-1));
 }
 function tube(c,line,r,n=7){
  for(let i=1;i<line.length;i++)rod(c,line[i-1],line[i],r,n);
 }
 function egg(c,x,y,z,w,h,d,n=12,m=8){
  patch(c,series(m,v=>series(n,u=>[x+w*sin(PI*v)*cos(tau*u),
    y+h*cos(PI*v),z+d*sin(PI*v)*sin(tau*u)])));
 }
 function finish(material,name,shadow=true){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=shadow;
  return mesh;
 }
 return {patch,face,prism,box,rod,tube,egg,finish};
}

function pilots(h){
 const {egg,rod,box}=h;
 box(ink,0,-.47,-1.1,1.21,.08,1.42);
 box(ink,0,.017,-1.595,1.12,.285,.229);
 for(const s of sides){
  const x=s*.374;
  egg(ink,x,.066,-.608,.254,.47,.141);
  egg(graphite,x,.075,-.86,.204,.29,.142);
  rod(steel,[x-.103,.28,-.954],[x+.123,-.064,-1.01],.023);
  egg(ink,x,.50,-.889,.146,.192,.152);
  egg(s<0?scarlet:alloy,x,.55,-.886,.159,.152,.161);
  egg(0x273a46,x,.512,-.996,.149,.081,.078);
  for(const side of sides){
   rod(graphite,[x+.157*side,.229,-.875],[x+.203*side,.058,-1.00],.062);
   rod(graphite,[x+.203*side,.058,-1.00],[x+.135*side,.118,-1.27],.058);
   egg(ink,x+.135*side,.118,-1.27,.049,.049,.068);
   rod(steel,[x+.135*side,-.145,-1.30],[x+.135*side,.124,-1.27],.014);
   egg(ink,x+.15*side,.48,-.868,.037,.074,.074);
  }
 }
}

function airframe(h,windows,lamps){
 const {patch,rod,tube,box,egg,prism,face}=h;
 // z, half-width, half-height, vertical centre, windshield top and sill.
 const sections=[
  [-2.365,.014,.018,-.37,0,2.02],[-2.30,.28,.205,-.345,0,2.01],
  [-2.09,.533,.418,-.249,0,1.95],[-1.77,.714,.633,-.096,0,1.90],
  [-1.382,.837,.839,.017,.02,1.86],[-1.071,.885,.918,.048,.49,1.84],
  [-.632,.917,.973,.05,.64,1.84],[-.31,.939,.984,.058,.67,1.84],
  [.121,.947,.99,.06,.706,1.87],[.918,.89,.932,.097,.716,1.89],
  [1.328,.817,.853,.143,.765,1.91],[1.817,.677,.701,.213,.89,1.94],
  [2.21,.468,.455,.32,0,0],[2.62,.242,.232,.428,0,0]
 ];
 const sidePoint=(s,i,a,extra=0)=>{
  const [z,w,h,y]=sections[i];return [s*(w+extra)*sin(a),y+(h+extra)*cos(a),z];
 };
 for(const s of sides){
  const row=(i,a,b,n=8)=>series(n,u=>sidePoint(s,i,a+(b-a)*u));
  const path=(from,to,fn)=>series(to-from,(_,j)=>fn(j+from));
  const edges=i=>sections[i].slice(4);
  const line=(a,b,id)=>path(a,b,i=>sidePoint(s,i,edges(i)[id]));
  // Raised windscreen surround, sliding door and inset passenger glass.
  patch(graphite,path(4,11,i=>row(i,0,edges(i)[0],6)));
  patch(coal,path(0,11,i=>row(i,edges(i)[1],PI,10)));
  patch(graphite,path(11,13,i=>row(i,0,PI,18)));
  for(const [a,b] of [[0,4],[4,7],[7,8],[8,10],[10,11]]){
   const solid=a===7||a===10;
   (solid?h:windows).patch(solid?graphite:0xc4edff,path(a,b,i=>row(i,...edges(i),10)));
   if(a)tube(coal,row(a,...edges(a),7),.028);
  }
  tube(graphite,line(0,11,0),.032);
  tube(graphite,line(0,11,1),.036);
  tube(rust,path(2,11,i=>sidePoint(s,i,edges(i)[1]+.132,.009)),.059);
  tube(scarlet,path(2,11,i=>sidePoint(s,i,edges(i)[1]+.09,.017)),.023);
  tube(steel,path(5,11,i=>sidePoint(s,i,edges(i)[1]+.36,.012)),.011);
  for(const i of [7,10])tube(ink,row(i,1.94,2.74,4),.014);
  rod(alloy,[s*.923,-.108,-.415],[s*.918,-.108,-.549],.019);
  for(let j=0;j<4;j++){
   const i=.5+.12*j;
   rod(steel,[s*.784,-.353,i],[s*.778,-.399,i+.058],.009,5);
  }
  // Separate streamlined turbine housings, inlet rings and split exhausts.
  const x=s*.408;
  egg(graphite,x,.889,.718,.304,.291,1.115,18);
  const inlet=(c,z1,z2,r)=>rod(c,[x,.939,z1],[x,.939,z2],r,20);
  inlet(steel,-.215,-.36,.198);inlet(ink,-.36,-.376,.17);
  for(let i=-2;i<3;i++)rod(graphite,[x+.049*i,.811,-.384],[x+.049*i,1.068,-.384],.012,5);
  rod(steel,[x,.917,1.188],[x,.994,1.969],.203,16,.152);
  rod(coal,[x,.993,1.962],[x,1.002,2],.121,16);
  // Skids, curved fore tips, pickup steps and braced supports.
  const u=s*.962;
  rod(graphite,[u,-1.356,-1.635],[u,-1.356,1.5],.071,12);
  tube(steel,[[u,-1.356,-1.63],[u,-1.322,-1.782],[u,-1.16,-1.966]],.067,10);
  for(const z of [-1,.816]){
   rod(graphite,[s*.23,-.65,z],[u,-1.345,z+.19],.058,10);
   rod(steel,[u,-1.331,z+.18],[u,-1.11,z+.12],.034);
  }
  rod(graphite,[u,-1.11,-.891],[u,-1.11,.96],.045);
  tube(coal,[[s*.751,.486,-1.18],[s*.97,.45,-1.352],[s*1.015,.34,-1.39]],.017);
  egg(ink,s*1.015,.334,-1.39,.041,.076,.067);
  lamps.egg(s>0?0x6afcc0:scarlet,s*.854,-.25,1.01,.044,.04,.052);
 }
 pilots(h);
 // Tail boom with integral fin, removable inspection plates and stabilisers.
 rod(graphite,[0,.33,1.89],[0,.839,6.29],.364,24,.109);
 rod(steel,[0,.336,2.08],[0,.371,2.136],.36,20,.352);
 for(const z of [4.83,5.067,5.304]){
  const r=.369-(z-1.89)*.058,y=.33+(z-1.89)*.116;
  rod(scarlet,[0,y,z],[0,y+.012,z+.105],r+.001,18,r-.005);
 }
 prism(graphite,[[-.051,.82,5.43],[-.051,1.916,6.25],[-.051,1.916,6.64],
   [-.051,.82,6.308],[-.051,.098,6.246],[-.051,.094,6.025]],[.102,0,0]);
 prism(scarlet,[[-.052,1.71,6.078],[-.052,1.924,6.25],[-.052,1.924,6.645],
    [-.052,1.71,6.59]],[.104,0,0]);
 for(const s of sides){
  prism(graphite,[[0,.648,4.4],[1.39*s,.736,4.68],[1.39*s,.736,5.06],[0,.648,5.024]],[0,.069,0]);
  box(scarlet,s*1.396,.78,4.875,.052,.209,.415);
  rod(coal,[.057*s,-.097,6.22],[0,.825,6.01],.026);
  // Matching crimson fork graphics on both faces of the tail fin.
  face(scarlet,[s*.054,1.54,6.045],[s*.054,1.6,6.229],[s*.054,1.22,6.133],[s*.054,1.01,5.88]);
 }
 rod(steel,[-.214,.866,6.041],[.225,.866,6.041],.111,12);
 rod(steel,[0,.978,0],[0,1.444,0],.221,16,.113);
 rod(coal,[0,1.30,0],[0,1.526,0],.082,16);
 rod(ink,[0,1.151,.733],[0,1.42,.818],.021,8,.01);
 egg(graphite,0,-.681,-1.643,.23,.183,.214);
 lamps.egg(cream,0,-.529,-2.191,.102,.048,.08);
}

function propeller(material,main){
 const h=hull(),count=main?4:3,r=main?5.09:.825,w=main?.252:.129;
 h.rod(steel,[0,-.096,0],[0,.061,0],main?.156:.079,16);
 for(let i=0;i<count;i++){
  const a=i*tau/count;
  function pt(t,v){
   const x=r*t,z=w*(v+(t>.82?(t-.82)*1.72:0));
   return [x*cos(a)-z*sin(a),x*(main?.014:0)-v*w*.078,x*sin(a)+z*cos(a)];
  }
  h.rod(steel,pt(0,0),pt(.19,0),main?.049:.029);
  if(main)h.rod(graphite,[0,-.19,0],pt(.11,.08),.024);
  for(const [c,p,q] of [[coal,.16,.82],[graphite,.82,.925],[gold,.925,.955],[coal,.955,1]]){
   h.prism(c,[pt(p,-.5),pt(q,-.5),pt(q,.5),pt(p,.5)],[0,main?.027:.016,0]);
  }
 }
 const prop=h.finish(material,main?'Main rotor':'Tail rotor',false);
 prop.position.set(main?0:.212,main?1.482:.866,main?0:6.041);
 if(!main)prop.rotation.z=-PI/2;
 // A translucent swept edge keeps the blades readable between drawn frames.
 const arc=hull();
 for(let i=0;i<count;i++){
  const a=i*tau/count;
  arc.patch(0xb8c2c9,series(9,t=>[.22,.98].map(u=>[r*u*cos(a-t*.55),.014*r*u,r*u*sin(a-t*.55)])));
 }
 const blur=arc.finish(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.084,
   side:T.DoubleSide,depthWrite:false}),'Rotor motion',false);
 blur.material.forceSinglePass=true;
 prop.add(blur);
 return prop;
}

function searchlight(){
 const root=new T.Group(),down=new V(0,-1,0),ray=new V();
 const light=hull();
 light.egg(ink,0,0,0,.183,.17,.183);
 light.rod(steel,[0,-.004,0],[0,-.17,0],.149,18,.156);
 const lamp=light.finish(new T.MeshStandardMaterial({vertexColors:true,metalness:.38,
   roughness:.35,side:T.DoubleSide}),'Gimballed searchlight');
 const glass=new T.Mesh(new T.CircleGeometry(.135,24),new T.MeshBasicMaterial({color:0xfff4cd,toneMapped:false}));
 glass.rotation.x=PI/2;glass.position.y=-.173;lamp.add(glass);
 const cone=new T.CylinderGeometry(.082,1,1,32,1,true);
 cone.translate(0,-.5,0);
 const rgba=[];
 for(let i=0;i<cone.attributes.position.count;i++){
  const y=cone.attributes.position.getY(i);
  rgba.push(1,.918,.65,y>-.01?.19:.024);
 }
 cone.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
 const beam=new T.Mesh(cone,new T.MeshBasicMaterial({vertexColors:true,
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
 beam.name='Shaft';beam.material.forceSinglePass=true;
 const mask=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const r=hypot(i%64-31.5,(i>>6)-31.5)/32;
  const edge=max(0,1-r*r);
  mask.set([255,236,176,Math.round(255*edge*edge)],i*4);
 }
 const map=new T.DataTexture(mask,64,64);
 map.needsUpdate=true;map.magFilter=T.LinearFilter;
 const pool=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.48}));
 pool.name='Road search pool';pool.rotation.order='YXZ';pool.rotation.x=-PI/2;
 root.add(lamp,beam,pool);
 function update(from,target,time){
  const x=target.x+1.36*sin(time*1.36);
  const z=target.z+1.03*sin(time*1.61+.374);
  pool.position.set(x,.043,z);
  ray.subVectors(pool.position,from);
  const distance=max(.1,ray.length()),width=min(2.88,.44+distance*.13);
  pool.rotation.y=Math.atan2(ray.x,ray.z);
  pool.scale.set(width*2,width*2*min(2.65,distance/max(1,from.y)),1);
  lamp.position.copy(from);lamp.quaternion.setFromUnitVectors(down,ray.normalize());
  beam.position.copy(from);beam.quaternion.copy(lamp.quaternion);
  beam.scale.set(width,distance,width);
 }
 return {root,update};
}

// Change only mesh references owned by this encounter. The common vehicle
// and character material caches must remain intact for later missions.
function damageSkin(node,burnt,hit){
 const pieces=[];
 node.traverse(o=>{if(o.isMesh)pieces.push([o,o.material]);});
 return (destroyed,flash)=>{
  const replace=destroyed?burnt:flash>.119?hit:null;
  for(const [mesh,original] of pieces)mesh.material=replace||original;
 };
}

function helicopter(material,lamps,burnt,hit,effects){
 const root=new T.Group(),body=new T.Group(),air=hull(),canopy=hull(),bulbs=hull();
 root.name='Pursuit helicopter';root.add(body);
 airframe(air,canopy,bulbs);
 // Short, offset chin pod below the flight deck.
 air.rod(coal,[.37,-.48,-.83],[.56,-.76,-1.11],.083);
 air.rod(graphite,[.56,-.76,-.86],[.56,-.76,-1.38],.126);
 air.rod(ink,[.56,-.76,-1.38],[.56,-.76,-1.69],.052);
 const panes=canopy.finish(new T.MeshStandardMaterial({vertexColors:true,color:0x537185,
   roughness:.14,metalness:.22,transparent:true,opacity:.55,envMapIntensity:1.1,
   depthWrite:false,side:T.DoubleSide}),'Flight deck glass',false);
 panes.material.forceSinglePass=true;
 const main=propeller(material,true),tail=propeller(material,false);
 const beacon=new T.Mesh(new T.SphereGeometry(.067,10,7),
  new T.MeshBasicMaterial({color:0xff3d2e,toneMapped:false}));
 beacon.position.set(0,1.963,6.43);beacon.name='Tail beacon';
 body.add(air.finish(material,'Twin turbine fuselage'),panes,
    bulbs.finish(lamps,'Position lights',false),beacon,main,tail);
 const spot=searchlight(),pivot=new V(0,-.80,-1.65),origin=new V(),forward={x:0,z:0};
 root.add(spot.root);
 const finish=damageSkin(body,burnt,hit);
 function update(p,target,time,dt){
  root.visible=!!p&&p.visible!==false;if(!root.visible)return;
  const a=p.a||0,y=p.y??6;
  const age=max(0,p.wreckAge||0),crashed=p.destroyed&&age>=fallSeconds;
  finish(crashed,p.flash||0);
  spot.root.visible=!p.destroyed;
  main.visible=tail.visible=!crashed;
  if(p.destroyed){
   const t=min(1,age/fallSeconds);
   fallingPosition(p,age,body.position);
   const settle=max(0,age-fallSeconds);
   // The rotor loses speed as the machine pitches over and spins. On
   // impact the blades break away, and the cabin rocks to rest on its side.
   body.position.y+=.32*sin(settle*13)*Math.exp(-settle*3.8);
   body.rotation.set(.59*sin(t*PI*1.8)-.104*t,
    -a+t*9.64,t*PI*2.48+.22*sin(settle*14)*Math.exp(-settle*3.85),'YXZ');
   if(!crashed){
    main.rotateY(35.65*dt*(1-t*.8));tail.rotateY(-163.83*dt*(1-t*.8));
   }
   beacon.visible=false;
   effects.vehicle(p,'heli',body,target,time,.23);
   return;
  }
  body.position.set(p.x,y+.115*sin(time*2.29)+.032*cos(time*4.1),p.z);
  body.rotation.set(-.028-min(.099,(p.speed||0)*.003)+.021*sin(time*1.39),
    -a,-(p.steer||0)*.248+.058*sin(time*1.08),'YXZ');
  main.rotateY(35.65*dt);tail.rotateY(-163.83*dt);
  beacon.visible=time%1.51<.12||time%1.51>.22&&time%1.51<.28;
  origin.copy(pivot).applyQuaternion(body.quaternion).add(body.position);
  forward.x=p.x+sin(a)*5;forward.z=p.z-cos(a)*5;
  spot.update(origin,target||forward,time);
  effects.vehicle(p,'heli',body,target,time,.23);
 }
 return {root,update};
}

function helmet(color,material){
 const h=hull();
 h.egg(graphite,0,.016,-.024,.167,.182,.184,18,12);
 h.egg(ink,0,-.068,-.064,.143,.081,.149);
 h.egg(0x172537,0,.024,-.106,.156,.074,.132,18,8);
 h.egg(0x577383,0,.052,-.175,.116,.021,.048,18,6);
 for(const s of sides){
  h.rod(steel,[s*.146,.012,-.059],[s*.168,.012,-.059],.036,10);
  h.rod(ink,[s*.165,.012,-.059],[s*.172,.012,-.059],.021,8);
  const line=(a,d)=>[s*d,.016+.186*cos(a),-.024+.189*sin(a)];
  h.patch(color,series(10,t=>[line(t*2.1-1.04,.013),line(t*2.1-1.04,.048)]));
 }
 return h.finish(material,'Bandit helmet');
}

function markings(moto,color,material,bright){
 const h=hull(),lamps=hull();
 if(moto){
  lamps.egg(0xffd19c,0,.855,-.842,.108,.1,.027);
  for(const s of sides){
   h.rod(color,[s*.136,.559,-.775],[s*.136,.673,-.718],.049);
   h.box(color,s*.219,.806,-.33,.032,.073,.183);
   h.rod(graphite,[s*.132,.675,.41],[s*.21,.593,.758],.024);
   // Hard panniers with matching diagonal bands.
   h.box(coal,s*.223,.527,.705,.121,.289,.487);
   h.box(graphite,s*.223,.66,.705,.134,.046,.498);
   h.box(color,s*.223,.552,.947,.108,.05,.018);
   h.rod(color,[s*.29,.605,.624],[s*.29,.457,.759],.017);
  }
 }else{
  for(const s of sides){
   // Parallel bands follow the actual bonnet and boot curvature.
   for(const end of sides){
    const z1=end<0?1.21:1.48;
    h.patch(color,series(12,t=>{
     const z=(z1+(2.11-z1)*t)*end;
     const y=.982-.092*(z/2.23)**2;
     return [[s*.082,y,z],[s*.253,y-.004,z]];
    }));
   }
   h.box(color,s*.911,.759,-.252,.018,.044,1.304);
   h.rod(ironColor,[s*.58,.304,-2.352],[s*.58,.812,-2.352],.043,10);
   h.rod(ironColor,[s*.58,.51,-2.352],[s*.74,.454,-2.241],.032,8);
   lamps.egg(cream,s*.585,.69,-2.285,.151,.062,.016);
   lamps.egg(gold,s*.777,.542,-2.27,.063,.016,.015);
  }
  h.rod(ironColor,[-.595,.51,-2.352],[.595,.51,-2.352],.042);
  h.rod(ironColor,[-.595,.809,-2.352],[.595,.809,-2.352],.041);
 }
 return [h.finish(material,'Crew colours'),lamps.finish(bright,'Pursuit headlights',false)];
}
const ironColor=0x373e40;

// The generic vehicle factory retains wheel, plate and paint caches. Dispose
// the per-instance body, window and brake meshes but leave its cached data alone.
function groundVehicle(root,moto,bodyColor,accent,material,bright,own,effects,burnt,hit,seed){
 const car=vehicle(moto?'bike':'sedan',bodyColor),rider=moto?actor('guard'):null;
 car.root.name=moto?'Pursuit bike':'Pursuit sedan';
 root.add(car.root);
 const footprint=car.root.children[0];
 own(footprint.geometry,footprint.material);
 for(const item of car.mount.children){
  if(!item.isMesh||item.geometry.type==='PlaneGeometry')continue;
  own(item.geometry);
  if(item.material.isMeshBasicMaterial)own(item.material);
 }
 const badges=markings(moto,accent,material,bright);
 for(const piece of badges){own(piece.geometry);car.mount.add(piece);}
 if(moto){
  rider.pose('ride',0,0,0);
  const head=rider.root.getObjectByName('head');
  const lid=helmet(accent,material);head.add(lid);own(lid.geometry);
  car.mount.add(rider.root);
 }
 const finish=damageSkin(car.mount,burnt,hit);
 function update(p,time,dt,target){
  car.root.visible=!!p&&p.visible!==false;if(!car.root.visible)return;
  car.root.position.set(p.x,p.y||0,p.z);
  car.root.rotation.y=-(p.a||0);
  const moving=!p.empty&&!p.destroyed;
  const age=max(0,p.wreckAge||0);
  finish(p.destroyed,p.flash||0);
  car.update(p.destroyed?0:p.speed||0,p.destroyed?0:p.steer||0,!!p.braking,dt);
  car.mount.rotation.x=0;
  car.mount.position.y=0;
  car.mount.scale.y=1;
  if(!moto)car.mount.rotation.z=0;
  if(p.destroyed){
   const sign=seed>.51?1:-1,rock=sin(age*10)*Math.exp(-age*3.8);
   const up=max(0,1.7*age-4.9*age*age);
   const fall=1-(1-min(1,age*2.6))**2;
   car.mount.rotation.x=rock*.35;
   car.mount.rotation.z=sign*(moto?fall*1.43+rock*.36:fall*.084+rock*.27);
   car.mount.position.y=(moto?.229:.013)*fall+up*(moto?2.82:1.84);
   car.mount.scale.y=1-fall*(moto?.08:.19);
  }
  if(moto){
   rider.root.visible=moving;
   if(moving)rider.pose('ride',0,time,p.speed||0);
  }else car.setDriver(moving);
  badges[1].visible=moving;
  effects.vehicle(p,moto?'bike':'car',car.root,target,time,seed);
 }
 return update;
}

// Use one set per pursuit; 'empty' hides occupants after they dismount.
// Each ground/air state has x, z and a heading in radians; y is altitude.
export function createPursuers(){
 const root=new T.Group(),resources=new Set();
 root.name='Pursuit cast';root.visible=false;
 const own=(...objects)=>objects.forEach(obj=>resources.add(obj));
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
  roughness:.43,metalness:.29,envMapIntensity:1.12});
 const bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const burnt=new T.MeshStandardMaterial({color:0x302a29,roughness:.96,metalness:.19,side:T.DoubleSide});
 const hit=new T.MeshStandardMaterial({vertexColors:true,emissive:0xdf4714,emissiveIntensity:.65,side:T.DoubleSide});
 own(material,bright,burnt,hit);
 const effects=chaseEffects(root,own);
 const air=helicopter(material,bright,burnt,hit,effects);
 air.root.traverse(o=>{
  if(!o.isMesh)return;
  own(o.geometry,o.material);if(o.material.map)own(o.material.map);
 });
 root.add(air.root);
 const vehicleAt=(moto,color,accent,seed)=>groundVehicle(root,moto,color,accent,material,bright,own,effects,burnt,hit,seed);
 const car=vehicleAt(false,graphite,scarlet,.37),backup=vehicleAt(false,0x671e24,0xf6a143,.92);
 const bikes=[vehicleAt(true,rust,scarlet,.08),vehicleAt(true,0x3f4755,gold,.71)];
 let time=0,disposed=false;
 function update(state,dt=0){
  if(disposed)return;
  root.visible=!!state;if(!state)return;
  time+=dt;
  air.update(state.heli,state.target,time,dt);
  car(state.car,time,dt,state.target);backup(state.backup,time,dt,state.target);
  for(let i=0;i<bikes.length;i++)bikes[i](state.bikes?.[i],time,dt,state.target);
  effects.finish();
 }
 function dispose(){
  if(disposed)return;
  disposed=true;root.removeFromParent();root.clear();
  for(const item of resources)item.dispose();
  resources.clear();
 }
 return {root,update,dispose};
}
