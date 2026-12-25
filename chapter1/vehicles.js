import * as THREE from './three.module.js';
import {actor} from './actors.js?v=057';

// Paint, steel, rubber and chrome share one draw. The UV points into an
// eight-texel physical finish palette (green = roughness, blue = metalness).
const iron=0x30353b,black=0x191b1f,chrome=0xbfc5c7,shine=0xf1ecda,
      grey=0x82858b,glass=0x263f49,blue=0x557684,amber=0xfa8a12,
      red=0xbd2720,white=0xfff2bc,sides=[-1,1],V=THREE.Vector3;
const finishes=new THREE.DataTexture(new Uint8Array([
  255,64,72,255, 255,42,213,255, 255,92,164,255, 255,195,8,255,
  255,136,101,255, 255,52,75,255, 255,232,5,255, 255,32,128,255
]),8,1);
finishes.needsUpdate=true;
const paint=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,
 roughness:1,roughnessMap:finishes,metalness:1,metalnessMap:finishes,envMapIntensity:1.12});
const tint=new THREE.MeshStandardMaterial({color:0x45646e,metalness:.13,roughness:.106,
 envMapIntensity:1.34,transparent:true,opacity:.54,side:THREE.DoubleSide,depthWrite:false});
tint.forceSinglePass=true;
const finish=c=>c===chrome?1:c===grey?2:c===black?3:c===iron?4:
 c===amber||c===white||c===red?5:c<0x333333&&c!==glass?6:c===glass?7:0;
const colors=new Map(), wheels=new Map(), designs=new Map();
let shadowMap;
const {PI,sin,cos,abs,sqrt,max,min}=Math,TAU=PI*2;
function builder() {
  const pos=[],rgb=[],tex=[],idx=[];
  function vertex(c,p){
    if(!colors.has(c))colors.set(c,new THREE.Color(c));
    const a=colors.get(c),i=pos.length/3;
    pos.push(...p);rgb.push(a.r,a.g,a.b);tex.push((.5+finish(c))/8,.5);return i;
  }
  function tri(c,a,b,d){idx.push(vertex(c,a),vertex(c,b),vertex(c,d));}
  function face(c,a,b,d,e){
    const p=pos.length/3;for(const v of [a,b,d,e])vertex(c,v);
    idx.push(p,p+1,p+2,p,p+2,p+3);
  }
  // Independent grids retain crease lines while smoothly lighting round parts.
  function surface(c,rows,close=false){
    const base=pos.length/3,n=rows[0].length;
    for(const row of rows)for(const v of row)vertex(c,v);
    for(let i=1;i<rows.length;i++)for(let j=0;j<(close?n:n-1);j++){
      const a=base+(i-1)*n+j,b=base+(i-1)*n+(j+1)%n;
      idx.push(a,b,b+n,a,b+n,a+n);
    }
  }
  function strip(c,a,b) {
    for(let i=0;i<a.length;i++){const j=(i+1)%a.length;face(c,a[i],a[j],b[j],b[i]);}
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
      const v=right.clone().applyAxisAngle(axis,i*TAU/n);
      A.push([a[0]+v.x,a[1]+v.y,a[2]+v.z]);
      B.push([b[0]+v.x,b[1]+v.y,b[2]+v.z]);
    }
    surface(c,[A,B],true);
    for(let i=1;i<n-1;i++){tri(c,A[0],A[i],A[i+1]);tri(c,B[0],B[i+1],B[i]);}
  }
  function oval(c,x,y,z,w,h,d,n=12,m=8){
    const rows=[];
    for(let i=0;i<=m;i++){
      const a=PI*i/m,ring=[];
      for(let j=0;j<n;j++){
        const b=TAU*j/n;
        ring.push([x+w*cos(b)*sin(a),y+h*cos(a),z+d*sin(b)*sin(a)]);
      }
      rows.push(ring);
    }
    surface(c,rows,true);
  }
  // Horizontal sections [height, half width, front, back, corner radius].
  function shell(c,...rows){
    const rings=rows.map(([y,w,f,b,r])=>{
      const pts=[];
      for(let i=0;i<4;i++)for(let j=0;j<=3;j++){
        const a=(i+j/3)*PI/2;
        pts.push([(i===0||i===3?w-r:r-w)+r*cos(a),y,(i<2?b-r:f+r)+r*sin(a)]);
      }
      return pts;
    });
    surface(c,rings,true);
    for(const pts of [rings[0],rings.at(-1)])for(let i=1;i<pts.length-1;i++)tri(c,pts[0],pts[i],pts[i+1]);
  }
  function mesh(material=paint){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
    g.setIndex(idx);g.computeVertexNormals();
    const m=new THREE.Mesh(g,material);
    m.castShadow=m.receiveShadow=material===paint;
    return m;
  }
  return {box,pipe,face,shell,tri,mesh,surface,oval};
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
  const bike=kind==='bike',suv=kind==='landcruiser',r=bike?.345:suv?.415:kind==='matatu'?.386:.34;
  const {pipe,mesh,surface}=builder(),half=bike?.082:suv?.136:.102,n=bike?40:32;
  function lathe(c,...profile){
    surface(c,profile.map(([x,R])=>Array.from({length:n},(_,i)=>[x,R*cos(i*TAU/n),R*sin(i*TAU/n)])),true);
  }
  function cylinder(c,x1,x2,radius){pipe(c,[x1,0,0],[x2,0,0],radius,20);}
  const rim=bike?.24:suv?.232:.208;
  for(const s of sides){
    const H=s*half;
    lathe(black,[0,r],[H*.49,r-.002],[H*.78,r-(bike?.021:.008)],[H*.93,r-.024],
      [H,r-.05],[H,rim+.043],[H*.89,rim],[H*.68,rim-.01]);
    for(const q of [.16,.5])lathe(0x080a0d,[H*(q-.038),r-.002*q+.0009],[H*(q+.038),r-.002*q+.0009]);
    lathe(0x333538,[H*1.01,rim+.05],[H*1.012,rim+.046]);
    lathe(chrome,[H*.91,rim+.011],[H*.96,rim+.008],[H*.96,rim-.005],[H*.8,rim-.019],[H*.65,rim-.021],[0,rim-.021]);
    if(bike){
      for(let i=0;i<17;i++){
        const a=TAU*i/17;
        pipe(grey,[s*.067,.062*cos(a),.062*sin(a)],[H*.34,(rim-.018)*cos(a+s*.31),(rim-.018)*sin(a+s*.31)],.004,4);
      }
      cylinder(iron,H*.2,H,.082);cylinder(chrome,H,H*1.18,.048);
      lathe(grey,[H*.83,.075],[H*.83,.141],[H*.92,.141],[H*.92,.075]);
    }else if(suv){
      // Broken shoulder tread, six recessed vents and a six-stud hub.
      for(let i=0;i<n;i++){
        const a=TAU*(i+(s<0?.5:0))/n;
        const point=(x,t,R)=>[x*H,R*cos(a+t),R*sin(a+t)];
        surface(0x2b2d30,[[.09,.065,r+.001],[.68,0,r],[.92,-.013,r-.011],[1,-.024,r-.04]].map(
          ([x,t,R])=>[point(x,t-.051,R),point(x,t+.051,R)]));
      }
      cylinder(iron,H*.64,H*.74,rim-.014);
      for(let i=0;i<6;i++){
        const a=i*PI/3;
        pipe(grey,[H*.76,.058*cos(a),.058*sin(a)],[H*.83,.2*cos(a),.2*sin(a)],.044,6);
        pipe(chrome,[H*.95,.083*cos(a),.083*sin(a)],[H*1.14,.083*cos(a),.083*sin(a)],.012,6);
      }
      cylinder(grey,H*.76,H*1.02,.103);
      cylinder(iron,H*1.02,H*1.16,.065);
      cylinder(chrome,H*1.16,H*1.18,.04);
    }else{
      cylinder(iron,H*.71,H*.82,rim-.018);
      for(let i=0;i<12;i++){
        const t=i*PI/6;
        pipe(grey,[H*.83,.123*sin(t),.123*cos(t)],[H*.83,.192*sin(t+.13),.192*cos(t+.13)],.017,5);
      }
      lathe(chrome,[H*.74,.144],[H*.95,.143],[H*1.04,.137],[H*1.07,.12],
       [H*1.04,.105],[H*1.11,.093],[H*1.19,.075],[H*1.24,.032],[H*1.24,.001]);
      cylinder(iron,H*1.24,H*1.27,.035);
      cylinder(chrome,H*1.27,H*1.3,.021);
    }
  }
  wheels.set(kind,mesh());
  return wheels.get(kind).clone();
}

function sedan(body,brakes,mount,c,traffic) {
  const {box,face,shell,pipe,surface,oval,tri}=body;
  const panes=builder(),seat=0x382e29;
  // The continuous shoulder line rolls down beside two open wheel wells.
  const stations=[-2.231,-2.186,-2.118,-1.97,-.82,-.52,0,.57,.79,1.95,2.11,2.18,2.223];
  for(const s of sides){
    for(let i=0;i<=22;i++)stations.push(s*1.361+.39*cos(PI*i/22));
    for(const t of sides)stations.push(s*1.361+t*.397);
  }
  stations.sort((a,b)=>a-b);
  const W=z=>.91-.037*(z/2.23)**2-.074*max(0,(abs(z)-2.121)/.111)**2;
  const Y=z=>.956-.092*(z/2.23)**2-.043*max(0,(abs(z)-2.13)/.105)**2;
  const arch=z=>abs(abs(z)-1.361)<=.390001?.341+sqrt(max(0,.39**2-(abs(z)-1.361)**2)):.302;
  const section=z=>{
    const w=W(z),y=Y(z),low=arch(z);
    const side=s=>[[s*(w-.038),low,z],[s*(w-.012),low+.43*(.758-low),z],
      [s*w,.758,z],[s*(w-.005),y-.039,z],[s*(w-.022),y-.007,z],
      [s*(w-.052),y,z],[s*w*.72,y+.008,z]];
    return [...side(-1),[0,y+.024,z],...side(1).reverse()];
  };
  surface(c,stations.map(section));
  for(const z of [stations[0],stations.at(-1)]){
    const edge=section(z);for(let i=1;i<edge.length-1;i++)tri(c,edge[0],edge[i],edge[i+1]);
  }
  box(iron,0,.389,0,1.51,.256,4.382);
  for(const s of sides){
    for(const axle of sides){
      const rings=[];
      for(let i=0;i<=22;i++){
        const a=i*PI/22;
        rings.push([.383,.397,.414].map((r,j)=>{
          const z=axle*1.361+r*cos(a);
          return [s*(W(z)+[-.044,.006,-.014][j]),.34+r*sin(a),z];
        }));
      }
      surface(c,rings);
      surface(iron,rings.map(row=>[row[0],[s*.714,row[0][1],row[0][2]]]));
    }
    // Door gaps, side mouldings and chromed handles with recesses.
    for(const z of [-.91,.09,.912]){
      pipe(0x4c3928,[s*(W(z)-.004),.9,z],[s*(W(z)+.001),.75,z],.005,4);
      pipe(0x4c3928,[s*(W(z)+.001),.75,z],[s*(W(z)-.029),.358,z],.005,4);
    }
    for(const [a,b] of [[-2.12,-1.79],[-.944,.946],[1.79,2.12]]){
      pipe(iron,[s*(W(a)-.005),.617,a],[s*(W(b)-.005),.617,b],.018);
      pipe(chrome,[s*(W(a)+.009),.62,a],[s*(W(b)+.009),.62,b],.008);
    }
    pipe(chrome,[s*.876,.345,-.947],[s*.876,.345,.947],.018);
    for(const z of [-.062,.777]){
      oval(iron,s*W(z),.831,z,.015,.027,.071,10,4);
      box(chrome,s*(W(z)+.019),.849,z,.034,.021,.159);
      pipe(chrome,[s*W(z),.838,z-.063],[s*(W(z)+.018),.848,z-.063],.014);
    }
    pipe(chrome,[s*.842,1,-.878],[s*.998,1.067,-.913],.018);
    oval(chrome,s*.993,1.082,-.891,.092,.063,.057);
    oval(glass,s*.993,1.082,-.848,.078,.05,.022);
  }
  // The greenhouse is open inside. Each pane bows out very slightly.
  shell(iron,[.916,.817,-1.156,1.384,.12],[.952,.837,-1.178,1.403,.103]);
  shell(chrome,[.942,.854,-1.23,1.481,.112],[.964,.853,-1.205,1.464,.111]);
  shell(c,[1.393,.727,-.608,.874,.127],[1.42,.735,-.61,.875,.122],
     [1.465,.71,-.558,.819,.154],[1.502,.611,-.467,.727,.152],[1.523,.42,-.251,.55,.153]);
  for(const s of sides){
    const wind=s<0;
    const z0=wind?-1.207:1.458,z1=wind?-.582:.853;
    const curve=(u,v)=>[u*(.791-.11*v),.956+v*.454,
     z0*(1-v)+z1*v-s*.077*u*u+s*.017*sin(PI*v)];
    panes.surface(shine,Array.from({length:5},(_,i)=>Array.from({length:11},(_,j)=>curve(j/5-1,i/4))));
    for(const edge of sides){
      pipe(iron,curve(edge,0),curve(edge,1),.036);
      pipe(chrome,curve(edge*.975,0),curve(edge*.975,1),.013);
    }
    for(const f of [0,1]){
      for(let i=0;i<8;i++)pipe(chrome,curve(i/4-1,f),curve((i+1)/4-1,f),.011,5);
    }
    if(!wind)for(let i=1;i<=6;i++){
      const v=i/8;
      for(let j=0;j<4;j++)pipe(0x794c2f,curve(j*.47-.94,v),curve((j+1)*.47-.94,v),.0018,3);
    }
    const at=(z,t)=>[s*(.833-.126*t+.013*sin(PI*t)),.958+.445*t,z];
    const front=[-1.14,-.535],back=[1.381,.797];
    const rail=(pair,t)=>at(pair[0]+(pair[1]-pair[0])*t,t);
    panes.surface(shine,Array.from({length:6},(_,i)=>[rail(front,i/5),rail(back,i/5)]));
    for(const [a,b,w,col] of [[-1.13,-.533,.046,c],[-.733,-.659,.013,chrome],[.091,.076,.042,iron],[1.028,.706,.014,chrome],[1.345,.776,.076,c]]){
      pipe(col,at(a,0),at(b,1),w,8);
      pipe(chrome,at(a-w,0),at(b-w,1),.011);
    }
    pipe(chrome,at(-.566,1),at(.808,1),.016);
    for(const t of [0,1]){
      const pair=t?back:front;
      face(c,rail(pair,0),rail(pair,1),curveSide(t,1),curveSide(t,0));
    }
    function curveSide(rear,h){
      return [s*(.791-.11*h),.956+h*.454,rear?1.381-.605*h:-1.13+.625*h];
    }
    face(c,at(1.048,0),at(.71,1),at(.82,1),at(1.386,0));
    // Hood flutes, wipers and deck-lid seams.
    pipe(c,[s*.61,.892,-2.1],[s*.571,.958,-1.194],.011);
    pipe(black,[s*.356,.991,-1.185],[s*.356+.268,1.017,-1.134],.008);
    pipe(black,[s*.61,.94,1.489],[s*.603,.892,2.124],.006);
    // Seat shoulders and neck cushions.
    oval(seat,s*.389,.987,.207,.279,.208,.105);
    oval(0x24201e,s*.389,1.215,.254,.158,.087,.073);
  }
  box(black,0,.991,-.812,1.478,.099,.391);
  box(seat,0,1.006,.977,1.492,.178,.194);
  mount.add(panes.mesh(tint));
  // Right-hand-drive silhouette is only shown when the player gets in.
  const rider=builder();
  rider.oval(traffic?iron:0xab773e,.384,1.074,.041,.239,.189,.146);
  rider.oval(0x543321,.384,1.244,.02,.104,.122,.109);
  rider.oval(black,.384,1.311,.023,.113,.082,.124);
  if(!traffic)rider.oval(black,.384,1.306,.018,.171,.012,.183);
  for(const s of sides)rider.pipe(traffic?iron:0xad7742,[.384+s*.153,1.087,-.011],[.384+s*.147,1.031,-.396],.055);
  const occupant=rider.mesh();
  occupant.visible=traffic;mount.add(occupant);
  // Slim wraparound bumpers and recessed rear lights.
  for(const s of sides){
    const z=s<0?-2.231:2.223;
    box(chrome,0,.447,z+s*.017,1.728,.116,.11);
    box(iron,0,.446,z+s*.076,1.712,.041,.015);
    for(const t of sides){
      pipe(chrome,[t*.814,.446,z+s*.025],[t*.899,.446,z-s*.129],.058);
      box(chrome,t*.899,.447,z-s*.211,.052,.089,.19);
      box(black,t*.581,.454,z+s*.068,.058,.182,.068);
    }
    box(iron,s*.604,.686,-2.239,.45,.227,.033);
    box(chrome,s*.608,.689,-2.256,.432,.215,.02);
    const lamp=(x,y)=>[s*x,y,-2.271];
    face(white,lamp(.414,.625),lamp(.799,.593),lamp(.805,.772),lamp(.409,.789));
    for(let i=0;i<11;i++)box(0xd1caae,s*(.428+i*.035),.688,-2.274,.004,.132,.004);
    box(amber,s*.754,.544,-2.243,.159,.046,.02);
    box(chrome,s*.618,.679,2.237,.433,.227,.048);
    box(black,s*.618,.678,2.263,.409,.205,.015);
    brakes.box(red,s*.618,.647,2.277,.388,.123,.025);
    box(amber,s*.698,.741,2.277,.219,.052,.024);
    box(white,s*.505,.741,2.277,.138,.052,.024);
    for(let i=0;i<5;i++)box(0x7b2123,s*.619,.596+i*.025,2.291,.375,.004,.004);
    pipe(chrome,[s*.824,.803,2.225],[s*.014,.803,2.225],.013);
  }
  box(iron,0,.681,-2.245,.788,.295,.035);
  for(let i=0;i<7;i++)box(chrome,0,.552+i*.042,-2.267,.777,.011,.012);
  box(chrome,0,.703,-2.285,.101,.126,.018);
  box(iron,0,.703,-2.297,.081,.106,.011);
  box(iron,0,.668,2.231,.624,.189,.049);
  const plate=traffic?(c===0x9b4232?'KBN 318R':'KDL 726L'):'KML 504';
  mount.add(sign(plate,'#1a1918','#efb731',.53,.127,0,.669,2.259));
  mount.add(sign(plate,'#161616','#e8e6dc',.489,.116,0,.398,-2.331,PI));
  pipe(grey,[-.524,.243,1.947],[-.524,.241,2.287],.042);
  pipe(black,[-.524,.241,2.287],[-.524,.241,2.29],.034);
  return occupant;
}

// A tall utility wagon with a rain-gutter roof, split tailgate and rear spare.
function landCruiser(body,brakes,mount,c) {
  const {pipe,shell,box,surface,oval,tri,face}=body;
  const panes=builder(),leather=0x594333,cream=0xe6deca,accent=0xd1b378;
  const stations=[-2.294,-2.26,-2.2,-2.15,-2.07,-1.04,-.81,-.4,.15,.82,1.9,2.08,2.132,2.186,2.22];
  for(const a of sides){
    for(let i=0;i<=16;i++)stations.push(a*1.4+.472*cos(i*PI/16));
    stations.push(a*1.4-.48,a*1.4+.48);
  }
  stations.sort((a,b)=>a-b);
  const section=z=>{
    const inset=max(0,-z-2.15,z-2.08);
    const w=.957-4.1*inset**2,hood=max(0,-z-1.04)*.06;
    const d=abs(z)-1.4;
    const bottom=abs(d)<=.47201?.415+sqrt(max(0,.472**2-d*d)):.395;
    const side=s=>[[s*(w-.029),bottom,z],[s*w,.952,z],[s*(w-.012),1.096-hood,z],
      [s*(w-.025),1.147-hood,z],[s*(w-.069),1.169-hood,z],[s*w*.75,1.17-hood,z]];
    return [...side(-1),[0,1.183-hood,z],...side(1).reverse()];
  };
  surface(c,stations.map(section));
  for(const z of [stations[0],stations.at(-1)]){
    const edge=section(z);
    for(let i=1;i<edge.length-1;i++)tri(c,edge[0],edge[i],edge[i+1]);
  }
  box(black,0,.49,0,1.413,.4,4.37);
  for(const z of sides)pipe(iron,[-.8,.415,z*1.4],[.8,.415,z*1.4],.085);
  shell(c,[1.119,.931,-1.117,2.212,.09],[1.206,.91,-1.077,2.214,.091]);
  shell(black,[1.808,.865,-.613,2.134,.11],[1.842,.881,-.625,2.142,.112]);
  shell(cream,[1.84,.888,-.641,2.15,.093],[1.868,.886,-.638,2.147,.097],
    [1.938,.819,-.539,2.077,.147],[1.951,.692,-.42,1.964,.168]);

  // Right-hand-drive interior. Glass is a separate transparent draw.
  box(black,0,1.18,-.813,1.66,.153,.38);
  box(leather,0,1.24,1.49,1.54,.178,.206);
  const driver=builder();
  driver.oval(0xb47e47,.414,1.341,.019,.245,.204,.151);
  driver.oval(0x633723,.414,1.539,-.039,.111,.139,.119);
  driver.oval(black,.414,1.628,-.04,.112,.089,.127);
  driver.oval(black,.414,1.618,-.04,.174,.011,.191);
  for(const s of sides){
    driver.pipe(0xb47e47,[.414+s*.156,1.43,-.01],[.414+s*.152,1.32,-.46],.057);
    oval(leather,s*.411,1.256,.237,.295,.222,.123);
    oval(leather,s*.411,1.52,.273,.162,.101,.082);
    oval(leather,s*.455,1.386,1.496,.157,.096,.081);
    const at=(z,t)=>[s*(.908-.094*t),1.199+.628*t,z];
    const front=(x,t)=>[x*(.845-.052*t),1.201+.625*t,-1.077+.494*t+.044*x*x];
    const rear=(x,t)=>[x*(.82-.036*t),1.201+.625*t,2.208-.1*t];
    panes.face(shine,at(-1.036,0),at(2.144,0),at(2.054,1),at(-.53,1));
    panes.face(shine,rear(0,0),rear(s,0),rear(s,1),rear(0,1));
    face(c,at(-1.036,0),at(-.53,1),front(s,1),front(s,0));
    face(c,at(2.144,0),at(2.054,1),rear(s,1),rear(s,0));
    for(const [a,b,r,col] of [[-1.03,-.536,.058,c],[.052,.062,.062,iron],
        [1.03,1.033,.061,c],[1.58,1.583,.016,black],[2.121,2.033,.072,c]]){
      pipe(col,at(a,0),at(b,1),r);
      pipe(black,at(a-r,0),at(b-r,1),.011);
    }
    pipe(c,front(s,0),front(s,1),.069);
    pipe(black,front(s*.95,0),front(s*.95,1),.024);
    pipe(black,front(s*.64,.035),front(s*.64+.43,.095),.012);
    pipe(c,[s*.647,1.114,-2.179],[s*.611,1.187,-1.072],.022);
    pipe(iron,[s*.898,1.27,-.855],[s*1.087,1.33,-.855],.021);
    oval(iron,s*1.086,1.386,-.865,.126,.092,.058);
    oval(glass,s*1.086,1.386,-.827,.113,.077,.031);
    // Wide flares wrap the open wheel wells down to the running boards.
    for(const axle of sides){
      const arch=[];
      for(let i=0;i<=18;i++){
        const a=i*PI/18;
        arch.push([.464,.468,.487,.525,.541].map((r,j)=>
          [s*[.74,1.024,1.05,1.035,.932][j],.414+r*sin(a),axle*1.4+r*cos(a)]));
      }
      surface(iron,arch);
      box(black,s*.858,.349,axle*1.4+.472,.262,.235,.021);
    }
    box(iron,s*.97,.364,0,.212,.072,1.799);
    box(grey,s*1.069,.378,0,.029,.047,1.74);
    box(iron,s*.956,.563,0,.064,.143,1.767);
    box(chrome,s*.988,.626,0,.01,.013,1.724);
    box(accent,s*.959,.984,.068,.01,.022,4.258);
    box(accent,s*.957,1.008,.068,.01,.006,4.241);
    box(amber,s*.961,.961,-1.968,.031,.063,.156);
    for(const z of [-.956,.057,1.014]){
      pipe(black,[s*.923,1.187,z],[s*.958,.942,z],.006,4);
      pipe(black,[s*.958,.942,z],[s*.938,abs(z)>.9?.77:.402,z],.006,4);
    }
    for(const z of [-.135,.829]){
      oval(black,s*.947,1.065,z,.024,.037,.113,10,4);
      box(chrome,s*.983,1.08,z,.035,.033,.187);
    }
    // Raised tubular roof rack with stanchions and transverse slats.
    for(const z of [-.335,.786,1.927]){
      pipe(black,[s*.811,1.872,z],[s*.726,2.003,z],.024);
      pipe(iron,[s*.724,1.997,z],[s*.724,2.11,z],.017);
    }
    for(const y of [2.003,2.107])pipe(iron,[s*.726,y,-.411],[s*.726,y,1.985],.024);
    box(iron,s*.822,.816,2.213,.213,.562,.061);
    brakes.box(red,s*.821,.813,2.248,.179,.251,.021);
    box(amber,s*.821,1.013,2.25,.177,.119,.023);
    box(white,s*.821,.623,2.25,.177,.085,.023);
    for(const y of [.711,.765,.819,.873,.927])box(0x861815,s*.821,y,2.263,.172,.005,.006);
    for(const y of [1.252,1.712])box(iron,s*.841,y,2.202,.122,.043,.061);
    // Chrome surrounds and round recessed headlamps.
    box(iron,s*.672,.864,-2.301,.424,.346,.054);
    pipe(chrome,[s*.617,.863,-2.32],[s*.617,.863,-2.355],.149,20);
    oval(white,s*.617,.863,-2.359,.129,.129,.032,20,6);
    box(amber,s*.821,.868,-2.339,.09,.226,.034);
    box(iron,0,.532,s<0?-2.307:2.236,1.926,.194,.175);
    box(grey,0,.589,s<0?-2.393:2.322,1.914,.036,.015);
    box(white,s*.651,.507,-2.399,.212,.074,.018);
    box(black,s*.388,.569,-2.414,.104,.304,.104);
  }
  panes.surface(shine,[0,1].map(t=>Array.from({length:9},(_,i)=>[(i/4-1)*(.845-.052*t),
    1.201+.625*t,-1.077+.494*t+.044*(i/4-1)**2])));
  for(let i=0;i<9;i++){
    const z=-.41+i*.299;
    box(iron,0,2.001,z,1.482,.032,.046);
    if(!i||i===8)pipe(iron,[-.732,2.107,z],[.732,2.107,z],.024);
  }
  box(chrome,0,.864,-2.324,.955,.371,.061);
  box(black,0,.864,-2.357,.903,.314,.017);
  for(let i=0;i<6;i++)box(grey,0,.742+i*.049,-2.374,.882,.013,.027);
  mount.add(sign('TOYOTA','#f0ede2','#131a1d',.565,.123,0,.87,-2.391,PI));
  mount.add(sign('KLC 470T','#151619','#f7f3e7',.519,.125,0,.515,-2.411,PI));
  pipe(c,[.156,1.175,2.21],[.156,1.817,2.12],.041);
  pipe(black,[.149,.665,2.232],[.149,1.198,2.232],.006,4);
  pipe(black,[-.625,1.244,2.225],[-.156,1.328,2.208],.012);
  box(black,0,1.812,2.139,.451,.053,.046);
  brakes.box(red,0,1.812,2.167,.378,.031,.017);
  box(iron,-.245,.978,2.268,.536,.299,.105);
  const spare=wheel('landcruiser');
  spare.rotation.y=-PI/2;spare.position.set(-.273,1.075,2.39);mount.add(spare);
  box(black,.433,.869,2.233,.563,.185,.036);
  mount.add(sign('KLC 470T','#151619','#ffbd3e',.526,.142,.433,.869,2.255));
  mount.add(sign('LAND CRUISER','#f7e9ca','#1b2424',.564,.099,.432,1.102,2.239));
  box(chrome,.339,.726,2.24,.186,.038,.039);
  pipe(grey,[.613,.326,1.811],[.613,.302,2.311],.053);
  pipe(black,[.613,.302,2.311],[.613,.302,2.318],.044);
  const occupant=driver.mesh();occupant.visible=false;
  mount.add(panes.mesh(tint),occupant);
  return occupant;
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
  const {pipe,box,surface,oval}=body;
  // Pearl-black tank, narrow forward edge on the leather saddle and pillion pad.
  const ox=0x322724;
  const section=(z,w,h,y)=>Array.from({length:20},(_,i)=>[w*cos(i*PI/10),y+h*sin(i*PI/10),z]);
  surface(c,[section(-.595,.004,.004,.814),section(-.545,.121,.098,.827),
    section(-.448,.207,.133,.83),section(-.331,.229,.153,.813),section(-.197,.194,.134,.782),
    section(-.072,.119,.079,.741),section(.038,.038,.032,.703),section(.057,.001,.002,.697)],true);
  pipe(chrome,[0,.94,-.356],[0,.979,-.356],.049,16);
  pipe(iron,[0,.977,-.356],[0,.983,-.356],.039,16);
  surface(ox,[section(-.069,.025,.018,.731),section(-.039,.109,.041,.719),
    section(.133,.178,.061,.696),section(.246,.196,.07,.701),section(.339,.181,.078,.755),
    section(.482,.147,.062,.764),section(.59,.115,.039,.768),section(.63,.022,.001,.774)],true);
  oval(iron,0,.398,.047,.148,.189,.274);
  for(const s of sides){
    const x=s*.128;
    // Frame, fork sliders and rear shock spring.
    pipe(iron,[x,.307,-.452],[x,.846,-.543],.037);
    pipe(iron,[x,.307,-.452],[x,.299,.417],.032);
    pipe(iron,[x,.315,.02],[x,.713,.559],.034);
    pipe(iron,[x,.315,.019],[x,.345,.874],.032);
    pipe(chrome,[x,.343,.872],[x,.694,.436],.038);
    for(let i=0;i<12;i++){
      const y=.435+i*.019,z=.753-i*.0237;
      pipe(black,[x,y,z],[x,y+.011,z-.014],.05);
    }
    pipe(grey,[x,.345,-.875],[x,.659,-.74],.045,12);
    pipe(chrome,[x,.642,-.749],[x,.992,-.596],.032,12);
    pipe(chrome,[x,.982,-.599],[s*.228,1.095,-.443],.021);
    pipe(black,[s*.226,1.095,-.443],[s*.408,1.101,-.426],.027);
    for(let i=0;i<7;i++)pipe(iron,[s*(.273+i*.018),1.097,-.433],[s*(.28+i*.018),1.097,-.433],.029);
    pipe(chrome,[s*.24,1.09,-.441],[s*.372,1.08,-.519],.009);
    pipe(chrome,[s*.239,1.097,-.445],[s*.318,1.277,-.46],.012);
    oval(chrome,s*.334,1.278,-.473,.085,.056,.027);
    oval(glass,s*.334,1.278,-.455,.078,.049,.017);
    pipe(iron,[0,.311,-.199],[s*.316,.311,-.2],.028);
    pipe(chrome,[s*.186,.325,-.129],[s*.231,.311,.981],.055,16);
    pipe(chrome,[s*.207,.327,.513],[s*.237,.323,1.055],.068,16);
    pipe(black,[s*.237,.323,1.056],[s*.237,.323,1.062],.056,16);
    pipe(grey,[s*.093,.423,.056],[s*.183,.423,.056],.128,20);
    pipe(chrome,[s*.183,.423,.056],[s*.217,.423,.056],.113,20);
    pipe(iron,[s*.216,.423,.056],[s*.219,.423,.056],.086,20);
    pipe(chrome,[s*.217,.423,.056],[s*.226,.423,.056],.071,20);
    const cap=(y,x=0)=>[x,y,-.069+s*(.092+(y-.44)*.56)];
    pipe(black,cap(.404),cap(.695),.119,12);
    for(let i=0;i<9;i++){
      const y=.51+i*.023;
      pipe(i===8?chrome:grey,cap(y),cap(y+(i===8?.038:.008)),.131,14);
    }
    pipe(chrome,cap(.656,x),[s*.197,.602,s*.316-.068],.032);
    pipe(chrome,[s*.197,.602,s*.316-.068],[s*.204,.343,-.119],.032);
    for(const [y,z] of [[.701,1.008],[.741,-.692]]){
      pipe(chrome,[0,y,z],[s*.209,y,z],.014);
      oval(iron,s*.213,y,z,.048,.043,.058);
      oval(amber,s*.213,y,z+(z<0?-.04:.04),.042,.037,.026);
    }
    const guard=[];
    for(let i=0;i<=21;i++){
      const a=-1.11+2.09*i/21,row=[];
      for(let k=0;k<=8;k++){
        const u=(k-4)*.21,r=.411-.055*(u*u);
        row.push([.151*sin(u),.345+r*cos(a),s*(.875+r*sin(a))]);
      }
      guard.push(row);
      if(i&&s>0)for(const k of [0,8])pipe(chrome,guard[i-1][k],row[k],.008,4);
    }
    surface(c,guard);
  }
  pipe(chrome,[-.152,.94,-.61],[.152,.94,-.61],.034);
  oval(chrome,0,.855,-.704,.138,.138,.161,20,10);
  pipe(chrome,[0,.855,-.745],[0,.855,-.826],.139,20);
  oval(white,0,.855,-.825,.122,.121,.028,20,10);
  box(black,0,.645,1.138,.254,.152,.072);
  brakes.box(red,0,.669,1.185,.177,.069,.028);
  mount.add(sign('KBX 71','#191918','#fdc246',.253,.086,0,.559,1.191));
}

export function vehicle(kind='sedan',color) {
  const moto=kind==='bike',bus=kind==='matatu',suv=kind==='landcruiser';
  const root=new THREE.Group(),mount=new THREE.Group(),body=builder(),brakes=builder();
  root.add(footprint(moto?.78:bus||suv?2.04:1.85,moto?2.44:bus?5.24:suv?4.98:4.6),mount);
  let driver;
  if(moto)bike(body,brakes,mount,color??0x2c3641);
  else if(bus)matatu(body,brakes,mount,color??0x0c867e);
  else if(suv)driver=landCruiser(body,brakes,mount,color??0x395f50);
  else driver=sedan(body,brakes,mount,color??0xe9a33c,color!==undefined);
  // Wrecks replace the whole mesh material. Brightening the brake lights
  // must never recolour the shared charred body finish.
  const brakeMaterial=new THREE.MeshBasicMaterial({vertexColors:true});
  const lights=brakes.mesh(brakeMaterial);
  mount.add(body.mesh(),lights);
  const turns=[],r=moto?.345:bus?.386:suv?.415:.34;
  for(const side of (moto?[0]:sides)){
    for(const axle of sides){
      const pivot=new THREE.Group(),tire=wheel(kind);
      pivot.position.set(side*(bus?.91:suv?.87:.815),r,axle*(moto?.875:bus?1.649:suv?1.4:1.361));
      pivot.add(tire);mount.add(pivot);
      turns.push({pivot,tire,front:axle<0});
    }
  }
  let lean=0,shooter,occupied=driver?.visible;
  function clearShot(){
    if(shooter)shooter.root.visible=false;
    if(driver)driver.visible=occupied;
  }
  function ridingShot(yaw,elevation,t,side){
    if(!occupied||!driver||!(t>=0&&t<=1)){clearShot();return null;}
    // Only a firing player needs an articulated driver in the cabin.
    if(!shooter){shooter=actor('hero');mount.add(shooter.root);}
    driver.visible=false;shooter.root.visible=true;
    return shooter.ridingShot(yaw,elevation,t,side,kind);
  }
  function update(speed=0,steer=0,braking=false,dt=0) {
    if(shooter)clearShot();
    for(const {pivot,tire,front} of turns){
      if(front)pivot.rotation.y=-steer*(moto?.32:.428);
      tire.rotation.x=(tire.rotation.x-speed*dt/r)%(2*Math.PI);
    }
    brakeMaterial.color.setScalar(braking?2.97:.66);
    if(moto){
      lean+=(-steer*Math.min(Math.abs(speed)*.022,.37)-lean)*(1-Math.exp(-8*dt));
      mount.rotation.z=lean;
    }
  }
  update();
  return {root,mount,update,ridingShot,setDriver(visible){occupied=!!visible;clearShot();}};
}
