import * as THREE from './three.module.js';

// Coordinates are metres. All trim is baked into the body mesh. A wheel,
// including the chrome and spokes, is a single reusable piece of geometry.
const iron=0x272d34, black=0x15191f, chrome=0xc2cdd2, shine=0xf4f6ec,
      grey=0x73818c, glass=0x213748, blue=0x426170, amber=0xff9a19,
      red=0xa72121, white=0xfff8ce, sides=[-1,1], V=THREE.Vector3;
const paint=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const colors=new Map(), wheels=new Map(), designs=new Map();
let shadowMap;

function builder() {
  const pos=[],rgb=[];
  function tri(c,a,b,d) {
    if(!colors.has(c))colors.set(c,new THREE.Color(c));
    const color=colors.get(c);
    for(const p of [a,b,d]){pos.push(...p);rgb.push(color.r,color.g,color.b);}
  }
  function face(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e);}
  function strip(c,a,b) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      face(c,a[i],a[j],b[j],b[i]);
    }
  }
  function rect(x,y,z,w,d){
    return [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
  }
  function box(c,x,y,z,w,h,d){
    const a=rect(x,y-h/2,z,w,d),b=rect(x,y+h/2,z,w,d);
    strip(c,a,b);face(c,...a);face(c,...b);
  }
  function pipe(c,a,b,r,n=8){
    const axis=new V(...b).sub(new V(...a)).normalize();
    const right=new V().crossVectors(axis,Math.abs(axis.y)>.95?new V(1,0,0):new V(0,1,0)).normalize().multiplyScalar(r);
    const A=[],B=[];
    for(let i=0;i<n;i++){
      const v=right.clone().applyAxisAngle(axis,i*2*Math.PI/n);
      A.push([a[0]+v.x,a[1]+v.y,a[2]+v.z]);
      B.push([b[0]+v.x,b[1]+v.y,b[2]+v.z]);
    }
    strip(c,A,B);
    for(let i=1;i<n-1;i++){tri(c,A[0],A[i],A[i+1]);tri(c,B[0],B[i+1],B[i]);}
  }
  // Rounded, bevelled horizontal sections [height, half-width, front, back, bevel].
  function shell(c,...rows){
    let prev;
    for(const [y,w,f,b,t] of rows){
      const pts=[[-w+t,y,f],[w-t,y,f],[w,y,f+t],[w,y,b-t],[w-t,y,b],[-w+t,y,b],[-w,y,b-t],[-w,y,f+t]];
      if(prev)strip(c,prev,pts);
      if(!prev||y===rows[rows.length-1][0]){
        for(let i=1;i<pts.length-1;i++)tri(c,pts[0],pts[i],pts[i+1]);
      }
      prev=pts;
    }
  }
  function mesh(material=paint){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();
    return new THREE.Mesh(g,material);
  }
  return {box,pipe,face,shell,tri,mesh};
}

function footprint(width,length) {
  if(!shadowMap){
    const a=new Uint8Array(64*64*4);
    for(let i=0;i<4096;i++){
      const x=Math.abs((i%64-31.5)/32),z=Math.abs(((i>>6)-31.5)/32);
      const edge=Math.sqrt(Math.max(0,x-.45)**2+Math.max(0,z-.55)**2);
      a.set([14,17,24,160*Math.max(0,1-edge/.44)**2],i*4);
    }
    shadowMap=new THREE.DataTexture(a,64,64);
    shadowMap.magFilter=THREE.LinearFilter;shadowMap.needsUpdate=true;
  }
  const m=new THREE.Mesh(new THREE.PlaneGeometry(width*1.78,length*1.48),
    new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  m.rotation.x=-Math.PI/2;m.position.y=.034;
  return m;
}

// Plates and destination boards use original canvas lettering, no network assets.
function sign(text,fg,bg,w,h,x,y,z,angle=0,italic=false) {
  const key=[text,fg,bg,w,h,italic].join('/');
  if(!designs.has(key)){
    let material;
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
      const g=canvas.getContext('2d');
      if(g){
        g.fillStyle=bg;g.fillRect(0,0,512,128);
        g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(5,5,502,118);
        g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
        g.font=(italic?'italic ':'')+'900 104px Arial, sans-serif';
        g.fillText(text,256,70,466);
        const tex=new THREE.CanvasTexture(canvas);
        tex.colorSpace=THREE.SRGBColorSpace;
        material=new THREE.MeshBasicMaterial({map:tex});
      }
    }
    designs.set(key,new THREE.Mesh(new THREE.PlaneGeometry(w,h),material||new THREE.MeshBasicMaterial({color:bg})));
  }
  const m=designs.get(key).clone();
  m.position.set(x,y,z);m.rotation.y=angle;return m;
}

function wheel(kind) {
  if(wheels.has(kind))return wheels.get(kind).clone();
  const bike=kind==='bike',r=bike?.345:kind==='matatu'?.386:.34;
  const {pipe,mesh}=builder(), half=bike?.082:.112;
  function cylinder(c,x1,x2,radius){pipe(c,[x1,0,0],[x2,0,0],radius,16);}
  cylinder(black,-half,half,r);
  for(const s of sides){
    cylinder(0x282b31,s*half,s*(half+.007),r*.87);
    cylinder(chrome,s*(half+.007),s*(half+.013),r*.675);
    cylinder(iron,s*(half+.013),s*(half+.017),r*.575);
    for(let i=0;i<(bike?10:6);i++){
      const t=i*Math.PI*2/(bike?10:6),x=s*(half+.02);
      pipe(chrome,[x,0,0],[x,Math.sin(t)*r*.58,Math.cos(t)*r*.58],bike?.008:.018,4);
    }
    cylinder(grey,s*(half+.02),s*(half+.035),r*(bike?.29:.4));
    cylinder(chrome,s*(half+.035),s*(half+.053),r*(bike?.16:.29));
    if(!bike)cylinder(iron,s*(half+.053),s*(half+.06),.046);
  }
  wheels.set(kind,mesh());
  return wheels.get(kind).clone();
}

function sedan(body,brakes,mount,c) {
  const {box,face,shell,pipe}=body;
  shell(iron,[.225,.78,-2.13,2.08,.12],[.36,.86,-2.19,2.17,.13]);
  shell(c,[.33,.852,-2.18,2.17,.13],[.695,.919,-2.244,2.24,.115],
    [.883,.9,-2.205,2.17,.12],[.93,.83,-1.21,1.49,.1]);
  // Chrome waistline and sloped blue glass with two-tone sky reflection.
  shell(chrome,[.921,.857,-1.245,1.51,.08],[.957,.861,-1.23,1.48,.08]);
  shell(glass,[.955,.846,-1.22,1.48,.09],[1.34,.728,-.675,.91,.085],
    [1.427,.702,-.55,.794,.092]);
  shell(c,[1.406,.739,-.59,.845,.087],[1.474,.712,-.546,.806,.1],
    [1.501,.596,-.438,.69,.109]);
  for(const s of sides){
    for(const [lower,upper] of [[-1.16,-.54],[.16,.116],[1.41,.795]]){
      const p=[s*.831,.951,lower],q=[s*.709,1.416,upper];
      pipe(c,p,q,lower>1?.076:.046,5);
      pipe(chrome,[s*.858,.951,lower],[s*.732,1.41,upper],.012,4);
    }
    face(blue,[s*.842,.992,-1.005],[s*.842,.992,-.718],[s*.722,1.372,-.19],[s*.722,1.372,-.484]);
    face(blue,[s*.842,.992,.396],[s*.842,.992,.53],[s*.723,1.37,1.0-.303],[s*.723,1.37,.539]);
    pipe(chrome,[s*.702,1.39,.868],[s*.828,.966,1.47],.016,4);
    box(iron,s*.91,.628,0,.018,.04,4.24);
    box(chrome,s*.921,.637,0,.013,.015,4.22);
    box(chrome,s*.881,.36,0,.022,.046,2.35);
    for(const z of [-.045,.931])box(chrome,s*.919,.808,z,.037,.036,.183);
    for(const z of [-.926,.132,1.127])pipe(0x755321,[s*.908,.871,z],[s*.887,.455,z],.006,4);
    pipe(chrome,[s*.793,1.013,-.877],[s*.965,1.047,-.889],.025);
    box(iron,s*.971,1.062,-.887,.152,.094,.109);
    box(chrome,s*.971,1.062,-.828,.145,.085,.01);
    box(iron,s*.632,.698,-2.238,.472,.246,.044);
    box(white,s*.633,.705,-2.269,.408,.181,.026);
    box(amber,s*.801,.54,-2.243,.124,.047,.017);
    box(chrome,s*.65,.693,2.242,.463,.213,.04);
    brakes.box(0xdb2320,s*.653,.685,2.272,.404,.138,.033);
    box(amber,s*.781,.782,2.274,.139,.046,.034);
    box(white,s*.48,.777,2.27,.09,.048,.038);
    box(iron,s*.559,.451,2.277,.069,.204,.078);
    box(chrome,s*.522,.893,-1.624,.02,.013,.81);
  }
  for(const s of sides){
    box(chrome,0,.447,s*2.245,1.824,.117,.115);
    box(iron,0,.446,s*2.306,1.712,.046,.014);
  }
  box(iron,0,.691,-2.257,.764,.32,.043);
  for(let i=0;i<5;i++)box(chrome,0,.578+i*.053,-2.282,.734,.012,.012);
  box(chrome,0,.716,-2.292,.105,.129,.018);
  box(iron,0,.716,-2.304,.074,.098,.014);
  box(chrome,0,.868,2.202,1.665,.024,.026);
  box(iron,0,.687,2.251,.636,.194,.045);
  mount.add(sign('KML 504','#181d20','#ffcd45',.556,.137,0,.682,2.279));
  mount.add(sign('KML 504','#151515','#f0efde',.455,.115,0,.378,-2.325,Math.PI));
  pipe(grey,[-.56,.272,1.92],[-.56,.272,2.282],.046);
  pipe(black,[-.56,.272,2.279],[-.56,.272,2.29],.036);
}

function matatu(body,brakes,mount,c) {
  const {box,shell,face,pipe}=body;
  shell(iron,[.253,.865,-2.48,2.48,.09],[.488,.993,-2.513,2.529,.106]);
  shell(c,[.435,.993,-2.54,2.553,.073],[1.174,1.012,-2.536,2.546,.074]);
  shell(glass,[1.172,1.005,-2.53,2.54,.088],[2.02,.943,-2.061,2.507,.08]);
  shell(shine,[2.01,.961,-2.1,2.528,.1],[2.139,.954,-2.042,2.51,.13],[2.226,.79,-1.84,2.395,.12]);
  for(const s of sides){
    box(0xf9c52c,s*1.013,1.013,.025,.02,.169,4.917);
    for(let j=0;j<5;j++){
      const z=-1.307+j*.93;
      pipe(iron,[s*1.006,1.166,z],[s*.95,2.017,z],.046,4);
      if(j<4)face(blue,[s*.982,1.533,z+.09],[s*.982,1.533,z+.28],[s*.953,1.973,z+.58],[s*.953,1.973,z+.39]);
    }
    pipe(shine,[s*.971,1.169,-2.454],[s*.927,2.04,-2.033],.053,5);
    for(let i=0;i<4;i++){
      const z=.71+i*.319;
      face(i%2?white:0xf05537,[s*1.009,.546,z],[s*1.009,.546,z+.186],[s*1.021,1.146,z+.586],[s*1.021,1.146,z+.4]);
    }
    box(iron,s*.814,.886,-2.545,.317,.216,.074);
    box(white,s*.814,.886,-2.586,.27,.147,.022);
    box(iron,s*.883,.821,2.562,.171,.64,.039);
    brakes.box(red,s*.883,.797,2.592,.139,.456,.027);
    box(amber,s*.883,1.073,2.59,.132,.101,.027);
    box(iron,0,.448,s*2.554,1.99,.14,.131);
    mount.add(sign('NAIROBI','#211a30','#ffdb3f',1.833,.338,s*1.023,.736,-.513,s*Math.PI/2,true));
  }
  box(iron,0,.807,-2.555,1.201,.417,.066);
  for(let i=0;i<3;i++)box(chrome,0,.715+i*.081,-2.601,1.099,.023,.015);
  box(0xfbd24d,0,1.069,2.562,1.572,.134,.037);
  mount.add(sign('CBD   46','#f9ce26','#151c25',1.6,.34,0,1.77,2.55,0,true));
  mount.add(sign('46   CITY','#fff5c9','#192231',1.58,.287,0,1.958,-2.207,Math.PI,true));
  mount.add(sign('KCH 046N','#191617','#ffd03c',.551,.145,0,.726,2.575));
}

function bike(body,brakes,mount,c) {
  const {pipe,box,shell,face}=body;
  // A teardrop tank, narrow saddle and bright V-twin.
  shell(c,[.633,.12,-.501,.036,.062],[.802,.213,-.568,.04,.09],[.923,.163,-.506,-.044,.082],[.95,.085,-.411,-.212,.03]);
  pipe(chrome,[0,.943,-.355],[0,.969,-.355],.054);
  shell(black,[.644,.136,-.05,.552,.075],[.753,.165,-.069,.573,.07]);
  box(iron,0,.754,.476,.29,.102,.238);
  box(chrome,0,.431,.064,.346,.267,.384);
  for(const s of sides){
    const x=s*.128;
    pipe(iron,[x,.35,-.493],[x,.823,-.554],.047);
    pipe(iron,[x,.35,-.493],[x,.371,.46],.042);
    pipe(iron,[x,.354,.063],[x,.768,.563],.044);
    pipe(iron,[x,.369,.012],[x,.344,.873],.04);
    pipe(grey,[x,.343,.872],[x,.688,.407],.042);
    pipe(chrome,[x,.409,.769],[x,.688,.407],.027);
    pipe(grey,[x,.347,-.88],[x,.66,-.743],.052);
    pipe(chrome,[x,.615,-.758],[x,.962,-.586],.035);
    pipe(chrome,[x,.946,-.578],[s*.251,1.091,-.425],.024);
    pipe(black,[s*.22,1.09,-.43],[s*.403,1.09,-.43],.035);
    pipe(chrome,[s*.249,1.09,-.429],[s*.3,1.262,-.476],.012);
    box(grey,s*.304,1.266,-.476,.134,.086,.031);
    pipe(grey,[0,.308,-.171],[s*.292,.308,-.171],.033);
    pipe(iron,[x,.243,.054],[x,.243,.908],.057);
    pipe(chrome,[s*.218,.273,-.131],[s*.218,.316,1.043],.061);
    pipe(black,[s*.218,.316,1.044],[s*.218,.316,1.048],.049);
    pipe(chrome,[s*.161,.416,.061],[s*.207,.416,.061],.115,12);
    for(let i=0;i<4;i++)
      box(i%2?grey:chrome,s*.135,.51+i*.042,-.021,.124,.04,.34+i*.047);
    for(let j=0;j<2;j++){
      const z=j?.98:-.743;
      pipe(iron,[0,.703,z],[s*.242,.703,z],.018);
      box(amber,s*.221,.703,z,.092,.065,.083);
    }
    // Curved mudguards over the tyres.
    for(let i=0;i<8;i++){
      const l=-.926+i*.206,t=l+.206;
      const f=(a,x)=>[x,.345+.399*Math.cos(a),s*(.875+.399*Math.sin(a))];
      face(c,f(l,-.124),f(t,-.124),f(t,.124),f(l,.124));
      if(s>0)for(const side of sides)pipe(chrome,f(l,.124*side),f(t,.124*side),.013,4);
    }
  }
  pipe(chrome,[0,.85,-.605],[0,.85,-.807],.145,12);
  pipe(white,[0,.85,-.809],[0,.85,-.823],.123,12);
  box(iron,0,.642,1.112,.259,.156,.086);
  brakes.box(red,0,.672,1.16,.189,.084,.033);
  mount.add(sign('KBX 71','#1a1c20','#ffd43f',.271,.092,0,.528,1.161));
}

export function vehicle(kind='sedan',color) {
  const moto=kind==='bike',bus=kind==='matatu';
  const root=new THREE.Group(),mount=new THREE.Group(),body=builder(),brakes=builder();
  root.add(footprint(moto?.78:bus?2.04:1.85,moto?2.44:bus?5.24:4.6),mount);
  if(moto)bike(body,brakes,mount,color??0x272832);
  else if(bus)matatu(body,brakes,mount,color??0x0c867e);
  else sedan(body,brakes,mount,color??0xe59a21);
  const lights=brakes.mesh(new THREE.MeshBasicMaterial({vertexColors:true}));
  mount.add(body.mesh(),lights);
  const turns=[],r=moto?.345:bus?.386:.34;
  for(const side of (moto?[0]:sides)){
    for(const axle of sides){
      const pivot=new THREE.Group(),tire=wheel(kind);
      pivot.position.set(side*(bus?.91:.815),r,axle*(moto?.875:bus?1.649:1.361));
      pivot.add(tire);mount.add(pivot);
      turns.push({pivot,tire,front:axle<0});
    }
  }
  let lean=0;
  function update(speed=0,steer=0,braking=false,dt=0) {
    for(const {pivot,tire,front} of turns){
      if(front)pivot.rotation.y=-steer*(moto?.32:.428);
      tire.rotation.x=(tire.rotation.x-speed*dt/r)%(2*Math.PI);
    }
    lights.material.color.setScalar(braking?2.97:.66);
    if(moto){
      lean+=(-steer*Math.min(Math.abs(speed)*.022,.37)-lean)*(1-Math.exp(-8*dt));
      mount.rotation.z=lean;
    }
  }
  update();
  return {root,mount,update};
}
