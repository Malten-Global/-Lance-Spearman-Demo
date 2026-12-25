// Read game state for assertions, drive the real user interface for all actions.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
export async function run(hash,test){
 const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader',
        '--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage']
 });
 let stage='Open '+hash,page,game;
 const errors=[];
 async function open(touch=false,init){
  if(page)await page.context().close();
  page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:960,height:600},
   isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  page.setDefaultTimeout(60000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500));});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  if(init)await page.addInitScript(init);
  const url=(process.env.GAME_URL||'http://127.0.0.1:8123/')+'#'+hash;
  assert.ok((await page.goto(url,{waitUntil:'domcontentloaded'}))?.ok());
  await page.waitForSelector('body[data-ready=yes]',{timeout:100000});
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  game=await page.evaluateHandle(async()=>{
   const entry=document.querySelector('script[type=module][src*="main.js"]').src;
   return (await import(entry)).game;
  });
  const click=id=>touch?page.tap(id):page.click(id);
  return {page,game,click};
 }
 async function until(name,check,timeout=200000){
  stage=name;
  const result=await page.waitForFunction(check,game,{timeout,polling:'raf'});
  await result.dispose();console.log('PASS  '+name);
 }
 async function picture(name){
  stage='Capture '+name;
  const image=await page.screenshot({path:name+'.jpg',type:'jpeg',quality:85,timeout:60000});
  assert.ok(image.length>3500);console.log('PASS  '+name+'.jpg '+image.length+' bytes');
 }
 try{
  await test({open,until,picture});assert.deepEqual(errors,[],'No browser errors');
  console.log('PASS  '+hash+' direct link and inputs without browser errors');
 }catch(error){
  console.error('FAILED during '+stage,error,errors);
  console.error(await page?.evaluate(()=>document.body.innerText.slice(0,600)).catch(()=>null));
  if(game)console.error(await game.evaluate(g=>({
   status:g.status,area:g.area?.kind,phase:g.area?.phase,room:g.area?.room,damage:g.area?.damage
  })).catch(()=>null));
  throw error;
 }finally{await browser.close();}
}
