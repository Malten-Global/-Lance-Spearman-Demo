// Playable-page checks using Chrome, real button presses and the native clock.
// Game state is read only. Full route timings are covered by the simulation tests.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const url=process.env.GAME_URL||'http://127.0.0.1:8123/';
const browser=await chromium.launch({
 executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',
 headless:true,
 args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
       '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
});
const issues=[];
let page,game,stage='launch';
const report=name=>console.log('PASS  '+name);
const visible=selector=>page.locator(selector).waitFor({state:'visible'});
const key=code=>page.keyboard.press(code);
async function click(selector){
 stage='Click '+selector;
 await page.locator(selector).click();
}
async function until(name,predicate,timeout=24000){
 stage=name;
 const handle=await page.waitForFunction(predicate,game,{timeout,polling:'raf'});
 await handle.dispose();
 report(name);
}
async function open(){
 stage='Open title for a fresh player';
 page=await browser.newPage({viewport:{width:900,height:560},deviceScaleFactor:1});
 page.setDefaultTimeout(20000);
 page.on('pageerror',err=>issues.push(err.message));
 page.on('console',msg=>{if(msg.type()==='error')issues.push(msg.text().slice(0,300));});
 page.on('response',res=>{if(res.status()>=400)issues.push(res.status()+' '+res.url());});
 const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
 assert.equal(res?.ok(),true);
 await page.waitForSelector('body[data-ready=yes]',{timeout:45000});
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 game=await page.evaluateHandle(async()=>{
  const script=document.querySelector('script[type=module][src*="main.js"]');
  return (await import(script.src)).game;
 });
 await click('#explore');
 await visible('#roadsTab');
 report('Travel dashboard opens from title');
}
async function capture(name){
 stage='Capture '+name;
 const frame=await page.screenshot({path:name+'.jpg',type:'jpeg',quality:75,timeout:30000});
 assert.ok(frame.length>3500,'Unexpectedly empty '+name+' frame');
 report(name+'.jpg '+frame.length+' bytes');
}
async function choose(select,value){
 stage='Choose '+value+' on '+select;
 await visible(select);
 await page.locator(select).selectOption({value});
 assert.equal(await page.locator(select).inputValue(),value);
}
async function jobs(){
 await open();
 await click('#jobsTab');
 const hire='.biz-hire[data-driver="d1"]',dispatch='.biz-dispatch[data-driver="d1"]';
 await visible(hire);
 assert.match(await page.locator('.biz-balance').innerText(),/24,000/);
 const board=await page.locator('.biz-board').textContent();
 for(const label of ['Kenya Police','Kito','Nairobi','10,500','Amara Kivuli','Kendi Mavuno','Eldoret','13,500']){
  assert.ok(board.includes(label),'Missing on jobs board '+label);
 }
 assert.match(await page.locator('.biz-list').innerText(),/Asha Wekesa/);
 await click('.biz-more[data-next="contract"]');
 assert.match(await page.locator('.biz-office').innerText(),/Jabali Tendwa/);
 report('Fictional clients, opponents, driver and rotating contracts listed');
 await capture('jobs');
 await click(hire);
 await visible(dispatch);
 await choose('.biz-cargo[data-driver="d1"]','tea');
 await choose('.biz-dest[data-driver="d1"]','Mombasa');
 assert.match(await page.locator('.biz-quote').innerText(),/2,940 profit/);
 await click(dispatch);
 await visible('[data-trip="d1"] progress');
 assert.match(await page.locator('.biz-balance').innerText(),/19,610/);
 report('Driver hired and dispatched with the quoted costs');
 await click('.biz-start[data-job="b1"]');
 await until('Police bounty opens with a rival in Nairobi',g=>
  g.status==='playing'&&g.area?.kind==='town'&&g.area.place?.name==='Nairobi'&&g.guards[0]?.hp>0);
}
async function departByRoad(type,to){
 await click('#roadsTab');
 await choose('#roadPlace',to);
 await click(type==='sedan'?'#byCar':'#byBike');
 await until('Highway opens',g=>g.area?.kind==='road'&&g.status==='playing'&&!!g.riding);
 const [kind,target,z]=await game.evaluate(g=>[g.riding.kind,g.area.to.name,g.riding.z]);
 assert.equal(kind,type);assert.equal(target,to);
 const control=type==='sedan'?'w':'ArrowUp';
 await page.keyboard.down(control);
 try{await until(type+' accelerates towards '+to,g=>g.riding?.speed>1.5);}
 finally{await page.keyboard.up(control);}
 assert.ok((await game.evaluate(g=>g.riding.z))<z);
 if(type==='sedan')await capture('road');
 await page.keyboard.down('Space');
 try{await until(type+' stops',g=>Math.abs(g.riding?.speed)<.01);}
 finally{await page.keyboard.up('Space');}
}
async function transport(){
 await open();
 await click('#roadsTab');
 await visible('#roadPlace');
 const towns=await page.locator('#roadPlace option').evaluateAll(opts=>opts.map(o=>o.value));
 for(const name of ['Tatu City','Eldoret','Mombasa','Nakuru','Kisumu'])assert.ok(towns.includes(name),name);
 report('Named destinations available');
 await capture('atlas');
 await click('#homeVisit');
 await until('Arrive outside residence',g=>g.area?.kind==='home'&&g.status==='playing');
 await capture('home');
 await key('e');
 await until('Enter lounge',g=>g.area?.kind==='lounge');
 await key('e');
 await until('Leave lounge',g=>g.area?.kind==='home');
 await click('#journey');
 await visible('#atlasClose');
 assert.match(await page.locator('#balance').innerText(),/24,000/);
 assert.match((await page.locator('#regionLabel').innerText()).toLowerCase(),/tatu city/);
 report('Tatu City home visit preserves funds');
 await click('#atlasClose');
 await until('Closing dashboard resumes the visit',g=>g.status==='playing'&&g.area?.kind==='home');
 await key('v');
 await until('Enter the 504 outside the house',g=>g.riding?.kind==='sedan');
 await page.keyboard.down('w');
 try{
  await until('W stays down from the driveway onto the highway',g=>
   g.area?.kind==='road'&&g.area.to.name==='Nairobi'&&g.riding?.speed>16,45000);
 }finally{await page.keyboard.up('w');}
 await key('t');
 await departByRoad('sedan','Eldoret');
 await click('#journey');
 await departByRoad('bike','Mombasa');
 await key('t');
 await click('#airTab');
 await choose('#carrier','KQ');
 const destinations=await page.locator('#flightPlace option').evaluateAll(opts=>opts.map(o=>o.value));
 assert.ok(destinations.some(n=>['Eldoret','Kisumu','Mombasa','Nairobi'].includes(n)));
 await choose('#carrier','Jambojet');
 await choose('#flightPlace','Malindi');
 report('Both airline selectors and Malindi flight available');
 assert.match(await page.locator('#directions').textContent(),/Jambojet.*MYD.*Malindi/);
 await click('#toGate');
 await until('Arrive at the gate',g=>g.area?.kind==='airport'&&g.area.phase==='gate'&&g.status==='playing');
 assert.match(await page.locator('#mname').textContent(),/Malindi/i);
 assert.match(await page.locator('#chapter').textContent(),/Jambojet/i);
 report('Gate display confirms Jambojet to Malindi');
 await capture('gate');
 await key('e');
 await until('Board the plane',g=>g.area?.kind==='airport'&&['boarding','flight'].includes(g.area.phase));
 await until('In flight with the takeoff sequence advancing',g=>g.area?.kind==='airport'&&g.area.phase==='flight',45000);
 const boardedAt=await game.evaluate(g=>g.time);
 await page.waitForFunction(({g,t})=>g.area?.phase==='flight'&&g.time>t+4.5,{g:game,t:boardedAt},{timeout:60000});
 await capture('flight');
}
async function check(run){
 try{await run();}
 catch(error){
  console.error('FAILED during '+stage,error);
  issues.push(stage+' · '+error.message);
  if(page&&!page.isClosed()){
   console.error(await page.evaluate(()=>document.body.innerText.slice(0,620)).catch(()=>null));
   if(game)console.error(await game.evaluate(g=>({
    status:g.status,area:g.area?.kind,phase:g.area?.phase,place:g.area?.place?.name,to:g.area?.to?.name,time:g.time,
    speed:g.riding?.speed,ride:g.riding?.kind,guard:g.guards?.[0]?.hp
   })).catch(()=>null));
  }
 }finally{
  if(page&&!page.isClosed())await page.context().close();
  game=page=null;
 }
}
try{
 await check(jobs);
 await check(transport);
 assert.deepEqual(issues,[],'Travel playtest errors');
 report('Travel, dispatch and bounty smoke tests passed without browser errors');
}finally{await browser.close();}
