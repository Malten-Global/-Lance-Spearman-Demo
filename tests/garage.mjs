import {run} from './v056-browser.mjs';

// Read the shower's own post-gain signal and the final mix. A playing garden
// loop or a downloaded but silent shower should not be enough for this test.
function showerMeter(){
 const bytes=new WeakSet(),clips=new WeakSet();
 const read=Response.prototype.arrayBuffer,decode=BaseAudioContext.prototype.decodeAudioData;
 const connect=AudioNode.prototype.connect;
 let shower,master;
 function listen(node){
  const meter=node.context.createAnalyser(),data=new Float32Array(meter.fftSize);
  connect.call(node,meter);
  return ()=>{
   meter.getFloatTimeDomainData(data);
   return node.context.state==='running'&&data.some(v=>Math.abs(v)>.0002);
  };
 }
 Response.prototype.arrayBuffer=function(...args){
  const result=read.apply(this,args);
  if(/\/shower\.wav(?:\?|$)/.test(this.url))result.then(a=>bytes.add(a),()=>{});
  return result;
 };
 BaseAudioContext.prototype.decodeAudioData=function(data,...args){
  const result=decode.call(this,data,...args);
  if(bytes.has(data))result.then(buffer=>clips.add(buffer),()=>{});
  return result;
 };
 AudioNode.prototype.connect=function(target,...args){
  const result=connect.call(this,target,...args);
  if(target===this.context.destination)master=listen(this);
  if(this instanceof AudioBufferSourceNode&&clips.has(this.buffer)){
   const meter=listen(target);
   shower=meter;
   this.addEventListener('ended',()=>{if(shower===meter)shower=null;},{once:true});
  }
  return result;
 };
 window.hearShower=()=>!!(shower?.()&&master?.());
}

await run('home',async({open,until,picture})=>{
 const {click,page}=await open(false,showerMeter);
 await click('#homeStart');
 await click('#house-pool');await click('#homeAct');
 await until('Pool offers a shower after swimming',g=>g.area.activity==='swim'&&!document.querySelector('#rinseNow').hidden);
 await click('#rinseNow');
 await until('Running shower is audible',g=>g.area.room==='bath'&&g.area.activity==='shower'&&window.hearShower(),60000);
 await picture('rinse');
 await click('#homeAct');
 await until('Shower stops before changing',g=>g.area.activity==='wardrobe'&&!window.hearShower(),30000);
 await click('#wear-casual');
 await until('Changed into linen in the bedroom',g=>g.area.room==='suite'&&g.area.activity==='walk'&&g.area.outfit==='casual');
 await click('#walkGarage');
 await until('Walk from the wardrobe towards the side door',g=>g.area.room==='suite'&&g.hero.speed>0&&g.hero.z>0,60000);
 await until('Walk through to the garage in linen',g=>g.area.room==='garage'&&g.area.outfit==='casual'&&!g.riding,60000);
 await page.keyboard.press('g');
 await until('G previews the 4×4 without leaving the garage',g=>g.area.bay==='landcruiser'&&!g.riding);
 await click('#bay-sedan');
 await until('504 selected in the garage',g=>g.area.bay==='sedan'&&!g.riding);
 await picture('garage');
 await click('#homeAct');
 await until('504 ready in the driveway',g=>g.area.kind==='home'&&g.riding?.kind==='sedan'&&!g.riding.manual);
 await page.keyboard.down('w');
 try{
  await until('Drive the 504 out onto the road',g=>g.area.kind==='road'&&g.riding?.kind==='sedan'&&g.riding.speed>0,60000);
 }finally{await page.keyboard.up('w');}
 await picture('rideout');

 const phone=await open(true);
 await phone.click('#homeStart');await phone.click('#house-garage');await phone.click('#bay-bike');
 await until('Touch selects the motorcycle',g=>g.area.bay==='bike'&&!g.riding);
 await picture('bikebay');
 await phone.click('#homeAct');
 await until('Motorcycle ready in the driveway',g=>g.area.kind==='home'&&g.riding?.kind==='bike'&&!g.riding.manual);
 const gas=phone.page.locator('#inCar [data-hold=gas]');
 await gas.waitFor({state:'visible'});
 const point=await gas.evaluate(button=>{
  const rect=button.getBoundingClientRect();
  return {x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:1};
 });
 const session=await phone.page.context().newCDPSession(phone.page);
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
 try{
  await until('Touch accelerates the bike',g=>g.riding?.kind==='bike'&&g.riding.speed>1,30000);
 }finally{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}

 const suv=await open();
 await suv.click('#homeStart');await suv.click('#house-garage');await suv.click('#bay-landcruiser');
 await until('Land Cruiser selected',g=>g.area.bay==='landcruiser'&&!g.riding);
 await suv.page.keyboard.press('e');
 await until('Land Cruiser starts in neutral',g=>g.area.kind==='home'&&g.riding?.kind==='landcruiser'&&g.riding.manual&&g.riding.gear===0);
 await suv.page.keyboard.press('x');
 await suv.page.keyboard.down('w');
 try{
  await until('Land Cruiser moves in first gear',g=>g.riding?.gear===1&&g.riding.speed>1,30000);
 }finally{await suv.page.keyboard.up('w');}
});
