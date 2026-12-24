// Play the world chase through ordinary browser controls. Input, combat and
// timing come from the running game. The audio taps only read sample levels.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

function observePursuitAudio(){
 const payloads=new WeakMap(),clips=new WeakMap(),volumes=new WeakMap(),active=new Map();
 const read=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData;
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 let output,overlap=false,blasts=0;
 function meter(node){
  const analyser=node.context.createAnalyser();
  analyser.fftSize=16384;
  const data=new Float32Array(analyser.fftSize);
  connect.call(node,analyser);
  return ()=>{
   if(node.context.state!=='running')return false;
   analyser.getFloatTimeDomainData(data);
   return data.some(n=>Math.abs(n)>.0003);
  };
 }
 Response.prototype.arrayBuffer=function(...args){
  const result=read.apply(this,args);
  const name=this.url.match(/\/(rotor|sedan|power|blast)\.wav(?:\?|$)/)?.[1];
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
  if(this instanceof AudioBufferSourceNode&&target instanceof GainNode)volumes.set(this,target);
  if(target===this.context.destination&&!output)output=meter(this);
  return result;
 };
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args),name=clips.get(this.buffer),gain=volumes.get(this);
  if(name&&gain){
   active.set(this,{name,audible:meter(gain)});
   this.addEventListener('ended',()=>{window.chaseAudio();active.delete(this);},{once:true});
  }
  return result;
 };
 // Keep evidence of each distinct audible explosion, even on slower renderers.
 window.chaseAudio=()=>{
  const signals=[...active.values()].filter(x=>x.audible());
  const now=signals.map(x=>x.name);
  const mixed=!!output?.();
  if(mixed&&now.includes('rotor')&&now.some(n=>n==='sedan'||n==='power'))overlap=true;
  if(mixed)for(const signal of signals){
   if(signal.name==='blast'&&!signal.heard){signal.heard=true;blasts++;}
  }
  return {now,mixed,overlap,blasts};
 };
 setInterval(window.chaseAudio,45);
}

const browser=await chromium.launch({
 executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
 headless:true,
 args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
       '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
});
let page,game,stage='Launch pursuit';
const errors=[];
const pass=name=>console.log('PASS  '+name);
async function until(name,check,timeout=120000){
 stage=name;
 const result=await page.waitForFunction(check,game,{timeout,polling:'raf'});
 await result.dispose();
 pass(name);
}
async function picture(name){
 stage='Capture '+name;
 const image=await page.screenshot({path:name+'.jpg',type:'jpeg',quality:84,timeout:60000});
 assert.ok(image.length>3500,'Unexpectedly empty frame');
 pass(name+'.jpg '+image.length+' bytes');
}
async function wreckConvoy(){
 await until('Vehicle phase locks onto the helicopter first',g=>
  g.area.phase==='vehicles'&&g.hero.armed&&g.area.targets.length===5&&
  g.area.locked===g.area.convoy.heli&&!g.hero.cd);
 await picture('airlock');
 const initial=await game.evaluate(g=>({
  hp:g.area.targets.map(v=>v.hp),ammo:g.hero.ammo,volleys:g.area.volleyCount
 }));
 assert.deepEqual(initial.hp,[3,2,2,1,1]);
 assert.equal(initial.ammo,6);
 for(const slot of [1,2,3,4,0]){
  stage='Cycle target '+slot;
  await page.keyboard.press('y');
  const moved=await page.waitForFunction(({g,slot})=>g.area.locked===g.area.targets[slot],
   {g:game,slot},{timeout:30000,polling:'raf'});
  await moved.dispose();
 }
 assert.equal(await game.evaluate(g=>g.hero.ammo),initial.ammo);
 pass('Y cycles through both cars and both bikes and back to the helicopter');
 let rounds=initial.ammo;
 for(const [slot,max] of initial.hp.entries()){
  for(let hp=max;hp>0;hp--){
   stage='Vehicle '+slot+' with '+hp+' hit points';
   const ready=await page.waitForFunction(({g,slot})=>g.area.phase==='vehicles'&&g.hero.armed&&
    g.area.locked===g.area.targets[slot]&&!g.hero.cd&&!g.hero.reload&&g.hero.mode!=='hurt',
    {g:game,slot},{timeout:60000,polling:'raf'});
   await ready.dispose();
   await page.keyboard.press('u');
   rounds--;
   const impact=await page.waitForFunction(({g,slot,hp})=>{
    const v=g.area.targets[slot];
    return v.hp===hp-1&&!!v.destroyed===(hp===1);
   },{g:game,slot,hp},{timeout:30000,polling:'raf'});
   await impact.dispose();
   if(hp===1){
    if(slot===0){
     await until('Destroyed helicopter enters its fall',g=>g.area.targets[0].wreckAge>=.25,30000);
     await picture('falling');
    }else if(slot===1)await picture('blast');
    else if(slot===4)await picture('wrecks');
   }
   assert.equal(await game.evaluate(g=>g.hero.ammo),rounds,'One round per successful U press');
  }
  const name=await game.evaluate((g,index)=>g.area.targets[index].name,slot);
  pass(name+' destroyed in '+max+' hits');
  if(slot===0){
   await until('Reload available after helicopter falls',g=>!g.hero.cd&&g.hero.mode!=='hurt');
   await page.keyboard.press('i');
   await until('I reloads during vehicle engagement',g=>!g.hero.reload&&g.hero.ammo===8);
   rounds=8;
  }
 }
 const end=await game.evaluate(g=>({destroyed:g.area.targets.filter(v=>v.destroyed).length,volleys:g.area.volleyCount}));
 assert.equal(end.destroyed,5);
 assert.ok(end.volleys>initial.volleys,'Enemy vehicles should return fire');
 pass('Vehicle fire continues on the shoulder and targeting advances past wrecks');
 await until('Explosion sound reaches the browser output',()=>window.chaseAudio().blasts>0,30000);
}
try{
 page=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:1});
 page.setDefaultTimeout(60000);
 await page.addInitScript(observePursuitAudio);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
 const response=await page.goto(process.env.GAME_URL||'http://127.0.0.1:8123/',{waitUntil:'domcontentloaded'});
 assert.ok(response?.ok());
 await page.waitForSelector('body[data-ready=yes]',{timeout:90000});
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 game=await page.evaluateHandle(async()=>{
  const entry=document.querySelector('script[type=module][src*="main.js"]').src;
  return (await import(entry)).game;
 });
 stage='Select world chase';
 await page.click('#worldQuick');
 await page.waitForSelector('#startChase');
 await picture('worldboard');
 await page.click('#startChase');
 await until('World chase starts with Lance in the sedan',g=>
  g.status==='playing'&&g.area?.kind==='chase'&&g.area.phase==='drive'&&g.riding?.kind==='sedan'&&!g.hero.armed);
 await picture('pursuit');
 await page.keyboard.down('w');
 try{
  await until('Accelerate along the convoy route',g=>g.riding?.z<=-120&&g.riding.speed>10,360000);
  await picture('convoy');
  await until('Reach the pull-over area without dismounting',g=>g.riding?.z<=-304&&g.area.phase==='drive',360000);
 }finally{await page.keyboard.up('w');}
 const driving=await game.evaluate(g=>({volleys:g.area.volleyCount,health:g.hero.hp,impacts:g.area.impacts,
  shots:g.area.targets.map(v=>v.shots)}));
 assert.deepEqual(driving.shots,[2,1,1,0,0],'Helicopter and both cars must fire on the move');
 assert.ok(driving.volleys>0&&driving.health>0&&driving.health<100-6*driving.impacts,
  'Incoming fire must cause damage beyond the sideswipes');
 pass('Enemy fire during the chase reduces health to '+driving.health);
 stage='Check the helicopter sound';
 const audio=await page.evaluate(()=>window.chaseAudio());
 assert.ok(audio.overlap,'Expected simultaneous rotor, sedan engine and master output');
 pass('Helicopter rotor and sedan engine audible together during pursuit');
 await page.keyboard.press('e');
 await until('E brakes and exits on foot facing two armed bandits',g=>
  g.area?.phase==='shoot'&&!g.riding&&g.hero.armed&&g.hero.ammo===8&&g.guards.filter(v=>v.hp&&v.armed).length===2,180000);
 await picture('standoff');
 for(const n of [1,2]){
  await until('Clear shot at bandit '+n,g=>g.area.phase==='shoot'&&g.hero.hp>0&&!g.hero.cd&&
   !g.hero.reload&&g.hero.mode!=='hurt'&&g.sidearmTarget()?.armed&&
   !g.guards.some(v=>v.hp&&v.mode==='aim'&&v.duration-v.t<.32));
  await page.keyboard.press('u');
  if(n===1){
   await until('One U press stops the first armed bandit',g=>
    g.hero.ammo===7&&g.guards.filter(v=>v.hp&&v.armed).length===1&&g.guards.some(v=>!v.hp));
  }else{
   await until('Second U press stops the remaining armed bandit',g=>
    !g.guards.some(v=>v.hp&&v.armed)&&g.guards.filter(v=>!v.hp).length>=2);
  }
 }
 await wreckConvoy();
 await until('Lance holsters his sidearm as two more bandits approach',g=>
  g.area.phase==='fight'&&!g.hero.armed&&g.guards.filter(v=>v.hp>0).length===2);
 await until('Bandits close the distance on foot',g=>!!g.target(4.25),180000);
 await picture('brawl');
 // Press once per recovery window. Stop when all assailants are down.
 const moves=new Set();
 const totalHP=()=>game.evaluate(g=>g.guards.reduce((sum,v)=>sum+v.hp,0));
 for(let i=0;i<12;i++){
  await until('Ready for melee exchange '+(i+1),g=>g.status!=='playing'||!g.guards.some(v=>v.hp)||
   (!g.hero.cd&&g.hero.mode!=='hurt'&&g.target(2.3)!=null),150000);
  const before=await game.evaluate(g=>({status:g.status,time:g.time,hp:g.guards.reduce((sum,v)=>sum+v.hp,0)}));
  assert.equal(before.status,'playing','Lance must survive the roadside encounter');
  if(!before.hp)break;
  const key=moves.has('j')?'f':'j';
  await page.keyboard.press(key);
  // Confirm a change in opponent health, accounting for an interrupted swing.
  const recovered=await page.waitForFunction(({g,time})=>g.status!=='playing'||
    (g.time>time+.28&&!g.hero.cd),{g:game,time:before.time},{timeout:90000,polling:'raf'});
  await recovered.dispose();
  if(await totalHP()<before.hp){
   moves.add(key);
   pass(key==='j'?'J landed a punch on a bandit':'F landed a kick on a bandit');
  }
 }
 assert.ok(moves.has('j')&&moves.has('f'),'Use both punch and kick');
 await until('J and F finish the fight and unlock handover',g=>
  g.area.phase==='secure'&&g.hero.hp>0&&!g.guards.some(v=>v.hp));
 await page.keyboard.press('e');
 await until('Police handover pays KSh 80,000',g=>
  g.area.phase==='complete'&&document.querySelector('#chapter').innerText.includes('104,000'));
 assert.deepEqual(errors,[],'World chase browser errors');
 pass('World chase completed without browser errors');
}catch(error){
 console.error('FAILED during '+stage,error,errors);
 if(page&&!page.isClosed()){
  console.error(await page.evaluate(()=>document.body.innerText.slice(0,850)).catch(()=>null));
  if(game)console.error(await game.evaluate(g=>({
   status:g.status,phase:g.area?.phase,time:g.time,area:g.area?.kind,
   vehicle:g.riding&&[g.riding.x,g.riding.z,g.riding.speed],
   volleys:g.area?.volleyCount,locked:g.area?.locked?.name,
   targets:g.area?.targets?.map(v=>[v.name,v.hp,v.destroyed,v.wreckAge]),
   hero:g.hero&&[g.hero.x,g.hero.z,g.hero.mode,g.hero.armed,g.hero.ammo,g.hero.hp,g.hero.cd],
   bandits:g.guards?.map(v=>[v.x,v.z,v.mode,v.hp,v.armed]),audio:window.chaseAudio?.()
  })).catch(()=>null));
 }
 throw error;
}finally{await browser.close();}
