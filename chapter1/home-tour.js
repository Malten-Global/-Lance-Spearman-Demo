import {lounge} from './residence.js?v=057';
import {createDinner} from './dinner.js?v=056';
import {diningRoom,study,suite,pool} from './tour-rooms.js?v=057';

const stops=[
 // key, navigation, title, time, scenery, eye, aim, horizontal dolly
 ['lounge','Lounge','The lounge',5.8,lounge,[.5,1.54,4.43],[-.33,1.1,-1.55],1.2],
 ['dinner','Dinner','Steak & whisky',12,diningRoom],
 ['study','Study','The study',6,study,[-.55,1.72,3.17],[0,1.38,-1.82],-1.38],
 ['suite','Suite','Main suite',6,suite,[.89,1.54,3.38],[0,1.18,-1.75],1.58],
 ['pool','Pool','Pool terrace',7,pool,[-1.47,1.99,4.72],[0,.96,-4.72],-2.66]
];
const count=stops.length;
const node=(tag,id,text,parent)=>{
 const el=document.createElement(tag);
 el.id=id;if(text)el.textContent=text;
 parent.append(el);return el;
};
const button=(id,label,parent,action)=>{
 const b=node('button',id,label,parent);b.type='button';b.onclick=action;return b;
};

export function createTour({add,hero,camera,game,leave,play}){
 const area=game.area,rooms=[];
 let index=0,elapsed=0,dinner=null;
 area.guided=true;
 const panel=node('section','homeTour','',document.body);
 panel.setAttribute('aria-label','Tour of Lance’s home');
 const back=button('tourLeave','←  Driveway',panel,leave);
 back.title='Exit to the driveway (E)';
 button('tourWalk','Walk around',panel,play);
 const deck=node('div','tourDeck','',panel);
 const labels=node('div','tourHeading','',deck);
 const number=node('div','tourIndex','',labels);
 const title=node('h2','tourTitle','',labels);title.setAttribute('aria-live','polite');
 const auto=button('tourAuto','',deck,()=>{
  area.guided=!area.guided;
  if(area.guided)elapsed=0;
  hud();
 });
 const nav=node('nav','tourNav','',deck);nav.setAttribute('aria-label','Rooms');
 const prev=button('tourPrev','',nav,()=>next(-1));
 const tabs=stops.map(([key,label],i)=>button('tour-'+key,label,nav,()=>show(i,false)));
 const forward=button('tourNext','',nav,()=>next(1));
 for(const [b,label] of [[prev,'Previous room (←)'],[forward,'Next room (→)']]){
  b.title=label;b.setAttribute('aria-label',label);
 }
 const progress=node('i','tourProgress','',deck);
 function show(i,auto){
  // Build rooms on first visit, sharing the travel system's disposal path.
  if(rooms[index])rooms[index].visible=false;
  index=(i+count)%count;elapsed=0;
  const [key,,name,,make]=stops[index];
  Object.assign(area,{guided:auto,room:key,roomTime:0});
  if(!rooms[index]){
   const scene=rooms[index]=make();
   if(key==='dinner'){
    dinner=createDinner({hero,camera,game});scene.add(dinner.root);
   }
   add(scene);
  }
  rooms[index].visible=true;
  panel.dataset.room=key;
  number.textContent='Tatu City   /   0'+(index+1)+' of 0'+count;
  title.textContent=name;
  tabs.forEach((tab,n)=>tab.setAttribute('aria-current',n===index?'step':'false'));
  hud();
 }
 function next(step=1){show(index+step,false);}
 function hud(){
  const active=area.guided;
  if(active!==auto.active){
   auto.textContent=active?'Stop tour':'Play tour';
   auto.active=active;auto.setAttribute('aria-pressed',String(active));
   progress.hidden=!active;
  }
  if(progress.style&&active)progress.style.transform='scaleX('+Math.min(1,elapsed/stops[index][3])+')';
 }
 function draw(dt){
  elapsed+=dt;
  if(area.guided&&elapsed>=stops[index][3])show(index+1,true);
  area.roomTime=elapsed;
  const [key,,,duration,,eye,aim,travel]=stops[index];
  if(key==='dinner'){
   dinner.draw(elapsed);
   return;
  }
  // Ease from one end of the camera rail to the other. In manual mode the
  // camera settles and stays at the chosen room for as long as desired.
  const u=.5-.5*Math.cos(Math.PI*Math.min(1,elapsed/duration));
  const narrow=Math.min(1,Math.max(0,(1.16-camera.aspect)/.72));
  hero.root.visible=key==='lounge';
  hero.root.position.set(-1.43+.63*narrow,.05,.12);hero.root.rotation.set(0,Math.PI+.37,0);
  hero.pose('portrait',0,game.time,0);
  camera.position.set((eye[0]-travel*u)*(1-narrow*.72),eye[1]+.085*u,eye[2]-.48*u+1.03*narrow);
  camera.lookAt(...aim);
  camera.fov=(key==='pool'?49:47)+narrow*19;
  camera.updateProjectionMatrix();
  rooms[index].userData.shimmer?.(elapsed);
 }
 function dispose(){
  panel.remove?.();hero.root.visible=true;
  hero.pose('idle',0,game.time,0);
 }
 show(0,true);
 return {draw,dispose,hud,next};
}
