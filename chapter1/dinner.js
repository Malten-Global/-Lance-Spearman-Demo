import * as T from './three.module.js';
import {studio} from './architecture.js';
const {sin,cos,PI}=Math;

// A rounded, irregular sirloin with a darker edge, grill marks, and a
// caramelised cap. The top is a dense radial grid so the detail holds up
// during the camera's downward pass over the plate.
function sirloin(){
 const positions=[],colours=[],faces=[];
 const n=96,rings=[[.86,0],[1,.009],[1,.022],[.97,.028]];
 for(let i=32;i>=0;i--)rings.push([i*.0295,.031+.004*(1-i*i/1024)]);
 for(const [k,[r,y]] of rings.entries()){
  for(let j=0;j<n;j++){
   const a=PI*2*j/n,scale=r*(1+.076*sin(3*a)-.043*cos(5*a)+.023*sin(13*a));
   const x=.102*scale*cos(a),z=.062*scale*sin(a);
   const noise=sin(751*x+441*z)*cos(411*x-750*z);
   positions.push(x,y+.0009*noise,z);
   const char=Math.max(Math.pow(Math.abs(cos(123*x-56*z)),8),.7*Math.pow(Math.abs(cos(76*x+118*z)),9));
   const c=new T.Color(k===0?0x492210:k===1?0xb6653e:k===2?0x6e2d1c:k===3?0x532918:0xa24a25);
   c.multiplyScalar(1+.24*noise-.77*char);colours.push(c.r,c.g,c.b);
   if(k){
    const i=k*n+j,h=k*n+(j+1)%n;
    faces.push(i-n,i,h,h,h-n,i-n);
   }
  }
 }
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 shape.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 shape.setIndex(faces);shape.computeVertexNormals();
 const meat=new T.Mesh(shape,new T.MeshPhongMaterial({vertexColors:true,specular:0x38200e,shininess:26}));
 meat.name='grilled sirloin';meat.position.set(.017,.752,.513);meat.rotation.y=.24;
 return meat;
}

export function createDinner({hero,camera}){
 const {box,place,cyl,ball,rand,choose,done}=studio('Tatu City • supper',819);
 const brass=0xd4a55e,teal=0x193f40,wood=0x583523,ebony=0x291c1c;
 const cushion=(...args)=>place('cushion',...args);
 // Walnut and brass dining chair, curved seat and stitched leather back.
 for(const s of [-1,1]){
  for(const z of [-.202,.187])box(.248*s,.213,z,.044,.426,.046,wood,'wood');
  box(.248*s,.72,-.203,.046,.76,.049,wood,'wood');
  box(.248*s,1.104,-.203,.047,.026,.05,brass,'metal');
  box(.854*s,.344,.7,.082,.688,.724,ebony,'wood');
 }
 cushion(0,.397,0,.545,.1,.508,teal);
 cushion(0,.778,-.222,.493,.678,.111,teal,'plaster',0,0,-.078);
 for(let i=-3;i<=3;i++)cushion(i*.066,.795,-.178,.065,.614,.073,0x275050,'plaster',0,0,-.078);
 box(0,.673,.753,2.04,.041,.929,ebony,'wood');
 box(0,.699,.753,2.035,.009,.928,brass,'metal');
 box(0,.716,.753,2.045,.028,.937,0x794428,'wood');
 box(0,.733,.544,.741,.005,.462,teal,'stone');
 for(const s of [-1,1]){
  box(s*.351,.736,.544,.002,.001,.441,brass);
  box(0,.736,.544+s*.215,.712,.001,.002,brass);
 }
 for(let j=0;j<3;j++)box(.26,.741+j*.006,.514,.111,.006,.244,0xe2cfa9,'stone',j*.026);
 box(.26,.755,.48,.112,.005,.032,brass,'metal');
 box(.228,.767,.457,.018,.008,.098,ebony,'wood');
 box(.228,.765,.559,.021,.004,.108,0xe9edf2,'metal');
 for(const z of [.43,.485])cyl(.228,.772,z,.005,.002,.005,brass);
 // Asparagus with distinct tips, charred potatoes, vine tomatoes and herbs.
 for(let i=0;i<4;i++){
  const x=-.109+i*.011;
  cyl(x,.762,.539,.01,.117,.01,choose([0x527b23,0x749b33]),'plaster',-.23,.0,PI/2);
  ball(x-.014,.763,.603,.014,.014,.035,0x496728,'plaster',-.23);
 }
 for(const [x,z] of [[-.058,.402],[-.101,.437],[.079,.599],[.046,.626]]){
  const tomato=x<0;
  ball(x,.773,z,.049,.042,.043,tomato?0xbe2610:0xe09b36,'stone',x*9);
  if(tomato)for(let j=0;j<3;j++)ball(x,.793,z,.006,.004,.023,0x355d16,'plaster',j*PI/3);
 }
 box(.014,.789,.536,.035,.008,.024,0xf4c567,'plaster',.33);
 for(let j=0;j<27;j++){
  const x=rand()*.121-.05,z=.486+rand()*.051;
  ball(x,.787,z,.003,.003,.003,choose([0x301c10,0xffd99e,0x588126]));
 }
 for(let j=0;j<16;j++)ball(-.027+j*.004,.798,.528-j*.002,.003,.004,.024,
   choose([0x34631d,0x4a731b]),'plaster',j%2?.38:-1.25);
 // Cut-glass decanter with amber spirit and two brass tea lights.
 const dx=-.438,dz=.648;
 cyl(dx,.738,dz,.205,.015,.205,ebony,'wood');
 cyl(dx,.747,dz,.195,.006,.195,brass,'metal');
 cyl(dx,.812,dz,.129,.096,.129,0xa54506,'glass');
 cyl(dx,.752,dz,.149,.01,.149,0xaeb8aa,'metal');
 cyl(dx,.84,dz,.148,.17,.148,0xddeaff,'pane');
 ball(dx,.916,dz,.147,.076,.147,0xddeaff,'pane');
 cyl(dx,.968,dz,.055,.075,.055,0xc3dbd7,'pane');
 cyl(dx,.993,dz,.058,.029,.058,brass,'metal');
 cushion(dx,1.032,dz,.077,.059,.077,0xecf6f6,'pane',.6);
 for(let j=0;j<16;j++){
  const a=j*PI/8;
  box(dx+.074*cos(a),.796,dz+.074*sin(a),.003,.074,.003,0xe4e7dc,'pane',-a);
 }
 for(const [x,z,h] of [[.455,.62,.108],[.515,.745,.074]]){
  cyl(x,.74,z,.115,.02,.115,brass,'metal');
  cyl(x,.75+h/2,z,.079,h,.079,0xf6dda8);
  cyl(x,.756+h,z,.004,.016,.004,ebony);
  ball(x,.778+h,z,.014,.038,.014,0xffc257,'glow');
 }
 const root=done();
 // Profiled porcelain with a gilded rim and a shallow central well.
 const lathe=new T.LatheGeometry([[0,.737],[.104,.737],[.146,.745],[.172,.764],[.173,.77],
   [.165,.77],[.146,.763],[.125,.752],[0,.752]].map(([x,y])=>new T.Vector2(x,y)),96);
 const plate=new T.Mesh(lathe,new T.MeshPhongMaterial({color:0xefe8d4,specular:0xbeb49e,shininess:55}));
 plate.position.z=.516;plate.receiveShadow=true;root.add(plate);
 const rim=new T.Mesh(new T.TorusGeometry(.169,.0018,8,96),new T.MeshStandardMaterial({color:brass,metalness:.73,roughness:.31}));
 rim.position.set(0,.77,.516);rim.rotation.x=PI/2;root.add(rim,sirloin());
 const slice=new T.Mesh(new T.BoxGeometry(.039,.024,.027),new T.MeshPhongMaterial({color:0x88341d}));
 slice.name='sirloin slice';slice.position.set(.062,.769,.43);slice.rotation.y=.54;root.add(slice);
 function draw(seconds){
  const t=seconds%12,phase=PI*t/6;
  hero.root.visible=true;hero.root.position.set(0,0,0);hero.root.rotation.set(0,PI,0);
  hero.pose('dinner',t/12,t,0);
  slice.visible=t<1.46;
  const sweep=.46*sin(phase),high=(1+cos(phase))/2;
  // Make room for the navigation strip below the plate on short displays.
  const short=typeof innerHeight==='number'&&innerHeight<=510;
  camera.position.set(1.44*sin(sweep),1.31+.47*high,1.44*cos(sweep)+.21);
  camera.lookAt(0,1.036-.06*high-(short?.047:0),.235);
  camera.fov=Math.max(short?51:44,Math.min(78,31/camera.aspect));camera.updateProjectionMatrix();
 }
 return {root,draw};
}
