import * as T from './three.module.js';
import {studio,canvas,paint,rect,gradient,lettering,seedRandom} from './architecture.js';

const {sin,cos,PI,pow,sign,min,max}=Math;
const power=(v,p)=>sign(v)*pow(Math.abs(v),p);

// Multiple planes at different distances let the landscape move behind the
// wing, glass, rubber seal and the recessed inner shade independently.
function panorama(accent){
 const group=new T.Group(),rnd=seedRandom(7443);
 function panel(ctx,x,y,z,w,h,transparent=false){
  const material=new T.MeshBasicMaterial({map:paint(ctx),transparent,depthWrite:!transparent,toneMapped:false});
  const m=new T.Mesh(new T.PlaneGeometry(w,h),material);
  m.position.set(x,y,z);m.rotation.y=PI/2;group.add(m);return m;
 }
 const sky=canvas(2048,512);
 const g=sky.createLinearGradient(0,0,0,512);
 for(const [offset,color] of [[0,'#316eaa'],[.26,'#74b3e6'],[.43,'#badef4'],[.53,'#ffe7be'],
     [.63,'#e5b996'],[.78,'#92acbb'],[1,'#85aab7']])g.addColorStop(offset,color);
 rect(sky,0,0,2048,512,g);
 for(let j=0;j<5;j++){
  sky.fillStyle=['#aea1ac','#948e9c','#7c8895','#667f8d','#547080'][j];
  sky.beginPath();sky.moveTo(0,512);
  let noise=0;
  for(let i=0;i<=2048;i+=2){
   noise=noise*.91+6*(rnd()-.5);
   const k=i+893*j;
   sky.lineTo(i,288+37*j+23*sin(k*.015)+8*cos(k*.042)+22*sin(k*.004)+noise);
  }
  sky.lineTo(2048,512);sky.fill();
 }
 function cloud(ctx,x,y,w,h,strength){
  ctx.save();ctx.globalAlpha=strength;
  for(let i=0;i<32;i++){
   const u=rnd(),radius=h*(.16+rnd()*.61)*(.3+sin(u*PI));
   const cx=x+w*(u-.5),cy=y-radius*(.4+rnd()*.5);
   ctx.save();ctx.translate(cx,cy);ctx.scale(1.7,1);
   const puff=ctx.createRadialGradient(0,0,0,0,0,radius);
   puff.addColorStop(0,'#fff7e8');puff.addColorStop(.69,'#fffdf1dc');puff.addColorStop(1,'#f7fcff00');
   rect(ctx,-radius,-radius,radius*2,radius*2,puff);ctx.restore();
  }
  ctx.restore();
 }
 for(let i=0;i<37;i++)cloud(sky,rnd()*2048,110+rnd()*138,70+rnd()*280,5+rnd()*20,.27);
 for(let i=0;i<42;i++)cloud(sky,rnd()*2048,327+rnd()*110,80+rnd()*210,12+rnd()*39,.58);
 const distant=panel(sky,-.99,1.19,.36,6,1.5);
 const mist=canvas(2048,384);
 for(let i=0;i<38;i++)cloud(mist,rnd()*2048,249+rnd()*131,160+rnd()*265,24+rnd()*59,.69);
 const close=panel(mist,-.82,1.055,.08,6,1.125,true);
 const wing=canvas(768,512);
 function polygon(fill,...pts){
  wing.fillStyle=fill;wing.beginPath();
  for(const [x,y] of pts)wing.lineTo(x,y);
  wing.closePath();wing.fill();
 }
 const wingPaint=wing.createLinearGradient(100,245,280,498);
 wingPaint.addColorStop(0,'#adbdd2');wingPaint.addColorStop(.36,'#fff9e8');wingPaint.addColorStop(1,'#98a9bd');
 polygon(wingPaint,[0,380],[477,268],[549,273],[0,482]);
 polygon('#7895a7',[0,393],[501,271],[0,398]);
 polygon('#8194ad',[0,449],[514,281],[0,454]);
 polygon('#f5f4df',[0,383],[442,278],[50,376]);
 polygon(accent,[478,269],[473,221],[493,226],[550,274]);
 polygon('#f6eedd',[483,241],[521,254],[526,259],[485,249]);
 panel(wing,-.681,1.156,-.03,1.22,.814,true);
 return {group,update(t){
  distant.position.z=.33+t*.029;close.position.z=-.59+t*.148;
  close.position.y=1.057+.012*sin(t*.94);
 }};
}

// Smooth continuous lining around a real oval opening, rolled over the seal.
// Section records give depth, longitudinal radius, height radius and corner shape.
function lining(group,center){
 const n=56,verts=[],indices=[],colors=[];
 function section(color,...profiles){
  const start=verts.length/3,tint=new T.Color(color);
  for(const [x,w,h,k] of profiles){
   for(let i=0;i<n;i++){
    const a=(i+.5)*2*PI/n,u=cos(a),v=sin(a),b=max(Math.abs(u),Math.abs(v));
    const dz=k?power(u,k):u/b,dy=k?power(v,k):v/b;
    verts.push(x,1.216+dy*h,center+dz*w);
    colors.push(tint.r,tint.g,tint.b);
   }
  }
  for(let r=1;r<profiles.length;r++)for(let j=0;j<n;j++){
   const i=start+(r-1)*n+j,p=start+(r-1)*n+(j+1)%n;
   indices.push(i,p,p+n,i,p+n,i+n);
  }
 }
 section(0xd6cec1,[-.494,.455,.541,0],[-.49,.367,.471,.58],[-.482,.319,.43,.67],[-.459,.282,.388,.71]);
 section(0xf1ede4,[-.459,.282,.388,.71],[-.454,.273,.382,.71],[-.463,.26,.366,.71],[-.49,.251,.353,.71]);
 section(0xbeb5a7,[-.49,.251,.353,.71],[-.535,.227,.336,.71],[-.543,.222,.332,.71]);
 section(0x394751,[-.543,.222,.332,.71],[-.551,.208,.318,.71],[-.561,.211,.321,.71]);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const window=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.57,side:T.DoubleSide}));
 group.add(window);
}

export function cabin(carrier='KQ'){
 const {box,place,cyl,ball,art,done}=studio('Passenger cabin',108);
 const kq=carrier==='KQ',delta=carrier==='Delta',accent=delta?0xd73249:kq?0xa72831:0xae1a55;
 const ink=delta?0x0f203e:0x162535,leather=delta?0x1b3969:0x273c4e,piping=delta?0xb6c4d6:0xc6975e;
 const walnut=delta?0x54423d:0x724628,stone=0xd9d0c2;
 const pad=(...args)=>place('cushion',...args);
 const windows=[-1.128,-.218,.692,1.602];
 for(const z of windows){
  box(-.494,1.209,z-.455,.028,1.1,.019,0xaea89c);
  pad(-.49,1.551,z,.027,.033,.205,0xe6e1d4);
  pad(-.476,1.543,z,.013,.013,.076,0x817c76);
 }
 box(-.496,.319,.07,.081,.755,4.3,0xc7bcad);
 box(-.45,.675,.07,.102,.067,4.3,walnut,'wood');
 box(-.398,.686,.07,.01,.008,4.3,piping,'metal');
 box(-.487,1.787,.07,.047,.084,4.3,stone);
 box(-.435,1.836,.07,.06,.023,4.3,0xffd8a3,'glow');
 box(-.286,1.955,.07,.53,.09,4.3,stone,'plaster',0,.54);
 box(.93,2.09,.07,2.1,.146,4.3,0xece4d7);
 box(.9,-.037,.07,3.5,.067,4.3,0x333c47,'stone');
 box(.87,1,2.044,2.9,2.2,.13,0xc4b298,'wood');
 box(.87,1.49,1.966,2.9,.028,.021,0xffdd9b,'glow');
 box(2.19,1,.114,.17,2.25,4.33,stone);
 function seat(x,z){
  pad(x,.231,z-.083,.525,.363,.511,ink);
  pad(x,.368,z-.108,.617,.149,.615,leather);
  pad(x,.415,z-.113,.566,.063,.549,delta?0x304d78:0x354b5d);
  pad(x,.93,z+.272,.666,1.11,.188,ink,'plaster',0,0,.106);
  pad(x,.917,z+.263,.644,1.116,.197,piping,'metal',0,0,.106);
  pad(x,.901,z+.237,.626,1.13,.173,leather,'plaster',0,0,.106);
  for(const sign of [-1,1]){
   const side=x+.329*sign;
   pad(side,.482,z-.066,.108,.254,.549,ink);
   pad(side,.579,z-.055,.103,.074,.523,walnut,'wood');
   pad(side,.603,z-.014,.092,.042,.418,leather);
   pad(x+sign*.283,.939,z+.158,.083,.89,.159,leather,'plaster',0,0,.105);
   pad(x+sign*.269,1.238,z+.163,.104,.301,.192,ink,'plaster',sign*.23,0,.09);
   pad(x+sign*.253,1.231,z+.064,.014,.192,.011,piping);
  }
  for(let i=-2;i<=2;i++)pad(x+i*.094,.877,z+.182,.097,.401,.109,leather,'plaster',0,0,.105);
  pad(x,1.286,z+.236,.478,.348,.183,ink,'plaster',0,0,.096);
  pad(x,1.361,z+.139,.458,.174,.043,accent,'plaster',0,0,.09);
  pad(x,1.285,z+.114,.421,.009,.005,delta?0xfbfaf7:0xeedcc2);
  if(delta)pad(x,1.316,z+.115,.424,.018,.006,ink);
 }
 seat(0,0);seat(.844,0);seat(0,1.092);seat(.844,1.092);
 // A small brass seat marker along the aisle-side shoulder.
 const tag=canvas(384,112);
 rect(tag,0,0,384,112,delta?'#11254a':'#132230');rect(tag,0,0,9,112,delta?'#e94653':kq?'#c13036':'#d12472');
 lettering(tag,delta?'DELTA  /  1A':kq?'KQ   /   1A':'Jambojet   /   1A',193,59,64,339,delta?'#ffffff':'#ffe1af');
 art(tag,.338,1.481,.214,.219,.064,PI-.57);
 pad(.321,1.477,.241,.253,.079,.047,ink,'plaster',PI-.57);
 // Sliding walnut tray, coaster, small amber bottle and linen napkin.
 pad(-.236,.692,-.583,.421,.028,.304,walnut,'wood');
 box(-.423,.654,-.575,.106,.044,.111,0x686769,'metal');
 box(-.236,.681,-.583,.412,.009,.293,piping,'metal');
 box(-.236,.666,-.57,.38,.018,.028,0x767778,'metal');
 cyl(-.364,.708,-.559,.132,.006,.132,ink);
 cyl(-.364,.713,-.559,.117,.005,.117,piping,'metal');
 pad(-.176,.712,-.604,.151,.013,.186,0xe7e0cf);
 pad(-.179,.72,-.579,.144,.011,.127,0xfff2d9);
 box(-.179,.726,-.588,.145,.002,.03,accent);
 const bottle=(y,d,h,col,finish='glass')=>cyl(-.364,y,-.559,d,h,d,col,finish);
 bottle(.724,.085,.019,0x52250e);bottle(.786,.084,.119,0x985016);
 ball(-.364,.842,-.559,.084,.044,.084,0xb9691d,'glass');
 bottle(.873,.036,.064,0x995114);bottle(.903,.043,.038,0x2b2020);
 bottle(.889,.044,.005,0xefbc58,'metal');bottle(.79,.085,.067,0xf4d9a7,'plaster');
 bottle(.819,.086,.006,0x6d3519);bottle(.757,.086,.005,0x773d1e);
 const label=canvas(256,192);rect(label,0,0,256,192,'#e7c48a');
 lettering(label,'RIFT',129,60,83,224,'#422217');
 lettering(label,'WHISKY',128,146,46,213,'#693217');
 art(label,-.332,.787,-.593,.066,.047,2.32);
 const root=done(),view=panorama(delta?'#c52942':kq?'#b12b32':'#cf2268');
 for(const z of windows)lining(root,z);
 root.add(view.group);
 const daylight=new T.PointLight(0xffe1b8,.84,2.5,2);
 daylight.position.set(.46,1.678,-.584);root.add(daylight);
 function update(time,camera){
  const t=max(0,min(8.2,time)),close=sin(t*PI/8.2)**2;
  const width=max(.38,camera.aspect),narrow=max(0,min(1,(1.14-width)/.72));
  const distance=1.51-.224*close+.16*narrow;
  const yaw=.624+.099*sin(.448*t)-.116*narrow;
  camera.position.set(sin(yaw)*distance,1.221+.032*cos(.719*t),-cos(yaw)*distance);
  camera.lookAt(-.048,1.024+.031*close+.076*narrow,-.063);
  camera.fov=max(43-2.7*close,2*Math.atan(.586/(distance*width))*180/PI);
  camera.updateProjectionMatrix();
  view.update(t);
 }
 return {root,update};
}
