import * as T from './three.module.js';
import {studio,canvas,paint,rect,gradient,lettering} from './architecture.js';

const iron=0x23313c,steel=0x738087,cream=0xd9c9ae,black=0x1b2027,gold=0xe9a125;
const {PI,cos,sin}=Math,signs=[-1,1];

// Shopfronts and tower windows share one facade atlas for the whole district.
export function manhattan(){
 const {box,cyl,ball,place,art,rand,choose,done}=studio('Manhattan • Fifth Avenue',30591);
 const atlas=canvas(2048,2048),positions=[],uv=[],index=[];
 const shops=['FIFTH AVE  •  DELI','MIDTOWN BAGELS','NEW YORK PIZZA','EMPIRE COFFEE',
  'MANHATTAN NEWS','W 34  MARKET','PARK AVENUE BOOKS','BROADWAY DINER'];
 const awnings=['#18634e','#183345','#a23728','#3d242a','#273954','#9a602a','#284c4d','#792431'];
 for(let i=0;i<16;i++){
  atlas.save();atlas.translate(i%4*512,(i>>2)*512);
  const bg=i<8?awnings[i]:['#936050','#6c423b','#b6a28b','#d5bda1','#475d6a','#677b83','#354958','#697073'][i-8];
  rect(atlas,0,0,512,512,bg);
  if(i<8){
   for(let col=0;col<6;col++){
    const x=col*85+4;
    gradient(atlas,x,123,79,382,'#735238','#17262c');
    rect(atlas,x+5,165,67,6,'#fce4b4');
    if(col===3){
     rect(atlas,x+26,221,6,167,'#a59983');rect(atlas,x+6,264,66,51,'#b63928');
     lettering(atlas,'OPEN',x+40,290,21,61,'#ffebbc');
    }else for(let row=0;row<4;row++){
     const h=280+row*59;
     for(let k=0;k<7;k++){
      const t=rand()*31+14;
      rect(atlas,x+4+k*10,h-t,8,t,choose(['#ad583b','#d7b261','#be9163','#bdcab4','#653637']));
     }
     rect(atlas,x,h,79,7,'#272228');
    }
    gradient(atlas,x,121,79,386,'#5b8aa06e','#48647312');
   }
   rect(atlas,4,9,504,4,'#ffe8b1');rect(atlas,4,109,504,3,'#ffe8b1');
   lettering(atlas,shops[i],256,62,53,485,'#fff1ce',i%2?'bold Georgia':'bold Arial');
  }else{
   const masonry=i<12;
   if(i<10)for(let y=0;y<512;y+=5)for(let x=-7;x<512;x+=14)
     rect(atlas,x+(y%2)*7,y,13,4,choose(['#d3917124','#4a292282','#712c1e33']));
   const cols=masonry?6:10,rows=masonry?6:9;
   for(let j=0;j<cols;j++)for(let k=0;k<rows;k++){
    const w=512/cols,h=512/rows,p=masonry?16:2,q=masonry?13:4;
    const x=w*j+p,y=h*k+q,W=w-2*p,H=h-2*q;
    rect(atlas,x-3,y-3,W+6,H+6,'#2d3138');
    const lit=rand()<.27;
    gradient(atlas,x,y,W,H,lit?choose(['#fac67c','#ffdbae','#d79b67']):choose(['#7893a3','#496575','#98a7ad']),
      lit?'#8c5831':'#152935');
    for(let n=0;n<3;n++)rect(atlas,x+W*.33*n,y+rand()*H*.42+H*.57,W*.33,H*.21,'#27323952');
    rect(atlas,x+W/2,y,2,H,'#222d38');rect(atlas,x,y+H*.41,W,3,'#222d38');
    if(masonry){
     rect(atlas,x-6,y+H+3,W+12,4,'#cfbaa0');
     rect(atlas,x-3,y-5,W+7,3,'#e2cda8');
     if(rand()<.17)rect(atlas,x+2,y+H-9,W*.48,9,'#c6c0b4');
    }
   }
  }
  atlas.restore();
 }
 function panel(x,y,z,a,w,h,id){
  const X=cos(a)*w*.5,Z=-sin(a)*w*.5,n=positions.length/3;
  positions.push(x-X,y-h/2,z-Z,x+X,y-h/2,z+Z,x+X,y+h/2,z+Z,x-X,y+h/2,z-Z);
  const u=id%4*.25+.001,v=1-(id>>2)*.25-.001;
  uv.push(u,v-.248,u+.248,v-.248,u+.248,v,u,v);
  index.push(n,n+1,n+2,n,n+2,n+3);
 }
 function tower(x,z,w,d,base,h,id){
  box(x,base+h/2,z,w,h,d,0x596875);
  const count=Math.ceil(h/23);
  for(let j=0;j<count;j++)for(const s of signs){
   const H=h/count,Y=base+(j+.5)*H;
   panel(x,Y,z+s*(d/2+.017),s>0?0:PI,w,H,id);
   panel(x+s*(w/2+.017),Y,z,s*PI/2,d,H,id);
  }
  box(x,base+h,z,w+.33,.24,d+.33,id<12?cream:iron);
 }
 // Layer the cross streets with brick walk-ups and glass office towers.
 let id=0;
 for(const s of signs)for(const t of signs){
  const X=17*s,Z=17*t,H=18+3*(id%3);
  box(X,1.95,Z,16,3.9,16,iron);
  tower(X,Z,16,16,3.9,H,8+id);
  for(const n of [3.76,4.16,H+3.49])box(X,n,Z,16.48,.2,16.48,cream);
  for(const angle of [-s*PI/2,t>0?PI:0]){
   const a=sin(angle),b=cos(angle);
   const facade=(u,y,p,w,h,d,c,m='plaster',roll=0,tilt=0)=>
    box(X+(8+p)*a+u*b,y,Z+(8+p)*b-u*a,w,h,d,c,m,angle,roll,tilt);
   for(const k of signs){
    const shop=(id*2+(k>0?1:0)+(a?0:3))%8;
    panel(X+8.047*a+k*3.96*b,1.891,Z+8.047*b-k*3.96*a,angle,7.66,3.48,shop);
    if(shop%2===0)for(let stripe=-5;stripe<=5;stripe++)
      facade(k*3.96+stripe*.673,2.61,.593,.678,.093,1.176,stripe%2?cream:awnings[shop],'plaster',0,.273);
    else facade(k*3.96,2.827,.399,7.56,.078,.906,iron);
   }
   for(const x of [-7.87,0,7.87])facade(x,1.86,.138,.229,3.72,.303,cream);
   // Stacked cast-iron fire escapes, alternating stair flights and guardrails.
   if(a)for(let j=0;j<5;j++){
    const y=4.27+j*H/6,u=t*s*2.55;
    facade(u,y,.54,5.45,.111,1.09,iron,'metal');
    facade(u,y+.945,1.037,5.45,.068,.068,iron,'metal');
    for(let n=-8;n<=8;n++)facade(u+n*.329,y+.493,1.04,.032,.932,.035,iron);
    const r=j%2?1:-1;
    for(let k=0;k<12;k++)facade(u+r*(k-5.5)*.25,y+k*H/72,.619,.261,.058,.594,iron);
    facade(u,y+H/12+.688,.947,Math.hypot(3,H/6),.058,.051,iron,'metal',r*Math.atan2(H/6,3));
   }
  }
  cyl(X,H+5.993,Z,2.94,2.97,2.94,0x775344,'wood');
  for(const y of [4.9,5.98,7.24])cyl(X,H+y,Z,3.03,.108,3.03,iron);
  for(let i=0;i<6;i++)cyl(X,H+7.59+i*.135,Z,3.18-i*.5,.144,3.18-i*.5,iron);
  id++;
 }
 for(const s of signs)for(const t of signs){
  for(let k=0;k<5;k++){
   tower(s*(16+rand()*3),t*(48+k*18),13,16,0,19+rand()*38,12+(k+1)%4);
   tower(s*(48+k*18),t*(16+rand()*3),16,13,0,16+rand()*26,8+(k*3)%8);
   tower(s*(39+12*k),t*(45+k*9),19,17,0,26+rand()*42,12+k%4);
  }
 }
 // Art Deco stepped crown and illuminated observation mast at the vanishing point.
 for(const [y,w,h] of [[0,15,7],[7,10.4,4],[11,7.9,9],[20,6.33,1.5],[21.5,4.77,1.82],[23.32,3.5,1.18]]){
  const X=1.29,z=-102;
  box(X,y+h/2,z,w,h,w,0xe2c594);
  box(X,y+h,z,w+.16,.11,w+.16,cream);
  for(let i=-4;i<=4;i++){
   box(X+w*i*.103,y+h/2,z-w/2-.042,w*.052,h-.12,.092,y>=20?0xffdf99:0x484962,y>=20?'glow':'glass');
  }
 }
 for(const [y,d,h] of [[25.34,1.88,1.69],[26.9,.876,1.6],[29,.232,2.66]])
   cyl(1.29,y,-102,d,h,d,0xd4c8b9,'metal');
 ball(1.29,30.38,-102,.26,.29,.26,0xff4727,'glow');

 // Concrete slabs stop at the same 7 m kerbs used by the movement model.
 for(const s of signs)for(const t of signs){
  box(s*17,.025,t*17,20,.1,20,0xb1aaa1,'stone');
  for(let j=0;j<=10;j++){
   box(s*8,.076,t*(7+j*2),2,.005,.023,0x736d66);
   box(s*(7+j*2),.076,t*8,.023,.005,2,0x736d66);
  }
  box(s*7.086,.084,t*17,.167,.026,19.99,cream);
  box(s*17,.084,t*7.086,19.99,.026,.167,cream);
  const x=s*7.39,z=t*7.64;
  cyl(x,2.76,z,.141,5.52,.141,steel,'metal');
  cyl(x,.463,z,.283,.896,.283,iron,'metal');
  box(s*5.05,5.393,z,4.72,.097,.112,steel,'metal');
  for(const p of [3.14,6.65]){
   const xx=s*p;
   box(xx,4.854,z,.431,1.037,.378,gold);
   box(xx,4.854,z-t*.198,.329,.976,.042,black);
   for(const k of [-1,0,1]){
    const y=4.854+k*.302,lit=k===(s<0?1:-1);
    cyl(xx,y,z-t*.239,.239,.066,.239,lit?(k>0?0xff2717:0x3cfbaa):0x333238,'plaster',0,0,PI/2);
    box(xx,y+.131,z-t*.295,.288,.039,.176,iron);
   }
  }
  const street=canvas(512,144);
  rect(street,0,0,512,144,'#eaede0');rect(street,5,5,502,134,'#106849');
  lettering(street,s<0?'5 AV':'W 34 ST',256,77,101,465,'#fffdee');
  art(street,x-s*.63,3.433,z-t*.095,1.888,.513,t<0?0:PI);
  // Red fire hydrants and green park bins at the corner.
  cyl(x,.399,z+t*1.578,.346,.655,.346,0xa62d23);
  ball(x,.711,z+t*1.578,.38,.226,.38,0xce3920);
  cyl(x,.505,z+t*1.578,.136,.514,.136,0xbd3724,'plaster',0,PI/2);
  cyl(x+s*2.43,.514,z,.57,.86,.57,0x24423c,'metal');
  cyl(x+s*2.43,.928,z,.603,.082,.603,iron,'metal');
 }
 // Small fleet of yellow cabs with checker stripe, roof light and wheel hubs.
 function taxi(x,z,a){
  const X=(u,v)=>x+u*cos(a)+v*sin(a),Z=(u,v)=>z-u*sin(a)+v*cos(a);
  const part=(u,y,v,w,h,d,c,m='plaster')=>box(X(u,v),y,Z(u,v),w,h,d,c,m,a);
  const yellow=0xffb208;
  part(0,.532,0,1.823,.532,4.505,yellow);
  part(0,.817,0,1.766,.173,4.343,yellow);
  part(0,1.116,.128,1.579,.468,2.466,0x233d4d,'glass');
  part(0,1.398,.128,1.653,.099,2.441,yellow);
  part(0,1.538,.101,.698,.216,.274,cream,'glow');
  for(const s of signs){
   part(0,.395,s*2.261,1.759,.126,.107,iron);
   part(s*.796,1.114,.106,.069,.446,.115,yellow);
   part(s*.915,.754,.091,.012,.108,1.883,iron);
   for(let j=-8;j<=8;j++)part(s*.924,.754+(j%2?.026:-.026),j*.111,.013,.052,.107,cream);
   part(s*.58,.724,-2.265,.447,.166,.051,0xffeaab,'glow');
   part(s*.62,.717,2.259,.413,.179,.047,0xc5261b);
   for(const v of [-1.424,1.424]){
    cyl(X(s*.832,v),.338,Z(s*.832,v),.67,.218,.67,black,'plaster',a,PI/2);
    cyl(X(s*.956,v),.338,Z(s*.956,v),.392,.029,.392,steel,'metal',a,PI/2);
   }
  }
  part(0,.622,-2.265,.683,.287,.047,iron);
  part(0,.635,2.27,.454,.136,.034,gold);
 }
 taxi(-5.79,-16,PI);taxi(5.73,-23,0);taxi(17.1,5.798,-PI/2);taxi(-24.11,-5.78,PI/2);
 const group=done();
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);geo.computeVertexNormals();
 const walls=new T.Mesh(geo,new T.MeshLambertMaterial({map:paint(atlas),emissive:0x252628}));
 walls.receiveShadow=true;group.add(walls);

 const road=canvas(1024,1024);
 rect(road,0,0,1024,1024,'#454651');
 for(let i=0;i<95000;i++)rect(road,rand()*1024,rand()*1024,rand()*3,rand()*3,rand()<.5?'#10121b43':'#aca8982d');
 road.translate(512,512);road.scale(1024/34,1024/34);
 const stripe=(x,z,w,d,col)=>rect(road,x-w/2,z-d/2,w,d,col);
 for(let i=0;i<4;i++){
  road.rotate(PI/2);
  for(const s of signs){
   stripe(s*.116,12.929,.094,8.148,'#eeb946');
   stripe(s*5.19,12.9,.119,8.2,'#d8dad8');
   for(let j=0;j<2;j++)stripe(s*2.681,10.531+j*4.06,.116,2.302,'#deded8');
   stripe(s*6.83,14,.301,6,'#343643');
  }
  for(let k=-6;k<=6;k++)stripe(k,7.901,.497,1.935,'#e3e1da');
  stripe(2.716,9.23,5.217,.29,'#e8e5da');
  stripe(1.34,12.4,.142,2.32,'#e8e5da');
  for(const s of signs){road.save();road.translate(1.34,11.23);road.rotate(s*.594);stripe(0,.46,.136,1.014,'#e8e5da');road.restore();}
  for(const r of [.389,.348,.298]){
   road.beginPath();road.arc(-3.51,11.156,r,0,PI*2);road.fillStyle=r===.348?'#666468':'#30333b';road.fill();
  }
 }
 const map=paint(road);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(7,7);
 const ground=new T.Mesh(new T.PlaneGeometry(238,238),new T.MeshPhongMaterial({map,specular:0x332d2c,shininess:25}));
 ground.rotation.x=-PI/2;ground.position.y=-.008;ground.receiveShadow=true;group.add(ground);
 const sky=canvas(1024,512),fade=sky.createLinearGradient(0,0,0,512);
 for(const [t,c] of [[0,'#223b6c'],[.284,'#52749a'],[.406,'#8aa6c5'],[.46,'#ffc58c'],[.505,'#f4a06a'],[1,'#795e62']])fade.addColorStop(t,c);
 rect(sky,0,0,1024,512,fade);
 for(let i=0;i<230;i++)rect(sky,rand()*1024,201+rand()*46,rand()*61,rand()*1.6,'#ffdca92f');
 const dome=new T.Mesh(new T.SphereGeometry(236,48,32),new T.MeshBasicMaterial({map:paint(sky),side:T.BackSide,fog:false,depthWrite:false}));
 dome.renderOrder=-9;group.add(dome);
 return group;
}
