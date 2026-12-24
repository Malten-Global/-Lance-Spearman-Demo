import * as T from './three.module.js';
import {studio,canvas,paint,rect,gradient} from './architecture.js';

const {PI,sin,cos,atan2,hypot,abs,max}=Math;
const steel=0x7b858a,iron=0x354351,cream=0xd8cfb8,asphalt=0x54585c;
const both=[-1,1];

// Compressed airport districts. The runway and both terminal assemblies live in airport.js.
export function airscape(place,arrival=false){
 const ny=place.code==='JFK',origin=arrival?-473:-60;
 const {box,cyl,ball,rand,choose,done}=studio(place.code+' • approach',ny?986:318);
 const range=(a,b)=>a+rand()*(b-a);
 const ground=canvas(512,512);
 rect(ground,0,0,512,512,ny?'#777d5a':'#ad965e');
 for(let j=0;j<13500;j++){
  const n=range(1,7);
  rect(ground,rand()*512,rand()*512,n,n*.73,choose(['#e2d4ab35','#82673232','#44462321','#7a875c40']));
 }
 for(let j=0;j<63;j++)rect(ground,rand()*512,rand()*512,rand()*4,rand()*192,'#dee59126');
 const fieldMap=paint(ground);fieldMap.wrapS=fieldMap.wrapT=T.RepeatWrapping;
 fieldMap.repeat.set(ny?4:15,19);
 const field=new T.Mesh(new T.PlaneGeometry(ny?98:844,1120),new T.MeshLambertMaterial({map:fieldMap}));
 field.rotation.x=-PI/2;field.position.set(0,-.039,-319);field.receiveShadow=true;

 // Parallel taxiway, short connectors and painted shoulders. Runway edges are ±12.
 box(19,-.027,-262,7,.041,447,0x858277);
 box(19,.003,-262,.096,.013,446,0xeab446);
 for(let z=-51;z>-475;z-=65){
  box(13.905,-.023,z,4,.046,7,0x858277);
  box(15.519,.017,z,6.93,.016,.082,0xeab446);
  for(const s of both)box(22.71,.056,z+s*4,.167,.113,.167,0x83c7f9);
 }
 function highway(x,z,length,y){
  box(x,y-.16,z,7.33,.32,length,asphalt);
  for(const s of both){
   box(x+s*3.51,y+.112,z,.227,.242,length,cream);
   box(x+s*.065,y+.014,z,.065,.02,length,0xf1bd66);
  }
  for(let i=0;i<length;i+=6){
   for(const s of both){
    box(x+1.74*s,y+.012,z+i-length/2,.107,.012,2,0xe5dac4);
    if(rand()<.56)continue;
    const car=x+s*range(.94,2.68),at=z+i-length/2;
    box(car,y+.374,at,1.023,.555,2.468,choose([0xdad7cc,0x835143,0xfeb229,0x243444,0xcccbd9]));
    box(car,y+.763,at,.894,.279,1.473,0x4d6476);
   }
  }
 }

 // Office tower facades are one indexed mesh with four repeating window patterns.
 const atlas=canvas(1024,512),positions=[],uv=[],indices=[];
 for(let i=0;i<4;i++){
  const left=i*256;
  const base=['#304a60','#7c8280','#39566a','#a1907d'][i];
  rect(atlas,left,0,256,512,base);
  for(let j=0;j<10;j++)for(let k=0;k<19;k++){
   const x=left+j*25+5,y=5+k*26.55;
   const lit=rand()<(ny?.29:.15);
   gradient(atlas,x,y,22,21,lit?'#ffe09b':choose(['#95b3c0','#adc1d2','#69839b']),lit?'#a66543':'#213341');
   rect(atlas,x+11,y,1.5,21,'#354051');
   if(rand()<.3)rect(atlas,x,y+6,22,3,'#edf1e362');
  }
 }
 function tower(x,z,w,h,d,id,start=0){
  box(x,start+h/2,z,w,h,d,iron);
  box(x,start+h,z,w+.17,.212,d+.17,id%2?cream:steel);
  box(x,start+h+.42,z,w*.42,.77,d*.31,steel);
  for(let face=0;face<4;face++){
   const a=face*PI/2,r=(face%2?w:d)/2+.046;
   const X=x+sin(a)*r,Z=z+cos(a)*r;
   const u=cos(a)*(face%2?d:w)/2,v=-sin(a)*(face%2?d:w)/2;
   const n=positions.length/3,f=id*.25+.001;
   positions.push(X-u,start,Z-v,X+u,start,Z+v,X+u,start+h,Z+v,X-u,start+h,Z-v);
   uv.push(f,.002,f+.248,.002,f+.248,.998,f,.998);
   indices.push(n,n+1,n+2,n,n+2,n+3);
  }
 }
 const cityZ=origin-151;
 for(let i=0;i<3;i++)for(let j=0;j<16;j++){
  const x=ny?112+i*17+rand()*4:39+j*12+rand()*3;
  const z=ny?cityZ-122+j*13+rand()*2:cityZ-15-i*16+rand()*3;
  const h=ny?range(9,27)+i*5:range(6,20)+i*3;
  tower(x,z,range(6,10),h,range(7,11),Math.floor(rand()*4));
 }
 if(ny){
  // Jamaica Bay, broken shoreline, cargo piers and the far bank.
  box(200,-1,-295,195,2,1090,0x6b7460);
  box(-163,-1,-289,136,2,1080,0x7e8158);
  for(let i=0;i<19;i++){
   const z=origin+72-i*18.5;
   const span=range(4,17);
   box(103-span*.5,.086,z,span,.51,6,0x8a8074);
   for(let j=0;j<4;j++)box(104,.66,z+j*1.64,4,1.3,1.42,choose([0x985144,0xa47946,0x314f68,0xbcb5a6]));
   box(-114,5,z,14,range(8,24),11,0x677b8b);
  }
  // Tiered Empire State profile and the slender spire of the glass tower.
  const ex=112,ez=cityZ+18;
  tower(ex,ez,11.2,22,10.9,3);
  tower(ex,ez,7.26,17,7.43,3,22);
  for(let i=-3;i<=3;i++)box(ex-3.74,30.5,ez+i*.901,.213,17,.145,cream);
  for(const [y,w,h] of [[39.96,5.9,1.92],[41.83,4.63,1.87],[43.93,2.84,2.31]])
    box(ex,y,ez,w,h,w,cream);
  cyl(ex,46.18,ez,1.03,2.59,1.03,steel);
  cyl(ex,49.8,ez,.246,5.213,.246,cream);
  ball(ex,52.44,ez,.401,.421,.401,0xff4925,'glow');
  tower(123,cityZ-66,10,43,10,2);
  cyl(123,47.88,cityZ-66,.285,10.9,.285,steel);
  // Suspension bridge, paired towers, catenary-like parabolic cables and hangers.
  const x=66,z=origin-103;
  highway(x,z,301,5.5);
  for(const end of both){
   // Ramp to the service road on the near shore and the city on the far bank.
   const dx=end>0?-27:46,dz=end*32,len=hypot(dx,dz),yaw=atan2(dx,dz);
   const z0=z+end*149;
   box(x+dx/2,2.715,z0+dz/2,7.31,.338,3+hypot(len,5.28),asphalt,'plaster',yaw,0,atan2(5.28,len));
   for(const k of [.25,.5,.75]){
    const h=5.38*(1-k);
    box(x+dx*k,h*.5-.08,z0+dz*k,5.7,h+.44,.657,steel,'plaster',yaw);
   }
   const p=z+end*43;
   for(const s of both){
    box(x+s*3.93,11.29,p,.994,23.6,1.131,0x728896,'metal');
    box(x+s*3.93,23.179,p,.85,.28,.707,0xf76435,'glow');
   }
   for(const y of [5,12,18.6,22.41])box(x,y,p,8.08,.871,1.06,0x6c8794);
   box(x,.5,p,11.2,2.23,4,0x998d81);
  }
  for(const s of both)for(let i=-20;i<20;i++){
   const u=i*4.3,v=u+4.3;
   const curve=p=>abs(p)<=43?8.1+14.31*(p/43)**2:22.41-(abs(p)-43)*.391;
   const l=curve(u),r=curve(v),px=x+s*3.93;
   box(px,(l+r)/2,z+u+2.15,.167,.167,hypot(4.3,r-l)+.092,iron,'metal',0,0,-atan2(r-l,4.3));
   box(px,(l+5.41)/2,z+u,.043,l-5.41,.043,steel);
  }
  for(let k=-6;k<=6;k++)if(abs(k)>2)box(x,2.53,z+k*23,6,5.73,.66,steel);
  for(let i=0;i<11;i++){
   const x=i%2?range(74,84):range(53,58),z=origin+range(-211,31);
   box(x,.032,z,1.746,.66,5.716,cream);
   box(x,.709,z,1.348,.731,2.868,0x536575);
   box(x,1.166,z,1.467,.193,2.913,cream);
   cyl(x,2.25,z,.091,3.032,.091,cream);
   for(const s of both)box(x+s*1.01,-.16,z+5.61,.217,.04,6.481,0xcddde0,'plaster',s*.179);
  }
 }else{
  // Savannah, red-earth patches, umbrella acacias, Ngong ridge in two layers.
  highway(54,origin-43,287,.189);
  for(let i=0;i<88;i++){
   const x=choose([-1,1])*range(25,144),z=origin+range(-119,123);
   if(abs(x)<45&&(abs(z)<39||abs(z+522)<40)||abs(x-54)<7)continue;
   const h=range(2.3,5.43),lean=range(-.11,.11);
   cyl(x,h*.42,z,.21,h*.89,.21,0x594631,'wood',0,lean);
   for(const side of both){
    const dx=x+side*.26*h;
    box(x+side*.125*h,.764*h,z,.148,.49*h,.143,0x564431,'wood',0,-side*.57);
    ball(dx,.956*h,z,h*.978,h*.293,h*.886,choose([0x516439,0x647438,0x404f25]));
   }
   ball(x,h*1.067,z+.163,h*.991,h*.237,h*.721,0x73863d);
   box(x-h*.17,-.013,z+.22,h*.91,.019,h*.48,0x827a4c,'plaster',.433);
  }
  for(let i=0;i<22;i++){
   const x=i*22-212;
   for(const layer of [0,1]){
    const h=27+layer*21+11*sin(i*1.41)+rand()*7;
    ball(x,0,cityZ-91-layer*52,82,h*2,81,layer?0x536772:0x5b704d);
   }
  }
  // Cylindrical conference tower, alternating floor bands and broad roof helipad.
  const X=85,Z=cityZ+9;
  cyl(X,14.5,Z,9.21,29,9.21,0x3f5262,'glass');
  for(let k=0;k<24;k++){
   cyl(X,1.12+k*1.19,Z,9.56,.242,9.56,0xb37c5a);
   const a=k*PI/12;
   box(X+4.727*sin(a),14.5,Z+4.727*cos(a),.23,29,.284,0xc19374,'stone',a);
  }
  for(let k=0;k<6;k++)cyl(X,29+k*.41,Z,9.61+k*.776,.465,9.61+k*.776,k===4?0x394457:0xb17a59);
  cyl(X,31.438,Z,14.673,.443,14.673,cream);
  cyl(X,31.759,Z,13.144,.235,13.144,0x465964);
  cyl(X,33.48,Z,.104,3.34,.104,cream);
  for(let k=0;k<6;k++)cyl(X-12,1+k*.77,Z+6,14-k*1.58,.781,14-k*1.58,0xbe835d);
  for(const x of [126,134]){
   tower(x,cityZ+8,6,25,7,0);
   box(x,25.737,cityZ+8,6.326,1.42,7.326,cream);
  }
  box(130,20,cityZ+8,8.5,1.549,3.22,steel);
 }
 const root=done();root.add(field);
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(indices);mesh.computeVertexNormals();
 root.add(new T.Mesh(mesh,new T.MeshLambertMaterial({map:paint(atlas),emissive:0x171b20})));
 if(ny){
  const water=canvas(512,512);
  rect(water,0,0,512,512,'#386a7b');
  for(let i=0;i<8300;i++)rect(water,rand()*512,rand()*512,range(3,29),range(.47,2.33),
   choose(['#cadce344','#2942553a','#6688963e','#a8d6df37']));
  const map=paint(water);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(12,17);
  const bay=new T.Mesh(new T.PlaneGeometry(850,1110),new T.MeshPhongMaterial({map,specular:0x7faabb,shininess:20}));
  bay.position.set(0,-.199,-319);bay.rotation.x=-PI/2;root.add(bay);
 }
 return root;
}
