import * as THREE from './three.module.js';

// All artwork, building layouts and trees are generated once, from fixed seeds.
export function makeCity(scene){
 const blocks=[], lots=[-51,-17,17,51], batches=new Map(), pi=Math.PI;
 let seed=53436;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 const choose=a=>a[Math.floor(rand()*a.length)];
 const {sin,cos}=Math, iron=0x313b3d, cream=0xd1bd99;
 const cube=new THREE.BoxGeometry(), pole=new THREE.CylinderGeometry(.5,.5,1,7),
   disk=new THREE.CylinderGeometry(.5,.5,1,40), flare=new THREE.CylinderGeometry(.5,.36,1,40),
   branch=new THREE.CylinderGeometry(.23,.5,1,6), bush=new THREE.IcosahedronGeometry(.5,0),
   foliage=new THREE.PlaneGeometry(), shadow=new THREE.CircleGeometry(.5,10).rotateX(-pi/2);
 const stone=new THREE.MeshLambertMaterial(), shadeMat=new THREE.MeshBasicMaterial({
   color:0x1a1720,opacity:.23,transparent:true,depthWrite:false
 });
 const cell=n=>Math.max(0,Math.min(3,Math.floor((n+68)/34)));
 function add(g,x,y,z,w,h,d,c,ry=0,rz=0,rx=0){
   let sector=0;
   const far=Math.max(Math.abs(x),Math.abs(z))>75;
   if(g===cube)sector=far?16:cell(x)+4*cell(z);
   else if(g===foliage||g===branch||g===pole)sector=far?4:Number(x>0)+2*Number(z>0);
   const key=g.id*32+sector;
   if(!batches.has(key))batches.set(key,{shape:g,rows:[],far});
   batches.get(key).rows.push([x,y,z,w,h,d,c,ry,rz,rx]);
 }
 const box=(...args)=>add(cube,...args);
 const shade=(x,z,w,d)=>add(shadow,x,.083,z,w,1,d,0xffffff);
 function commit(){
   const item=new THREE.Object3D(),pigment=new THREE.Color();
   for(const {shape,rows,far} of batches.values()){
     const dark=shape===shadow;
     const mesh=new THREE.InstancedMesh(shape,dark?shadeMat:shape===foliage?leaves:stone,rows.length);
     for(let i=0;i<rows.length;i++){
       const [x,y,z,w,h,d,c,ry,rz,rx]=rows[i];
       item.position.set(x,y,z);item.scale.set(w,h,d);item.rotation.set(rx,ry,rz,'YXZ');
       item.updateMatrix();mesh.setMatrixAt(i,item.matrix);
       if(!dark)mesh.setColorAt(i,pigment.set(c));
     }
     mesh.castShadow=!far&&!dark&&shape!==bush;
     mesh.receiveShadow=!dark;
     mesh.computeBoundingBox();
     mesh.boundingSphere=mesh.boundingBox.getBoundingSphere(new THREE.Sphere());
     scene.add(mesh);
   }
 }
 function surface(w,h){
   const image=document.createElement('canvas');image.width=w;image.height=h;
   return image.getContext('2d');
 }
 function texture(ctx){
   const tex=new THREE.CanvasTexture(ctx.canvas);tex.colorSpace=THREE.SRGBColorSpace;
   tex.anisotropy=4;return tex;
 }
 // One mesh for the façades, one for all painted signs. Frames project out from these surfaces.
 function atlas(ctx,illuminated=false){
   const pos=[],uv=[],idx=[],W=ctx.canvas.width,H=ctx.canvas.height;
   function panel(x,y,z,w,h,angle,tx,ty,tw,th){
     const l=(tx+2)/W,r=(tx+tw-2)/W,t=1-(ty+2)/H,b=1-(ty+th-2)/H;
     const ax=cos(angle)*w/2,az=-sin(angle)*w/2,n=pos.length/3;
     pos.push(x-ax,y-h/2,z-az,x+ax,y-h/2,z+az,x+ax,y+h/2,z+az,x-ax,y+h/2,z-az);
     uv.push(l,b,r,b,r,t,l,t);idx.push(n,n+1,n+2,n,n+2,n+3);
   }
   function finish(){
     const g=new THREE.BufferGeometry();
     g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
     g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
     const map=texture(ctx),mat=new THREE.MeshLambertMaterial({map});
     if(illuminated){mat.emissiveMap=map;mat.emissive.setScalar(.24);}
     const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;scene.add(mesh);
   }
   return {panel,finish};
 }
 function rect(c,x,y,w,h,colour){c.fillStyle=colour;c.fillRect(x,y,w,h);}
 function grad(c,x,y,w,h,a,b,vertical=true){
   const g=c.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
   g.addColorStop(0,a);g.addColorStop(1,b);rect(c,x,y,w,h,g);
 }
 function type(c,str,x,y,max,font,colour='#f7ecd2'){
   c.fillStyle=colour;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,max);
 }
 const signs=surface(2048,1024),lettering=atlas(signs,true),labels=new Map();
 function sign(x,y,z,w,h,angle,str,bg,fg='#fff1d5'){
   const key=str+bg;let i=labels.get(key);
   if(i===undefined){
     i=labels.size;labels.set(key,i);
     signs.save();signs.translate(i%4*512,(i>>2)*80);
     rect(signs,0,0,512,80,bg);
     grad(signs,0,0,512,80,'#ffffff15','#100c1425');
     const style=i%4;
     if(style<2){
       rect(signs,8,6,496,2,fg);rect(signs,8,72,496,2,fg);
     }else{
       rect(signs,9,10,8,60,fg);rect(signs,495,10,8,60,fg);
     }
     const font=['900 51px Arial','italic bold 53px Georgia','bold 54px Arial','bold 50px Georgia'][style];
     type(signs,str,258,45,455,font,'#0a191f80');
     type(signs,str,256,42,455,font,fg);
     signs.restore();
   }
   lettering.panel(x,y,z,w,h,angle,i%4*512,(i>>2)*80,512,80);
 }
 const petrol=['#12534d','#89342a','#153849','#994e28','#52415c','#36604a'];
 const shops=['SOKO LA JIJI','KARIBU CAFE','UHURU PRINT','CITY TAILORS','KAZI MOTORS',
   'NAIROBI NEWS','VITABU','SIMU CENTRE','SAFARI HOTEL','MAMA MBOGA','HARAKA TAXI',
   'EASTLANDS','JUA KALI','AFYA CHEMIST','KILIMO FRUITS','SAVANNA TOURS',
   'ZURI TEXTILES','KENYA COFFEE','KIBANDA','BIASHARA','NYAMA CHOMA','JAMBO RADIO',
   'RIFT VALLEY TEA','SOKO FRESH','KIBOKO BOOKS','MJI BANK'];
 const walls=surface(2048,2048),facades=atlas(walls);
 const palette=['#c5b69d','#9c5b3f','#c7bfad','#7d8783','#ba976d','#567378'];
 // Each 16 metre floor has six bays. Model recesses, blinds and building reflections at texture resolution.
 function office(i){
   const style=i>>1,glass=style===5,brick=style===1;
   walls.save();walls.translate(i%2*1024,style*208);
   rect(walls,0,0,1024,208,palette[style]);
   if(brick){
     for(let r=0;r<31;r++)for(let j=-1;j<47;j++){
       rect(walls,j*23+r%2*11,r*7,21.4,5.7,choose(['#77382b74','#f0aa6836','#993d2a73','#6d352b33']));
     }
   }else{
     for(let j=0;j<25;j++)rect(walls,j*42,0,1,208,'#462b241f');
     for(let j=0;j<5;j++)rect(walls,0,j*46,1024,1,'#462b241f');
   }
   for(let j=0;j<6;j++){
     const center=92+j*168,w=[139,110,128,157,124,164][style],h=[129,146,130,134,117,193][style];
     const x=center-w/2,y=99-h/2;
     const shade=choose(['#648489','#85a3a7','#849497','#adb9ad','#4e757f']);
     rect(walls,x-4,y-4,w+8,h+8,'#5a5045');
     grad(walls,x,y,w,h,'#36464a','#0d1d25');
     grad(walls,x+6,y+6,w-12,h-11,shade,choose(['#213843','#234c59','#373936','#23444c']));
     if(rand()>.71){
       const a=y+12+rand()*36;
       rect(walls,x+6,a,w-12,h-a+y-5,choose(['#e8c89a33','#fbaf6b8f','#231e1f80']));
       for(let l=a;l<y+h-6;l+=6)rect(walls,x+5,l,w-10,2,'#3b261e40');
     }
     for(let k=0;k<4;k++){
       const roof=y+h*(.26+rand()*.48),sx=x+6+k*(w-12)/4;
       rect(walls,sx,roof,(w-12)/4,h+y-roof-6,'#0b25354d');
       for(let row=roof+5;row<y+h-10;row+=11)rect(walls,sx+2,row,(w-12)/4-4,3,'#cedac619');
     }
     grad(walls,x+5,y+4,w-10,h*.51,'#071b25ad','#13282800');
     rect(walls,x+6,y+7,w*.21,h-14,'#dacda21c');
     for(let k=1;k<3;k++){
       rect(walls,x+w*k/3-2,y,5,h,'#243236');rect(walls,x+w*k/3-2,y,1.7,h,'#b8b7a7');
     }
     rect(walls,x,y+h*.25,w,5,'#1b272a');rect(walls,x,y+h*.25,w,1,'#e2cab2');
     rect(walls,x-5,y+h+4,w+10,5,'#eee2ce');
     grad(walls,x-4,y+h+9,w+8,14,'#261f1a6a','#20130800');
   }
   for(let j=0;j<90;j++)grad(walls,rand()*1024,6,1+rand()*4,15+rand()*120,'#251d1725','#28211700');
   for(let j=0;j<3000;j++)rect(walls,rand()*1024,rand()*208,1.5,1.7,j%2?'#17181a14':'#fffbdf12');
   grad(walls,0,0,1024,glass?16:38,'#151312a4','#171b1a00');
   walls.restore();
 }
 function shopWindow(i){
   walls.save();walls.translate(i%4*512,1248+(i>>2)*200);
   rect(walls,0,0,512,200,'#191f20');
   const hue=choose(['#b79764','#ab693f','#afc2c1','#8d866d']);
   for(let s=0;s<4;s++){
     const x=s*127+5;
     grad(walls,x,4,120,192,hue,'#111c21');
     rect(walls,x,4,120,192,'#11181bbb');
     rect(walls,x+14,25,87,3,'#feefba');
     rect(walls,x+16,29,81,6,'#d487473d');
     if(s!==1){
       for(let row=0;row<4;row++){
         const y=76+row*28;
         for(let k=0;k<11;k++){
           const h=7+rand()*15;
           rect(walls,x+6+k*10,y-h,5+rand()*3,h,choose(['#7d4738','#ba9055','#a09c86','#354843','#557779','#bf7441']));
         }
         rect(walls,x,y,120,4,'#28251d');
       }
     }else{
       rect(walls,x+8,67,48,27,'#f7ddb7');type(walls,i%2?'OPEN':'KARIBU',x+32,82,42,'bold 11px Arial','#a72720');
       rect(walls,x+99,91,5,45,'#c8b899');
     }
     grad(walls,x,25,120,137,'#617c837a','#15262c66');
     rect(walls,x,45,120,4,'#202b31');
     rect(walls,x+75,7,21,183,'#9bdadc12');
     if(s===3){
       rect(walls,x+6,64,57,93,'#e1ca9c');rect(walls,x+10,69,49,53,petrol[i%6]);
       type(walls,['CHAI','SIMU','FRESH','KAHAWA'][i%4],x+35,94,45,'bold 17px Arial');
       for(let r=0;r<5;r++)rect(walls,x+10,128+5*r,44,2,'#86724c');
     }
     rect(walls,x-3,0,2,200,'#5e6865');
   }
   grad(walls,0,0,512,78,'#0b0b0cc9','#11181b00');
   grad(walls,0,152,512,48,'#11181b00','#131b22af');
   walls.restore();
 }
 for(let i=0;i<12;i++){office(i);shopWindow(i);}
 // Dappled leaf sprites are spread across crossing planes, with irregular crown silhouettes.
 const canopy=surface(512,512);
 for(let i=0;i<59;i++){
   const a=2.4*i,r=Math.sqrt(rand())*172;
   const x=256+cos(a)*r,y=256+sin(a)*r;
   const light=162-y*.21+rand()*52;
   for(let j=0;j<164;j++){
     const t=rand()*pi*2,d=Math.sqrt(rand())*68;
     const X=x+cos(t)*d,Y=y+sin(t)*d;
     const k=Math.min(255,light+(rand()-.55)*86-d*.42+Math.max(0,y-Y)*.9);
     canopy.fillStyle='rgb('+k+','+k+','+k+')';
     canopy.beginPath();canopy.ellipse(X,Y,4+rand()*8,2+rand()*6,t,0,pi*2);canopy.fill();
   }
 }
 const leaves=new THREE.MeshLambertMaterial({map:texture(canopy),alphaTest:.47,side:THREE.DoubleSide});
 function acacia(x,z,size){
   const H=3.43*size;
   add(branch,x,H*.47,z,.36*size,H,.345*size,0x5a4234,0,-.077);
   const purple=rand()<.23;
   const leaf=purple?[0x4d5947,0x85689c,0xcc99e1,0xb484dd]:
     choose([[0x32583a,0x558244,0xa0bc54,0xb3bf6d],[0x30523f,0x62925a,0x96bf63,0x9ab455],
       [0x354739,0x607749,0x8da464,0xb3b25e]]);
   for(let j=0;j<5;j++){
     const a=j*2.39996+size;
     const rad=j===0?0:1.27+rand()*.48;
     const y=H+size*(j===0?1.45:rand()*.99+.36);
     const tx=x+cos(a)*rad*size,tz=z+sin(a)*rad*size;
     const Y=H*.61,ry=Math.atan2(tx-x,tz-z),len=Math.hypot(rad*size,y-Y);
     add(branch,(x+tx)/2,(Y+y)/2,(z+tz)/2,.14,len,.14,0x543d31,ry,0,Math.asin(rad*size/len));
     const w=(3.4+rand()*.69)*size, h=(2.1+rand()*.6)*size;
     for(let k=0;k<3;k++){
       add(foliage,tx,y+(k-1)*h*.117,tz,w,h,1,k===0?leaf[0]:leaf[k+(j%2)],a+pi*k/3,
         rand()*.47-.235,(k-1)*.64);
     }
   }
   shade(x,z,1.15,.87);
 }
 // Banner with Maasai shield and crossed spears.
 const f=surface(96,176);
 rect(f,0,0,96,176,'#f8eee0');
 for(let j=0;j<3;j++)rect(f,0,j*62,96,52,['#171b1f','#a32022','#10603d'][j]);
 for(const s of [-1,1]){
   f.strokeStyle='#fff5d5';f.lineWidth=3;f.beginPath();f.moveTo(48+s*27,35);f.lineTo(48-s*27,141);f.stroke();
 }
 for(const [c,w,h] of [['#191a1b',21,50],['#ae2828',14,49],['#f2e3cb',3,43]]){
   f.fillStyle=c;f.beginPath();f.ellipse(48,88,w,h,0,0,2*pi);f.fill();
 }
 signs.drawImage(f.canvas,0,816);
 function lamp(x,z,s){
   const color=0x434d4c;
   add(pole,x,2.72,z,.098,5.3,.098,color);
   add(pole,x,.42,z,.23,.8,.23,color);
   add(pole,x,.86,z,.18,.13,.18,0x958974);
   add(pole,x+s*.56,5.56,z,.087,1.28,.085,color,0,-s*1.18);
   box(x+s*1.43,5.78,z,.95,.15,.34,color);
   box(x+s*1.48,5.69,z,.79,.055,.29,0xffeed1);
   for(const y of [3.42,5.14])box(x+s*.39,y,z,.84,.037,.047,color);
   for(const a of [0,pi])lettering.panel(x+s*.39,4.28,z,.78,1.72,a,0,816,96,176);
 }
 function front(x,z,ang,stories,style,variant){
   const nx=sin(ang),nz=cos(ang);
   const X=(u,d)=>x+(8+d)*nx+u*nz,Z=(u,d)=>z+(8+d)*nz-u*nx;
   function local(u,y,d,w,h,t,c,tilt=0){
     box(X(u,d),y,Z(u,d),w,h,t,c,ang,0,tilt);
   }
   function label(u,y,d,w,h,str,bg){sign(X(u,d),y,Z(u,d),w,h,ang,str,bg);}
   for(let j=0;j<stories;j++){
     const y=5.445+3.15*j;
     facades.panel(X(0,.012),y,Z(0,.012),16,3.15,ang,(j%2)*1024,style*208,1024,208);
     local(0,y+1.53,.122,16,.112,style===3?.84:.34,style===5?iron:cream);
     if(style===0||style===2||style===4){
       local(0,y-1.12,.053,16,.11,.195,style===4?0x6d563b:0x9b9182);
       if(j%2===0){
         const a=((variant+j)%6-2.5)*2.62;
         local(a,y-.87,.26,.89,.55,.48,0xb4aa93);
         for(let k=0;k<5;k++)local(a-.105,y-.716-.078*k,.515,.52,.037,.04,0x645f50);
       }
     }
     if(style===1&&j%2===0){
       const a=variant%2?3.9:-3.9;
       local(a,y-1.18,.6,7.9,.19,1.25,0xbaa791);
       local(a,y-.36,1.18,7.9,.071,.055,iron);
       for(let k=-6;k<=6;k++)local(a+k*.64,y-.72,1.18,.04,.80,.045,iron);
       local(a,y-.86,1.18,7.8,.31,.042,0x636358);
     }
   }
   for(let k=-3;k<=3;k++){
     if(style===0||style===3||Math.abs(k)===3) local(k*2.615,3.87+1.575*stories,.1,
       style===3?.17:.24,stories*3.15,.35,style===5?iron:cream);
   }
   local(0,3.85,.37,16,.16,.85,cream);
   local(0,.18,.09,15.9,.25,.21,0x544e49);
   for(const j of [-7.88,0,7.88])local(j,1.68,.21,.26,3.35,.42,cream);
   for(const s of [-1,1]){
     const garage=x===17&&z===17&&nx<-.9&&s===-1;
     const market=x===-17&&z===17&&nx>.9&&s===1;
     const id=(variant+(s<0?0:1))%shops.length,mid=s*3.98;
     const name=garage?"TONY'S GARAGE":market?'CITY MARKET':shops[id];
     const color=garage?'#842e21':market?'#174d3c':petrol[id%petrol.length];
     const tile=id%12;
     facades.panel(X(mid,.038),1.54,Z(mid,.038),7.92,2.87,ang,tile%4*512,1248+(tile>>2)*200,512,200);
     local(mid,3.395,.17,7.93,.89,.38,iron);
     label(mid,3.395,.37,7.79,.83,name,color);
     if(garage){
       local(mid,1.47,.36,6.95,2.8,.2,iron);
       for(let j=0;j<16;j++)local(mid,.25+j*.165,.48,6.74,.146,.06,0x667372);
     }else if(market||id%3===0){
       for(let j=0;j<9;j++){
         const material=j%2?0xd6ba91:color;
         local(mid+(j-4)*.831,2.725,.78,.834,.055,1.49,material,.275);
         local(mid+(j-4)*.831,2.404,1.49,.831,.211,.047,material);
       }
       if(market||id===12||id===21){
         for(let j=-2;j<=2;j++){
           const dx=mid+j*1.27;
           local(dx,.423,.73,1.16,.68,.66,0x734127);
           local(dx,.75,.75,1.19,.19,.74,0xad6f45);
           local(dx,.277,.75,1.19,.062,.74,0xa56535);
           for(let k=-2;k<=2;k++){
             const u=dx+k*.213,d=.9+rand()*.075;
             add(bush,X(u,d),.88+rand()*.078,Z(u,d),.23,.22,.3,
               [0xeb9817,0x9fa546,0xbd482d,0xffbb46,0x659745][j+2],ang);
           }
         }
       }
     }else if(id%3===1){
       local(mid,2.925,.64,7.81,.135,1.32,iron);
       local(mid,2.832,.89,5.9,.034,.06,0xf4d89d);
     }
   }
 }
 let id=0;
 for(const x of lots)for(const z of lots){
   const near=Math.abs(x)===17&&Math.abs(z)===17;
   const stories=near?(z>0?2:x<0?3:4):(2+Math.floor(rand()*5));
   const height=3.87+stories*3.15;
   const style=near?(z>0?x<0?4:0:x<0?1:2):(id*5+2)%6;
   const facade=palette[style];
   blocks.push({x,z,w:16,d:16});
   box(x,height/2,z,16,height,16,facade);
   box(x,height,z,16.46,.31,16.46,cream);
   box(x,height+.28,z,15.86,.33,15.86,facade);
   box(x,height+.9,z,7,1.8,5,facade);
   box(x,height+1.82,z,7.38,.23,5.38,cream);
   add(pole,x+4,height+1.38,z+3,2.15,2.16,2.15,iron);
   add(pole,x+4,height+2.49,z+3,2.28,.19,2.28,0x586b6a);
   if(id%3===0){
     add(pole,x-3,height+3.65,z,.084,4.21,.084,iron);
     box(x-3,height+5.58,z,1.76,.086,.082,iron);
   }
   for(let side=0;side<4;side++)front(x,z,side*pi/2,stories,style,(id*7+side*5)%shops.length);
   const s=x<0?1:-1;
   acacia(x+s*9.1,z+7.7,1.04+rand()*.25);
   acacia(x-s*9.09,z-7.8,.9+rand()*.25);
   acacia(x+s*9.22,z-8.41,.83+rand()*.25);
   lamp(x+s*9.73,z-2.4,s);lamp(x-s*9.73,z+3.1,-s);
   // Litter bins and hydrants along the curb.
   const X=x-s*9.53,Z=z-3.74;
   add(pole,X,.56,Z,.50,.95,.5,0x24594c);
   add(pole,X,1.03,Z,.55,.14,.55,iron);
   add(pole,X,.84,Z,.515,.052,.515,0xc9b379);
   shade(X,Z,.97,.89);
   for(let k=0;k<3;k++){
     const u=x+(k-1)*1.66,v=z+s*9.68;
     add(pole,u,.454,v,.117,.76,.117,iron);add(pole,u,.74,v,.128,.093,.128,0xf0c353);
   }
   id++;
 }
  // Signs above the canopy orient the player on the return journey.
  function rooftop(x,y,z,name,color){
    for(const offset of [-3.7,3.7])box(x+offset,y-.76,z,.14,2.08,.24,iron);
    box(x,y,z,10.2,1.97,.38,iron);
    sign(x,y,z+.21,9.95,1.82,0,name,color);
  }
  rooftop(-14.86,15.04,-9.52,'NAIROBI  •  CBD','#10605c');
  rooftop(14.4,12.03,24.57,"TONY'S GARAGE",'#973022');
  rooftop(-14.4,12.03,24.57,'CITY MARKET','#15655b');
  // KICC-inspired terracotta tower, circular rooftop and low plenary hall.
  const tx=5.5,tz=-98;
  function tower(shape,x,y,z,w,h,d,c,a=0,roll=0){
    const k=.76;
    add(shape,tx+k*(x-tx),k*y,tz+k*(z-tz),k*w,k*h,k*d,c,a,roll);
  }
  function ring(y,d,h,c){tower(disk,tx,y,tz,d,h,d,c);}
  ring(17.18,8.53,34.36,0xa85b37);
  for(let j=0;j<24;j++){
    const y=1.52+j*1.35;
    ring(y,8.62,.62,0x34505a);
    ring(y+.43,8.85,.22,0xd78146);
  }
  for(let j=0;j<24;j++){
    const a=2*pi*j/24;
    tower(cube,tx+4.32*Math.sin(a),17,tz+4.32*Math.cos(a),.16,33.84,.21,0xd98c52,a);
  }
  tower(cube,tx+3.42,17.61,tz+.5,2.65,35.22,3.46,0xbc7244);
  ring(33.78,9.29,.86,0xe09a64);
  ring(34.65,8.14,1.08,0x573c33);
  tower(flare,tx,35.87,tz,13.2,2.13,13.2,0xbf7346);
  ring(37.08,13.28,.37,0xe7ac71);
  ring(37.78,12.91,1.07,0x295064);
  ring(38.49,14.03,.52,0xd68550);
  ring(38.84,14.38,.19,0xf2bd7e);
  for(let j=0;j<25;j++){
    const a=2*pi*j/25;
    tower(cube,tx+6.47*Math.sin(a),37.72,tz+6.47*Math.cos(a),.13,1.16,.15,0xe9b06f,a);
  }
  tower(pole,tx-3,40.73,tz,.11,3.96,.11,iron);
  for(let j=0;j<3;j++)tower(cube,tx-2.05,42.46-j*.33,tz,1.9,.32,.09,[0x22282f,0xbb422d,0x278553][j]);
  tower(disk,tx-13,2.46,tz,12,4.92,12,0xc17b4b);
  tower(flare,tx-13,6.17,tz,16,3.08,16,0xe5a56b);
  tower(disk,tx-13,7.83,tz,16.45,.29,16.45,0xf1c581);
  tower(flare,tx-13,8.82,tz,13.27,1.91,13.27,0xd69c79,0,pi);
 // Broken skyline of textured office buildings; the northwest plaza stays open around the tower.
 for(let side=0;side<4;side++){
   const a=side*pi/2,nx=sin(a),nz=cos(a);
   for(let j=-7;j<=7;j++){
     if(side===2&&Math.abs(j)<2)continue;
     const radius=99+rand()*14;
     const x=nx*radius+nz*j*13,z=nz*radius-nx*j*13;
     const floors=3+Math.floor(rand()*9),h=floors*2.97;
     const color=choose([0x919b99,0x9f8e7d,0x838d99,0xc3a27a,0x718481]);
     box(x,h/2,z,11.7,h,12.3,color,a);
     box(x,h,z,12.03,.46,12.5,iron,a);
     for(let k=0;k<floors;k++)facades.panel(x-6.17*nx,1.48+k*2.97,z-6.17*nz,
       11.7,2.97,a+pi,(k%2)*1024,208*(Math.abs(j)%2?5:3),1024,208);
     if(j%2)box(x,h+.9,z,6.2,1.8,5.5,color);
   }
   for(let j=-7;j<=7;j++){
     const x=nx*83+nz*j*11,z=nz*83-nx*j*11;
     add(foliage,x,1.65,z,15,6,1,choose([0x61814d,0x739749,0x638566]),a);
     add(foliage,x+nx*2,2.1,z+nz*2,14,6,1,0x61864b,a+.34);
     if(j%2===0)acacia(x,z,.93+rand()*.45);
   }
 }
 // Curving overhead telephone wires in one draw, no extra shadow pass.
 const wires=[];
 for(const x of [-41.55,-7.45,26.47,60.58]){
   for(const z of [-50,-16,18,52]){
     add(pole,x,3.52,z,.154,7,.154,0x665035);
     box(x,6.79,z,1.36,.107,.119,0x433728);
     for(const sign of [-1,1]){
       const u=x+sign*.54;
       add(pole,u,6.93,z,.115,.22,.115,0x53443e);
       if(z===52)continue;
       const point=t=>[u,7.04-(sign===1?.92:1.2)*sin(t*pi),z+t*34];
       for(let j=0;j<10;j++)wires.push(...point(j*.1),...point((j+1)*.1));
     }
   }
 }
 const line=new THREE.BufferGeometry();
 line.setAttribute('position',new THREE.Float32BufferAttribute(wires,3));
 scene.add(new THREE.LineSegments(line,new THREE.LineBasicMaterial({color:0x332e2a,opacity:.59,transparent:true})));
 // Green enamel street boards and compact traffic signals on the curb.
 for(let u=0;u<4;u++)for(let v=0;v<4;v++){
   const x=lots[u],z=lots[v];
   for(const s of [-1,1]){
     const l=x+s*9.52,b=z+s*9.49;
     add(pole,l,1.98,b,.125,3.83,.125,iron);
     const dir=s===1?0:pi;
     box(l,3.45,b,.46,1.2,.35,0x252b2c);
     for(let k=0;k<3;k++){
       const on=k===((u+v)%2)*2;
       add(pole,l,3.82-k*.37,b+s*.183,.271,.068,.271,
         !on?0x343638:k===0?0xff4935:0x36f384,0,0,pi/2);
       box(l,3.98-k*.37,b+s*.24,.339,.043,.23,iron);
     }
     box(l-s*1.03,2.61,b,2.41,.42,.105,0x1e443f);
     sign(l-s*1.03,2.61,b+s*.059,2.33,.393,dir,
       ['MOI AVENUE','KOINANGE ST','CITY HALL WAY','KENYATTA AVE'][v],'#165843');
   }
 }
 lettering.finish();facades.finish();commit();
 return {blocks};
}
