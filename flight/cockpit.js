// Pilot-seat interiors. The cabin uses its own near clipping plane and depth
// buffer so it can be rendered down to small switches without losing the horizon.
import * as T from '../chapter1/three.module.js';
import {drawInstruments} from './instruments.js?v=061';

const {PI,min,max,atan}=Math;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const point=(x,y,d)=>vec(x*d,y*d,-d);
const black=0x101620,steel=0x8295a4,slate=0x354351,coal=0x222c34,cream=0xdecfb5;
const amber=0xffad34,teal=0x66ffe3,red=0xf33b21;
function texture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');draw?.(ctx,w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;
 t.anisotropy=2;
 return t;
}

export function buildCockpit(heli,aspect){
 const cabin=new T.Scene(),eye=new T.PerspectiveCamera(2*atan(.5)*180/PI,aspect,.02,8);
 const sunlight=new T.DirectionalLight(0xffe3be,2.15);
 sunlight.position.set(-4,8,-1);
 const bounce=new T.DirectionalLight(0xc8d9f2,.86);
 bounce.position.set(5,5,6);
 cabin.add(new T.HemisphereLight(0xe2f0ff,0x87705c,1.44),sunlight,bounce);
 const mats=new Map(),unit=new T.BoxGeometry(1,1,1),face=new T.PlaneGeometry(1,1);
 function paint(col){
  if(typeof col!=='number')return col;
  if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col,metalness:col===steel?.53:.09,roughness:col===steel?.33:.71}));
  return mats.get(col);
 }
 const lit=color=>new T.MeshBasicMaterial({color});
 function add(g,m,p,group=cabin){
  const mesh=new T.Mesh(g,paint(m));mesh.position.copy(p);group.add(mesh);return mesh;
 }
 function box(col,x,y,w,h,d,thick=.02){
  const m=add(unit,col,point(x,y,d));m.scale.set(w*d,h*d,thick);return m;
 }
 function bar(col,a,b,r,r2=r){
  const start=point(...a),end=point(...b);
  const axis=end.clone().sub(start);
  const m=add(new T.CylinderGeometry(r2,r,axis.length(),12),col,start.add(end).multiplyScalar(.5));
  m.quaternion.setFromUnitVectors(vec(0,1,0),axis.normalize());return m;
 }
 function cap(col,x,y,r,d,h=.008,n=12){
  const m=add(new T.CylinderGeometry(r*d,r*d,h,n),col,point(x,y,d));m.rotation.x=PI/2;return m;
 }
 function decal(t,x,y,w,h,d,alpha=false){
  const m=add(face,new T.MeshBasicMaterial({map:t,transparent:alpha,depthWrite:!alpha,toneMapped:false}),point(x,y,d));
  m.scale.set(w*d,h*d,1);return m;
 }
 function path(col,pts,rad,parent=cabin){
  const curve=new T.CatmullRomCurve3(pts.map(p=>point(...p)));
  return add(new T.TubeGeometry(curve,pts.length*5,rad,9,false),col,vec(0,0,0),parent);
 }
 const span=aspect*.5,scale=min(1,aspect/1.42),trim=heli?slate:cream;
 const w=min(aspect*.854,heli?1.238:1.315),half=w*.5,h=w*.25;
 const cx=heli?-.02*w:.044*w,top=-(.066+(1-scale)*.025),cy=top-h*.5,base=top-h;
 const li=cx-half,ri=cx+half;
 // Upper rim, canopy ribs, window seals and the two side windows.
 const frame=heli?.81:.91;
 box(black,0,.516,aspect*1.65,.166,frame+.10,.1);
 box(trim,0,.529,aspect*1.6,.151,frame,.05);
 box(heli?0x15202a:0x655949,0,.454,aspect*1.51,.013,frame-.03,.012);
 const wash=texture(64,256,(c,W,H)=>{
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,heli?'#0e505b95':'#11486476');g.addColorStop(.42,'#20566022');
  g.addColorStop(1,'#2b4c5100');c.fillStyle=g;c.fillRect(0,0,W,H);
 });
 decal(wash,0,.295,aspect*1.55,.34,1.99,true);
 for(const side of [-1,1]){
  const ax=side*span, lower=side*min(span*.87,half*.96)+cx*.42;
  const outer=side*span*(heli?.90:.97), bend=side*span*(heli?.83:.9);
  const pts=heli?[[ax*1.13,.51,.79],[outer,.407,.85],[bend,.236,.93],[lower,.018,1.12],[lower*.94,-.105,1.16]]:
   [[ax*1.035,.53,.75],[outer,.361,.805],[bend,.19,.94],[lower,-.105,1.14]];
  const thick=(heli?.033:.043)*max(.7,scale);
  path(black,pts,thick);
  path(trim,pts.map(([x,y,d])=>[x-side*.004,y,d-.023]),thick*.7);
  path(heli?0x515f6b:0xf4e7cf,pts.map(([x,y,d])=>[x-side*thick*.47,y,d-.029]),thick*.16);
  for(let i=1;i<pts.length-1;i++){
   const [x,y,d]=pts[i];cap(black,x,y,.007,d-thick-.025);cap(steel,x,y,.0045,d-thick-.031);
  }
  // Side consoles and door trim.
  const outerSeat=side*(span*1.22);
  const innerSeat=side*half+cx;
  box(black,(outerSeat+innerSeat)*.5,-.428,Math.abs(outerSeat-innerSeat)+.085,heli?.382:.54,1.13,.1);
  bar(black,[innerSeat,-.13,1.07],[outerSeat,-.266,.69],.043,.049);
  bar(trim,[innerSeat,-.117,1.046],[outerSeat,-.231,.655],.013,.019);
  bar(slate,[innerSeat,-.255,1.04],[outerSeat,-.396,.69],.026,.052);
  if(heli){
   // Curved chin windows and a thin titanium stiffener.
   path(coal,[[lower,-.08,1.14],[ax*.91,-.143,1.05],[ax*1.06,-.083,.95]],.015);
   bar(steel,[ax*.96,.43,.8],[ax*1.045,-.23,.805],.009);
  }else{
   // High wing and white wing struts beyond the cabin.
   box(0xc6d3d7,ax*1.31,.361,span*.85,.038,1.86,.12).rotation.z=.025*side;
   bar(0xfdf9ed,[innerSeat*.96,-.234,1.25],[ax*1.27,.295,2.18],.024,.032);
   bar(0x19374b,[innerSeat*.96,-.232,1.27],[ax*1.27,.294,2.21],.026,.036);
  }
 }
 if(!heli){
  // Spinner and cowling rise above the glare shield.
  const hood=add(new T.SphereGeometry(1,36,16),0xfaf5e3,point(w*.032,-.102,1.67));
  hood.scale.set(.52,.173,.57);
  const stripe=add(new T.SphereGeometry(1,24,12),0x153858,point(w*.032,-.108,1.67));
  stripe.scale.set(.085,.184,.554);
 }else{
  const x=-w*.245;
  bar(black,[x*1.27,.49,.78],[x*.88,-.072,1.2],.019,.021);
  bar(0x526370,[x*1.27,.49,.769],[x*.88,-.072,1.19],.009,.01);
  // Parked windshield wipers.
  for(const side of [-1,1]){
   const hub=side*w*.317;
   bar(black,[hub,-.049,1.29],[hub+side*.135*w,.002,1.3],.005);
   bar(black,[hub-side*.04*w,-.026,1.29],[hub+side*.143*w,.005,1.29],.0055);
   cap(steel,hub,-.046,.009,1.27);
  }
 }
 // Overhead switch housing on the helicopter, suspended compass on the Cessna.
 const ox=heli?-.247*w:.214*w;
 if(heli){
  const oh=texture(860,148,(a,W,H)=>{
   a.fillStyle='#18232c';a.fillRect(0,0,W,H);a.font="bold 22px sans-serif";a.textAlign='center';
   const names=['BATT','GEN 1','GEN 2','NAV','BCN','PITOT','PUMP','AUX'];
   names.forEach((text,i)=>{
    const x=66+i*104;a.fillStyle='#d3dfdf';a.fillText(text,x,35);
    a.fillStyle='#090d11';a.fillRect(x-34,47,68,89);
    a.fillStyle=i===7?'#544839':i<3?'#54fac1':'#ffad4f';a.fillRect(x-19,57,38,8);
    a.fillStyle='#35444c';a.fillRect(x-23,78,46,41);a.fillStyle='#71858c';a.fillRect(x-23,78,46,7);
   });
  });
  box(black,ox,.459,.36*w,.111,.672,.039);
  decal(oh,ox,.454,.345*w,.084,.647);
 }else{
  box(black,ox,.436,.139*scale,.096,.76,.036);
  box(0x394554,ox,.44,.126*scale,.072,.735);
  const compass=texture(384,144);decal(compass,ox,.441,.116*scale,.045,.716);
  cabin.userData.compass=compass;
 }
 // Upper deck, padded coaming, lower switch panel and layered shadow line.
 const width=w+.079;
 box(black,cx,-.35,width,.583,1.025,.14);
 box(black,cx,-.695,width+.22,.47,.95,.15);
 box(heli?0x1a252d:0x686c6d,cx,cy-.036,width-.024,h+.125,.944,.05);
 box(coal,cx,cy,w+.024,h+.031,.913,.027);
 const display=texture(1600,400);display.generateMipmaps=false;display.minFilter=T.LinearFilter;
 decal(display,cx,cy,w,h,.896);
 const rimY=top+.021;
 box(0x151c23,cx,rimY,width+.017,.042,.922,.158);
 bar(0x27323d,[li-.034,rimY+.021,.848],[ri+.034,rimY+.021,.848],.009);
 bar(0x11171f,[li-.033,rimY-.011,.845],[ri+.033,rimY-.011,.845],.007);
 // Identifying plate and status annunciators.
 const badge=texture(1200,64,(a,W,H)=>{
  a.fillStyle='#121b21';a.fillRect(0,0,W,H);
  a.font='bold 42px monospace';a.fillStyle='#f3f3ea';a.fillText(heli?'5Y-LS2   /   ROTORCRAFT':'5Y-LS1   /   CESSNA 172',22,47);
  ['BUS','NAV','COM'].forEach((t,i)=>{
   a.fillStyle=i===1?'#ffb64a':'#5ddec0';a.fillRect(719+i*158,11,142,42);a.fillStyle='#0f1921';
   a.font='bold 34px monospace';a.fillText(t,755+i*158,44);
  });
 });
 decal(badge,cx,rimY+.004,.47*w,.027,.83);
 for(const x of [li-.015,ri+.015,li+w*.17,ri-w*.17]){
  cap(black,x,rimY+.006,.007,.833);cap(steel,x,rimY+.006,.004,.827);
 }
 const dark=lit(0x0a1117),green=lit(teal),glow=lit(amber);
 box(black,cx,base-.128,width+.06,.239,.897,.054);
 box(heli?0x2b333c:0x51565a,cx,base-.048,w,.079,.858,.02);
 for(let i=0;i<11;i++){
  const k=li+w*(.04+i*.04);
  box(black,k,base-.044,w*.032,.055,.834,.022);
  box(i<2?0xb62f24:0x30363c,k,base-.045,w*.026,.044,.817,.009);
  box(i<2?glow:i<8?green:dark,k,base-.029,w*.013,.004,.81,.004);
 }
 for(let i=0;i<8;i++){
  const k=cx+w*(.018+i*.061);
  const col=heli?i<4?steel:coal:[black,steel,black,0x9e3126,red,coal,coal,steel][i];
  cap(black,k,base-.047,w*.024,.829,.028,18);
  cap(col,k,base-.047,w*.018,.808,.014,18);
  box(0xe5e1cc,k,base-.038,w*.0025,.011,.794,.002);
 }
 // Control geometry pivots in front of the panel, clear of the main dials.
 const grip=new T.Group(),gx=cx+(heli?.31:-.236)*w,gy=base-(heli?.082:.086);
 grip.position.copy(point(gx,gy,.584));grip.scale.setScalar(.584*w);cabin.add(grip);
 function handle(points,r,col=black){
  const spline=new T.CatmullRomCurve3(points.map(([x,y,z=0])=>vec(x,y,z)));
  return add(new T.TubeGeometry(spline,Math.max(8,points.length*4),r,10,false),col,vec(0,0,0),grip);
 }
 function knob(col,x,y,z,w,h,d){
  const b=add(unit,col,vec(x,y,z),grip);b.scale.set(w,h,d);return b;
 }
 if(heli){
  handle([[-.044,-.2,-.055],[0,-.047,0],[0,.017,.008],[-.021,.068,0]],.026);
  for(let i=0;i<6;i++)handle([[-.002,-.048+i*.013,0],[-.002,-.044+i*.013,0]],.027,coal);
  knob(black,-.012,.043,.003,.071,.059,.053);
  knob(0xf24128,-.027,.057,.032,.022,.019,.011);
  knob(steel,.003,.046,.033,.017,.021,.01);
  knob(amber,.015,.014,.028,.01,.012,.01);
 }else{
  for(const dir of [-1,1]){
   handle([[0,0,-.031],[.048*dir,-.01,-.008],[.089*dir,.006,.009],[.097*dir,.046,.012],[.091*dir,.069,.007]],.012);
   handle([[.096*dir,.031,.012],[.096*dir,.059,.014],[.091*dir,.069,.006]],.014,coal);
   knob(dir===-1?red:steel,.093*dir,.073,.018,.014,.009,.011);
  }
  knob(black,0,0,0,.075,.046,.055);knob(steel,0,.009,.031,.055,.003,.003);
  knob(0x303943,0,.006,.03,.035,.024,.004);
  knob(0xe4d9c0,0,.004,.033,.017,.005,.004);
 }
 let prev=-9;
 function update(s,pan,look){
  eye.rotation.set(look,-pan,0,'YXZ');
  if(heli){grip.rotation.z=s.bank*.48;grip.rotation.x=s.pitch*.7;}
  else{grip.rotation.z=s.bank*.92;grip.rotation.x=-s.pitch*.7;}
  if(s.time-prev<.075&&s.time>=prev)return;
  prev=s.time;
  const ctx=display.image.getContext('2d');
  ctx.save();drawInstruments(ctx,s,heli);ctx.restore();display.needsUpdate=true;
  const compass=cabin.userData.compass;
  if(compass){
   const a=compass.image.getContext('2d');a.fillStyle='#08141c';a.fillRect(0,0,384,144);
   a.textAlign='center';a.font='bold 48px monospace';a.fillStyle='#f0e6c7';
   const hd=s.heading*180/PI;
   for(let i=Math.floor(hd/5)-6;i<=Math.ceil(hd/5)+6;i++){
    const x=192+(i*5-hd)*7,ang=(i*5+720)%360;
    a.fillRect(x-2,2,4,i%2===0?35:20);
    if(i%2===0)a.fillText(({0:'N',90:'E',180:'S',270:'W'})[ang]||String(ang/10),x,88);
   }
   a.fillStyle='#ffae46';a.fillRect(188,92,8,52);compass.needsUpdate=true;
  }
 }
 return {cabin,eye,update};
}
