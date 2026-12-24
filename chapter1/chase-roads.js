import * as T from './three.module.js';
import {studio,canvas,paint,rect,gradient,lettering} from './architecture.js?v=053';

const {sin,cos,PI,abs,atan2,hypot,min,max}=Math;
const sides=[-1,1],ivory=0xf1dfbc,metal=0x425569,iron=0x323f4b,rust=0xb24d32,stone=0xb4a58c;
const biomes={
 savanna:[0xad8143,0xd0ac60,0x896044,0x655345,0x667331],
 coast:[0xcdb378,0xe0c894,0x6d8548,0x575e50,0x55803a],
 harbor:[0x909882,0x919781,0x646d61,0x535b58,0x6a763f],
 desert:[0xce9f71,0xefc88a,0xb46d4e,0x865037,0x70803f],
 metro:[0x838662,0x988e66,0x626961,0x3f555a,0x687039],
 lakes:[0x708048,0x838b58,0x4b655a,0x314c52,0x526b3a],
 hills:[0x80934c,0x859948,0x566d50,0x44505d,0x34593f],
 south:[0x808745,0x9d964f,0x506a40,0x395748,0x387143]
};

function profile(p){
 const name=p.name||'Road patrol',zone=biomes[p.zone]?p.zone:'metro';
 let seed=121;
 for(const letter of name+(p.state||p.country||''))seed=(seed*31+letter.charCodeAt(0))|0;
 const water=['harbor','lakes','coast'].includes(zone)||/^(London|New York|Sydney|Rio de Janeiro|Cape Town|Toronto|Baltimore|Dubai|Singapore|San Francisco|Vancouver|Chicago|Seattle|Miami|Istanbul)$/.test(name);
 const palms=zone==='coast'||/^(Los Angeles|Dubai|Miami|Las Vegas|Mumbai|Cairo|Sydney|San Diego|Rio de Janeiro|Singapore|Mombasa|Lagos|Honolulu)$/.test(name);
 return {zone,name,seed,water,palms,colors:biomes[zone],region:p.region,state:p.sub?p.sub+' · '+p.country:p.state||p.country||p.region||'HIGHWAY'};
}

// Textured flat surfaces, with a local UV repeat that keeps lane lengths constant.
function pave(s,c,x,y,z,w,d,across=1,along=1){
 // Group every repeated road surface by canvas. Negative U mirrors turn arrows.
 if(!s.surfaces.has(c))s.surfaces.set(c,{xyz:[],uv:[],indices:[]});
 const {xyz,uv,indices}=s.surfaces.get(c),n=xyz.length/3;
 const l=x-w/2,r=x+w/2,a=z+d/2,b=z-d/2;
 xyz.push(l,y,a,r,y,a,r,y,b,l,y,b);
 uv.push(0,0,across,0,across,along,0,along);
 indices.push(n,n+1,n+2,n,n+2,n+3);
}
function finishPaving(s){
 for(const [c,{xyz,uv,indices}] of s.surfaces){
  const tex=paint(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:tex}));
  mesh.receiveShadow=true;s.extra.add(mesh);
 }
}
function path(c,fill,...pts){
 c.fillStyle=fill;c.beginPath();c.moveTo(...pts[0]);for(const pair of pts.slice(1))c.lineTo(...pair);c.closePath();c.fill();
}
function road(s){
 const {rand,choose}=s;
 function flecks(c,n){
  for(let i=0;i<n;i++)rect(c,rand()*c.canvas.width,rand()*c.canvas.height,rand()*2.8,rand()*3.1,
    choose(['#1418204a','#e8e0c02d','#55494a30']));
 }
 const asphalt=canvas(768,768);rect(asphalt,0,0,768,768,'#474953');
 for(let lane=0;lane<4;lane++){
  const cx=96+192*lane;
  for(const k of sides){
   for(let j=0;j<15;j++)rect(asphalt,cx+k*39-25+j,0,50-j*2,768,'#1d1b2005');
   rect(asphalt,cx+k*40+rand()*22-11,0,1+rand()*4,768,'#23232b28');
  }
  rect(asphalt,lane*192+4,0,1,768,'#242c367d');
 }
 for(const side of sides){
  const x=384+side*191.5;
  for(let j=0;j<3;j++){
   rect(asphalt,x-4,256*j+38,8,98,'#ebe8d6');
   rect(asphalt,x-2,256*j+157,4,6,'#fff6dd');
  }
  rect(asphalt,384+side*6-3,0,6,768,'#ffb731');
  rect(asphalt,384+side*374-5,0,10,768,'#fff2d7');
  for(let i=0;i<32;i++)rect(asphalt,384+side*365-3,24*i,6,11,'#21233091');
 }
 flecks(asphalt,44000);
 pave(s,asphalt,0,0,-240,14,1152,1,48);
 const verge=canvas(256,512);rect(verge,0,0,256,512,'#867462');
 for(let i=0;i<5;i++)rect(verge,0,rand()*512,256,2,'#47383966');
 flecks(verge,9700);
 // The bay is intentionally a continuous pull-off on either shoulder. The end
 // hatching and contrasting border remain visible from a roof or chase camera.
 const bay=canvas(384,1024);
 rect(bay,0,0,384,1024,'#216867');
 for(const sign of sides){
  rect(bay,192+sign*182-7,0,14,1024,'#ffbf36');
  rect(bay,192+sign*169-2,0,4,1024,'#f7e8c8');
  for(let i=0;i<16;i++){
   rect(bay,192+sign*182-7,i*64+2,14,32,'#372e2b');
   rect(bay,192+sign*155-3,i*64+22,6,34,'#9fe2c7');
  }
 }
 for(const y of [100,194,735,829]){
  path(bay,'#b1ded0',[61,y+44],[192,y-8],[323,y+44],[323,y+77],[192,y+25],[61,y+77]);
 }
 lettering(bay,'PULL',192,391,107,255,'#f3efdb');
 lettering(bay,'OVER',192,514,104,255,'#f3efdb');
 rect(bay,65,599,252,24,'#ffbd37');flecks(bay,21700);
 const faded=canvas(256,256);
 rect(faded,0,0,256,256,'#635d57');
 for(let j=-1;j<=2;j++){
  const y=j*128;path(faded,'#d89b32',[0,y],[0,y+33],[256,y+161],[256,y+128]);
 }
 flecks(faded,5300);
 for(const sign of sides){
  pave(s,verge,sign*10,0,49,6,574,1,42);
  pave(s,verge,sign*10,0,-645,6,342,1,26);
  pave(s,verge,sign*10,0,-262,6,48,1,4);
  pave(s,verge,sign*10,0,-459,6,30,1,3);
  pave(s,bay,sign*10,0,-365,6,130,1,8);
  for(const z of [-293,-437])pave(s,faded,sign*10,0,z,6,14,1,3);
 }
 // Thin approach arrows point toward both parking bays, away from the carriageway.
 const a=canvas(256,256);rect(a,0,0,256,256,'#454854');
 path(a,'#ffca4f',[34,207],[139,102],[73,102],[73,57],[213,57],[213,197],[168,197],[168,131],[63,236]);
 flecks(a,4600);
 for(const sign of sides)for(const z of [-275,-297,-323,-385]){
  pave(s,a,4.95*sign,.015,z,2.6,4.2,sign);
 }
}

// One vertex-colour batch covers all terrain, sail cloth, trusses and foliage.
function polygons(root){
 const xyz=[],rgb=[],indices=[];
 function panel(color,...pts){
  const k=xyz.length/3,c=new T.Color(color);
  for(const p of pts){xyz.push(...p);rgb.push(c.r,c.g,c.b);}
  for(let i=1;i<pts.length-1;i++)indices.push(k,k+i,k+i+1);
 }
 function commit(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(indices);
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh);
 }
 return {panel,commit};
}
function tinted(col,f){return new T.Color(col).multiplyScalar(f);}
function hills(s,p){
 const {rand,panel}=s,[soil,field,ridge,peak]=p.colors;
 const cape=p.name==='Cape Town',rio=p.name==='Rio de Janeiro',fuji=p.name==='Tokyo';
 for(const side of sides){
  const wet=side===1&&p.water;
  const section=[0,13,16.5,25,37,61,89,130,166,203,244,312,412];
  let prev;
  for(let j=0;j<=105;j++){
   const z=260-j*10;
   const row=section.map((x,i)=>{
    const X=(x+(i>3?rand()*7:0))*side;
    if(i<4)return [X,-.056,z];
    if(wet&&x<203)return [X,-1.4,z];
    const t=max(0,min(1,(x-74)/140));
    let y=(31+sin(z*.026+x*.043)*13+cos(z*.057+x*.023)*8+rand()*9)*t;
    if(p.zone==='hills')y*=1.9;
    if(p.zone==='desert')y*=1.4;
    if(cape)y+=t*68*min(1,max(0,(x-91)*.047))*min(1,max(0,(206-abs(z+290))*.021));
    if(rio)y+=t*96*Math.pow(max(0,cos((z+220)*.037)),.43);
    if(fuji&&side===-1)y+=124*max(0,1-hypot(x-204,z+358)*.008);
    return [X,y-.14,z];
   });
   if(j)for(let i=1;i<section.length;i++){
    const x=section[i],base=x<16?soil:x<80?field:x<144?ridge:peak;
    const c=fuji&&row[i][1]>93?0xf3ebe5:base;
    const factor=x<25?.91+rand()*.08:.81+rand()*.27;
    panel(tinted(c,factor),prev[i-1],row[i-1],row[i],prev[i]);
   }
   prev=row;
  }
 }
 // Fade the horizon through a broken ridgeline, keeping the road flat nearby.
 for(let i=-11;i<=11;i++){
  const x=34*i,y=24+rand()*51;
  panel(tinted(peak,.92+rand()*.2),[x-47,-1,-697],[x,y,-719],[x+51,-1,-697]);
 }
}
function water(s,p){
 const {rand,panel,box,cyl,choose}=s;
 const c=canvas(256,256);
 rect(c,0,0,256,256,p.zone==='coast'?'#2e8495':'#376579');
 for(let i=0;i<3500;i++)rect(c,rand()*256,rand()*256,rand()*18,rand()*1.6,choose(['#dfecf350','#0c355b44','#ffcf9a48']));
 pave(s,c,116,-.24,-250,185,1040,11,62);
 box(23.8,.15,-230,.61,.89,1030,0xb8ac96,'stone');
 for(let j=0;j<14;j++){
  const x=37+rand()*21,z=56-46*j,sail=rand()>.2;
  box(x,.1,z,2.38,.91,6.88,choose([ivory,ivory,0x914c36,0x395676]));
  box(x,.82,z+.43,1.82,.63,3.6,ivory);box(x,1.19,z+.43,1.56,.29,2.8,glassColor);
  if(sail){
   cyl(x,4.97,z,.101,9.89,.101,ivory);
   panel(0xfff0d4,[x,1.57,z-.22],[x,9.8,z],[x-.74,1.61,z-3.73]);
   panel(0xdca475,[x,2.07,z+.19],[x,7.65,z],[x+.42,1.71,z+3.01]);
  }
 }
 const towerColor=p.name==='San Francisco'?0xab452e:p.name==='Sydney'?iron:0x67798a;
 const X=77;
 // The bridge runs parallel to the route across the water. All spans clear the pursuit.
 box(X,7,-231,7.6,.76,525,towerColor);
 for(const sign of sides)box(X+sign*3.6,7.9,-231,.17,1.3,525,stone);
 for(let z=10;z>=-491;z-=80)box(X,3.1,z,5.7,7.2,2.14,stone);
 for(const Z of [-104,-361]){
  for(const k of sides){
   const z=Z+k*58;
   box(X,3.56,z,14.4,8.12,5.3,stone);
   if(p.name==='Sydney')continue;
   for(const b of sides)box(X+b*4.48,20,z,1.45,41.4,1.7,towerColor);
   for(const y of [16,30,38])box(X,y,z,9.8,1.3,1.46,towerColor);
   if(p.name==='London')for(const b of sides)roof(s,X+b*4.48,40.7,z,2.8,2.85,5,0x275a6c);
  }
  for(const b of sides)for(let j=-12;j<12;j++){
   const a=58*j/12,d=58*(j+1)/12;
   const curve=r=>p.name==='Sydney'?9+30*(1-(r/58)**2):10+28*(r/58)**2;
   const y=curve(a),w=curve(d),wide=p.name==='Sydney';
   box(X+b*4.36,(y+w)/2,Z+(a+d)/2,wide?.75:.23,wide?1.7:.23,hypot(w-y,d-a)+.11,towerColor,'plaster',0,0,-atan2(w-y,d-a));
   box(X+b*4.36,(y+7)/2,Z+a,.11,max(.1,y-7),.11,iron);
  }
 }
}
const glassColor=0x304e60;
function roof(s,x,y,z,w,d,h,col){
 for(let k=0;k<4;k++){
  const point=i=>[x+cos(PI*.25+i*PI/2)*w*.707,y,z+sin(PI*.25+i*PI/2)*d*.707];
  s.panel(tinted(col,1-.085*k),point(k),point(k+1),[x,y+h,z]);
 }
}

function trees(s,p){
 const {rand,choose,box,panel}=s;
 const bark=0x544131;
 const acacia=p.zone==='savanna',pine=p.zone==='hills'||p.zone==='lakes';
 for(const side of sides){
  for(let j=0;j<34;j++){
   const z=51-j*17-rand()*4;
   const x=side*(p.water&&side===1?21.3:21+rand()*10);
   if(abs(z+445)<21||abs(z+132)<14||p.zone==='desert'&&!p.palms&&rand()<.68)continue;
   const h=4.3+rand()*3.9;
   const leaf=choose([p.colors[4],0x446036,0x708044,p.zone==='metro'?0xad5d31:0x507034]);
   box(x,h*.5,z,.28,h,.31,bark);
   if(p.palms){
    for(let j=0;j<10;j++){
     const a=j*2.4+z,L=(1.7+rand()*1.6);
     const pt=(t,w=0)=>[x+cos(a)*L*t+sin(a)*w,h+sin(t*PI)*.84-t*t*.41-abs(w)*.43,z+sin(a)*L*t-cos(a)*w];
     for(const b of sides){
      const col=tinted(leaf,.74+rand()*.44);
      panel(col,pt(0),pt(.47,.34*b),pt(.49));
      panel(col,pt(.49),pt(.47,.34*b),pt(.81,.19*b),pt(.82));
      panel(col,pt(.82),pt(.81,.19*b),pt(1));
     }
    }
   }else if(pine){
    for(let j=0;j<3;j++)roof(s,x,h*(.22+j*.25),z,h*(.61-j*.13),h*(.61-j*.13),h*.58,tinted(leaf,.69+j*.16));
   }else{
    for(const k of [-1,0,1]){
     const X=x+1.63*k,Y=h+(k===0?.79:0),Z=z+.67*k,wide=acacia?2.97:1.74,H=acacia?1:2.26;
     if(k)box(x+k*.78,h-1.03,Z,.16,2.75,.138,bark,'plaster',0,-k*.71);
     const pt=i=>[X+cos(i*PI/3)*wide,Y,Z+sin(i*PI/3)*wide];
     for(let i=0;i<6;i++){
      panel(tinted(leaf,.86+rand()*.3),pt(i),pt(i+1),[X,Y+H,Z]);
      panel(tinted(leaf,.62+rand()*.14),pt(i),pt(i+1),[X,Y-H*.72,Z]);
     }
    }
   }
  }
 }
}
function buildings(s,p){
 const {rand,choose,box,extra}=s;
 const map=canvas(768,768),xyz=[],uv=[],indices=[];
 const warm=p.zone==='desert'||p.zone==='savanna';
 const base=warm?['#bf9b74','#a4a398','#847e63','#e0c49a']:['#7d929b','#738998','#354960','#a58f83'];
 for(let j=0;j<4;j++){
  const xo=j%2*384,yo=j>1?384:0;
  rect(map,xo,yo,384,384,base[j]);
  for(let u=0;u<8;u++)for(let v=0;v<12;v++){
   const x=xo+u*48+2,y=yo+v*32+2,w=j===3?34:44;
   const lit=rand()<.18;
   gradient(map,x,y,w,25,lit?'#f8e391':choose(['#7696b4','#7589a5','#c2dbe2']),lit?'#97633f':'#1c3241');
   rect(map,x+19,y,2,25,'#2535468c');
   if(rand()<.4)rect(map,x,y,w,rand()*12,'#ddd9ba6b');
  }
 }
 function tower(x,z,h,w,d,tile=0,y=0){
  box(x,y+h/2,z,w-.18,h,d-.18,glassColor);
  box(x,y+h,z,w+.27,.43,d+.27,ivory);
  box(x,y+h+.88,z,.44*w,1.69,.32*d,metal);
  const L=tile%2*.5+.003,R=L+.494,B=tile<2?.503:.003,U=B+.494;
  for(let j=0;j<4;j++){
   const a=j*PI/2,W=j%2?d:w,D=j%2?w:d;
   const X=x+sin(a)*D/2,Z=z+cos(a)*D/2,u=cos(a)*W/2,v=-sin(a)*W/2;
   const n=xyz.length/3;
   xyz.push(X-u,y,Z-v,X+u,y,Z+v,X+u,y+h,Z+v,X-u,y+h,Z-v);
   uv.push(L,B,R,B,R,U,L,U);indices.push(n,n+1,n+2,n,n+2,n+3);
  }
 }
 for(const b of sides){
  for(let i=0;i<32;i++){
   const Z=52-i*19+rand()*3,X=b*(p.water&&b===1?118+rand()*42:42+rand()*32);
   if(p.zone==='savanna'&&Z>-375&&Z< -130)continue;
   if(p.zone==='hills'&&rand()<.35)continue;
   if(abs(Z+445)<18||abs(Z+145)<18)continue;
   const H=(p.zone==='desert'||p.zone==='metro'?48:p.zone==='savanna'?21:33)*rand()+8;
   const W=8+rand()*9,D=8+rand()*8;
   const tile=Math.floor(rand()*4);
   tower(X,Z,H,W,D,tile);
   if(H>38&&rand()>.5)tower(X,Z,11,.72*W,.72*D,tile,H);
  }
 }
 for(const end of [-550,113])for(let i=-8;i<=8;i++){
  const x=i*18+rand()*3,z=end+rand()*27,h=(p.zone==='metro'?68:44)*rand()+13;
  if(abs(x)<19)continue;
  tower(x,z,h,12+rand()*5,12+rand()*5,Math.floor(rand()*4));
 }
 landmark(s,p,tower,-32,-452);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:paint(map)}));mesh.receiveShadow=true;extra.add(mesh);
}
function lattice(s,x,z,tokyo){
 const {box,cyl}=s,H=67;
 const width=t=>.57+10.4*(1-t)**2;
 for(let i=0;i<15;i++){
  const a=i/15,b=(i+1)/15,u=width(a),v=width(b),y=H*(a+b)/2;
  const color=tokyo?(i%4<2?0xce4027:ivory):0x81543b;
  for(const k of sides){
   for(const t of sides){
    box(x+k*(u+v)/2,y,z+t*(u+v)/2,.66,hypot(H/15,(u-v)*1.415)+.47,.66,
      color,'plaster',0,k*atan2(u-v,H/15),-t*atan2(u-v,H/15));
    box(x,y,z+k*(u+v)/2,.18,hypot(H/15,u+v),.17,color,'plaster',0,t*atan2(u+v,H/15));
   }
   box(x,H*b,z+k*v,2*v,.18,.26,color);
   box(x+k*v,H*b,z,.26,.18,2*v,color);
  }
 }
 for(const t of [.22,.44,.88]){
  const w=width(t)*2+2.6;box(x,H*t,z,w,1.28,w,tokyo?ivory:0x695744);
 }
 cyl(x,H+4,z,.46,8,.46,iron);
}
function landmark(s,p,tower,x,z){
 const {name}=p,{box,cyl,ball,panel,art,rand}=s;
 if(name==='Paris'||name==='Tokyo')lattice(s,x,z,name==='Tokyo');
 else if(name==='Nairobi'||name==='Eldoret'){
  // Tapered conference tower with repeated balcony rings and the skyline deck.
  cyl(x,19,z,11,38,11,0xab7250);
  for(let i=0;i<27;i++)cyl(x,1.18+i*1.38,z,11.8,.21,11.8,ivory);
  for(let i=0;i<13;i++){
   const a=i*PI*2/13;
   box(x+sin(a)*5.68,19,z+cos(a)*5.68,.93,37.9,.31,0xa45939,'plaster',a);
  }
  cyl(x,38.8,z,13.2,2.5,13.2,0x413c37);cyl(x,40.36,z,14.4,.56,14.4,ivory);
  cyl(x,42.83,z,1,4.52,1,iron);
  for(let j=-1;j<=1;j++)box(x+j*7,2.32,z+9,6.85,4.6,6.91,0xb0754f);
 }else if(name==='Baltimore'){
  tower(x-3,z,18,20,19,3);
  for(let i=0;i<4;i++){
   const X=x-10+i*4.7;
   cyl(X,29,z,2.46,24,2.46,0xa24c34);
   cyl(X,41,z,2.69,.88,2.69,ivory);
   cyl(X,38,z,2.51,.65,2.51,ivory);
  }
  tower(x-23,z+13,8,23,16,1);
  roof(s,x-23,8,z+13,23,17,16,0x76b4cc);
 }else if(name==='London'){
  tower(x-16,z,14,46,14,3);
  box(x,20,z+11,7.41,40,7.41,0xbf905a);
  for(const k of sides)for(const j of sides){
   box(x+3.72*k,22,z+11+3.72*j,.72,44,.72,ivory);
   roof(s,x+3.72*k,44,z+11+3.72*j,.92,.92,4,0x35636b);
  }
  for(const h of [8,20,29,38,41])box(x,h,z+11,8.54,1.12,8.54,ivory);
  roof(s,x,41,z+11,8.4,8.4,12,0x376267);cyl(x,54,z+11,.27,3,.27,0x936731);
  const dial=canvas(128,128);
  rect(dial,0,0,128,128,'#665239');dial.fillStyle='#ffeebf';dial.beginPath();dial.arc(64,64,58,0,2*PI);dial.fill();
  for(let i=0;i<12;i++){
   dial.save();dial.translate(64,64);dial.rotate(i*PI/6);
   rect(dial,-1.8,-54,3.6,10,'#332f2f');if(i===2||i===11)rect(dial,-2,-39,4,41,'#342d25');dial.restore();
  }
  art(dial,x,33.5,z+14.75,6.31,6.31);art(dial,x+3.75,33.5,z+11,6.31,6.31,PI/2);
 }else if(name==='Sydney'){
  box(x-3,1,z,27,2.3,28,0xa97e57);
  for(let i=0;i<4;i++){
   const X=x-12+i*5,H=[8,17,15,10][i];
   const point=(u,v)=>[X+8*u-3*sin(PI*v),2.1+H*u*(1-.27*(1-sin(PI*v))),z-9+16*v+3*u];
   for(let k=0;k<9;k++)panel(tinted(ivory,.94+rand()*.16),point(0,k/9),point(1,k/9),point(1,(k+1)/9),point(0,(k+1)/9));
   panel(glassColor,point(0,1),point(1,1),[X+9,2,z+10]);
  }
 }else if(name==='Dubai'){
  for(let i=0;i<8;i++){
   const Y=i*12,W=15-i*1.8;
   tower(x+.61*i,z,12.5,W,W,1,Y);
  }
  cyl(x+4.27,105,z,.55,25,.55,ivory);
 }else if(['Toronto','Seattle','Berlin','Shanghai','Auckland','Kuala Lumpur'].includes(name)){
  cyl(x,32,z,3.04,64,3.04,ivory);
  for(const h of [45,48])cyl(x,h,z,13,1.5,13,ivory);
  cyl(x,46.5,z,12,2.2,12,glassColor);
  ball(x,44,z,12,5,12,stone);cyl(x,66,z,.66,17,.66,0xb64a32);
 }else if(name==='Cairo'){
  for(let i=0;i<3;i++)roof(s,x-12-i*38,0,z-32*i,43,43,27+i*5,0xe0b778);
 }else if(name==='Rio de Janeiro'||name==='Cape Town'||name==='Los Angeles'){
  const flat=name!=='Rio de Janeiro';
  for(let j=0;j<6;j++)ball(x-17-12*j,6,z-28-(j%2)*6,35,flat?54:40+34*sin(j*.93),51,flat?0x7f775e:0x776f60);
  if(name==='Los Angeles'){
   const c=canvas(768,113);rect(c,0,0,768,113,'#79744d');lettering(c,'H O L L Y W O O D',384,57,94,738,'#f7f7ea');
   art(c,x-39,25,z+1,44,6.48,.47);
  }
 }else{
  const h=name==='New York'?65:41;
  tower(x,z,h*.6,14,14,3);tower(x,z,h*.32,9.55,9.55,3,h*.6);
  for(let i=0;i<3;i++)box(x,h*.92+1.5+3*i,z,7.8-i*1.74,3,7.8-i*1.74,stone);
  cyl(x,h+11,z,.61,18,.61,ivory);
 }
}

// One double-sided sign atlas handles the front-facing chase camera as well
// as rear views of the pursuing vehicles.
function signs(s,p){
 const {box,extra}=s;
 const atlas=canvas(1024,1024),xyz=[],uv=[],indices=[];
 const tint=p.zone==='desert'?'#8a4f2a':p.zone==='metro'?'#1d4563':'#1c5944';
 const cfg=[
  [p.name,p.state,tint],
  ['200 m','PULL OVER','#104758'],
  ['100 m','PULL OVER','#104758'],
  ['50 m','PULL OVER','#104758'],
  ['PULL OVER','STOP HERE','#126761'],
  ['END OF BAY','STOP','#993826'],
  [p.name,p.region||p.state,tint],
  [p.name,'ROAD PATROL',tint]
 ];
 for(const [j,[big,small,color]] of cfg.entries()){
  atlas.save();atlas.translate((j%2)*512,(j>>1)*256);
  rect(atlas,0,0,512,256,color);atlas.strokeStyle='#efeae0';atlas.lineWidth=6;atlas.strokeRect(8,8,496,240);
  rect(atlas,19,17,474,67,j===5?'#ffdfc7':'#f7bd41');
  lettering(atlas,small.toUpperCase(),256,53,45,444,'#12202a');
  lettering(atlas,big.toUpperCase(),256,166,103,444,'#fffded');
  atlas.restore();
 }
 function board(x,z,w,id){
  const a=x<0?.32:-.32,h=w/2,Y=h/2+1.56;
  box(x,Y,z,w+.12,h+.12,.21,metal,'metal',a);
  for(const side of sides){
   box(x+cos(a)*side*w*.36,1.25,z-sin(a)*side*w*.36,.15,2.52,.15,stone);
   const n=xyz.length/3,A=a+(side<0?PI:0),j=side<0?7:id;
   const X=x+sin(A)*.112,Z=z+cos(A)*.112,u=cos(A)*w*.5,v=-sin(A)*w*.5;
   xyz.push(X-u,Y-h/2,Z-v,X+u,Y-h/2,Z+v,X+u,Y+h/2,Z+v,X-u,Y+h/2,Z-v);
   const L=(j%2)*.5+.002,B=.75-(j>>1)*.25+.002;
   uv.push(L,B,L+.496,B,L+.496,B+.246,L,B+.246);indices.push(n,n+1,n+2,n,n+2,n+3);
  }
 }
 board(-21,-48,8.6,0);board(21,54,8.6,6);
 board(21,-100,7.6,1);board(-21,-200,7.6,2);board(21,-250,7.6,3);
 for(const side of sides){
  board(side*21,-305,7.8,4);board(side*21,-373,7.8,4);board(side*21,-430,7.8,5);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:paint(atlas)}));extra.add(mesh);
}
function furniture(s){
 const {box}=s;
 for(const side of sides){
  for(let i=0;i<69;i++){
   const z=25-8*i;
   const X=side*16.38,painted=z< -287&&z>=-437;
   box(X,.42,z,.17,.93,.17,painted?0xe9a63b:ivory);
   box(X,.69,z,.18,.22,.18,iron);
   box(X,.69,z,.121,.103,.19,painted?0xffce61:0xee9265,'glow');
  }
  for(let i=0;i<9;i++){
   const z=24-i*59+side*13,X=18.55*side;
   box(X,3.72,z,.13,7.53,.14,metal,'metal');box(X,.62,z,.35,1.28,.35,iron);
   box(X-.77*side,7.85,z,1.86,.15,.17,metal,'metal',0,-side*.45);
   box(X-1.79*side,8.25,z,.95,.19,.37,iron);
   box(X-1.79*side,8.15,z,.76,.11,.27,ivory,'glow');
  }
 }
}
export function chaseRoad(place){
 const p=profile(place),s=studio('Pursuit • '+p.name,p.seed);
 s.extra=new T.Group();s.surfaces=new Map();const facets=polygons(s.extra);s.panel=facets.panel;
 road(s);hills(s,p);if(p.water)water(s,p);
 buildings(s,p);trees(s,p);signs(s,p);furniture(s);
 finishPaving(s);facets.commit();
 const root=s.done();root.add(s.extra);return root;
}
