import * as T from '../chapter1/three.module.js';
import {canvas,paint,rect,gradient,lettering,seedRandom} from '../chapter1/architecture.js';

const {sin, cos, PI, abs, min, max, hypot}=Math, tau=2*PI;
const slate=0x304457,glass=0x254459,white=0xf5edcf,orange=0xf27828,steel=0x71848a;
const themes={
 savanna:['#b09e58','#bbaa64','#b69753','#8e954e','#ae8649','#97914c','#d1ab68'],
 hills:['#789052','#859e5d','#96aa6b','#6d8747','#997249','#6e803f','#acaa67'],
 coast:['#76a25d','#b5ad68','#9aaf60','#83a35c','#b59658','#77a76b','#c8ac72'],
 desert:['#dfb576','#d8a96d','#c69562','#d99a60','#e5bf89','#e8b481','#b6a068'],
 urban:['#82946b','#738464','#91a261','#aeb275','#aa9168','#839367','#939f69']
};

// A compact, fictional district for the selected stop. Ground detail and cast
// shadows are painted once into two adjacent surfaces, never layered at depth.
export function airfield(place){
 const {name,zone,region}=place,ny=name==='New York',ke=place.country==='Kenya';
 const shore=zone==='coast'||zone==='harbor'||name==='Dubai'||ny;
 const lake=zone==='lakes',dry=zone==='desert',sav=zone==='savanna',hill=zone==='hills';
 const big=zone==='metro'||ny||name==='Nairobi'||zone==='harbor'||name==='Dubai';
 const tropics=region==='Africa'||region==='South America'||region==='Asia';
 const palette=themes[dry?'desert':shore?'coast':sav?'savanna':hill?'hills':'urban'];
 const rand=seedRandom(739861+Math.imul(place.id||0,73856093));
 const pick=a=>a[Math.floor(rand()*a.length)],range=(a,b)=>a+(b-a)*rand();
 const root=new T.Group();root.name=name+' • airfield';
 const obstacles=root.userData.obstacles=[];
 const batches=new Map(),solid=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial();
 const cube=new T.BoxGeometry(),disk=new T.CylinderGeometry(.5,.5,1,16),
  flare=new T.CylinderGeometry(.5,.34,1,16),taper=new T.CylinderGeometry(.26,.5,1,12),
  pine=new T.ConeGeometry(.5,1,5),clump=new T.IcosahedronGeometry(.5,0);
 function add(g,x,y,z,w,h,d,c,yaw=0,rz=0,rx=0,m=solid){
  const k=g.id+'-'+m.id;
  if(!batches.has(k))batches.set(k,{g,m,items:[]});
  batches.get(k).items.push([x,y,z,w,h,d,c,yaw,rz,rx]);
 }
 const box=(...a)=>add(cube,...a),cyl=(...a)=>add(disk,...a);
 const light=(x,y,z,w,h,d,color)=>add(cube,x,y,z,w,h,d,color,0,0,0,lit);
 const extent=2700,field=canvas(2048,2048),strip=canvas(768,3072);
 const left=-82,right=166,end=496,scale=field.canvas.width/(extent*2);
 field.scale(scale,scale);field.translate(extent,extent);
 strip.scale(strip.canvas.width/(right-left),strip.canvas.height/(end*2));strip.translate(-left,end);
 function line(ctx,color,width,points){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
  ctx.stroke();
 }
 function ellipse(ctx,x,z,w,d,fill){
  ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,z,w*.5,d*.5,0,0,tau);ctx.fill();
 }
 function building(x,z,w,d,h){
  obstacles.push({x,z,w,d,h});
  const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2,dx=h*.71,dz=-h*.45;
  const ctx=x>left&&x<right&&abs(z)<end?strip:field;
  ctx.fillStyle='#1e243346';ctx.beginPath();
  for(const [u,v] of [[l,s],[l,n],[l+dx,n+dz],[r+dx,n+dz],[r+dx,s+dz],[r,s]])ctx.lineTo(u,v);
  ctx.closePath();ctx.fill();
  rect(ctx,l-1,n-1,w+2,d+2,'#332d3033');
 }
 // The near pad is inset into the surrounding terrain, with an outer skirt
 // stretching the distant farmland out past the fog even at maximum altitude.
 function surface(ctx,xs,zs,uvx,uvz,omitCentre=false){
  const vertices=[],uv=[],index=[],nx=xs.length;
  for(let j=0;j<zs.length;j++)for(let i=0;i<nx;i++){
   vertices.push(xs[i],0,zs[j]);uv.push(uvx[i],1-uvz[j]);
   if(i&&j&&!(omitCentre&&i===3&&j===3)){
    const a=j*nx+i;
    index.push(a-nx-1,a-1,a,a-nx-1,a,a-nx);
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index);
  root.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:paint(ctx)})));
 }

 // Harvest parcels, field boundaries and scattered crop rows.
 rect(field,-extent,-extent,2*extent,2*extent,palette[0]);
 field.save();field.rotate(.26+rand()*.32);
 for(let z=-3900;z<3900;){
  const d=range(85,248);
  for(let x=-3900;x<3900;){
   const w=range(89,320);
   rect(field,x,z,w-3,d-3,pick(palette));
   if(rand()<.48)for(let k=4;k<w;k+=11)rect(field,x+k,z,4,d-4,'#27261513');
   x+=w;
  }
  z+=d;
 }
 field.restore();
 for(let i=0;i<4800;i++)ellipse(field,range(-2680,2680),range(-2680,2680),range(8,42),range(4,32),pick(['#47572527','#d88f4326','#f8e9bc1a']));
 // Coastal cities open onto a bay. Inland cities get a winding river or lake.
 const bank=z=>-570+sin(z*.004)*75+sin(z*.008+.7)*41;
 const width=z=>shore?3500:lake?745+175*cos(z*.004):dry?48:87+29*cos(z*.008);
 const west=z=>bank(z)-width(z);
 const wet=(x,z,margin=0)=>x<bank(z)+margin&&x>west(z)-margin;
 function water(margin,fill){
  field.beginPath();
  for(let z=-extent;z<=extent;z+=12)field.lineTo(bank(z)+margin,z);
  for(let z=extent;z>=-extent;z-=12)field.lineTo(west(z)-margin,z);
  field.closePath();field.fillStyle=fill;field.fill();
 }
 water(27,shore?'#ecd099':dry?'#a08d50':'#4f7548');
 water(12,shore?'#f8dfa8':'#73904f');
 water(0,shore?'#74cac1':'#6da096');
 water(-12,shore?'#329aa3':'#478291');
 if(shore||lake)water(-64,shore?'#257d97':'#3c7285');
 for(let i=0;i<1200;i++){
  const z=range(-2650,2650),x=bank(z)-range(20,min(1750,width(z)));
  rect(field,x,z,range(4,28),range(1,4),i%3?'#ddfff632':'#1147682a');
 }

 // Arterial roads meet the terminal and continue over the water.
 const roads=[-1190,-438,443,1160];
 for(const z of roads){
  const points=[[shore?bank(z)+5:-2670,z],[2620,z]];
  line(field,'#cdb389',24,points);line(field,'#736d65',17,points);
  line(field,'#e8c884',1.2,points);
 }
 for(const x of [-401,212,844,1490]){
  line(field,'#c9ac80',24,[[x,-2650],[x,2650]]);
  line(field,'#706b65',16,[[x,-2650],[x,2650]]);
  line(field,'#f9e4b3',1.1,[[x,-2650],[x,2650]]);
 }
 // Bake the airfield at metre scale, preserving the peripheral roads.
 strip.drawImage(field.canvas,(extent+left)*scale,(extent-end)*scale,(right-left)*scale,2*end*scale,
                 left,-end,right-left,2*end);
 const turf=dry?'#bda16e':sav?'#a2a052':shore?'#91ae62':'#86a05f';
 rect(strip,left,-429,right-left,858,turf);
 for(let x=left;x<right;x+=12)rect(strip,x,-425,6,850,'#f7e0a012');
 for(let i=0;i<6700;i++)rect(strip,range(left,right),range(-424,424),range(.25,1.8),range(.25,1.8),pick(['#ffffff13','#5f491824','#2b462417']));
 // Concrete apron, painted lead-ins and blue taxi edge lamps.
 rect(strip,40,-214,125,588,'#a39f92');
 for(let z=-214;z<374;z+=11)rect(strip,40,z,125,.23,'#373f4750');
 for(let x=41;x<166;x+=10)rect(strip,x,-214,.23,588,'#373f4750');
 rect(strip,47,-341,18,670,'#6c6d69');
 for(const z of [-340,-145,110,310]){
  line(strip,'#707170',18,[[3,z],[56,z]]);
  line(strip,'#ffd24d',.58,[[19,z],[56,z]]);
  for(const k of [-1,1])for(let x=29;x<49;x+=9)ellipse(strip,x,z+k*8,1,1,'#87f2ff');
 }
 line(strip,'#ffe062',.59,[[56,-340],[56,310]]);
 for(const z of [-175,-108,30,227]){
  line(strip,'#ffe062',.46,[[56,z],[91,z]]);
  line(strip,'#fff5cd',.37,[[86,z-13],[86,z+13]]);
 }
 // Contrasting tarmac, touchdown zones, threshold piano keys and skid rubber.
 rect(strip,-25,-392,50,784,'#8e8679');rect(strip,-22,-390,44,780,'#474f59');
 for(let x=-18;x<21;x+=6)rect(strip,x,-390,.22,780,'#26282e4d');
 for(let i=0;i<70;i++){
  const x=pick([-1,1])*range(1.5,4.3);
  rect(strip,x,range(-385,-120),range(.1,.35),range(260,527),'#1d253024');
 }
 const paintWhite='#faf4dd';
 for(const s of [-1,1]){
  strip.save();if(s===1)strip.rotate(PI);
  rect(strip,-21.3,-390,.72,780,paintWhite);
  for(let i=0;i<6;i++)for(const k of [-1,1])rect(strip,k*(2.4+i*3.15)-.94,363,1.88,23,paintWhite);
  rect(strip,-21,387,42,1.3,paintWhite);
  for(const k of [-1,1]){
   rect(strip,k*13-2.7,191,5.4,27,paintWhite);
   for(const z of [87,263])for(let i=0;i<3;i++)rect(strip,k*(10+i*2.2)-.66,z,1.32,16,paintWhite);
  }
  strip.save();strip.translate(0,345);strip.scale(1,1.55);
  lettering(strip,s<0?'36':'18',0,.4,16,19.5,paintWhite,'900 Arial');strip.restore();
  // Flush edge markers stay below both the wingtips and landing gear.
  for(let z=-384;z<=384;z+=24){
   ellipse(strip,-22.64,z,1.45,1.45,z>300?'#ffbe32':'#fff7c5');
   light(s*22.64,.04,-s*z,.78,.07,.7,z>300?0xffcc35:0xfff6c3);
  }
  strip.restore();
 }
 for(let z=-320;z<=320;z+=32)rect(strip,-.52,z-8,1.04,16,paintWhite);
 for(let j=0;j<7100;j++)rect(strip,range(-22,22),range(-390,390),range(.05,.35),range(.12,1.1),pick(['#071f2733','#f8eac720']));
 // Helipad and its north-pointing reference chevron.
 for(const [d,c] of [[36,'#dfddc7'],[35,'#454f53'],[32,'#ffd042'],[29.4,'#3e4f55']])ellipse(strip,56,310,d,d,c);
 rect(strip,49.7,302,3.2,16,paintWhite);rect(strip,59.1,302,3.2,16,paintWhite);
 rect(strip,52.7,308.45,6.6,3.1,paintWhite);
 line(strip,'#ffcc32',1,[[53,300],[56,297.9],[59,300]]);
 for(let i=0;i<16;i++)ellipse(strip,56+17.2*cos(i*PI/8),310+17.2*sin(i*PI/8),.81,.81,'#80ffbf');

 function sign(label,x,y,z,w,h,yaw=-PI/2){
  const c=canvas(768,112);
  rect(c,0,0,768,112,'#102c40');rect(c,0,0,15,112,'#ffae2b');rect(c,753,0,15,112,'#ffae2b');
  lettering(c,label,384,61,74,690,'#fff5cf','900 Arial');
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:paint(c)}));
  panel.position.set(x,y,z);panel.rotation.y=yaw;root.add(panel);
 }
 // Hangars, box-section sliding doors, sawtooth roofs and a glazed tower.
 for(const [i,z] of [227,30,-108,-175].entries()){
  const color=i%2?0x886b51:0xd8d5be;
  building(123,z,50,55,15.3);
  box(123,5.8,z,48,11.6,54,color);
  box(99,5.3,z,1,10.55,47,slate);
  for(let k=-5;k<=5;k++){
   box(98.24,5.26,z+k*4.18,.4,10.34,4.05,0x607784);
   box(97.95,8.31,z+k*4.18,.2,2.33,3.67,glass);
  }
  for(const s of [-1,1]){
   box(123,12.92,z+13.55*s,51,.52,28.3,0x4c5962,0,0,-s*.12);
   box(97.34,12.92,z+13.55*s,1,.92,28.3,orange,0,0,-s*.12);
   box(98.3,5.8,z+25.36*s,1.5,11.6,2.4,orange);
  }
  box(123,11.89,z,48,1.7,35,color);
  box(123,13.085,z,48,1.65,15,color);
  sign(i?'HANGAR  0'+(i+1):'MALTEN   •   AIR',96.6,11.62,z,24,3.51);
 }
 building(119,152,49,69,11);
 box(119,4.7,152,49,9.4,69,0xe4d6bb);
 box(94.25,5.86,152,1,4.77,66,glass);
 for(let z=120;z<187;z+=5)box(93.7,4.53,z,.41,8.98,.43,white);
 box(117,9.7,152,56,.95,72,slate);box(89,9.7,152,.38,.72,71.8,orange);
 sign(name.toUpperCase(),88.55,8.84,152,31,4.5);
 const tx=112,tz=88;
 building(tx,tz,21,21,50);
 cyl(tx,15,tz,9,30,9,0xddd5c0);
 box(tx-4.4,15,tz,.85,30,2.45,slate);
 for(const y of [4,7,27,30])cyl(tx,y,tz,9.52,1.35,9.52,orange);
 add(flare,tx,32,tz,19,4.4,19,white);
 cyl(tx,34.4,tz,21,.9,21,slate);
 add(flare,tx,37.3,tz,19,5.25,19,0x29566f);
 for(let j=0;j<12;j++){
  const a=j*PI/6;
  box(tx+8*cos(a),37.3,tz+8*sin(a),.47,6,.47,white,-a,-.46);
 }
 cyl(tx,40.26,tz,21,.92,21,white);
 cyl(tx,43.75,tz,.52,7,.52,steel);
 add(clump,tx+3.8,42.73,tz,4.6,4.6,4.6,0xefecd6);
 light(tx,47.5,tz,.95,1,.95,0xff5437);
 for(const z of [275,300,325]){
  building(122,z,24,24,11);
  cyl(122,4.83,z,22,9.66,22,0xdcd7c5);
  cyl(122,7.33,z,22.21,1.5,22.21,orange);
  cyl(122,9.94,z,22.53,.54,22.53,steel);
  cyl(122,10.67,z,3,1,3,slate);
  for(const y of [.61,5.31,9.31])cyl(122,y,z,22.17,.21,22.17,steel);
  for(const s of [-1,1])box(110.84,5.69,z-2+s*.54,.12,11.38,.12,slate);
  for(let i=0;i<22;i++)box(110.76,.33+i*.51,z-2,.13,.11,1.15,slate);
  sign('FUEL  0'+((z-275)/25+1),110.84,3.39,z+1.95,4.5,1.32);
 }
 // Windsock and the runway distance boards sit outside the clearway.
 for(const z of [220,-249]){
  building(-49,z,.55,.55,9.5);cyl(-49,4.45,z,.23,8.9,.23,white);
  for(let j=0;j<5;j++){
   const d=1.45-j*.18;
   add(disk,-48.5+j,8.86-j*.18,z,d,1.04,d,j%2?white:orange,0,1.75);
  }
  light(-49,9.66,z,.27,.33,.27,0xff5726);
 }
 for(const z of [286,-274]){
  box(-43,1.4,z,9,2.8,.3,slate);
  sign(z>0?'36   A':'18   B',-43,1.39,z+.24,8.82,2.55,0);
 }

 // Tower blocks use one window texture per aspect ratio. Roof plant and
 // parapets remain geometric, so low passes read differently from the street.
 function facade(rows){
  const c=canvas(256,rows*24);
  for(let i=0;i<rows;i++){
   gradient(c,0,24*i,256,24,'#fbebcd','#c8c1ac');
   for(let j=0;j<10;j++){
    const u=25.6*j+1,v=24*i+2;
    gradient(c,u,v,23,17,pick(['#badde4','#89aeba','#8baebe','#90adb8']),'#374c61');
    rect(c,u+10,v,1.5,17,'#182b3a');
    if(rand()<.3)rect(c,u,v,23,range(2,13),'#ffda9070');
   }
  }
  return new T.MeshLambertMaterial({map:paint(c)});
 }
 const high=facade(24),mid=facade(11),low=facade(4);
 function tower(x,z,w,d,h,c,y=0){
  add(cube,x,y+h/2,z,w,h,d,c,0,0,0,h>64?high:h>29?mid:low);
  box(x,y+h+.5,z,w+.8,1,d+.8,white);
  box(x+w*.14,y+h+1.9,z-d*.17,w*.32,2.8,d*.31,steel);
 }
 function district(x0,z0,cols,rows,top){
  const sx=59,sz=64;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const x=x0+sx*i,z=z0+sz*j;
   if(wet(x,z,48)||abs(x-212)<28||abs(x-844)<28||roads.some(v=>abs(z-v)<28))continue;
   rect(field,x-sx/2,z-sz/2,sx,sz,'#74736a');rect(field,x-25,z-27,50,54,'#b4ac90');
   if(rand()<.1){rect(field,x-22,z-22,44,44,'#709658');continue;}
   const distance=hypot((i+.5)/cols-.5,(j+.5)/rows-.5);
   const h=range(.27,1)*top*max(.13,1-distance*1.36)+9;
   const w=range(24,39),d=range(23,39);
   building(x,z,w,d,h+3);
   tower(x,z,w,d,h,pick(dry?[0xffebb3,0xded4b5,0xffcf99]:[0xffebce,0x94bac7,0xf5c898,0xd7d3bb,0x6f9db5]));
   if(h>88)for(const s of [-1,1])box(x+s*w*.46,h*.5,z,1.6,h,d+1,0xcfc5ad);
  }
 }
 district(-335,-1100,5,8,big?ny?275:147:63);
 district(132,-990,big?10:6,9,big?182:57);
 district(312,519,big?8:5,7,big?137:42);
 district(-337,614,5,5,big?97:55);
 district(920,-295,5,8,big?88:49);
 if(!shore)district(lake?-1880:-1200,-280,6,8,big?138:65);
 // Staggered outlying neighbourhoods ease the transition to farmland.
 for(const side of [-1,1])for(let j=0;j<3;j++){
  const z=side*(1280+j*78);
  line(field,'#806f5b',9,[[-380,z],[785,z]]);
  for(let i=0;i<26;i++){
   const x=-371+i*44;
   if((x>-64&&x<133)||rand()<.22||abs(x-212)<32)continue;
   const h=range(7,29),d=range(14,28),w=range(15,31),p=z+side*range(23,44);
   add(cube,x,h/2,p,w,h,d,pick([0xdab18d,0xf9efe1,0x9bb7ad,0xcac294]),0,0,0,low);
   building(x,p,w,d,h+1);
   box(x,h+.45,p,w+1,.9,d+1,pick([0xc46239,0xa78866,0xd1b988,steel]));
  }
 }
 // Recognizable regional silhouettes, intentionally compressed for flight.
 const x=-181,z=-541;
 if(name==='Nairobi'||name==='Tatu City'){
  building(x,z,44,44,117);
  cyl(x,48,z,35,96,35,0x433d37);
  for(let i=0;i<26;i++)cyl(x,2+i*3.63,z,36.6,1.51,36.6,0xb77449);
  for(let i=0;i<22;i++){
   const a=tau*i/22;
   box(x+17.52*cos(a),47,z+17.52*sin(a),1.1,94,1.1,0xd69565,-a);
  }
  cyl(x-19,53,z,11,106,11,0xbc855f);
  add(flare,x,97,z,43,8.7,43,0xc3845b);
  cyl(x,103,z,40,4,40,glass);cyl(x,106,z,44,2,44,0xddae7e);
  cyl(x,110,z,30,6,30,0xb77747);cyl(x,114.8,z,50,2.5,50,0xd9c59b);
  // The ribbed conical amphitheatre beside the round convention tower.
  building(x+57,z,57,57,30);
  cyl(x+57,6,z,54,12,54,0xab784d);
  add(taper,x+57,20,z,58,17,58,0xcea46d);
  for(let i=0;i<16;i++){
   const a=tau*i/16;
   box(x+57+22*cos(a),20,z+22*sin(a),1.8,23,1.8,0x8e5d43,-a,.7);
  }
 }else if(ny||name==='Chicago'){
  building(x,z,58,61,310);
  tower(x,z,58,61,101,0xf0dac0);tower(x,z,44,49,132,0xffecd2,101);
  for(let i=0;i<4;i++)box(x,238+i*10,z,39-i*7,10,39-i*7,0xefdfbd);
  cyl(x,290,z,4,36,4,steel);light(x,309,z,2,2,2,0xff5f41);
 }else if(name==='Dubai'){
  building(x,z,53,53,371);
  for(let i=0;i<11;i++){
   const d=53-i*4.45;
   tower(x+i*1.6,z,d,d,30,0xb0d9dc,30*i);
  }
  cyl(x+16,350,z,2.5,42,2.5,steel);
 }else if(name==='Paris'||name==='Tokyo'){
  const c=name==='Paris'?0x6e4936:0xef583a;
  building(x,z,82,82,227);
  for(const s of [-1,1])for(const t of [-1,1]){
   box(x+s*25,42,z+t*25,11,92,11,c,0,s*.27,-t*.27);
   box(x+s*8,137,z+t*8,6,112,6,c,0,s*.096,-t*.096);
  }
  for(const [h,w] of [[54,61],[90,36],[189,15]])box(x,h,z,w,7,w,c);
  cyl(x,210,z,3,35,3,c);
 }else if(name==='Cairo'){
  for(let i=0;i<3;i++){
   const d=150-i*19,h=d*.64,u=1190+i*190;
   add(new T.ConeGeometry(.707,1,4),u,h/2,-640,d,h,d,0xe7ac64,PI/4);
   building(u,-640,d,d,h);
  }
 }
 // Port and lakeside traffic gives a sense of scale over open water.
 if(shore||lake){
  for(let j=0;j<6;j++){
   const z=j*57-194,px=bank(z);
   box(px-25,.65,z,113,1.5,18,0x9a9381);
   for(let n=0;n<6;n++)box(px-n*12,2.9,z,10,3.02,8,pick([0xce6a35,0x42838a,0x324769,white]));
  }
  for(let j=0;j<26;j++){
   const z=range(-1600,1500),u=bank(z)-range(162,shore?1120:510);
   if(!wet(u,z,-35))continue;
   const l=range(10,46),w=l*.28;
   box(u,1.22,z,w,3,l,white);box(u,3.58,z+.16*l,.76*w,2.3,l*.42,slate);
   cyl(u,7.83,z,.33,10.2,.33,white);
   for(const s of [-1,1])line(field,'#d2f7ec98',1.9,[[u+s*w*.4,z+l*.27],[u+s*w*1.45,z+l*1.5]]);
  }
 }
 // Tree clusters frame the field. Clear the entire runway and helipad lanes.
 const greens=dry?[0x7a833d,0xa09b4e]:sav?[0x566829,0x677b3a,0x3b612e]:[0x326440,0x507b33,0x638b41,0x48774c];
 function tree(x,z,h,near=false){
  if((x>-45&&x<100)||wet(x,z,16))return;
  const c=pick(greens);
  const ctx=near?strip:field;
  ellipse(ctx,x+.5*h,z-.32*h,1.17*h,.76*h,'#1a2f264c');
  if(near||h>13)box(x,.38*h,z,h*.089,.8*h,h*.089,0x5e432d);
  if(sav||(tropics&&!shore)){
   add(clump,x,h*.86,z,h*1.5,h*.52,h*1.24,c);
   if(near)for(const s of [-1,1]){
    box(x+s*.19*h,.65*h,z,.5,h*.57,.6,0x4f3828,0,-s*.79);
    add(clump,x+s*.41*h,h*.87,z,h*.91,h*.46,h*.93,pick(greens));
   }
  }else if(hill&&!tropics){
   add(pine,x,.61*h,z,h*.74,h*.98,h*.74,c);
  }else if(near&&shore){
   for(let j=0;j<7;j++){
    const a=j*tau/7;
    add(clump,x+.31*h*cos(a),h*.8,z+.31*h*sin(a),h*.78,h*.14,h*.25,c,-a,range(-.44,.36));
   }
  }else add(clump,x,h*.64,z,h,h*.96,h,c);
 }
 for(let i=0;i<52;i++){
  const z=range(-402,396);
  if(abs(z-220)>24&&abs(z+249)>23&&abs(z-286)>17&&abs(z+274)>19)tree(range(-77,-55),z,range(5,12),true);
 }
 const wooded=(x,z)=>!(x>-410&&x<1100&&abs(z)<1040)
   &&!roads.some(r=>abs(r-z)<19)&&![-401,212,844,1490].some(r=>abs(r-x)<19)
   &&!(x<-790&&abs(z)<300);
 for(let j=0;j<(dry?35:134);j++){
  const x=range(-2050,2100),z=range(-2090,2180);
  for(let i=0;i<14;i++){
   const a=x+range(-115,115),b=z+range(-77,77);
   if(wooded(a,b))tree(a,b,range(14,33));
  }
 }
 for(let i=0;i<137;i++){
  const x=pick([range(-345,-105),range(240,810)]),z=range(-382,385);
  tree(x,z,range(14,22));
 }
 // Staggered ridgeline beyond the playable circle. The 3D bevel changes
 // silhouette as the pilot circles, with a snow line in the highlands.
 const vertices=[],colors=[];
 function face(a,b,c,shade){
  vertices.push(...a,...b,...c);
  const t=new T.Color(shade);for(let j=0;j<3;j++)colors.push(t.r,t.g,t.b);
 }
 const rocks=dry?[0xbd7d4d,0xb5794f,0xda9f67]:sav?[0x6d7545,0x737a54,0x686c47]:[0x4f6d64,0x56695f,0x65765c];
 for(let i=0;i<42;i++){
  const a=i*tau/42,r=range(2650,2840),x=r*cos(a),z=r*sin(a);
  if(shore&&x<-400)continue;
  const h=range(128,hill||ke?644:dry?364:435),peak=[x+range(-90,90),h,z+range(-126,126)];
  const ring=[],ice=[],slope=[];
  const cap=range(.08,.33);
  for(let j=0;j<10;j++){
   const b=j*tau/10,rr=range(465,625);
   ring.push([x+rr*cos(b),-12,z+rr*sin(b)]);
   const t=range(.79,1.25)*cap;
   ice.push([peak[0]+rr*cos(b)*t,h*(1-t*.76),peak[2]+rr*sin(b)*t]);
   const reach=range(.55,.72);
   slope.push([x+rr*cos(b)*reach,h*range(.27,.52),z+rr*sin(b)*reach]);
  }
  for(let j=0;j<10;j++){
   const k=(j+1)%10,c=pick(rocks);
   face(ring[j],ring[k],slope[k],c);face(ring[j],slope[k],slope[j],c);
   face(slope[j],slope[k],ice[k],c);face(slope[j],ice[k],ice[j],c);
   face(ice[j],ice[k],peak,h>527?0xf4efdf:c);
  }
 }
 const ridge=new T.BufferGeometry();
 ridge.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 ridge.setAttribute('color',new T.Float32BufferAttribute(colors,3));ridge.computeVertexNormals();
 root.add(new T.Mesh(ridge,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 const border=[-7100,-extent,left,right,extent,7100],sides=[-7100,-extent,-end,end,extent,7100];
 const coords=v=>min(1,max(0,.5+v/(2*extent)));
 surface(field,border,sides,border.map(coords),sides.map(coords),true);
 surface(strip,[left,right],[-end,end],[0,1],[0,1]);
 const matrix=new T.Object3D(),tint=new T.Color();
 for(const {g,m,items} of batches.values()){
  const mesh=new T.InstancedMesh(g,m,items.length);
  items.forEach(([x,y,z,w,h,d,c,yaw,rz,rx],i)=>{
   matrix.position.set(x,y,z);matrix.rotation.set(rx,yaw,rz,'YXZ');
   matrix.scale.set(w,h,d);matrix.updateMatrix();
   mesh.setMatrixAt(i,matrix.matrix);mesh.setColorAt(i,tint.set(c));
  });
  mesh.computeBoundingSphere();root.add(mesh);
 }
 return root;
}
