// Play through the public #home entry without changing game state or game time.
import assert from 'node:assert/strict';
import {run} from './v056-browser.mjs';

// Meter the gain of each named clip and the final output in parallel. Nothing is
// injected into the audible signal. Downloading or starting a silent clip fails.
function monitorHome(){
 const payloads=new WeakMap(),clips=new WeakMap(),gains=new WeakMap();
 const read=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData;
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 const live=new Set(),heard=new Set();
 let master;
 function meter(node){
  const analyser=node.context.createAnalyser();
  analyser.fftSize=16384;
  const data=new Float32Array(analyser.fftSize);
  connect.call(node,analyser);
  return ()=>{
   if(node.context.state!=='running')return false;
   analyser.getFloatTimeDomainData(data);
   return data.some(sample=>Math.abs(sample)>.0002);
  };
 }
 Response.prototype.arrayBuffer=function(...args){
  const result=read.apply(this,args);
  const name=this.url.match(/\/(garden|steps|splash|linen|night|ice)\.wav(?:\?|$)/)?.[1];
  if(name)result.then(data=>payloads.set(data,name),()=>{});
  return result;
 };
 BaseAudioContext.prototype.decodeAudioData=function(data,...args){
  const result=decode.call(this,data,...args),name=payloads.get(data);
  if(name)result.then(buf=>clips.set(buf,name),()=>{});
  return result;
 };
 AudioNode.prototype.connect=function(target,...args){
  const result=connect.call(this,target,...args);
  if(this instanceof AudioBufferSourceNode&&target instanceof GainNode)gains.set(this,target);
  if(target===this.context.destination&&!master)master=meter(this);
  return result;
 };
 AudioBufferSourceNode.prototype.start=function(...args){
  const name=clips.get(this.buffer),gain=gains.get(this);
  if(name&&gain){
   const clip={name,audible:meter(gain)};
   live.add(clip);
   this.addEventListener('ended',()=>{sample();live.delete(clip);},{once:true});
  }
  return start.apply(this,args);
 };
 function sample(){
  const audible=!!master?.();
  const now=[];
  if(audible)for(const clip of live){
   if(clip.audible()){heard.add(clip.name);now.push(clip.name);}
  }
  return {audible,now,heard:[...heard]};
 }
 // Short footsteps may start and finish between two rendered frames.
 setInterval(sample,40);
 window.homeAudio=sample;
}

await run('home',async({open,until,picture})=>{
 const {page,game,click}=await open(false,monitorHome);
 async function hold(key,work){
  await page.keyboard.down(key);
  try{await work();}finally{await page.keyboard.up(key);}
 }
 await click('#homeStart');
 await until('Home starts in the lounge with audible garden sounds',g=>
  g.status==='playing'&&g.area?.kind==='lounge'&&g.area.living&&g.area.room==='lounge'&&
  g.area.activity==='walk'&&window.homeAudio().now.includes('garden'));
 await page.keyboard.press('m');
 await until('Mute silences the home audio output',()=>
  document.querySelector('#sound').dataset.state==='muted'&&!window.homeAudio().audible,30000);
 await click('#sound');
 await until('Sound button restores non-silent garden audio',()=>
  document.querySelector('#sound').dataset.state==='ready'&&window.homeAudio().now.includes('garden'),60000);
 await hold('w',async()=>{
  await until('Walk through lounge with audible footsteps',g=>
   g.hero.z<2&&g.area.room==='lounge'&&window.homeAudio().heard.includes('steps'),60000);
  await picture('homewalk');
 });
 await click('#house-suite');await click('#changeClothes');
 await until('Wardrobe opens in bedroom',g=>g.area.room==='suite'&&g.area.activity==='wardrobe');
 await picture('wardrobe');
 await click('#wear-casual');
 await until('Linen outfit selected with clothing sound',g=>
  g.area.activity==='walk'&&g.area.outfit==='casual'&&window.homeAudio().heard.includes('linen'),60000);
 await picture('casual');
 await click('#homeAct');
 await until('Sleep in bedroom with night ambience',g=>g.area.activity==='sleep'&&window.homeAudio().now.includes('night'));
 await picture('sleep');
 await click('#homeAct');
 await until('Waking up restores the chosen outfit',g=>g.area.activity==='walk'&&g.area.outfit==='casual');
 await click('#house-pool');await click('#homeAct');
 await until('Swim starts with audible splashes',g=>g.area.room==='pool'&&g.area.activity==='swim'&&
  window.homeAudio().heard.includes('splash'));
 const start=await game.evaluate(g=>g.hero.z);
 await hold('w',async()=>{
  const result=await page.waitForFunction(({g,start})=>g.area.activity==='swim'&&g.hero.z<start-.7,
    {g:game,start},{timeout:60000,polling:'raf'});
  await result.dispose();
  console.log('PASS  Swim forward under keyboard control');
  await picture('swim');
 });
 await click('#homeAct');
 await until('Pool exit restores the chosen outfit',g=>g.area.activity==='walk'&&g.area.outfit==='casual');
 await click('#house-dinner');await click('#homeAct');
 await until('Steak dinner plays the whisky glass sound',g=>g.area.activity==='dinner'&&window.homeAudio().heard.includes('ice'));
 await click('#homeAct');
 await until('Return to walking after dinner',g=>g.area.activity==='walk');
 await click('#leaveHouse');
 await until('Leave house for the Tatu City driveway',g=>g.area.kind==='home'&&g.area.place.name==='Tatu City');
 assert.deepEqual(await page.evaluate(()=>window.homeAudio().heard.sort()),['garden','ice','linen','night','splash','steps']);

 const phone=await open(true,monitorHome);
 await phone.click('#homeStart');
 await until('Touch starts the house with audible ambience',g=>g.area?.living&&window.homeAudio().now.includes('garden'));
 const joystick=phone.page.locator('#stick');
 await joystick.waitFor({state:'visible'});
 const point=await joystick.evaluate(el=>{
  const b=el.getBoundingClientRect(),x=b.x+b.width*.5,y=b.y+b.height*.21;
  if(!el.contains(document.elementFromPoint(x,y)))throw Error('Home joystick is covered');
  return {x,y,id:1};
 });
 const session=await phone.page.context().newCDPSession(phone.page);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 try{
  await until('Touch joystick moves Lance through the lounge',g=>g.hero.z<2&&g.area.activity==='walk',60000);
 }finally{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await phone.click('#house-pool');await phone.click('#homeAct');
 await until('Touch starts swimming with splash sound',g=>g.area.activity==='swim'&&window.homeAudio().heard.includes('splash'));
 await picture('hometouch');
 await phone.click('#homeAct');await phone.click('#house-suite');
 await phone.click('#changeClothes');await phone.click('#wear-casual');
 await until('Touch changes clothes',g=>g.area.outfit==='casual'&&g.area.activity==='walk');
 await phone.click('#homeAct');
 await until('Touch puts Lance to bed',g=>g.area.activity==='sleep');
 await phone.click('#homeAct');await phone.click('#leaveHouse');
 await until('Touch exits to driveway',g=>g.area.kind==='home');
});
