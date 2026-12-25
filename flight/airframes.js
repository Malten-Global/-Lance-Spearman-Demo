import * as THREE from '../chapter1/three.module.js';

// Airfield models in metres. Local -Z points forward; the contact plane is y = 0.
const {PI,cos,sin,abs}=Math, TAU=2*PI, sides=[-1,1];
const white=0xfbf5e4, trim=0xd4dad5, navy=0x152c48, navy2=0x2b4760,
      orange=0xff6516, gold=0xffb51d, tire=0x131b24, steel=0x536776,
      silver=0xb8c8ce, dark=0x0c1721, glass=0x13384e, sky=0x609ab1;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Batch all fixed parts together. A moving assembly costs just one extra mesh.
function assembly(parent,name,material={}) {
  const points=[], colors=[], tint=new THREE.Color();
  function vertex(c,p) {
    tint.setHex(c);
    points.push(...p); colors.push(tint.r,tint.g,tint.b);
  }
  function face(c,a,b,d,e,top=c) {
    vertex(c,a);vertex(c,b);vertex(top,d);
    if(e){vertex(c,a);vertex(top,d);vertex(top,e);}
  }
  function cap(c,row) {
    for(let i=2;i<row.length;i++) face(c,row[0],row[i-1],row[i]);
  }
  function bridge(c,a,b) {
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      face(c,a[i],a[j],b[j],b[i]);
    }
  }
  function plate(c,row,offset) {
    const end=row.map(p=>p.map((v,i)=>v+offset[i]));
    bridge(c,row,end);cap(c,row);cap(c,end);
  }
  function tube(c,a,b,r,r2=r,n=8) {
    const axis=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const u=new THREE.Vector3().crossVectors(axis,
      abs(axis.y)>.96?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize();
    const ring=(p,radius)=>Array.from({length:n},(_,i)=>{
      const v=u.clone().applyAxisAngle(axis,i*TAU/n).multiplyScalar(radius);
      return [p[0]+v.x,p[1]+v.y,p[2]+v.z];
    });
    const l=ring(a,r), h=ring(b,r2);
    bridge(c,l,h);cap(c,l);cap(c,h);
  }
  // Longitudinal elliptical sections [z, centre y, half width, half height, centre x].
  function pod(c,rows,n=14) {
    const rings=rows.map(([z,y,w,h,x=0])=>Array.from({length:n},(_,i)=>
       [x+w*cos(i*TAU/n),y+h*sin(i*TAU/n),z]));
    cap(c,rings[0]);cap(c,rings.at(-1));
    for(let i=1;i<rings.length;i++) bridge(c,rings[i-1],rings[i]);
  }
  function finish() {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,
      roughness:.44,metalness:.18,envMapIntensity:.7,...material});
    const obj=new THREE.Mesh(geo,mat);
    obj.name=name; obj.castShadow=obj.receiveShadow=true;
    parent.add(obj); return obj;
  }
  return {face,bridge,cap,plate,tube,pod,finish};
}

// Narrow block lettering follows any surface supplied as a parametric patch.
const glyphs={
  '5':['1111','1000','1000','1111','0001','0001','1111'],
  'Y':['1001','1001','1001','0110','0110','0110','0110'],
  '-':['0000','0000','0000','1111','0000','0000','0000'],
  'L':['1000','1000','1000','1000','1000','1000','1111'],
  'S':['0111','1000','1000','0110','0001','0001','1110'],
  '1':['0010','0110','1010','0010','0010','0010','1111'],
  '2':['1111','0001','0001','1111','1000','1000','1111']
};
function lettering(b,color,text,p) {
  const cols=text.length*5-1;
  [...text].forEach((k,i)=>glyphs[k].forEach((row,j)=>{
    const t=j/7, v=(j+1)/7;
    for(const block of row.matchAll(/1+/g)){
      const l=(i*5+block.index)/cols, r=l+block[0].length/cols;
      b.face(color,p(l,t),p(r,t),p(r,v),p(l,v));
    }
  }));
}

// Half-sections from keel to crown. Glass, framing and paint share panel edges.
function cabin(b,rows,paint) {
  for(const s of sides) {
    const rings=rows.map(([z,w,low,sill,header,roof])=>{
      const point=(x,y)=>[s*x*w,y,z];
      return [point(0,low), point(.65,low+(sill-low)*.06),
        point(.9,low+(sill-low)*.29), point(1,sill),point(.94,header),
        point(.73,header+(roof-header)*.8),point(0,roof)];
    });
    for(let i=0;i<rows.length-1;i++) {
      const a=rings[i], d=rings[i+1];
      const panel=(j,u,v,off=0)=>{
        const p=mix(mix(a[j],a[j+1],v),mix(d[j],d[j+1],v),u);
        p[0]+=off*s;return p;
      };
      function stripe(c,j,l,r,h,k=h) {
        b.face(c,panel(j,0,l,.004),panel(j,1,r,.004),
          panel(j,1,r+k,.004),panel(j,0,l+h,.004));
      }
      function window(j,left,right,lower,upper,top=sky) {
        const p=(u,v)=>panel(j,u,v,.008);
        const a=p(left,lower), b0=p(right,lower), c=p(right,upper), d=p(left,upper);
        b.face(glass,a,b0,c,d,top);
        for(const [p,q] of [[a,b0],[b0,c],[c,d],[d,a]]) b.tube(dark,p,q,.021,.021,6);
      }
      paint({s,i,a,d,panel,stripe,window});
    }
    for(const row of [rings[0],rings.at(-1)])b.cap(steel,row);
  }
}

// Solid, swept airfoil panels. Profile control points describe the chord and camber.
function wing(b,sections) {
  const rings=sections.map(([x,y,lead,trail,t])=>[
    [0,0],[.04,.45],[.24,.63],[.63,.4],[.74,.27],[1,.025],
    [1,-.05],[.65,-.21],[.18,-.4],[.04,-.31]
  ].map(([u,v])=>[x,y+t*v,lead+(trail-lead)*u]));
  b.cap(white,rings[0]);
  for(let i=1;i<rings.length;i++) {
    const c=sections[i][5];
    b.bridge(c,rings[i-1],rings[i]);
    b.tube(c===white?steel:navy,rings[i-1][4],rings[i][4],.008,.008,5);
  }
  b.cap(sections.at(-1)[5],rings.at(-1));
  return rings;
}

function plane(b,nav) {
  cabin(b,[
    [-2.79,.25,1.04,1.32,1.42,1.49],[-2.57,.48,.88,1.36,1.50,1.56],
    [-1.58,.6,.73,1.44,1.55,1.60],[-.91,.64,.70,1.44,2.03,2.18],
    [.02,.64,.70,1.44,2.03,2.18],[.68,.60,.77,1.44,2.01,2.13],
    [1.49,.475,.93,1.46,1.58,1.65],[3.55,.23,1.20,1.49,1.56,1.60],
    [4.81,.085,1.32,1.49,1.53,1.56]
  ],({s,i,a,d,panel,stripe,window})=>{
    const wrap=i===2||i===5;
    for(let j=0;j<6;j++) {
      const tinted=wrap&&j>=3;
      b.face(tinted?glass:j===0?trim:white,a[j],d[j],d[j+1],a[j+1],
        tinted?(j===3?0x356982:sky):undefined);
    }
    if(wrap) {
      for(let k=3;k<=5;k++){
        b.tube(navy,a[k],a[k+1],.019); b.tube(navy,d[k],d[k+1],.019);
      }
      for(const k of [3,4,6])b.tube(navy,a[k],d[k],.021);
    }
    if(i===3||i===4) {
      window(3,.048,.951,.04,.98);
      b.tube(steel,a[2],a[3],.008);
      b.tube(silver,panel(2,.72,.9,.018),panel(2,.86,.9,.018),.019);
    }
    const band=[.18,.22,.28,.29,.29,.31,.36,.57,.66];
    stripe(navy,2,band[i],band[i+1],.31);
    stripe(orange,2,band[i]+.36,band[i+1]+.36,.12);
    if(i===6) lettering(b,navy,'5Y-LS1',(u,v)=>panel(2,.05+.52*(s>0?1-u:u),.31*(1-v),.013));
  });
  // Wing sweep and outer taper with matching tip liveries.
  for(const s of sides) {
    const front=-1.30,back=.47;
    const rings=wing(b,[
      [0,2.19,front,back,.205],[s*2.52,2.25,front,back,.19,white],
      [s*4.43,2.31,-1.21,.30,.162,white],[s*4.56,2.315,-1.20,.29,.16,navy],
      [s*4.68,2.32,-1.195,.28,.16,white],[s*5.12,2.34,-1.17,.23,.148,orange],
      [s*5.24,2.345,-1.16,.21,.14,white],[s*5.48,2.36,-1.10,.15,.117,navy],
      [s*5.53,2.36,-1.04,.085,.082,navy]
    ]);
    const mark=(u,v)=>mix(mix(rings[0][2],rings[1][2],u),mix(rings[0][3],rings[1][3],u),v);
    if(s===1)lettering(b,navy,'5Y-LS1',(u,v)=>{
      const p=mark(.31+.63*u,.115+.68*v);p[1]+=.009;return p;
    });
    b.tube(steel,rings[1][4],rings[1][5],.009);
    b.tube(white,[s*.53,.83,-.94],[s*3.05,2.23,-.78],.045,.035);
    b.tube(navy,[s*.53,.83,-.94],[s*.83,1,-.92],.065,.043);
    b.tube(navy,[s*.73,2.305,-.53],[s*.73,2.32,-.53],.076);
    nav([s*5.515,2.38,-.82],s<0?0xff1d15:0x1cfb7a,.055);
    // Horizontal stabilizers, wheel spring legs and streamlined fairings.
    wing(b,[[0,1.48,3.45,4.74,.105],[s*1.42,1.5,3.83,4.79,.088,white],
      [s*1.62,1.5,3.88,4.79,.082,orange],[s*1.82,1.5,3.95,4.76,.067,navy]]);
    b.plate(trim,[[s*.43,.8,-.12],[s*.43,.8,.15],[s*1.24,.21,.38],[s*1.24,.21,.24]],[0,.054,0]);
    b.tube(tire,[s*.42,1.24,-2.64],[s*.42,1.24,-2.58],.101);
    b.tube(dark,[s*.24,1.385,-2.78],[s*.24,1.385,-2.64],.093,.12);
    b.tube(steel,[s*.29,.83,-1.73],[s*.35,.69,-1.7],.047);
  }
  nav([0,1.145,-2.795],0xfff6c4,.07);
  b.tube(silver,[0,.89,-2.1],[0,.2,-2.14],.047);
  for(const [x,z,r] of [[0,-2.14,.163],[-1.24,.30,.206],[1.24,.30,.206]]) {
    b.tube(tire,[x-.084,r,z],[x+.084,r,z],r,r,18);
    b.tube(steel,[x-.092,r,z],[x+.092,r,z],r*.55,r*.55,16);
    b.tube(silver,[x-.097,r,z],[x+.097,r,z],r*.28);
    b.pod(white,[[z-r*1.3,r*1.24,.054,.055,x],[z-.05,r*1.42,.126,r*.75,x],
      [z+.1,r*1.42,.131,r*.72,x],[z+r*1.9,r*1.32,.026,.027,x]],10);
  }
  b.tube(silver,[0,1.295,-2.90],[0,1.295,-2.77],.168,.18,18);
  b.tube(navy,[0,1.295,-2.91],[0,1.295,-3.10],.164,.035,18);
  // Swept fin, inset rudder and warning beacon.
  const fin=(c,p)=>b.plate(c,p.map(([z,y])=>[-.046,y,z]),[.092,0,0]);
  fin(white,[[2.89,1.52],[3.98,1.91],[4.99,1.91],[4.9,1.44]]);
  fin(navy,[[3.9,1.90],[4.33,2.59],[5.14,2.59],[4.99,1.9]]);
  fin(orange,[[4.33,2.59],[4.44,2.76],[5.18,2.76],[5.14,2.59]]);
  for(const s of sides) {
    b.face(orange,[s*.05,1.55,3.55],[s*.05,1.68,3.55],[s*.05,2.36,5.073],[s*.05,2.04,5]);
    b.face(white,[s*.051,1.74,3.58],[s*.051,1.77,3.64],[s*.051,2.5,5.10],[s*.051,2.43,5.095]);
    b.tube(steel,[s*.05,1.49,4.56],[s*.05,2.75,4.89],.008);
  }
  nav([0,2.79,4.78],0xff3728,.065,true);
  b.tube(steel,[0,2.18,-.08],[0,2.58,.05],.016,.009);
}

function helicopter(b,nav) {
  cabin(b,[
    [-3.32,.19,1.09,1.31,1.39,1.47],[-3.11,.59,.85,1.28,1.71,1.79],
    [-2.53,.86,.64,1.26,2.16,2.29],[-1.79,.99,.57,1.26,2.28,2.55],
    [-.81,.99,.56,1.26,2.28,2.55],[.52,.99,.56,1.26,2.28,2.55],
    [1.22,.91,.70,1.40,2.27,2.51],[1.75,.69,.94,1.52,2.25,2.39],
    [2.30,.39,1.37,1.68,2.16,2.23]
  ],({s,i,a,d,panel,stripe,window})=>{
    for(let j=0;j<6;j++) {
      const tint=(j>=3&&i<=1)||(i===2&&j>=4);
      const reflection=[glass,0x27536b,0x53839b,0x77a1b3];
      b.face(tint?reflection[j-3]:j<=1?dark:j>=5?navy2:navy,a[j],d[j],d[j+1],a[j+1],
        tint?reflection[j-2]:undefined);
    }
    if(i<=2)for(const k of [3,4,6])b.tube(navy,a[k],d[k],k===3?.028:.014);
    if(i===2) {
      for(const k of [3,4,5])b.tube(navy,d[k],d[k+1],.038);
      window(3,.05,.96,.04,.96);
    }
    if(i>2&&i<=5) {
      window(3,.055,.94,.12,.93);
      // Door seals and inset handles.
      for(const j of [2,3,4])b.tube(dark,a[j],a[j+1],.012);
      b.tube(silver,panel(3,.66,.045,.024),panel(3,.86,.045,.024),.021);
    }
    const edge=[.61,.33,.28,.28,.28,.28,.40,.56,.67];
    stripe(orange,2,edge[i],edge[i+1],.23);
    stripe(white,2,edge[i]+.26,edge[i+1]+.26,.058);
    if(i===6) {
      b.face(orange,panel(3,.01,0,.012),panel(3,.42,0,.012),
        panel(3,.88,1,.012),panel(3,.47,1,.012));
      b.face(white,panel(3,.5,0,.012),panel(3,.61,0,.012),
        panel(3,.99,1,.012),panel(3,.94,1,.012));
    }
  });
  for(const s of sides) {
    // Curved skids, splayed supports and side steps.
    const leg=[s*1.13,.073,-2.07],knee=[s*1.13,.17,-2.32];
    b.tube(steel,leg,knee,.072);b.tube(steel,knee,[s*1.13,.39,-2.57],.072,.057);
    b.tube(steel,leg,[s*1.13,.073,1.94],.072);
    b.tube(orange,[s*1.13,.073,1.77],[s*1.13,.073,1.92],.076);
    for(const z of [-1.52,.96]) {
      b.tube(navy,[s*.62,.82,z],[s*1.13,.09,z+.17],.105,.067);
      b.tube(tire,[s*1.13,.085,z+.07],[s*1.13,.085,z+.28],.084);
      b.tube(steel,[s*.92,.4,z+.1],[s*1.3,.4,z+.1],.037);
    }
    b.tube(navy,[s*1.3,.4,-1.44],[s*1.3,.4,1.09],.054);
    b.tube(orange,[s*1.3,.4,-1.02],[s*1.3,.4,.67],.057);
    // Raised turbine cowls, intake lips and recessed exhausts.
    const x=s*.40;
    b.pod(navy2,[[-1.47,2.61,.223,.157,x],[-.88,2.61,.406,.366,x],
      [.76,2.56,.451,.411,x],[1.53,2.52,.348,.32,x],[1.97,2.42,.202,.22,x]]);
    b.tube(steel,[x,2.63,-1.49],[x,2.63,-1.39],.193);
    b.tube(dark,[x,2.63,-1.505],[x,2.63,-1.49],.161);
    b.tube(steel,[x,2.55,1.35],[x*1.46,2.58,2.15],.211,.263,16);
    b.tube(silver,[x*1.42,2.58,2.05],[x*1.5,2.58,2.18],.268,.268,16);
    b.tube(dark,[x*1.49,2.58,2.17],[x*1.51,2.58,2.21],.223,.223,16);
    for(let n=0;n<6;n++)b.tube(dark,[s*.825,2.57,.05+.115*n],[s*.761,2.81,.19+.115*n],.032);
    // Position lamps just outside the rear sliding doors.
    b.tube(steel,[s*.89,1.25,.78],[s*1.10,1.25,.78],.081,.062);
    nav([s*1.12,1.25,.78],s<0?0xff1d15:0x1afb7b,.074);
    b.tube(navy,[s*.5,2.53,-1.01],[s*.5,2.78,-1.87],.014,.009);
  }
  b.tube(navy,[0,2.6,-.12],[0,3.10,-.12],.52,.255);
  b.tube(silver,[0,3.08,-.12],[0,3.47,-.12],.105);
  b.tube(steel,[0,3.19,-.12],[0,3.26,-.12],.31,.295,16);
  // The boom, tailplanes and fin sweep up above the cabin floor.
  const boomZ=[1.52,2.54,4.61,5.11,5.24,5.39,6.87,7.31];
  const boom=(z)=>[z,1.73+.13*(z-1.52),.43-.05*(z-1.52),.48-.055*(z-1.52)];
  for(let j=1;j<boomZ.length;j++)
    b.pod([0,navy,navy,orange,white,orange,navy,navy][j],[boom(boomZ[j-1]),boom(boomZ[j])]);
  for(const s of sides) {
    lettering(b,white,'5Y-LS2',(u,v)=>{
      const [z,y,x]=boom(2.72+1.47*(s>0?1-u:u));
      return [s*(x+.009),y+.134-.27*v,z];
    });
    wing(b,[[0,2.265,5.58,6.20,.085],[s*1.20,2.26,5.79,6.28,.08,navy],
      [s*1.34,2.26,5.82,6.3,.078,white],[s*1.56,2.26,5.86,6.31,.076,orange]]);
  }
  const fin=(c,p)=>b.plate(c,p.map(([z,y])=>[-.078,y,z]),[.156,0,0]);
  fin(navy,[[6.33,2.42],[6.98,3.69],[7.68,3.69],[7.27,2.38]]);
  fin(orange,[[6.98,3.69],[7.12,3.98],[7.77,3.98],[7.68,3.69]]);
  fin(navy,[[6.41,2.40],[7.26,2.40],[7.08,1.44],[6.76,1.44]]);
  for(const s of sides){
    b.face(orange,[s*.08,2.78,6.54],[s*.08,3.04,6.66],
      [s*.08,3.59,7.635],[s*.08,3.24,7.53]);
    b.face(white,[s*.081,2.62,6.46],[s*.081,2.71,6.5],
      [s*.081,3.16,7.50],[s*.081,3.04,7.46]);
  }
  nav([0,4.00,7.4],0xff4127,.072,true);
  nav([0,.90,-3.11],0xfff2b7,.09);
  b.tube(steel,[-.12,2.71,7.02],[.365,2.71,7.02],.16,.105,12);
  b.tube(navy,[0,1,-3.00],[0,.65,-3.04],.24,.21,12);
}

// Thin swept blades with contrasting tips. A translucent rotor disc appears
// at speed to reduce the strobing of the spinning edges.
function rotor(root,name,origin,axis,count,radius,width,speed,c) {
  const joint=new THREE.Group();
  joint.position.set(...origin);
  if(axis==='z')joint.rotation.x=PI/2;
  if(axis==='x')joint.rotation.z=-PI/2;
  root.add(joint);
  const b=assembly(joint,name), trail=assembly(joint,name+' sweep',{transparent:true,depthWrite:false});
  b.tube(steel,[0,-width*.51,0],[0,width*.51,0],width*1.28,width*1.12,14);
  b.tube(silver,[0,width*.51,0],[0,width*.74,0],width*.8,width*.6,14);
  for(let i=0;i<count;i++) {
    const a=i*TAU/count;
    const p=(r,s=0,h=0,t=a)=>[radius*r*cos(t)-width*s*sin(t),h*width,radius*r*sin(t)+width*s*cos(t)];
    function segment(c,start,end,lead,tip) {
      b.plate(c,[p(start,lead),p(start,lead+.88),p(end,tip+.88),p(end,tip)],[0,width*.10,0]);
    }
    b.tube(silver,p(.01),p(.18),width*.19,width*.12);
    segment(c,.13,.88,-.38,-.56);
    segment(gold,.88,.925,-.56,-.61);
    segment(c,.925,.965,-.61,-.7);
    segment(white,.965,1,-.7,-.83);
    if(axis==='y')b.tube(steel,p(.04,0,-.88),p(.115,0,0),.032);
    for(let j=0;j<16;j++){
      const start=a+j*TAU/count/16, end=a+(j+1)*TAU/count/16;
      trail.face(c,p(.14,0,0,start),p(.88,0,0,start),p(.88,0,0,end),p(.14,0,0,end));
      trail.face(gold,p(.88,0,0,start),p(.995,0,0,start),p(.995,0,0,end),p(.88,0,0,end));
    }
  }
  const blades=b.finish(), sweep=trail.finish();
  sweep.castShadow=sweep.receiveShadow=false;
  blades.material.transparent=true;
  blades.rotation.y=axis==='z'?1.1:.36;
  sweep.visible=false;
  return (dt,rpm)=>{
    const t=THREE.MathUtils.smoothstep(rpm,.16,.88);
    blades.rotation.y=(blades.rotation.y+dt*speed*rpm)%TAU;
    blades.material.opacity=1-t*(axis==='y'?.44:.78);
    sweep.material.opacity=t*(axis==='y'?.095:.16);
    sweep.visible=t>0;
  };
}

function gun(root) {
  const turret=new THREE.Group();turret.position.set(0,.61,-3.04);root.add(turret);
  const cradle=assembly(turret,'Chin turret');
  cradle.tube(steel,[-.193,0,0],[.193,0,0],.203,.203,14);
  cradle.tube(navy,[-.212,0,0],[.212,0,0],.144,.144,14);
  cradle.tube(silver,[-.22,0,0],[.22,0,0],.074);
  cradle.tube(dark,[0,0,.04],[0,0,-.4],.136,.101,12);
  cradle.tube(orange,[0,0,-.35],[0,0,-.41],.11);
  cradle.finish();
  const cluster=assembly(turret,'Machine gun');
  for(let i=0;i<5;i++) {
    const x=.067*cos(i*TAU/5),y=.067*sin(i*TAU/5);
    cluster.tube(steel,[x,y,-.405],[x,y,-1.235],.029,.029,6);
  }
  for(const z of [-.58,-1.125])cluster.tube(dark,[0,0,z],[0,0,z-.084],.106,.106,14);
  const barrels=cluster.finish(),muzzle=new THREE.Object3D();
  muzzle.name='Muzzle'; muzzle.position.z=-1.235; turret.add(muzzle);
  const flash=new THREE.Mesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({color:0xffd152,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
  flash.position.z=-.23; flash.visible=false; muzzle.add(flash);
  const aim=(dt,yaw,pitch,firing,time)=>{
    turret.rotation.set(pitch,-yaw,0,'YXZ');
    if(firing)barrels.rotation.z=(barrels.rotation.z+dt*39)%TAU;
    flash.visible=firing&&time*13%1<.54;
    if(flash.visible)flash.scale.set(.148,.148,.46+.17*sin(time*119));
  };
  return {aim,muzzle};
}

export function airframe(kind) {
  const heli=kind==='heli';
  const root=new THREE.Group(), lights=[];
  root.name=heli?'5Y-LS2':'5Y-LS1';
  const body=assembly(root,'Airframe');
  function nav(pos,color,size,beacon=false) {
    const lamp=new THREE.Mesh(new THREE.SphereGeometry(size,8,5),new THREE.MeshBasicMaterial({color}));
    lamp.position.set(...pos);root.add(lamp);
    if(beacon)lights.push(lamp);
  }
  (heli?helicopter:plane)(body,nav);
  body.finish();
  const drive=heli?rotor(root,'Main rotor',[0,3.48,-.12],'y',4,5.48,.27,29,0x222e38)
    :rotor(root,'Propeller',[0,1.295,-2.86],'z',2,.988,.116,124,0x1c2531);
  const tail=heli?rotor(root,'Tail rotor',[.37,2.71,7.02],'x',4,.996,.123,-83,navy):null;
  const weapon=heli?gun(root):null;
  let clock=0;
  function update(dt,{rpm=0,firing=false,gunYaw=0,gunPitch=0,time=clock+dt,y=1}={}) {
    clock=time;
    drive(dt,rpm);tail?.(dt,rpm);
    const safePitch=y<.65?Math.max(gunPitch,-Math.asin((Math.max(y,0)+.48)/1.235)):gunPitch;
    weapon?.aim(dt,gunYaw,safePitch,firing,time);
    const pulse=time%1.17;
    for(const light of lights)light.scale.setScalar(pulse<.085||(pulse>.17&&pulse<.23)?1.38:.68);
  }
  return {root,update,muzzle:weapon?.muzzle??null};
}
