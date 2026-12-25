import assert from 'node:assert/strict';
import {run} from './v056-browser.mjs';
await run('samson',async({open,until,picture})=>{
 const {page,click}=await open();
 await until('Samson takes the Nairobi contract',g=>g.area.kind==='samson'&&g.area.phase==='intro'&&
  g.area.place.name==='Nairobi'&&g.area.samson.identity==='Samson');
 await picture('rival');
 await click('#boutAction');
 await page.keyboard.press('j');await page.keyboard.press('u');
 await until('Samson survives normal attacks and hits back',g=>g.area.samson.hp===100&&g.hero.hp<100);
 await page.keyboard.press('f');
 await until('Samson uses judo',g=>g.hero.mode==='thrown'&&g.area.phase==='throw'&&g.area.elapsed>.71);
 await picture('judo');
 await until('Defeat leaves the job stolen',g=>g.area.phase==='lost'&&!g.hero.hp);
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('lance-business-v1')));
 const lost=await read();assert.equal(lost.samson.losses,1);assert.equal(lost.samson.held.length,1);
 assert.equal(lost.cash,24000);
 await click('#boutAction');await until('Rematch resets health',g=>g.area.phase==='intro'&&g.hero.hp===100);
 await picture('rematch');
 await click('#boutAction');
 await page.keyboard.down('l');
 try{
  await until('Blocking opens a takedown window',g=>g.area.ready&&!document.getElementById('wrestle').disabled);
  await page.keyboard.press('e');
 }finally{await page.keyboard.up('l');}
 await until('Wrestle takes Samson to the ground',g=>g.area.phase==='pin'&&g.area.samson.mode==='pinned'&&g.area.elapsed>1.38);
 await picture('pin');
 await until('Pin restores the contract',g=>g.area.phase==='won'&&g.area.samson.hp===0);
 const won=await read();assert.equal(won.samson.wins,1);assert.equal(won.samson.held.length,0);
 assert.equal(won.samson.returned.length,1);assert.equal(won.cash,24000);
 await click('#boutAction');
 await until('Reclaimed contract launches the real Nairobi chase',g=>g.area.kind==='chase'&&g.area.place.name==='Nairobi'&&g.riding.kind==='sedan');
 const phone=await open(true);
 await phone.click('#boutBoard');
 await phone.page.fill('#worldSearch','Baltimore');
 await phone.page.selectOption('#worldRide','bike');
 await phone.click('#challengeSamson');
 await until('Tap Face Samson for a Baltimore motorcycle contract',g=>g.area.kind==='samson'&&g.area.place.name==='Baltimore'&&g.area.ride==='bike');
 await picture('samphone');await phone.click('#boutAction');
 const session=await phone.page.context().newCDPSession(phone.page);
 const center=async(selector,id)=>{
  const button=phone.page.locator(selector);
  await button.waitFor({state:'visible',timeout:18000});
  return button.evaluate((el,id)=>{
   const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
   if(!el.contains(document.elementFromPoint(x,y)))throw Error('Covered control '+el.outerHTML);
   return {x,y,id};
  },id);
 };
 const block=await center('#onfoot [data-hold=block]',1);
 const fingers=(...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:touchPoints.length?'touchStart':'touchEnd',touchPoints});
 await fingers(block);
 try{
  await until('Block held on phone',g=>g.hero.mode==='block',20000);
  assert.ok(await phone.page.locator('#healthrow').evaluate(el=>el.getBoundingClientRect().height<48),'Phone health bar stays clear of the fighters');
  await picture('samguard');
  await until('Touch block sets up the pin',g=>g.area.ready&&!document.getElementById('wrestle').disabled,45000);
  await fingers(block,await center('#wrestle',2));
 }finally{await fingers();}
 await until('Touch wrestling wins the job back',g=>g.area.phase==='won',45000);
 await phone.click('#boutAction');
 await until('Restored chase remembers the selected bike',g=>g.area.kind==='chase'&&g.area.place.name==='Baltimore'&&g.riding?.kind==='bike');
});
