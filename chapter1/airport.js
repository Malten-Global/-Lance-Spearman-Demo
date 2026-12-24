import * as THREE from './three.module.js';
import {studio,canvas,paint,rect,gradient,lettering} from './architecture.js';

const ivory=0xdfddcd,steel=0x859699,iron=0x293d46,glass=0x33586b,painted=0xeabc48,pi=Math.PI;
function stairsAt(z,airline){
 const {box,cyl,art,done}=studio('Mobile passenger stairs',8274);
 // Eight equal risers to a 1.4 m landing flush with the aircraft door.
 for(let i=0;i<8;i++){
   const x=-4.45+i*.30,h=(i+1)*.175;
   box(x,h-.085,z,.301,.17,1.16,0xbab9af,'metal');
   box(x-.119,h-.002,z,.055,.011,1.162,painted);
 }
 box(-1.74,1.33,z,.932,.14,1.19,ivory);
 box(-2.63,.32,z,2.59,.195,1.041,iron,'metal');
 for(const s of [-1,1]){
   const side=z+s*.589;
   for(const x of [-3.49,-1.81]){
     cyl(x,.169,z+s*.481,.333,.128,.333,0x282527,'plaster',0,0,pi/2);
     cyl(x,.17,z+s*.553,.17,.06,.17,steel,'metal',0,0,pi/2);
   }
   box(-3.39,.699,side,2.758,.171,.087,iron,'metal',0,.529);
   box(-1.673,.884,side,.072,1,.066,steel,'metal');
   for(let i=0;i<=4;i++){
     const x=-4.478+i*.591;
     cyl(x,.63+i*.319,side,.042,.97,.042,steel,'metal');
   }
   for(const y of [1.554,1.917]){
     box(-3.294,y-.217,side,2.73,.048,.055,ivory,'metal',0,.495);
     box(-1.746,y+.423,side,.90,.051,.056,ivory,'metal');
   }
   cyl(-1.339,1.87,side,.058,.95,.058,painted,'metal');
 }
 if(airline==='Delta'){
   // Visible in the narrow gate view as well as from the apron.
   const panel=canvas(512,116);
   rect(panel,0,0,512,116,'#132e57');rect(panel,0,103,512,13,'#df3448');
   lettering(panel,'D E L T A',256,56,85,461,'#ffffff');
   box(-3.30,1.095,z+.647,2.398,.556,.031,0x132e57,'metal',0,.529);
   const face=art(panel,-3.30,1.095,z+.67,2.363,.535,0);
   face.rotation.z=.529;
 }
 return done();
}

export function airportTerminal(place,airline='KQ'){
 const {box,cyl,place:put,art,done,choose}=studio((place.name||'Regional')+' • terminal');
 const delta=airline==='Delta',accent=delta?0x1a345f:airline==='Jambojet'?0x98375f:0x196750;
 // Glazed façade faces the aircraft stand. The west boarding camera sees the name above the doors.
 box(32,3.802,-6,12.49,7.59,37,0xb7b6a5,'stone');
 box(25.64,3.9,-6,.293,6.77,36.7,glass,'glass');
 for(let i=0;i<=24;i++){
   const z=12.355-i*1.534;
   box(25.49,3.874,z,.16,6.859,.114,steel,'metal');
   if(i%4===0){
     box(24.112,3.987,z,.394,7.95,.406,ivory);
     box(23.718,6.878,z,.179,2.75,.188,iron,'metal',0,.575);
   }
   if(i%3===1)box(25.481,2.857,z-.726,.116,.12,1.31,0xffcc82,'glow');
 }
 for(const y of [.34,3.516,6.892])box(25.37,y,-6,.41,.221,37.03,ivory);
 box(25.51,3.77,-6,5.13,.256,37.261,iron);
 box(31.03,7.84,-6,17.83,.373,38.334,ivory,'plaster',0,-.036);
 box(22.132,8.172,-6,.237,.251,38.37,accent);
 for(let j=0;j<9;j++)box(32,8.286,8-j*3.298,6.7,.083,3.021,glass,'glass',0,-.112);
 box(23.843,6.572,-15,.296,2.503,17.74,iron);
 const name=(place.name||'Nairobi').toUpperCase(),code=place.code||name.slice(0,3);
 const board=canvas(1536,208);
 gradient(board,0,0,1536,208,'#233e4a','#14222d');
 rect(board,8,8,279,192,'#e6b340');
 lettering(board,code,147,108,109,257,'#122c3a');
 lettering(board,name+'  AIRPORT',908,81,98,1190,'#f6efe0');
 const subtitle=code==='JFK'?'J O H N   F.   K E N N E D Y     •     U S A':
  delta?[place.district?.toUpperCase(),place.state,'U S A'].filter(Boolean).join('    •    '):'K A R I B U     •     K E N Y A';
 lettering(board,subtitle,903,164,33,1100,'#d8b161');
 art(board,23.679,6.572,-15,17.6,2.38,-pi/2);
 // Radar mast and octagonal control tower.
 const x=21.92,z=-27.5;
 cyl(x,7.144,z,3.115,14.28,3.115,ivory,'stone');
 for(const h of [2.8,11.98,13.34])cyl(x,h,z,3.21,.32,3.21,accent);
 put('pot',x,14.25,z,6.103,1.856,6.103,iron);
 put('pot',x,16.383,z,5.959,2.382,5.959,glass,'glass');
 for(let j=0;j<14;j++){
   const a=2*pi*j/14;
   box(x+2.52*Math.sin(a),16.39,z+2.52*Math.cos(a),.09,2.57,.087,ivory,'metal',a,0,.37);
 }
 for(const [h,w,r] of [[15.133,6.633,.23],[17.641,6.378,.28],[17.977,4.421,.478]])
   cyl(x,h,z,w,r,w,ivory);
 for(const offset of [-1.26,0,1.26])cyl(x+offset,19.968,z,.098,3.823,.098,steel);
 box(x,21.261,z,2.68,.477,.239,iron,'metal',-.533);
 cyl(x,21.95,z,.186,.219,.186,0xff5949,'glow');
 for(let i=0;i<3;i++){
   const X=-26.38,z=-22+i*18;
   box(X,3.681,z,15,7.382,16.8,choose([steel,0x8b8f85,0xc0b5a5]),'stone');
   box(X+7.55,3,z,.162,5.907,14.925,iron);
   for(let j=0;j<12;j++)box(X+7.703,3,z+j*1.208-6.674,.094,5.72,1.174,steel,'metal');
   for(const s of [-1,1])box(X,8.146,z+s*4.132,15.639,.232,8.962,iron,'metal',0,0,s*.171);
   box(X,7.626,z,14.94,.926,11.942,steel);
 }
 for(const Z of [-24,8,17]){
   const X=16.86;
   cyl(X,5.8,Z,.149,11.61,.149,steel);
   box(X,11.755,Z,.139,.531,2.38,iron);
   for(const j of [-1,0,1])box(X-.09,11.732,Z+j*.733,.19,.4,.68,ivory,'metal',0,.369);
 }
 // Baggage tug and carts positioned outside the wingspan.
 const u=14.625,v=-9.052;
 box(u,.65,v,1.779,.728,3.362,ivory);
 box(u,.78,v,1.796,.133,3.37,accent);
 box(u,1.49,v+.411,1.655,1.108,1.632,glass,'glass');
 box(u,2.08,v+.411,1.773,.143,1.788,ivory);
 box(u,2.263,v+.411,.527,.205,.228,0xe49434,'glow');
 for(const s of [-1,1]){
   for(const a of [-1,1]){
     box(u+s*.789,1.528,v+.411+a*.765,.102,1.087,.107,ivory);
     cyl(u+s*.825,.361,v+1.112*a,.704,.297,.704,0x202226,'plaster',0,pi/2);
     cyl(u+s*.971,.361,v+1.112*a,.377,.036,.377,steel,'metal',0,pi/2);
   }
   box(u+s*.589,.638,v-1.699,.327,.197,.03,0xffe7aa,'glow');
 }
 for(let j=0;j<2;j++){
   const Z=v+3.53+3.065*j;
   box(u,.423,Z,1.672,.177,2.51,iron);
   box(u,.32,Z-1.479,.155,.139,.623,steel);
   for(const s of [-1,1])for(const m of [-1,1]){
     cyl(u+s*.794,.201,Z+m*.75,.4,.159,.4,iron,'plaster',0,pi/2);
     box(u+s*.386,.921,Z+m*.59,.741,.797,1.137,choose([0x704435,0xa1633a,0x485c63]),'stone');
     box(u+s*.386,.927,Z+m*.59,.749,.818,.083,0xd2bb89);
   }
 }
 return done();
}

export function airport(place,airline='KQ',destination){
 const {box,cyl,place:put,art,rand,done}=studio('Runway • '+place.name);
 const asphalt=canvas(512,512);
 rect(asphalt,0,0,512,512,'#5a5b59');
 for(let i=0;i<27500;i++){
   rect(asphalt,rand()*512,rand()*512,1+rand()*3,1+rand()*2,i%2?'#e0d9c520':'#1318252c');
 }
 for(let i=0;i<46;i++)rect(asphalt,151+rand()*210,0,rand()*2.8,512,'#241f2326');
 const road=paint(asphalt);
 road.wrapS=road.wrapT=THREE.RepeatWrapping;road.repeat.set(1,40);
 const runway=new THREE.Mesh(new THREE.PlaneGeometry(24,625),new THREE.MeshLambertMaterial({map:road}));
 runway.rotation.x=-pi/2;runway.position.set(0,.002,-277.5);runway.receiveShadow=true;
 for(let z=29;z> -587;z-=12)box(0,.008,z,.261,.009,5.977,ivory);
 for(const sign of [-1,1]){
   box(sign*11.61,.007,-277.5,.16,.011,624.6,ivory);
   for(let z=31;z> -589;z-=14.33){
     box(sign*11.935,.042,z,.124,.082,.233,0xf2c564,'glow');
   }
   for(const z of [25,-581]){
     for(let k=0;k<6;k++)box(sign*(1.72+k*1.535),.014,z,.767,.014,9.21,ivory);
   }
   for(const z of [-74,-491])box(sign*6.321,.014,z,2.17,.016,16.72,ivory);
 }
 for(const offset of [0,-522]){
   if(airline==='Delta'&&destination){
     // A portable gate sign stays beside the boarding lane, facing the player.
     const sign=canvas(768,352),x=-7.39,z=offset-9.85,yaw=-.34;
     gradient(sign,0,0,768,352,'#203d72','#0c1632');
     rect(sign,0,0,768,16,'#e13448');
     lettering(sign,'D E L T A',153,76,53,264,'#ffffff');
     lettering(sign,offset?'ARRIVALS':'BOARDING',558,76,42,357,'#b1cce8');
     rect(sign,24,131,720,3,'#90adce');
     lettering(sign,destination.name.toUpperCase(),384,205,84,709,'#ffffff');
     lettering(sign,place.code+'   →   '+destination.code,384,296,53,670,'#fedcab');
     for(const s of [-1,1]){
       const X=x+s*.895*Math.cos(yaw),Z=z-s*.895*Math.sin(yaw);
       box(X,.15,Z,.084,.3,.083,steel,'metal',yaw);
       box(X,.05,Z,.176,.10,.872,iron,'metal',yaw);
     }
     // The wheels pass inside this marker. Keep it below the swept wing.
     box(x,.878,z,2.958,1.402,.103,iron,'metal',yaw);
     art(sign,x+.057*Math.sin(yaw),.878,z+.057*Math.cos(yaw),2.871,1.316,yaw);
   }
   // Two concrete ramps meeting the runway, leaving a clear taxi path.
   for(const s of [-1,1]){
     box(s*19.137,-.071,offset,14.244,.141,62.8,0x948e83,'stone');
     for(let k=-4;k<=4;k++)box(s*19.1,.004,offset+7*k,14.142,.01,.033,0x46403b);
     for(let k=0;k<3;k++)box(s*(12.47+5.177*k),.004,offset,.041,.012,62.68,0x55514a);
     box(s*12.331,.007,offset,.101,.016,62.81,painted);
     for(const z of [-14.4,15.3]){
       const x=s*12.71;
       box(x,.043,z+offset,.404,.076,.404,iron);
       put('pot',x,.216,z+offset,.356,.375,.356,0xec6328,'plaster',0,pi);
       cyl(x,.253,z+offset,.301,.067,.301,ivory);
     }
   }
   for(const z of [-13,13]){
     box(-6.21,.022,z+offset,12.3,.012,.148,painted);
     box(6.21,.022,z+offset,12.3,.012,.148,painted);
   }
   for(let k=0;k<6;k++)box(-7.46,.021,offset-10.7+k,.4,.014,.53,ivory);
 }
 const root=done(),stairs=stairsAt(-7.5,airline),arrivalStairs=stairsAt(-529.5,airline);
 arrivalStairs.visible=false;
 root.add(runway,stairs,arrivalStairs,airportTerminal(place,airline));
 if(destination){
   const arrival=airportTerminal(destination,airline);arrival.position.z=-522;root.add(arrival);
 }
 return {root,stairs,arrivalStairs};
}
