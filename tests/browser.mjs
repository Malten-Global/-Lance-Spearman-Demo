// Run with playwright-core, Google Chrome and the chapter1 server. Screenshots are local only.
// Uses browser inputs to exercise the game. The exported game object is read-only to this test.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const url = process.env.GAME_URL || 'http://127.0.0.1:8123/';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader',
         '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage']
});
const issues = [];
let page, game, step = 'launch';
const report = text => console.log('PASS  ' + text);
const key = code => page.keyboard.press(code);
const show = (selector, visible = true) => page.locator(selector).waitFor({
  state: visible ? 'visible' : 'hidden'
});
async function until(name, predicate) {
  step = name;
  const observed = await page.waitForFunction(predicate, game, {timeout: 22000, polling: 'raf'});
  await observed.dispose();
  report(name);
}
async function held(code, name, predicate) {
  await page.keyboard.down(code);
  try { await until(name, predicate); } finally { await page.keyboard.up(code); }
}

async function open(mobile = false) {
  step = mobile ? 'load touch layout' : 'load desktop';
  page = await browser.newPage({
    viewport: mobile ? {width:390, height:844} : {width:960, height:600},
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1
  });
  page.setDefaultTimeout(30000);
  page.on('pageerror', err => issues.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error') issues.push(msg.text().slice(0,350));
  });
  page.on('response', r => {
    if (r.status() >= 400) issues.push(r.status() + ' ' + r.url());
  });
  const response = await page.goto(url, {waitUntil:'domcontentloaded', timeout:60000});
  assert.equal(response?.ok(), true, 'load game HTML');
  await page.waitForSelector('body[data-ready=yes]', {timeout:60000});
  await page.evaluate(() => document.fonts.ready.then(() => true));
  game = await page.evaluateHandle(async () => {
    const src = document.querySelector('script[type=module][src*="main.js"]').src;
    return (await import(src)).game;
  });
  assert.equal(await game.evaluate(g => !!g), true, 'main module exports game');
  await show('#loading', false);
  await show('#play');
  assert.ok(await page.locator('#view').evaluate(c => {
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    return gl && !gl.isContextLost() && c.width > 100 && c.height > 100;
  }), 'active WebGL canvas');
  report(step);
}
async function capture(file) {
  step = file;
  const bytes = await page.screenshot({path:file, type:'jpeg', quality:88});
  // Sample the composited frame, including the 3D scene, without requiring a preserved GL buffer.
  const count = await page.evaluate(async b64 => {
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width=64; c.height=32;
    const ctx=c.getContext('2d');
    ctx.drawImage(img,0,0,64,32);
    const data=ctx.getImageData(0,0,64,32).data;
    const colours = new Set();
    for(let i=0;i<data.length;i+=4)
      colours.add((data[i]>>4)*256 + (data[i+1]>>4)*16 + (data[i+2]>>4));
    return colours.size;
  }, bytes.toString('base64'));
  assert.ok(count>12, 'unexpectedly blank frame: '+file);
  report(file + ' captured, ' + count + ' distinct quantized colours');
}

async function desktop() {
  await open();
  await capture('title.jpg');
  await page.click('#play');
  await until('Chapter 1 started', g => g.status==='playing' && !g.practice && g.time>.25);
  await capture('play.jpg');
  await key('j');
  await until('J landed one punch', g => g.guards[0].hp===2 && g.hero.cd===0);
  await key('f');
  await until('F finished the guard with a kick', g => g.guards[0].hp===0);
  await key('r');
  await until('R reset the fight', g => g.guards[0].hp===3 && g.hero.hp===100);
  await held('l','L blocks', g => g.hero.block);
  await until('Release block', g => !g.hero.block);
  await key('q');
  await until('Q starts dodge', g => g.hero.dodgeReady>0);
  await until('Dodge changes position', g => g.hero.z>15 && g.hero.mode!=='dodge');
  await key('Space');
  await until('Jump', g => g.hero.y>0.08);
  await until('Landing', g => g.hero.y===0 && g.hero.vy===0);
  await page.keyboard.down('Shift');
  try { await held('a','Sprint left', g => g.hero.speed>6 && g.hero.x<-1.05); }
  finally { await page.keyboard.up('Shift'); }
  await key('p');
  await show('#panel');
  await page.click('#resume');
  await show('#panel',false);
  await page.click('#help');
  await show('#helpcontent');
  await page.click('#resume');
  await show('#panel', false);
  await page.click('#pause');
  await page.click('#retry');
  await until('Pause, resume, controls and retry', g => g.status==='playing' && g.hero.z===14);
  await page.click('#pause');
  await page.click('#menu');
  await show('#practice');
  await page.click('#practice');
  await until('Practice mode', g => g.status==='playing' && g.practice);
  await page.mouse.click(485,295);
  await until('Click punches', g => g.guards[0].hp===2 && g.hero.cd===0);
  await page.mouse.down({button:'right'});
  try { await until('Right button blocks', g => g.hero.block); }
  finally { await page.mouse.up({button:'right'}); }
  await key('r');
  await until('Practice reset', g => g.guards[0].hp===3);
  await page.mouse.move(463,290);
  await page.mouse.down();
  await page.mouse.move(625,280,{steps:4});
  await page.mouse.up();
  await until('Drag rotates camera', g => Math.abs(g.cam)>.01);
  await key('c');
  await until('C recentres camera', g => Math.abs(g.cam-g.hero.a)<.01);
  await key('r');

  await key('k');
  await until('K alternate kick', g => g.guards[0].hp===1);
  await key('r');
  await key('Control');
  await until('Left Ctrl alternate dodge', g => g.hero.dodgeReady>0);
  await key('r');
  await key('Escape');
  await show('#panel');
  await key('Escape');
  await show('#panel',false);
  await key('v');
  await until('V enters nearest sedan',g => g.riding?.kind==='sedan');
  await show('#speed');
  await page.keyboard.down('w');
  try {
    await until('Accelerate', g => g.riding.speed>2.8 && g.riding.z<13);
    await held('d','Steer right', g => g.riding.a>.04);
  } finally { await page.keyboard.up('w'); }
  await held('Space','Brake to rest', g => Math.abs(g.riding.speed)<.01);
  await held('s','Reverse', g => g.riding.speed<-.5);
  await held('Space','Stop reversing', g => Math.abs(g.riding.speed)<.01);
  await key('v');
  await until('V exits sedan', g => !g.riding);
  await key('r');
  await key('b');
  await until('B mounts motorcycle',g => g.riding?.kind==='bike');
  await held('ArrowUp','Motorcycle moves',g => g.riding.z<13);
  await held('Space','Motorcycle brake',g => Math.abs(g.riding.speed)<.01);
  await key('v');
  await until('Dismount motorcycle',g => !g.riding);
  await key('r');
  await key('e');
  await until('Interact with nearby car',g => g.riding?.kind==='sedan');
  await key('e');
  await until('Interact to leave car',g => !g.riding);
}

async function controller() {
  step = 'synthetic standard gamepad';
  await key('r');
  // Only the browser Gamepad API is stubbed. No in-game handlers or objects are modified.
  await page.evaluate(() => {
    const pad = {
      id:'Test standard pad',index:0,mapping:'standard',connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})),
      get timestamp(){ return performance.now(); }
    };
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad,null,null,null], configurable:true});
  });
  const pad = (i,on) => page.evaluate(([id,pressed]) =>
    Object.assign(navigator.getGamepads()[0].buttons[id],{pressed,touched:pressed,value:+pressed}),[i,on]);
  await pad(1,true);
  await until('Simulated gamepad B punch', g => g.guards[0].hp===2);
  await pad(1,false);
  await until('Recovery',g => !g.hero.cd);
  await pad(3,true);
  await until('Simulated gamepad Y kick',g => !g.guards[0].hp);
  await pad(3,false);
}

async function touch() {
  await open(true);
  await page.tap('#practice');
  await until('Touch starts practice',g => g.status==='playing' && g.practice && g.time>.2);
  await show('#stick');
  await capture('mobile.jpg');
  await page.tap('#onfoot [data-action=punch]');
  await until('Touch punch',g => g.guards[0].hp===2 && !g.hero.cd);
  await page.tap('#onfoot [data-action=kick]');
  await until('Touch kick',g => !g.guards[0].hp && !g.hero.cd);
  await page.tap('#carKey');
  await until('Touch enters sedan',g => g.riding?.kind==='sedan');
  await page.tap('#inCar [data-action=drive]');
  await until('Touch exits sedan',g => !g.riding);
  const x0=await game.evaluate(g=>g.hero.x);
  const box=await page.locator('#stick').boundingBox();
  const cdp=await page.context().newCDPSession(page);
  const dispatch=(type,ratio) => cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:ratio ? [{id:1,x:box.x+box.width*ratio,y:box.y+box.height/2}] : []
  });
  await dispatch('touchStart',.5);
  await dispatch('touchMove',.9);
  try { await until('Virtual thumbstick movement',g=>g.hero.speed>.5); }
  finally { await dispatch('touchEnd'); }
  await until('Thumbstick release',g=>g.hero.speed===0);
  assert.ok((await game.evaluate(g=>g.hero.x))>x0);
}

// Run the two layouts independently so one failure retains diagnostics for both.
async function exercise(run) {
  game = null;
  try {
    await run();
  } catch (error) {
    console.error('Failed during:', step, error);
    issues.push(step + ' / ' + error.message);
    if (game && page && !page.isClosed()) {
      console.error(await game.evaluate(g=>({status:g.status,hero:g.hero,first:g.guards?.[0],vehicle:g.riding})).catch(()=>null));
    }
  } finally {
    if (page && !page.isClosed()) await page.close();
  }
}
try {
  await exercise(async () => { await desktop(); await controller(); });
  await exercise(touch);
  assert.deepEqual(issues, [], 'browser errors');
  report('Desktop and touch smoke tests completed without browser errors');
} finally {
  await browser.close();
}
