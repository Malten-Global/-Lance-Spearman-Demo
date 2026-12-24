import * as THREE from './three.module.js';

// Original 22 m regional aircraft in local metres. Nose points down -Z.
// Port forward entry at (-1.29,2.25,-7.5); sill is 1.40 m above the apron.
const {PI,cos,sin,abs,asin}=Math,TAU=2*PI, sides=[-1,1];
const white=0xf4f3ef,metal=0x8c999e,polished=0xd1dadf,black=0x171c23,
 dark=0x35434a,windowBlue=0x1a3544,edge=0x9ca8a9;
const skin=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,
 roughness:.39,metalness:.2,envMapIntensity:.85});
const labels=new Map();
function builder(){
 const vertices=[],indices=[],colors=[];
 let color=new THREE.Color();
 function point(c,v){
  color.set(c);vertices.push(...v);colors.push(color.r,color.g,color.b);
 }
 function surface(c,rows,closed=false){
  const start=vertices.length/3,n=rows[0].length;
  for(const row of rows)for(const p of row)point(c,p);
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<(closed?n:n-1);j++){
   const a=start+i*n+j,b=start+i*n+(j+1)%n;
   indices.push(a,b,a+n,b,b+n,a+n);
  }
 }
 function face(c,a,b,d,e){surface(c,[[a,b],[e,d]]);}
 function solid(c,shape,extrude){
  const upper=shape.map(p=>p.map((a,i)=>a+extrude[i]));
  for(let i=0;i<shape.length;i++){
   const j=(i+1)%shape.length;
   face(c,shape[i],shape[j],upper[j],upper[i]);
  }
  for(const row of [shape,upper]){
   const a=vertices.length/3;
   for(const p of row)point(c,p);
   for(let i=2;i<row.length;i++)indices.push(a,a+i-1,a+i);
  }
 }
 function cylinder(c,a,b,r,n=12){
  const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),axis=q.clone().sub(p).normalize();
  const u=new THREE.Vector3().crossVectors(axis,abs(axis.y)>.95?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize().multiplyScalar(r);
  const A=[],B=[];
  for(let i=0;i<n;i++){
   const v=u.clone().applyAxisAngle(axis,TAU*i/n);
   A.push(v.clone().add(p).toArray());B.push(v.add(q).toArray());
  }
  surface(c,[A,B],true);
  for(const row of [A,B]){
   const a0=vertices.length/3;
   for(const pt of row)point(c,pt);
   for(let j=2;j<n;j++)indices.push(a0,a0+j-1,a0+j);
  }
 }
 // Section [z, half-width, half-height, centre Y, centre X].
 function hull(c,sections,n=32){
  surface(c,sections.map(([z,w,h,y,x=0])=>Array.from({length:n},(_,j)=>
   [x+w*cos(j*TAU/n),y+h*sin(j*TAU/n),z])),true);
 }
 function mesh(){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const obj=new THREE.Mesh(g,skin);obj.castShadow=obj.receiveShadow=true;return obj;
 }
 return {surface,face,solid,cylinder,hull,mesh};
}
function lettering(text,color,width,height){
 const k=text+color+width;
 if(labels.has(k))return labels.get(k).clone();
 if(typeof document==='undefined')return new THREE.Group();
 const board=document.createElement('canvas');
 board.width=1024;board.height=Math.round(1024*height/width);
 const ctx=board.getContext('2d');if(!ctx)return new THREE.Group();
 ctx.font='bold '+Math.round(board.height*.99)+'px Arial,sans-serif';
 ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(text,board.width/2,board.height*.55,board.width*.99);
 const map=new THREE.CanvasTexture(board);map.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshLambertMaterial({map,alphaTest:.31});
 const label=new THREE.Mesh(new THREE.PlaneGeometry(width,height),material);
 labels.set(k,label);return label.clone();
}
export function aircraft(airline='KQ'){
 const turbo=airline==='Jambojet',delta=airline==='Delta';
 const red=delta?0xe13448:turbo?0xd71477:0xc52030,accent=delta?0x132e57:turbo?0x592669:0x18795f;
 const root=new THREE.Group(),h=builder(),gear=builder(),fans=[];
 const {hull,surface,face,solid,cylinder}=h;
 const Y=2.4,W=1.285,H=1.34;
 root.name=airline;
 hull(white,[[-11,.002,.002,2.079],[-10.96,.167,.156,2.079],[-10.8,.39,.327,2.097],
  [-10.55,.609,.513,2.116],[-10.09,.872,.699,2.161],[-9.57,1.069,.95,2.279],
  [-9.08,1.184,1.176,2.354],[-8.45,1.263,1.305,2.388],[-8.03,W,H,Y],
  [5.81,W,H,Y],[6.5,1.259,1.298,2.43],[7.41,1.164,1.151,2.52],
  [8.41,.949,.915,2.686],[9.26,.683,.65,2.85],[10.24,.327,.328,3.09],[10.99,.02,.018,3.184]]);
 // Swept flight-deck glass with a centre post, side windows and wipers.
 for(const s of sides){
  const cockpit=[
   [[s*.042,2.84,-10.18],[s*.047,3.243,-9.56]],
   [[s*.723,2.858,-9.82],[s*.673,3.209,-9.35]],
   [[s*1.08,2.813,-9.36],[s*.967,3.158,-9.027]],
   [[s*1.201,2.793,-8.791],[s*1.106,3.108,-8.709]]
  ];
  for(let i=1;i<cockpit.length;i++){
   const [a,b]=cockpit[i-1],[c,d]=cockpit[i];
   face(windowBlue,a,b,d,c);
   cylinder(metal,a,b,.029,6);cylinder(edge,b,d,.018,6);cylinder(edge,a,c,.016,6);
  }
  cylinder(black,[s*.151,2.855,-10.144],[s*.482,2.976,-9.922],.009,5);
  // Cabin windows follow the cylindrical skin without floating flat decals.
  const point=(z,y,d=.012)=>{
   const a=asin((y-Y)/H);return [s*(W+d)*cos(a),y,z];
  };
  function oval(z,y,w,b,col,d){
   const rows=[];
   for(let i=0;i<=10;i++){
    const a=PI*i/10,dy=b*cos(a),dz=w*sin(a);
    rows.push([point(z-dz,y+dy,d),point(z+dz,y+dy,d)]);
   }
   surface(col,rows);
  }
  function panel(z,y,w,b,col,d){
   const rows=[];for(let i=0;i<=16;i++){
    const v=y+b*(i/16-.5);
    rows.push([point(z-w/2,v,d),point(z+w/2,v,d)]);
   }
   surface(col,rows);
  }
  for(let i=0;i<21;i++){
   const z=-6.65+i*.567;
   oval(z,2.484,.151,.216,metal,.014);
   oval(z,2.484,.13,.19,windowBlue,.022);
   oval(z,2.544,.098,.09,0x385560,.028);
  }
  for(const z of [-7.5,5.39]){
   panel(z,2.25,.851,1.734,metal,.012);panel(z,2.25,.798,1.69,white,.022);
   panel(z,1.437,.795,.042,red,.033);
   oval(z,2.596,.139,.155,windowBlue,.04);panel(z,2.057,.209,.046,metal,.043);
  }
  // Dedicated coast-to-coast livery. Sweep the painted belly up to the aft door.
  if(delta){
   const rows=[],stripe=[];
   for(let i=0;i<=32;i++){
    const u=i/32,z=-7.02+12*u;
    const top=-.45+.30*u*u-.1*sin(PI*u);
    const arc=a=>[s*(W+.014)*cos(a),Y+(H+.014)*sin(a),z];
    rows.push(Array.from({length:13},(_,j)=>arc(-PI/2+(PI/2+top)*j/12)));
    stripe.push([arc(top+.036),arc(top+.092)]);
   }
   surface(accent,rows);surface(red,stripe);
  }else{
   panel(-.898,1.997,12.29,.091,red,.012);
   panel(-.898,1.905,12.29,.031,accent,.012);
  }
  const label=lettering(delta?'D E L T A':turbo?'Jambojet':'Kenya Airways',delta?'#11274c':turbo?'#c40968':'#af2028',delta?3.9:turbo?3.12:4.44,delta?.68:.55);
  label.position.set(s*1.071,3.164,-4.61);label.rotation.order='YXZ';
  label.rotation.y=s*PI/2;label.rotation.x=-.632;
  root.add(label);
  // Hollow swept wings. Spanwise sections include leading-edge roll and dihedral.
  const fy=turbo?3.39:1.476;
  function foil(x,y,z,chord,t){
   return [[.001,0],[.023,.52],[.094,.877],[.282,1],[.66,.56],[.994,.052],
    [1,-.063],[.54,-.43],[.18,-.568],[.049,-.396]].map(([u,v])=>[s*x,y+t*v,z+u*chord]);
  }
  const wing=[foil(.67,fy,-1.785,4.72,.302),foil(1.97,fy+.031,-1.497,4.18,.269),
   foil(4.18,fy+.135,turbo?-.981:-.611,3.153,.232),
   foil(9.81,fy+.536,turbo?-.023:1.416,1.558,.098),foil(10.451,fy+.603,turbo?.122:1.659,1.286,.083)];
  surface(0xc8cfd3,wing,true);
  surface(polished,wing.map(r=>r.slice(0,3)));
  const wz=turbo?.122:1.659;
  surface(red,[wing.at(-1),foil(10.621,fy+.734,wz+.153,1.142,.074),
   foil(10.798,fy+1.451,wz+.661,.692,.04)],true);
  cylinder(s<0?0xff2a22:0x10c763,[s*10.424,fy+.648,wz+.06],[s*10.533,fy+.71,wz+.131],.072);
  for(let j=1;j<wing.length;j++){
   const a=wing[j-1],b=wing[j];
   cylinder(edge,a[4],b[4],.012,5);
   cylinder(edge,b[4],b[5],.011,5);
   if(j<4)cylinder(metal,b[7],[b[5][0],b[5][1]-.045,b[5][2]+.153],.069);
  }
  // Vertical rudder, swept tailplanes and fin identifiers.
  const ht=turbo?5.91:3.177;
  surface(white,[foil(.062,ht,7.09,3.223,.158),foil(1.957,ht+.106,7.942,2.466,.114),foil(4.129,ht+.3,9.423,1.263,.058)],true);
  const code=lettering(delta?'DL':turbo?'JM':'KQ','#ffffff',1.158,.657);
  code.position.set(.144*s,5.233,9.166);code.rotation.y=s*PI/2;root.add(code);
  // Main landing gear, dampers, diagonal braces, hubs and twin tyres.
  for(const dx of [-.142,.142]){
   const x=s*1.876+dx;
   gear.cylinder(black,[x-.121,.385,1.332],[x+.121,.385,1.332],.383,24);
   gear.cylinder(metal,[x-.129,.385,1.332],[x+.129,.385,1.332],.24,18);
   gear.cylinder(dark,[x-.137,.385,1.332],[x+.137,.385,1.332],.155,14);
  }
  gear.cylinder(dark,[s*1.876,.386,1.332],[s*1.876,1.097,1.332],.098);
  gear.cylinder(polished,[s*1.876,.795,1.332],[s*1.876,fy,1.332],.076);
  gear.cylinder(metal,[s*.71,1.56,.913],[s*1.876,.604,1.332],.062);
  gear.cylinder(metal,[s*.119-.094,.287,-7.185],[s*.119+.094,.287,-7.185],.158,20);
  gear.cylinder(black,[s*.119-.089,.287,-7.185],[s*.119+.089,.287,-7.185],.287,20);
  // Each engine has a rotating fan or a six-bladed variable-pitch propeller.
  const x=s*(turbo?3.961:3.743),y=turbo?3.191:1.139,z=turbo?-3.169:-3.487;
  const fan=builder();
  if(turbo){
   hull(white,[[z,.391,.393,y,x],[z+.218,.56,.593,y,x],[-1.069,.622,.648,y,x],
    [1.083,.535,.574,y,x],[2.356,.161,.187,y,x],[2.666,.021,.011,y,x]],24);
   cylinder(dark,[x,y,z+.095],[x,y,z-.071],.41,20);
   for(let i=0;i<6;i++){
    const a=i*PI/3;
    const blade=(r,u,d)=>[r*cos(a)-u*sin(a),r*sin(a)+u*cos(a),d];
    fan.face(black,blade(.104,-.051,0),blade(.135,.127,0),blade(1.42,.153,.052),blade(1.42,-.023,.11));
    fan.face(0xffdc67,blade(1.42,-.023,.11),blade(1.42,.153,.052),blade(1.518,.13,.063),blade(1.518,-.012,.098));
   }
   fan.hull(polished,[[-.493,.007,.007,0],[-.413,.137,.137,0],[-.061,.257,.257,0],[.055,.248,.248,0]],20);
  }else{
   solid(white,[[x-.076,y+.537,z+.664],[x-.076,fy+.137,-.711],[x-.076,fy+.104,.436],[x-.076,y+.27,z+1.697]],[.152,0,0]);
   const ring=(d,r)=>[z+d,r,r,y,x];
   hull(delta?accent:white,[ring(.107,.759),ring(.347,.813),ring(1.324,.786),ring(1.978,.629)],28);
   if(delta)hull(red,[ring(.349,.817),ring(.478,.814)],28);
   hull(metal,[ring(1.941,.629),ring(2.149,.519),ring(2.512,.443)],28);
   hull(polished,[ring(.139,.761),ring(.006,.744),ring(-.061,.704),ring(-.077,.667),ring(-.02,.643),ring(.191,.641)],28);
   cylinder(black,[x,y,z+.215],[x,y,z+.35],.65,28);
   cylinder(black,[x,y,z+2.491],[x,y,z+2.535],.439,24);
   hull(dark,[ring(2.51,.261),ring(2.86,.087),ring(2.932,.001)],20);
   for(let i=0;i<21;i++){
    const a=TAU*i/21;
    const blade=(r,u,d)=>[r*cos(a+u),r*sin(a+u),d];
    fan.face(metal,blade(.133,0,.101),blade(.64,.29,.056),blade(.638,.476,.181),blade(.132,.157,.178));
   }
   fan.hull(dark,[[-.076,.003,.003,0],[.005,.105,.105,0],[.22,.173,.173,0]],18);
  }
  const rotor=fan.mesh();
  rotor.position.set(x,y,z-(turbo?.17:0));fans.push(rotor);root.add(rotor);
 }
 solid(delta?accent:red,[[-.128,3.181,5.828],[-.128,6.95,8.89],[-.128,6.95,10.356],[-.128,3.181,10.595]],[.256,0,0]);
 for(const s of sides){
  const x=.132*s;
  if(delta){
   face(red,[x,3.52,6.118],[x,4.069,6.64],[x,4.71,10.494],[x,4.087,10.523]);
   face(red,[x,6.30,8.38],[x,6.95,8.89],[x,6.95,10.356],[x,6.57,10.372]);
   face(white,[x,6.14,8.236],[x,6.205,8.288],[x,6.47,10.377],[x,6.405,10.381]);
  }else face(accent,[x,3.64,6.29],[x,4.069,6.64],[x,4.71,10.494],[x,4.413,10.513]);
  face(white,[x,4.07,6.644],[x,4.16,6.723],[x,4.794,10.493],[x,4.71,10.494]);
 }
 gear.cylinder(metal,[0,.287,-7.185],[0,1.612,-7.231],.089);
 gear.cylinder(polished,[0,.492,-7.215],[0,1.445,-6.288],.053);
 const undercarriage=gear.mesh();root.add(h.mesh(),undercarriage);
 let retract=0;
 function update(dt=0,airborne=false){
  for(const fan of fans)fan.rotation.z=(fan.rotation.z+dt*(airborne?58:17))%TAU;
  retract=Math.max(0,Math.min(1,retract+dt*(airborne?.6:-1)));
  undercarriage.visible=retract<.96;
  undercarriage.position.y=1.56*retract;
  undercarriage.scale.y=1-.93*retract;
 }
 return {root,update};
}
