import {createRivalry} from './rivalry.js?v=058';
import {courseByKey,rides} from './world.js?v=058';
// Fictional contracts and game-time freight. All money stays inside this save.
import {cities,caseFor} from './america.js?v=052';
import {places} from './routes.js?v=050';

export const international={id:'ny',type:'bounty',town:'New York',client:'Inspector General of Police · Kenya',rival:'Silas “Ledger” Ndero',reward:250000};
const phases=['outbound','search','return','handover'];
const jobs=[
 ['b1','Kenya Police','Kito “Copper” Mwavu','Nairobi',10500,'Recover the stolen courier files.'],
 ['b2','Kenya Police','Baru “Sparks” Ndilo','Mombasa',14700,'Trace the missing port shipments.'],
 ['b3','Kenya Police','Faro “Ace” Kilevu','Nakuru',12800,'Stop a car theft ring.'],
 ['b4','Kenya Police','Jali “Switch” Wambo','Kisumu',15300,'Recover the forged shipping seals.'],
 ['b5','Kenya Police','Makori “Jackal” Tawi','Eldoret',16400,'Intercept a warehouse raider.'],
 ['b6','Kenya Police','Pendo “Rook” Mavika','Garissa',17300,'Secure the missing customs ledger.'],
 ['c1','MP Amara Kivuli','Kendi Mavuno','Eldoret',13500,'Protect a witness at the public forum.'],
 ['c2','Senator Jabali Tendwa','Fundi Zinga','Thika',11800,'Keep the campaign office safe.'],
 ['c3','MP Zuri Ngome','Maro Kitali','Kitale',15400,'Defend a community fundraiser.'],
 ['c4','Governor Nuru Majivu','Kato Kisiwa','Malindi',16700,'Stop an ambush at the harbour.'],
 ['c5','MP Tumaini Ndevo','Wendo Tamari','Kakamega',14200,'Protect a school opening.'],
 ['c6','Senator Imani Chui','Biko Nyaru','Nyeri',12500,'Escort a reporter to the debate.']
].map(([id,client,rival,town,reward,brief])=>Object.freeze({
 id,client,rival,town,reward,brief,type:id.startsWith('b')?'bounty':'contract'
}));
const drivers=[
 {id:'d1',name:'Asha Wekesa',vehicle:'Panel van',fee:2600,pace:0,bonus:0},
 {id:'d2',name:'Sam Kibet',vehicle:'Pickup',fee:3400,pace:4,bonus:350},
 {id:'d3',name:'Neema Odhiambo',vehicle:'Box truck',fee:4900,pace:-4,bonus:1050}
];
const cargo=[
 {id:'tea',name:'Tea',cost:950,profit:1700,seconds:0},
 {id:'flowers',name:'Flowers',cost:1450,profit:2300,seconds:5},
 {id:'spares',name:'Auto parts',cost:1950,profit:3100,seconds:10}
];
const destinations=[...new Set(places.map(p=>p.name))].sort((a,b)=>a.localeCompare(b));
const town=name=>places.find(p=>p.name===name);
const jobById=id=>jobs.find(j=>j.id===id);
const cargoById=id=>cargo.find(c=>c.id===id);
const driverById=id=>drivers.find(d=>d.id===id);
const money=n=>'KSh '+n.toLocaleString('en-US');
const storageKey='lance-business-v1';
const escape=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const integer=(v,n=0)=>Number.isSafeInteger(v)&&v>=0?v:n;
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));

function tripTerms(d,origin,destination,cargoId){
 const a=town(origin),b=town(destination),load=cargoById(cargoId);
 if(!d||!a||!b||!load||origin===destination)return null;
 const band=a.county===b.county?0:a.zone===b.zone?1:2;
 const seconds=clamp(24+band*8+load.seconds-d.pace,20,60);
 const cost=load.cost+band*420, profit=load.profit+d.bonus+band*620;
 return {origin,destination,cargo:load.id,seconds,cost,profit,payout:cost+profit};
}

export function createBusiness(persist,location,acceptFight,confront=null){
 const conflict='Jobs saved in another tab. Reload here to resume saving.';
 let raw,baseline=null,warning='',pendingWarning='';
 try{baseline=persist.getItem(storageKey)??null;raw=JSON.parse(baseline);}catch{}
 if(!raw||typeof raw!=='object')raw={};
 const current=()=>{const name=location();return town(name)?name:'Nairobi';};
 const state={
  us:{},usLast:'',
  pursuit:{last:courseByKey(raw.pursuit?.last)?.key||'',ride:rides.includes(raw.pursuit?.ride)?raw.pursuit.ride:'sedan',
   closed:integer(raw.pursuit?.closed)},
  ny:phases.includes(raw.ny)?raw.ny:null,
  cash:integer(raw.cash,24000),job:jobById(raw.job)?.id||null,
  cursor:{contract:integer(raw.cursor?.contract),bounty:integer(raw.cursor?.bounty)},
  records:Array.isArray(raw.records)?raw.records.filter(r=>typeof r?.label==='string'&&Number.isSafeInteger(r.delta))
    .slice(0,5).map(r=>({label:r.label.slice(0,120),delta:r.delta})):[],
  team:{}
 };
 // Only city identifiers and completed case counts come from storage.
 // Derive rewards from the game data and never trust a stored amount.
 for(const {key} of cities){
  const old=raw.us?.[key];
  if(!old)continue;
  state.us[key]={count:Math.min(1000000,integer(old.count)),stage:[1,2,3].includes(old.stage)?old.stage:0};
  if(raw.usLast===key)state.usLast=key;
 }
 function usCase(key=state.usLast||cities[0].key){
  const record=state.us[key]||{count:0,stage:0};
  const job=caseFor(key,record.count);
  return job?{...job,stage:record.stage}:null;
 }
 const rival=state.samson=createRivalry(raw.samson,save,jobById,usCase,()=>state.pursuit.closed);
 function intercepted(id){
  const flag=rival.status(id);
  if(flag==='stolen'||flag==='risk'&&confront){
   if(confront)confront(rival.take(id));
   return true;
  }
  rival.release(id);return false;
 }
 function acceptUS(key){
  const job=usCase(key);if(!job)return false;
  if(!job.stage&&intercepted('patrol/'+key))return !!confront;
  state.usLast=key;
  state.us[key]={count:job.index,stage:job.stage||1};save();
  acceptFight(usCase(key));return true;
 }
 function advanceUS(job,stage){
  const record=state.us[job?.id];
  if(!record||record.count!==job.index||stage<1||record.stage!==stage)return false;
  if(stage===3){
   const active=usCase(job.id);
   record.count++;record.stage=0;
   post(active.town+' Police · '+active.title,active.reward);
   message=active.town+' handover complete · +'+money(active.reward);
  }else record.stage++;
  save();return true;
 }
 // Restore routes from trusted terms; a stored payout is never applied directly.
 for(const d of drivers){
  const record=raw.team?.[d.id];
  if(record?.hired!==true)continue;
  const at=town(record.at)?record.at:current(),old=record.trip;
  const trip=old&&tripTerms(d,at,old.destination,old.cargo);
  if(trip)trip.elapsed=clamp(Number(old.elapsed)||0,0,trip.seconds);
  state.team[d.id]={hired:true,at,trip:trip||null};
 }
 let host=null,panel=null,message='',sinceSave=0;
 const selection=new Map();
 function showWarning(text){
  if(warning===text)return;
  warning=text;
  if(text===conflict)pendingWarning=text;
  const status=panel?.querySelector('.biz-receipt');
  if(status)status.textContent=warning||message;
 }
 function save(){
  sinceSave=0;
  // A suspended tab can resume with old trips and a stale balance. Protect
  // the newer ledger and let this session keep playing in memory.
  if(warning===conflict)return;
  try{
   if((persist.getItem(storageKey)??null)!==baseline)return showWarning(conflict);
   const snapshot=JSON.stringify(state);
   persist.setItem(storageKey,snapshot);
   baseline=snapshot;showWarning('');
  }catch{showWarning('Saving is unavailable in this browser.');}
 }
 function post(label,delta){
  state.cash+=delta;
  state.records.unshift({label,delta});
  state.records.length=Math.min(5,state.records.length);
 }
 let ticket=null;
 function openChase(key,ride){
  const place=courseByKey(key);
  if(!place||!rides.includes(ride))return null;
  if(rival.status(key)==='stolen')return null;
  rival.release(key);
  ticket=Object.freeze({place,ride});
  state.pursuit.last=key;state.pursuit.ride=ride;save();
  return ticket;
 }
 function closeChase(receipt,escaped=false){
  if(!ticket||ticket!==receipt)return false;
  const {place}=ticket;ticket=null;
  state.pursuit.closed++;
  post('World chase · '+place.name,place.reward);
  message=place.name+(escaped?' escape · +':' handover · +')+money(place.reward);save();return true;
 }
 function active(){return jobById(state.job)||null;}
 function offers(type){
  const list=jobs.filter(j=>(!type||j.type===type)&&town(j.town));
  if(!type||!list.length)return list;
  const i=state.cursor[type]%list.length;
  return list.slice(i).concat(list.slice(0,i));
 }
 // Save the international case independently so a Kenyan job is never lost.
 function progressNY(from){
  if(!from||state.ny!==from)return false;
  if(from==='handover'){
   state.ny=null;post('Inspector General · New York escort',international.reward);
   message='Nairobi handover complete · +'+money(international.reward);
  }else state.ny=phases[phases.indexOf(from)+1];
  save();return true;
 }
 function accept(id){
  if(id==='ny'){
   if(!state.ny){state.ny='outbound';save();}
   acceptFight(international);return true;
  }
  const job=jobById(id);
  if(!job||!town(job.town)||state.job&&state.job!==id)return false;
  if(!state.job&&job.type==='contract'&&intercepted('protection/'+id))return !!confront;
  state.job=id;message='';save();
  acceptFight(job);
  return true;
 }
 function finishFight(id=state.job){
  const job=active();
  if(!job||id!==state.job)return 0;
  state.job=null;
  const list=jobs.filter(j=>j.type===job.type&&town(j.town));
  state.cursor[job.type]=(list.indexOf(job)+1)%Math.max(1,list.length);
  post((job.type==='bounty'?'Bounty':'Protection')+' · '+job.town,job.reward);
  message=job.rival+'  ·  +'+money(job.reward);save();
  return job.reward;
 }
 function hire(id){
  const d=driverById(id);
  if(!d||state.team[id]||state.cash<d.fee)return false;
  state.team[id]={at:current(),hired:true,trip:null};
  post(d.name+' · hired',-d.fee);
  message=d.name+' is ready in '+state.team[id].at+'.';save();return true;
 }
 function quote(id,to,load='tea'){
  const d=driverById(id),driver=state.team[id];
  return d&&driver&&!driver.trip?tripTerms(d,driver.at,to,load):null;
 }
 function dispatch(id,to,load='tea'){
  const offer=quote(id,to,load);
  if(!offer||state.cash<offer.cost)return false;
  const d=driverById(id);
  state.team[id].trip={...offer,elapsed:0};
  post(cargoById(load).name+' to '+to+' · expenses',-offer.cost);
  message=d.name+' left for '+to+'. Keep playing for '+offer.seconds+' seconds to earn '+money(offer.profit)+' profit.';
  selection.delete(id);save();return true;
 }
 function tick(dt){
  if(!Number.isFinite(dt)||dt<=0)return '';
  const complete=[];
  let moving=false;
  for(const d of drivers){
   const driver=state.team[d.id],trip=driver?.trip;
   if(!trip)continue;
   moving=true;
   const before=Math.ceil(trip.seconds-trip.elapsed);
   trip.elapsed+=dt;
   if(trip.elapsed>=trip.seconds-1e-7){
    driver.at=trip.destination;driver.trip=null;
    post(d.name+' · '+trip.destination+' delivered',trip.payout);
    complete.push(trip);
   }else if(before!==Math.ceil(trip.seconds-trip.elapsed)&&panel?.isConnected){
    const row=panel.querySelector('[data-trip="'+d.id+'"]');
    if(row){
     row.querySelector('progress').value=trip.elapsed;
     row.querySelector('time').textContent=Math.ceil(trip.seconds-trip.elapsed)+'s';
    }
   }
  }
  if(complete.length){
   const profit=complete.reduce((n,t)=>n+t.profit,0);
   message=(complete.length===1?complete[0].destination+' delivered':complete.length+' deliveries')+' · +'+money(profit)+' profit';
   save();
   if(panel?.isConnected&&host?.contains(panel))render(host);
  }else if(moving&&(sinceSave+=dt)>=1)save();
  const notice=pendingWarning||(complete.length?message:'');
  pendingWarning='';
  return notice;
 }
 function fleet(){
  return drivers.map(d=>{
   const driver=state.team[d.id];
   return {...d,hired:!!driver,at:driver?.at||current(),trip:driver?.trip?{...driver.trip}:null};
  });
 }
 function jobCard(j){
  const bounty=j.type==='bounty',resume=j.id===state.job;
  const title=bounty?'Police bounty':'Political protection';
  return '<article class="biz-card '+(bounty?'biz-police':'biz-office')+'">'+
    '<div class="biz-line"><strong>'+title+'</strong><span>'+escape(j.town)+'</span></div>'+
    '<div class="biz-sub">'+escape(j.client)+'</div><div class="biz-rival">'+(bounty?'Wanted':'Rival')+' · '+escape(j.rival)+'</div>'+
    '<div class="biz-sub">'+escape(j.brief)+'</div>'+
    '<div class="biz-actions"><b>'+money(j.reward)+'</b>'+
    (resume?'':'<button class="biz-more" data-next="'+j.type+'" aria-label="Next '+title.toLowerCase()+'">Next</button>')+
    '<button class="biz-start" data-job="'+j.id+'">'+(resume?'Resume':bounty?'Take bounty':rival.status('protection/'+j.id)==='stolen'?'Reclaim from Samson':'Take contract')+'</button></div></article>';
 }
 function driverCard(d){
  const open='<article class="biz-driver"><div class="biz-person"><b>'+d.name+'</b><small>'+d.vehicle+
    (d.hired?' · '+escape(d.at):'')+'</small></div>';
  if(!d.hired)return open+'<div class="biz-offer">Driver and vehicle · One-time fee</div><button class="biz-hire" data-driver="'+d.id+'" '+
   (d.fee>state.cash?'disabled':'')+'>Hire · '+money(d.fee)+'</button></article>';
  if(d.trip){
   const t=d.trip;
   return open+'<div class="biz-trip" data-trip="'+d.id+'"><div class="biz-line">'+
    '<span>'+cargoById(t.cargo).name+' → '+escape(t.destination)+'</span><time>'+Math.ceil(t.seconds-t.elapsed)+'s</time></div>'+
    '<progress value="'+t.elapsed+'" max="'+t.seconds+'" aria-label="Delivery progress"></progress>'+
    '<small>'+money(t.payout)+' due · '+money(t.profit)+' profit</small></div></article>';
  }
  const eligible=destinations.filter(n=>n!==d.at);
  let choice=selection.get(d.id);
  if(!choice||!eligible.includes(choice.to)){
   choice={to:eligible.includes('Mombasa')?'Mombasa':eligible.includes('Nairobi')?'Nairobi':eligible[0],load:'tea'};
   selection.set(d.id,choice);
  }
  const select=(key,label,items,chosen)=>'<label>'+label+'<select class="biz-'+key+'" data-driver="'+d.id+'" aria-label="'+label+' for '+d.name+'">'+
   items.map(([value,text])=>'<option value="'+escape(value)+'" '+(value===chosen?'selected':'')+'>'+escape(text)+'</option>').join('')+'</select></label>';
  return open+'<div class="biz-route">'+select('cargo','Cargo',cargo.map(c=>[c.id,c.name]),choice.load)+
   select('dest','Destination',eligible.map(name=>[name,name]),choice.to)+
   '<div class="biz-quote"></div></div><button class="biz-dispatch" data-driver="'+d.id+'">Dispatch</button></article>';
 }
 function price(id){
  const btn=panel.querySelector('.biz-dispatch[data-driver="'+id+'"]');
  if(!btn)return;
  const row=btn.closest('.biz-driver');
  const to=row.querySelector('.biz-dest').value,load=row.querySelector('.biz-cargo').value;
  selection.set(id,{to,load});
  const offer=quote(id,to,load);
  btn.disabled=!offer||offer.cost>state.cash;
  row.querySelector('.biz-quote').textContent=!offer?'Choose another town.':
   money(offer.cost)+' now · '+money(offer.payout)+' paid · +'+money(offer.profit)+' profit · '+offer.seconds+'s';
  btn.textContent=btn.disabled?'Low funds':'Dispatch';
 }
 function render(container){
  host=container;
  const job=active(),shown=job?[job]:[offers('bounty')[0],offers('contract')[0]].filter(Boolean);
  container.innerHTML='<div class="biz">'+
   '<div class="biz-ledger"><div><strong>Jobs board</strong><small>'+escape(current())+' · Game funds</small></div><span class="biz-balance">'+money(state.cash)+'</span></div>'+
   '<div class="biz-receipt" role="status">'+escape(warning||message)+'</div>'+
   '<article class="ny-job"><div><strong>New York · The missing ledger</strong>'+
    '<div class="biz-sub">Inspector General of Police · Kenya</div>'+
    '<div class="biz-sub">Fly KQ to JFK. Locate Silas Ndero in Manhattan and return him to Nairobi for handover.</div></div>'+
    '<div><b>'+money(international.reward)+'</b><button id="nyCase" class="biz-start" data-job="ny">'+
    ({outbound:'Board at NBO',search:'Resume search',return:'Return via JFK',handover:'Handover'}[state.ny]||'Take case')+'</button></div></article>'+
   '<div class="biz-board">'+shown.map(jobCard).join('')+'</div>'+
   '<div class="biz-hint">All cases and characters are fictional. Finish a job to collect its reward.</div>'+
   '<div class="biz-line biz-heading"><strong>Freight dispatch</strong><small>Drivers work while you play</small></div>'+
   '<div class="biz-list">'+fleet().map(driverCard).join('')+'</div>'+
   (state.records.length?'<div class="biz-history"><strong>Recent transactions</strong>'+state.records.map(r=>'<div class="biz-line"><span>'+escape(r.label)+'</span><b class="'+(r.delta>0?'biz-credit':'')+'">'+(r.delta>0?'+':'−')+money(Math.abs(r.delta))+'</b></div>').join('')+'</div>':'')+'</div>';
  panel=container.querySelector('.biz');
  for(const d of drivers)price(d.id);
  panel.onchange=e=>{if(e.target.tagName==='SELECT')price(e.target.dataset.driver);};
  panel.onclick=e=>{
   const button=e.target.closest('button');
   if(!button||button.disabled)return;
   const {driver,job:id,next}=button.dataset;
   if(id){accept(id);return;}
   if(next){state.cursor[next]=(state.cursor[next]+1)%offers(next).length;save();}
   if(driver){
    if(button.classList.contains('biz-hire'))hire(driver);
    else{const choice=selection.get(driver);if(choice)dispatch(driver,choice.to,choice.load);}
   }
   render(container);
  };
 }
 return {rival,render,tick,active,accept,openChase,closeChase,chaseRecord:()=>({...state.pursuit}),usCase,acceptUS,advanceUS,progressNY,stageNY:()=>state.ny,finishFight,balance:()=>state.cash,offers,hire,quote,dispatch,fleet,
  history:()=>state.records.map(r=>({...r})),save};
}
