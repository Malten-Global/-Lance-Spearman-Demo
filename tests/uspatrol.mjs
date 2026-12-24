// Fly from the JFK dispatch board to Baltimore, intervene, and make a handover.
// Playwright provides all inputs. Read-only observers verify the game and audio.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {observeFlightAudio,verifyTouchdown} from './flight.mjs';

function observeSidearmAudio(){
 // Resolve the original WAV names at decode time. Meter each relevant effect
 // after its volume control and at the final output, even between video frames.
 const files=new WeakMap(),clips=new WeakMap(),gains=new WeakMap();
 const read=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData;
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 const heard=[];
 let output,hero;
 window.observeOfficer=g=>{hero=()=>g.hero;};
 window.patrolAudio=()=>heard;
 function meter(node){
  const analyser=node.context.createAnalyser();
  analyser.fftSize=32768;
  const data=new Float32Array(analyser.fftSize);
  connect.call(node,analyser);
  return ()=>{
   analyser.getFloatTimeDomainData(data);
   return data.some(v=>Math.abs(v)>.0003);
  };
 }
 Response.prototype.arrayBuffer=function(...args){
  const promise=read.apply(this,args);
  const name=this.url.match(/\/(sidearm|reload)\.wav(?:\?|$)/)?.[1];
  if(name)promise.then(data=>files.set(data,name),()=>{});
  return promise;
 };
 BaseAudioContext.prototype.decodeAudioData=function(data,...args){
  const name=files.get(data),promise=decode.call(this,data,...args);
  if(name)promise.then(clip=>clips.set(clip,name),()=>{});
  return promise;
 };
 AudioNode.prototype.connect=function(target,...args){
  const result=connect.call(this,target,...args);
  if(this instanceof AudioBufferSourceNode&&target instanceof GainNode)gains.set(this,target);
  if(target===this.context.destination&&!output)output=meter(this);
  return result;
 };
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args);
  const name=clips.get(this.buffer),gain=gains.get(this);
  if(name&&gain&&!this.loop){
   const p=hero?.(),level=meter(gain);
   const entry={name,officer:!!(p?.shot||p?.reload),ammo:p?.ammo,heard:false};
   heard.push(entry);
   const check=()=>{
    if(!entry.heard&&this.context.state==='running'&&level()&&output?.())entry.heard=true;
   };
   const timer=setInterval(check,35);
   this.addEventListener('ended',()=>{check();clearInterval(timer);},{once:true});
  }
  return result;
 };
}

const url=process.env.GAME_URL||'http://127.0.0.1:8123/';
const browser=await chromium.launch({
 executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,
 args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
       '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
});
const pass=name=>console.log('PASS  '+name);
const issues=[];
let page,game,stage='Load title screen';
async function until(name,predicate,timeout=120000){
 stage=name;
 const h=await page.waitForFunction(predicate,game,{timeout,polling:'raf'});
 await h.dispose();
 pass(name);
}
async function capture(file){
 stage='Capture '+file;
 const bytes=await page.screenshot({path:file,type:'jpeg',quality:85,timeout:60000});
 assert.ok(bytes.length>3500,'Unexpectedly empty frame');
 pass(file+' '+bytes.length+' bytes');
}
async function approach(name,predicate){
 await page.keyboard.down('w');
 try{await until(name,predicate);}
 finally{await page.keyboard.up('w');}
}

try{
 page=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:1});
 page.setDefaultTimeout(60000);
 await page.addInitScript(observeFlightAudio);
 await page.addInitScript(observeSidearmAudio);
 page.on('pageerror',e=>issues.push(e.message));
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,320));});
 page.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url());});
 const response=await page.goto(url,{waitUntil:'domcontentloaded'});
 assert.equal(response?.ok(),true);
 await page.waitForSelector('body[data-ready=yes]',{timeout:90000});
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 game=await page.evaluateHandle(async()=>{
  const script=document.querySelector('script[type=module][src*="main.js"]');
  return (await import(script.src)).game;
 });
 await game.evaluate(g=>{window.observeTrip(g);window.observeOfficer(g);});
 stage='Open the U.S. jobs board';
 await page.click('#usQuick');
 await page.waitForSelector('#usAccept',{state:'visible'});
 await capture('usboard.jpg');
 await page.click('#usAccept');
 await until('Baltimore job opens at JFK with the Delta aircraft and decoded audio',g=>
  g.status==='playing'&&g.area?.kind==='airport'&&g.area.phase==='gate'&&
  g.area.place.code==='JFK'&&g.area.to.name==='Baltimore'&&g.area.carrier==='Delta'&&
  !g.hero.armed&&document.querySelector('#sound').dataset.state==='ready'&&window.flightAudio().decoded);
 await capture('usgate.jpg');
 await page.keyboard.press('e');
 await until('E boards the Delta flight',g=>g.area?.phase==='boarding');
 await until('Audible Delta takeoff from New York',g=>{
  const m=window.flightAudio();
  return g.area?.phase==='flight'&&g.area.t>=4.5&&g.area.t<6&&m.exterior&&m.jetSignal&&m.audible;
 },240000);
 await capture('delta.jpg');
 await until('Delta cabin ambience is audible',g=>{
  const m=window.flightAudio();
  return g.area?.phase==='flight'&&g.area.t>=7&&document.body.dataset.trip==='cabin'&&m.cabin&&m.audible;
 });
 await until('Delta engine audible on approach to Baltimore',g=>{
  const m=window.flightAudio();
  return g.area?.phase==='flight'&&g.area.t>=15&&g.area.t<20&&m.exterior&&m.jetSignal&&m.audible;
 },240000);
 await until('Baltimore street scene with a witness, armed attacker and licensed sidearm',g=>{
  const suspect=g.guards[0];
  return g.area?.kind==='town'&&g.area.us===true&&g.area.place.name==='Baltimore'&&
   g.hero.armed&&g.hero.ammo===8&&g.hero.hp===100&&!g.riding&&
   suspect?.armed&&suspect.victim&&suspect.hp===4&&suspect.mode==='assault'&&!window.flightAudio().loops;
 },240000);
 await verifyTouchdown(page,0,'Baltimore',17.2);
 await capture('baltimore.jpg');
 await approach('Approach the suspect on foot and see the attack warning',g=>{
  const v=g.guards[0];
  return v.mode==='aim'&&Math.hypot(g.hero.x-v.x,g.hero.z-v.z)<=11;
 });
 await capture('armed.jpg');
 // On slow renderers the frame grabbed above can end close to a hit. Allow
 // the actual reaction to finish before pressing U, without changing time.
 await until('Suspect in range for a clear shot',g=>{
  const v=g.guards[0];
  return g.hero.hp>0&&g.hero.mode!=='hurt'&&g.sidearmTarget()===v&&
   (v.mode!=='aim'||v.duration-v.t>.35);
 });
 await page.keyboard.press('u');
 await until('U disarms the suspect with one round',g=>{
  const v=g.guards[0];
  return g.hero.ammo===7&&!g.hero.cd&&!v.armed&&v.disarmed&&v.hp===2;
 },60000);
 await page.keyboard.press('u');
 await until('Second shot subdues suspect and leaves six rounds',g=>
  g.hero.ammo===6&&g.hero.hp>0&&!g.hero.cd&&g.guards[0].hp===0&&g.guards[0].mode==='down',60000);
 await until('Both sidearm shots reached the audio output',()=>
  [7,6].every(n=>window.patrolAudio().some(s=>s.name==='sidearm'&&s.officer&&s.ammo===n&&s.heard)),20000);
 await page.keyboard.press('i');
 await until('I starts the reload',g=>g.hero.ammo===6&&g.hero.reload>0,30000);
 await until('Reload restores the magazine and produces audible output',g=>
  !g.hero.reload&&g.hero.ammo===8&&window.patrolAudio().some(s=>s.name==='reload'&&s.heard),90000);
 await approach('Move into police handover range',g=>{
  const v=g.guards[0];
  return Math.hypot(g.hero.x-v.x,g.hero.z-v.z)<2.9&&g.sight(g.hero,v);
 });
 await capture('custody.jpg');
 await page.keyboard.press('e');
 await until('Baltimore handover credits KSh 45,000 and opens the Delta return gate',g=>
  g.status==='playing'&&g.area?.kind==='airport'&&g.area.phase==='gate'&&g.area.usReturn===true&&
  g.area.place.name==='Baltimore'&&g.area.to.code==='JFK'&&g.area.carrier==='Delta'&&
  !g.hero.armed&&document.querySelector('#chapter').innerText.includes('69,000'));
 assert.deepEqual(issues,[],'Baltimore browser errors');
 pass('Delta flight, Baltimore patrol and police handover passed without browser errors');
}catch(error){
 console.error('FAILED during '+stage,error,issues);
 if(page&&!page.isClosed()){
  console.error(await page.evaluate(()=>document.body.innerText.slice(0,960)).catch(()=>null));
  if(game)console.error(await game.evaluate(g=>{
   const v=g.guards[0],p=g.hero;
   return {status:g.status,time:g.time,place:g.area?.place?.name,to:g.area?.to?.name,
    carrier:g.area?.carrier,phase:g.area?.phase,elapsed:g.area?.t,us:g.area?.us,return:g.area?.usReturn,
    hero:p&&[p.x,p.z,p.mode,p.hp,p.armed,p.ammo,p.cd,p.reload],
    guard:v&&[v.x,v.z,v.mode,v.hp,v.armed,v.disarmed,!!v.victim],
    view:document.body.dataset.trip,flight:window.flightAudio?.(),patrol:window.patrolAudio?.()};
  }).catch(()=>null));
 }
 throw error;
}finally{await browser.close();}
