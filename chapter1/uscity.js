import * as T from './three.module.js';
import {studio,canvas,paint,rect,gradient,lettering} from './architecture.js?v=052';

const {cos,sin,PI,abs,atan2,hypot}=Math;
const signs=[-1,1],ivory=0xf1dfbd,slate=0x233440,glass=0x35677d,steel=0x7b9098,gold=0xf2ad2f;
const brick=0x993f30,iron=0x203038;
const styles={
 harbor:['#39647e','#ffbf77','#954b37','#164963','#923a30','#a6603d'],
 coast:['#339aba','#ffd19b','#f8cda4','#176568','#b45342','#ffc384'],
 metro:['#4878a8','#ffbc96','#827872','#2b455b','#b24733','#6b777d'],
 hills:['#528dac','#ffe0a7','#9b6143','#245349','#915033','#b98557'],
 desert:['#706da2','#ffad68','#d1986c','#3a445e','#9f463b','#b66950'],
 south:['#7489ae','#f6c39a','#c68966','#285344','#914133','#95826c'],
 lakes:['#455897','#efa78d','#794236','#173b57','#904b36','#b7906e']
};
const profile=p=>{
 const name=p.name,balt=name==='Baltimore',zone=balt?'harbor':p.zone;
 let seed=971;
 for(const c of name+(p.state||''))seed=(seed*33+c.charCodeAt(0))|0;
 return {name,balt,zone,seed,palette:styles[zone]||styles.metro,
  waterfront:balt||['harbor','coast','lakes'].includes(zone)||['San Francisco','Seattle','Miami','Boston','Chicago','Cleveland','Detroit','New Orleans','Pittsburgh','St. Louis'].includes(name)};
};

function surface(group,ctx,w,d,x,y,z,rx,rz,shine=0){
 const map=paint(ctx);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(rx,rz);
 const material=shine?new T.MeshPhongMaterial({map,specular:0x76919f,shininess:shine}):new T.MeshLambertMaterial({map});
 const obj=new T.Mesh(new T.PlaneGeometry(w,d),material);
 obj.position.set(x,y,z);obj.rotation.x=-PI/2;obj.receiveShadow=true;group.add(obj);
}

// The shops, offices and all the windows in both skylines share a single material.
// The flight view only needs the upper windows so we can use a much smaller atlas.
function facades(s,place,style,flight){
 const {box,rand,choose}=s,{name,balt,zone,palette}=style;
 const dim=flight?512:1536,tex=canvas(dim,dim),xyz=[],uv=[],idx=[];
 const district=place.district||name;
 const stores=balt?['PRATT ST  •  COFFEE','FELLS  BOOKS','CHESAPEAKE  MARKET','BLUE CRAB  HOUSE',
  'HARBOR  BAKERY','BALTIMORE  BIKE CO.','PIER  SIX  DINER','LIGHT ST  RECORDS']:
  [district+'  CAFÉ','VINYL  ROOM',name+'  GOODS',zone==='coast'?'COAST  SURF':zone==='desert'?'CACTUS  GRILL':'PAPER  &  INK',
   'CINEMA  '+String(place.state||''),'DELI  &  MARKET','CITY  BIKE CO.',place.code+' • COFFEE'];
 const colors=[palette[3],'#622831',palette[4],palette[3],'#a1382e','#126756','#aa5332','#293545'];
 tex.scale(dim/1600,dim/1600);
 for(let tile=flight?8:0;tile<16;tile++){
  tex.save();tex.translate(tile%4*400,(tile>>2)*400);
  if(tile<8){
   rect(tex,0,0,400,400,colors[tile]);
   for(let y of [7,80])rect(tex,5,y,390,2,'#fcd895');
   lettering(tex,stores[tile].toUpperCase(),200,45,39,371,'#fff6d7',tile%2?'bold Georgia':'bold Arial');
   for(let k=0;k<5;k++){
    const x=k*79+5;
    gradient(tex,x,91,74,302,'#846443','#161b24');
    rect(tex,x+4,110,66,7,'#ffde96');
    if(k===2){
     rect(tex,x+3,228,66,39,'#873b2a');lettering(tex,'OPEN',x+36,249,18,56,'#ffe6ae');
     rect(tex,x+8,270,5,57,'#b1a598');
    }else for(let r=0;r<3;r++){
     const y=240+55*r;
     for(let j=0;j<7;j++)rect(tex,x+4+9.8*j,y,8,-12-rand()*28,choose(['#f7b363','#b04f35','#deba79','#f6deb1','#ae986d']));
     rect(tex,x,y,74,6,'#3f2e1b');
    }
    gradient(tex,x,91,74,301,'#96c2ce52','#7197bd10');
    rect(tex,x,131,74,6,'#18242c');
   }
  }else{
   const old=tile<12;
   rect(tex,0,0,400,400,[palette[2],palette[5],'#884f3a','#d2b489','#33536b','#5e8592','#84685f','#234057'][tile-8]);
   if(!flight&&old)for(let r=0;r<80;r++)for(let k=0;k<33;k++)
    rect(tex,k*12+(r%2)*6,5*r,11,4,choose(['#60281355','#6e443233','#fff1c136','#ffd69014']));
   const cols=old?5:9,rows=old?4:8;
   for(let k=0;k<cols;k++)for(let j=0;j<rows;j++){
    const w=400/cols,h=400/rows,x=w*k+(old?17:2),y=j*h+(old?16:4),W=w-(old?34:4),H=h-(old?33:8);
    const lit=rand()<.28;
    rect(tex,x-3,y-4,W+6,H+7,'#252934');
    gradient(tex,x,y,W,H,lit?choose(['#f5d298','#f9b777','#fae7b3']):choose(['#678694','#7397ab','#4b778c']),lit?'#8b4e30':'#192639');
    if(old){
     rect(tex,x-5,y-8,W+10,6,'#deb88b');rect(tex,x-6,y+H+2,W+12,5,'#f4d5a4');
     if(rand()<.42)rect(tex,x,y,W,H*rand()*.68,'#d8cfab92');
    }
    rect(tex,x+W/2,y,2,H,'#203143');rect(tex,x,y+H*.48,W,2,'#203239');
   }
  }
  tex.restore();
 }
 function panel(x,y,z,a,w,h,tile){
  const u=cos(a)*w/2,v=-sin(a)*w/2,n=xyz.length/3;
  xyz.push(x-u,y-h/2,z-v,x+u,y-h/2,z+v,x+u,y+h/2,z+v,x-u,y+h/2,z-v);
  const l=tile%4*.25+.002,t=1-(tile>>2)*.25-.002;
  uv.push(l,t-.246,l+.246,t-.246,l+.246,t,l,t);
  idx.push(n,n+1,n+2,n,n+2,n+3);
 }
 function tower(x,z,w,d,h,tile,base=0){
  box(x,base+h/2,z,w,h,d,tile<12?brick:slate);
  const n=Math.ceil(h/(tile<12?15:23));
  for(let i=0;i<n;i++)for(const k of signs){
   const Y=base+(i+.5)*h/n;
   panel(x,Y,z+k*(d/2+.022),k<0?PI:0,w,h/n,tile);
   panel(x+k*(w/2+.022),Y,z,k*PI/2,d,h/n,tile);
  }
  box(x,base+h,z,w+.29,.21,d+.29,tile<12?ivory:steel);
 }
 function finish(group){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(idx);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const walls=new T.Mesh(geo,new T.MeshLambertMaterial({map:paint(tex),emissive:0x1b1e21}));
  walls.receiveShadow=true;group.add(walls);
 }
 return {panel,tower,finish,colors};
}

// Baltimore's historic frigate at the quay, viewed broadside from the street.
function frigate({box,cyl},x,z){
 for(let k=0;k<5;k++)box(x,.15+k*.39,z,15.3+k*1.29,.4,3.2+k*.39,k===3?ivory:iron);
 for(let k=-7;k<=7;k++)box(x+k*1.18,1.31,z+2.211,.494,.277,.093,iron);
 box(x,2.03,z,20.56,.151,4.76,0xb16a33);
 box(x-10.3,2.58,z,7.2,.16,.19,0x714423,'wood',0,-.33);
 const rope=(a,b,c,d)=>box(x+(a+c)/2,(b+d)/2,z+.6,hypot(a-c,b-d),.051,.055,iron,'plaster',0,atan2(d-b,c-a));
 for(const k of [-1,0,1]){
  const X=x+5.96*k,H=k===0?17:k<0?15.4:13.7;
  cyl(X,1+H/2,z,.244,H-2,.244,0x985022,'wood');
  for(let j=0;j<4;j++){
   const w=6.14-j*.908,Y=H-1.82-j*2.7;
   box(X,Y,z,w,.125,.155,iron);
   box(X,Y-.19,z+.098,w*.86,.31,.26,ivory,'stone');
   for(let b of signs)rope(5.96*k,Y+1.59,5.96*k+b*w*.45,Y);
  }
  for(const side of signs)rope(5.96*k,H-1,5.96*k+side*2.64,2);
 }
 rope(-13.7,3.74,-5.96,15.3);rope(-5.96,15.3,0,16.9);rope(0,16.9,5.96,13.5);rope(5.96,13.5,10,2.1);
 for(let n=0;n<7;n++)box(x+7.1,13.48-n*.17,z,2.2,.17,.06,n%2?ivory:brick);
 box(x+6.475,13.265,z+.051,.947,.62,.06,0x1a3f63);
}

function baltimore(s,tower,x,z){
 const {box,cyl,art}=s;
 frigate(s,x-2,z-13);
 // Four industrial stacks, arches and copper caps on the old power station.
 tower(x-18,z-40,24,11,8,10);
 for(const u of [-9,-3,3,9]){
  cyl(x-18+u,14,z-41,2.28,13,2.28,0x9c4930);
  for(const y of [10.8,18.99,20.4])cyl(x-18+u,y,z-41,2.49,.42,2.49,iron);
 }
 // Prismatic glass house with a cream grid and a red structural mast.
 const X=x+16,Z=z-33;
 tower(X,Z,16,12,7,12);
 const pyramid=new T.Mesh(new T.ConeGeometry(10.6,8.6,4),new T.MeshStandardMaterial({color:0x43859b,metalness:.41,roughness:.29}));
 pyramid.rotation.y=PI/4;pyramid.position.set(X,11.3,Z);s.extra.add(pyramid);
 for(const k of signs)for(const t of signs){
  const yaw=atan2(k,t);
  box(X+k*3.75,11.3,Z+t*3.75,.168,.168,13.708,ivory,'plaster',yaw,0,.681);
 }
 for(let i=0;i<5;i++)for(const k of signs){
  const w=15-i*2.7,y=7.04+i*1.547;
  box(X,y,Z+k*w/2,w,.076,.102,ivory);box(X+k*w/2,y,Z,.102,.076,w,ivory);
 }
 cyl(X-8,8.1,Z+5,.382,16,.382,brick);
 // The broad stepped crown and twin aerials of a downtown art deco tower.
 tower(x-11,z-63,12,12,20,11);
 tower(x-11,z-63,9.4,9.4,12,14,20);
 for(let i=0;i<5;i++){
  const w=8.8-i*1.4;
  box(x-11,32.5+i*.83,z-63,w,.897,w,i%2?ivory:0xb08b65);
 }
 for(const k of signs)cyl(x-11+k*.91,38,z-63,.17,5,.17,iron);
 const sign=canvas(1024,136);
 rect(sign,0,0,1024,136,'#272633');rect(sign,6,6,1012,124,'#882d29');
 lettering(sign,'B A L T I M O R E',512,74,108,976,'#fff4b7');
 art(sign,x-18,8.98,z-34.33,16,2.1);
}

function landmark(s,style,tower,x,z){
 const {name,zone}=style,{box,cyl,ball}=s;
 if(style.balt)return baltimore(s,tower,x,z);
 const Z=z-36;
 if(['Washington','Washington DC','Washington, D.C.','Austin','Denver','Sacramento','Atlanta','Nashville','Boston','Salt Lake City','Columbus','Madison','Phoenix','Oklahoma City'].includes(name)){
  const dc=name.startsWith('Washington');
  box(x,4,Z,42,8,14,ivory);box(x,8.22,Z,43,.55,14.5,ivory);
  for(let k=-10;k<=10;k++)cyl(x+k*1.88,4.2,Z+8,.716,7.96,.716,ivory);
  box(x,8.24,Z+7,41.2,.72,5.3,ivory);
  cyl(x,11.3,Z,10.5,5.6,10.5,ivory);
  for(let j=0;j<18;j++){
   const a=j*PI/9;cyl(x+5.4*cos(a),11.31,Z+5.4*sin(a),.376,5.9,.376,ivory);
  }
  ball(x,14,Z,11.77,13,11.77,dc?ivory:gold,'metal');
  cyl(x,14,Z,12,.46,12,ivory);cyl(x,20.5,Z,2,3,2,ivory);
  cyl(x,23,Z,.29,2.66,.29,gold);
  if(dc){
   box(x-16,15,Z-10,2.39,30,2.39,ivory);
   const tip=new T.Mesh(new T.ConeGeometry(1.69,3.62,4),new T.MeshLambertMaterial({color:ivory}));
   tip.position.set(x-16,31.8,Z-10);tip.rotation.y=PI/4;s.extra.add(tip);
  }
 }else if(['San Francisco','Pittsburgh','Philadelphia','Oakland','Detroit','Cincinnati','Portland','Brooklyn','Louisville','Jacksonville','Tampa','Memphis','Buffalo','New Orleans'].includes(name)){
  const c=name==='San Francisco'?0xd5492a:name==='Pittsburgh'?gold:0x45899a;
  box(x,6,Z,88,1.1,5,iron);
  for(const side of signs){
   for(const d of [-2.6,2.6])box(x+side*16,13,Z+d,.87,26,.94,c);
   for(const y of [6,13,19,24])box(x+side*16,y,Z,1,.77,6,c);
  }
  const cable=u=>abs(u)>16?25-(abs(u)-16)*.72:8+17*(u/16)**2;
  for(let i=-40;i<40;i+=2){
   const y=cable(i),end=cable(i+2);
   box(x+i+1,(y+end)/2,Z+2.5,hypot(2,end-y),.26,.28,c,'plaster',0,atan2(end-y,2));
   box(x+i,(y+6)/2,Z+2.5,.106,y-6,.111,c);
  }
 }else if(['Seattle','Las Vegas','Dallas','San Antonio','Knoxville'].includes(name)){
  cyl(x,14,Z,1.47,28,1.47,ivory);
  for(const k of signs)for(const a of signs)box(x+k*1.47,13.4,Z+a*1.47,.72,27,.62,ivory,'plaster',0,k*.107,a*.106);
  if(name==='Dallas'||name==='Knoxville')ball(x,26,Z,9,9,9,glass,'glass');
  else for(const [y,d,h,c] of [[23,5,1.4,slate],[24.4,8,1.6,ivory],[25.6,10,.8,glass],[26.5,11,.92,ivory],[27.33,7,.75,gold]])cyl(x,y,Z,d,h,d,c);
  cyl(x,30.6,Z,.247,8.7,.247,steel);
 }else if(name==='St. Louis'||name==='Saint Louis'){
  for(let j=0;j<40;j++){
   const u=j*.85-17,v=u+.85,y=29-.1*u*u,h=29-.1*v*v;
   box(x+u+.425,(y+h)/2,Z,hypot(.85,h-y),.89+abs(u)*.067,1.45,ivory,'metal',0,atan2(h-y,.85));
  }
 }else if(name==='Chicago'){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)tower(x+i*4,Z+4*j,4,4,40-8*abs(i)-7*abs(j),15);
  for(let i of signs)cyl(x+i*1.34,43.9,Z,.218,9,.218,ivory);
 }else if(name==='Los Angeles'||zone==='coast'){
  for(let k=-2;k<=2;k++){
   const h=14+15*cos(k*1.6)**2;
   cyl(x+k*10,h/2,Z,8.1,h,8.1,glass,'glass');
   for(let t=.2;t<h;t+=1.78)cyl(x+k*10,t,Z,8.55,.43,8.55,ivory);
  }
 }else{
  tower(x-9,Z,14,13,26,13);
  tower(x+7,Z,10,11,17,12);
  tower(x+7,Z,7.7,8,9,13,17);
  cyl(x+7,29,Z,.17,8,.17,steel);
  box(x-1,13,Z,8,1.81,5,steel);box(x-1,13,Z+2.524,8,1.344,.14,glass);
 }
}

function skyline(s,tower,style,x,z,flight=false){
 const {rand,box,cyl,choose,extra}=s;
 const {zone,waterfront}=style;
 if(waterfront){
  const sea=canvas(256,256);
  rect(sea,0,0,256,256,zone==='coast'?'#278a95':'#335c75');
  for(let i=0;i<3100;i++)rect(sea,rand()*256,rand()*256,1+rand()*19,rand()*1.6,choose(['#d7e7e74b','#3e618354','#e2be8e55']));
  surface(extra,sea,510,104,x,-.19,z-51,22,5,24);
  for(const k of signs)for(let j=0;j<3;j++){
   const X=x+k*(21+j*9),Z=z-9-rand()*13;
   box(X,.062,Z,4.84,.857,1.92,ivory);
   box(X,.81,Z,2.82,.823,1.704,steel);
   cyl(X,3.06,Z,.094,6.13,.094,ivory);
   for(const b of signs)box(X+b*.93,3.53,Z,.045,5.49,.045,ivory,'plaster',0,b*.357);
  }
 }
 if(zone==='hills'||zone==='desert'){
  for(let j=0;j<23;j++){
   const h=45+rand()*78,X=x+j*23-264,Z=z-138-rand()*41;
   if(flight&&abs(X)<136)continue;
   const mountain=new T.Mesh(new T.ConeGeometry(51+rand()*34,h,7),new T.MeshLambertMaterial({color:zone==='desert'?0xb76952:0x566e77,flatShading:true}));
   mountain.position.set(X,h/2-18,Z);extra.add(mountain);
  }
 }
 box(x,-.64,z-152,470,1.22,waterfront?190:306,0x7c8273);
 for(let j=0;j<3;j++)for(let i=-8;i<=8;i++){
  const X=x+i*13+rand()*3,Z=z-73-j*19+rand()*6;
  if(flight&&abs(X)<54)continue;
  if(abs(i)<=1&&j===0)continue;
  const h=(12+rand()*24)*(zone==='desert'?.74:1)+(j===2?6:0);
  tower(X,Z,8+rand()*4,9+rand()*4,h,choose([12,13,14,15]));
  box(X,h+.77,Z,4.21,1.43,4.7,steel);
 }
 landmark(s,style,tower,x,z);
}

function street(s,place,style,walls){
 const {box,cyl,ball,art,choose,rand,extra}=s,{name,balt,zone,palette}=style;
 const {panel,tower,colors}=walls;
 const pavement=canvas(768,768);
 rect(pavement,0,0,768,768,zone==='desert'?'#625953':'#444854');
 for(let i=0;i<42000;i++)rect(pavement,rand()*768,rand()*768,rand()*3,rand()*3,i%2?'#24273340':'#d4d5dc2c');
 pavement.translate(384,384);pavement.scale(768/34,768/34);
 for(let j=0;j<4;j++){
  pavement.rotate(PI/2);
  for(const k of signs){
   rect(pavement,k*.126-.05,8,.103,9,'#ebb348');
   rect(pavement,k*5.2,8,.135,9,'#e3e4df');
   rect(pavement,k*2.6,10,.139,2.3,'#e7e6df');rect(pavement,k*2.6,14.1,.139,2.3,'#e7e6df');
   rect(pavement,k*6.77,8,.11,9,'#252930');
  }
  for(let i=-6;i<=6;i++)rect(pavement,i-.241,7.07,.482,1.94,'#eeefe9');
  rect(pavement,.32,9.43,4.83,.28,'#e6e9e6');
  rect(pavement,1.41,11.14,.135,2.45,'#e9e9e5');
  for(const k of signs){
   pavement.save();pavement.translate(1.48,11.1);pavement.rotate(k*.61);
   rect(pavement,-.069,0,.138,1.12,'#e9e9e5');pavement.restore();
  }
 }
 // Tile centres at z = 0 and every 34 metres. The last block opens onto the pier.
 surface(extra,pavement,238,102,0,-.009,0,7,3,17);
 box(0,-.39,-44.5,228,.78,15,0xa9947b,'stone');
 for(let k=-23;k<=23;k++){
  cyl(k*2, .47,-51.72,.18,.93,.18,iron);
  if(k<23)box(k*2+1,.91,-51.72,2,.065,.069,iron);
 }
 const palm=['coast','desert'].includes(zone)||['New Orleans','Orlando'].includes(name);
 function tree(x,z,h){
  cyl(x,h/2,z,.282,h,.282,0x64442c,'wood');
  if(palm)for(let j=0;j<10;j++){
   const a=j*.628;
   s.place('leaf',x+sin(a)*1.11,h+.12+cos(3*a)*.4,z+cos(a)*1.11,.57,2.64,2,choose([0x184e35,0x2e6243,0x759039]),'leaf',a,0,1.43+cos(3*a)*.4);
  }else for(let j=0;j<7;j++){
   const a=j*2.4;
   ball(x+.73*sin(a),h+.72*cos(a*3),z+.71*cos(a),2.12,2.17,2.11,choose(balt?[0xc5802f,0xab5930,0x986524,0xb9933e]:[0x727941,0x688340,0x265837,0x4d7237]));
  }
 }
 for(let i=0;i<4;i++){
  const k=i%2?1:-1,t=i<2?-1:1,X=17*k,Z=17*t;
  const h=balt?9+i%2*2:8+rand()*8;
  box(X,.03,Z,20,.095,20,0xaaa49a,'stone');
  for(const n of [7,25,27]){
   box(n*k,.079,Z,.107,.018,20,ivory);box(X,.079,n*t,20,.018,.107,ivory);
  }
  for(let j=0;j<=10;j++){
   box(k*8,.08,t*(7+2*j),2,.01,.033,0x767366);
   box(k*(7+2*j),.08,t*8,.033,.01,2,0x767366);
  }
  box(X,1.9,Z,16,3.8,16,iron);
  tower(X,Z,16,16,h,balt?i%2?10:8:8+((i+abs(style.seed))%4),3.8);
  for(const y of [3.78,4.04,3.44+h,3.94+h])box(X,y,Z,16.46,.18,16.46,ivory);
  box(X,h+4.77,Z,7,1.53,3,steel);
  for(const a of [-k*PI/2,t<0?0:PI]){
   const dx=sin(a),dz=cos(a);
   const front=(u,y,out,w,H,d,c,pitch=0)=>box(X+dx*(8+out)+u*dz,y,Z+dz*(8+out)-u*dx,w,H,d,c,'plaster',a,0,pitch);
   for(const side of signs){
    const n=(i*2+(side>0?1:0)+(abs(dx)>.5?4:0))%8;
    panel(X+dx*8.054+side*3.96*dz,1.92,Z+dz*8.054-side*3.96*dx,a,7.61,3.54,n);
    for(let j=-5;j<=5;j++){
     const color=j%2?ivory:colors[n];
     front(side*3.96+j*.675,2.73,.59,.675,.094,1.18,color,.284);
     front(side*3.96+j*.675,2.49,1.146,.675,.19,.046,color);
    }
   }
   for(const u of [-7.85,0,7.85])front(u,1.93,.1,.268,3.7,.294,ivory);
   for(let j=-10;j<=10;j++)front(j*.754,h+3.61,.168,.278,.33,.276,slate);
   if(balt||zone==='south')for(const j of [-1,1]){
    const y=4.25+h*.25;
    front(j*3.4,y,.38,5.19,.113,.84,iron);
    front(j*3.4,y+.92,.78,5.2,.063,.066,iron);
    for(let n=-7;n<=7;n++)front(j*3.4+n*.36,y+.46,.78,.032,.92,.037,iron);
   }
  }
  // Signal heads, district signs and fluted lamp bases sit outside the combat lane.
  const x=k*7.39,z=t*7.46;
  cyl(x,2.793,z,.134,5.58,.134,iron);
  cyl(x,.59,z,.277,1.16,.277,iron);
  for(const y of [1.1,1.25,5.55])cyl(x,y,z,.238,.085,.238,gold);
  box(k*5.51,5.446,z,3.83,.127,.103,iron);
  box(k*3.9,4.89,z,.485,1.128,.372,gold);
  for(let j=-1;j<=1;j++){
   const lit=j===(k<0?1:-1);
   cyl(k*3.9,4.88+j*.33,z-t*.234,.279,.117,.279,lit?j===1?0xff2718:0x58ee9c:0x253333,'plaster',0,0,PI/2);
  }
  const sign=canvas(512,128);rect(sign,0,0,512,128,'#eeebe5');rect(sign,6,6,500,116,balt?'#0b534b':'#1c485b');
  const label=balt?(k<0?'PRATT ST':'LIGHT ST'):k<0?place.district||name:name;
  lettering(sign,label.toUpperCase(),256,67,80,470,'#fffde7');
  art(sign,x-k*.853,3.38,z-t*.142,2.415,.604,t<0?0:PI);
  if(balt&&t<0){
   // Quartered Maryland colours on the two street banners, clear of the signals.
   const flag=canvas(192,288);
   for(let j=0;j<4;j++){
    const u=96*(j%2),v=144*(j>>1);
    if(!j||j===3){
     for(let n=0;n<6;n++)for(let r=0;r<12;r++)rect(flag,u+n*16,v+r*12,16,12,
      ((r>n+2?1:0)+n)%2?'#161b20':'#ffc933');
    }else{
     rect(flag,u,v,96,144,'#fff7de');
     rect(flag,u,v,48,72,'#ae2130');rect(flag,u+48,v+72,48,72,'#ae2130');
     for(const b of [0,1]){
      rect(flag,u+38+b*10,v+17,10,110,b?'#ae2130':'#fff7de');
      rect(flag,u+12,v+62+b*10,72,10,b?'#ae2130':'#fff7de');
     }
    }
   }
   box(x+k*.62,5.316,z,1.34,.063,.077,iron);
   art(flag,x+k*.677,4.51,z+.08,1.055,1.57);
  }
  cyl(x,.419,z+t*1.48,.324,.752,.324,brick);
  ball(x,.83,z+t*1.48,.356,.23,.356,brick);
  cyl(x,.56,z+t*1.48,.15,.554,.15,brick,'plaster',0,PI/2);
  tree(k*7.89,t*16.83,palm?5.8:4.65);tree(k*18,t*7.87,palm?5.4:4.36);
 }
 for(const k of signs){
  for(let j=0;j<5;j++){
   tower(k*(46+j*14),18,12,16,11+rand()*23,10+j%6);
   tower(k*(46+j*14),-18,12,16,9+rand()*16,8+j%6);
   tower(k*16,44+j*13,16,11,9+rand()*24,11+j%5);
  }
  for(let j=0;j<5;j++)tree(k*(13+j*8),-40,4.9+rand()*1.8);
 }
 box(0,-.46,88,255,.81,81,0x717771);
 // A skyline-specific sky replaces the default sky only while this district is visible.
 const sky=canvas(768,384),fade=sky.createLinearGradient(0,0,0,384);
 for(const [p,c] of [[0,'#193655'],[.313,palette[0]],[.46,palette[1]],[.502,'#ffdcaa'],[1,'#785b64']])fade.addColorStop(p,c);
 rect(sky,0,0,768,384,fade);
 for(let k=0;k<177;k++)rect(sky,rand()*768,143+rand()*42,rand()*53,rand()*1.56,'#ffdeaf32');
 const dome=new T.Mesh(new T.SphereGeometry(346,36,20),new T.MeshBasicMaterial({map:paint(sky),side:T.BackSide,fog:false,depthWrite:false}));
 dome.renderOrder=-9;extra.add(dome);
}

function build(place,flight,arrival){
 const style=profile(place),s=studio(place.name+(flight?' • approach':' • '+(place.district||'downtown')),style.seed);
 s.extra=new T.Group();
 const walls=facades(s,place,style,flight);
 if(flight){
  const {rand,choose,box}=s,origin=arrival?-522:0;
  const grass=canvas(256,256);
  rect(grass,0,0,256,256,style.zone==='desert'?'#bb8865':style.zone==='coast'?'#91944d':'#788656');
  for(let j=0;j<4600;j++)rect(grass,rand()*256,rand()*256,rand()*6,rand()*4,choose(['#603c2044','#d2cf8b46','#6e683935']));
  surface(s.extra,grass,680,1120,0,-.29,-320,19,26);
  // Airport apron on its own raised strip above the bay.
  s.box(0,-.31,-318,83,.54,1118,style.zone==='desert'?0xb89b64:0x75814d,'stone');
  box(17,-.03,-269,7.9,.072,442,0x85847a);
  box(17,.021,-269,.115,.018,438,gold);
  for(let i=0;i<9;i++)box(13.3,-.017,-61-i*52,3.8,.038,5.23,0x83837b);
  for(let j=0;j<34;j++){
   const z=origin+28-j*8.57;
   box(-54,.32,z,13,.6,8.6,0x62666a);
   box(-54,.64,z,.11,.075,8.6,gold);
   box(-54+choose([-2.5,2.5]),1.31,z,1.72,1.29,3.88,choose([steel,brick,ivory,gold]));
  }
  skyline(s,walls.tower,style,89,origin-(arrival?17:116),true);
 }else{
  street(s,place,style,walls);
  skyline(s,walls.tower,style,0,-52);
 }
 const root=s.done();root.add(s.extra);walls.finish(root);return root;
}

export const uscity=place=>build(place,false,false);
export const usApproach=(place,arrival=false)=>build(place,true,arrival);
