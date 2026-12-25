import {test} from 'node:test';
import assert from 'node:assert/strict';
import {places} from '../chapter1/routes.js';
import {createBusiness} from '../chapter1/business.js';

function fixture(){
 const data=new Map(),calls=[];
 const store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 let location='Nairobi';
 const reload=()=>createBusiness(store,()=>location,job=>calls.push(job));
 return {app:reload(),reload,calls,travel:name=>location=name};
}
test('One active case, resume, single payout and rotation in both categories',()=>{
 const {app,calls,reload}=fixture();
 assert.equal(app.balance(),24000);
 assert.equal(app.offers('bounty')[0].town,'Nairobi');
 assert.equal(app.accept('bogus'),false);
 assert.equal(app.finishFight(),0);
 let game=app;
 for(const type of ['bounty','contract']){
  const options=game.offers(type);
  assert.ok(options.length>=4);
  for(const job of options){
   assert.ok(places.some(p=>p.name===job.town));
   const before=game.balance();
   assert.equal(game.offers(type)[0].id,job.id);
   assert.equal(game.accept(job.id),true);
   assert.equal(calls.at(-1).id,job.id);
   assert.equal(game.accept(type==='bounty'?'c1':'b1'),false);
   game=reload();
   assert.equal(game.active().id,job.id);
   assert.equal(game.accept(job.id),true);
   assert.equal(game.finishFight('different'),0);
   assert.equal(game.finishFight(),job.reward);
   assert.equal(game.finishFight(),0);
   game=reload();
   assert.equal(game.active(),null);
   assert.equal(game.balance(),before+job.reward);
  }
  assert.equal(game.offers(type)[0].id,options[0].id);
 }
});
test('Freight, persisted progress, independent driver location and no duplicate delivery',()=>{
 const {app,reload,travel}=fixture();
 const d=app.fleet()[0],before=app.balance();
 assert.equal(app.dispatch(d.id,'Nakuru'),false);
 assert.ok(app.hire(d.id));
 assert.equal(app.hire(d.id),false);
 assert.equal(app.balance(),before-d.fee);
 assert.equal(app.dispatch(d.id,'Nairobi'),false);
 assert.equal(app.dispatch(d.id,'Nowhere'),false);
 assert.equal(app.dispatch(d.id,'Eldoret','unknown'),false);
 for(const p of places.filter(p=>p.name!=='Nairobi')){
  const q=app.quote(d.id,p.name,'tea');
  assert.ok(q.seconds>=20&&q.seconds<=60&&q.payout-q.cost===q.profit&&q.profit>0);
 }
 const q=app.quote(d.id,'Mombasa','flowers');
 assert.ok(app.dispatch(d.id,'Mombasa','flowers'));
 assert.equal(app.balance(),before-d.fee-q.cost);
 assert.equal(app.dispatch(d.id,'Thika'),false);
 assert.equal(app.tick(8),'');
 travel('Tatu City');
 const saved=reload();
 assert.equal(saved.fleet()[0].trip.elapsed,8);
 assert.equal(saved.fleet()[0].at,'Nairobi');
 assert.ok(saved.tick(q.seconds-8).includes('Mombasa'));
 assert.equal(saved.fleet()[0].at,'Mombasa');
 assert.equal(saved.tick(60),'');
 const latest=reload();
 assert.equal(latest.balance(),before-d.fee+q.profit);
 assert.ok(latest.dispatch(d.id,'Nairobi','spares'));
 assert.equal(latest.history().length,4);
});
test('Parallel drivers settle their loads independently of mission payments',()=>{
 const {app,reload}=fixture();
 const drivers=app.fleet();
 let cash=app.balance();
 for(const d of drivers){
  assert.ok(app.hire(d.id));cash-=d.fee;
  const terms=app.quote(d.id,'Kisumu','spares');
  assert.ok(app.dispatch(d.id,'Kisumu','spares')); cash+=terms.profit;
 }
 const j=app.offers('bounty')[0];
 assert.ok(app.accept(j.id));
 assert.equal(app.tick(-1),'');
 assert.equal(app.tick(Infinity),'');
 assert.match(app.tick(60),/3 deliveries/);
 assert.equal(app.balance(),cash);
 assert.equal(app.finishFight(),j.reward);
 assert.equal(reload().balance(),cash+j.reward);
});
test('Unavailable local storage leaves a functional in-memory game',()=>{
 const denied=()=>{throw new Error('storage unavailable')};
 const app=createBusiness({getItem:denied,setItem:denied},()=> 'Nairobi',()=>{});
 assert.ok(app.hire('d1'));assert.ok(app.dispatch('d1','Thika'));
 assert.ok(app.tick(60));
 assert.equal(app.fleet()[0].at,'Thika');
});
test('Closing a stale tab cannot revert hires, dispatch or bounty payouts',()=>{
 const {app:old,reload}=fixture(),current=reload();
 assert.ok(current.hire('d1'));assert.ok(current.dispatch('d1','Kisumu'));
 assert.ok(current.accept('b1'));assert.equal(current.finishFight(),10500);
 old.save();
 assert.match(old.tick(.02),/another tab/i);
 assert.equal(old.tick(.02),'');
 assert.ok(old.hire('d2')); // stale session can continue in memory
 const restored=reload();
 assert.equal(restored.balance(),current.balance());
 assert.deepEqual(restored.fleet(),current.fleet());
 assert.deepEqual(restored.history(),current.history());
});
test('Stale freight autosaves and completion cannot overwrite another tab',()=>{
 const {app:old,reload}=fixture();
 assert.ok(old.hire('d1'));assert.ok(old.dispatch('d1','Mombasa'));
 const current=reload();
 current.tick(7);
 assert.match(old.tick(1),/another tab/i);
 assert.equal(reload().fleet()[0].trip.elapsed,7);
 assert.ok(current.accept('c1'));
 old.tick(60);
 assert.equal(reload().active().id,'c1');
 assert.equal(reload().balance(),current.balance());
 assert.equal(reload().fleet()[0].trip.elapsed,7);
 current.tick(60);
 assert.equal(reload().fleet()[0].at,'Mombasa');
 assert.equal(reload().balance(),current.balance());
 const panel={querySelector:()=>null};
 const container={querySelector:()=>panel};
 old.render(container);
 assert.match(container.innerHTML,/Reload here to resume saving/);
});

test('International case saves checkpoints without overwriting domestic assignments',()=>{
 const {app,reload}=fixture();
 app.accept('b1');app.accept('ny');let active=reload();
 assert.equal(active.stageNY(),'outbound');
 for(const stage of ['outbound','search','return','handover']){
  assert.equal(active.stageNY(),stage);
  assert.equal(active.balance(),24000);
  assert.equal(active.active().id,'b1');
  assert.ok(active.progressNY(stage));active=reload();
 }
 assert.equal(active.stageNY(),null);assert.equal(active.balance(),274000);
 assert.equal(active.progressNY('handover'),false);assert.equal(active.active().id,'b1');
});

import {cities} from '../chapter1/america.js';
test('All 164 destinations rotate calls, preserve international work and pay once per handover',()=>{
 const {app,reload}=fixture();
 assert.equal(cities.length,164);
 assert.equal(new Set(cities.map(p=>p.key)).size,164);
 assert.equal(new Set(cities.map(p=>p.state)).size,52);
 assert.equal(app.acceptUS('missing'),false);
 assert.ok(app.accept('ny'));assert.ok(app.accept('b1'));
 let game=app;
 for(const city of cities){
  const v=game.balance();assert.ok(game.acceptUS(city.key));
  const job=game.usCase();assert.equal(job.id,city.key);assert.equal(job.stage,1);
  assert.equal(game.advanceUS(job,3),false);assert.ok(game.advanceUS(job,1));
  assert.ok(game.advanceUS(job,2));assert.equal(game.balance(),v);
  game=reload();assert.equal(game.usCase().stage,3);
  assert.ok(game.advanceUS(job,3));assert.equal(game.advanceUS(job,3),false);
  assert.equal(game.balance(),v+job.reward);
  assert.notEqual(game.usCase().title,job.title);
  assert.equal(game.stageNY(),'outbound');assert.equal(game.active().id,'b1');
 }
});

test('Samson claims persist for all 313 locations and cannot pay out or replace mission fees',async()=>{
 const {courses}=await import('../chapter1/world.js');
 const records=new Map(),local={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
 const init=()=>createBusiness(local,()=>'Nairobi',()=>{},()=>{});
 let b=init();
 for(const p of courses)assert.equal(b.rival.take(p.key,'bike').place.key,p.key);
 b=init();assert.equal(b.rival.snapshot().held.length,courses.length);
 for(const p of courses){
  assert.equal(b.rival.status(p.key),'stolen');
  assert.equal(b.openChase(p.key,'bike'),null);
  assert.ok(b.rival.resolve(p.key,true));assert.ok(!b.rival.resolve(p.key,true));
 }
 b=init();assert.equal(b.rival.snapshot().held.length,0);assert.equal(b.balance(),24000);
 assert.equal(b.rival.snapshot().wins,courses.length);
 const c=courses[3];assert.equal(b.rival.status(c.key),'returned');
 const ticket=b.openChase(c.key,'sedan');assert.ok(b.closeChase(ticket));assert.ok(!b.closeChase(ticket));
 assert.equal(b.balance(),24000+c.reward);
});

test('A repeat US assignment can be reclaimed after reloading, without losing the first fee',()=>{
 const records=new Map(),local={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
 let stolen,accepted;
 const init=()=>createBusiness(local,()=>'Nairobi',j=>accepted=j,c=>stolen=c);
 let b=init();
 const key='MD-baltimore';
 assert.ok(b.acceptUS(key));
 for(const n of [1,2,3])assert.ok(b.advanceUS(accepted,n));
 const cash=b.balance();accepted=null;b.acceptUS(key);
 assert.equal(stolen.place.name,'Baltimore');assert.equal(accepted,null);
 b=init();assert.equal(b.rival.status('patrol/'+key),'stolen');
 assert.ok(b.rival.resolve(stolen.id,true));assert.equal(b.balance(),cash);
 b=init();assert.ok(b.acceptUS(key));assert.equal(accepted.stage,1);assert.equal(accepted.index,1);
 assert.equal(b.balance(),cash);
});
