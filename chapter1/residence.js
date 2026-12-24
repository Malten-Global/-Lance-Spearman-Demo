import {studio,canvas,rect,gradient,lettering} from './architecture.js';

const chalk=0xeee5d1,iron=0x2a302f,oak=0x95512c,teak=0x754127,bronze=0xb68a43;
const pi=Math.PI;
export function residence(){
 const {box,cyl,ball,place,plant,art,done,rand,choose}=studio('Tatu City • residence');
 // The driveway stops at the lot line, leaving the court open for both vehicles.
 box(0,-.091,0,34,.192,28,0x657644,'stone');
 box(0,-.026,9.6,19,.084,8.8,0x706c64,'stone');
 for(let i=-5;i<=5;i++)for(let j=0;j<6;j++){
   box(i*1.7,.011,6.31+j*1.397,1.683,.03,1.376,choose([0xa69d8c,0xaeaa9e,0xb4ab99]),'stone');
 }
 for(const s of [-1,1]){
   box(s*16.88,.95,0,.23,1.93,28,0xbab09b,'stone');
   box(s*16.88,1.953,0,.24,.087,28,iron);
   box(s*9.57,.081,8.4,.26,.16,11.2,0xbdae99);
   for(let i=0;i<10;i++){
     const z=-12+2.67*i;
     ball(s*15.55,1,z,2.1,2.9+rand()*.65,3.87,choose([0x315332,0x445a32,0x536833]));
     plant(s*(11.06+rand()*2),.02,z,1.19+rand(),false);
   }
   for(const z of [11,4,-6]){
     const X=s*(12.9+rand()*.8),H=4+rand()*2;
     cyl(X,H/2,z,.27,H,.27,0x6b553d,'wood');
     for(let j=0;j<14;j++){
       const a=j*2.4,p=.63+j*.118,r=1.4*Math.sin(p);
       place('leaf',X+r*Math.sin(a),H+1.4*Math.cos(p),z+r*Math.cos(a),.71,3.05,3,
         choose([0x46713c,0x375730,0x74944b]),'leaf',a,0,p);
     }
   }
   for(const z of [6.1,9.45,12.95]){
     const x=s*9.88;
     box(x,.34,z,.19,.68,.19,iron,'metal');
     box(x,.606,z,.21,.104,.21,0xffdea0,'glow');
     plant(x+s*.6,.02,z,1.06,false);
   }
 }
 box(0,1,-13.88,33.9,2,.24,0xbeb29b,'stone');
 // Rear spine, left garage, right open carport, first floor bedroom wings.
 box(0,1.87,-2.47,18.97,3.73,7.06,0xa59c8b,'stone');
 box(-4,1.8,2.71,11,3.6,4.79,0xbfbaa7,'stone');
 box(1.65,1.78,2.84,1,3.55,4.7,iron);
 box(0,3.52,.07,19.32,.43,12.58,chalk);
 box(0,3.289,3.66,18.94,.045,5.25,teak,'wood');
 box(0,5.34,-.88,18.7,3.4,10.26,0xb5b3ac,'stone');
 box(-3.56,7.17,-.08,12.22,.39,12.48,chalk);
 box(6,7.05,-.9,7.15,.37,10.42,iron);
 box(0,7.53,-2.34,9.44,.67,4.5,0xb3aa9a,'stone');
 for(let k=0;k<8;k++)box(k-4,7.986,-1.9,.948,.086,2.75,0x243746,'glass',0,0,.14);
 // Square travertine piers with irregular stacked courses.
 for(const [x,h,z,w] of [[-8.91,6.97,5.26,1.06],[-1.69,7.25,5.36,1.19],[1.83,7.61,5.33,1.17],[8.92,3.3,5.18,.78]]){
   box(x,h/2,z,w,h,1.22,0x897567,'stone');
   for(let j=0;j<h/.205;j++){
     const y=.105+j*.205;
     box(x,y,z,w+.05,.195,1.24+rand()*.064,choose([0xa18b71,0xae9279,0xbea386,0xd2b796,0xbaa28b]),'stone');
   }
   box(x,2.283,z+.673,.155,.562,.163,iron,'metal');
   box(x,2.283,z+.758,.109,.369,.02,0xffbf74,'glow');
 }
 // Double hardwood sectional garage.
 box(-5,1.587,5.145,6.71,3.155,.25,iron);
 for(let j=0;j<15;j++)box(-5,.162+j*.196,5.281,6.502,.176,.108,j===11?0x233441:choose([teak,0x75492e,0x6c3e26]),
   j===11?'glass':'wood');
 for(let j=-3;j<=3;j++)box(-5+j*.813,2.32,5.339,.052,.195,.06,iron);
 // Recessed motor court, walnut soffit and full-height entry glazing.
 box(5.39,.035,3.45,6.87,.059,4.88,0x867f73,'stone');
 for(let j=0;j<15;j++)box(2.31+j*.41,1.74,1.13,.13,3.14,.135,oak,'wood');
 box(.031,1.59,5.221,2.31,3.18,.195,0x20333e,'glass');
 box(.033,1.518,5.357,1.63,3.025,.185,teak,'wood');
 for(let i=0;i<10;i++)box(.027,.167+i*.293,5.449,1.59,.275,.034,choose([oak,0x824d2e,0x934c2b]),'wood');
 cyl(.609,1.47,5.558,.059,1.18,.055,bronze,'metal');
 for(const y of [.93,2])box(.608,y,5.5,.057,.051,.133,bronze,'metal');
 plant(-1.51,.032,6.39,1.07);plant(1.73,.032,6.4,1.12);
 const number=canvas(256,128);
 rect(number,0,0,256,128,'#282d2b');
 lettering(number,'54',128,54,79,200,'#e9cf96','bold Georgia');
 lettering(number,'TATU CITY',128,105,19,205,'#f2e3c7');
 art(number,1.84,1.45,6.025,.72,.36);
 for(const [x,w] of [[-5,6.54],[.04,2.34],[5.77,6.34]]){
   box(x,5.38,4.28,w,3.182,.157,0x3c5157,'glass');
   box(x,6.725,4.462,w,.077,.34,iron);
   box(x,6.61,4.413,w-.4,.032,.188,0xffbc76,'glow');
   for(let j=-2;j<=2;j++)box(x+j*w/5,5.349,4.401,.066,3.26,.134,iron,'metal');
   if(x!==.04){
     for(let k=-2;k<=2;k++){
       box(x+k*w/5,4.335,6.04,w/5-.037,1.22,.045,0x84b1b7,'pane');
       box(x+(k+.5)*w/5,4.327,6.04,.038,1.221,.05,iron,'metal');
     }
     box(x,4.949,6.045,w,.067,.068,iron,'metal');
     plant(x-2.39,3.74,4.983,.86);plant(x+2.39,3.74,4.976,.83);
   }
 }
 for(let i=0;i<17;i++)box(2.58+i*.418,6.883,5.346,.158,.211,2.52,oak,'wood');
 for(let i=0;i<12;i++)box(7.22+i*.168,5.29,4.571,.103,3.01,.227,teak,'wood');
 for(const s of [-1,1])for(let i=0;i<3;i++){
   box(9.38*s,5.33,-3.64+i*2.76,.114,2.391,2.144,0x334849,'glass');
   box(9.46*s,6.572,-3.64+i*2.76,.351,.083,2.271,iron);
 }
 return done();
}

// A hand-drawn vintage East African print for the private sitting room.
function savanna(){
 const c=canvas(1024,512);
 gradient(c,0,0,1024,512,'#923e2c','#ffbe4a');
 c.fillStyle='#ffe1a1';c.beginPath();c.arc(635,210,123,0,2*pi);c.fill();
 for(let k=0;k<4;k++){
   c.fillStyle=['#98472f','#99402d','#754131','#482d29'][k];c.beginPath();c.moveTo(0,512);
   for(let x=0;x<=1024;x+=4)c.lineTo(x,272+k*45+Math.cos(k*3+x*.008)*28+Math.sin(x*.04)*5);
   c.lineTo(1024,512);c.fill();
 }
 c.strokeStyle=c.fillStyle='#2b2421';
 for(let i=0;i<10;i++){
   const x=329+Math.sin(i*2.39)*177,y=215+Math.sin(i)*22;
   c.lineWidth=8;c.beginPath();c.moveTo(342,445);c.lineTo(328,281);c.lineTo(x,y);c.stroke();
   c.beginPath();c.ellipse(x,y,79,24,.06,0,pi*2);c.fill();
 }
 return c;
}

export function lounge(){
 const {box,cyl,ball,place,plant,art,done,rand,choose}=studio('Tatu City • lounge');
 const cushion=(...args)=>place('cushion',...args);
 box(0,-.117,.2,11,.224,11.6,teak,'wood');
 for(let i=0;i<28;i++)box(-5.19+i*.385,-.002,.2,.378,.016,11.5,
   choose([0x9a5d38,0x7e4d33,0x915831]),'wood');
 box(0,2.125,-5.07,10.93,4.3,.27,0xbcb19c,'stone');
 for(const s of [-1,1])box(s*5.45,2.1,.16,.24,4.25,10.67,0xd4c6b2,'stone');
 // Open ceiling keeps the room lit from the scene's sky.
 box(0,4.02,-4.62,10.9,.24,.73,chalk);
 box(0,3.931,-4.21,10.83,.062,.064,0xffc779,'glow');
 for(let j=-8;j<=8;j++)box(j*.319,1.975,-4.881,.272,3.931,.094,j%2?oak:teak,'wood');
 box(0,2.265,-4.774,3.59,1.94,.122,iron);
 box(0,2.265,-4.692,3.515,1.886,.051,0xdec7a4);
 art(savanna(),0,2.265,-4.643,3.339,1.67);
 for(const s of [-1,1]){
   const x=s*3.873;
   box(x,1.61,-4.681,2.187,3.24,.515,0x352722,'wood');
   for(let j=0;j<5;j++){
     const y=.299+j*.652;
     box(x,y,-4.371,2.14,.069,.553,oak,'wood');
     box(x,y+.057,-4.149,2.037,.029,.028,0xffc779,'glow');
     for(let k=0;k<11;k++){
       const h=.263+.218*rand();
       box(x+(k-5)*.151,y+.03+h*.5,-4.364,.138,h,.22,
         choose([0xa97746,0x42605d,0x673c29,0x37454a,0x78362a,0xa28e76]),'wood');
       box(x+(k-5)*.151,y+h,-4.25,.121,.019,.019,bronze);
     }
   }
   plant(s*4.43,.017,-2.37,1.86);
   box(s*2.44,.457,-2.852,.683,.085,.648,teak,'wood');
   cyl(s*2.44,.26,-2.852,.126,.53,.126,iron,'metal');
   cyl(s*2.44,.907,-2.852,.042,.821,.042,bronze,'metal');
   place('pot',s*2.44,1.27,-2.852,.534,.473,.534,0xd3b990,'glow',0,pi);
 }
 box(0,.032,-1.16,5.22,.033,3.48,0x33464a,'stone');
 for(const s of [-1,1]){
   box(s*2.45,.055,-1.16,.059,.011,3.31,0xc7a076);
   box(0,.055,-1.16+1.61*s,4.95,.011,.077,0xc7a076);
   for(let k=0;k<24;k++)box(s*2.32,.052,-2.67+k*.13,.148,.01,.057,0xccab82,'plaster',k%2?.61:-.61);
 }
 box(0,.261,-2.648,3.91,.254,1.091,0x452719,'wood');
 for(let i=-1;i<=1;i++){
   cushion(i*1.156,.493,-2.547,1.158,.313,1.015,0xb07547);
   cushion(i*1.16,.873,-3.021,1.16,.933,.339,0xa7653c,'plaster',0,0,-.177);
 }
 for(const s of [-1,1]){
   cushion(s*1.85,.62,-2.64,.32,.699,1.211,0x934c29);
   cushion(s*1.38,.921,-2.68,.574,.594,.227,s<0?0x15494b:0xdcba7d,'stone',s*.18,s*.28,-.23);
 }
 cyl(0,.54,-.85,2.196,.142,1.143,0x754528,'wood');
 for(const s of [-1,1])cyl(.691*s,.312,-.85,.16,.441,.52,iron,'metal');
 for(let j=0;j<3;j++)box(.387,.649+j*.066,-.862,.59,.065,.416,[0xa4a897,0x483730,0xab692d][j],'stone',j*.115);
 plant(-.477,.621,-.794,.388);
 return done();
}
