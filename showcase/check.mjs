import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {relative,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright-core';

const site=process.env.SHOWCASE_URL||'http://127.0.0.1:8123/showcase/';
const local=new URL('./',import.meta.url);

// Pages deployment runs in parallel with these checks. Wait for this release,
// including the artwork, before opening the live URL in a fresh browser.
if(process.env.SHOWCASE_URL){
 const assets=(await readdir(local,{recursive:true,withFileTypes:true}))
  .filter(f=>f.isFile()&&f.name!=='check.mjs')
  .map(f=>relative(fileURLToPath(local),join(f.parentPath,f.name)));
 const end=Date.now()+225000;
 for(const path of ['index.html',...assets.filter(p=>p!=='index.html')]){
  const bytes=await readFile(new URL(path,local));
  while(true){
   const url=new URL(path==='index.html'?'':path,site);
   url.searchParams.set('release',process.env.GITHUB_SHA+'-'+Date.now());
   try{
    const res=await fetch(url,{signal:AbortSignal.timeout(13000)});
    if(res.ok&&bytes.equals(Buffer.from(await res.arrayBuffer())))break;
   }catch(error){console.warn(path,error.message);}
   assert.ok(Date.now()<end,'Live file missing or different: '+path);
   await sleep(5500);
  }
  console.log('PASS  Verified live '+path);
 }
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome'});
try{
 for(const phone of [false,true]){
  const page=await browser.newPage({
   viewport:phone?{width:390,height:844}:{width:1366,height:820},
   hasTouch:phone,isMobile:phone,deviceScaleFactor:1,reducedMotion:'reduce'
  });
  const errors=[];
  page.setDefaultTimeout(14000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('/favicon.ico'))errors.push(res.status()+' '+res.url());});
  const touch=id=>phone?page.tap(id):page.click(id);
  const photo=async name=>{
   if(!process.env.SHOWCASE_URL)await page.screenshot({path:name+'.jpg',type:'jpeg',quality:81,animations:'disabled'});
  };
  assert.ok((await page.goto(site))?.ok());
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const noOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow');
  await noOverflow();
  await photo(phone?'shelfmobile':'shelf');
  const text=await page.locator('body').innerText();
  assert.match(text.replace(/\s+/g,''),/US\$29\.99/i,'Proposed price visible');
  const links=await page.locator('a[href]').evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length).map(n=>n.href));
  for(const hash of ['','#chase','#samson','#home']){
   const target=new URL('../chapter1/?v=058'+hash,site).href;
   assert.ok(links.includes(target),'Missing link '+target);
  }
  assert.equal(await page.locator('form[action],input[type=payment],a[href*="checkout"],a[href*="buy.stripe.com"]').count(),0);
  assert.equal(await page.getByRole('button',{name:/buy now|pre-?order now|checkout|add to cart/i,disabled:false}).count(),0);
  console.log('PASS  '+(phone?'Phone':'Desktop')+' links and price, no active checkout');
  for(const exit of ['Escape','close']){
   await touch('#seeCover');
   const dialog=page.locator('dialog#coverDialog[open]');
   await dialog.waitFor();
   await noOverflow();
   await touch("#next");await page.locator("#art").evaluate(el=>el.decode());
   assert.ok((await page.locator("#art").getAttribute("src")).endsWith("box.webp"));
   await page.keyboard.press("ArrowRight");await page.locator("#art").evaluate(el=>el.decode());
   assert.ok((await page.locator("#art").getAttribute("src")).endsWith("title.jpg"));
   await touch("#previous");
   if(exit==='Escape')await page.keyboard.press('Escape');
   else await touch('#closeCover');
   await dialog.waitFor({state:'hidden'});
  }
  await page.evaluate(async()=>{
   const images=Array.from(document.images);
   for(const image of images)image.loading='eager';
   await Promise.all(images.map(i=>i.decode()));
   if(!images.length||images.some(i=>i.naturalWidth<1))throw Error('Missing showcase artwork');
   window.scrollTo({top:innerHeight,behavior:'instant'});
  });
  await noOverflow();
  if(!phone)await photo('shelflow');
  assert.deepEqual(errors,[]);
  console.log('PASS  '+(phone?'Phone':'Desktop')+' artwork, layout, gallery and Escape');
  await page.close();
 }
}finally{await browser.close();}
