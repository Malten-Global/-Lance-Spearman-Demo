import * as T from './three.module.js';
// Late afternoon haze, cloud banks and a small urban reflection map.
export function daylight(scene,renderer){
 const small=matchMedia('(pointer:coarse)').matches||innerWidth<720;
 let seed=642661;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
 }
 const c=canvas(512,256);
 const g=c.createLinearGradient(0,0,0,256);
 for(const [k,color] of [[0,'#6098c7'],[.34,'#b5dbf8'],[.5,'#ffefce'],[.53,'#736a63'],[1,'#332e2b']])g.addColorStop(k,color);
 c.fillStyle=g;c.fillRect(0,0,512,256);
 for(let i=0;i<54;i++){
  const x=i*10,h=7+random()*36,w=7+random()*12;
  c.fillStyle=random()>.5?'#32404a':'#9d876c';c.fillRect(x,136-h,w,h);
  for(let j=0;j<h-6;j+=5){c.fillStyle=random()>.68?'#d9d0b9':'#15242f';c.fillRect(x+1,139-h+j,w-3,2);}
 }
 c.fillStyle='#fffbcf';c.fillRect(204,77,40,18);
 const reflection=new T.CanvasTexture(c.canvas);
 reflection.mapping=T.EquirectangularReflectionMapping;reflection.colorSpace=T.SRGBColorSpace;
 scene.environment=reflection;
 const sky=canvas(1024,512),s=sky.createLinearGradient(0,0,0,512);
 s.addColorStop(0,'#184978');s.addColorStop(.29,'#548dc0');s.addColorStop(.43,'#a5cbe1');
 s.addColorStop(.5,'#ffe4b8');s.addColorStop(.59,'#bec1bd');s.addColorStop(1,'#626263');
 sky.fillStyle=s;sky.fillRect(0,0,1024,512);
 for(let bank=0;bank<45;bank++){
  const x=random()*1024,y=140+random()*108,w=18+random()*120,h=(254-y)*.21+3;
  for(let i=0;i<43;i++){
   const t=random(),r=h*(.15+.92*Math.sin(Math.PI*t))*(.45+random()*.7),u=x+w*t,v=y-r*.45+random()*h*.24;
   sky.save();sky.translate(u,v);sky.scale(2,1);
   const puff=sky.createRadialGradient(0,0,.05,0,0,r);puff.addColorStop(0,'#fff9e574');puff.addColorStop(.56,'#fff6e033');puff.addColorStop(1,'#fff5e000');
   sky.fillStyle=puff;sky.fillRect(-r,-r,r*2,r*2);sky.restore();
  }
 }
 const tex=new T.CanvasTexture(sky.canvas);tex.colorSpace=T.SRGBColorSpace;
 const dome=new T.Mesh(new T.SphereGeometry(490,48,24),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));
 dome.renderOrder=-10;scene.add(dome);
 scene.fog=new T.Fog(0xdcd2c2,24,177);
 const sun=new T.DirectionalLight(0xffe2ba,3.2),bounce=new T.DirectionalLight(0xd2e6ff,.68);
 bounce.position.set(5,7,-6);
 const hemi=new T.HemisphereLight(0xdbecff,0xc3ac94,1.65);
 sun.position.set(-32,36,23);sun.castShadow=true;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const size=small?1024:1536;
 sun.shadow.mapSize.set(size,size);
 Object.assign(sun.shadow.camera,{left:-19,right:19,bottom:-19,top:19,near:.5,far:112});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00024;sun.shadow.normalBias=.027;
 scene.add(sun,sun.target,bounce,hemi);
 return function drawSky(camera,hero,kind){
  const open=['chase','road','airport','home','town'].includes(kind);
  scene.fog.near=open?60:21;scene.fog.far=open?405:170;
  const x=Math.round(hero.x*8)/8,z=Math.round(hero.z*8)/8;
  sun.position.set(x-33,36,z+21);sun.target.position.set(x,0,z);
  dome.position.copy(camera.position);
 };
}
