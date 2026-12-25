import * as T from './three.module.js';
import {studio,canvas,lettering,rect,seedRandom} from './architecture.js';
import {vehicle} from './vehicles.js?v=058';

const {sin,cos,PI,sqrt}=Math;
const brass=0xecba69,slate=0x182e35,ivory=0xfcf0db,walnut=0x73442a;
const sides=[-1,1];
export const bays=[
 {kind:'sedan',x:-3.05,name:'Gold 504',transmission:'5-speed auto',key:'V'},
 {kind:'bike',x:0,name:'Motorcycle',transmission:'6-speed auto',key:'B'},
 {kind:'landcruiser',x:3.09,name:'Land Cruiser',transmission:'5-speed manual',key:'G'}
];

function shell({box},garage){
 const wall=garage?0x323d46:0xf2dfbf,ground=garage?0x71787e:0xd8c5ad;
 box(0,-.09,2.5,10.5,.2,16.5,garage?0x434b50:0xae9c85);
 for(let n=-5;n<5;n++)for(let i=-5;i<11;i++)
  box(n+.5,0,i+.5,.994,.044,.994,(n+i)%2===0?ground:garage?0x696f75:0xd2bfa8,'stone');
 box(0,2.615,-5.18,10.52,5.25,.42,wall,'stone');
 for(const s of sides){
  box(s*5.125,2.615,2.66,.25,5.25,15.49,wall,'stone');
  box(s*4.98,.15,2.66,.07,.255,15.49,garage?slate:walnut);
  box(s*4.97,3.14,2.66,.105,.165,15.49,garage?0x202028:walnut);
  box(s*4.94,3.04,2.66,.056,.046,15.49,brass,'glow');
 }
}

// Keep the roof visible above the showroom windows in tall portrait views.
// It receives daylight but does not occlude the interior's key light.
function ceiling(root,garage){
 const roof=new T.Mesh(new T.PlaneGeometry(10.23,17),
  new T.MeshLambertMaterial({color:garage?0x303b47:0xe3cea8}));
 roof.position.set(0,5.21,2.75);roof.rotation.x=PI/2;root.add(roof);
}

// One dynamic mesh for all of the falling streams and shorter floor spray.
// Keep the spray in the shower tray. The centre streams stop at Lance's head.
function rain(root){
 const random=seedRandom(709),n=280,positions=new T.BufferAttribute(new Float32Array(n*6),3);
 positions.setUsage(T.DynamicDrawUsage);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',positions);
 const spray=new T.LineSegments(geometry,new T.LineBasicMaterial({
  color:0xd1f7ff,transparent:true,opacity:.64,depthWrite:false
 }));
 spray.frustumCulled=false;spray.name='Rain shower';spray.visible=false;
 spray.position.set(0,.123,-2.72);
 const sources=Array.from({length:n},(_,i)=>{
  const r=.392*sqrt(random()),a=6.283*random();
  const splash=i>=208;
  const h=r<.159?.63:r<.273?1.063:2.386;
  return {r,x:cos(a),z:sin(a),phase:random(),splash,h,speed:splash?2.4+random()*2:1.16+random()*.81};
 });
 root.add(spray);
 root.userData.shower=(time,on)=>{
  spray.visible=on;
  if(!on)return;
  for(let i=0;i<n;i++){
   const {r,x,z,phase,splash,h,speed}=sources[i];
   const t=(phase+time*speed)%1;
   for(let j=0;j<2;j++){
    const u=Math.min(1,t+(splash?.047:.038)*j),d=splash?r+.44*u:r*(1+.34*u);
    const y=splash?.016+.59*u*(1-u):2.395-h*u*(.46+.54*u);
    positions.setXYZ(2*i+j,x*d,y,z*d);
   }
  }
  positions.needsUpdate=true;
 };
}

export function bathroom(){
 const r=studio('Tatu City • Rain shower'),{box,cyl,place,plant}=r;
 shell(r,false);
 // A green glazed tile recess with brass trim and two clear glass wings.
 box(0,2,-4.525,3.46,4,1.18,slate,'stone');
 for(let i=0;i<16;i++)for(let j=0;j<10;j++)
  box((i-7.5)*.201,j*.397+.201,-3.919,.194,.388,.047,
   r.choose([0x185659,0x125255,0x1d6665,0x0c484f,0x204e53]),'glass');
 box(0,.049,-2.8,3.14,.14,2.39,ivory,'stone');
 for(let i=-6;i<=6;i++)box(i*.222,.121,-2.8,.217,.005,2.26,0xcccac5,'stone');
 for(const s of sides){
  const x=1.469*s;
  box(s*1.623,1.97,-3.85,.104,3.94,.071,brass,'metal');
  box(s*1.558,1.91,-3.866,.023,3.82,.023,brass,'glow');
  box(x,1.393,-2.82,.019,2.52,2.048,0x9ec5cd,'pane');
  box(x,1.393,-1.796,.04,2.592,.04,brass,'metal');
  for(const y of [.129,2.65])box(x,y,-2.818,.043,.044,2.081,brass,'metal');
  // Vertical slats beside the shower, with a matching glow at the crown.
  for(let n=0;n<19;n++)
   box((1.77+n*.174)*s,2.01,-4.895,.153,4.02,.148,n%2===0?walnut:0x935d39,'wood');
  box(s*3.35,3.08,-4.786,3.04,.08,.085,ivory,'glow');
  plant(4.395*s,.03,-1.81,1.51);
 }
 // Steam controls, handset and rain head.
 cyl(-.64,1.897,-3.768,.062,1.472,.062,brass,'metal');
 for(const h of [1.24,1.499]){
  cyl(-.64,h,-3.746,.146,.207,.146,brass,'metal',0,0,PI/2);
  box(-.64,h+.056,-3.639,.019,.077,.026,ivory);
 }
 box(-.32,2.64,-3.773,.698,.064,.059,brass,'metal');
 box(0,2.64,-3.244,.059,.064,1.114,brass,'metal');
 cyl(0,2.583,-2.72,.064,.173,.064,brass,'metal');
 cyl(0,2.566,-2.72,.891,.065,.891,brass,'metal');
 cyl(0,2.532,-2.72,.84,.014,.84,slate);
 for(const k of [1,2,3,4]){
  for(let i=0;i<7*k;i++){
   const a=2*PI*i/(7*k);
   cyl(k*.091*cos(a),2.521,-2.72+k*.091*sin(a),.019,.016,.019,0xbde1e7);
  }
 }
 // Vanity, round mirror, folded towels and bath products.
 box(-3.25,.572,-3.39,2.51,.675,.931,walnut,'wood');
 box(-3.25,.93,-3.39,2.62,.08,1.028,ivory,'stone');
 for(const x of [-3.865,-2.635])for(const y of [.412,.729]){
  box(x,y,-2.919,1.196,.299,.051,0x95603c,'wood');
  box(x,y,-2.865,.418,.026,.047,brass,'metal');
 }
 for(const [y,w,c] of [[1.939,1.564,brass],[1.94,1.486,0xb3d4d9]])
  cyl(-3.25,y,w>1.5?-4.532:-4.455,w,.133,w,c,w>1.5?'metal':'glass',0,0,PI/2);
 cyl(-3.25,1.041,-3.446,.803,.15,.682,ivory);
 cyl(-3.25,1.113,-3.446,.701,.016,.586,0xcddfe3,'glass');
 box(-3.25,1.201,-3.837,.049,.46,.054,brass,'metal');
 box(-3.25,1.411,-3.729,.049,.048,.247,brass,'metal');
 plant(-4.17,.97,-3.44,.565);
 box(3.033,.421,-3.33,2.03,.145,1.01,walnut,'wood');
 for(const s of sides)box(3.033+s*.776,.216,-3.33,.171,.402,.965,walnut,'wood');
 for(let i=0;i<6;i++)place('cushion',i<3?2.62:3.44,.557+(i%3)*.137,-3.27,.755,.147,.726,i%2===0?ivory:0x487d75);
 box(.93,1.192,-3.7,.84,.074,.36,brass,'metal');
 for(let n=0;n<3;n++){
  const x=.71+n*.196,h=n===0?.251:.324;
  cyl(x,1.24+h*.5,-3.684,.138,h,.138,[ivory,0x894922,slate][n],'glass');
  cyl(x,1.24+h*.5,-3.684,.141,.093,.141,0xf6e4b0);
  cyl(x,1.264+h,-3.684,.066,.062,.066,brass,'metal');
 }
 box(0,.034,-.69,2.44,.023,1.28,slate,'stone');
 for(const s of sides)for(const x of [.999,1.081])box(s*x,.049,-.69,.032,.008,1.264,ivory);
 const root=r.done();ceiling(root,false);rain(root);return root;
}

// Reuse the model meshes across visits. Their wheel geometry, paint and
// licence plates are shared with the road vehicles and outlive a room.
const fleet=new Map();
export function garage(){
 const r=studio('Tatu City • Motor court'),{box,cyl,art}=r;
 shell(r,true);
 // Three recessed bays with a full-width row of high windows.
 for(const {kind,name,x} of bays){
  const bike=kind==='bike';
  const c=canvas(768,160);
  rect(c,0,0,768,160,'#10232a');
  rect(c,27,135,714,5,'#e6b263');
  lettering(c,name.toUpperCase(),384,75,97,710,'#ffde99','bold Barlow');
  art(c,x,2.844,-4.781,2.5,.524);
  box(x,.023,-1.953,2.72,.009,5.71,0x374049,'stone');
  for(const s of sides){
   box(x+s*1.35,.033,-1.94,.05,.015,5.72,brass);
   box(x+s*1.42,1.28,-4.754,.092,2.51,.183,brass,'glow');
  }
  for(let i=-2;i<=2;i++){
   box(x+i*.542,3.64,-4.851,.514,.929,.083,0x86b8cc,'glass');
   box(x+i*.542,3.649,-4.791,.514,.042,.05,0x263744);
  }
  box(x,3.134,-4.79,2.812,.043,.091,brass,'glow');
  box(x,2.529,-4.823,2.782,.082,.107,brass,'metal');
  for(let i=0;i<10;i++)
   box(x,.155+i*.242,-4.831,2.74,.232,.158,i%2===0?0x45505a:0x4a565e,'metal');
  for(const s of sides)box(x+s*.47,.049,-4.267,.401,.093,.157,slate);
  box(x,.04,.913,2.69,.012,.049,brass);
  if(bike){
   // Tools and two steel cabinets behind the motorcycle.
   box(0,1.512,-4.594,2.353,1.341,.206,slate);
   for(let i=-5;i<=5;i++){
    const u=i*.181,h=.33+(i+5)%3*.095;
    box(u,1.949-h/2,-4.436,.045,h,.062,0xc4d1d3,'metal');
    cyl(u,1.938,-4.432,.104,.07,.104,0xd1dad8,'metal',0,0,PI/2);
    box(u,1.923-h,-4.436,.068,.181,.071,i%2===0?brass:0xe84725);
   }
   box(0,.963,-4.137,2.388,.103,.982,0xbd9260,'wood');
   for(const s of sides){
    box(s*.585,.496,-4.184,1.093,.852,.841,slate);
    for(let j=0;j<5;j++){
     box(s*.585,.16+j*.158,-3.76,1.058,.145,.036,0xa13225);
     box(s*.585,.193+j*.158,-3.72,.924,.027,.049,0xd8dad3,'metal');
    }
   }
  }
 }
 for(const s of sides){
  box(4.945*s,1.45,-1.918,.157,.259,5.934,brass);
  for(let i=0;i<3;i++)box(4.857*s,2.365,-.585-1.457*i,.22,.044,1.159,ivory,'glow');
 }
 const root=r.done(),parked=[];ceiling(root,true);
 for(const {kind,x} of bays){
  if(!fleet.has(kind)){
   const v=vehicle(kind);v.setDriver(false);fleet.set(kind,v.root);
  }
  const model=fleet.get(kind).clone();
  model.name='Parked '+kind;
  model.position.set(x,.036,kind==='bike'?-.941:-1.917);
  model.rotation.y=PI+(kind==='bike'?.762:-.043*x);
  root.add(model);parked.push(model);
 }
 const line=new T.Mesh(new T.BoxGeometry(2.65,.021,.122),new T.MeshBasicMaterial({color:0xffcc54}));
 line.position.set(0,.062,.89);root.add(line);
 root.userData.highlight=kind=>{line.position.x=bays.find(b=>b.kind===kind).x;};
 root.userData.release=()=>root.remove(...parked);
 return root;
}
