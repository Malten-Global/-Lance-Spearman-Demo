// Drive the published game with real browser inputs. The frame observer only
// reads state so even the short reload animation is checked on slower runners.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({
 executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,
 args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
       '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
});
const errors=[];
let page,game,record,stage='Load world chase';
const pass=name=>console.log('PASS  '+name);
async function until(name,check,data={},timeout=90000){
 stage=name;
 const result=await page.waitForFunction(check,{g:game,r:record,...data},{timeout,polling:'raf'});
 await result.dispose();pass(name);
}
async function picture(name){
 stage='Capture '+name;
 const jpeg=await page.screenshot({path:name+'.jpg',type:'jpeg',quality:84});
 assert.ok(jpeg.length>3500,'Unexpectedly empty frame');
 pass(name+'.jpg '+jpeg.length+' bytes');
}
async function start(kind,touch=false){
 stage='Start '+kind;
 game=record=null;
 if(page)await page.context().close();
 page=await browser.newPage({
  viewport:touch?{width:390,height:844}:{width:960,height:600},
  isMobile:touch,hasTouch:touch,deviceScaleFactor:1
 });
 page.setDefaultTimeout(60000);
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
 const press=id=>touch?page.tap(id):page.click(id);
 await press('#worldQuick');
 await page.selectOption('#worldRide',{value:kind});
 await press('#startChase');
 await until(kind+' begins World Chase in the selected vehicle',({g,kind})=>
  g.status==='playing'&&g.area?.kind==='chase'&&g.area.phase==='drive'&&g.riding?.kind===kind,{kind});
 record=await game.evaluateHandle(g=>{
  const vehicle=g.riding,a=g.area;
  const report={leftVehicle:false,movingHits:0,reloading:false,stoppedToFire:false};
  let hp=a.targets.reduce((n,v)=>n+v.hp,0);
  function sample(){
   if(g.riding!==vehicle||a.parking||!['drive','escaped'].includes(a.phase))report.leftVehicle=true;
   const now=a.targets.reduce((n,v)=>n+v.hp,0);
   if(now<hp){
    if(vehicle.speed>0)report.movingHits+=hp-now;
    else report.stoppedToFire=true;
   }
   if(g.hero.reload>0&&g.hero.ammo===0&&vehicle.speed>0)report.reloading=true;
   hp=now;
   requestAnimationFrame(sample);
  }
  sample();return report;
 });
}
async function keyHeld(key,work){
 await page.keyboard.down(key);
 try{await work();}finally{await page.keyboard.up(key);}
}
async function sedan(){
 await start('sedan');
 await keyHeld('w',async()=>{
  await until('W accelerates with the helicopter locked',({g})=>
   g.riding.speed>8&&g.area.locked===g.area.convoy.heli&&g.hero.ammo===8);
  assert.deepEqual(await game.evaluate(g=>g.area.targets.map(v=>v.hp)),[3,2,2,1,1]);
  await page.keyboard.press('u');
  await until('One U press damages the helicopter while the sedan moves',({g,r})=>
   g.area.phase==='drive'&&g.riding.speed>8&&g.area.convoy.heli.hp===2&&g.hero.ammo===7&&r.movingHits===1);
  await page.keyboard.press('y');
  await until('Y switches to the first car without releasing the accelerator',({g})=>
   g.area.locked===g.area.convoy.car&&g.riding.speed>8&&g.hero.ammo===7);
  const metres=await game.evaluate(g=>g.area.metres);
  await keyHeld('u',async()=>{
   await until('Holding W and U fires repeatedly while driving',({g,r,metres})=>
    g.area.metres>metres&&g.riding.speed>8&&g.area.phase==='drive'&&r.movingHits>=3,{metres});
   await picture('moving');
   await until('Empty magazine automatically reloads at speed',({r})=>r.reloading,{},150000);
   await until('All five targets destroyed from the sedan in nine hits',({g,r})=>
    g.area.targets.every(v=>v.destroyed&&v.hp===0)&&r.movingHits===9,{},120000);
   assert.equal(await game.evaluate(g=>g.hero.ammo),7,'Expected one shot after the automatic reload');
  });
  await until('Drive past 300 m and finish the pursuit without pulling over',({g})=>
   g.area.phase==='escaped'&&g.area.metres>=300&&g.riding?.kind==='sedan',{},360000);
  await picture('escaped');
  const end=await page.evaluate(r=>{
   const save=JSON.parse(localStorage.getItem('lance-business-v1'));
   return {cash:save.cash,count:save.pursuit.closed,records:save.records.map(v=>v.delta),...r};
  },record);
  assert.deepEqual(end,{cash:104000,count:1,records:[80000],movingHits:9,
    reloading:true,leftVehicle:false,stoppedToFire:false});
  pass('One KSh 80,000 Nairobi payment with no exit, parking or stopped shots');
 });
}
async function motorcycle(){
 await start('bike',true);
 const session=await page.context().newCDPSession(page);
 async function point(selector,id){
  const node=page.locator(selector);
  await node.waitFor({state:'visible'});
  return node.evaluate((el,id)=>{
   const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   if(!el.contains(document.elementFromPoint(x,y)))throw Error('Covered touch control '+el.outerHTML);
   return {id,x,y};
  },id);
 }
 const fingers=(...touchPoints)=>session.send('Input.dispatchTouchEvent',{
  type:touchPoints.length?'touchStart':'touchEnd',touchPoints
 });
 const gas=await point('#inCar [data-hold="gas"]',1);
 await fingers(gas);
 try{
  await until('Touch Gas accelerates the bike with the helicopter locked',({g})=>
   g.riding.speed>6&&g.area.locked===g.area.convoy.heli);
  const cycle=await point('#driveCycle',2);
  await fingers(gas,cycle);
  await until('Touch Target switches to a car while moving',({g})=>
   g.area.locked===g.area.convoy.car&&g.riding.speed>0);
 }finally{await fingers();}
 const fire=await point('#driveShoot',2);
 const distance=await game.evaluate(g=>g.area.metres);
 await fingers(gas);
 try{
  await fingers(gas,fire);
  await until('Two fingers on Gas and Shoot fire repeatedly from the moving motorcycle',
   ({g,r,distance})=>g.area.phase==='drive'&&g.riding?.kind==='bike'&&g.riding.speed>6&&
    g.area.metres>distance&&g.area.convoy.car.destroyed&&r.movingHits>=2,{distance});
  await picture('bikefire');
  assert.ok(await record.evaluate(r=>!r.stoppedToFire&&!r.leftVehicle));
 }finally{await fingers();}
}
async function manual(){
 await start('landcruiser');
 await page.keyboard.press('x');
 await keyHeld('w',async()=>{
  await until('Manual Land Cruiser reaches first gear under throttle',({g})=>g.riding.gear===1&&g.riding.speed>5);
  await keyHeld('u',async()=>{
   await until('Fire from first gear',({r})=>r.movingHits>=1);
   await page.keyboard.press('x');
   await until('Shift into second while continuing to fire from the Land Cruiser',({g,r})=>
    g.riding.gear===2&&g.riding.speed>8&&r.movingHits>=3&&!r.leftVehicle&&!r.stoppedToFire);
  });
 });
}
try{
 await sedan();
 await motorcycle();
 await manual();
 assert.deepEqual(errors,[],'Browser errors while returning fire');
 pass('All three vehicles support return fire while driving');
}catch(error){
 console.error('FAILED during '+stage,error,errors);
 if(page&&!page.isClosed()){
  console.error(await page.evaluate(()=>document.body.innerText.slice(0,850)).catch(()=>null));
  if(game)console.error(await game.evaluate(g=>({
   status:g.status,phase:g.area?.phase,metres:g.area?.metres,
   speed:g.riding?.speed,gear:g.riding?.gear,kind:g.riding?.kind,
   ammo:g.hero?.ammo,reload:g.hero?.reload,locked:g.area?.locked?.name,
   targets:g.area?.targets?.map(v=>[v.name,v.hp,v.destroyed])
  })).catch(()=>null));
  if(record)console.error(await record.jsonValue().catch(()=>null));
 }
 throw error;
}finally{await browser.close();}
