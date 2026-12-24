// A real KQ trip, without changing the game state or advancing the clock.
// An independent analyser observes the browser's final mix. It never records,
// exports or prints audio. Buffer names and mix levels identify both loops.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';

export function observeFlightAudio(){
 // Connect a read-only game reference after the page has loaded so a sound
 // can be dated at the exact source.start call, even with slow rendering.
 let readArea=()=>null;
 window.observeTrip=g=>{readArea=()=>g.area;};
 const wheels=[],sensors=new WeakMap();
 function meter(gain,size){
  const analyser=gain.context.createAnalyser();
  analyser.fftSize=size;
  const data=new Float32Array(analyser.fftSize);
  connect.call(gain,analyser);
  return ()=>{
   analyser.getFloatTimeDomainData(data);
   return data.some(s=>Math.abs(s)>.0003);
  };
 }
 const bytes=new WeakMap(),buffers=new WeakMap(),gains=new WeakMap();
 const decoded=new Set(),playing=new Set();
 const read=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData;
 const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 let tap,ctx,samples,previous,changed=0;
 Response.prototype.arrayBuffer=function(...args){
  const promise=read.apply(this,args);
  const name=new URL(this.url,location.href).pathname.match(/\/(jet|cabin|wheels)\.wav$/)?.[1];
  if(name)promise.then(data=>bytes.set(data,name),()=>{});
  return promise;
 };
 BaseAudioContext.prototype.decodeAudioData=function(data,...args){
  const name=bytes.get(data),promise=decode.call(this,data,...args);
  if(name)promise.then(buffer=>{
   if(buffer.duration>0){buffers.set(buffer,name);decoded.add(name);}
  },()=>{});
  return promise;
 };
 AudioNode.prototype.connect=function(target,...args){
  const out=connect.call(this,target,...args);
  if(this instanceof AudioBufferSourceNode&&target instanceof GainNode)gains.set(this,target);
  if(target===this.context.destination){
   if(!tap){
    ctx=this.context;
    tap=ctx.createAnalyser();
    tap.fftSize=4096;
    samples=new Float32Array(tap.fftSize);
   }
   // Keep the original destination path. The extra tap has no output.
   connect.call(this,tap,args[0]||0);
  }
  return out;
 };
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args);
  const name=buffers.get(this.buffer),gain=gains.get(this);
  if(name==='wheels'&&!this.loop){
   const a=readArea();
   const shot={at:a?.t,phase:a?.phase,to:a?.to?.name,heard:false};
   wheels.push(shot);
   if(gain){
    // A per-effect meter separates the short tire sound from the jet bed.
    // Poll independently of video frames, then retain only an audible flag.
    const active=meter(gain,32768);
    const check=()=>{
     if(!shot.heard&&active()){
      tap.getFloatTimeDomainData(samples);
      shot.heard=ctx.state==='running'&&samples.some(s=>Math.abs(s)>.0003);
     }
    };
    const timer=setInterval(check,35);
    this.addEventListener('ended',()=>{check();clearInterval(timer);},{once:true});
   }
  }
  if(this.loop&&name){
   if(name==='jet'&&gain)sensors.set(this,meter(gain,4096));
   playing.add(this);
   this.addEventListener('ended',()=>playing.delete(this),{once:true});
  }
  return result;
 };
 function state(){
  const running=ctx?.state==='running';
  let audible=false,quiet=false;
  if(running){
   tap.getFloatTimeDomainData(samples);
   const sound=samples.some(s=>Math.abs(s)>.0003);
   if(previous!==sound){previous=sound;changed=ctx.currentTime;}
   if(ctx.currentTime-changed>.25){audible=sound;quiet=!sound;}
  }
  const level={jet:0,cabin:0};
  let jetSignal=false;
  for(const source of playing){
   const name=buffers.get(source.buffer);
   if(name==='jet'&&sensors.get(source)?.())jetSignal=true;
   level[name]=Math.max(level[name],gains.get(source)?.gain.value||0);
  }
  return {running,audible,quiet,jetSignal,wheels,decoded:decoded.size===3,loops:playing.size,
   cabin:level.cabin>.1&&level.cabin>level.jet,
   exterior:level.jet>.1&&level.jet>level.cabin};
 }
 window.flightAudio=state;
 setInterval(state,50);
}
export async function verifyTouchdown(page,index,to,expected){
 const shots=await page.evaluate(()=>window.flightAudio().wheels);
 assert.equal(shots.length,index+1,'Expected one tire sound per touchdown');
 const shot=shots[index];
 assert.equal(shot.to,to);
 assert.equal(shot.phase,'flight');
 assert.ok(Math.abs(shot.at-expected)<.25,'Touchdown at '+shot.at+'s, expected '+expected+'s');
 assert.ok(shot.heard,'Both the wheels effect and final mix should be audible');
 console.log('PASS  '+to+' touchdown sound verified at '+shot.at.toFixed(2)+'s');
}

async function runDomestic(){
 const url=process.env.GAME_URL||'http://127.0.0.1:8123/';
 const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
  headless:true,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
        '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
 });
 const issues=[];
 const pass=name=>console.log('PASS  '+name);
 let page,game,stage='Start Chrome';

 async function until(name,predicate,timeout=120000){
  stage=name;
  const handle=await page.waitForFunction(predicate,game,{timeout,polling:'raf'});
  await handle.dispose();
  pass(name);
 }
 async function capture(file){
  stage='Capture '+file;
  const image=await page.screenshot({path:file,type:'jpeg',quality:85,timeout:30000});
  assert.ok(image.length>3500,'Unexpectedly empty frame');
  pass(file+' '+image.length+' bytes');
 }
 try{
  page=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:1});
  page.setDefaultTimeout(30000);
  await page.addInitScript(observeFlightAudio);
  page.on('pageerror',e=>issues.push(e.message));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,320));});
  page.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url());});
  stage='Load game';
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
  assert.equal(response?.ok(),true);
  await page.waitForSelector('body[data-ready=yes]',{timeout:60000});
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  game=await page.evaluateHandle(async()=>{
   const script=document.querySelector('script[type=module][src*="main.js"]');
   return (await import(script.src)).game;
  });
  await game.evaluate(g=>window.observeTrip(g));
  stage='Choose Kenya Airways to Mombasa';
  await page.click('#explore');
  await page.click('#airTab');
  await page.selectOption('#carrier','KQ');
  await page.selectOption('#flightPlace','Mombasa');
  await page.click('#toGate');
  await until('KQ gate ready with jet, cabin and landing audio decoded',g=>
   g.area?.kind==='airport'&&g.area.phase==='gate'&&g.area.carrier==='KQ'&&
   g.area.place.name==='Nairobi'&&g.area.to.name==='Mombasa'&&
   document.querySelector('#sound').dataset.state==='ready'&&window.flightAudio().decoded,45000);
  await page.keyboard.press('e');
  await until('E starts boarding',g=>g.area?.phase==='boarding',30000);
  await until('Takeoff has audible exterior engine sound',g=>{
   const m=window.flightAudio();
   return g.area?.phase==='flight'&&g.area.t>=4.4&&g.area.t<6&&
    document.body.dataset.trip==='special'&&m.audible&&m.exterior&&m.jetSignal;
  });
  await capture('takeoff.jpg');
  await until('The cabin view has audible interior sound',g=>{
   const m=window.flightAudio();
   return g.area?.phase==='flight'&&g.area.t>=7.3&&g.area.t<9.5&&
    document.body.dataset.trip==='cabin'&&m.audible&&m.cabin;
  });
  await capture('cabin.jpg');
  await until('Still in the cabin for the drink animation',g=>
   g.area?.phase==='flight'&&g.area.t>=10.1&&g.area.t<11.5&&document.body.dataset.trip==='cabin');
  await capture('sip.jpg');
  await page.keyboard.press('m');
  await until('M silences the output inside the plane',g=>
   g.area?.phase==='flight'&&document.body.dataset.trip==='cabin'&&
   document.querySelector('#sound').dataset.state==='muted'&&window.flightAudio().quiet,20000);
  await page.keyboard.press('m');
  await until('M restores the cabin sound',g=>{
   const m=window.flightAudio();
   return g.area?.phase==='flight'&&document.body.dataset.trip==='cabin'&&
    document.querySelector('#sound').dataset.state==='ready'&&m.audible&&m.cabin;
  },20000);
  await until('Exterior engine sound returns for the approach',g=>{
   const m=window.flightAudio();
   return g.area?.phase==='flight'&&g.area.t>=15.3&&
    document.body.dataset.trip==='special'&&m.audible&&m.exterior&&m.jetSignal;
  });
  await until('Wheels and final output are audible at touchdown',g=>{
   const m=window.flightAudio();
   return g.area?.phase==='flight'&&g.area.t>=17.3&&g.area.t<19.7&&
    m.audible&&m.wheels[0]?.heard;
  },45000);
  await capture('landing.jpg');
  await until('KQ lands at Mombasa',g=>g.area?.phase==='landed'&&g.area.to.name==='Mombasa');
  await until('Disembarked on foot in Mombasa and airplane loops stopped',g=>
   g.area?.kind==='town'&&g.area.place.name==='Mombasa'&&g.status==='playing'&&
   !g.riding&&window.flightAudio().loops===0);
  await verifyTouchdown(page,0,'Mombasa',17.2);
  assert.deepEqual(issues,[],'Flight browser errors');
  pass('KQ flight completed without browser errors');
 }catch(error){
  console.error('FAILED during '+stage,error,issues);
  if(page&&!page.isClosed()){
   console.error(await page.evaluate(()=>document.body.innerText.slice(0,720)).catch(()=>null));
   if(game)console.error(await game.evaluate(g=>({
    status:g.status,area:g.area?.kind,phase:g.area?.phase,elapsed:g.area?.t,
    place:g.area?.place?.name,view:document.body.dataset.trip,
    audio:window.flightAudio?.(),sound:document.querySelector('#sound')?.dataset.state
   })).catch(()=>null));
  }
  throw error;
 }finally{await browser.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await runDomestic();
