// Exercise the rendered game with real key and touch events. Read the existing
// game instance for assertions only. No CPU-speed assumptions or clock patches.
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
const pass=name=>console.log('PASS  '+name);
let page,game,stage;
async function open(touch){
 stage=touch?'Open touch layout':'Open desktop layout';
 page=await browser.newPage({
  viewport:touch?{width:390,height:844}:{width:960,height:600},
  hasTouch:touch,isMobile:touch,deviceScaleFactor:1
 });
 page.setDefaultTimeout(30000);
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
 pass(stage);
}
async function until(name,predicate,extra={}){
 stage=name;
 const handle=await page.waitForFunction(predicate,{g:game,...extra},{timeout:45000,polling:'raf'});
 await handle.dispose();
 pass(name);
}
async function held(key,check){
 await page.keyboard.down(key);
 try{await check();}finally{await page.keyboard.up(key);}
}
async function capture(file){
 stage='Capture '+file;
 const image=await page.screenshot({path:file,type:'jpeg',quality:84});
 assert.ok(image.length>3500,'Unexpectedly empty frame');
 pass(file+' '+image.length+' bytes');
}
async function shift(gear,touch=false){
 const from=await game.evaluate(g=>g.riding.gear);
 assert.equal(Math.abs(gear-from),1);
 const up=gear>from, label=gear===0?'N':gear===-1?'R':String(gear);
 const action=touch?(up?'shiftUp':'shiftDown'):(up?'x':'z');
 stage=action+' selects '+label;
 if(touch)await page.tap('#inCar [data-action="'+action+'"]');
 else await page.keyboard.press(action);
 await until(stage,({g,gear,label})=>g.riding?.gear===gear&&
  document.querySelector('#gear').innerText.trim()===label,{gear,label});
}
async function road(button,kind){
 stage='Select '+kind+' on the roads tab';
 await page.click('#roadsTab');
 await page.selectOption('#roadPlace',{value:'Nakuru'});
 await page.click(button);
 await until(kind+' on the highway',({g,kind})=>g.status==='playing'&&
  g.area?.kind==='road'&&g.riding?.kind===kind,{kind});
 await page.waitForSelector('#speed',{state:'visible'});
}
async function keyboard(){
 await page.click('#explore');
 await road('#byLandCruiser','landcruiser');
 await until('Land Cruiser starts in neutral',({g})=>g.riding.manual&&g.riding.gear===0&&
  document.querySelector('#gear').innerText.trim()==='N');
 const start=await game.evaluate(g=>({t:g.time,z:g.riding.z}));
 await held('w',()=>until('Gas in neutral does not move the SUV',({g,t,z})=>
  g.time>t+.35&&g.riding.speed===0&&g.riding.z===z&&g.riding.gear===0,start));
 await shift(-1);
 await held('w',()=>until('Reverse moves backward under power',({g,z})=>
  g.riding.gear===-1&&g.riding.speed<-1&&g.riding.z>z+.1,start));
 await held('Space',()=>until('Brake to rest in reverse',({g})=>g.riding.speed===0&&g.riding.gear===-1));
 await shift(0);
 await shift(1);
 await held('w',async()=>{
  await until('First gear reaches its speed limit',({g})=>g.riding.gear===1&&g.riding.speed>6.8);
  const t=await game.evaluate(g=>g.time);
  await until('First holds under sustained throttle without automatically shifting',({g,t})=>
   g.time>=t+.55&&g.riding.gear===1&&g.riding.speed>6.8&&g.riding.speed<=7.01,{t});
  await shift(2);
  await until('Second gear accelerates beyond the first-gear limit',({g})=>g.riding.speed>9&&g.riding.gear===2);
  await capture('landcruiser.jpg');
 });
 await held('Space',()=>until('Braking does not downshift a manual vehicle',({g})=>
  g.riding.speed===0&&g.riding.gear===2));
 await shift(1);
 await page.keyboard.press('3');
 await until('Direct gear selection via number keys',({g})=>g.riding.gear===3);
 await page.keyboard.press('n');
 await until('N selects neutral',({g})=>g.riding.gear===0);
 await page.keyboard.press('0');
 await until('0 selects reverse at rest',({g})=>g.riding.gear===-1);
 for(const [button,kind] of [['#byCar','sedan'],['#byBike','bike']]){
  await page.keyboard.press('t');
  await road(button,kind);
  await held('w',()=>until(kind+' upshifts with gas only',({g})=>
   !g.riding.manual&&g.riding.gear>=2&&g.riding.speed>0&&g.riding.rpm>0));
  await held('Space',()=>until(kind+' downshifts automatically when stopped',({g})=>
   g.riding.speed===0&&[0,1].includes(g.riding.gear)));
 }
}
async function touch(){
 await page.tap('#practice');
 await until('Practice opens on touch',({g})=>g.status==='playing'&&g.practice);
 await page.tap('#lcKey');
 await until('Touch enters the manual SUV in neutral',({g})=>g.riding?.kind==='landcruiser'&&
  g.riding.manual&&g.riding.gear===0);
 await shift(1,true);
 await capture('stick.jpg');
 await shift(0,true);
 await shift(-1,true);
 await shift(0,true);
 await page.tap('#shiftGate [data-gear="1"]');
 await until('H-pattern tap selects first',({g})=>g.riding.gear===1&&
  document.querySelector('#shiftGate [data-gear="1"]').getAttribute('aria-pressed')==='true');
 await page.tap('#shiftGate [data-gear="0"]');
 await until('H-pattern tap selects neutral',({g})=>g.riding.gear===0);
 await page.tap('#inCar [data-action=drive]');
 await until('Touch exits the parked Land Cruiser',({g})=>!g.riding);
}
async function exercise(run){
 try{await open(run===touch);await run();}
 catch(error){
  console.error('FAILED during '+stage,error);
  issues.push(stage+' · '+error.message);
  if(page&&!page.isClosed()){
   console.error(await page.evaluate(()=>document.body.innerText.slice(0,800)).catch(()=>null));
   if(game)console.error(await game.evaluate(g=>({
    status:g.status,area:g.area?.kind,time:g.time,kind:g.riding?.kind,
    gear:g.riding?.gear,rpm:g.riding?.rpm,speed:g.riding?.speed,z:g.riding?.z
   })).catch(()=>null));
  }
 }finally{
  if(page&&!page.isClosed())await page.context().close();
  page=game=null;
 }
}
try{
 await exercise(keyboard);
 await exercise(touch);
 assert.deepEqual(issues,[],'Transmission playtest errors');
 pass('Automatic and stick-shift controls passed without browser errors');
}finally{await browser.close();}
