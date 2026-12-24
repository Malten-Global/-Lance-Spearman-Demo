import * as THREE from './three.module.js';
import {studio,canvas,rect,gradient,lettering} from './architecture.js';

// A compact district for each stop. These signs and buildings are fictional.
const districts={
 rift:{stone:[0xc98e5d,0xc0a884,0xe1cda2],trim:0x344f54,roof:0x865146,
   shops:['ESCARPMENT TEA','FLAMINGO TOURS','VALLEY MOTOR WORKS','SOKO LA BONDE'],motif:'RIDGE ROAD'},
 central:{stone:[0x914e34,0xd6b18f,0xbba586],trim:0x454938,roof:0x743d2e,
   shops:['KAHAWA HOUSE','JAMBO PRINT','MOUNTAIN MOTORS','KILIMO FRESH'],motif:'COFFEE ROAD'},
 lake:{stone:[0xc8b284,0xb6c6ba,0xe2cc97],trim:0x286e7b,roof:0x4f7778,
   shops:['TILAPIA GRILL','ZIWA FRESH','LAKEVIEW TEXTILES','VICTORIA TEA'],motif:'LAKESIDE'},
 savanna:{stone:[0xe3c894,0xc87e4b,0xd1b088],trim:0x682c23,roof:0x774438,
   shops:['ACACIA CAFE','SAFARI WORKS','KIBANDA','JUA KALI'],motif:'ACACIA ROAD'},
 north:{stone:[0xd4a16c,0xe9d1a0,0xb67146],trim:0x426c61,roof:0xcb9c6b,
   shops:['CHAI HOUSE','SOKO MPYA','KASKAZINI STORES','JUA MOTORS'],motif:'NORTHERN TRADE'},
 highlands:{stone:[0xb97149,0xd3c09e,0xb9a081],trim:0x214f43,roof:0x305042,
   shops:['CHAMPIONS SPORTS','UPLAND HOTEL','SHAMBA SUPPLIES','NYAMA CHOMA'],motif:'HIGHLANDS'},
 coast:{stone:[0xf4e8c8,0xd8ccac,0xf2e1bc],trim:0x2d737b,roof:0x743b2a,
   shops:['PWANI SPICE','BAHARI CAFE','DHOW TOURS','KARIBU MARKET'],motif:'COAST ROAD'}
};
const iron=0x283b40,cream=0xe3d6b6,pi=Math.PI;
const colours=['#135d59','#9b4126','#334d65','#6a4934','#78373a'];
export function town(place){
 const {zone,name,county}=place,d=districts[zone]||districts.central;
 let seed=529;
 for(const ch of name)seed=(seed*31+ch.charCodeAt(0))|0;
 const {box,cyl,ball,plant,place:put,rand,choose,art,done}=studio(name+' • town centre',seed);
 const coast=zone==='coast',arid=zone==='north',uplands=zone==='highlands';
 const champions=name==='Eldoret'||name==='Iten',pink=name==='Nakuru';
 const city=champions||pink||name==='Mombasa'||name==='Kisumu';
 const labels=[name+' MARKET',county+' STORES',name+' CAFE',name+' HARDWARE',
   ...d.shops,'JUA KALI','CITY CHEMIST','SOKO FRESH','UPENDO TEXTILES','FRESH BAKERY','MJI BANK','KARIBU HOTEL','VITABU'];
 const atlas=canvas(2048,2048),pos=[],uv=[],idx=[];
 function tile(x,y,z,w,h,a,id){
   const u=(id%4)*.25+.001,v=1-((id>>2)*.125+.001);
   const X=Math.cos(a)*w/2,Z=-Math.sin(a)*w/2,n=pos.length/3;
   pos.push(x-X,y-h/2,z-Z,x+X,y-h/2,z+Z,x+X,y+h/2,z+Z,x-X,y+h/2,z-Z);
   uv.push(u,v-.123,u+.248,v-.123,u+.248,v,u,v);
   idx.push(n,n+1,n+2,n,n+2,n+3);
 }
 for(let i=0;i<32;i++){
   atlas.save();atlas.translate(i%4*512,(i>>2)*256);
   rect(atlas,0,0,512,256,'#222d2d');
   const shop=i<16;
   for(let j=0;j<4;j++){
     const x=5+j*127;
     gradient(atlas,x,4,121,243,shop?'#543f28':choose(['#859a98','#707e76','#a1aca3','#e0ad79']),'#16323b');
     if(shop){
       rect(atlas,x+13,92,91,5,'#ffedac');
       if(j!==2){
         for(let k=0;k<4;k++){
           const y=146+k*26;
           for(let q=0;q<9;q++){
             const b=rand()*17+5;
             rect(atlas,x+q*13+3,y-b,11,b,choose(['#b88137','#843525','#537979','#acb899','#53574a']));
           }
           rect(atlas,x,y,118,4,'#372b28');
         }
       }else{
         rect(atlas,x+34,136,59,32,'#f0d5a0');
         lettering(atlas,'OPEN',x+64,153,20,49,'#9b2f21');
       }
       gradient(atlas,x,66,119,181,'#5a7d8480','#19323e22');
     }else{
       for(let k=0;k<3;k++){
         const roof=80+rand()*83;
         rect(atlas,x+k*40,roof,40,246-roof,'#162b3580');
         for(let q=roof+6;q<240;q+=19)rect(atlas,x+5+k*40,q,30,8,'#e5eff336');
       }
       if(rand()>.63)for(let k=0;k<22;k++)rect(atlas,x+2,k*11,114,6,'#fbeec835');
       rect(atlas,x,52,121,8,'#1b2d34');
       rect(atlas,x+57,0,6,245,'#293d3c');
     }
     rect(atlas,x+7,11,23,228,'#a7d0cf17');
     rect(atlas,x-1,0,2,246,'#cbc2a7');
   }
   if(shop){
     rect(atlas,0,0,512,68,colours[i%5]);
     rect(atlas,6,6,500,2,'#ecd2a5');rect(atlas,6,60,500,2,'#ecd2a5');
     lettering(atlas,labels[i].toUpperCase(),256,35,44,482,'#f1ead4',i%3?'bold Arial':'bold Georgia');
   }
   gradient(atlas,0,0,512,49,'#21170d66','#050b1000');atlas.restore();
 }
 function frontage(x,z,angle,floors,kind){
   const nx=Math.sin(angle),nz=Math.cos(angle);
   const X=(u,t)=>x+(8+t)*nx+u*nz,Z=(u,t)=>z+(8+t)*nz-u*nx;
   const local=(u,y,t,w,h,b,c,m='plaster',pitch=0)=>box(X(u,t),y,Z(u,t),w,h,b,c,m,angle,0,pitch);
   function window(u,y,w,h,id,depth=.055){tile(X(u,depth),y,Z(u,depth),w,h,angle,id);}
   const cornice=coast?cream:d.trim;
   for(let j=-1;j<=1;j++)local(j*7.79,1.86,.195,.324,3.69,.4,cream);
   for(let k=0;k<2;k++){
     const a=k?3.92:-3.92;
     const i=(kind*5+k)%16;
     window(a,1.827,7.52,3.33,i);
     local(a,.174,.108,7.43,.217,.276,iron);
     if(i%3===0||coast){
       for(let j=-4;j<=4;j++)local(a+j*.824,2.583,.804,.832,.082,1.5,j%2?cream:colours[i%5],'plaster',.23);
     }else local(a,2.728,.54,7.45,.102,1.163,cornice);
   }
   local(0,3.587,.223,16,.228,.532,cream);
   for(let j=0;j<floors;j++){
     const y=5.04+j*2.91;
     for(const s of [-1,1]){
       const u=3.9*s;
       window(u,y,6.54,2.031,16+((kind+j+(s+1)*2)%16));
       local(u,y-1.09,.166,6.76,.12,.366,cornice);
       local(u,y+1.098,.18,6.86,.14,.523,cream);
       local(u,y,.077,.116,2.067,.21,cream);
       if(coast||arid){
         local(u,y-1.27,.493,7.211,.2,1.02,cream);
         local(u,y-.38,.937,7.02,.095,.08,d.trim);
         for(let r=-6;r<=6;r++)local(u+r*.554,y-.806,.944,.067,.8,.079,d.trim);
       }
     }
     local(0,y+1.39,.1,16,.139,.287,cornice);
   }
 }
 function tree(x,z){
   const H=3.99+rand()*1.427;
   cyl(x,H/2,z,.23,H,.23,0x65513b,'wood');
   if(coast||arid||zone==='lake'){
     for(let j=0;j<14;j++){
       const a=j*2.4,p=.6+j*.124,r=1.155*Math.sin(p);
       put('leaf',x+r*Math.sin(a),H+1.163*Math.cos(p),z+r*Math.cos(a),.58,2.63,2.5,
          choose([0x627a31,0x36623c,0x869445]),'leaf',a,0,p);
     }
   }else{
     for(let j=0;j<7;j++){
       const a=j*2.4,w=uplands?1.281:2.597,h=uplands?2.923:1.4;
       ball(x+Math.sin(a)*w*.49,H-.46+rand()*.82,z+Math.cos(a)*w*.49,w,h,w,
         choose(uplands?[0x354e31,0x345339,0x446637]:[0x426532,0x61723a,0x798b3c]));
     }
   }
 }
 let id=0;
 for(const s of [-1,1])for(const f of [-1,1]){
   const x=s*17,z=f*17;
   const floors=city?1+Math.floor(rand()*3):arid?0:Math.floor(rand()*3);
   const h=3.66+2.91*floors;
   box(x,h/2,z,16,h,16,choose(d.stone),'stone');
   box(x,h+.067,z,16.306,.198,16.306,cream);
   box(x,h+.246,z,15.91,.176,15.91,d.roof);
   if(arid||coast){
     for(let k=0;k<16;k++)box(x-s*7.78,h+.47,z-7.65+k,.321,.566,.76,cream);
   }else if(!city){
     for(const q of [-1,1])box(x+q*4,h+1.469,z,8.621,.219,16.43,d.roof,'metal',0,-q*.254);
     box(x,h+.9,z,12,1.59,15.63,d.roof);
   }
   frontage(x,z,-s*pi/2,floors,id*2);
   frontage(x,z,f<0?0:pi,floors,id*2+1);
   const side=s*24.77;
   cyl(x+4,h+1.361,z+2,2.17,2.34,2.17,iron,'metal');
   box(side,h*.5,z,.64,h,15.778,choose(d.stone),'stone');
   if(city){
     const H=h+4+rand()*9;
     box(s*21.2,H*.5,z,7.1,H,12.7,d.trim,'stone');
     for(let k=h+1.43;k<H-.58;k+=2.34){
       box(s*21.2,k,z,7.24,1.41,12.84,0x485f67,'glass');
       box(s*21.2,k+.823,z,7.42,.191,13.013,cream);
     }
     box(s*21.2,H+.731,z,3.5,1.46,6.6,d.trim);
   }
   // Plant at the ends of each block, leaving the footpath and curb clear.
   tree(s*10.34,z+8.47);tree(s*10.24,z-8.47);
   const px=s*8.61;
   cyl(px,2.72,z,.118,5.33,.118,iron);
   box(px-s*.91,5.48,z,1.966,.147,.252,iron);
   box(px-s*1.64,5.386,z,.534,.071,.221,0xffe0a9,'glow');
   plant(s*8.77,.077,z+1.81,.71);
   if(f<0&&s<0){
     // A locally illustrated destination board, read from the south approach.
     const board=canvas(1024,504);
     const accent=pink?'#f5a89d':champions?'#c05021':coast?'#369597':colours[id];
     gradient(board,0,0,1024,504,'#e59244','#f9eab2');
     board.fillStyle='#ffe481';board.beginPath();board.arc(244,160,121,0,2*pi);board.fill();
     for(let j=0;j<3;j++){
       board.beginPath();board.fillStyle=['#aa6046','#834036',d===districts.coast?'#168786':'#1d4b45'][j];
       board.moveTo(0,504);
       for(let k=0;k<=1024;k+=2)board.lineTo(k,235+60*j+34*Math.sin(k*.011+j));
       board.lineTo(1024,504);board.fill();
     }
     if(champions){
       const C='#28282a';board.strokeStyle=board.fillStyle=C;board.lineCap='round';board.lineJoin='round';
       board.beginPath();board.arc(236,113,27,0,2*pi);board.fill();
       for(const [w,points] of [[42,[[211,161],[178,252]]],[21,[[100,201],[138,150],[197,166],[247,217],[309,176]]],
         [28,[[177,246],[117,327],[28,293]]],[31,[[173,250],[272,268],[239,365]]]]){
         board.lineWidth=w;board.beginPath();for(const [x,y]of points)board.lineTo(x,y);board.stroke();
       }
     }else if(pink){
       for(let j=0;j<3;j++){
         const x=83+j*87,y=212+j%2*71;
         rect(board,x,y,6,114,'#853332');
         board.fillStyle=board.strokeStyle=accent;board.lineWidth=14;
         board.beginPath();board.ellipse(x,y,58,32,0,0,2*pi);board.fill();
         board.beginPath();board.moveTo(x+37,y);board.bezierCurveTo(x+93,y-73,x+13,y-160,x+86,y-139);board.stroke();
       }
     }
     rect(board,356,0,668,504,'#112a32ed');
     lettering(board,'KARIBU',686,109,55,571,'#ffc572');
     lettering(board,name.toUpperCase(),686,232,104,577,'#fff8dc');
     rect(board,451,306,478,5,'#d79148');
     lettering(board,champions?'HIGHLAND RUNNERS':pink?'RIFT VALLEY':county.toUpperCase()+' COUNTY',
       686,382,38,588,'#f7e6c3');
     for(const y of [-1,1])box(-17.01+y*3.68,5.42,-8.69,.105,3.32,.15,iron);
     box(-17.01,6.47,-8.522,9.505,4.782,.19,iron);
     art(board,-17.01,6.47,-8.412,9.32,4.58);
   }
   id++;
 }
 // A different street landmark in each family of stops.
 if(champions||pink||name==='Kisumu'){
   const x=12.077,z=-12.066;
   box(x,7.857,z,3.785,15.71,3.784,cream,'stone');
   for(let k=0;k<3;k++)box(x,11.42+k*1.792,z,3.973,.179,3.973,d.trim);
   box(x,16.077,z,4.57,.399,4.57,d.trim);
   cyl(x,17.372,z,.084,2.611,.084,iron);
   const dial=canvas(256,256);
   rect(dial,0,0,256,256,'#413f34');
   dial.fillStyle='#ead9b4';dial.beginPath();dial.arc(128,128,113,0,2*pi);dial.fill();
   dial.translate(128,128);
   for(let i=0;i<12;i++){dial.rotate(pi/6);rect(dial,-4,83,8,20,'#2b3735');}
   dial.rotate(1.23);rect(dial,-5,-14,10,93,'#28343c');dial.rotate(2.01);rect(dial,-7,-10,14,67,'#2b3534');
   art(dial,x,13.541,z+1.91,2.9,2.9);
 }else{
   const x=13.67,z=-16.1;
   for(const sx of [-1,1])for(const sz of [-1,1])cyl(x+sx*1.273,6.783,z+sz*1.273,.18,13.565,.18,iron);
   cyl(x,13.55,z,4.22,2.733,4.22,d.trim,'metal');
   cyl(x,15.01,z,4.356,.237,4.356,cream);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();
 const root=done(),map=new THREE.CanvasTexture(atlas.canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:0x595959}));
 mesh.receiveShadow=true;root.add(mesh);return root;
}
