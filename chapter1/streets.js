import * as T from './three.module.js';

// A road square is 34 metres. Worn paint and cracked aggregate share one draw call.
let seed=93215;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
function surface(n){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 return canvas.getContext('2d');
}
function tile(c){
 const map=new T.CanvasTexture(c.canvas);map.wrapS=map.wrapT=T.RepeatWrapping;
 map.userData.shared=true;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 return map;
}
function texture(){
 const n=2048,c=surface(n);
 c.fillStyle='#585658';c.fillRect(0,0,n,n);
 for(let k=4;k<=512;k*=2){
  const d=surface(k),im=d.createImageData(k,k);
  for(let i=0;i<im.data.length;i+=4){
   im.data[i]=im.data[i+1]=im.data[i+2]=rnd()*255;im.data[i+3]=255;
  }
  d.putImageData(im,0,0);c.globalAlpha=k>100?.068:.09;
  c.drawImage(d.canvas,0,0,n,n);
 }
 c.globalAlpha=1;c.translate(n/2,n/2);c.scale(n/34,n/34);
 function box(x,z,w,l,color){c.fillStyle=color;c.fillRect(x-w/2,z-l/2,w,l);}
 function streak(x,z,w,l,opacity){
  const g=c.createLinearGradient(x-w/2,z,x+w/2,z);
  g.addColorStop(0,'#12101600');g.addColorStop(.5,'rgba(19,15,22,'+opacity+')');g.addColorStop(1,'#17131d00');
  box(x,z,w,l,g);
 }
 for(let j=0;j<4;j++){
  c.rotate(Math.PI/2);
  streak(-6.88,12,.9,10,.51);streak(6.88,12,.9,10,.49);
  for(const s of [-1,1]){
   for(const lane of [1.68,4.82]){
    for(const tyre of [-.79,.79])streak(lane*s+tyre,8.5,.76,17,.16);
   }
   box(s*6.59,12,.11,10,'#bfb08b');
   box(s*.11,13.47,.088,7.1,'#d8af55');
   for(let a=0;a<2;a++)box(s*3.25,11.3+a*3.66,.095,1.68,'#dad5c1');
  }
  box(3.31,9.89,6.22,.27,'#d4d2b9');
  for(let k=-6;k<=6;k++)box(k*.964,8.38,.49,2.05,'#ddd8c4');
  for(const s of [-1,1]){
   box(s*6.74,12.5,.42,.78,'#24262a');
   for(let k=0;k<=7;k++)box(s*6.74,12.15+k*.096,.39,.034,'#585458');
  }
  c.save();c.translate(-4.46,12.3);
  for(const [r,col] of [[.413,'#402f283c'],[.39,'#3c3938'],[.34,'#807971'],[.32,'#444343'],[.29,'#535153']]){
   c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
  }
  for(let a=0;a<10;a++){c.rotate(.6283);box(.17,0,.16,.033,'#363333');}
  c.restore();
 }
 for(let k=0;k<48;k++){
  let x=rnd()*34-17,z=rnd()*34-17;
  let a=rnd()*6.28;
  c.lineWidth=.014+rnd()*.022;c.strokeStyle='#241c1990';
  c.beginPath();c.moveTo(x,z);
  for(let j=0;j<15;j++){
   a+=(rnd()-.5)*1.35;x+=Math.sin(a)*rnd()*.35;z+=Math.cos(a)*rnd()*.35;c.lineTo(x,z);
  }c.stroke();
 }
 for(let k=0;k<450;k++){
  const x=rnd()*34-17,z=rnd()*34-17;
  c.fillStyle=rnd()<.2?'#74604d22':'#00000a0f';
  c.beginPath();c.ellipse(x,z,.012+rnd()*.21,.09+rnd()*.32,rnd()*3,0,Math.PI*2);c.fill();
 }
 const img=c.getImageData(0,0,n,n);
 for(let i=0;i<img.data.length;i+=4){
  const chip=rnd(),v=(rnd()+rnd()-1)*29+(chip<.039?-38:chip>.979?39:0);
  for(let j=0;j<3;j++)img.data[i+j]+=v;
 }
 c.putImageData(img,0,0);
 return tile(c);
}
let asphalt,slab;
export function makeStreets(scene,small=false){
 if(!asphalt)asphalt=texture();
 asphalt.repeat.set(7,7);
 const road=new T.Mesh(new T.PlaneGeometry(238,238),new T.MeshPhongMaterial({map:asphalt,specular:0x25262a,shininess:18}));
 road.rotation.x=-Math.PI/2;road.position.y=-.009;road.receiveShadow=true;scene.add(road);
 if(!slab){
  const c=surface(1024);c.fillStyle='#635951';c.fillRect(0,0,1024,1024);
  for(let j=0;j<32;j++)for(let i=0;i<16;i++){
   const x=i*64-32*(j%2),z=j*32;
   const l=133+Math.floor(rnd()*43);
   c.fillStyle='rgb('+(l+13)+','+l+','+(l-13)+')';c.fillRect(x+1,z+1,63,31);
   c.fillStyle='#efe4cf73';c.fillRect(x+1,z+1,62,1);
   if(i===15&&j%2)c.drawImage(c.canvas,0,z,32,32,992,z,32,32);
  }
  for(let i=0;i<60000;i++){
   c.fillStyle=rnd()>.4?'#22131230':'#fffffc32';c.fillRect(rnd()*1024,rnd()*1024,1.5,1.5);
  }
  slab=tile(c);
 }
 const boxes=[],strips=[];
 for(const u of small?[-17,17]:[-51,-17,17,51])for(const v of small?[-51,-17,17,51]:[-51,-17,17,51]){
  boxes.push([u,.018,v,19.8,.114,19.8,0xffffff]);
  for(let j=0;j<16;j++)for(const s of [-1,1]){
   const color=j%2?0x464447:0xd6c9ad,k=(j-7.5)*1.25;
   strips.push([u+k,.035,v+s*9.915,1.239,.114,.17,color],[u+s*9.915,.034,v+k,.17,.114,1.239,color]);
  }
 }
 for(const a of [boxes,strips]){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({map:a===boxes?slab:null}),a.length);
  a.forEach(([x,y,z,w,h,d,col],i)=>{
   mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
   mesh.setColorAt(i,new T.Color(col));
  });
  mesh.receiveShadow=true;scene.add(mesh);
 }
}
export function curbHeight(x,z){
 const centre=n=>Math.abs(Math.abs((n+170)%34)-17);
 return centre(x)<9.99&&centre(z)<9.99?.075:0;
}
