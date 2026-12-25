import {studio,canvas,gradient,lettering,rect} from './architecture.js';
import {stop} from './routes.js?v=050';

const {sin,cos,PI}=Math;
const walnut=0x643926,brass=0xd3a657,ivory=0xf1e8ce,ink=0x152630,teal=0x125457;
const sides=[-1,1];
function disc(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
}
// A landscape triptych made for the walnut panelling in the suite.
function highlands(){
 const c=canvas(1200,500);
 gradient(c,0,0,1200,500,'#a9b3a0','#ffe1a2');
 disc(c,756,148,94,'#ffecc1');
 for(let i=0;i<6;i++){
  c.fillStyle=['#928775','#ab6c43','#784e3b','#42565b','#21474c','#103035'][i];
  c.beginPath();c.moveTo(0,500);
  for(let x=0;x<=1200;x+=4)c.lineTo(x,210+49*i+54*sin(.008*x+i*1.42)+8*sin(.04*x)+2*cos(.14*x));
  c.lineTo(1200,500);c.fill();
 }
 return c;
}
function interior(id){
 const room=studio('Tatu City • '+id),{box,choose,rand}=room;
 for(let j=0;j<34;j++){
  box(0,-.054,j*.31-3.9,10,.113,.308,choose([0x9a6041,0x925338,0x9b5734,0xa36441]),'wood');
 }
 for(const i of sides){
  box(i*5.1,2.51,.9,.2,5.1,10.1,ivory,'stone');
  box(i*4.99,.09,.9,.046,.18,10,walnut,'wood');
 }
 box(0,2.48,-4.12,10,.25+5,.24,id==='Study'?0x164547:0xdac6a9,'stone');
 box(0,.092,-3.99,10,.179,.071,walnut,'wood');
 // The ceilings in the tour admit the same directional light as the lounge.
 for(const [z,y,w,color] of [[-3.9,3.66,.42,walnut],[-3.685,3.56,.028,0xffd992],[-3.915,3.525,.29,walnut]]){
  box(0,y,z,10,.096,w,color,w<.03?'glow':'wood');
 }
 // Oiled timber screen at the edge of a room.
 room.slats=(x,w,n)=>{
  box(x,1.79,-3.94,w,3.56,.085,0x38211b,'wood');
  for(let i=0;i<n;i++)box(x+w*((i+.5)/n-.5),1.79,-3.87,.76*w/n,3.56,.074,
   choose([walnut,0x86482c,0x784227,0x804e38]),'wood');
 };
 room.lantern=(x,y,z,r)=>{
  room.cyl(x,(y+4.45)/2,z,.018,4.45-y,.018,ink);
  room.cyl(x,y,z,.052,.22,.052,brass,'metal');
  room.ball(x,y-.183,z,r,r,r,0xffe398,'glow');
  for(let i=0;i<16;i++){
   const a=i*PI/8;
   room.box(x+cos(a)*r*.616,y-.172,z+sin(a)*r*.616,.021,r*1.02,.021,walnut,'wood',a);
  }
  for(const sign of sides)room.cyl(x,y-.172+sign*r*.5,z,1.28*r,.021,r*1.28,brass,'metal');
 };
 room.rug=(cx,cz,w,d,base)=>{
  box(cx,.021,cz,w,.029,d,base,'stone');
  for(const s of sides){
   box(cx+s*(w*.5-.112),.038,cz,.03,.006,d-.18,0xd5b583);
   box(cx,.038,cz+s*(d*.5-.112),w-.18,.006,.03,0xd5b583);
   for(let j=-11;j<=11;j++)for(const k of sides){
    box(cx+w*j/25+.042*k,.04,cz+s*(d*.5-.252),.119,.007,.029,
     j%2?ivory:0xc06f43,'plaster',k*PI*.25);
   }
  }
 };
 room.hardbacks=(x,y,z,count,spacing)=>{
  const cover=[0x9d563d,0x673325,0x927146,0x225056,0x233744];
  for(let j=0;j<count;j++){
   const h=.2+rand()*.14,dx=x+j*spacing;
   box(dx,y+h*.5,z,spacing*.93,h,.19,choose(cover),'wood');
   box(dx,y+h-.042,z+.097,spacing*.74,.012,.009,brass);
  }
 };
 return room;
}

// A brass-and-teak sideboard, wine-coloured stone and a pair of pendant lights
// frame the meal. The table, dishes and seated pose belong to dinner.js.
export function diningRoom(){
 const r=interior('Dining room'),{box,cyl,ball,plant,lantern,slats,art,choose}=r;
 slats(0,3.17,27);
 const c=canvas(650,650);
 rect(c,0,0,650,650,'#253636');
 for(let i=0;i<8;i++){
  const radius=303-i*38;
  disc(c,325,325,radius,['#cc9f61','#904b32','#f2d5a1','#183c42'][i%4]);
  for(let j=0;j<56;j++){
   const a=PI*j/28;
   disc(c,325+cos(a)*(radius-17),325+sin(a)*(radius-17),Math.min(6,radius/24),
    ['#804326','#e7d2ab','#824e27','#f8c065'][i%4]);
  }
 }
 box(0,2.1,-3.75,1.66,1.66,.072,brass,'metal');
 art(c,0,2.1,-3.7,1.61,1.61);
 for(const s of sides){
  // Open shelves with glassware and a ceramic tea service.
  const x=2.78*s;
  box(x,1.81,-3.95,2.37,3.6,.166,0x163c3c);
  for(let j=0;j<3;j++){
   const y=1.11+j*.72;
   box(x,y,-3.7,2.33,.084,.45,walnut,'wood');
   box(x,y-.033,-3.472,2.22,.024,.016,0xffdf9a,'glow');
   for(let k=-4;k<=4;k++){
    const dx=x+.215*k;
    if(j===1){
     const h=choose([.27,.36,.33]);
     cyl(dx,y+.046+h/2,-3.64,.123,h,.13,choose([0x254c3d,0x7c3922,0x2f4549]),'glass');
     cyl(dx,y+h+.085,-3.64,.052,.142,.05,brass,'metal');
     cyl(dx,y+.17,-3.64,.13,.105,.139,ivory);
    }else if(j===2){
     cyl(dx,y+.123,-3.62,.022,.165,.022,brass,'metal');
     ball(dx,y+.251,-3.62,.146,.175,.146,0xf4c588,'pane');
    }else if(k%2===0){
     ball(dx,y+.226,-3.65,.34,.385,.34,ivory,'stone');
     cyl(dx,y+.412,-3.65,.14,.077,.14,brass);
    }
   }
  }
  plant(4.32*s,0,-2.81,1.55);
  lantern(s*1.7,2.49,-1.8,.4);
  lantern(s*2.1,2.77,-1.69,.28);
 }
 box(0,.55,-3.529,7.89,.85,.717,walnut,'wood');
 for(let i=-7;i<=7;i++){
  box(i*.523,.55,-3.16,.51,.817,.042,0x925135,'wood');
  box(i*.523,.81,-3.13,.16,.02,.04,brass,'metal');
 }
 box(0,1,-3.512,7.98,.078,.8,0x37302a,'stone');
 for(const s of sides)plant(1.23*s,1.04,-3.46,.52);
 r.rug(0,.42,4.17,3.44,0x6c3222);
 return r.done();
}

function caseMap(){
 const c=canvas(1200,640);
 gradient(c,0,0,1200,640,'#122f39','#22474b');
 for(let j=0;j<1200;j+=38)rect(c,j,0,1,640,'#c6edee1b');
 for(let j=0;j<640;j+=38)rect(c,0,j,1200,1,'#c6edee1b');
 lettering(c,'COURIER ROUTES',235,64,39,355,'#f6cd88');
 const visits=['Kitale','Eldoret','Nakuru','Nairobi','Machakos','Voi','Mombasa','Malindi','Lamu'];
 const pts=visits.map(name=>{const p=stop(name);return [120+(p.lon-35)*164,136+(1.04-p.lat)*82];});
 c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);
 c.strokeStyle='#ffbe5c';c.lineWidth=4;c.stroke();
 pts.forEach(([x,y],i)=>{
  disc(c,x,y,i===3?17:10,'#ffc663');
  disc(c,x,y,5,'#172634');
  const side=i<2||i>6?1:-1;
  lettering(c,visits[i],x+side*88,y+(i===3?-6:0),24,125,'#f8eace');
 });
 return c;
}
export function study(){
 const r=interior('Study'),{box,cyl,ball,plant,art,place,hardbacks}=r;
 for(const s of sides){
  const x=3.28*s;
  box(x,1.71,-3.69,2.37,3.31,.54,walnut,'wood');
  for(let j=0;j<6;j++){
   const y=.15+j*.533;
   box(x,y+.258,-3.41,2.201,.45,.074,0x30231c);
   box(x,y,-3.245,2.304,.073,.466,0x925738,'wood');
   box(x,y+.469,-3.197,2.14,.018,.02,0xffda83,'glow');
   hardbacks(x-.983,y+.039,-3.23,8+(j%3)*2,.106);
   for(let k=0;k<3;k++)box(x+.727,y+.079+.077*k,-3.23,.496,.068,.267,k%2?0x9d5830:0x677d72,'wood',.063*k);
  }
  plant(s*4.05,.012,-.71,1.45);
 }
 box(0,2.111,-3.93,3.663,2.017,.098,walnut,'wood');
 box(0,2.111,-3.872,3.587,1.938,.035,brass,'metal');
 art(caseMap(),0,2.111,-3.843,3.527,1.884);
 r.rug(0,-.98,4.96,4.21,0x813d2a);
 // Antique writing desk and tufted leather chair.
 for(const s of sides){
  box(s*1.15,.406,-.75,.56,.713,1.045,walnut,'wood');
  for(let k=0;k<3;k++){
   box(s*1.15,.19+.215*k,-.217,.51,.195,.065,0x844322,'wood');
   box(s*1.15,.19+.215*k,-.171,.238,.03,.067,brass,'metal');
  }
 }
 box(0,.654,-.753,2.4,.231,.76,0x724328,'wood');
 box(0,.802,-.75,3.1,.123,1.223,0x80401e,'wood');
 box(0,.86,-.75,3.052,.016,1.218,brass,'metal');
 box(0,.874,-.72,1.45,.019,.873,0x17423a);
 for(const [y,z,h,d,tilt] of [[.48,-1.63,.19,.68,0],[.939,-1.959,.94,.23,-.16]]){
  place('cushion',0,y,z,.832,h,d,0x49261e,'plaster',0,0,tilt);
 }
 cyl(0,.241,-1.645,.17,.4,.17,ink,'metal');
 for(let j=0;j<4;j++)box(0,.078,-1.645,.77,.04,.06,ink,'metal',j*PI/4);
 for(let j=0;j<5;j++)box(.064*j,.89+.005*j,-.706,.31,.004,.4,j%2?0xb77436:ivory,'plaster',.26*j);
 box(-.35,.901,-.65,.025,.025,.26,ink,'metal',.39);
 box(-1,.92,-.77,.445,.076,.318,ink,'wood',-.14);
 cyl(-1.12,.912,-.989,.33,.059,.346,brass,'metal');
 cyl(-1.12,1.157,-.989,.032,.47,.032,brass,'metal');
 place('cushion',-1.12,1.409,-.989,.511,.154,.231,0x116850,'glass');
 box(-1.12,1.34,-.989,.419,.04,.112,0xffcf79,'glow');
 cyl(1.04,.942,-.74,.242,.143,.245,brass,'metal');
 ball(1.04,1.282,-.74,.597,.597,.597,0x316b78,'glass');
 for(let j=0;j<12;j++){
  const a=PI*j/6;
  ball(1.04+.29*cos(a),1.28+.056*sin(3*a),-.74+.292*sin(a),.093,.135,.088,0xbd964f);
 }
 return r.done();
}

export function suite(playable=false){
 const r=interior('Suite'),{box,plant,cyl,art,slats,lantern,place}=r;
 const cushion=(...args)=>place('cushion',...args);
 slats(0,5.86,42);
 box(0,2.355,-3.75,3.13,1.368,.102,brass,'metal');
 art(highlands(),0,2.355,-3.69,3.075,1.315);
 for(const s of sides){
  box(s*.515,2.355,-3.666,.044,1.367,.053,walnut,'wood');
  lantern(s*1.955,2.024,-3.272,.424);
  box(1.96*s,.338,-3.272,.758,.609,.744,walnut,'wood');
  for(const y of [.245,.495]){
   box(1.96*s,y,-2.88,.719,.232,.082,0xa3653e,'wood');
   box(1.96*s,y,-2.827,.27,.024,.061,brass,'metal');
  }
  if(s<0)plant(-1.925,.646,-3.27,.43);
  else for(let k=0;k<2;k++)box(1.96,.681+k*.057,-3.275,.464,.061,.267,k?0x963d2c:teal,'wood',k*.27);
  if(!playable||s<0)plant(s*3.41,.017,-2.9,1.63);
 }
 r.rug(0,-.766,4.95,4.682,0xb68d5a);
 box(0,.256,-2.106,2.801,.376,3.104,0x503123,'wood');
 cushion(0,.597,-2.114,2.78,.339,3.039,ivory);
 for(let j=-3;j<=3;j++)cushion(j*.414,.932,-3.62,.405,1.098,.274,0xb68b61);
 for(const s of sides){
  cushion(s*.647,1.001,-3.328,1.223,.728,.326,ivory,'plaster',0,0,-.336);
  if(playable) {
   // Leave a real, flat pillow at head height when the suite is playable.
   cushion(s*.945,.962,-3.01,.598,.46,.322,teal,'plaster',0,0,-.43);
   cushion(s*.95,.902,-2.81,.573,.387,.282,0xb86139,'plaster',-.127*s,.17*s,-.446);
  }else{
   cushion(s*.551,.94,-3.06,.867,.544,.303,teal,'plaster',0,0,-.452);
   cushion(s*.304,.904,-2.82,.57,.405,.303,0xb86139,'plaster',-.127*s,.17*s,-.446);
  }
 }
 if(playable){
  cushion(0,.79,-1.79,2.89,.118,2.432,0xe9e0c9);
  cushion(0,.903,-2.742,1.124,.142,.568,ivory,'plaster',0,0,.038);
  cushion(0,.85,-1.142,2.926,.018,.815,teal);
 }else{
  cushion(0,.753,-1.66,2.89,.273,2.194,0xe9e0c9);
  cushion(0,.89,-2.453,2.868,.13,.396,0xfff9ec);
  cushion(0,.88,-1.142,2.926,.096,.815,teal);
 }
 for(const s of sides){
  box(1.438*s,.62,-1.142,.082,.51,.76,teal);
  for(const a of sides)box(0,playable?.862:.93,-1.142+.28*a,2.874,.008,.029,0xe4b16e);
  for(const z of [-.143,.244])cyl(s*.954,.232,z,.068,.401,.067,brass,'metal');
 }
 cushion(0,.448,.058,2.212,.227,.633,0x97583b);
 return r.done();
}

export function pool(playable=false){
 const r=studio('Tatu City • Pool terrace'),{box,cyl,place,plant,art,ball,rand,choose}=r;
 if(playable){
  // The swimmer needs clear depth down to the blue tiled floor.
  for(const s of sides){
   box(s*9.76,-.2,-2,11.48,.32,24,0x577641);
   box(0,-.2,-3.29+8.42*s,8.05,.32,8,0x577641);
   box(s*4,-.79,-3.29,.16,1.7,8.84,0x18808e);
   box(0,-.79,-3.29+4.46*s,8.03,1.7,.16,0x1a8799);
   for(let j=0;j<6;j++){
    box(s*3.913,-.033-j*.254,-3.29,.008,.012,8.78,0x4aaaae);
    box(0,-.033-j*.254,-3.29+4.375*s,7.91,.012,.008,0x51a7ad);
   }
  }
 }else box(0,-.2,-2,31,.32,24,0x577641);
 // The low skyline sits beyond two rows of trees.
 for(let j=0;j<39;j++){
  const x=j*2-38,h=1+rand()**2*4.8,z=-18-8*rand();
  box(x,h/2,z,1.7,h,2,choose([0xba9980,0xc0c4b0,0x95a4a1,0xaeaba1]),'stone');
  for(let k=0;k<h-.39;k+=.67)box(x,k+.34,z+1,1.45,.283,.059,0x4e696d,'glass');
  ball(x,1.388,-13-rand(),2+3*rand(),2.5*rand()+1,3,choose([0x354833,0x576631,0x69763a]));
 }
 for(let j=0;j<(playable?59:47);j++){
  const z=-9.65+j*.34,tone=choose([0xab6842,0x894a2c,0x9e5a38]);
  if(playable&&Math.abs(z+3.29)<4.56){
   for(const s of sides)box(s*7,.032,z,6,.1,.335,tone,'wood');
  }else box(0,.032,z,20,.1,.335,tone,'wood');
 }
 for(const s of sides){
  for(const x of [4.82,8.1]){
   const X=s*x,H=x>6?6.1:4.42,Z=x>6?-4:-9.4;
   cyl(X,H/2,Z,.25,H,.248,0x705132,'wood');
   for(let i=0;i<24;i++){
    const a=i*2.4,p=.74+i*.057,d=1.76*sin(p);
    place('leaf',X+sin(a)*d,H+1.55*cos(p),Z+cos(a)*d,.91,3.66,4.8,
     choose([0x426447,0x355238,0x6f8738]),'leaf',a,0,p);
   }
   plant(X,.08,Z,1.61,false);
  }
  box(4.13*s,.087,-3.29,.42,.191,9.6,ivory,'stone');
  box(0,.087,-3.29+4.59*s,7.93,.191,.42,ivory,'stone');
 }
 const c=canvas(768,768);
 gradient(c,0,0,768,768,'#239cac','#53c9cd');
 for(let i=0;i<768;i+=25){
  rect(c,i,0,1,768,'#d7fff74b');rect(c,0,i,768,1,'#d7fff74b');
 }
 for(let j=0;j<3200;j++){
  const x=rand()*768,y=rand()*768;
  c.strokeStyle=j%2?'#d3ffff5c':'#08506735';c.lineWidth=.8+rand()*2;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+10,y+rand()*12-6,x+36,y+rand()*10-5);c.stroke();
 }
 const surface=art(c,0,playable?-1.62:.123,-3.29,7.9,8.83);
 surface.rotation.x=-PI/2;surface.material.emissive.setHex(0x444444);
 const glints=[],glow=canvas(1,1);rect(glow,0,0,1,1,'#ffffdf');
 for(let i=0;i<(playable?0:18);i++){
  const x=rand()*5-1,z=-7+rand()*7;
  const glint=art(glow,x,.136,z,.085+rand()*.23,.026);glint.rotation.x=-PI/2;
  glint.material.emissive.setHex(0xffffea);
  glints.push([x,glint]);
 }
 for(const s of sides){
  // Open pergola, daybeds and rolled linen.
  const x=5.49*s;
  for(const z of [-6.39,-2.14]){
   box(6.91*s,1.45,z,.156,2.905,.155,walnut,'wood');
   box(x,2.925,z,3.68,.147,.191,walnut,'wood');
  }
  box(s*6.9,2.921,-4.265,.24,.185,4.39,walnut,'wood');
  for(let j=0;j<13;j++)box(x,3.065,-6.539+j*.378,3.72,.133,.15,ivory,'wood');
  for(let j=0;j<2;j++){
   const dx=x+(j-.5)*1.143;
   box(dx,.278,-3.874,.98,.36,2.9,walnut,'wood');
   place('cushion',dx,.499,-3.373,.941,.174,1.886,ivory);
   place('cushion',dx,.773,-4.738,.941,.17,1.137,ivory,'plaster',0,0,.55);
   cyl(dx,.965,-4.884,.226,.921,.229,teal,'plaster',0,PI/2);
   box(dx,.59,-3.02,.922,.032,.541,0xd38248);
  }
 }
 for(let j=0;j<15;j++)plant(j*1.19-8.33,.078,-9.362,.7+rand()*.622,false);
 const root=r.done();
 root.userData.shimmer=t=>glints.forEach(([x,glint],i)=>{
  glint.position.x=x+.17*sin(t+i);glint.scale.x=.05+.95*sin(2*t+i*17)**2;
 });
 return root;
}
