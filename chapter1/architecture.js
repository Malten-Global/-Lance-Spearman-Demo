import * as THREE from './three.module.js';

export function canvas(w,h){
 const image=document.createElement('canvas');image.width=w;image.height=h;
 return image.getContext('2d');
}
export function paint(ctx){
 const map=new THREE.CanvasTexture(ctx.canvas);
 map.colorSpace=THREE.SRGBColorSpace;
 map.anisotropy=4;return map;
}
export function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
export function gradient(c,x,y,w,h,a,b){
 const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,a);g.addColorStop(1,b);
 rect(c,x,y,w,h,g);
}
export function lettering(c,text,x,y,size,max,color,font='bold Arial'){
 c.font=font.replace(' ', ' '+size+'px ');c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=color;c.fillText(text,x,y,max);
}
export function seedRandom(seed){
 return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
}

// A district is a disposable group, complete with its own geometry and textures.
export function studio(name,seed=32076){
 const group=new THREE.Group();group.name=name;
 const rand=seedRandom(seed),choose=a=>a[Math.floor(rand()*a.length)];
 const kinds=new Map(),materials=new Map(),geometries=new Map();
 const stone=canvas(256,256),wood=canvas(256,256);
 for(const c of [stone,wood])rect(c,0,0,256,256,'#ffffff');
 for(let i=0;i<7900;i++){
   rect(stone,rand()*256,rand()*256,1+rand()*4,1+rand()*1.4,'#51494214');
   rect(wood,rand()*270-32,rand()*256,rand()*64,.35+rand()*.47,'#301c1023');
 }
 const defs={
   plaster:{roughness:.87},metal:{metalness:.71,roughness:.31,envMapIntensity:.77},
   glass:{metalness:.36,roughness:.17,envMapIntensity:.91},
   pane:{transparent:true,opacity:.42,roughness:.14,metalness:.46,depthWrite:false,side:THREE.DoubleSide},
   stone:{roughness:.91,map:paint(stone)},wood:{roughness:.69,map:paint(wood)},
   glow:{emissive:0xffb75f,emissiveIntensity:1.4},leaf:{roughness:.82,side:THREE.DoubleSide}
 };
 function place(shape,x,y,z,w,h,d,c,finish='plaster',ry=0,rz=0,rx=0){
   const key=shape+'-'+finish;
   if(!kinds.has(key))kinds.set(key,{shape,finish,parts:[]});
   kinds.get(key).parts.push([x,y,z,w,h,d,c,ry,rz,rx]);
 }
 const box=(...args)=>place('box',...args);
 const cyl=(...args)=>place('cyl',...args);
 const ball=(...args)=>place('ball',...args);
 function geometry(shape){
   if(!geometries.has(shape)){
     let g;
     if(shape==='box')g=new THREE.BoxGeometry();
     else if(shape==='cyl')g=new THREE.CylinderGeometry(.5,.5,1,12);
     else if(shape==='pot')g=new THREE.CylinderGeometry(.5,.34,1,14);
     else if(shape==='leaf'){
       g=new THREE.PlaneGeometry(1,1,2,5);
       const p=g.attributes.position;
       for(let i=0;i<p.count;i++){
         const y=p.getY(i),t=y+.5;
         p.setXYZ(i,p.getX(i)*(.034+Math.pow(Math.max(0,Math.sin(Math.PI*t)),.55)),y,
           .12*Math.sin(t*Math.PI)-Math.abs(p.getX(i))*.075);
       }
       g.computeVertexNormals();
     }else if(shape==='cushion'){
       g=new THREE.BoxGeometry(1,1,1,6,6,6);
       const p=g.attributes.position,v=new THREE.Vector3(),q=v.clone();
       for(let i=0;i<p.count;i++){
         v.fromBufferAttribute(p,i);q.copy(v).clampScalar(-.33,.33);
         v.sub(q).setLength(.17).add(q);p.setXYZ(i,v.x,v.y,v.z);
       }
       g.computeVertexNormals();
     }else{
       g=new THREE.IcosahedronGeometry(.5,1);
       const normals=g.attributes.position.clone();
       const n=new THREE.Vector3();
       for(let j=0;j<normals.count;j++){
         n.fromBufferAttribute(normals,j).normalize();normals.setXYZ(j,n.x,n.y,n.z);
       }
       g.setAttribute('normal',normals);
     }
     geometries.set(shape,g);
   }
   return geometries.get(shape);
 }
 function plant(x,y,z,size=1,pot=true){
   if(pot){
     place('pot',x,y+.22*size,z,.5*size,.44*size,.5*size,0xb3a491,'stone');
     cyl(x,y+.438*size,z,.44*size,.035*size,.44*size,0x382a20);
     y+=.41*size;
   }
   for(let i=0;i<14;i++){
     const a=i*2.4,t=i/14,L=(.84-.17*t+rand()*.2)*size,pitch=.18+1.18*t;
     const d=L*.48*Math.sin(pitch);
     place('leaf',x+Math.sin(a)*d,y+.48*L*Math.cos(pitch),z+Math.cos(a)*d,.163*size,L,L,
       choose([0x42602c,0x698044,0x657e35,0x2d5130,0x47723e]),'leaf',a,0,pitch);
   }
 }
 function art(ctx,x,y,z,w,h,angle=0){
   const map=paint(ctx);
   const obj=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({
     map,emissiveMap:map,emissive:0x777777
   }));
   obj.position.set(x,y,z);obj.rotation.y=angle;obj.receiveShadow=true;group.add(obj);
   return obj;
 }
 function done(){
   const m=new THREE.Object3D(),tint=new THREE.Color();
   for(const {parts,shape,finish} of kinds.values()){
     if(!materials.has(finish))materials.set(finish,new THREE.MeshStandardMaterial(defs[finish]));
     const mesh=new THREE.InstancedMesh(geometry(shape),materials.get(finish),parts.length);
     parts.forEach(([x,y,z,w,h,d,c,ry,rz,rx],i)=>{
       m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz,'YXZ');m.updateMatrix();
       mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,tint.set(c));
     });
     mesh.castShadow=finish!=='pane'&&finish!=='glow';mesh.receiveShadow=true;
     mesh.computeBoundingSphere();group.add(mesh);
   }
   return group;
 }
 return {box,cyl,ball,place,art,plant,done,rand,choose};
}
