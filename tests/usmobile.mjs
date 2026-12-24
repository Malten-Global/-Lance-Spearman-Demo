// Test the Manhattan patrol with the on-screen controls and a standard pad.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({
 executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,
 args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
});
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
page.setDefaultTimeout(60000);
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
let game,stage='Load title';
async function until(label,f){
 stage=label;
 const result=await page.waitForFunction(f,game,{timeout:65000,polling:'raf'});
 await result.dispose();console.log('PASS  '+label);
}
async function shot(name){await page.screenshot({path:name+'.jpg',type:'jpeg',quality:85});}
try{
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:8123/',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('body[data-ready=yes]');
 game=await page.evaluateHandle(async()=>(await import(document.querySelector('script[type="module"][src*="main.js"]').src)).game);
 await page.tap('#usQuick');await page.waitForSelector('#usSearch');
 await page.fill('#usSearch','New York');
 assert.equal(await page.locator('#usCity').inputValue(),'NY-new-york');
 await page.locator('#usSearch').blur();
 await shot('usphone');
 await page.tap('#usAccept');
 await until('Touch starts Manhattan patrol without boarding a plane',g=>g.area?.us&&g.area.place.local&&g.hero.ammo===8);
 await shot('patrolphone');
 const box=await page.locator('#stick').boundingBox();
 const session=await page.context().newCDPSession(page);
 const finger=(type,ratio)=>session.send('Input.dispatchTouchEvent',{type,
  touchPoints:ratio?[{id:1,x:box.x+box.width/2,y:box.y+box.height*ratio}]:[]});
 await finger('touchStart',.5);await finger('touchMove',.1);
 try{await until('Thumbstick approaches the assailant',g=>g.hero.z<12&&g.sidearmTarget()===g.guards[0]);}
 finally{await finger('touchEnd');}
 await page.tap('#shoot');
 await until('Touch shoot disarms attacker',g=>g.hero.ammo===7&&g.guards[0].disarmed&&!g.hero.cd);
 await page.tap('#reload');
 await until('Touch reload restores magazine',g=>g.hero.ammo===8&&!g.hero.reload);
 // Buttons use the standard mapping. The game receives normal controller polling.
 await page.evaluate(()=>{
  const pad={index:0,mapping:'standard',connected:true,axes:[0,0,0,0],
   buttons:Array.from({length:17},()=>({value:0,pressed:false}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
 });
 const press=(i,value)=>page.evaluate(([i,v])=>Object.assign(navigator.getGamepads()[0].buttons[i],{value:v,pressed:!!v}),[i,value]);
 await press(7,1);
 await until('Simulated RT subdues the attacker',g=>g.hero.ammo===7&&!g.guards[0].hp&&!g.hero.cd);
 await press(7,0);await press(13,1);
 await until('Simulated D-pad down reloads',g=>g.hero.ammo===8&&!g.hero.reload);
 await press(13,0);
 assert.deepEqual(errors,[]);
}catch(error){
 console.error('FAILED during '+stage,error,errors);
 console.log(await page.evaluate(()=>document.body.innerText.slice(0,800)).catch(()=>null));
 throw error;
}finally{await browser.close();}
