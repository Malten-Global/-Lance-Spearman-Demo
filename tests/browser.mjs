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
async function until(name, predicate, timeout = 22000) {
  step = name;
  const observed = await page.waitForFunction(predicate, game, {timeout, polling: 'raf'});
  await observed.dispose();
  report(name);
}
async function held(code, name, predicate) {
  await page.keyboard.down(code);
  try { await until(name, predicate); } finally { await page.keyboard.up(code); }
}

// Observe the browser's real audio graph. Each destination-bound node keeps
// its original connection. The parallel analyser has no output connection.
function monitorSound() {
  const taps = new Map(), ids = new WeakMap(), loops = new Set();
  let capture, chunks;
  const connect = AudioNode.prototype.connect, start = AudioBufferSourceNode.prototype.start;
  let nextId = 0, peak = 0, lastLoud = 0, since = 0;
  const effects = new Set(), rates = new Map();
  AudioNode.prototype.connect = function (target, ...args) {
    const result = connect.call(this, target, ...args);
    const ctx = this.context;
    if (target === ctx.destination) {
      if (!taps.has(ctx)) {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 16384;
        const stream=ctx.createMediaStreamDestination();
        connect.call(this,stream);
        taps.set(ctx, {analyser, stream, data:new Float32Array(analyser.fftSize), cursor:ctx.currentTime});
      }
      connect.call(this, taps.get(ctx).analyser, args[0] || 0);
    }
    return result;
  };
  AudioBufferSourceNode.prototype.start = function (...args) {
    const result = start.apply(this, args);
    if (this.buffer) {
      if (!ids.has(this.buffer)) ids.set(this.buffer, ++nextId);
      if (this.loop) {
        loops.add(this);
        this.addEventListener('ended', () => loops.delete(this), {once:true});
      } else effects.add(ids.get(this.buffer));
    }
    return result;
  };
  function sample() {
    for (const [ctx, tap] of taps) {
      const now = ctx.currentTime;
      if (ctx.state !== 'running' || now <= tap.cursor) continue;
      // Only read frames produced since the previous sample or input marker.
      const n = Math.round((now - tap.cursor) * ctx.sampleRate);
      tap.cursor = now;
      tap.analyser.getFloatTimeDomainData(tap.data);
      let amplitude = 0;
      for (let i = Math.max(0, tap.data.length - n); i < tap.data.length; ++i)
        amplitude = Math.max(amplitude, Math.abs(tap.data[i]));
      peak = Math.max(peak, amplitude);
      if (amplitude > .0001) lastLoud = performance.now();
    }
    for (const loop of loops) {
      const value = loop.playbackRate.value;
      if (!rates.has(loop)) rates.set(loop, value);
    }
  }
  window.audioMeter = {
    record() {
      chunks=[];
      capture=new MediaRecorder(taps.values().next().value.stream.stream,
        {mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:56000});
      capture.ondataavailable=e=>chunks.push(e.data);
      capture.start();
    },
    finish() {
      return new Promise(resolve=>{
        capture.onstop=()=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result.split(',')[1]);
          reader.readAsDataURL(new Blob(chunks));
        };
        capture.stop();
      });
    },
    reset() {
      for (const [ctx, tap] of taps) tap.cursor = ctx.currentTime;
      peak = 0;
      since = lastLoud = performance.now();
      effects.clear();
      rates.clear();
      sample();
    },
    read() {
      sample();
      return {
        peak, effects:[...effects], quiet:performance.now()-lastLoud > 350,
        elapsed:performance.now()-since,
        loops:[...loops].map(loop => ({
          id:ids.get(loop.buffer), change:Math.abs(loop.playbackRate.value-rates.get(loop))
        }))
      };
    }
  };
  setInterval(sample, 40);
}
const markSound = () => page.evaluate(() => window.audioMeter.reset());
const recordMix = async () => {
  if(!process.env.GAME_URL)await page.evaluate(()=>window.audioMeter.record());
};
async function reviewMix(tag){
  if(process.env.GAME_URL)return;
  const data=await page.evaluate(()=>window.audioMeter.finish());
  for(const chunk of data.match(/.{1,3500}/g)||[])console.log('MIX-'+tag+' '+chunk);
}
async function heard(name, mode = 'impact') {
  step = name;
  const sample = await page.waitForFunction(test => {
    const m = window.audioMeter.read();
    const ok = test === 'quiet' ? m.quiet :
      m.peak > .002 && (test === 'idle' ? m.loops.length && m.elapsed > 600 && !m.quiet :
      test === 'drive' ? m.loops.some(l => l.change > .02) : m.effects.length);
    return ok && m;
  }, mode, {timeout:10000, polling:50});
  const m = await sample.jsonValue();
  await sample.dispose();
  report(name + (mode === 'quiet' ? '' : ' (PCM peak ' + m.peak.toFixed(4) + ')'));
  return m;
}

async function open(mobile = false) {
  step = mobile ? 'load touch layout' : 'load desktop';
  page = await browser.newPage({
    viewport: mobile ? {width:390, height:844} : {width:960, height:600},
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1
  });
  page.setDefaultTimeout(30000);
  await page.addInitScript(monitorSound);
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
  await show('#sound[data-state="ready"]');
  report('All effects decoded and audio context running');
  await capture('play.jpg');
  await recordMix();
  await markSound();
  await key('j');
  await until('J landed one punch', g => g.guards[0].hp===2 && g.hero.cd===0);
  const punch = await heard('Audible punch');
  assert.ok(punch.effects.length>=2,'punch needs swing and impact');
  await markSound();
  await key('f');
  await until('F finished the guard with a kick', g => g.guards[0].hp===0);
  await until('Knockout landing finished',g=>g.guards[0].dead>1.38);
  const kick = await heard('Audible kick');
  assert.ok(kick.effects.length>=3,'knockout needs swing, impact and fall');
  assert.ok(kick.peak>.35 && kick.peak<1,'kick lands above the swish without clipping');
  assert.ok(kick.effects.some(id => !punch.effects.includes(id)), 'kick needs a distinct sample');
  report('Punch and kick use different clips');
  await reviewMix('combat');
  await key('r');
  await until('R reset the fight', g => g.guards[0].hp===3 && g.hero.hp===100);
  await held('w','Approach the guard',g=>g.guards[0].mode==='windup');
  await markSound();
  await held('l','Guard strikes a raised block',g=>g.hero.block&&g.hero.hp===96);
  const block=await heard('Blocked hit sounds');
  assert.ok(block.effects.some(id=>!punch.effects.includes(id)),'block uses a different impact');
  await markSound();
  // SwiftShader can take over a second to draw one frame. Bound the actual
  // guard cooldown and windup in game seconds, independently of renderer speed.
  const afterBlock=await game.evaluate(g=>g.time);
  await until('Next guard punch lands unblocked',g=>g.hero.hp===81,60000);
  const guardDelay=(await game.evaluate(g=>g.time))-afterBlock;
  assert.ok(guardDelay<=3,'Guard must hit within 3 game seconds of releasing block');
  report('Unblocked counterattack in '+guardDelay.toFixed(2)+' game seconds');
  const counter=await heard('Unblocked guard hit sounds');
  assert.ok(counter.effects.some(id=>!block.effects.includes(id)),'unblocked impact differs from block');
  await key('r');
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
  await markSound();
  await key('v');
  await until('V enters nearest sedan',g => g.riding?.kind==='sedan');
  await show('#speed');
  await capture('sedan.jpg');
  await heard('Sedan engine idle', 'idle');
  await markSound();
  await key('m');
  await show('#sound[aria-pressed="false"]');
  await heard('M silences the engine', 'quiet');
  await markSound();
  await page.click('#sound');
  await show('#sound[aria-pressed="true"]');
  await heard('Sound button restores the engine', 'idle');
  await markSound();
  await key('p');
  await show('#panel');
  await heard('Pausing silences the engine', 'quiet');
  await markSound();
  await page.click('#resume');
  await show('#panel', false);
  const sedan = await heard('Resume restores the engine', 'idle');
  await recordMix();
  await markSound();
  await page.keyboard.down('w');
  try {
    await until('Accelerate', g => g.riding.speed>7 && g.riding.z<13);
    await heard('Sedan engine pitch responds to acceleration', 'drive');
    await held('d','Steer right', g => g.riding.a>.04);
  } finally { await page.keyboard.up('w'); }
  await markSound();
  await held('Space','Brake to rest', g => Math.abs(g.riding.speed)<.01);
  await heard('Hard braking plays a tire effect');
  await reviewMix('sedan');
  await held('s','Reverse', g => g.riding.speed<-.5);
  await held('Space','Stop reversing', g => Math.abs(g.riding.speed)<.01);
  await key('v');
  await until('V exits sedan', g => !g.riding);
  await key('r');
  await markSound();
  await key('b');
  await until('B mounts motorcycle',g => g.riding?.kind==='bike');
  const bike = await heard('Motorcycle engine idle', 'idle');
  assert.ok(bike.loops.some(b => !sedan.loops.some(s => s.id === b.id)), 'distinct motorcycle audio');
  report('Sedan and motorcycle use different loops');
  await capture('bike.jpg');
  await recordMix();
  await markSound();
  await page.keyboard.down('ArrowUp');
  try {
    await until('Motorcycle moves', g => g.riding.z<13 && g.riding.speed>10);
    await heard('Motorcycle engine pitch responds to acceleration', 'drive');
  } finally { await page.keyboard.up('ArrowUp'); }
  await held('Space','Motorcycle brake',g => Math.abs(g.riding.speed)<.01);
  await reviewMix('bike');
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
  await show('#sound[data-state="ready"]');
  await show('#stick');
  await capture('mobile.jpg');
  await markSound();
  await page.tap('#onfoot [data-action=punch]');
  await until('Touch punch',g => g.guards[0].hp===2 && !g.hero.cd);
  await heard('Touch punch produces audible output');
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
      console.error('Audio output:', await page.evaluate(() => window.audioMeter.read()).catch(()=>null));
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
