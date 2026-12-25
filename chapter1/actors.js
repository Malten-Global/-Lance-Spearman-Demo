// Articulated cast. One indexed, vertex-coloured mesh per moving body part.
// Geometry is shared by everyone with the same wardrobe.
import * as THREE from './three.module.js';
const models=new Map();
const PI=Math.PI,{sin,cos,abs,pow}=Math;
const ink=0x19232f,shoe=0x261f21,ivory=0xf7eddb,brass=0xd7a456,soles=0x100f12;
function material(highlight,gloss){
  return new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,
   specular:highlight,shininess:gloss});
}
const cloth=material(0x12100f,13),skinSheen=material(0x211c18,27),leather=material(0x38302a,38);

function shade(){
  const p=new Uint8Array(64*64*4);
  for(let j=0;j<64;j++) for(let i=0;i<64;i++){
    const r=Math.hypot(i-31.5,j-31.5)/32;
    p[4*(j*64+i)+3]=Math.round(160*pow(Math.max(0,1-r*r),2));
  }
  const map=new THREE.DataTexture(p,64,64);
  map.magFilter=map.minFilter=THREE.LinearFilter;map.needsUpdate=true;
  const g=new THREE.PlaneGeometry(1.28,.98);g.rotateX(-PI/2);
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
}
const blob=shade();
const signPow=(v,n)=>Math.sign(v)*pow(abs(v),n);
const tint=(c,v)=>new THREE.Color(c).multiplyScalar(v);

// Ring profile: height, half width and depth, centre z and x, shading.
// Shared side vertices keep the bevels soft. Cap normals are independent.
function sculpt(draw,detail){
  const pts=[],colors=[],indices=[];
  function point(c,x,y,z){
    pts.push(x,y,z);colors.push(c.r,c.g,c.b);
    return pts.length/3-1;
  }
  function face(col,...vs){
    const c=new THREE.Color(col),start=pts.length/3;
    for(const v of vs)point(c,...v);
    for(let j=2;j<vs.length;j++)indices.push(start,start+j-1,start+j);
  }
  function loft(col,levels,n=detail,shape=1,bend=null){
    const base=pts.length/3;
    for(let j=0;j<levels.length;j++){
      const [y,w,d,z=0,x=0,light=1]=levels[j],color=tint(col,light);
      for(let i=0;i<n;i++){
        const a=i*2*PI/n,X=cos(a),Z=sin(a);
        const p=[x+w*signPow(X,shape),y,z+d*signPow(Z,shape)];
        if(bend){
          const c=color.clone();bend(p,c,X,Z,j,i);point(c,...p);
        }else point(color,...p);
        if(j){
          const u=base+n*j+i,v=base+n*j+(i+1)%n;
          indices.push(u-n,u,v,u-n,v,v-n);
        }
      }
    }
    for(const last of [false,true]){
      const o=base+(last?levels.length-1:0)*n,start=pts.length/3;
      for(let i=0;i<n;i++){
        const k=(o+i)*3;
        pts.push(pts[k],pts[k+1],pts[k+2]);colors.push(colors[k],colors[k+1],colors[k+2]);
      }
      for(let j=2;j<n;j++)
        if(last)indices.push(start,start+j,start+j-1);
        else indices.push(start,start+j-1,start+j);
    }
  }
  function box(c,x,y,z,w,h,d){
    const a=x-w/2,b=x+w/2,l=y-h/2,r=y+h/2,m=z-d/2,n=z+d/2;
    face(c,[a,l,m],[a,r,m],[b,r,m],[b,l,m]);face(c,[a,l,n],[b,l,n],[b,r,n],[a,r,n]);
    face(c,[a,r,m],[a,r,n],[b,r,n],[b,r,m]);face(c,[a,l,m],[b,l,m],[b,l,n],[a,l,n]);
    face(c,[a,l,n],[a,r,n],[a,r,m],[a,l,m]);face(c,[b,l,m],[b,r,m],[b,r,n],[b,l,n]);
  }
  function oval(col,x,y,z,w,h,d,n=8){
    loft(col,[[-.96,.29,.74],[-.62,.8,.86],[0,1,1],[.62,.8,1],[.96,.29,.95]]
      .map(([f,q,l])=>[y+h*f,q*w,q*d,z,x,l]),n);
  }
  draw(loft,box,face,oval);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
}

const outfits=['classic','casual','sport','swim','sleep'];
function wardrobe(kind,style='classic'){
  const cache=kind+'/'+style;
  if(models.has(cache))return models.get(cache);
  const casual=style==='casual',sport=style==='sport',swim=style==='swim',sleep=style==='sleep';
  const alternate=style!=='classic',barefoot=swim||sleep;
  const officer=kind==='officer',hero=kind==='hero',guard=kind==='guard'||officer,boss=kind==='boss',contact=kind==='contact';
  const samson=kind==='samson',vermilion=0xb22222,gold=0xf1b13e,black=0x10131c;
  const witness=kind==='witness',civil=kind==='civilian'||witness;
  const skin=samson?0x713c28:boss?0x915237:contact?0x774129:guard?0x8b4e37:0x874930;
  const fabric=samson?ivory:casual?0xf0e6ce:sport?0x106b68:swim?skin:sleep?0x344771:witness?0x239994:officer?0x254377:hero?0xc28c50:guard?0xb33328:boss?0x383b4d:contact?0x26867d:0x688398;
  const trim=casual?0xb19971:sport?0xe4f3e2:sleep?0xaabfd8:officer?0x1c254a:hero?0x78502d:guard?0x721b21:boss?0x181928:0x293643;
  const lapel=officer?0x4d6994:hero?0xdfac69:guard?0xe95842:boss?0x525568:0x99d2c4;
  const pants=samson?vermilion:casual?0x875b3c:sport?0x162f39:swim?0x10778b:sleep?0x344771:witness?0xb59265:hero?0x293343:guard?0x2f2d32:boss?0x262635:contact?0xac8863:0x314453;
  const suit=hero&&!alternate||boss,gloves=guard||suit&&hero,shades=suit||guard||casual;
  const m={},sides=[-1,1],n=hero?20:samson?16:civil?8:12;
  const piece=draw=>sculpt(draw,n);
  // Irregular folds and baked occlusion break up repeating cloth edges.
  function fold(p,c,X,Z,j){
    const twist=3*p[1]+j;
    p[1]+=.007*sin(2*X+twist)*Z;
    p[2]+=.003*sin(4*X+twist)*Z;
    c.multiplyScalar(.96+.08*cos(6*X+twist));
  }
  m.pelvis=piece((loft,box,face)=>{
    loft(pants,[[-.099,.148,.087,.003,0,.48],[-.041,.177,.116],[.052,.174,.111],[.093,.155,.105]],n,.82);
    if(samson){
      loft(ivory,[[-.096,.222,.155],[-.068,.216,.149],[.096,.194,.139]],n,.82,fold);
      loft(vermilion,[[-.101,.224,.157],[-.086,.223,.157]],n,.82,fold);
      return;
    }
    if(!casual&&alternate){
      loft(pants,[[.017,.181,.123],[.021,.184,.125],[.084,.183,.122],[.088,.177,.117]],n,.8);
      if(swim){
        loft(ink,[[.052,.187,.127],[.091,.184,.124]],n,.8);
        loft(0x39c4cf,[[.062,.188,.129],[.071,.188,.129]],n,.8);
        for(const s of sides)box(ivory,s*.008,.026,-.128,.006,.075,.006);
      }
      return;
    }
    loft(shoe,[[.023,.182,.121],[.028,.186,.125],[.072,.184,.121],[.076,.181,.12]],n,.8);
    if(guard)for(const s of sides){
      box(ink,s*.177,.02,.023,.07,.106,.109);
      box(0x36393c,s*.179,.046,.022,.075,.041,.113);
    }
    if(suit){
      loft(fabric,[[-.08,.202,.143,.008,0,.62],[-.073,.206,.145,.008],[-.048,.203,.144,.008],
        [.032,.202,.141,.004,0,.9],[.083,.194,.137,.003,0,.72],[.132,.188,.128]],n,.87,fold);
      face(trim,[0,.068,.153],[-.009,-.077,.16],[.009,-.077,.16]);
      for(const s of sides){
        face(trim,[s*.047,-.073,-.144],[0,.066,-.143],[0,-.073,-.144]);
        face(tint(fabric,.8),[s*.056,-.067,-.143],[s*.188,-.064,-.064],[s*.135,.022,-.12]);
      }
    }else box(brass,0,.05,-.124,.06,.033,.009);
  });
  m.chest=piece((loft,box,face,oval)=>{
    const body=[
      [.053,.196,.136,.002,0,.67],[.09,.194,.136,.002,0,.95],[.116,.19,.133,0,0,.8],
      [.146,.183,.131,0,0,.95],[.174,.184,.13,0,0,.79],[.213,.184,.129],
      [.289,.201,.14,-.004],[.354,.222,.151,-.004],[.425,.232,.148,-.004],
      [.475,.239,.127],[.508,.229,.116,0,0,.87],[.535,.182,.099,0,0,.7],[.559,.092,.081,0,0,.53]
    ];
    if(swim){
      // Taper the torso and model deltoids, lats and the chest at pool scale.
      loft(skin,[[.058,.161,.107,0,0,.64],[.101,.156,.102],[.161,.154,.105,-.008],
        [.234,.157,.114,-.005],[.306,.18,.125,-.005],[.386,.221,.136,-.007],
        [.418,.227,.146,-.004],[.456,.232,.136],[.492,.229,.115],
        [.52,.197,.098],[.553,.091,.076],[.572,.072,.07]],n,1,
       (p,c,X,Z,j)=>{
        const pectoral=.012*cos(X*5.9)*Z;
        if(j===5||j===6)p[2]-=pectoral;
        if(Z<0&&j<6)c.multiplyScalar(.96+.09*sin(X*7)**2);
       });
      for(const s of sides){
        face(tint(skin,1.17),[s*.03,.502,-.105],[s*.173,.504,-.075],[s*.072,.491,-.106]);
        face(tint(skin,.78),[s*.028,.329,.122],[s*.145,.462,.09],[s*.125,.372,.119]);
      }
      loft(skin,[[.519,.078,.075],[.568,.068,.068,-.005,0,.83],[.654,.064,.067,-.008,0,.7]]);
      return;
    }
    loft(fabric,body,n,.85,(p,c,X,Z,j)=>{
      const shoulder=pow(abs(X),4),crease=sin(8*X+1.2*Z+2*j);
      const d=j<6?.0045:.002;
      p[2]+=Z*crease*d;p[1]+=X*(j<6?.006*X*Z:-.009*X);
      c.multiplyScalar((1-.35*shoulder)*(.96+.05*crease));
    });
    if(samson){
      // Wide wraparound judogi, high collar, crossing lapels and a knotted obi.
      loft(vermilion,[[.498,.119,.122],[.547,.108,.098],[.591,.088,.083]]);
      face(skin,[-.082,.554,-.115],[.082,.554,-.115],[.035,.436,-.16],[-.035,.436,-.16]);
      face(skin,[-.035,.436,-.16],[.035,.436,-.16],[0,.37,-.17]);
      for(const s of sides){
        const z=s>0?-.176:-.17;
        face(vermilion,[s*.074,.584,-.081],[s*.14,.513,-.115],[s*.08,.403,z],[s*.016,.418,z]);
        face(vermilion,[s*.016,.418,z],[s*.08,.403,z],[-s*.096,.142,-.151],[-s*.145,.147,-.119]);
        face(gold,[s*.126,.518,-.128],[s*.133,.51,-.128],[s*.079,.401,z-.004],[s*.072,.401,z-.004]);
        face(gold,[s*.079,.401,z-.004],[s*.072,.401,z-.004],[-s*.093,.151,-.153]);
        // The back carries the same chevron as the front lapels.
        face(vermilion,[s*.198,.48,.099],[s*.174,.421,.126],[0,.309,.158],[0,.381,.158]);
        face(gold,[s*.175,.399,.126],[s*.166,.386,.128],[0,.271,.157],[0,.286,.158]);
      }
      loft(black,[[.056,.215,.156],[.061,.218,.157],[.098,.218,.157],[.105,.212,.152],[.11,.216,.156],[.146,.212,.153]],n,.82);
      box(0x292732,0,.097,-.165,.1,.081,.058);
      for(const s of sides){
        const hem=s>0?-.129:-.071;
        face(black,[0,.116,-.192],[s*.048,.11,-.195],[s*.122,hem,-.174],[s*.067,hem,-.19]);
        for(let i=0;i<3;i++){
          const y=hem+.013+i*.014,x=.09-.005*i;
          face(gold,[s*(x-.024),y,-.196],[s*(x+.024),y,-.182],[s*(x+.024),y+.007,-.182],[s*(x-.024),y+.007,-.196]);
        }
      }
    }else if(casual||sleep){
      // Open collar, shaped shirt placket and patch pocket with a piped edge.
      loft(fabric,[[.01,.202,.137],[.023,.207,.14],[.12,.196,.138]],n,.85,fold);
      loft(trim,[[.017,.208,.141],[.025,.209,.142]],n,.85,fold);
      face(skin,[-.069,.549,-.10],[.069,.549,-.10],[.061,.466,-.151],[-.061,.466,-.151]);
      face(skin,[-.061,.466,-.151],[.061,.466,-.151],[0,.391,-.163]);
      for(const s of sides){
        const collar=casual?0xfff9e6:0x465882;
        face(collar,[s*.068,.565,-.078],[s*.126,.492,-.124],[s*.089,.43,-.163],[s*.039,.496,-.157]);
        face(trim,[s*.086,.435,-.164],[s*.126,.492,-.125],[s*.09,.421,-.165]);
        face(collar,[s*.04,.496,-.154],[s*.10,.471,-.15],[0,.374,-.167]);
        face(trim,[s*.042,.497,-.156],[s*.049,.492,-.162],[0,.374,-.168]);
      }
      loft(fabric,[[.516,.095,.097],[.56,.087,.084],[.573,.081,.081]]);
      for(let i=0;i<5;i++){
        const z=[-.162,-.156,-.146,-.139,-.147][i];
        box(trim,0,.349-.067*i,z,.009,.068,.004);
        oval(casual?0x68482b:ivory,0,.348-.067*i,z-.004,.006,.006,.004);
      }
      face(tint(fabric,.91),[.078,.389,-.157],[.168,.389,-.124],[.161,.316,-.113],[.112,.295,-.14],[.077,.31,-.148]);
      face(trim,[.078,.389,-.16],[.168,.389,-.125],[.168,.38,-.125],[.078,.38,-.16]);
      if(sleep)loft(trim,[[.555,.089,.085],[.561,.089,.086]]);
    }else if(sport){
      // Contrast racing stripe, standing collar, zipper, tracksuit waistband.
      loft(pants,[[.002,.194,.131],[.012,.2,.14],[.063,.201,.138],[.087,.199,.137]],n,.86);
      loft(trim,[[.017,.203,.144],[.027,.203,.144]],n,.86);
      loft(fabric,[[.506,.137,.105],[.534,.107,.101],[.599,.098,.091]]);
      loft(trim,[[.579,.103,.098],[.592,.104,.098]]);
      loft(trim,[[.367,.228,.157,-.005],[.405,.235,.155,-.005]],n,.85);
      loft(0xdf9f3d,[[.341,.226,.158,-.005],[.354,.231,.157,-.005]],n,.85);
      const zip=[[.062,-.142],[.22,-.137],[.356,-.167],[.421,-.162],[.52,-.119],[.593,-.099]];
      for(let i=1;i<zip.length;i++){
        const [a,z]=zip[i-1],[b,w]=zip[i];
        face(ink,[-.011,a,z],[.011,a,z],[.011,b,w],[-.011,b,w]);
      }
      box(brass,0,.522,-.13,.013,.046,.011);
      box(0xefa649,.118,.451,-.141,.042,.024,.006);
    }else if(suit){
      // Recessed white shirt, Windsor knot and notched lapels.
      face(ivory,[-.091,.538,-.116],[.091,.538,-.116],[.06,.458,-.152],[-.06,.458,-.152]);
      face(ivory,[-.06,.458,-.152],[.06,.458,-.152],[.028,.356,-.161],[-.028,.356,-.161]);
      face(ivory,[-.028,.356,-.161],[.028,.356,-.161],[0,.303,-.16]);
      const tie=boss?0x983f35:0x252533;
      face(tie,[0,.525,-.145],[-.024,.37,-.172],[0,.314,-.17],[.024,.37,-.172]);
      loft(tie,[[.479,.014,.013,-.151],[.505,.024,.014,-.147],[.519,.016,.012,-.135]],8,.67);
      for(const s of sides){
        face(ivory,[s*.024,.518,-.152],[s*.045,.459,-.157],[s*.09,.533,-.113],[s*.072,.554,-.107]);
        face(lapel,[s*.071,.55,-.108],[s*.161,.492,-.121],[s*.107,.46,-.158],[s*.088,.485,-.148]);
        face(tint(fabric,.81),[s*.126,.465,-.147],[s*.158,.455,-.132],[0,.228,-.156]);
        face(lapel,[s*.078,.525,-.131],[s*.105,.46,-.155],[0,.246,-.159],[s*.044,.409,-.17]);
        face(tint(lapel,.86),[s*.105,.46,-.155],[s*.17,.475,-.135],[s*.092,.368,-.152],[0,.246,-.159]);
        face(tint(fabric,.65),[s*.056,.078,-.142],[s*.167,.091,-.091],[s*.167,.111,-.093],[s*.056,.097,-.142]);
        // Back yoke, shoulder seam and sewn darts below each shoulder.
        face(tint(fabric,.73),[0,.457,.147],[s*.189,.445,.105],[s*.12,.417,.142],[0,.414,.15]);
        face(tint(fabric,1.08),[0,.526,.118],[s*.189,.454,.104],[s*.12,.429,.142],[0,.426,.15]);
        face(tint(fabric,.65),[s*.12,.412,.139],[s*.115,.412,.139],[s*.078,.18,.122]);
        box(trim,s*.198,.503,-.03,.032,.017,.077);
      }
      face(ivory,[.097,.362,-.149],[.162,.376,-.126],[.14,.398,-.131],[.118,.382,-.143]);
      face(lapel,[.092,.343,-.151],[.17,.35,-.122],[.17,.365,-.122],[.092,.36,-.151]);
      for(let i=0;i<3;i++)oval(shoe,0,.242-i*.069,-.146,.010,.010,.006);
      // Centre seam follows the cloth profile rather than floating above it.
      for(let i=5;i<9;i++){
        const [y,,d,z=0]=body[i],[Y,,D,Z=0]=body[i+1];
        face(trim,[-.002,y,d+z+.003],[.002,y,d+z+.003],[.002,Y,D+Z+.003],[-.002,Y,D+Z+.003]);
      }
      loft(trim,[[.078,.202,.144],[.128,.196,.141]],n,.85);
      loft(tint(fabric,.9),[[.085,.204,.146],[.119,.197,.143]],n,.85);
      box(brass,0,.101,-.147,.055,.036,.009);
      box(trim,0,.101,-.153,.04,.024,.004);
      for(const s of sides)box(trim,s*.07,.102,.138,.015,.058,.013);
      loft(lapel,[[.518,.113,.108],[.545,.104,.095],[.57,.084,.083]]);
    }else if(guard){
      loft(ink,[[.079,.196,.144],[.105,.204,.15],[.35,.241,.167,-.008],[.415,.235,.156]],n,.83);
      for(const s of sides){
        box(ink,s*.15,.44,0,.072,.144,.25);
        box(0x464447,s*.09,.24,-.167,.15,.115,.031);
        box(0x605a55,s*.09,.28,-.184,.152,.024,.012);
        for(let i=0;i<4;i++)box(0x35383c,s*.09,.205+i*.03,-.185,.12,.011,.004);
      }
      box(0x343738,0,.318,.16,.24,.08,.019);
      box(fabric,0,.32,.17,.18,.026,.005);
    }else{
      face(ivory,[-.073,.56,-.106],[0,.414,-.16],[.073,.56,-.106]);
      for(let i=0;i<4;i++)box(ivory,0,.36-i*.054,-.151,.013,.012,.008);
      if(witness){
        // Striped work polo and lanyard help distinguish the witness at a distance.
        for(const y of [.339,.399])loft(ivory,[[y,.238,.159,-.005],[y+.023,.238,.159,-.005]],n,.85);
        for(const s of sides)face(ink,[s*.076,.544,-.118],[s*.056,.544,-.126],[0,.298,-.172],[s*.015,.298,-.172]);
        box(ink,0,.261,-.169,.081,.102,.008);
        box(ivory,0,.255,-.175,.068,.070,.008);
        box(fabric,0,.239,-.18,.053,.014,.005);
      }
    }
    loft(skin,[[.522,.08,.077],[.57,.067,.068,-.006,0,.66],[.654,.064,.067,-.008,0,.7]]);
  });
  m.head=piece((loft,box,face,oval)=>{
    const hair=boss?0x948a81:0x201b1a;
    // Tapered jaw, chin and cheekbones with stronger occlusion under the hat.
    loft(skin,[[-.134,.032,.031,-.077,0,.65],[-.127,.047,.047,-.064,0,.85],
      [-.109,.072,.077,-.035],[-.078,.087,.095,-.017],[-.046,.093,.106,-.006],
      [-.024,.101,.113,-.001],[-.009,.104,.117],[.013,.103,.111,0,0,.7],
      [.03,.103,.12],[.055,.104,.12,0,0,.7],[.105,.09,.09,.007,0,.52]],n,.83);
    // Nose bridge, nostrils, mouth and lower lip.
    loft(skin,[[-.05,.012,.013,-.12,0,.57],[-.04,.024,.022,-.124],
      [-.03,.02,.023,-.123,0,1.14],[.02,.012,.014,-.111]],10);
    for(const s of sides){
      oval(tint(skin,.88),s*.015,-.04,-.13,.013,.008,.012);
      oval(0x39221b,s*.012,-.044,-.141,.005,.003,.004);
      oval(skin,.102*s,-.005,.013,.017,.034,.021);
      oval(tint(skin,.48),s*.116,-.003,.012,.005,.019,.01);
      face(0x452421,[0,-.071,-.124],[s*.033,-.073,-.109],[s*.014,-.064,-.123]);
    }
    oval(0x924633,0,-.077,-.114,.026,.008,.009);
    oval(0x381f1c,0,-.073,-.12,.03,.002,.004);
    loft(hair,[[.053,.109,.122,.002],[.116,.102,.11,.011],[.141,.063,.076,.013]]);
    loft(hair,[[-.048,.08,.043,.056],[-.009,.103,.072,.052],[.07,.108,.082,.045]]);
    if(samson){
      // Squared beard, a heavy brow and a tied saffron headband.
      loft(hair,[[-.157,.058,.046,-.06],[-.137,.074,.069,-.048],[-.108,.087,.095,-.028],[-.085,.093,.101,-.016]],n,.78);
      for(const s of sides){
        face(hair,[s*.099,.021,-.038],[s*.091,-.021,-.067],[s*.05,-.092,-.115],[s*.088,-.11,-.043]);
        face(hair,[0,-.054,-.124],[s*.027,-.053,-.123],[s*.055,-.081,-.103],[0,-.065,-.127]);
        face(hair,[s*.018,.016,-.12],[s*.024,.029,-.121],[s*.08,.04,-.087],[s*.069,.025,-.099]);
        oval(gold,s*.115,-.027,.014,.007,.007,.007);
        face(gold,[0,.069,.139],[s*.05,.069,.131],[s*.113,-.063,.155],[s*.081,-.077,.156]);
      }
      loft(gold,[[.038,.111,.128],[.071,.117,.13],[.082,.115,.129]],n,.87,fold);
      loft(vermilion,[[.045,.114,.13],[.052,.115,.131]],n,.87);
      loft(hair,[[.081,.114,.124],[.14,.113,.12],[.162,.094,.104],[.175,.069,.077]],n,.88,fold);
      box(brass,0,.064,.132,.076,.055,.039);
    }
    if(guard||boss)loft(hair,[[-.14,.043,.05,-.066],[-.11,.071,.083,-.036],[-.09,.089,.101,-.016]]);
    if(hero)for(const s of sides){
      face(hair,[0,-.054,-.124],[s*.018,-.055,-.125],[s*.04,-.075,-.109],[0,-.064,-.126]);
      box(hair,s*.101,.023,-.019,.012,.061,.024);
    }
    for(const s of sides){
      if(shades){
        // Profiled aviators with a brass edge and sky reflected in the top third.
        const frame=hero?brass:ink;
        const profile=[[-.028,.018,.062],[-.023,.03,.061],[-.006,.042,.057],
          [.014,.045,.053],[.026,.041,.054],[.031,.025,.053]];
        const curve=(p,c)=>{p[2]+=.29*abs(p[0]);};
        loft(frame,profile.map(([y,w,x])=>[y,w,.005,-.148,s*x]),10,.76,curve);
        loft(ink,profile.map(([y,w,x])=>[y*.91,w*.93,.006,-.150,s*x]),12,.76,
          (p,c,X,Z,j)=>{curve(p,c);c.set([0x0b1017,0x121a24,0x182731,0x2e4959,0x537180,0x283d5b][j]);});
        box(frame,s*.101,.02,-.05,.007,.009,.142);
      }else{
        if(hero||samson){
          if(sleep)oval(0x2e201e,s*.047,.004,-.105,.021,.002,.01);
          else{
            oval(0xcaa892,s*.047,.006,-.104,.018,.007,.012);
            oval(0x291914,s*.047,.006,-.112,.007,.008,.008);
          }
        }else oval(ink,s*.048,.008,-.108,.013,.006,.01);
        oval(hair,s*.047,.026,-.107,.026,.005,.006);
      }
    }
    if(shades){
      box(hero?brass:ink,0,.016,-.149,.028,.005,.005);
      box(hero?brass:ink,0,.026,-.147,.039,.004,.004);
    }
    if(hero&&!alternate){
      const felt=0x212125;
      // Curled brim, pinched crown and a recessed top crease.
      loft(felt,[[.068,.169,.192,-.009],[.07,.174,.196,-.009],[.078,.173,.195,-.009],[.08,.169,.191,-.009]],32,1,
        (p,c,X,Z)=>{p[1]+=.019*X*X+.013*Z;c.multiplyScalar(.9+X*X*.2);});
      loft(0x2a2727,[[.068,.122,.144],[.091,.126,.146],[.13,.12,.14],
        [.166,.111,.131],[.181,.104,.123],[.19,.086,.109],
        [.184,.06,.094,0,0,.5],[.158,.03,.078,0,0,.3]],28,1,(p,c,X,Z,j)=>{
          if(j>2){const dent=Math.max(0,1-abs(Z+.7)*3);p[0]*=1-.16*dent;p[1]-=.014*Z+.008*dent;c.multiplyScalar(1-.3*dent);}
        });
      loft(0x5a3720,[[.084,.129,.15],[.126,.123,.144]],28);
      loft(0xd2964a,[[.09,.130,.151],[.119,.126,.147]],28);
      box(0x9f6a35,-.128,.105,.003,.008,.038,.065);
      box(brass,-.133,.105,.001,.005,.039,.019);
    }else if(guard){
      loft(ink,[[.04,.114,.129],[.1,.111,.12],[.145,.079,.08],[.16,.03,.03]]);
      loft(trim,[[.044,.104,.093,-.105],[.053,.106,.094,-.11]]);
      box(officer?brass:fabric,0,.09,-.123,.053,.027,.006);
    }else if(contact)loft(0xe9d1a8,[[.048,.12,.14],[.143,.12,.131],[.17,.09,.095]]);
  });
  if(hero){
    // A single jaw morph moves the lower lip and chin independently of the
    // upper lip. It is applied only during the meal.
    const jaw=m.head.attributes.position.clone();
    for(let i=0;i<jaw.count;i++){
      const y=jaw.getY(i),z=jaw.getZ(i);
      if(y<-.071&&z<0)jaw.setY(i,y-.015*Math.min(1,(-y-.071)*220)*Math.min(1,-z*10));
    }
    m.head.morphAttributes.position=[jaw];
  }
  m.thigh=piece((loft,box)=>{
    if(swim){
      loft(skin,[[-.466,.039,.041],[-.436,.069,.071],[-.41,.074,.078,-.005],
        [-.34,.073,.081],[-.282,.084,.097],[-.173,.092,.103]],n);
      loft(pants,[[-.27,.097,.112],[-.257,.101,.115],[-.19,.1,.114],[-.1,.105,.119],[.05,.086,.095]],n,.85,fold);
      loft(ink,[[-.272,.1,.115],[-.232,.105,.12]],n,.85);
      loft(0x53d7cf,[[-.237,.107,.122],[-.225,.108,.121]],n,.85);
      loft(ivory,[[-.266,.102,.119],[-.257,.105,.122]],n,.85);
      return;
    }
    loft(pants,[[-.46,.058,.063],[-.432,.074,.08],[-.397,.078,.085,-.005],
      [-.379,.077,.081,0,0,.72],[-.352,.081,.087],[-.31,.079,.089,-.005],
      [-.223,.09,.103,-.006],[-.14,.096,.114,-.002,0,.91],[-.09,.101,.115,.003,0,.72],
      [-.047,.098,.111,.011,0,.6],[.05,.081,.087,0,0,.5]],n,.88,fold);
    if(sport)loft(trim,[[-.256,.093,.108,-.005],[-.239,.095,.109,-.005]],n,.88);
    if(guard)box(ink,0,-.416,-.074,.119,.105,.035);
  });
  m.shin=piece((loft)=>{
    if(swim){
      loft(skin,[[-.459,.031,.032],[-.407,.042,.046],[-.356,.037,.044,.005],
        [-.306,.043,.048,.01],[-.203,.062,.068,.017],[-.132,.068,.079,.019],
        [-.089,.065,.071,.013],[-.036,.059,.066,.005],[.035,.062,.069]],n);
      return;
    }
    loft(pants,[[-.46,.073,.083,-.009,0,.66],[-.45,.076,.089,-.01],
      [-.427,.075,.089,-.006],[-.41,.069,.079,.003,0,.66],[-.39,.074,.084],
      [-.374,.064,.076],[-.327,.066,.077,.007],[-.19,.076,.084,.01],
      [-.133,.079,.088,.014],[-.065,.074,.082,0,0,.76],[-.05,.078,.085],
      [-.019,.069,.076,-.004,0,.72],[0,.073,.082,-.002],[.038,.063,.064]],n,.91,fold);
  });
  m.foot=piece((loft,box,face,oval)=>{
    if(barefoot){
      loft(skin,[[-.108,.048,.114,-.046,0,.63],[-.097,.055,.121,-.048],
        [-.08,.059,.12,-.046],[-.057,.052,.085,-.023],[-.009,.044,.057],
        [.043,.038,.047]],n,.89);
      for(let i=-2;i<=2;i++)oval(skin,i*.021,-.088,-.161+.005*abs(i),.012,.015,.025);
      return;
    }
    if(sport){
      loft(ivory,[[-.108,.065,.134,-.05],[-.092,.069,.147,-.053],[-.058,.068,.142,-.049]],n,.72);
      loft(fabric,[[-.058,.067,.141,-.049],[-.036,.061,.125,-.043],[-.006,.055,.08,-.009],[.049,.053,.065]],n,.78);
      for(let i=0;i<3;i++)box(ivory,0,-.025+.009*i,-.129+i*.015,.071,.008,.007);
      return;
    }
    loft(soles,[[-.109,.064,.141,-.053],[-.103,.067,.144,-.053],[-.087,.067,.144,-.053]],n,.68);
    loft(shoe,[[-.088,.067,.144,-.053],[-.075,.068,.143,-.052],
     [-.049,.063,.136,-.048],[-.036,.062,.113,-.034],[-.014,.062,.087,-.006],
     [.035,.058,.073,.004,0,.6],[.063,.055,.064,0,0,.45]],n,.78);
    if(!civil)for(let i=0;i<4;i++)box(0x534038,0,-.032+i*.007,-.137+i*.011,.077,.005,.006);
  });
  m.upper=piece((loft)=>{
    if(swim){
      loft(skin,[[-.352,.041,.045],[-.323,.057,.061],[-.277,.055,.059],
        [-.195,.073,.084],[-.138,.074,.087],[-.097,.068,.081],
        [-.042,.08,.094],[.01,.077,.082],[.042,.055,.061],[.057,.03,.032]],n);
      return;
    }
    loft(fabric,[[-.36,.047,.053],[-.321,.064,.07],[-.294,.061,.064,0,0,.72],
      [-.266,.069,.076],[-.237,.067,.073,0,0,.74],[-.201,.077,.082],
      [-.125,.078,.091,0,0,.95],[-.063,.081,.094],[-.012,.085,.095],
      [.032,.076,.084,0,0,.95],[.057,.054,.062],[.065,.031,.038]],n,.95,fold);
    if(casual)loft(fabric,[[-.322,.076,.086],[-.313,.079,.087],[-.257,.078,.086]],n,.96,fold);
    if(sport){
      loft(trim,[[-.108,.085,.098],[-.069,.085,.098]],n);
      loft(0xdf9f3d,[[-.135,.082,.096],[-.122,.083,.097]],n);
    }
    if(guard)loft(trim,[[-.216,.079,.088],[-.168,.084,.099]]);
    if(samson){
      loft(vermilion,[[-.289,.081,.09],[-.256,.085,.095],[-.211,.083,.091]],n,.88,fold);
      loft(gold,[[-.262,.087,.096],[-.25,.087,.097]],n,.88,fold);
      loft(vermilion,[[-.07,.088,.099],[-.026,.091,.099]],n,.88);
    }
  });
  function sleeve(loft,box,face,oval){
    if(samson){
      loft(skin,[[-.339,.046,.049],[-.22,.059,.062],[-.133,.069,.082],[-.06,.079,.085],[.039,.069,.077]],n);
      loft(black,[[-.357,.055,.06],[-.19,.067,.074]]);
      for(let i=0;i<4;i++)loft(i===2?gold:ivory,[[-.35+.032*i,.056+i*.003,.062+i*.003],[-.322+.032*i,.058+i*.003,.064+i*.003]],n,.85,fold);
      return;
    }
    if(swim||casual){
      loft(skin,[[-.332,.034,.039],[-.29,.035,.04],[-.22,.044,.048],
       [-.139,.055,.062],[-.081,.061,.066],[-.043,.061,.063],[.019,.054,.057]],n);
      if(casual){
        loft(0xaa8a43,[[-.289,.041,.046],[-.259,.044,.048]],n);
        oval(ink,.041,-.273,-.003,.008,.019,.021);
      }
      return;
    }
    if(sport||sleep){
      loft(fabric,[[-.328,.043,.048],[-.29,.047,.054],[-.196,.063,.065],
        [-.112,.066,.073],[-.059,.068,.074],[.028,.061,.068]],n,.89,fold);
      loft(trim,[[-.322,.049,.054],[-.305,.052,.057]],n);
      return;
    }
    loft(suit?fabric:skin,[[-.301,.049,.053,0,0,.77],[-.291,.052,.057],
      [-.225,.05,.055],[-.174,.058,.061,0,0,.87],[-.111,.065,.074],
      [-.081,.064,.069,0,0,.86],[-.052,.07,.075],
      [-.024,.063,.068,0,0,.76],[.008,.065,.07],[.03,.057,.06]],n,1,fold);
    if(suit){
      loft(ivory,[[-.316,.046,.052],[-.288,.049,.056]]);
      for(let i=0;i<3;i++)oval(shoe,.05,-.265+i*.023,.013,.004,.008,.008);
    }else loft(lapel,[[-.052,.072,.079],[.037,.074,.081]]);
    if(hero){
      loft(brass,[[-.339,.044,.049],[-.318,.044,.05]]);
      oval(0xe2b97a,.041,-.327,0,.006,.018,.018);
    }
  }
  // A separate wrist permits a curved grip without a second closed fist.
  if(hero||kind==='guard'||boss)m.sleeve=piece(sleeve);
  m.fore=piece((loft,box,face,oval)=>{
    sleeve(loft,box,face,oval);
    const hand=gloves?shoe:skin;
    if(swim||sleep){
      loft(skin,[[-.404,.042,.018],[-.371,.044,.022],[-.327,.035,.034],[-.314,.034,.037]],n);
      for(let i=0;i<4;i++){
        const x=(i-1.5)*.02;
        oval(skin,x,-.423+.005*abs(i-2),.002,.011,.055-.004*abs(i-2),.012);
      }
      oval(skin,-.042,-.38,-.01,.018,.044,.022);
      return;
    }
    loft(hand,[[-.439,.039,.047],[-.42,.054,.06],[-.38,.052,.062],
      [-.35,.042,.052],[-.308,.04,.043]],n,.8);
    if(!civil){
      for(let i=0;i<4;i++){
        const z=-.044+i*.029,y=-.428+.013*abs(i-1.4);
        oval(tint(hand,1.2),-.004,y,z,.051,.026,.016);
        oval(hand,-.041,y+.023,z,.018,.035,.015);
      }
      oval(tint(hand,1.1),-.049,-.378,-.024,.019,.043,.024);
    }
    if(guard)loft(trim,[[-.35,.048,.059],[-.314,.048,.052]]);
  });
  if(sleep){
    m.eyesClosed=m.head;
    m.head=wardrobe('hero','sport').head;
  }
  // Broader torso, thicker sleeves and fuller trousers on the same skeleton.
  if(samson)for(const key of ['chest','upper','thigh','shin','pelvis']){
    m[key].scale(key==='chest'?1.16:1.1,1,1.10);
  }
  models.set(cache,m);
  return m;
}

const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t){t=clamp(t);return t*t*(3-2*t);}
const mix=(a,b,t)=>a+(b-a)*t;
const pulse=(t,start,peak,end)=>smooth((t-start)/(peak-start))*(1-smooth((t-peak)/(end-peak)));
// Two rigid links and a bend direction in character space. Reuse scratch vectors
// across the cast. No matrix traversal, iterative solver or limb scaling per tick.
const axis=new THREE.Vector3(),bend=new THREE.Vector3(),hinge=new THREE.Vector3();
const up=new THREE.Vector3(),side=new THREE.Vector3(),basis=new THREE.Matrix4();
const shoulderQ=new THREE.Quaternion(),inv=new THREE.Quaternion();
const origin=new THREE.Vector3(),chestQ=new THREE.Quaternion(),ankle=new THREE.Euler();
function link(q,along,across){
  up.copy(axis).multiplyScalar(-along).addScaledVector(bend,-across).normalize();
  side.crossVectors(hinge,up);
  q.setFromRotationMatrix(basis.makeBasis(hinge,up,side));
}
function solve(parentQ,base,a,b,target,pole,isArm,foot,grip=false){
  const l=a.position; // hip or shoulder relative to the parent
  origin.copy(l).applyQuaternion(parentQ).add(base);
  axis.subVectors(target,origin);
  const A=-b.position.y,B=grip?.33:isArm?.392:.43;
  const distance=Math.max(.03,Math.min(A+B-.0005,axis.length()));
  axis.normalize();
  bend.copy(pole).addScaledVector(axis,-axis.dot(pole)).normalize();
  hinge.crossVectors(axis,bend);
  if(isArm)hinge.negate();
  const along=(A*A-B*B+distance*distance)/(2*distance);
  const across=Math.sqrt(Math.max(0,A*A-along*along));
  link(shoulderQ,along,across);
  link(b.quaternion,distance-along,-across);
  if(foot)foot.quaternion.premultiply(inv.copy(b.quaternion).invert());
  b.quaternion.premultiply(inv.copy(shoulderQ).invert());
  a.quaternion.copy(shoulderQ).premultiply(inv.copy(parentQ).invert());
}
// Paired animation is authored in shared metres around the midpoint of the
// two fighters. The initiator faces -Z. Each rig converts the same contacts
// to its own frame, so changing the distance or facing never separates them.
// Trunk keys are [phase, hip xyz, hip pitch, heading, spine bend, chin].
// Both hand targets are xyz. Both ankle targets include a final roll angle.
const grapples={
  wrestle:{
    trunk:[
      [0,0,.88,.6,0,-.21,-.12,-.05],
      [.21,.277,.56,.27,-.13,-.236,-.8,.56],
      [.37,.27,.7,.21,-.11,-.33,-.85,.43],
      [.51,.363,.69,.1,-.13,-.022,-.98,.29],
      [.68,.626,.448,-.145,-.15,.97,-1.238,.04],
      [.8,.675,.47,-.195,-.16,1.09,-1.204,.22],
      [1,.69,.44,-.208,-.17,1.1,-1.239,.2]],
    hands:[
      [0,-.16,1.46,.17,.16,1.45,.29],
      [.22,-.266,.638,-.35,.277,.672,-.247],
      [.39,-.213,.755,-.086,.253,.769,-.122],
      [.53,-.165,.713,-.188,.208,.732,-.19],
      [.68,-.304,.335,-.632,.47,.193,-.805],
      [1,-.361,.319,-.703,.432,.226,-.821]],
    feet:[
      [0,-.23,0,.39,0,.23,0,.81,0],
      [.19,-.15,0,.051,0,.33,.19,.86,-.83],
      [.38,-.18,0,.011,0,.397,.203,.76,-.81],
      [.56,.212,.176,.51,-.72,.868,.228,.441,-.92],
      [.7,.583,.19,.503,-.98,1.337,.196,-.323,-.87],
      [1,.68,.199,.549,-.985,1.338,.204,-.403,-1.02]]
  },
  pinned:{
    trunk:[
      [0,0,1.036,-.6,0,-.21,-.12,-.05],
      [.226,-.05,.98,-.362,0,.08,-.36,-.26],
      [.38,-.028,1.02,-.375,.32,.074,-.17,-.22],
      [.518,-.021,.88,-.344,.86,.05,-.103,-.22],
      [.695,0,.212,-.236,1.532,0,0,.076],
      [.739,0,.238,-.236,1.431,.021,.038,-.1],
      [.804,0,.211,-.236,1.57,0,.003,-.065],
      [1,0,.211,-.236,1.57,0,.003,-.078]],
    hands:[
      [0,.19,1.71,-.091,-.19,1.71,-.231],
      [.225,.45,.956,-.11,.001,.94,-.102],
      [.396,.455,1.13,-.04,-.128,1.069,.021],
      [.52,.527,1.18,-.582,-.651,1.15,-.27],
      [.69,.658,.097,-1.002,-.78,.124,-.401],
      [.78,.601,.182,-1.014,-.69,.158,-.46],
      [1,.631,.105,-.963,-.681,.125,-.46]],
    feet:[
      [0,.27,0,-.356,0,-.27,0,-.845,0],
      [.244,.358,0,-.212,0,-.342,0,-.53,0],
      [.378,.275,.257,.061,.19,-.294,.269,-.112,.026],
      [.5,.207,.527,.356,.62,-.254,.47,.347,.481],
      [.687,.249,.363,.68,1.31,-.247,.497,.58,1.28],
      [.814,.305,.134,.708,1.471,-.348,.153,.668,1.42],
      [1,.308,.133,.718,1.41,-.338,.138,.685,1.435]]
  },
  judo:{
    trunk:[
      [0,0,1.036,.6,0,-.21,-.12,-.05],
      [.196,-.091,.918,.269,-.025,.228,-.345,-.075],
      [.349,-.046,.78,.133,-.099,2.68,-.314,-.136],
      [.458,-.057,.922,.122,-.1,3.026,-.711,.322],
      [.551,-.112,.889,.166,-.112,3.27,-1.029,.26],
      [.699,-.143,.825,.212,-.151,3.747,-.934,-.01],
      [.843,-.181,.929,.195,-.021,3.904,-.489,-.314],
      [1,-.18,1.012,.206,0,4.075,-.195,-.421]],
    hands:[
      [0,-.19,1.71,.091,.19,1.71,.231],
      [.193,-.168,1.298,-.169,.249,1.146,-.196],
      [.34,.237,1.209,-.124,.176,.984,-.354],
      [.468,.404,1.378,.464,.059,1.369,.256],
      [.55,.478,1.296,.873,.301,1.428,.69],
      [.694,.354,.542,.797,-.41,.874,.76],
      [.835,.352,1.057,.456,-.364,1.184,.629],
      [1,.184,1.479,.354,-.158,1.55,.701]],
    feet:[
      [0,-.27,0,.356,0,.27,0,.845,0],
      [.195,-.366,0,.143,0,.296,.085,.618,0],
      [.305,.067,.256,.415,-.61,-.326,0,.154,0],
      [.402,.27,0,.191,0,-.394,0,.068,0],
      [.687,.209,0,.03,0,-.518,0,.36,0],
      [1,.164,0,.057,0,-.481,0,.355,0]]
  },
  thrown:{
    trunk:[
      [0,0,.88,-.6,0,-.21,-.12,-.05],
      [.189,.014,.848,-.291,0,-.08,-.229,-.135],
      [.346,.061,.922,-.214,-.201,.083,-.495,.09],
      [.458,.227,1.354,-.01,-1.18,.059,-.14,-.161],
      [.55,.429,1.508,.701,-2.27,.042,-.279,-.229],
      [.637,.681,.911,1.078,-3.614,0,-.131,-.174],
      [.694,.693,.187,1.113,-4.698,0,-.04,-.021],
      [.735,.701,.252,1.128,-4.612,0,-.046,.022],
      [.81,.691,.184,1.143,-4.715,0,-.025,-.017],
      [1,.691,.184,1.14,-4.715,0,-.02,-.008]],
    hands:[
      [0,.16,1.46,-.17,-.16,1.45,-.29],
      [.19,.129,1.304,.089,-.305,1.245,.12],
      [.349,.418,1.21,.272,-.274,1.013,.226],
      [.455,.471,1.42,.574,-.19,1.105,.631],
      [.56,.596,1.176,.823,.105,.944,.803],
      [.653,1.195,.618,.836,.187,.658,.642],
      [.695,1.352,.096,.799,.193,.331,.801],
      [.82,1.295,.127,.91,.08,.127,.752],
      [1,1.255,.101,.97,.025,.113,.788]],
    feet:[
      [0,.23,0,-.39,0,-.23,0,-.81,0],
      [.216,.244,0,-.203,0,-.216,0,-.57,0],
      [.342,.279,.237,-.475,-.64,-.184,.279,-.768,-.933],
      [.46,.533,.966,-.647,-1.053,.032,1.107,-.866,-1.27],
      [.56,.692,2.006,.305,-2.064,.247,2.06,.233,-2.161],
      [.648,.951,1.384,1.628,-3.35,.315,1.471,1.538,-3.39],
      [.697,.956,.435,1.827,-4.37,.42,.61,1.694,-4.16],
      [.806,.977,.147,1.929,-4.98,.461,.139,1.931,-5.01],
      [1,.973,.136,1.941,-4.946,.476,.145,1.944,-4.973]]
  }
};
function sampleTrack(track,t,out){
  let i=1;
  while(i<track.length-1&&t>track[i][0])i++;
  const a=track[i-1],b=track[i],u=(t-a[0])/(b[0]-a[0]);
  const k=mix(u,smooth(u),.54);
  for(let j=1;j<a.length;j++)out[j]=mix(a[j],b[j],k);
  return out;
}
// The base is the local origin. The near rim is the pivot during a sip.
const rimY=.115,rimZ=.05;
function tumbler(){
  const glass=new THREE.Group();glass.name='tumbler';
  const crystal=(color,opacity)=>new THREE.MeshPhongMaterial({
    color,opacity,transparent:true,depthWrite:false,specular:0xffffff,shininess:110});
  const wall=crystal(0xbde6ee,.20),edge=crystal(0xf4ffff,.82);
  function mesh(name,geometry,material,x=0,y=0,z=0,order=0){
    const obj=new THREE.Mesh(geometry,material);
    obj.name=name;obj.position.set(x,y,z);obj.renderOrder=order;
    glass.add(obj);return obj;
  }
  mesh('crystal',new THREE.CylinderGeometry(.05,.048,rimY,32,1,true),wall,0,rimY/2,0,5);
  mesh('heavy base',new THREE.CylinderGeometry(.048,.047,.014,32),crystal(0xafc7c9,.62),0,.007,0,6);
  for(const [r,y] of [[rimZ,rimY],[.048,.013],[.047,.003]]){
    mesh('rim',new THREE.TorusGeometry(r,.0017,7,40),edge,0,y,0,7).rotation.x=PI/2;
  }
  // Softbox reflections and cuts along the base of the glass.
  const facets=sculpt((loft,box,face)=>{
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      const tip=(b,h)=>[.049*cos(b),h,.049*sin(b)];
      face(0xbae0e5,tip(a-.058,.004),tip(a+.058,.004),tip(a,.029));
    }
    for(const a of [-1.21,-.35,1.95]){
      const at=(b,y)=>[(.0486+.002*y/rimY)*cos(b),y,(.0486+.002*y/rimY)*sin(b)];
      face(0xffffff,at(a-.052,.041),at(a+.013,.034),at(a+.03,.109),at(a-.044,.107));
    }
  },8);
  const gleam=crystal(0xfffbf2,.67);gleam.side=THREE.DoubleSide;
  mesh('highlights',facets,gleam,0,0,0,7);
  const liquor=new THREE.CylinderGeometry(.046,.044,.052,36);
  const liquid=mesh('whisky',liquor,new THREE.MeshPhongMaterial({
    color:0xe48013,emissive:0x602603,specular:0xffbd4e,shininess:72,
    side:THREE.DoubleSide,transparent:true,opacity:.87}),0,.04,0,2);
  const surface=liquor.attributes.position,top=[];
  for(let i=0;i<surface.count;i++)if(surface.getY(i)>0)top.push(i);
  const cube=sculpt(loft=>loft(0xffffff,[[-.014,.011,.011],[-.011,.014,.014],
    [.011,.014,.014],[.014,.011,.011]],12,.28),12);
  const frost=crystal(0xd9f4ff,.79);
  const ice=[mesh('ice',cube,frost,-.018,.065,.005,3),mesh('ice',cube,frost,.016,.059,-.006,3)];
  const glove=sculpt((loft,box,face,oval)=>{
    oval(shoe,.061,.026,.016,.024,.041,.042,14);
    oval(shoe,.074,.019,.045,.036,.032,.036,14);
    oval(0x302626,.03,.057,.044,.035,.013,.014,12);
  },12);
  mesh('grip',glove,leather);
  const kid=new THREE.MeshPhongMaterial({color:0x302426,specular:0x241a12,shininess:33});
  for(let i=0;i<4;i++){
    const path=[];
    for(let j=0;j<6;j++){
      const a=.055-j*(.29+.021*i);
      path.push(new THREE.Vector3(.057*cos(a),.005+i*.015+.002*j,.057*sin(a)));
    }
    mesh('finger',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),10,.0085,8),kid);
  }
  function pour(pitch,drank){
    // The liquid surface stays level in world space as the wrist turns.
    const slope=Math.tan(pitch),height=.066-.008*drank;
    for(const i of top){
      const level=height+surface.getZ(i)*slope;
      surface.setY(i,Math.max(.014,Math.min(.114,level))-liquid.position.y);
    }
    surface.needsUpdate=true;
    liquor.computeVertexNormals();
    for(let i=0;i<2;i++){
      const obj=ice[i];obj.position.z=(i?-.009:.006)+.007*slope;
      obj.position.y=height+obj.position.z*slope-.006;
      obj.rotation.set(-pitch*.84+(i?-.14:.19),i?.37:-.22,.12);
    }
  }
  return {glass,pour};
}

// The origin is the tip of the fork. Constrain the wrist to its handle while
// the other end follows the slice of steak from the plate to the mouth.
function dinnerFork(){
  const fork=new THREE.Group();fork.name='dinner fork';
  const handle=sculpt((loft,box,face,oval)=>{
    const steel=0xe5e8e8;
    for(let j=-1.5;j<2;j++)box(steel,-.017,0,j*.007,.039,.003,.0033);
    box(steel,-.041,0,0,.018,.004,.026);
    box(steel,-.095,0,0,.11,.006,.009);
    oval(brass,-.173,0,0,.071,.008,.012,10);
    oval(shoe,-.183,0,0,.057,.041,.041,12);
    for(let i=0;i<4;i++)oval(0x332827,-.144-i*.02,-.007,-.019,.013,.036,.024,10);
    oval(0x392d2b,-.151,.025,.015,.038,.019,.019,10);
  },10);
  fork.add(new THREE.Mesh(handle,material(0xa5a09a,55)));
  const steak=sculpt((loft,box)=>{
    loft(0x8d3624,[[-.011,.016,.011],[-.007,.022,.013],[.007,.021,.014],[.012,.018,.012]],10,.54);
    box(0x502515,-.002,.012,0,.01,.002,.022);
  },10);
  const bite=new THREE.Mesh(steak,skinSheen);
  bite.name='steak bite';fork.add(bite);
  return {fork,bite};
}

// A separate two-hand grip lets the wrists follow one rigid prop. Build it only
// for an actor who actually equips the sidearm, then share the mesh geometry.
const pistols=[];
function makeSidearm(single=false){
  const slot=single?1:0;
  if(pistols[slot])return pistols[slot].clone();
  const blueSteel=0x273643,edge=0x65727c,grip=0x181b22,stitch=0x4f4038;
  const model=sculpt((loft,box,face,oval)=>{
    loft(grip,[[-.080,.019,.029,.020],[-.073,.022,.031,.019],
      [.041,.019,.026,-.004],[.062,.019,.031,-.004]],12,.45);
    box(blueSteel,0,-.078,.021,.052,.016,.065);
    loft(blueSteel,[[.035,.021,.113,-.060],[.071,.023,.116,-.062],
      [.092,.021,.115,-.061],[.098,.016,.112,-.061]],16,.18);
    box(ink,0,.038,-.080,.043,.026,.129);
    box(grip,0,.105,-.161,.010,.014,.017);
    box(grip,0,.105,.028,.042,.014,.012);
    for(const s of [-1,1]){
      box(edge,s*.021,.084,-.069,.003,.006,.179);
      for(let i=0;i<6;i++)box(grip,s*.023,.071,.032-i*.006,.003,.029,.0025);
      box(0xb3bbc1,s*.016,.103,.036,.007,.006,.004);
    }
    box(edge,0,.071,-.178,.032,.032,.008);
    oval(0x0d0e11,0,.071,-.183,.012,.012,.004);
    // Gloved palms, cuffs and overlapped fingers.
    oval(shoe,.029,-.006,.019,.039,.047,.052,12);
    oval(shoe,.048,-.008,.061,.042,.043,.035,12);
    if(!single){
      oval(shoe,-.034,-.015,-.014,.038,.048,.056,12);
      oval(shoe,-.063,-.026,.025,.046,.041,.044,12);
      oval(stitch,-.034,.017,-.031,.016,.013,.048,12);
    }
    oval(stitch,.027,.018,-.052,.014,.014,.053,12);
    for(let i=0;i<3;i++){
      oval(0x342925,.011,-.046+i*.020,-.037,.042,.012,.019,12);
      if(!single)oval(0x392f2c,-.008,-.053+i*.020,-.059,.048,.012,.015,12);
    }
  },12);
  const pistol=pistols[slot]=new THREE.Mesh(model,leather);
  pistol.name='sidearm';pistol.castShadow=true;
  const flare=sculpt((_,box,face,oval)=>{
    oval(0xfff4c6,0,0,-.032,.029,.029,.073,10);
    for(let i=0;i<10;i++){
      const point=(a,r,z)=>[r*cos(a),r*sin(a),z];
      const a=i*PI/5;
      face(0xffbf49,point(a-.41,.023,0),point(a+.41,.023,0),
        point(a,i%2?.037:.088,i%2?-.19:-.062));
    }
  },8);
  const burst=new THREE.Mesh(flare,new THREE.MeshBasicMaterial({
    vertexColors:true,toneMapped:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,transparent:true,depthWrite:false
  }));
  burst.name='muzzle flash';burst.position.set(0,.071,-.186);
  burst.visible=false;pistol.add(burst);
  return pistol.clone();
}

// Hand positions through entry, catch, pull, push and high-elbow recovery.
// A closed Catmull-Rom curve avoids slowing the hands at each sample point.
const crawl=[[.193,-.1,-1.066],[.242,-.322,-.989],[.129,-.564,-.529],
 [.167,-.465,-.048],[.318,-.146,.249],[.557,.114,.076],[.616,.213,-.454],[.397,.124,-.897]];
function stroke(t,k){
  const f=t*8,i=Math.floor(f),u=f-i;
  const a=crawl[(i+7)%8][k],b=crawl[i%8][k],c=crawl[(i+1)%8][k],d=crawl[(i+2)%8][k];
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
}

export function actor(kind='hero',witness=false){
  if(kind==='civilian'&&witness)kind='witness';
  const root=new THREE.Group();
  const rival=kind==='samson',size=rival?1.18:1;
  if(rival){root.name='Samson';root.scale.setScalar(size);}
  let m=wardrobe(kind),style='classic';
  const shadow=blob.clone();shadow.position.y=.036;root.add(shadow);
  function part(parent,key,x,y,z=0){
    const obj=new THREE.Mesh(m[key],key==='head'?skinSheen:key==='foot'?leather:cloth);
    obj.castShadow=true;obj.receiveShadow=true;obj.position.set(x,y,z);obj.name=key;
    parent.add(obj);return obj;
  }
  const hips=part(root,'pelvis',0,.96), chest=part(hips,'chest',0,0), head=part(chest,'head',0,.697,-.027);
  const limbs=[-1,1].map(s=>{
    const arm=part(chest,'upper',s*(rival?.263:.231),.465),fore=part(arm,'fore',0,-.318);
    const thigh=part(hips,'thigh',s*.103,0),shin=part(thigh,'shin',0,-.422);
    fore.scale.x=s;
    const foot=part(shin,'foot',0,-.43);
    return {s,arm,fore,thigh,shin,foot,goal:new THREE.Vector3()};
  });
  const hand=new THREE.Vector3(),pole=new THREE.Vector3();
  // Swap the shared part geometries without rebuilding the skeleton or props.
  function outfit(key){
    if(kind!=='hero'||!outfits.includes(key)||style===key)return style;
    m=wardrobe(kind,key);style=key;
    hips.geometry=m.pelvis;chest.geometry=m.chest;head.geometry=m.head;
    for(const {arm,fore,thigh,shin,foot} of limbs){
      arm.geometry=m.upper;fore.geometry=m.fore;thigh.geometry=m.thigh;
      shin.geometry=m.shin;foot.geometry=m.foot;
    }
    return style;
  }
  let clock=0,lastTime=-1;
  const fighter=kind==='guard'||kind==='boss'||rival;
  let drink=null,weapon=null,rideGun=null,canEquip=false,meal=null;
  function seated(t,time,dining=false){
    if(!drink){drink=tumbler();root.add(drink.glass);}
    const {glass,pour}=drink;
    glass.visible=true;shadow.visible=false;
    const lift=smooth((t-.14)/.25)*(1-smooth((t-.60)/.26));
    const tilt=smooth((t-.39)/.11)*(1-smooth((t-.52)/.08));
    const swallow=pulse(t,.48,.54,.62),exhale=pulse(t,.62,.72,.85);
    const breath=sin(time*2.4),pitch=.17*lift+.685*tilt;
    const dip=dining?smooth((time-.15)/1.13)*(1-smooth((time-1.53)/.5)):0;
    const eat=dining?smooth((time-1.49)/1.72)*(1-smooth((time-3.62)/1.54)):0;
    const chew=dining?smooth((time-3.68)/.28)*(1-smooth((time-5.32)/.66)):0;
    hips.position.set(0,.53,0);hips.rotation.set(0,0,0);
    chest.rotation.set(.078-.123*lift+.009*breath+.021*exhale,-.055*lift,0,'YXZ');
    head.rotation.set(-.1+.05*lift+.214*tilt-.048*swallow-.09*exhale,
      .24*(1-lift)-.03*lift,.023*sin(time*1.3),'YXZ');
    if(dining){
      chest.rotation.x-=.16*dip+.11*eat;
      head.rotation.x-=.24*dip+.053*eat+.019*chew*sin(time*11);
      head.rotation.y-=.17*eat;
      head.morphTargetInfluences[0]=smooth((time-2.89)/.39)*(1-smooth((time-3.38)/.25))+
        chew*(.22+.21*sin(time*11));
    }
    chestQ.copy(chest.quaternion);
    // Transform the lower lip to actor space. Move the glass in an arc,
    // holding the rim to the moving lip throughout the tilt and swallow.
    const lip=origin.set(0,-.074,-.125).applyQuaternion(head.quaternion).add(head.position)
      .applyQuaternion(chestQ).add(hips.position);
    glass.rotation.x=pitch;
    const pivot=axis.set(0,rimY,rimZ).applyQuaternion(glass.quaternion);
    glass.position.set(mix(dining?.236:.177,lip.x-pivot.x,lift),
      mix(dining?.802:.724+.004*breath,lip.y-pivot.y,lift),
      mix(dining?-.463:-.372,lip.z-pivot.z,lift)-.124*sin(PI*lift));
    pour(pitch,smooth((t-.48)/.075));
    if(dining){
      if(!meal){meal=dinnerFork();root.add(meal.fork);}
      const {fork,bite}=meal;
      fork.visible=true;
      fork.rotation.set(0,mix(.54,-.82,eat),mix(-.47,.34,eat),'YXZ');
      fork.position.set(mix(-.086+.024*dip,lip.x,eat)-.046*sin(PI*eat),
        mix(.873-.098*dip,lip.y-.007,eat),mix(-.43,lip.z,eat)-.066*sin(PI*eat));
      bite.visible=time>=1.46&&time<3.57;
      bite.scale.setScalar(1-smooth((time-3.32)/.25));
    }
    for(const {s,arm,fore,thigh,shin,foot,goal} of limbs){
      thigh.visible=true;
      goal.set(.154*s,.109,s>0?-.538:-.471);
      foot.rotation.set(0,-s*.11,0);
      pole.set(s*.094,1,-1);
      solve(hips.quaternion,hips.position,thigh,shin,goal,pole,false,foot);
      if(s>0){
        fore.geometry=m.sleeve;
        hand.set(.078,.023,.043).applyQuaternion(glass.quaternion).add(glass.position);
        pole.set(.49+.29*lift,-1,.28);
      }else if(dining){
        fore.geometry=m.sleeve;
        hand.set(-.226,0,0).applyQuaternion(meal.fork.quaternion).add(meal.fork.position);
        pole.set(-.55-.35*eat,-1,.25);
      }else{
        hand.set(-.151,.694,-.34);pole.set(-.31,-1,.28);
      }
      solve(chestQ,hips.position,arm,fore,hand,pole,true,null,s>0||dining);
    }
  }
  function sleeping(time){
    const breathe=sin(time*1.35);
    shadow.visible=false;
    // Align the head with the pillow at -Z, left forearm resting over the
    // chest, right arm parallel to the body and heels on the mattress.
    hips.position.set(0,.132,0);hips.rotation.set(PI*.5,PI,0,'YXZ');
    chest.rotation.set(-.117-.009*breathe,.015,0,'YXZ');
    head.rotation.set(.22+.005*breathe,-.36,.018,'YXZ');
    chestQ.multiplyQuaternions(hips.quaternion,chest.quaternion);
    for(const {s,arm,fore,thigh,shin,foot,goal} of limbs){
      thigh.visible=true;
      goal.set(-s*.157,.095,s>0?.846:.843);
      foot.rotation.set(1.36,PI-s*.293,0,'YXZ');
      pole.set(-s*.21,1,.03);
      solve(hips.quaternion,hips.position,thigh,shin,goal,pole,false,foot);
      if(s<0)hand.set(.054,.356+.006*breathe,-.378);
      else hand.set(-.285,.102,.211);
      if(s<0)pole.set(.43,-.74,.98);else pole.set(-.81,-.55,.25);
      solve(chestQ,hips.position,arm,fore,hand,pole,true);
    }
  }
  let swimming=false,effort=0;
  function swimmingPose(time,speed){
    shadow.visible=false;
    const dt=time-lastTime,target=clamp(speed/.75);
    if(!swimming||dt<0||dt>.5)effort=target;
    else effort+=Math.sign(target-effort)*Math.min(dt*2.8,abs(target-effort));
    swimming=true;
    const q=smooth(effort),cycle=(time*.66)%1,w=2*PI*cycle;
    const bob=sin(2*w),roll=sin(w),breath=pulse(cycle,.49,.69,.906);
    // Roll through the recovering shoulder. Raise and turn the face to breathe.
    hips.position.set(.016*roll*q,mix(-.48,-.176,q)+.017*bob,.085*q);
    hips.rotation.set(mix(-.15,-1.35,q),.128*roll*q,.025*roll,'XYZ');
    chest.rotation.set(mix(.062,.025+.06*breath,q),.242*roll*q,.023*roll,'XYZ');
    head.rotation.set(mix(.086,.55+.176*breath,q),-.12*roll-.75*breath*q,-.06*roll*q,'YXZ');
    chestQ.multiplyQuaternions(hips.quaternion,chest.quaternion);
    for(const {s,arm,fore,thigh,shin,foot,goal} of limbs){
      const t=(cycle+(s<0?.5:0))%1,sweep=sin(w)*s;
      const kick=s*sin(3*w),recovery=pulse(t,.43,.675,.98);
      thigh.visible=true;
      // Six-beat flutter kick, with flexion from the hips and ankles trailing.
      thigh.rotation.set(mix(.44+.34*sweep,-.057+.218*kick,q),0,s*mix(.262,.035,q));
      shin.rotation.set(mix(-.73-.34*s*cos(w),-.146-.126*s*sin(3*w-.88),q),0,0);
      foot.rotation.set(mix(-.2,-1.027+.13*kick,q),-s*.1,0);
      hand.set(s*mix(.511+.121*cos(w),stroke(t,0),q),
        mix(-.096+.043*roll,stroke(t,1),q),mix(-.322+.109*sweep,stroke(t,2),q));
      pole.set(s*(.63+.34*q),mix(-.51,.65+.64*recovery,q),mix(.63,.28,q));
      solve(chestQ,hips.position,arm,fore,hand,pole,true);
    }
  }
  function shower(time){
    // Rinse the crown, then sweep a hand across the opposite shoulder.
    const sway=sin(time*1.5),wash=sin(time*7.6),lift=cos(time*2.15);
    shadow.visible=true;shadow.position.set(0,.031,0);shadow.scale.set(1,1,1);
    hips.position.set(.03*sway,.913,0);hips.rotation.set(0,.12*sway,0,'YXZ');
    chest.rotation.set(-.12+.043*lift,.14*sway,-.04*sway,'YXZ');
    head.rotation.set(-.19+.26*lift,.09*wash,.041*lift,'YXZ');
    chestQ.multiplyQuaternions(hips.quaternion,chest.quaternion);
    for(const {s,arm,fore,thigh,shin,foot,goal} of limbs){
      goal.set(s*.18,.109,.096*s);foot.rotation.set(0,-s*.13,0);
      pole.set(s*.136,0,-1);
      solve(hips.quaternion,hips.position,thigh,shin,goal,pole,false,foot);
      const reach=smooth((lift*s+.48)/.96);
      hand.set(s*mix(-.135,.085,reach),mix(.452+.045*wash,.833+.017*wash*s,reach),
        mix(-.224,-.097+.089*wash,reach)-.09*sin(PI*reach));
      hand.applyQuaternion(chestQ).add(hips.position);
      pole.set(s*.71,mix(-1,.48,reach),-.81);
      solve(chestQ,hips.position,arm,fore,hand,pole,true);
    }
  }
  const trackData=new Float64Array(9);
  function grapple(state,t,range){
    const clip=grapples[state],winning=state==='wrestle'||state==='judo';
    // Close the distance on entry. Roots stay at their simulation positions.
    const sign=winning?1:-1,d=Number.isFinite(range)?range:1.2;
    const half=mix(.6,d*.5,smooth(t/.224));
    const key=sampleTrack(clip.trunk,t,trackData),yaw=key[5];
    hips.position.set(sign*key[1]/size,key[2]/size,(sign*key[3]-half)/size);
    hips.rotation.set(key[4],yaw,0,'YXZ');
    chest.rotation.set(key[6],0,0,'YXZ');
    head.rotation.set(key[7],0,0,'YXZ');
    chestQ.multiplyQuaternions(hips.quaternion,chest.quaternion);
    const landing=smooth((t-.515)/.175);
    shadow.visible=true;
    shadow.position.set(hips.position.x,.034,hips.position.z);
    shadow.scale.set(1+.36*landing,1,1+.97*landing);
    sampleTrack(clip.feet,t,trackData);
    for(const {s,thigh,shin,foot,goal} of limbs){
      const i=s<0?1:5,roll=key[i+3];
      const sole=Math.max(.1,.109*cos(roll)+sin(roll)*(sin(roll)>0?.091:-.197));
      goal.set(sign*key[i]/size,Math.max(sole,key[i+1]/size),(sign*key[i+2]-half)/size);
      foot.rotation.set(roll,yaw-s*.16,0,'YXZ');
      pole.set(s*.11,.08,-1).applyQuaternion(hips.quaternion);
      if(state==='wrestle')pole.y-=2*landing;
      solve(hips.quaternion,hips.position,thigh,shin,goal,pole,false,foot);
    }
    sampleTrack(clip.hands,t,trackData);
    for(const {s,arm,fore} of limbs){
      const i=s<0?1:4;
      hand.set(sign*key[i]/size,key[i+1]/size,(sign*key[i+2]-half)/size);
      pole.set(s*.91,-.73,.51).applyQuaternion(chestQ);
      pole.y=mix(pole.y,.56,landing);
      solve(chestQ,hips.position,arm,fore,hand,pole,true);
    }
  }
  function pose(state='idle',phase=0,time=0,speed=0,range=Infinity){
    if(rideGun?.visible){
      rideGun.visible=false;
      for(const {fore} of limbs)fore.geometry=m.fore;
    }
    if(weapon?.visible){
      weapon.visible=false;
      for(const {fore} of limbs)fore.geometry=m.fore;
    }
    canEquip=!!m.sleeve&&['idle','walk','run','aim','shoot','reload'].includes(state);
    if(m.eyesClosed)head.geometry=state==='sleep'?m.eyesClosed:m.head;
    if(state!=='swim')swimming=false;
    const t=clamp(phase),run=state==='run',walking=run||state==='walk';
    if(state==='dinner'&&kind==='hero'){
      seated(clamp((time-5)/7),time,true);lastTime=time;return;
    }
    if(meal?.fork.visible){
      meal.fork.visible=false;limbs[0].fore.geometry=m.fore;
      head.morphTargetInfluences[0]=0;
    }
    if(state==='sip'&&kind==='hero'){
      seated(t,time);lastTime=time;return;
    }
    if(drink?.glass.visible){drink.glass.visible=false;limbs[1].fore.geometry=m.fore;}
    if(kind==='hero'&&state==='sleep'){sleeping(time);lastTime=time;return;}
    if(kind==='hero'&&state==='swim'){swimmingPose(time,speed);lastTime=time;return;}
    if(kind==='hero'&&state==='shower'){shower(time);lastTime=time;return;}
    if(Object.hasOwn(grapples,state)){grapple(state,t,range);lastTime=time;return;}
    const assault=state==='assault',cower=state==='cower';
    const punch=state==='punchR'||assault?1:state==='punchL'?-1:0;
    const kick=state==='kick',block=state==='block',wind=state==='windup';
    const moving=walking||(block&&speed>.15),ride=state==='ride',jump=state==='jump';
    const dist=Number.isFinite(range)?range/size:Infinity;
    const ready=ride?0:assault||state==='aim'||state==='shoot'?1:smooth((3-dist)/.83);
    const active=punch||kick||state==='hurt'||state==='dodge';
    const raise=smooth(t/.17)*(1-smooth((t-.79)/.21));
    const engage=block||wind?1:active?Math.max(ready,raise):ready;
    const breath=sin(time*3.3),rock=sin(time*4.8);
    const recoil=state==='hurt'?pulse(t,0,.22,1):0;
    const flinch=cower?pulse(t,.36,.49,.84):0;
    const slip=state==='dodge'?pulse(t,0,.45,1):0;
    const air=jump?sin(PI*t):0;
    const fall=state==='down'?smooth(t/.84):0;
    const bounce=state==='down'?pulse(t,.82,.90,1):0;
    const load=wind?smooth(t):punch?fighter?1-smooth(t/.36):pulse(t,0,.12,.36):0;
    // The fist or boot reaches its target at the simulation's damage frame.
    const hit=punch?pulse(t,.105,.42,.91):kick?pulse(t,.235,.42,.74):0;
    const drive=punch||kick?pulse(t,.012,.42,.98):0;
    const chamber=kick?pulse(t,0,.26,.91):0;
    const target=dist<3?dist:kick?1.49:1.4;
    const lunge=Math.min(.75,Math.max(.04,target-(kick?1.18:1.19)));
    const step=smooth(t/.315)*(1-smooth((t-.55)/.44));
    // Integrate stride length against travelled distance so speed changes do
    // not teleport the feet to a different phase. Each leg supports half a cycle.
    const pace=speed|| (run?7:2);
    const stride=Math.min(run?.465:.37,.13+pace*.054);
    const elapsed=time-lastTime;
    if(moving)clock=((elapsed<0||elapsed>.15?time:elapsed)*pace/(4*stride)+
                      (elapsed<0||elapsed>.15?0:clock))%1;
    lastTime=time;
    const gait=moving?cos(clock*2*PI):0,beat=moving?sin(clock*2*PI):0;
    let px=.019*rock*engage-.032*beat,py=.937+.003*breath-.055*engage;
    let pz=.013*rock*engage,hipTurn=-.21*engage-.15*gait;
    let lean=-.036+.014*breath-.09*engage,turn=-.18*engage+.34*gait,tilt=.02*beat;
    if(moving){
      lean-=run?.225:.064;
      py+=(run?.051:.023)*beat*beat-(run?.064:.022);
    }
    if(cower){
      py=.698+.012*breath-.088*flinch;
      pz=.119+.115*flinch;px=.045*rock-.049*flinch;
      lean=-.41-.07*flinch;turn=.17*rock;hipTurn=.077;
      tilt=.09-.205*flinch;
    }else if(punch||wind){
      const s=punch||1;
      px+=s*(.034*load-.066*drive);
      py-=.064*load+.07*drive;
      pz+=.054*load-lunge*drive;
      hipTurn=mix(hipTurn,s*.36,drive)-s*.105*load;
      turn=mix(turn,s*.55,drive)-s*.31*load;
      lean-=.22*drive;tilt-=s*(.1*drive-.052*load);
    }else if(kick){
      px-=.145*chamber;
      py+=.049*hit-.055*chamber;
      pz-=lunge*drive;
      hipTurn=mix(hipTurn,.58,chamber);
      turn=mix(turn,-1,chamber);
      lean+=.16*chamber+.24*hit;tilt+=.17*chamber;
    }else if(block){
      py-=.065;lean-=.16;turn+=.18;
    }else if(ride){
      px=0;py=.848;pz=.16;
      hipTurn=turn=tilt=0;lean=-.31;
    }else{
      px+=.245*slip-.07*recoil;
      py-=.344*slip+.118*recoil+.082*air;
      pz+=.156*recoil+.084*slip;
      lean+=.68*recoil-.53*slip-.18*air;
      turn+=.46*recoil+.51*slip+.22*air;
      tilt+=-.39*slip+.19*recoil;
    }
    if(fall){
      px*=1-fall;py=mix(py,.207,fall)+bounce*.038;
      pz=mix(pz,.31,fall);hipTurn*=1-fall;
      lean*=1-fall;turn*=1-fall;tilt=mix(tilt,.076,fall);
    }
    hips.rotation.set(fall*PI*.50,hipTurn,fall*.044,'YXZ');
    chest.rotation.set(lean,turn,tilt,'YXZ');
    head.rotation.set(-lean*.72-.13*engage+.19*recoil+.17*fall,
      -.82*turn-.86*hipTurn,-tilt*.61,'YXZ');
    if(cower)head.rotation.set(-.14-.26*flinch,.16*rock,-.15);
    chestQ.multiplyQuaternions(hips.quaternion,chest.quaternion);
    shadow.visible=!ride;
    shadow.position.set(px,.036,pz);
    shadow.scale.set(1+.23*fall,1,1+1.04*fall+.42*drive);
    // Solve foot placements first. Limit pelvis height to the reachable
    // distance of the planted leg, with allowance for heel and toe rolls.
    for(const {s,foot,goal,thigh} of limbs){
      let x=s*(.159+.071*engage),z=s*(.027+.18*engage),lift=0;
      let roll=0,yaw=-s*(.084+.11*engage);
      let planted=true;
      if(moving){
        const u=(clock+(s<0?.5:0))%1,up=Math.max(0,-sin(u*2*PI));
        z=stride*(u<.5?4*u-1:1-2*smooth(2*u-1));
        x=s*(.127+.066*engage);
        lift=up*(run?.295:.125);
        roll=up*(.33-.88*smooth(2*u-1));
      }else if(punch||wind||kick){
        const lead=s<0;
        const launch=lead?step:smooth((t-.135)/.285)*(1-smooth((t-.49)/.38));
        z-=launch*lunge;
        if(punch){
          z+=s*.061*launch;
          lift=lead?(.047*abs(sin(PI*launch))*clamp(lunge*4)):0;
          roll=lead?0:-.28*drive;
        }else if(kick&&lead){
          z+=.19*step;
          yaw=.11+.83*step;
        }
      }else{
        x+=s*.097*slip;z+=s*.141*recoil;
        lift+=air*(s<0?.203:.446);z+=air*(s<0?.22:-.247);
        roll=-air*.59;
      }
      if(kick&&s>0){
        planted=false;
        x=mix(mix(x,.245,chamber),.016,hit);
        z=mix(mix(z,pz-.125,chamber),pz-Math.min(.93,Math.max(.49,target-lunge-.20)),hit);
        lift=mix(mix(0,.56,chamber),.99,hit);
        roll=mix(-.59*chamber,.77,hit);yaw=mix(yaw,.08,hit);
      }
      const sole=Math.max(.109,.109*cos(roll)+sin(roll)*(roll>0?.091:-.197));
      goal.set(x,sole+lift,z);
      if(fall){
        planted=false;
        goal.x=mix(x,s*.231,fall);
        goal.z=mix(z,pz-.827,sin(fall*PI/2));
        goal.y=mix(goal.y,.146+.038*(s+1),fall)+.155*sin(fall*PI);
        roll=mix(roll,1.24,fall);yaw=mix(yaw,-s*.39,fall);
      }else if(ride){
        planted=false;goal.set(s*.265,.411,-.20);roll=yaw=0;
      }
      foot.quaternion.setFromEuler(ankle.set(roll,yaw,0,'YXZ'));
      if(planted){
        origin.copy(thigh.position).applyQuaternion(hips.quaternion);
        const d2=(origin.x+px-goal.x)**2+(origin.z+pz-goal.z)**2;
        py=Math.min(py,goal.y-origin.y+Math.sqrt(Math.max(.04,.85**2-d2)));
      }
    }
    hips.position.set(px,py,pz);
    for(const {s,arm,fore,thigh,shin,foot,goal} of limbs){
      pole.set(s*(ride?.51:.27),.31+(s>0?chamber:0),-1);
      solve(hips.quaternion,hips.position,thigh,shin,goal,pole,false,foot);

      // Lead hand checks the distance while the rear hand guards the chin.
      // Keep elbows out of the ribs during the transition to guard.
      const w=s*gait,r=engage*(1-fall);
      let x=s*(.314-mix(0,.153,r)+.31*r*(1-r));
      let y=mix(run?.042+.24*Math.max(-w,0):-.204+.134*abs(w),.571+.018*breath,r);
      let z=mix(run?-.229+.397*w:-.113+.37*w,s<0?-.432:-.313,r)-.24*r*(1-r);
      let elbow=.55,behind=.95-.74*r;
      if(cower){
        hand.set(s*.116,.704,-.182-.035*flinch).applyQuaternion(chestQ).add(hips.position);
        pole.set(s*.29,-1,-.47);
        solve(chestQ,hips.position,arm,fore,hand,pole,true);
        continue;
      }else if(block){
        x=s*.091;y=.655+.009*breath;z=-.405;elbow=.27;
      }else if(punch||wind){
        if((punch||1)===s){
          const strikeX=s*.024,reach=Math.max(.65,target-.185-lunge);
          x=mix(mix(x,s*.32,load),strikeX,hit);
          y=mix(y-.064*load,assault?.451:.631,hit);
          z=mix(z+.233*load,-Math.max(.645,reach),hit);
          elbow+=.97*load+.32*hit;
        }else{
          x-=s*.036*drive;z+=.074*drive;y-=.075*drive;
        }
      }else if(kick){
        if(s>0){
          x+=.31*chamber;y-=.52*chamber;z+=.54*chamber;
          behind+=1.55*chamber;elbow+=.28*chamber;
        }else{
          x-=.044*chamber;y-=.079*chamber;z+=.131*chamber;
        }
      }else if(state==='portrait'){
        // Rest the left glove on the lapel. Relax the opposite shoulder.
        if(s<0){x=-.056;y=.308+.009*breath;z=-.215;elbow=.37;behind=.065;}
        else {x=.266;y=-.198;z=-.149;elbow=.21;}
      }else if(ride){
        x=s*.32;y=1.10-py;z=-.43-pz;
      }else{
        x+=s*(.325*recoil+.093*slip+.09*air);
        z+=.47*recoil-.231*slip-.346*s*air;
        y-=.286*recoil+.241*slip-.254*air;
        if(fall){
          x=mix(x,s*(.66-.044*s),fall);
          y=mix(y,-.105,fall)+.21*sin(PI*fall);
          z=mix(z,.116+.224*s,fall);
          behind=mix(behind,.64,fall);
        }
      }
      hand.set(px+x,py+y,pz+z);
      pole.set(s*elbow,run?-.58:-1+2*fall,behind);
      solve(chestQ,hips.position,arm,fore,hand,pole,true);
    }
  }
  function sidearm(active,aim=false,flash=false,reload=false,elevation=0){
    if(!active||!canEquip){
      if(weapon?.visible){
        weapon.visible=false;
        for(const {fore} of limbs)fore.geometry=m.fore;
      }
      return;
    }
    if(!weapon){weapon=makeSidearm();root.add(weapon);}
    const burst=weapon.children[0];
    weapon.visible=true;
    burst.visible=!!flash&&!reload;
    const raised=(aim||flash)&&!reload;
    const kick=burst.visible?1:0;
    const bob=.006*sin(lastTime*3.4);
    const lift=raised?Math.max(-.42,Math.min(.66,elevation)):0;
    weapon.rotation.set(reload?.65:raised?.095*kick+lift:-.54,reload?.32:0,reload?-.42:0,'YXZ');
    weapon.position.set(.012,reload?.284:raised?.521+.032*kick+bob+.52*sin(lift):.290+bob,
      reload?-.334:raised?-.593*cos(lift)+.041*kick:-.48).add(hips.position);
    chestQ.multiplyQuaternions(hips.quaternion,chest.quaternion);
    for(const {s,arm,fore} of limbs){
      fore.geometry=m.sleeve;
      if(s>0)hand.set(.048,-.008,.061);
      else hand.set(-.063,-.026,.025);
      hand.applyQuaternion(weapon.quaternion).add(weapon.position);
      pole.set(s*.49,-1,.21);
      solve(chestQ,hips.position,arm,fore,hand,pole,true,null,true);
    }
  }
  pose();
  // One-handed aim overlays the seated pose. The other hand stays on its
  // grip, and both leg chains remain exactly as the rider pose set them.
  function ridingShot(yaw,elevation,t,side,cabin=null){
    if(kind!=='hero'||!(t>=0&&t<=1))return null;
    if(!rideGun){rideGun=makeSidearm(true);root.add(rideGun);}
    const car=!!cabin,suv=cabin==='landcruiser';
    const s=car?(sin(yaw)<-.14?-1:1):side<0?-1:1;
    const recoil=pulse(t,0,.2,.65),lower=smooth((t-.65)/.35);
    const lift=Math.min(1.15,Math.max(-.56,elevation))+.124*recoil-.29*lower;
    const sweep=Math.min(PI,abs(yaw));
    if(car){
      shadow.visible=false;
      for(const {thigh} of limbs)thigh.visible=false;
      // The wheel is on the right. For a target on the other side, lean
      // across the dash while keeping the right glove on the wheel.
      hips.position.set(s<0?.193+.12*lower:suv?.452:.419,suv?.842:.546,-.136);
      hips.rotation.set(0,0,0);
      chest.rotation.set(-.09,-s*.37,-s*((s<0?.48:.28)-.08*lower),'YXZ');
      head.rotation.set(.12+lift*.31,-s*(.42+.12*recoil),s*.16,'YXZ');
    }else{
      const turn=(.14+.32*sweep)*(1-.76*lower);
      chest.rotation.set(-.28+.05*recoil,-s*turn,-s*.087*(1-lower),'YXZ');
      head.rotation.set(.21+lift*.42,-s*Math.min(.88,.35*sweep)*(1-lower),s*.07,'YXZ');
    }
    chestQ.multiplyQuaternions(hips.quaternion,chest.quaternion);
    rideGun.visible=true;
    rideGun.scale.x=s;
    rideGun.rotation.set(lift,-yaw,-s*.09*recoil,'YXZ');
    const flash=rideGun.children[0];
    flash.visible=t<.31;
    flash.scale.setScalar(1.58-.52*smooth(t/.31));
    for(const limb of limbs){
      const {arm,fore}=limb;
      if(limb.s!==s){
        fore.geometry=m.fore;
        if(car)hand.set(.392-s*.148,suv?1.32:1.046,-.491);
        else hand.set(-s*.32,1.10,-.43);
        pole.set(-s*.55,-1,.21);
        solve(chestQ,hips.position,arm,fore,hand,pole,true);
        continue;
      }
      fore.geometry=m.sleeve;
      const reach=1-.10*recoil-.22*lower;
      if(car){
        const reachX=s<0?-.787:(suv?1.044:.978)+.188*Math.max(0,sin(yaw))*reach;
        hand.set(reachX-s*.073*lower,(suv?1.407:1.124)+.17*sin(lift),
          (s<0?-.253:-.17)-.209*cos(yaw)*reach);
      }else{
        hand.copy(arm.position).applyQuaternion(chestQ).add(hips.position);
        hand.x+=s*.098+sin(yaw)*cos(lift)*.503*reach;
        hand.y+=.035+.503*sin(lift)*reach-.137*lower;
        hand.z-=cos(yaw)*cos(lift)*.503*reach;
        hand.lerp(origin.set(s*.32,1.10,-.43),lower);
      }
      pole.set(s*.45,-1,.18);
      solve(chestQ,hips.position,arm,fore,hand,pole,true,null,true);
      // Seat the prop on the solved wrist instead of stretching the forearm.
      const wrist=origin.set(0,-.33,0).applyQuaternion(fore.quaternion).add(fore.position)
        .applyQuaternion(arm.quaternion).add(arm.position).applyQuaternion(chestQ).add(hips.position);
      rideGun.position.set(-s*.048,.008,-.061).applyQuaternion(rideGun.quaternion).add(wrist);
    }
    return flash;
  }
  return {root,pose,sidearm,ridingShot,outfit};
}
