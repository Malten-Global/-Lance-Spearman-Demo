// Canvas instrument texture (1600 x 400). Heading is clockwise from north.
// The local chart uses the runway, roads, obstacles and contacts of the active field.
const {PI,sin,cos,round,abs,max,min}=Math,rad=PI/180,tau=PI*2;
const ivory='#fcf9e6',amber='#ffbd45',green='#7cffaa',cyan='#59e8ff',red='#ff6857',ink='#090e14';
const deg=a=>(round(a/rad)+360)%360;
const hdg=a=>String(deg(a)).padStart(3,'0')+'°';
const bound=(v,m)=>max(-m,min(m,v));

export function drawInstruments(c,s,heli){
 const speed=abs(s.speed)*3.6,alt=s.y,heading=hdg(s.heading),rotor=round(s.rpm*100);
 const dest=s.to.name.toUpperCase(),local=s.place.name.toUpperCase();
 const tag=s.auto?'AUTO':'MAN';
 const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const pen=(col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.stroke();};
 function gradient(y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
 }
 function label(t,x,y,size,col=ivory,align='center',width=1600,mono=false){
  c.fillStyle=col;c.textAlign=align;c.font='bold '+size+'px '+(mono?'Consolas, monospace':'Arial, sans-serif');
  c.fillText(String(t),x,y,width);
 }
 function box(x,y,w,h,r,col){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(col){c.fillStyle=col;c.fill();}
 }
 function circle(x,y,r,col,line,w=2){
  c.beginPath();c.arc(x,y,r,0,tau);
  if(col){c.fillStyle=col;c.fill();}
  if(line)pen(line,w);
 }
 function line(x,y,u,v,col,w=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);pen(col,w);
 }
 function shape(col,...p){
  c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.closePath();c.fillStyle=col;c.fill();
 }
 function screw(x,y,r=6){
  circle(x,y+1,r+1,'#15191e','#788187',1);
  circle(x,y,r-1,gradient(y-r,2*r,'#c5cacc','#46505a'));
  const a=sin(x+y)*2,dx=cos(a)*r*.6,dy=sin(a)*r*.6;
  line(x-dx,y-dy,x+dx,y+dy,'#18202a',2);
 }
 function well(x,y,w,h){
  box(x,y+2,w,h,12,'#090e13');pen('#858c91',2);
  box(x+2,y,w-4,h-3,10,gradient(y,h,'#596572','#262e38','#161d25'));pen('#0b0e14',2);
  box(x+7,y+6,w-14,h-16,9,'#121820');
 }
 function wheel(x,y,r){
  circle(x,y+2,r+3,'#040506','#727b7e');
  circle(x,y,r,gradient(y-r,r*2,'#54616c','#212831','#090d13'));
  for(let i=0;i<18;i++){
   const a=i*tau/18;line(x+r*sin(a),y+r*cos(a),x+.79*r*sin(a),y+.79*r*cos(a),'#070c14',2);
  }
  circle(x,y,r*.71,'#242d38','#6c7c89',1.5);
  line(x,y-r*.45,x,y-r*.87,ivory,3);
 }
 function wing(size){
  for(const d of [-1,1]){
   const x=d*size;
   for(const [col,w] of [[ink,8],[amber,4]]){
    line(x,0,x*.38,0,col,w);line(x*.38,0,x*.38,9,col,w);
   }
  }
  circle(0,0,5,amber,ink,2);
 }
 function horizon(r){
  c.save();c.rotate(s.bank);c.translate(0,s.pitch*r*1.72);
  fill(-r*3,-r*3,r*6,r*3,gradient(-r,r,'#0748ad','#139dec','#87d8ff'));
  fill(-r*3,0,r*6,r*3,gradient(0,r,'#bc7037','#84421e','#422213'));
  line(-r*3,0,r*3,0,ivory,3);
  for(let i=-6;i<=6;i++){
   if(i===0)continue;
   const y=-i*r*.15,w=(i%2?.135:.285)*r;
   line(-w,y,w,y,'#ffffffd8',i%2?1.5:2.5);
   if(i%2===0&&heli)for(const d of [-1,1])label(abs(i)*5,d*(w+17),y,14);
  }
  c.restore();c.save();c.rotate(s.bank);
  for(const a of [-60,-45,-30,-20,-10,0,10,20,30,45,60]){
   const p=a*rad,n=r-(a%30?11:19);line(r*sin(p),-r*cos(p),n*sin(p),-n*cos(p),ivory,a%30?2:4);
  }
  c.restore();
  shape(amber,-8,-r+21,8,-r+21,0,-r+10);wing(r*.57);
 }
 function arc(r,a,b,col,w=4){
  c.beginPath();c.arc(0,0,r,a-PI*.5,b-PI*.5);pen(col,w);
 }
 function pointer(a,r=67,col=ivory){
  c.save();c.rotate(a);
  shape(col,-4,12,-2,2-r,0,-r,2,2-r,4,12);
  circle(0,0,8,'#333c43','#aeb9bd',2);circle(0,0,3,ink);
  c.restore();
 }
 function dial(x,y,draw){
  c.save();c.translate(x,y);
  box(-92,-89,184,178,19,gradient(-90,178,'#444f59','#232931','#080f16'));pen('#0b0d0f',2);
  for(const dx of [-78,78])for(const dy of [-74,74])screw(dx,dy,5);
  circle(0,1,88,gradient(-87,176,'#99a6ac','#414d56','#141b21'),'#070a0c');
  circle(0,0,83,'#05080a');circle(0,0,78,gradient(-78,156,'#212c34','#090d11','#141b22'),'#485361',1.4);c.clip();
  draw();
  fill(-80,-80,160,160,gradient(-80,160,'#b0cde326','#8abfe009','#89b8da00'));
  c.restore();
 }
 function scale(first,last,marks,skip,value){
  for(let i=0;i<=marks;i++){
   const a=first+(last-first)*i/marks,major=i%skip===0,r=major?62:68;
   line(74*sin(a),-74*cos(a),r*sin(a),-r*cos(a),ivory,major?3.5:1.5);
   if(major)label(value(i),51*sin(a),-51*cos(a),15,ivory,'center',29);
  }
 }
 function readout(t,y,w=62){
  box(-w/2,y-11,w,22,3,'#03080c');pen('#64737a',1.5);
  label(t,0,y,19,green,'center',w-6,true);
 }
 function analog(){
  dial(169,106,()=>{
   const a=v=>(-142+284*v/240)*rad;
   arc(75,a(88),a(174),green);arc(75,a(174),a(218),amber);arc(75,a(218),a(240),red);
   scale(a(0),a(240),48,8,i=>i*5);label('KM/H',0,-23,15);readout(round(speed),43,50);pointer(a(speed));
  });
  dial(381,106,()=>horizon(75));
  dial(593,106,()=>{
   scale(0,tau,50,5,i=>i/5%10);
   label('ALT',0,-28,15);readout(round(alt)+' m',24,67);pointer(alt/500*tau,45,amber);pointer(alt/100*tau);
  });
  dial(169,294,()=>{
   label('TURN',0,-51,15);label('L',-51,-22,20);label('R',51,-22,20);
   for(const a of [-.5,0,.5])line(68*sin(a),-64*cos(a)+64,57*sin(a),-64*cos(a)+64,ivory,3);
   c.save();c.rotate(-s.bank);
   shape(ivory,-56,-4,-8,-4,-4,-21,4,-21,8,-4,56,-4,56,1,7,4,4,15,19,16,19,19,-19,19,-19,16,-4,15,-7,4,-56,1);
   c.restore();
   arc(99,PI-.43,PI+.43,ink,17);
   box(-41,34,82,17,8,'#d3d6cc');
   circle(bound(s.bank*36,30),42,7,ink);for(const d of [-1,1])line(d*11,33,d*11,52,'#596065',2);
  });
  dial(381,294,()=>{
   c.save();c.rotate(-s.heading);
   for(let i=0;i<72;i++){
    line(0,-75,0,i%2?-70:-64,ivory,i%2?1:3);
    if(i%6===0)label(i%18===0?'NESW'[i/18]:i/2,0,-51,17,i%18?ivory:amber);
    c.rotate(5*rad);
   }
   c.restore();shape(amber,0,-65,7,-78,-7,-78);
   wing(31);line(0,-21,0,16,amber,4);readout(heading,31,61);
  });
  dial(593,294,()=>{
   const a=v=>(-90+v*10)*rad;
   scale(a(-15),a(15),30,5,i=>abs(i-15));label('UP',0,-23,14,green);label('DN',0,24,14,amber);
   label('M/S',42,0,15);pointer(a(s.vertical));
  });
 }
 function screen(x,y,w,h,draw){
  well(x,y,w,h);
  for(const dx of [12,w-12])for(const dy of [12,h-14])screw(x+dx,y+dy,4);
  c.save();c.translate(x+19,y+17);w-=38;h-=54;
  box(-2,-2,w+4,h+4,5,ink);pen('#63696c',2);box(0,0,w,h,3,'#08121b');c.clip();
  draw(w,h);
  fill(0,0,w,h,gradient(0,h,'#e2ffff18','#526e7b00','#ffffff05'));
  c.restore();
  const step=(w-10)/8;
  for(let i=0;i<8;i++){
   const p=x+24+i*step;
   box(p,y+h+23,step-7,18,4,gradient(y+h+23,18,'#48515d','#181d23'));pen('#05080a',2);
   fill(p+step*.3,y+h+28,step*.29,3,i===1?green:'#aab5bc');
  }
 }
 function chart(w,h){
  fill(0,0,w,h,'#1c423f');
  const mx=w/2,my=h*.55,px=heli?.27:.20;
  c.save();c.translate(mx,my);c.scale(px,px);c.translate(-s.x,-s.z);
  for(let i=-16;i<=16;i++){
   line(-3200,i*200,3200,i*200,'#46766c',2);line(i*200,-3200,i*200,3200,'#46766c',2);
  }
  c.beginPath();
  for(let z=-3000;z<=3000;z+=30)c.lineTo(-570+sin(z*.004)*75+sin(z*.008+.7)*41,z);
  const bay=['coast','harbor'].includes(s.place.zone)||['Dubai','New York'].includes(s.place.name);
  for(let z=3000;z>=-3000;z-=30)c.lineTo(bay?-3200:-570+sin(z*.004)*75+sin(z*.008+.7)*41-(s.place.zone==='lakes'?745+175*cos(z*.004):87+29*cos(z*.008)),z);
  c.closePath();c.fillStyle='#114f80';c.fill();pen('#358cb2',5);
  for(const z of [-1190,-438,443,1160])line(-2500,z,2500,z,'#ae9a62',8);
  for(const x of [-401,212,844,1490])line(x,-2500,x,2500,'#ae9a62',8);
  fill(40,-214,125,588,'#284e52');
  for(const o of s.obstacles){
   if(abs(o.x-s.x)*px>w/2+10||abs(o.z-s.z)*px>h/2+10)continue;
   fill(o.x-o.w/2,o.z-o.d/2,o.w,o.d,o.h>s.y?'#9e9681':'#567068');
  }
  fill(-22,-390,44,780,ink);c.strokeStyle=ivory;c.lineWidth=6;c.strokeRect(-22,-390,44,780);
  c.setLineDash([16,15]);line(0,-390,0,390,ivory,4);c.setLineDash([]);
  circle(56,310,24,ink,green,7);
  c.restore();
  c.save();c.translate(mx,my);
  for(const r of [250,500,750])circle(0,0,r*px,null,'#c2ffe06e',1.5);
  c.save();c.rotate(s.heading);c.setLineDash([13,6]);line(0,0,0,-450,'#fa8eff',3);c.restore();
  for(const d of s.drones){
   if(!d.hp)continue;
   const x=(d.x-s.x)*px,y=(d.z-s.z)*px,tracked=d.id===s.target;
   shape(tracked?amber:red,x,y-7,x+7,y,x,y+7,x-7,y);pen(ink,1.5);
   if(tracked){c.strokeStyle=amber;c.lineWidth=2;c.strokeRect(x-12,y-12,24,24);}
  }
  c.rotate(s.heading);
  shape('#fffca6',0,-23,6,-5,18,2,18,6,5,5,4,13,10,16,10,19,0,17,-10,19,-10,16,-4,13,-5,5,-18,6,-18,2,-6,-5);pen(ink,2);c.restore();
  fill(0,0,w,33,'#07121cee');label('NAV',10,17,18,cyan,'left');
  label(local,72,17,19,ivory,'left',w-190);label(heading,w-10,17,23,green,'right',100,true);
  shape(ivory,w-28,44,w-19,67,w-28,63,w-37,67);label('N',w-28,83,18);
  fill(0,h-32,w,32,'#07121cee');label(s.local?'LOCAL':'TO  '+dest,10,h-15,18,amber,'left',w-135);
  label('250 M / DIV',w-10,h-15,15,ivory,'right',113);
 }
 function pfd(w,h){
  c.save();c.translate(w/2,h/2);horizon(123);c.restore();
  for(const [x,value,step,units] of [[0,speed,10,'KM/H'],[w-94,alt,20,'ALT M']]){
   fill(x,34,94,h-70,'#071a2dc4');
   c.save();box(x,60,94,h-97,0);c.clip();
   for(let i=0;i<=24;i++){
    const y=h/2+(value/step-i)*31;
    if(y<60||y>h-35)continue;
    label(i*step,x+47,y,18);line(x?x:x+80,y,x?x+14:x+94,y,ivory);
   }
   c.restore();label(units,x+47,47,16,cyan);
   box(x+2,h/2-21,90,42,3,ink);pen(ivory,2);label(round(value),x+47,h/2,31,green,'center',84,true);
  }
  fill(0,0,w,34,'#081728');label('PFD',12,18,19,cyan,'left');label(tag,w/2,18,21,green);
  label('VS  '+(s.vertical>0?'+':'')+s.vertical.toFixed(1)+' M/S',w-10,18,18,ivory,'right');
  fill(0,h-37,w,37,'#061222eb');
  for(let i=-4;i<=4;i++){
   const x=w/2+(i-((deg(s.heading)%10)/10))*63;
   label(String((Math.floor(deg(s.heading)/10)*10+i*10+360)%360).padStart(3,'0'),x,h-16,16);
   line(x,h-37,x,h-30,ivory,2);
  }
  box(w/2-49,h-38,98,38,5,ink);pen(cyan,2);label(heading,w/2,h-18,26,cyan);
 }
 function radio(x,y,title,freq){
  well(x,y,329,108);
  wheel(x+39,y+52,23);wheel(x+290,y+52,23);
  box(x+74,y+15,181,75,5,'#030808');pen('#4c545a',2);
  label(title,x+164,y+33,16,'#aac8b5');label(freq,x+164,y+66,31,amber,'center',171,true);
 }
 function bar(x,y,w,title,v,color){
  label(title,x,y,18,ivory,'left',w-65);label(round(v*100)+'%',x+w,y,20,color,'right',64,true);
  for(let i=0;i<25;i++)fill(x+i*w/25,y+18,w/25-2,17,(i+.5)/25<=v?color:'#34434b');
 }
 function engine(){
  well(1266,18,295,364);
  box(1286,36,255,324,5,'#051017');pen('#586975',2);
  label('SYSTEMS',1300,59,18,cyan,'left');label(tag,1526,59,18,green,'right');
  line(1299,78,1528,78,'#39464b');
  bar(1301,102,224,'ROTOR RPM',s.rpm,rotor<65?amber:green);
  bar(1301,166,224,'MG HEAT',s.heat,s.locked?red:s.heat>.72?amber:cyan);
  line(1299,220,1528,220,'#39464b');
  const target=s.drones[s.target];
  label('GUN',1301,247,18,ivory,'left');
  label(s.locked?'COOLING':s.y<=3||s.autoLand?'SAFE':s.mode===2?'AUTO':'READY',1526,247,21,s.locked?red:green,'right');
  label('TARGET',1301,289,18,ivory,'left');
  label(target?.hp?'D0'+(s.target+1):'—',1526,289,24,amber,'right');
  label('DRONES',1301,331,18,ivory,'left');label(s.score+' / 5',1526,331,22,cyan,'right');
 }
 c.save();
 c.globalAlpha=1;c.globalCompositeOperation='source-over';c.textBaseline='middle';c.lineJoin='round';c.lineCap='butt';c.setLineDash([]);
 fill(0,0,1600,400,gradient(0,400,...(heli?['#171e22','#4b5861','#252e33']:['#393d3f','#6b7070','#33393d'])));
 for(let i=1;i<400;i+=4)fill(0,i,1600,1,'#d3e9ff0b');
 if(heli){
  screen(40,18,593,364,pfd);screen(648,18,603,364,chart);engine();
 }else{
  for(const x of [48,700])for(const y of [32,198,367])screw(x,y,8);
  analog();screen(716,18,497,364,chart);
  radio(1231,18,'COM  1','118.700');radio(1231,137,'NAV  1','110.300');
  well(1231,256,329,126);
  box(1245,267,301,93,5,'#080f12');
  bar(1261,291,268,'RPM   '+round(s.rpm*2700),s.rpm,green);
  label('FLIGHT   '+tag,1261,344,17,cyan,'left');label(heading,1529,344,20,amber,'right');
 }
 c.restore();
}
