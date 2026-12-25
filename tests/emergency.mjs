import assert from 'node:assert/strict';
import {run} from './v056-browser.mjs';

await run('chase',async({open,until,picture})=>{
 for(const kind of ['sedan','bike']){
  const touch=kind==='bike';
  const {page,game,click}=await open(touch);
  await page.selectOption('#worldRide',kind);await click('#startChase');
  await until(kind+' chase starts undamaged',g=>g.area?.damage?.integrity===100&&!!g.riding);
  await page.keyboard.down('w');
  await until(kind+' takes hits from car and helicopter',g=>g.area.damage.hits>=2&&g.area.damage.integrity<60);
  if(!touch)await picture('dented');
  await until(kind+' on fire with active escape countdown',g=>g.area.phase==='fire'&&g.area.damage.burning&&
   !document.querySelector('#usePlace').hidden&&g.area.damage.fuse>0,360000);
  await page.keyboard.up('w');
  await until('Stopped in flames',g=>!g.area.parking&&g.area.damage.burning);
  await picture(touch?'bikeFlames':'onfire');
  if(touch){
   await click('#usePlace');
   await until('Touch exit gets Lance clear of the motorcycle',g=>g.area.damage.bailed&&!g.riding&&g.hero.hp>0);
   await picture('getclear');
  }
  await until(kind+' explodes',g=>g.area.damage.exploded&&g.area.damage.age>=.12);
  await picture(touch?'bikeBurst':'explosion');
  if(touch){
   await until('Survives blast with sidearm and two riders',g=>g.status==='playing'&&g.area.phase==='shoot'&&
    g.hero.hp>0&&g.hero.armed&&g.guards.length===2);
   await click('#shoot');
   await until('Can still shoot after escaping the bike fire',g=>g.guards.some(v=>!v.hp));
  }else{
   await until('Lance stayed inside and lost the chase',g=>g.status==='down'&&!g.hero.hp&&!document.querySelector('#panel').hidden);
   assert.match(await page.locator('#desc').innerText(),/exploded/);
   await click('#resume');
   await until('Retry restores vehicle and health',g=>g.status==='playing'&&g.hero.hp===100&&g.area.damage.integrity===100);
  }
  const cash=await game.evaluate(()=>JSON.parse(localStorage.getItem('lance-business-v1')).cash);
  assert.equal(cash,24000,'No unearned payment');
 }
});
