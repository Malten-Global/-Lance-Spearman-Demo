// Articulated cast. Each rigid joint has one vertex-coloured mesh, reused across actors.
import * as THREE from './three.module.js';

const cloth = new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
const models = new Map();
const PI = Math.PI, {sin,cos}=Math;
const ink=0x15202d, shoe=0x1b1a20, ivory=0xffefda, brass=0xf7b644, glass=0x152c43;
function shade(){
  const p=new Uint8Array(64*64*4);
  for(let j=0;j<64;j++) for(let i=0;i<64;i++){
    const r=Math.hypot(i-31.5,j-31.5)/32;
    p[4*(j*64+i)+3]=Math.round(160*Math.pow(Math.max(0,1-r*r),2));
  }
  const map=new THREE.DataTexture(p,64,64);
  map.magFilter=map.minFilter=THREE.LinearFilter; map.needsUpdate=true;
  const g=new THREE.PlaneGeometry(1.28,.98); g.rotateX(-PI/2);
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
}
const blob=shade();

// Rings [height, half width, half depth, centre Z, centre X].
function sculpt(draw){
  const pts=[],colors=[];
  function face(col,...vertices){
    const c=new THREE.Color(col);
    for(let j=2;j<vertices.length;j++){
      pts.push(...vertices[0],...vertices[j-1],...vertices[j]);
      for(let k=0;k<3;k++)colors.push(c.r,c.g,c.b);
    }
  }
  function loft(col,levels,n=8){
    const rings=levels.map(([y,w,d,z=0,x=0])=>Array.from({length:n},(_,i)=>{
      const a=(i+.5)*2*PI/n;
      return [x+w*cos(a)/cos(PI/n),y,z+d*sin(a)/cos(PI/n)];
    }));
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let i=0;i<n;i++){
        const k=(i+1)%n;face(col,a[i],b[i],b[k],a[k]);
      }
    }
    face(col,...rings[0]);face(col,...rings.at(-1).slice().reverse());
  }
  const box=(c,x,y,z,w,h,d)=>loft(c,[[y-h/2,w/2,d/2,z,x],[y+h/2,w/2,d/2,z,x]],4);
  draw(loft,box,face);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}

function wardrobe(kind){
  if(models.has(kind))return models.get(kind);
  const hero=kind==='hero', guard=kind==='guard', boss=kind==='boss', contact=kind==='contact';
  const skin=boss?0x905035:contact?0x78432a:guard?0x743b29:0x6a3723;
  const fabric=hero?0xd59443:guard?0xcb3028:boss?0x2d3040:contact?0x118d85:0x6c889f;
  const trim=hero?0x865027:guard?0x721b21:boss?0x161928:0x224351;
  const lapel=hero?0xf0b963:guard?0xfc5740:boss?0x515466:0x99d2c4;
  const pants=hero?0x263043:guard?0x2b2831:boss?0x262635:contact?0xb4905f:0x314453;
  const suit=hero||boss, gloves=guard||hero;
  const m={};
  m.pelvis=sculpt((loft,box,face)=>{
    loft(pants,[[-.104,.169,.106],[.026,.19,.12],[.1,.161,.105]]);
    loft(shoe,[[.026,.19,.12],[.075,.187,.119]]);
    if(guard){for(const s of [-1,1])box(ink,s*.193,.02,.023,.062,.096,.123);}
    if(suit){
      loft(fabric,[[-.038,.227,.15],[.12,.198,.14]]);
      face(trim,[0,.103,.147],[-.016,-.038,.152],[.016,-.038,.152]);
    }else box(brass,0,.05,-.122,.069,.036,.007);
  });
  m.chest=sculpt((loft,box,face)=>{
    loft(fabric,[[suit?.062:.057,.203,.138],[.148,.175,.119],[.357,.229,.145,-.008],[.495,.234,.12],[.562,.095,.088]]);
    // Collar, shirt, lapels and waist darts.
    if(suit){
      face(ivory,[-.101,.531,-.114],[0,.305,-.154],[.101,.531,-.114]);
      const tie=boss?0xd32b29:0x292636;
      face(tie,[0,.527,-.144],[-.031,.401,-.158],[0,.32,-.16],[.031,.401,-.158]);
      box(tie,0,.514,-.137,.044,.035,.024);
      for(const s of [-1,1]){
        face(lapel,[s*.097,.546,-.117],[s*.176,.471,-.146],[s*.126,.448,-.155],[0,.285,-.153]);
        face(trim,[s*.126,.448,-.156],[s*.16,.44,-.15],[0,.25,-.158]);
        box(trim,s*.123,.074,-.129,.1,.017,.009);
        face(trim,[s*.149,.467,.126],[s*.158,.467,.125],[s*.119,.35,.14],[s*.117,.35,.14]);
        face(trim,[s*.12,.35,.14],[s*.117,.35,.14],[s*.088,.149,.122]);
        face(lapel,[0,.536,.105],[s*.217,.485,.122],[s*.144,.439,.132],[0,.444,.136]);
      }
      box(ivory,.131,.359,-.153,.063,.017,.008);
      for(let i=0;i<3;i++)box(ink,0,.245-i*.066,-.148,.017,.017,.008);
      // Jacket back yoke, two-piece seam and centre vent.
      face(trim,[-.15,.44,.134],[.15,.44,.134],[0,.424,.139]);
      face(trim,[-.006,.439,.137],[.006,.439,.137],[.003,.14,.123],[-.003,.14,.123]);
      loft(trim,[[.083,.211,.151],[.133,.203,.146]]);
      box(brass,0,.105,.152,.056,.022,.008);
      loft(lapel,[[.51,.106,.108],[.56,.102,.102]]);
    }else if(guard){
      loft(ink,[[.09,.194,.135],[.35,.246,.16,-.008],[.403,.215,.151]]);
      for(const s of [-1,1]){
        box(ink,s*.151,.444,0,.073,.145,.256);
        box(0x3f4246,s*.106,.24,-.166,.145,.115,.032);
        box(0x595354,s*.106,.28,-.184,.146,.018,.012);
      }
      box(0x454449,0,.315,.155,.244,.092,.022);
      box(fabric,0,.319,.169,.202,.031,.009);
    }else{
      face(ivory,[-.073,.56,-.106],[0,.414,-.152],[.073,.56,-.106]);
      for(let i=0;i<4;i++)box(ivory,0,.36-i*.054,-.151,.013,.012,.008);
    }
    loft(skin,[[.519,.081,.077],[.657,.067,.062,-.008]]);
  });
  m.head=sculpt((loft,box,face)=>{
    loft(skin,[[-.115,.06,.062,-.051],[-.072,.095,.107,-.021],[.023,.11,.121],[.108,.09,.09,.006]]);
    box(skin,0,-.027,-.128,.032,.044,.032);
    for(const s of [-1,1])box(skin,.111*s,0,.011,.028,.06,.035);
    const hair=boss?0xa8a098:0x211b20;
    loft(hair,[[.054,.115,.121,.002],[.116,.104,.113,.011],[.145,.065,.074,.013]]);
    box(hair,0,.024,.103,.162,.097,.044);
    if(guard||boss)loft(hair,[[-.127,.071,.071,-.043],[-.09,.092,.099,-.033],[-.067,.095,.1,-.035]]);
    box(0x3e1e1b,0,-.067,-.135,.055,.009,.005);
    for(const s of [-1,1]){
      if(suit||guard){
        box(glass,.058*s,.009,-.131,.094,.054,.021);
        box(ink,.109*s,.025,-.052,.017,.016,.14);
        box(0x4d7082,.061*s,.023,-.142,.068,.007,.004);
      }else{
        box(ink,.05*s,.004,-.12,.034,.016,.012);
      }
    }
    if(suit||guard)box(ink,0,.014,-.14,.031,.013,.01);
    if(hero){
      loft(ink,[[.065,.196,.225,-.018],[.082,.2,.23,-.018]],12);
      loft(0x2c2a30,[[.076,.131,.156],[.161,.114,.138],[.196,.093,.12,.006],[.189,.066,.092,.005]],12);
      loft(brass,[[.086,.134,.159],[.119,.128,.154]],12);
      box(0xb06727,-.134,.103,.022,.014,.051,.072);
    }else if(guard){
      loft(ink,[[.04,.119,.13],[.119,.114,.121],[.156,.087,.09]]);
      loft(trim,[[.047,.108,.098,-.111],[.062,.109,.101,-.116]]);
      box(fabric,0,.091,-.125,.065,.033,.015);
    }else if(contact){
      loft(0xf0dfb6,[[.047,.128,.142],[.154,.12,.131],[.209,.09,.095]]);
    }
  });
  m.thigh=sculpt((loft,box)=>{
    loft(pants,[[-.46,.077,.082],[-.354,.085,.091],[-.133,.099,.115],[.05,.094,.104]]);
    if(guard)box(ink,0,-.417,-.073,.138,.115,.043);
  });
  m.shin=sculpt((loft)=>{
    loft(pants,[[-.456,.079,.088],[-.39,.071,.077],[-.195,.081,.094,.012],[0,.076,.08],[.037,.067,.064]]);
    loft(shoe,[[-.531,.078,.14,-.053],[-.461,.079,.14,-.053],[-.407,.072,.081]]);
    loft(0x100f15,[[-.539,.082,.146,-.056],[-.509,.083,.145,-.056]]);
  });
  m.upper=sculpt((loft)=>{
    loft(fabric,[[-.361,.062,.068],[-.225,.072,.081],[-.054,.089,.103],[.018,.084,.091],[.064,.051,.059]]);
    if(guard)loft(trim,[[-.214,.077,.089],[-.154,.084,.1]]);
  });
  m.fore=sculpt((loft,box)=>{
    loft(suit?fabric:skin,[[-.313,.054,.057],[-.171,.062,.067],[-.039,.069,.077],[.037,.062,.065]]);
    if(suit)loft(ivory,[[-.325,.056,.058],[-.288,.056,.059]]);
    else loft(lapel,[[-.052,.073,.08],[.037,.074,.081]]);
    loft(gloves?shoe:skin,[[-.454,.05,.045],[-.423,.067,.075],[-.359,.065,.071],[-.318,.053,.052]]);
    if(hero)loft(brass,[[-.34,.058,.061],[-.32,.057,.06]]);
    if(guard)box(trim,0,-.339,0,.134,.051,.136);
  });
  models.set(kind,m);
  return m;
}

const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t){t=clamp(t);return t*t*(3-2*t);}
function strike(t){return t<.42?smooth((t-.09)/.33):1-smooth((t-.42)/.58);}
export function actor(kind='hero'){
  const root=new THREE.Group(),m=wardrobe(kind);
  const shadow=blob.clone();shadow.position.y=.036;root.add(shadow);
  function part(parent,key,x,y,z=0){
    const obj=new THREE.Mesh(m[key],cloth);
    obj.castShadow=true;obj.position.set(x,y,z);obj.name=key;
    parent.add(obj);return obj;
  }
  const hips=part(root,'pelvis',0,.96), chest=part(hips,'chest',0,0), head=part(chest,'head',0,.697,-.027);
  const limbs=[-1,1].map(s=>{
    const arm=part(chest,'upper',s*.266,.474),fore=part(arm,'fore',0,-.318);
    const thigh=part(hips,'thigh',s*.103,0),shin=part(thigh,'shin',0,-.422);
    return {s,arm,fore,thigh,shin};
  });
  function pose(state='idle',phase=0,time=0,speed=0){
    const t=clamp(phase),run=state==='run',moving=run||state==='walk';
    const wave=sin(time*(run?13:8.7)),breath=sin(time*3);
    const punch=state==='punchR'?1:state==='punchL'?-1:0;
    const kick=state==='kick', guard=state==='block', hurt=state==='hurt', down=state==='down';
    const dodge=state==='dodge',jump=state==='jump',wind=state==='windup',ride=state==='ride';
    const hit=strike(t), sweep=sin(PI*t), fall=smooth(t/.83);
    const guardUp=guard?1:wind?smooth(t*2):punch||kick?.78:0;
    let py=.96,px=0,pz=0,pitch=0,roll=0,yaw=0;
    let lean=-.022+breath*.013,twist=0,tilt=0;
    if(moving){
      py+=(run?.084:.039)*Math.abs(wave)-.024;
      yaw=-wave*(run?.22:.155);twist=-yaw*1.88;
      lean=run?-.24:-.072;tilt=.037*cos(time*(run?13:8.7));
    }else if(punch){
      py-=.055*sweep; pz=-.16*hit;
      yaw=punch*.19*hit; twist=punch*(.68*hit-.22*(1-hit));
      lean=-.21*hit;tilt=-punch*.09*hit;
    }else if(kick){
      py-=.032*sweep;pz=-.14*hit;yaw=.51*hit;twist=-.98*hit;
      lean=.35*hit;tilt=.18*hit;
    }else if(guard||wind){
      py-=.095; lean=-.22;twist=wind?-.54*smooth(t):-.21;
    }else if(hurt){
      lean=.44*sweep;py-=.083*sweep;twist=.38*sweep;pz=.12*sweep;
    }else if(dodge){
      py-=.37*sweep;px=.18*sweep;tilt=-.52*sweep;lean=-.57*sweep;twist=.55*sweep;
    }else if(jump){
      lean=-.21;twist=.27;py-=.065*sweep;
    }else if(down){
      py=.14+.82*cos(fall*PI/2); pitch=fall*1.56;lean=-.05;roll=.065*fall;
    }else if(ride){
      py=.86;pz=.16;lean=-.25;
    }
    hips.position.set(px,py,pz);
    hips.rotation.set(pitch,yaw,roll,'YXZ');
    chest.rotation.set(lean,twist,tilt,'YXZ');
    head.rotation.set(-lean*.8+(guard?-.2:hurt?.22*sweep:0),-.8*twist-yaw,-tilt*.54,'YXZ');
    shadow.visible=!ride;
    shadow.scale.set(down?1.2:1,1,down?2:1);
    for(const {s,arm,fore,thigh,shin} of limbs){
      let upper=.052,elbow=.25+breath*.032,spread=.077,across=-s*.15;
      let leg=.064,knee=-.13,split=.079,turn=-s*.075;
      if(moving){
        const w=s*wave;
        upper=-(run?.89:.57)*w;elbow=run?1.26:.31+.21*(1-w);
        spread=run?.185:.09;
        leg=(run?.81:.48)*w+(run?.21:.088);
        knee=-(run?.27:.16)-(run?1.02:.51)*Math.max(0,-s*cos(time*(run?13:8.7)));
      }
      if(guardUp){
        upper=.54*guardUp;elbow=1.97*guardUp+.31;spread=.18;
        across=s*.36;leg=.39-s*.22;knee=-.75;split=.18;
      }
      if(punch){
        if(s===punch){
          upper=.34+1.38*hit;elbow=1.86*(1-hit)+.096;
          across=-s*.87*hit;spread=.21+.46*(1-hit);
        }else{upper=.47;elbow=2.14;across=s*.39;}
        leg=.31-s*punch*.285-.14*hit;knee=-.59;split=.16;
      }else if(kick){
        if(s>0){
          leg=.44+1.84*sweep;knee=-.64-1.24*sweep+1.73*hit;
          turn=-.44*hit;split=.16;upper=-.84*hit;elbow=1.22;spread=.47;
        }else{
          leg=.18-.26*hit;knee=-.31;split=.09;turn=.31;
          upper=.75;elbow=1.57;across=.21;
        }
      }else if(wind&&s>0){
        upper=-.58*smooth(t);elbow=1.44;spread=.96*smooth(t);across=-.42;
      }else if(hurt){
        upper=-.34*sweep; spread=.25+.55*sweep;elbow=.56;
        leg=.44*sweep;knee=-.85*sweep;
      }else if(dodge){
        upper=.56*sweep;elbow=1.82*sweep;spread=.35;
        leg=(1+s*.35)*sweep;knee=-1.82*sweep;split=.34;
      }else if(jump){
        leg=s>0?1.32:.36;knee=s>0?-1.64:-1.19;upper=-s*.72;elbow=1.24;
        spread=.35;
      }else if(down){
        upper=.1;elbow=.15;spread=.53*fall;split=.17;
      }else if(ride){
        upper=.64;elbow=1.25;spread=.14;across=-s*.111;
        leg=1.49;knee=-1.79;turn=-s*.50;split=.016;
      }
      arm.rotation.set(upper,across,s*spread,'YXZ');
      fore.rotation.set(elbow,0,0);
      thigh.rotation.set(leg,turn,s*split,'YXZ');
      shin.rotation.set(knee,0,0);
    }
  }
  pose();
  return {root,pose};
}
