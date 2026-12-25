// The playable home uses the same furnishings as the guided camera. Dimensions
// in metres. Positive Z faces the open side of the room, toward the player.
import * as T from './three.module.js';
import {studio,canvas,lettering,rect} from './architecture.js';
import {lounge} from './residence.js?v=057';
import {diningRoom,study,suite,pool} from './tour-rooms.js?v=057';
import {bathroom,garage} from './home-extension.js?v=058';

const {PI,sin,cos,exp}=Math;
const trim=0xd9ac5b,walnut=0x67402b,ink=0x13292e,teal=0x135458;
const sides=[-1,1];
const make={lounge,dinner:diningRoom,study,pool,bath:bathroom,suite,garage};
export const roomsAtHome={lounge:'Lounge',dinner:'Dining',study:'Study',pool:'Pool',bath:'Shower',suite:'Bedroom',garage:'Garage'};
const order=Object.keys(roomsAtHome);
const labels=Object.values(roomsAtHome);
// Solid footprints of the furniture, including low shelves and plants. The
// caller adds the character radius; bounds already include the wall margin.
const solids={
 lounge:[[0,-2.66,4.08,1.36],[0,-.85,2.21,1.15],[0,-4.67,10,1.05],
  ...sides.flatMap(s=>[[s*2.44,-2.85,.71,.68],[s*4.43,-2.37,1.16,1.17]])],
 dinner:[[0,.73,2.08,.998],[0,-.015,.61,.51],[0,-3.56,8.02,.92],
  ...sides.map(s=>[s*4.32,-2.81,1.09,1.06])],
 study:[[0,-.75,3.13,1.27],[0,-1.72,.85,.95],
  ...sides.flatMap(s=>[[s*3.28,-3.48,2.39,1.02],[s*4.05,-.71,1,1]])],
 suite:[[0,-2.11,2.93,3.18],[0,.059,2.23,.65],[-3.41,-2.9,1.04,1.04],[3.6,-3.47,2.16,1.08],
  ...sides.map(s=>[s*1.96,-3.27,.77,.91])],
 pool:[[0,-3.29,8.7,9.62],...sides.map(s=>[s*5.53,-3.98,2.24,3.32])],
 bath:[[0,-2.8,3.1,2.35],[-3.27,-3.31,2.7,1.15],[3.1,-3.32,2.12,1.13],
  ...sides.map(s=>[4.43*s,-1.81,.91,.91])],
 garage:[[-3.05,-1.84,2.59,5.25],[.09,-.94,2.16,2.99],[3.09,-1.9,2.64,5.54],
  [0,-4.17,2.37,1.54],...sides.map(s=>[4.82*s,-.87,.44,3.54])]
};

// Inlaid brass chevrons lead to the prev/next room, aligned to one continuous
// walking lane. Plaques are canted slightly toward the camera on the open side.
function doors(r,key,floor){
 const {box,art,plant}=r,index=order.indexOf(key),outside=key==='pool';
 if(!outside&&key!=='bath'&&key!=='garage'){
  // Continue the cutaway floor under the following camera.
  const seam=key==='lounge'?5.94:6.487;
  box(0,-.065,7.41,10.54,.102,4.15,walnut,'wood');
  for(let j=0;j<14;j++)box(0,-.041,seam+.155+j*.31,10,.081,.306,j%3?0x935739:0x9d6141,'wood');
  for(const s of sides){
   box(s*5.09,1.87,7.52,.19,3.75,4.19,0xd9cdb4,'stone');
   box(s*4.98,.087,7.52,.049,.174,4.19,walnut,'wood');
   plant(s*4.25,0,5.87,1.09);
  }
 }
 for(const s of sides){
  const dest=labels[(index+s+order.length)%order.length].toUpperCase();
  const x=s*4.935,z=3.3;
  box(x,1.46+floor,z,.109,2.92,1.98,ink);
  for(let j=0;j<11;j++)box(x-s*.068,floor+1.36,z+(j-5)*.149,.054,2.7,.135,j%2?0x69402f:0x724830,'wood');
  for(const d of sides){
   box(s*4.85,floor+1.45,z+.934*d,.25,2.93,.192,walnut,'wood');
   box(s*4.744,floor+1.423,z+.826*d,.043,2.803,.032,0xffda86,'glow');
  }
  box(x-s*.08,floor+2.827,z,.252,.222,2.14,walnut,'wood');
  box(s*4.78,floor+1.28,z+.572,.061,1.26,.06,trim,'metal');
  for(const y of [.69,1.86])box(s*4.82,floor+y,z+.572,.109,.043,.039,trim,'metal');
  box(s*4.205,floor+.01,z,1.28,.016,1.54,ink);
  for(const d of sides){
   box(s*4.205,floor+.022,z+.712*d,1.22,.012,.031,trim);
   for(let n=0;n<2;n++)box((4.03+n*.385)*s,floor+.028,z+d*.155,.398,.012,.089,0xffcf62,'glow',.925*d*s);
  }
  const c=canvas(512,148);
  rect(c,0,0,512,148,'#d3a357');rect(c,5,5,502,138,'#0f2024');
  lettering(c,(s<0?'‹  ':'')+dest+(s>0?'  ›':''),256,75,84,460,'#ffda88','bold Barlow');
  art(c,s*4.29,2.61+floor,z-.01,1.39,.402,-s*.665);
 }
}

function wardrobe(r){
 const {box,cyl,place}=r;
 // Open walnut cabinet with jackets on hangers, an illuminated rail and linen.
 const x=3.59;
 box(x,1.47,-3.894,2.188,2.935,.112,0x30241e,'wood');
 for(const dx of [-1.04,.317,1.04])box(x+dx,1.476,-3.445,.078,2.94,.979,walnut,'wood');
 for(const h of [.11,.744,2.373,2.912])box(x,h,-3.453,2.173,.084,1.036,walnut,'wood');
 box(x,2.286,-2.995,2.047,.039,.033,0xffcc7e,'glow');
 cyl(x-.372,2.194,-3.321,.024,1.347,.024,trim,'metal',0,PI/2);
 const shades=[0xebe3d0,0x326976,0x333744,0xd8a24d,0x265546];
 for(let i=0;i<5;i++){
  const dx=x-.858+i*.247;
  cyl(dx,2.107,-3.321,.022,.188,.022,trim,'metal');
  box(dx,1.96,-3.321,.154,.123,.199,shades[i]);
  place('cushion',dx,1.449,-3.321,.195,.866,.441,shades[i],'stone',-.115);
  for(const d of sides){
   place('cushion',dx,1.867,-3.321+.137*d,.195,.159,.384,shades[i],'stone',-.115,0,.337*d);
   place('cushion',dx+.029*d,1.529,-3.321+.266*d,.157,.659,.143,shades[i],'stone',-.115,0,-.109*d);
   box(dx+.029*d,1.25,-3.321+.296*d,.133,.034,.131,0xe6dec8);
  }
 }
 for(let i=0;i<4;i++){
  const y=.813+i*.381;
  box(x+.692,y,-3.4,.653,.045,.894,walnut,'wood');
  for(let j=0;j<3;j++)place('cushion',x+.687,y+.085+j*.092,-3.32,.542,.092,.539,shades[(i+j)%5]);
 }
 for(const side of sides){
  box(x+side*.497,.423,-3.26,.971,.535,.542,0x985e3d,'wood');
  box(x+side*.497,.552,-2.976,.272,.023,.037,trim,'metal');
  box(x+side*.503,2.649,-3.312,.857,.406,.584,side<0?teal:0xa3673b,'stone');
  box(x+side*.503,2.768,-3.019,.871,.044,.036,trim,'metal');
 }
}

// A quilt following the shoulder, knee and foot contours; contrast piping
// follows the same curved surface so the sheet does not hover above the bed.
function quilt(){
 const geometry=new T.PlaneGeometry(2.89,1.69,42,44);
 geometry.rotateX(-PI/2);
 const p=geometry.attributes.position,colors=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),f=z+.845;
  const loft=exp(-((x/.521)**4)),fold=exp(-(((f-.098)/.081)**2));
  const feet=exp(-(((f-1.22)/.215)**2)),drape=Math.max(0,f-1.616)*2.37;
  const y=.019+loft*(.346-.112*f+.114*feet)+.04*fold-drape+.008*sin(38*x+f*3)+.007*cos(22*f+x*4);
  p.setY(i,y);
  const shade=f<.05||Math.abs(f-.19)<.017||Math.abs(f-1.503)<.018?0xe3b873:
   f<.185?0xf9efd8:(Math.round(i/43)%5===0?0x286861:0x145756);
  colors.push(...new T.Color(shade).toArray());
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 const sheet=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96}));
 sheet.position.set(0,.849,-1.461);sheet.visible=false;sheet.name='Turned-down quilt';
 sheet.castShadow=sheet.receiveShadow=true;return sheet;
}

// Shallow travelling waves and expanding rings from Lance's position. The
// transparent surface lets treading legs and the tiled floor remain visible.
function swimmingWater(root,water){
 const geometry=new T.PlaneGeometry(7.884,8.796,92,96);
 geometry.rotateX(-PI/2);
 const uniforms={clock:{value:0},origin:{value:new T.Vector2(20,20)},effort:{value:0}};
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
    uniform float clock,effort;
    uniform vec2 origin;
    varying vec3 reflection;
    varying float strength;
    void main(){
      vec3 p=position;
      vec2 q=p.xz;
      float angle=clock*2.1;
      float roll=sin(6.7*q.x+3.3*q.y+angle);
      float peak=sin(13.9*q.y+5.2*q.x-angle*1.1);
      float wind=sin(18.3*q.x+10.2*q.y+angle*2.0+roll);
      float shadow=cos(19.3*q.y+6.7*q.x-angle*1.5+roll);
      vec2 delta=q-origin;
      float d=length(delta);
      float bath=effort*exp(-d*.96);
      float ring=sin(17.2*d-angle*4.6);
      p.y+=.011*roll+.008*peak+.004*wind+.061*bath*ring;
      vec3 normalWave=normalize(vec3(.064*wind+.116*peak,1.,.089*shadow+.084*roll)
        +vec3(delta.x,0.,delta.y)*bath*cos(17.2*d-angle*4.6));
      vec3 eye=normalize(cameraPosition-(modelMatrix*vec4(p,1.)).xyz);
      float fresnel=pow(1.-clamp(dot(eye,normalWave),0.,1.),2.);
      float sparkle=clamp(dot(normalWave,normalize(eye+vec3(-.62,.56,-.58))),0.,1.);
      float glitter=.63*pow(sparkle,72.);
      float foam=bath*smoothstep(.28,1.,ring)*(.76+shadow*.27);
      reflection=mix(vec3(.003,.229,.316),vec3(.32,.783,.868),fresnel)
        +vec3(.019,.067,.068)*(peak+roll+wind*.48)+vec3(glitter+foam);
      strength=.5+.27*fresnel+.31*foam+.22*glitter;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    varying vec3 reflection;
    varying float strength;
    void main(){
      gl_FragColor=vec4(reflection,strength);
      #include <colorspace_fragment>
    }`
 });
 const surface=new T.Mesh(geometry,material);
 surface.name='Moving water';surface.position.set(0,water.y,-3.29);
 root.add(surface);
 root.userData.shimmer=(seconds,location=null,speed=0)=>{
  uniforms.clock.value=seconds;
  uniforms.effort.value=location ? .49+Math.min(speed,2)*.36 : 0;
  if(location)uniforms.origin.value.set(location.x,location.z+3.29);
 };
}

export function makeHomeRoom(key){
 const root=make[key](true),floor=key==='pool'?.082:key==='lounge'?.046:.023;
 const room={root,floor,bounds:[-4.65,4.65,-3.53,4.72],spawn:{x:0,z:3.3},
  left:{x:-4.23,z:3.3},right:{x:4.23,z:3.3},
  blocks:solids[key].map(([x,z,w,d])=>({x,z,w,d}))};
 const details=studio('Tatu City • '+key+' access');
 doors(details,key,floor);
 if(key==='suite'){
  room.bed={x:0,y:.849,z:-2.026};
  room.closet={x:3.37,z:-1.74};
  wardrobe(details);
  room.blanket=quilt();root.add(room.blanket);
 }else if(key==='garage'){
  room.spawn={x:-1.63,z:3.3,a:0};
  room.bounds[2]=.95;
 }else if(key==='bath'){
  room.shower={x:0,z:-2.81,y:.123,a:PI+.32};
 }else if(key==='pool'){
  room.water={minX:-3.92,maxX:3.92,minZ:-7.67,maxZ:1.09,y:.123};
  swimmingWater(root,room.water);
 }
 root.add(details.done());
 return room;
}
