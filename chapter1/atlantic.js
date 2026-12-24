import * as T from './three.module.js';

// An isolated high-altitude set. Actor and camera remain near the origin.
// The sea and distant horizon share a view-angle palette to hide the far clip.
export function atlantic(){
 const root=new T.Group();root.name='North Atlantic';
 const seconds={value:0};
 const vertexShader=`
 varying vec3 relative;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   relative=p.xyz-cameraPosition;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`;
 const fragmentShader=`
 varying vec3 relative;
 uniform float seconds;
 // Linear interpolation on a repeatable lattice gives the swell broad,
 // nearly horizontal crests rather than evenly spaced parallel bands.
 float noise2(vec2 p){
   vec2 i=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   vec4 v=dot(i,vec2(7.31,17.77))+vec4(0.,7.31,17.77,25.08);
   vec4 n=fract(sin(v)*4375.51);
   return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
 }
 void main(){
   vec3 d=normalize(relative);
   vec3 sun=normalize(vec3(.49,.03,-.872));
   float alignment=max(0.,dot(normalize(d.xz+vec2(.00001)),sun.xz));
   float depth=max(0.,-d.y);
   vec3 glow=vec3(1.,.71,.46);
   vec3 sky=mix(vec3(.99,.85,.74),vec3(.33,.61,.83),smoothstep(0.,.195,d.y));
   sky=mix(sky,vec3(.065,.22,.49),smoothstep(.16,.74,d.y));
   float angle=length(d-sun);
   sky=mix(sky,glow,exp(-3.4*angle)*.91);
   sky+=vec3(.26,.23,.14)*exp(-14.*angle);
   sky=mix(sky,vec3(1.,.997,.87),1.-smoothstep(.016,.019,angle));
   vec3 sea=mix(vec3(.49,.705,.80),vec3(.055,.332,.56),smoothstep(.0,.40,depth));
   sea=mix(sea,vec3(.017,.183,.345),smoothstep(.39,.85,depth));
   float reflection=pow(alignment,36.)*exp(-depth*3.7);
   sea=mix(sea,glow,reflection*.8);
   #ifdef SWELL
     vec2 p=relative.xz+cameraPosition.xz;
     p.y-=seconds*17.;
     float bands=noise2(p*.042)+.4*noise2(p*.077);
     vec2 wind=vec2(p.x+p.y,p.x-p.y);
     float crest=noise2(wind*vec2(.09,.71)+bands+vec2(seconds*.28,seconds*.12));
     float ripple=noise2(wind*vec2(.17,1.28)-seconds*.22);
     float glint=smoothstep(.63,.86,.66*crest+.34*ripple);
     vec3 color=sea+vec3(.033,.092,.099)*(bands-.62)+.05*(crest-.5);
     color+=mix(vec3(.12,.23,.32),vec3(1.,.69,.39),pow(alignment,67.))*glint;
     sea=mix(sea,color,smoothstep(.255,.52,depth));
   #endif
   vec3 tint=mix(sea,sky,smoothstep(-.085,.012,d.y));
   gl_FragColor=vec4(tint,1.);
 }`;
 const horizon=new T.Mesh(new T.SphereGeometry(448,48,20),new T.ShaderMaterial({
  uniforms:{seconds},vertexShader,fragmentShader,side:T.BackSide,depthWrite:false
 }));
 horizon.position.y=49;horizon.renderOrder=-8;horizon.name='Western sunset';root.add(horizon);
 const ocean=new T.Mesh(new T.PlaneGeometry(1050,1050),new T.ShaderMaterial({
  defines:{SWELL:1},uniforms:{seconds},vertexShader,fragmentShader
 }));
 ocean.rotation.x=-Math.PI/2;ocean.position.y=-63;ocean.name='Atlantic swell';root.add(ocean);

 // Each rolling bank is a collection of distorted translucent volumes.
 // Bake lighting into the lobes and fade the grazing edges in view space.
 let seed=820137;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 const span=(a,b)=>a+rand()*(b-a);
 const puff=new T.SphereGeometry(1,16,12);
 const pos=puff.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const scale=1+.077*Math.sin(9*x+3*y)*Math.cos(8*z-5*y)+.04*Math.sin(8*y+5*z);
  pos.setXYZ(i,x*scale,y*scale,z*scale);
 }
 const vapor=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 n;
   varying vec3 eye;
   varying vec3 shade;
   void main(){
     vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
     eye=-p.xyz;
     mat3 inst=mat3(instanceMatrix);
     inst[0]=normalize(inst[0]);inst[1]=normalize(inst[1]);inst[2]=normalize(inst[2]);
     vec3 normalWS=inst*normal;
     n=normalMatrix*normalWS;
     float top=normalWS.y+.115*position.y;
     float rim=dot(normalWS,vec3(.49,.29,-.87));
     shade=mix(vec3(.42,.54,.71),vec3(.986,.949,.90),smoothstep(-.55,.82,top));
     shade+=vec3(.16,.09,.037)*max(0.,rim);
     shade+=vec3(.04,.005,-.03)*smoothstep(0.,1.,top);
     gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 n;
   varying vec3 eye;
   varying vec3 shade;
   void main(){
     float face=abs(dot(normalize(n),normalize(eye)));
     float haze=smoothstep(62.,402.,length(eye));
     vec3 cloud=mix(shade,vec3(.94,.807,.756),haze*.81);
     gl_FragColor=vec4(cloud,smoothstep(.03,.79,face)*.88*(1.-haze*haze));
   }`
 });
 const cells=[];
 function bank(x,y,z,r,count){
  for(let i=0;i<count;i++){
   const angle=span(0,Math.PI*2),f=Math.sqrt(rand());
   const w=span(.23,.56)*r*(1.2-.45*f);
   const h=w*span(.39,.71);
   cells.push({x:x+r*Math.cos(angle)*f,z:z+r*Math.sin(angle)*f*.72,
    y:y+(1-f)*r*.25+span(-.12,.12)*r,w,h,d:w*span(.62,1.13),a:span(-1.4,1.4)});
  }
 }
 // Vary the gaps between clusters so open sea stays visible beneath the jet.
 for(let i=0;i<29;i++){
  bank(span(-102,262),span(-7,10),span(-468,96),span(13,43),15);
 }
 for(const [x,y,z,r] of [[20,7,-15,21],[63,6,-112,22],[8,7,-162,20],
   [74,1,-237,30],[158,-4,-189,40],[138,2,-313,36],[-24,12,-98,16]]){
  bank(x,y,z,r,22);
 }
 // Sort once in the direction of flight. A common translation keeps the
 // relative order intact, even as successive banks pass below the aircraft.
 cells.sort((a,b)=>(b.x-b.z)-(a.x-a.z));
 const clouds=new T.InstancedMesh(puff,vapor,cells.length);
 const tmp=new T.Object3D();
 cells.forEach(({x,y,z,w,h,d,a},i)=>{
  tmp.position.set(x,y,z);tmp.rotation.y=a;tmp.scale.set(w,h,d);tmp.updateMatrix();
  clouds.setMatrixAt(i,tmp.matrix);
 });
 clouds.name='Rolling maritime cloud banks';clouds.frustumCulled=false;root.add(clouds);
 function update(t){
  seconds.value=t;
  clouds.position.z=t*17;
 }
 update(0);
 return {root,update};
}
