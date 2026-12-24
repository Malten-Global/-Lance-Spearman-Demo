import * as T from './three.module.js';
import {route,centre} from './routes.js?v=050';
export function highway(from,to){
 const root=new T.Group(),c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');ctx.fillStyle='#514f4f';ctx.fillRect(0,0,512,512);
 for(const x of [36,471]){ctx.fillStyle='#e9e0c9';ctx.fillRect(x,0,5,512);}
 ctx.fillStyle='#eabe5c';ctx.fillRect(253,0,6,282);
 const pixels=ctx.getImageData(0,0,512,512);
 for(let i=0;i<pixels.data.length;i+=4){
  const n=(Math.random()+Math.random()-1)*32;
  for(let j=0;j<3;j++)pixels.data[i+j]+=n;
 }
 ctx.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.anisotropy=4;
 const p=[],u=[],indices=[];
 for(let i=0;i<=340;i++){
  const z=80-i*2,x=centre(z);
  p.push(x-6,0,z,x+6,0,z);u.push(0,i*.23,1,i*.23);
  const j=i*2;if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(indices);g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshPhongMaterial({map,specular:0x282628,shininess:18}));
 mesh.receiveShadow=true;root.add(mesh);
 const posts=[];
 function post(x,y,z,w,h,d,color){posts.push([x,y,z,w,h,d,color]);}
 for(let i=-25;i<576;i+=15){
  for(const dir of [-1,1]){
   const x=centre(-i)+dir*6.27;
   post(x,.34,-i,.12,.70,.12,0xf7f0db);post(x,.54,-i,.13,.20,.13,0x2f3334);
   post(x,.55,-i,.087,.085,.15,dir<0?0xf9d765:0xd45b3d);
  }
 }
 const stops=route(from.name,to.name);
 const boards=stops.length===2?[{at:65,label:to.name},{at:400,label:to.name}]:
  stops.slice(1).map((label,i)=>({at:100+i*325/(stops.length-2),label}));
 for(const {label,at} of boards){
  const x=centre(-at)-8.3;
  for(const s of [-1,1])post(x+s*1.34,1.26,-at,.095,2.5,.095,0x788182);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=165;
  const t=canvas.getContext('2d');t.fillStyle='#125442';t.fillRect(0,0,512,165);t.strokeStyle='#eae9cf';t.lineWidth=5;t.strokeRect(7,7,498,151);
  t.fillStyle='#fff9dc';t.font='bold 55px Arial';t.fillText('↑  '+label,24,77,465);
  t.font='bold 29px Arial';t.fillStyle='#f4d668';t.fillText(label===to.name?'DESTINATION':'VIA  •  '+to.name.toUpperCase(),34,127,440);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const plane=new T.Mesh(new T.PlaneGeometry(4.4,1.42),new T.MeshLambertMaterial({map:tex,side:T.DoubleSide}));
  plane.position.set(x,2.52,-at);root.add(plane);
 }
 const markers=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),posts.length);
 posts.forEach(([x,y,z,w,h,d,col],i)=>{
  markers.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
  markers.setColorAt(i,new T.Color(col));
 });
 markers.castShadow=true;root.add(markers);
 return root;
}
