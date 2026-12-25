// Player vehicles are pooled between the open world and pursuits. Keep the
// dents, bullet strikes and scorched paint local to this chase.
import * as T from './three.module.js';
import {chaseEffects} from './chase-effects.js?v=055';
const {PI,sin,cos,abs,min,max}=Math;
const sat=x=>max(0,min(1,x)),fract=x=>x-Math.floor(x);

// Each burst takes a chip out of the paint or opens a star fracture in a
// window. A single mesh accumulates all the strikes as its draw range grows.
function scars(bike,suv,own){
 const points=[],colors=[],stops=[],hits=[],colour=new T.Color();
 const vertex=(p,c)=>{points.push(...p);colour.set(c);colors.push(colour.r,colour.g,colour.b);};
 function damage(point,size,glass=false){
  const n=13,seed=points.length*.91;
  const at=(i,r)=>{const a=i*2*PI/n;r*=size*(1+.24*sin(seed+7*a));return point(cos(a)*r,sin(a)*r);};
  const centre=point(0,0);
  for(let i=0;i<n;i++){
   const a=at(i,.55),b=at(i+1,.55),c=at(i,1),d=at(i+1,1);
   vertex(centre,0x030307);vertex(a,0x141012);vertex(b,0x171410);
   const edge=glass?0xd6e9eb:i%3?0x9a8875:0xc1bfad;
   for(const p of [a,b,c,c,b,d])vertex(p,p===a||p===b?edge:0x3e3129);
   if(glass||i%3===0){
    let prev=c;
    const length=glass?(bike?1.5:4.3):1.68;
    for(let j=1;j<=3;j++){
     const next=at(i+.18*sin(j*7+seed),1+length*j*(.16+.12*cos(i*37)**2));
     vertex(prev,edge);vertex(next,edge);
     vertex(at(i+.19,1+length*(j-1)*.19),edge);prev=next;
    }
   }
  }
 }
 const pane=(side,u,t)=>(dx,dy)=>{
  // Parameterisation matches the bowed glass on the 504 and the flatter
  // split rear window and upright windscreen of the Land Cruiser.
  const v=t+dy/(suv?.65:.75),x=u+dx/(suv?.82:.74);
  if(suv)return [x*(side>0?.82-.036*v:.845-.052*v),1.201+.625*v,
    side>0?2.219-.1*v:-1.088+.494*v+.044*x*x];
  return [x*(.791-.11*v),.956+v*.454,(side<0?-1.207+.625*v:1.458-.605*v)+
    side*(.029-.077*x*x+.017*sin(PI*v))];
 };
 const plain=(x,y,z)=>(dx,dy)=>[x+dx,y+dy,z];
 const lamp=suv?plain(.819,.814,2.271):plain(-.617,.663,2.30);
 const left=pane(1,suv?-.48:-.35,suv?.66:.54),right=pane(1,.56,.43);
 const front=pane(-1,-.39,.54);
 const side=sign=>(dx,dy)=>[sign*(suv?.968:.919),dy+(suv?.854:.738),.46+dx];
 const hood=(dx,dy)=>[dx+.26,(suv?1.16:.935)+dy*.06,dy-1.68];
 const tail=(dx,dy)=>[dx,.667+dy,1.205];
 const lens=(dx,dy)=>[dx,.861+dy,-.865];
 const tank=s=>(dx,dy)=>[s*.23,.808+dy,-.33+dx];
 const groups=bike?[[[tail,.045]],[[lens,.048,true]],[[tank(1),.061]],[[tank(-1),.055]]]:
  [[[lamp,.08],[side(-1),.061]],[[left,.047,true],[hood,.073]],
   [[front,.05,true],[side(1),.072]],[[right,.051,true]],
   [[suv?plain(-.82,.802,2.275):plain(.604,.67,2.303),.079]]];
 for(const group of groups){
  hits.push(new T.Vector3(...group[0][0](0,0)));
  group.forEach(args=>damage(...args));stops.push(points.length/3);
 }
 const geo=new T.BufferGeometry(),mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const mesh=new T.Mesh(geo,mat);mesh.name='Chipped paint and star fractures';mesh.visible=false;own(geo,mat);
 return {mesh,hits,show(n){geo.setDrawRange(0,stops[min(n,stops.length)-1]||0);mesh.visible=n>0;}};
}

// A soft-edged, turbulent plume trails the engine. Smoke and the hot base
// share one draw call, with smoke drawn first so it cannot hide the flame.
function plume(own){
 const geometry=new T.InstancedBufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
 geometry.setIndex([0,1,2,2,1,3]);
 function channel(name){
  const a=new T.InstancedBufferAttribute(new Float32Array(64*4),4);
  a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);return a;
 }
 const centres=channel('centre'),shape=channel('shape');
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   attribute vec4 centre, shape;
   varying vec2 uvp;
   varying vec3 heat;
   void main(){
    vec4 p=modelViewMatrix*vec4(centre.xyz,1.);
    p.xy+=position.xy*vec2(centre.w,shape.x);
    gl_Position=projectionMatrix*p;
    uvp=position.xy;heat=shape.yzw;
   }`,
  fragmentShader:`
   varying vec2 uvp;
   varying vec3 heat;
   void main(){
    vec2 q=uvp;
    float s=heat.x;
    q.x+=.07*sin(9.*q.y+s)+.04*cos(17.*q.y+3.*s);
    q.y+=.09*cos(8.*q.x-s);
    float r=length(q)+.04*sin(22.*q.x)*sin(18.*q.y+s);
    float f=1.-smoothstep(.16,.88,r);
    if(heat.y<0.){
     float g=.14+heat.y*.1+.06*cos(6.*q.x+s)*cos(6.*q.y);
     gl_FragColor=vec4(g+.012,g,g+.009,f*heat.z);
    }else{
     float t=clamp(heat.y+.48*f-.22*q.y,0.,1.);
     gl_FragColor=vec4(1.,.10+.87*t*t,.01+.49*pow(t,6.),f*heat.z);
    }
   }`
 });
 own(geometry,material);
 const mesh=new T.Mesh(geometry,material);mesh.name='Engine smoke and flames';
 mesh.frustumCulled=false;mesh.renderOrder=4;mesh.visible=false;
 let count=0;
 function emit(x,y,z,w,h,seed,heat,alpha){
  centres.setXYZW(count,x,y,z,w);shape.setXYZW(count++,h,seed,heat,alpha);
 }
 function flush(){
  geometry.instanceCount=count;mesh.visible=count>0;
  if(count)centres.needsUpdate=shape.needsUpdate=true;
  count=0;
 }
 return {mesh,emit,flush};
}

export function createDamageFX(root,kind){
 const bike=kind==='bike',suv=kind==='landcruiser',mount=root.children.find(o=>o.isGroup);
 const owned=new Set(),own=(...items)=>items.forEach(x=>owned.add(x));
 const original=new Map(),glass=[],trim=[];
 // Do not traverse the driver or bike rider. Their rig, clothing, and
 // materials can be shared with the on-foot hero when Lance jumps out.
 const shells=mount.children.filter(o=>o.isMesh);
 const body=shells.reduce((a,b)=>a.geometry.attributes.position.count>b.geometry.attributes.position.count?a:b);
 const originalShape=body.geometry;
 for(const o of shells){
  if(o.material.transparent)glass.push(o);
  else if(o!==body&&o.material.isMeshBasicMaterial)trim.push(o);
  original.set(o,{material:o.material,visible:o.visible});
 }
 for(const pivot of mount.children){
  if(!pivot.isGroup||pivot.children.length!==1||!pivot.children[0].isMesh)continue;
  const wheel=pivot.children[0];
  original.set(wheel,{material:wheel.material,visible:wheel.visible});trim.push(wheel);
 }
 const charcoal=new T.MeshStandardMaterial({color:0x292323,roughness:.94,metalness:.24,side:T.DoubleSide});own(charcoal);
 const group=new T.Group();group.name='Vehicle damage';root.add(group);
 const cloud=plume(own),marks=scars(bike,suv,own),blast=chaseEffects(group,own);
 group.add(cloud.mesh);mount.add(marks.mesh);
 let time=0,last=0,flash=0,disposed=false,wrecked=false;
 const strike={flash:0},wreck={destroyed:true,x:0,z:0,wreckAge:0};
 const burst=new T.Object3D(),tilt=new T.Group();
 const size=bike?.64:suv?1.1:1,y0=bike?.57:suv?1.21:.98,z0=bike?-.13:-1.68;

 function deform(level,burnt){
  if(body.geometry===originalShape){body.geometry=originalShape.clone();own(body.geometry);}
  const src=originalShape.attributes,dst=body.geometry.attributes;
  for(let i=0;i<src.position.count;i++){
   const x=src.position.getX(i),y=src.position.getY(i),z=src.position.getZ(i);
   const ripple=sin(x*17+z*8)*cos(y*23+z*2),edge=sat((abs(z)-(bike?.26:1.34))/(bike?.56:.85));
   const dent=(burnt?1:.36)*level*edge*sat(y*1.4)*(.5+.44*ripple);
   const fold=burnt?sat((y-.85)/1.09)*(.26+.14*cos(3*z)):0;
   dst.position.setXYZ(i,x*(1-dent*.08),y-dent*.123-fold,z*(1-dent*.074));
   const soot=burnt?.032+.029*ripple:max(.15,1-level*(.25+edge*(.65+.22*ripple)));
   const ember=burnt?.009+.023*max(0,ripple):0;
   dst.color.setXYZ(i,src.color.getX(i)*soot+ember,src.color.getY(i)*soot+ember*.64,src.color.getZ(i)*soot+ember*.57);
  }
  dst.position.needsUpdate=dst.color.needsUpdate=true;
  body.geometry.computeVertexNormals();
 }
 function update(d,dt=0){
  if(disposed||!d)return;
  time+=dt;
  const heat=sat(1-d.integrity/100),burning=d.burning&&!d.exploded;
  if(d.hits!==last&&!d.exploded){
   last=d.hits;flash=.3;marks.show(last);
   const point=marks.hits[(last-1)%marks.hits.length];
   if(point){
    burst.position.copy(point);
    burst.position.y-=bike?.73:1.08;burst.position.z-=bike?.46:.96;
   }
   deform(heat,false);
  }
  if(!d.exploded&&flash>0){
   strike.flash=min(.21,flash);
   blast.vehicle(strike,bike?'bike':'car',burst,null,time,.37);
   flash=max(0,flash-dt);
  }
  if(d.exploded){
   if(!wrecked){
    wrecked=true;marks.mesh.visible=false;
    for(const window of glass)window.visible=false;
    for(const o of trim)o.material=charcoal;
    // Let the independent steering pivot finish unwinding beneath the roll.
    root.add(tilt);tilt.add(mount);
    deform(1,true);burst.position.set(0,0,0);
   }
   const t=d.age||0,settle=sat(t/.72),bounce=max(0,2.85*t-4.905*t*t);
   tilt.position.y=bounce+(bike?.223:.011)*settle;
   tilt.rotation.z=bike?1.41*settle:sin(settle*PI)*.17-.039*settle;
   tilt.scale.y=1-(bike?.06:.147)*settle;
   wreck.wreckAge=t;
   blast.vehicle(wreck,bike?'bike':'car',burst,null,time,.69);
  }else if(heat>0||burning){
   // Blacken and widen the exhaust as the engine loses integrity.
   const intensity=burning?1:heat;
   for(let i=0;i<22;i++){
    const t=fract(time*.54+i/22),a=i*2.4+t*3;
    const w=size*(.18+t*(.54+.64*intensity));
    cloud.emit(.1*cos(a)+t*(.61+.47*sin(a)),y0+t*(1.64+2.34*intensity),
     z0+t*(bike?1.21:2.72)+w*.28*cos(a),w,w*1.22,a,-intensity,(1-t)*(.16+.47*intensity));
   }
   if(burning){
    const grow=1-.29*sat(d.fuse/6);
    for(let i=0;i<34;i++){
     const t=fract(time*(1.31+.43*sin(i))+i/34),a=i*2.39996;
     const dir=i%3===0?1:-1;
     const x=size*(cos(a)*(bike?.38:.64)+.11*sin(t*9+a));
     const y=dir>0?(bike?.48:.72):y0-.13;
     const z=dir>0?(bike?.63:1.85):z0;
     const w=size*(.47-.18*t)*grow;
     cloud.emit(x,y+t*size*grow*(1.8+.55*sin(a)),z+.22*sin(a)+t*.35,w,
      w*(1.4+1.05*t),a+4*t,.46-.45*t,1.12*(1-t*t));
    }
   }
  }
  cloud.flush();blast.finish();
 }
 function dispose(){
  if(disposed)return;
  disposed=true;marks.mesh.removeFromParent();group.removeFromParent();
  body.geometry=originalShape;
  if(wrecked){
   for(const o of glass)o.visible=original.get(o).visible;
   for(const o of trim)o.material=original.get(o).material;
   root.add(mount);tilt.removeFromParent();
  }
  for(const item of owned)item.dispose();
  owned.clear();
 }
 return {update,dispose};
}
