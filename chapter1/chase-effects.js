// Shared draw batches for the entire convoy. No timers or particle lifetime
// callbacks: every frame, including a paused frame, is derived from game time.
import * as T from './three.module.js';
const {min,max,cos,sin,sqrt,PI,pow}=Math,tau=2*PI;
const sat=v=>min(1,max(0,v)),fract=v=>v-Math.floor(v);
export const fallSeconds=1.55;
export function fallingPosition(p,age,out){
 const t=sat(age/fallSeconds),r=t<1?1.79*sin(t*PI):0,a=t*8.49-(p.a||0);
 const h=p.y??6;
 return out.set(p.x+r*sin(a),max(0,h+(1.02-h)*t*t+.45*sin(PI*t)),p.z+r*cos(a));
}

// Irregular cloud edges and a hot, soft core are sampled from the same atlas.
function falloff(){
 const n=96,bytes=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1,r=sqrt(x*x+y*y);
  const u=x+.052*cos(17*y)+.034*sin(12*(y+x)),v=y+.061*sin(14*x)-.03*cos(13*y);
  const folds=.10*sin(9*u+6*v)*cos(15*v)+.053*cos(29*v)*sin(25*u)+.023*sin(66*u+53*v);
  const edge=sat(1-r),puff=sat((.90+folds-r)*2.42);
  bytes.set([255*edge*edge,255*puff*puff*(.78+.21*sin(8*u+1)*cos(8*v)),255*sat((.89-r+folds)*5),255*sat(edge*1.52)],i*4);
 }
 const map=new T.DataTexture(bytes,n,n);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;return map;
}

// Per-particle centre, radius, rotation and colour. Billboards are expanded
// in view space, so both forward and rear chase cameras see the same effect.
function puffs(texture,smoke,cap,own){
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
 g.setIndex([0,1,2,2,1,3]);
 function data(name,count){
  const a=new T.InstancedBufferAttribute(new Float32Array(cap*count),count);
  a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a;
 }
 const center=data('particle',4),rot=data('spin',2),color=data('tint',4);
 const mat=new T.ShaderMaterial({
  uniforms:{atlas:{value:texture}},transparent:true,depthWrite:false,toneMapped:false,
  blending:smoke?T.NormalBlending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 particle, tint;
   attribute vec2 spin;
   varying vec4 shade;
   varying vec2 st;
   void main(){
    vec4 p=modelViewMatrix*vec4(particle.xyz,1.);
    p.xy+=mat2(spin.x,spin.y,-spin.y,spin.x)*position.xy*particle.w;
    gl_Position=projectionMatrix*p;st=.5+.5*position.xy;shade=tint;
   }`,
  fragmentShader:`
   uniform sampler2D atlas;
   varying vec4 shade;
   varying vec2 st;
   void main(){
    vec4 a=texture2D(atlas,st);
    float opacity=${smoke?'a.g':'a.r*.88+a.g*.35'};
    gl_FragColor=vec4(shade.rgb,opacity*shade.a);
   }`
 });
 const mesh=new T.Mesh(g,mat);
 mesh.frustumCulled=false;mesh.renderOrder=smoke?3:5;mesh.name=smoke?'Turbulent smoke':'Flame and flash';
 own(g,mat);
 let count=0;
 function add(x,y,z,size,t,red,green,blue,alpha){
  if(count>=cap||alpha<=0||size<=0)return;
  center.setXYZW(count,x,y,z,size);rot.setXY(count,cos(t),sin(t));color.setXYZW(count,red,green,blue,alpha);count++;
 }
 function flush(){
  mesh.visible=count>0;g.instanceCount=count;
  if(count)center.needsUpdate=rot.needsUpdate=color.needsUpdate=true;
  count=0;
 }
 return {mesh,add,flush};
}

function batch(name,geometry,material,count,own){
 const mesh=new T.InstancedMesh(geometry,material,count);
 mesh.name=name;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 own(geometry,material,mesh);
 const pose=new T.Object3D(),col=new T.Color();
 let n=0;
 function emit(c,w,h,d){
  if(n>=count)return;
  pose.scale.set(w,h,d);pose.updateMatrix();mesh.setMatrixAt(n,pose.matrix);mesh.setColorAt(n++,col.set(c));
 }
 function flush(){
  mesh.count=n;mesh.visible=n>0;
  if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;}
  n=0;
 }
 return {mesh,pose,emit,flush};
}

export function chaseEffects(root,own){
 const map=falloff();own(map);
 const smoke=puffs(map,true,180,own),fire=puffs(map,false,390,own);
 const fragments=batch('Bodywork fragments',new T.BoxGeometry(),
   new T.MeshStandardMaterial({roughness:.71,metalness:.28}),110,own);
 const rays=batch('Tracers and sparks',new T.BoxGeometry(),
   new T.MeshBasicMaterial({toneMapped:false}),330,own);
 const ash=batch('Scorched road',new T.PlaneGeometry(),
   new T.MeshBasicMaterial({map,color:0x191412,opacity:.78,depthWrite:false,transparent:true}),5,own);
 ash.pose.rotation.x=-PI/2;
 const groups=[ash,fragments,rays,smoke,fire];
 for(const group of groups){root.add(group.mesh);group.mesh.visible=false;}

 const origin=new T.Vector3(),end=new T.Vector3(),path=new T.Vector3(),offset=new T.Vector3(),axis=new T.Vector3(0,0,1);
 function line(a,b,width,c){
  path.subVectors(b,a);
  const length=path.length();if(length<.001)return;
  rays.pose.position.lerpVectors(a,b,.5);
  rays.pose.quaternion.setFromUnitVectors(axis,path.multiplyScalar(1/length));
  rays.emit(c,width,width,length);
 }
 function tracer(a,b,t,hostile){
  const u=sat(t*1.55),v=sat(t*1.56-.91);
  const start=offset.lerpVectors(a,b,v),tip=origin.lerpVectors(a,b,u);
  line(start,tip,hostile?.044:.035,hostile?0xff8d36:0xffe17a);
  const fade=1-t;
  fire.add(a.x,a.y,a.z,1.30*fade,.1,1,.49,.13,1.22*fade);
  fire.add(a.x,a.y,a.z,.54*fade,2,1,1,.85,2);
  fire.add(tip.x,tip.y,tip.z,.54,t*3,1,.88,.39,1.30*fade);
  if(t>.4)fire.add(b.x,b.y,b.z,.57,t*5,1,.55,.14,fade);
 }
 const muzzle=new T.Vector3(),strike=new T.Vector3(),spot=new T.Vector3();
 function shots(p,type,target,body,time){
  const gun=p.impact||target;
  if(!p.destroyed&&(p.aiming>0||p.firing>0)&&gun){
   end.set(gun.x,gun.y??1,gun.z);
   // A red pre-flash warns of incoming fire. Shots are drawn from the
   // passenger window, or from the belly-mounted pod below the cockpit.
   const side=type==='bike'?.34:type==='heli'?.56:-.97;
   muzzle.set(side,type==='heli'?-.76:1.17,type==='heli'?-1.67:-.56);
   muzzle.applyQuaternion(body.quaternion).add(body.position);
   if(p.firing>0)tracer(muzzle,end,sat(1-p.firing/.26),true);
   else{
    const strength=sat(p.aiming);
    fire.add(muzzle.x,muzzle.y,muzzle.z,.42+.40*strength+.076*sin(time*31),.1,1,.045,.014,.5+strength);
    fire.add(muzzle.x,muzzle.y,muzzle.z,.1+.12*strength,0,1,.63,.36,1);
   }
  }
  strike.set(0,type==='heli'?-.15:type==='bike'?.73:1.08,type==='heli'?-1.44:type==='bike'?.46:.96);
  strike.applyQuaternion(body.quaternion).add(body.position);
  if(p.incoming>0&&p.origin){
   muzzle.set(p.origin.x,p.origin.y??1.36,p.origin.z);
   tracer(muzzle,strike,sat(1-p.incoming/.22),false);
  }
  if(p.flash>0){
   const age=sat(1-p.flash/.21);
   fire.add(strike.x,strike.y,strike.z,1.23-age,2,1,.76,.17,1.44*(1-age));
   for(let i=0;i<11;i++){
    const a=i*2.40,b=age*(.40+i*.06);
    end.set(strike.x+b*cos(a),strike.y+b*sin(a),strike.z+b*.36);
    origin.lerpVectors(strike,end,.58);line(origin,end,.024*(1-age),0xffdc6b);
   }
  }
 }
 function particles(p,kind,body,seed,time){
  const heli=kind==='heli',bike=kind==='bike',size=heli?1.44:bike?.73:1;
  const age=max(0,p.wreckAge||0),burst=age-(heli?fallSeconds:0);
  const hurt=p.max>0&&p.hp<p.max;
  if(!p.destroyed&&!hurt)return;
  const falling=heli&&p.destroyed&&burst<0;
  const heat=p.destroyed?1:sat(1-p.hp/p.max);
  const flame=p.destroyed&&!falling;
  const sourceY=bike?.44:heli?1:.82;
  const base=flame?burst:time;
  // The tail of the smoke plume follows the actual corkscrew trajectory.
  for(let i=0;i<18;i++){
   const life=fract(base*.35+i/18),delay=life*2.86;
   const prev=age-delay;
   if(heli&&p.destroyed&&prev<fallSeconds){
    if(prev<0)continue;
    fallingPosition(p,prev,spot);spot.y+=.42;
   }else{
    if(p.destroyed&&prev<0)continue;
    spot.set(0,sourceY,heli?.25:bike?-.16:-1.18);
    if(heli&&!flame)spot.y=.74;
    spot.applyQuaternion(body.quaternion).add(body.position);
    if(flame)spot.y=sourceY;
   }
   const r=seed+i*2.37;
   const sx=spot.x+life*(1.37+.67*cos(r)),sy=spot.y+life*(3.41+size*1.5)+.17*sin(r),sz=spot.z+.54*sin(r)*life;
   const g=.105+.14*life+.03*sin(r);
   smoke.add(sx,sy,sz,size*(.42+life*1.02),r+.93*life,g,g+.006,g+.014,(1-life)*(.39+.48*heat));
  }
  if(falling){
   for(let i=0;i<9;i++){
    const t=fract(age*2.4+i/9);
    if(age<t*.39)continue;
    fallingPosition(p,age-t*.39,spot);
    fire.add(spot.x,spot.y+.44+t,spot.z+.26*cos(i),1.35-t,i+t,1,.24+.62*(1-t),.046,1.36*(1-t));
   }
  }
  if(!flame)return;
  const x=p.x,z=p.z,y=sourceY;
  ash.pose.position.set(x,.031,z);ash.emit(0x635258,5.25*size,5.25*size,1);
  // Several independently expanding lobes form the initial deflagration.
  if(burst<1.48){
   const u=sat(burst/1.48),e=1-(1-u)**4;
   fire.add(x,y+.25,z,size*(1.93+e*3.82),seed,1,.85,.46,2.7*max(0,1-u*3.21));
   for(let i=0;i<17;i++){
    const a=seed+i*2.39996;
    const d=e*size*(.74+.64*fract(i*.413));
    const dx=x+d*cos(a),dz=z+d*sin(a),dy=y+size*(u*2.4+(.6+.57*sin(i))*e);
    fire.add(dx,dy,dz,size*(.38+1.59*e),a+u,1,.15+.66*(1-u)**2,.034,(1-u)**2*1.84);
    if(u>.12)smoke.add(dx,dy+.26,dz,size*(.66+e),a+u,.16,.125,.104,.39*(1-u));
   }
  }
  // Low residual flames remain visible at the engine and drift into the smoke.
  for(let i=0;i<14;i++){
   const t=fract(burst*1.64+i/14),a=i*2.41+seed;
   const dx=x+size*cos(a)*(.44+.26*t),dz=z+size*sin(a)*.86;
   fire.add(dx,y*.63+size*(.15+1.45*t),dz,size*(.79-.32*t),a+2*t,1,.17+.57*(1-t)**2,.028,(1-t)*1.14);
  }
  if(burst>2.3)return;
  // Ballistic bodywork and hot fragments. Low restitution on contact with asphalt.
  for(let i=0;i<51;i++){
   const metal=i<13,t=burst,phi=i*2.39996+seed;
   const speed=(metal?1.15:3.3)+(metal?2.6:8.2)*fract(i*.763+seed);
   const vy=(metal?3.35:2.11)+fract(i*.291+seed)*4.31;
   const duration=(vy+sqrt(vy*vy+19.62*y))/9.81;
   const t2=max(0,t-duration),travel=speed*(min(duration,t)+t2*.31);
   const height=t2>0?max(0,vy*.26*t2-4.905*t2*t2):y+vy*t-4.905*t*t;
   const dx=x+cos(phi)*travel,dz=z+sin(phi)*travel;
   if(metal){
    const w=size*(.055+.14*fract(i*.591))*sat((2.3-t)*3);
    fragments.pose.position.set(dx,.044+height,dz);
    fragments.pose.rotation.set(3*phi+t*8,phi+t*12,t*7);
    fragments.emit(i%3?0x252328:0x7d4937,w,.31*w,1.31*w);
   }else if(t<duration&&t<1.16){
    const w=.029*(1-t*.66);
    end.set(dx,height,dz);origin.set(dx-cos(phi)*speed*.045,height-(vy-9.81*t)*.045,dz-sin(phi)*speed*.045);
    line(origin,end,w,i%2?0xffc943:0xff7831);
    fire.add(dx,height,dz,.148,phi,1,.35,.072,1-t*.84);
   }
  }
 }
 function vehicle(p,type,body,target,time,seed){
  shots(p,type,target,body,time);
  particles(p,type,body,seed,time);
 }
 return {vehicle,finish:()=>{for(const g of groups)g.flush();}};
}
