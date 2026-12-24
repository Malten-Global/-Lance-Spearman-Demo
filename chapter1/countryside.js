import * as THREE from './three.module.js';

// A procedural strip of terrain for the road and low-altitude flight camera.
// Keep the centre and the apron at each end clear for the route and its towns.
export function countryside(zone='savanna',seed=42,place=''){
 const root=new THREE.Group();
 root.name='Countryside · '+place;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 const range=(a,b)=>a+(b-a)*random(),choose=a=>a[Math.floor(random()*a.length)];
 const {sin,cos,abs,max,min,PI}=Math;
 const coastal=zone==='coast',rift=zone==='rift',lake=zone==='lake',wet=coastal||rift||lake;
 const north=zone==='north',high=zone==='highlands',coffee=zone==='central',farm=high||coffee;
 const ground=({coast:0xbcb47d,rift:0xaaa36c,lake:0x96a15b,highlands:0x879949,
  central:0x904e36,north:0xc18554,savanna:0xc4a45e})[zone]||0xa7a261;
 const phase=range(0,2*PI);
 const darken=(c,f)=>new THREE.Color(c).multiplyScalar(f);
 const beach=z=>74+7*sin(z*.046+phase)+5*sin(z*.088+2*phase);
 const safe=(x,z,r=0)=>abs(x)>13+r&&(abs(x)>50+r||z< -32-r&&z> -500+r)&&(!wet||x<beach(z)-r-6);
 const dark=0x46362b;
 // One terrain mesh with broad contour lines and finer noise in world space.
 function texture(){
  const data=new Uint8Array(128*128*4);
  for(let i=0;i<data.length;i+=4){
   const v=Math.round(range(194,255));
   data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255;
  }
  const tex=new THREE.DataTexture(data,128,128);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
 }
 function surface(mat){
  const points=[],colors=[],indices=[],uv=[];
  function point(x,y,z,col){
    const c=new THREE.Color(col);
    points.push(x,y,z);colors.push(c.r,c.g,c.b);uv.push(x/8,z/8);
  }
  function strip(w,h,f){
   const base=points.length/3;
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    point(...f(i,j));
    if(i*j){const p=base+j*(w+1)+i;indices.push(p-w-2,p-1,p,p-w-2,p,p-w-1);}
   }
  }
  function panel(col,...v){
   const p=points.length/3;
   for(const vtx of v)point(...vtx,col);
   for(let i=2;i<v.length;i++)indices.push(p,p+i-1,p+i);
  }
  function commit(receive=true){
   if(!points.length)return;
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
   g.setIndex(indices);g.computeVertexNormals();
   const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=receive;root.add(mesh);
  }
  return {strip,panel,commit};
 }
 const field=surface(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,map:texture()}));
 const ridgeColor=north?0x97583e:farm?0x50663d:coastal?0x6c8150:0x70724e;
 const summit=north?0xaf6948:rift?0x605455:farm?0x4b6154:0x666448;
 const slope=(x,z)=>min(1,max(0,(max(abs(x)-87,abs(z+254)-371))/108));
 field.strip(96,181,(i,j)=>{
  const x=(i-48)*6,z=-790+j*6,t=slope(x,z);
  let y=-.03;
  const volcano=rift?Math.max(0,1-abs(x+181)/92)*Math.max(0,1-abs(z+263)/124)*73:0;
  if(t&&(!wet||x<55||!coastal&&x>201)){
   const roll=28+13*sin(x*.042+z*.038+phase)+8*cos(z*.063-x*.033)+range(-4,4);
   y+=t*(roll*(north?1.55:coastal?.6:1)+volcano);
  }
  if(wet&&x>beach(z)-1&&(coastal||x<201))y-=.23;
  const hue=new THREE.Color(ground).lerp(new THREE.Color(ridgeColor),min(1,t*2))
    .lerp(new THREE.Color(summit),max(0,t-.43)*1.75);
  return [x,y,z,hue.multiplyScalar(range(.88,1.08)+.1*sin(x*.2+z*.17))];
 });
 // Draw crop plots, shelterbelts, tilled rows and paths in the same ground batch.
 if(farm){
  const palette=high?[0xb2b44f,0x6e8d42,0x8c5e3d,0xc1a04c,0x55793d,0x92aa44]:
    [0x415c31,0x777c36,0x536b2e,0xa54e30,0x789240,0x466633];
  for(const side of [-1,1]){
   let z=-489;
   while(z< -58){
    const end=Math.min(-39,z+range(25,55)),skew=range(-4,4);
    for(let row=0;row<2;row++){
     const x=16+row*36,w=row?33:35,c=choose(palette);
     const at=(u,v,h=0)=>[side*(x+w*u),.013+h,z+(end-z-1)*v+skew*u];
     field.panel(c,at(0,0),at(0,1),at(1,1),at(1,0));
     field.panel(0x92623d,at(0,0,.005),at(.04,0,.005),at(.04,1,.005),at(0,1,.005));
     for(let k=0;k<13;k++){
      const t=(k+.4)/13,a=.02;
      const c1=darken(c,range(.69,.8));
      field.panel(c1,at(t,0,.012),at(t,1,.012),at(t+a,1,.012),at(t+a,0,.012));
     }
    }
    z=end;
   }
  }
 }
 field.commit();
 const props=surface(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
 const box=new THREE.BoxGeometry(),cone=new THREE.CylinderGeometry(.22,.5,1,6),post=new THREE.CylinderGeometry(.5,.5,1,6);
 const foliage=new THREE.IcosahedronGeometry(.5,0),bank=new Map(),object=new THREE.Object3D();
 function add(geo,col,x,y,z,w,h,d,yaw=0,tilt=0){
  const batch=geo.id*10+Math.max(0,Math.min(5,Math.floor((z+620)/130)));
  if(!bank.has(batch))bank.set(batch,{geo,list:[]});
  object.position.set(x,y,z);object.rotation.set(0,yaw,tilt,'YXZ');object.scale.set(w,h,d);object.updateMatrix();
  bank.get(batch).list.push([object.matrix.clone(),new THREE.Color(col)]);
 }
 function tree(x,z,h,type){
  let color=choose([0x55652d,0x6d7c37,0x5a712d,0x385a38]);
  if(north)color=choose([0x826d36,0x826d43,0x69703c]);
  if(type==='palm'){
   const a=range(-.18,.18),ox=x-Math.sin(a)*h,oy=h*Math.cos(a);
   add(cone,0x806047,(x+ox)/2,oy/2,z,.35,h+.13,.35,0,a);
   for(let j=0;j<9;j++){
    const angle=j*2.4+z,b=range(.24,.43)*h,raise=range(.05,.24)*h,fall=range(.09,.29)*h;
    const leaf=darken(color,range(.72,1.32));
    function p(t,w){return [ox+cos(angle)*b*t+sin(angle)*w,oy+raise*sin(PI*t*.8)-t*t*fall-.3*abs(w),z+sin(angle)*b*t-cos(angle)*w];}
    for(const side of [-1,1]){
     const edge=side*b*.115;
     props.panel(leaf,p(0,0),p(.44,edge),p(.44,0));
     props.panel(leaf,p(.44,0),p(.44,edge),p(.8,.6*edge),p(.8,0));
     props.panel(leaf,p(.8,0),p(.8,.6*edge),p(1,0));
    }
   }
  }else if(type==='cypress'){
   add(cone,dark,x,h*.37,z,h*.055,h*.79,h*.055);
   add(foliage,0x395635,x,h*.39,z,h*.31,h*.54,h*.29,z);
   add(cone,choose([0x456035,0x526732,0x324e31]),x,h*.705,z,h*.235,h*.63,h*.235,z);
  }else{
   const acacia=type==='acacia',spread=acacia?.59:.34;
   add(cone,dark,x,h*.35,z,.075*h,h*.8,.075*h);
   for(let k=0;k<4;k++){
    const a=k*1.58+x,y=h*range(.73,.96),dx=cos(a)*h*spread*.68,dz=sin(a)*h*spread*.68;
    if(acacia)add(cone,dark,x+dx/2,y-h*.22,z+dz/2,h*.043,h*.69,h*.043,-a,-.8);
    add(foliage,darken(color,range(.78,1.11)),x+dx,y,z+dz,h*spread*1.67,
     h*(acacia?.27:.62),h*spread*1.39,a);
   }
  }
 }
 if(wet){
  const water=surface(new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,specular:0x8cb9b4,shininess:42}));
  const hues=coastal?[0xbfa87e,0xf3d195,0xf5ede0,0x7ad9ca,0x249fa3,0x267e94,0x175579]:
   lake?[0x758e42,0x7e8e54,0x8ea668,0x7dafa5,0x428491,0x2b627a,0x2a657c]:
   [0x9e8c57,0xccac74,0xbab58b,0x779786,0x4c868c,0x375c73,0x607a86];
  water.strip(6,168,(i,j)=>{
    const z=-742+j*6;
    const x=beach(z)+[-5,0,1,6,19,55,coastal?218:147][i];
    const h=i===0?.075:i===1?.12:i===2?.087:range(.015,.059);
    return [x,h,z,darken(hues[i],range(.9,1.11))];
  });
  for(let i=0;i<400;i++){
   const z=range(-652,100),x=beach(z)+range(2,109),w=range(.45,3.8);
   water.panel(coastal?0xbce7d9:0x7ca2a4,[x,.078,z],[x+w,.078,z+.04],[x+.19,.078,z+.17]);
  }
  water.commit(false);
  // Slender fishing boats, timber masts and triangular lateen sails.
  if(!rift)for(let i=0;i<6;i++){
    const z=-68-77*i+range(-20,20),x=beach(z)+range(12,63);
    add(foliage,choose([0x794228,0x783831,0x285875]),x,.39,z,2.15,1.17,9.4);
    add(post,dark,x,3.7,z,.13,7.1,.13);
    props.panel(0xffe7bb,[x,7.4,z],[x-.42,1.13,z+3.36],[x,1.19,z]);
    props.panel(0xd9c090,[x,6.7,z-.12],[x,1.21,z-.12],[x-.28,1.45,z-2.48]);
  }
 }
 function house(x,z){
  const plaster=choose([0xe2c398,0xcc9f74,0xc3a77f,0xffdfb6]),roof=choose([0x8e4432,0x815342,0x64747d,0x53636a]);
  add(box,plaster,x,1.51,z,7.4,3.1,9.5);
  add(box,0x664634,x,.21,z,7.55,.45,9.63);
  for(const s of [-1,1]){
   const slope=.36;
   add(box,roof,x+2*s,3.72,z,4.4,.24,10.71,0,-s*slope);
   add(box,0x373333,x+s*3.714,1.17,z,.09,2.34,1.4);
   for(const d of [-3.2,3.2]){
    add(box,0x253734,x+s*3.715,1.68,z+d,.11,1.21,1.67);
    add(box,0xd2cbc3,x+s*3.79,1.68,z+d,.05,1.21,.087);
   }
   props.panel(plaster,[x-3.7,3,z+s*4.75],[x,4.46,z+s*4.75],[x+3.7,3,z+s*4.75]);
  }
  if(farm){
   add(post,0x888783,x+4,2.72,z-7,3.22,5.52,3.22);
   add(cone,roof,x+4,5.96,z-7,3.72,1.12,3.72);
  }
 }
 for(const s of [-1,1]){
  const species=coastal?'palm':high?'cypress':north||rift||zone==='savanna'?'acacia':'canopy';
  const count=north?25:farm?92:65;
  for(let i=0;i<count;i++){
   const z=range(-626,89),x=s*range(19,81);
   let h=range(4.6,10.5);
   if(north)h*=.64;
   if(high||coastal)h*=1.18;
   if(safe(x,z,Math.max(4,h*.8)))tree(x,z,h,species);
  }
  for(let z=-60;z> -482;z-=range(75,133)){
   const x=s*range(29,55);
   if(!north&&safe(x,z,10))house(x,z);
  }
  if(farm){
   for(let z=-42;z> -490;z-=6.1){
    if(high&&sin(z*.051+s)>.13)tree(s*16.8,z,range(7,11),'cypress');
    if(coffee)for(let row=0;row<6;row++){
     if(sin(z*.096+row*.2)<-.67)continue;
     const x=s*(16.2+row*2.72),h=range(1.2,1.85);
     add(foliage,choose([0x496426,0x2e562e,0x4e6c34]),x,h*.46,z,2.31,h,7.71);
    }
   }
  }
  const grassColor=north?0xad753a:farm?0x587032:lake?0x77893b:0xa19345;
  for(let i=0;i<355;i++){
   const z=range(-493,-40),x=s*range(14.2,coastal?49:66),h=range(.11,.88);
   if(!safe(x,z,1))continue;
   if(i%4===0)add(foliage,darken(grassColor,range(.63,1.03)),x,h*.31,z,h*2.5,h*1.51,h*2.7,z);
   for(let b=-1;b<=1;b++){
    const dx=b*range(.32,.57);
    props.panel(darken(grassColor,range(.81,1.37)),[x-.16,0,z],[x+dx,h,z+.15],[x+.16,0,z+.32]);
   }
  }
  if(north||rift||zone==='savanna')for(let i=0;i<(north?130:39);i++){
   const z=range(-482,-47),x=s*range(18,54),h=range(.42,north?4.2:1.8);
   add(foliage,choose([0x956044,0xb77c51,0x835f50,0x74452f]),x,h*.23,z,h*1.6,h,h*1.7,z);
  }
  // Timber fence runs give a fast parallax cue from the driving camera.
  for(let z=-51;z> -458;z-=72){
   if((coastal||north)&&random()<.65)continue;
   const x=14.3*s;
   for(let i=0;i<=10;i++){
    add(box,0x73523b,x,.65,z-i*3,.15,1.39,.19);
    if(!i)continue;
    for(const h of [.55,1.02])add(box,0x977951,x,h,z-i*3+1.5,.11,.115,3.1);
   }
  }
 }
 props.commit();
 const matte=new THREE.MeshLambertMaterial();
 for(const {geo,list} of bank.values()){
  const mesh=new THREE.InstancedMesh(geo,matte,list.length);
  list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
  mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.computeBoundingBox();mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new THREE.Sphere());
  root.add(mesh);
 }
 return root;
}

