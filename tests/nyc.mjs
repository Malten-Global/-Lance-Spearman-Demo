// Follow the Inspector General's assignment from the jobs board to New York.
// The browser drives the game clock. Only the public UI controls the player.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {observeFlightAudio,verifyTouchdown} from './flight.mjs';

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
async function until(name,predicate,timeout=180000){
 stage=name;
 const result=await page.waitForFunction(predicate,game,{timeout,polling:'raf'});
 await result.dispose();
 pass(name);
}
async function capture(file){
 stage='Capture '+file;
 const image=await page.screenshot({path:file,type:'jpeg',quality:84,timeout:30000});
 assert.ok(image.length>3500,'Unexpectedly empty frame');
 pass(file+' '+image.length+' bytes');
}
try{
 stage='Open the title screen';
 page=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:1});
 page.setDefaultTimeout(30000);
 await page.addInitScript(observeFlightAudio);
 page.on('pageerror',e=>issues.push(e.message));
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,320));});
 page.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url());});
 const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
 assert.equal(response?.ok(),true);
 await page.waitForSelector('body[data-ready=yes]',{timeout:60000});
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 game=await page.evaluateHandle(async()=>{
  const script=document.querySelector('script[type=module][src*="main.js"]');
  return (await import(script.src)).game;
 });
 await game.evaluate(g=>window.observeTrip(g));
 stage='Accept the New York assignment';
 await page.click('#explore');
 await page.click('#jobsTab');
 await page.click('#nyCase');
 await until('Assignment takes Spear to the KQ gate in Nairobi for New York',g=>
  g.status==='playing'&&g.area?.kind==='airport'&&g.area.phase==='gate'&&
  g.area.place.code==='NBO'&&g.area.to.name==='New York'&&g.area.carrier==='KQ'&&window.flightAudio().decoded,45000);
 await page.keyboard.press('e');
 await until('E boards the aircraft',g=>g.area?.phase==='boarding',30000);
 await until('Audible jet engine on the New York takeoff',g=>{
  const m=window.flightAudio();
  return g.area?.phase==='flight'&&g.area.t>=5.2&&g.area.t<6&&m.jetSignal&&m.exterior&&m.audible;
 });
 await capture('longhaul.jpg');
 await until('The international flight continues past the domestic flight duration',g=>
  g.area?.phase==='flight'&&g.area.t>21&&g.area.t<24&&g.area.to.name==='New York',300000);
 await capture('ocean.jpg');
 await until('Arrived in New York with the assignment target present',g=>
  g.status==='playing'&&g.area?.kind==='town'&&g.area.place.name==='New York'&&
  g.guards[0]?.hp>0,300000);
 await capture('nyc.jpg');
 await verifyTouchdown(page,0,'New York',29.2);
 await page.keyboard.down('w');
 try{
  await until('Approach the target on foot',g=>{
   const target=g.guards[0];
   return target&&Math.hypot(g.hero.x-target.x,g.hero.z-target.z)<2.75;
  },60000);
 }finally{await page.keyboard.up('w');}
 await page.keyboard.press('e');
 await until('Arrest leads to the return gate with Nairobi as the destination',g=>
  g.area?.kind==='airport'&&g.area.phase==='gate'&&
  g.area.place.name==='New York'&&g.area.to.name==='Nairobi',45000);
 await page.keyboard.press('e');
 await until('Board the return flight',g=>g.area?.phase==='boarding',30000);
 await until('The return flight takes off with audible engine output',g=>{
  const m=window.flightAudio();
  return g.area?.phase==='flight'&&g.area.t>=4&&g.area.t<6&&m.jetSignal&&m.audible;
 });
 await until('Crossing back to Kenya with the escort',g=>
  g.area?.phase==='flight'&&g.area.t>19&&g.area.to.name==='Nairobi',300000);
 await until('Return to Nairobi for the police handover',g=>g.area?.phase==='handover',300000);
 await capture('escort.jpg');
 await verifyTouchdown(page,1,'Nairobi',29.2);
 await page.keyboard.press('e');
 await until('Police handover in Nairobi credits the KSh 250,000 reward',g=>
  g.status==='playing'&&g.area?.kind==='town'&&g.area.place.name==='Nairobi'&&
  document.querySelector('#chapter').innerText.includes('274,000'),45000);
 assert.deepEqual(issues,[],'New York browser errors');
 pass('New York assignment and international flight passed without browser errors');
}catch(error){
 console.error('FAILED during '+stage,error,issues);
 if(page&&!page.isClosed()){
  console.error(await page.evaluate(()=>document.body.innerText.slice(0,720)).catch(()=>null));
  if(game)console.error(await game.evaluate(g=>({
   status:g.status,area:g.area?.kind,phase:g.area?.phase,elapsed:g.area?.t,
   place:g.area?.place?.name,to:g.area?.to?.name,carrier:g.area?.carrier,
   view:document.body.dataset.trip,audio:window.flightAudio?.(),target:g.guards?.[0]?.identity,hp:g.guards?.[0]?.hp
  })).catch(()=>null));
 }
 throw error;
}finally{await browser.close();}
