import {setupWorld} from './world.js?v=058';
import {cities} from './america.js?v=052';
import {places,stop,airlines,route} from './routes.js?v=050';
const $=id=>document.getElementById(id);
const money=n=>'KSh '+n.toLocaleString('en-US');
function options(select,items,show,preferred){
 select.replaceChildren(...items.map(p=>new Option(show(p),p.name)));
 if(items.some(p=>p.name===preferred))select.value=preferred;
}
function chart(start,end,flying){
 const xy=p=>[Math.round((p.lon-33.2)*37),Math.round((5.4-p.lat)*35)];
 const stations=(flying?[start,end]:route(start.name,end.name).map(stop));
 const path=stations.map(p=>xy(p).join(',')).join(' ');
 const names=new Set([start.name,end.name]);
 for(const p of [stop('Nairobi'),stop('Mombasa'),stop('Eldoret')]){
  if([...names].every(n=>Math.abs(xy(stop(n))[1]-xy(p)[1])>22))names.add(p.name);
 }
 const dots=places.map(p=>{
  const [x,y]=xy(p);
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(p.code?3.8:2.1)+'" fill="'+(p.code?'#74c5ce':'#a4bac1')+'"/>';
 }).join('');
 const labels=[...names].map((name,i)=>{
  const p=stop(name),[x,y]=xy(p),endLabel=x>185||i===0&&x>90;
  const py=i===1&&Math.abs(xy(start)[1]-y)<21?y+17:y-9;
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(i<2?5.3:2.8)+'" fill="'+(i===1?'#ffc451':'#effbfe')+'" stroke="#0b2634" stroke-width="2"/>'+
   '<text x="'+(x+(endLabel?-5:5))+'" y="'+py+'" stroke="#0c2230" stroke-width="3" paint-order="stroke" text-anchor="'+(endLabel?'end':'start')+'" fill="'+(i===1?'#ffcd6d':'#e3f2f8')+'" font-family="Barlow,sans-serif" font-size="'+(i<2?17:13)+'">'+name+'</text>';
 }).join('');
 $('country').innerHTML='<defs><pattern id="grid" patternUnits="userSpaceOnUse" width="37" height="35"><path d="M0,35V0H37" fill="none" stroke="#9ec1ca" opacity=".18"/></pattern></defs>'+
  '<path fill="#305260" stroke="#7f9d9e" stroke-width="1.2" d="M30 42L80 26 108 35 137 42 170 64 208 69 257 48 285 50 320 49 285 94 285 249 298 254 264 288 245 305 234 331 221 353 166 319 163 290 42 229 38 170 54 143 63 124 65 101 39 73Z"/>'+
  '<path fill="#103446" d="M97 42L107 44 119 102 111 110 101 84Z M33 189L49 192 72 192 52 198 43 219 30 217Z"/>'+
  '<rect width="360" height="366" fill="url(#grid)"/>'+dots+
  '<polyline stroke="#ffbf53" stroke-width="2.7" '+(flying?'stroke-dasharray="6 4"':'')+' points="'+path+'" fill="none"/>'+labels;
}
export function setupAtlas({game,controls,sound,business,where,depart,gate,home,focus,chase}){
 const panel=$('atlas'),road=$('roadPlace'),carrier=$('carrier'),fly=$('flightPlace');
 let page='roads',previous='title',origin=null,hub;
 function refresh(){
  const air=page==='air';
  const target=stop(air?fly.value:road.value);if(!target)return;
  const from=air?hub:origin;
  $('origin').textContent=air?'Departing '+from.name+' · '+from.code:'From '+from.name+' · 47 counties';
  $('directions').textContent=air?carrier.value+'   /   '+from.code+' → '+target.code+'   ·   '+target.name:route(origin.name,target.name).join('   →   ');
  $('tripNote').textContent=air?(from!==origin?'Transfer to '+from.name+' included. ':'')+'Board at the stairs with E. Simulated passenger flights.':
   'W or Gas to drive. A / D to steer. In the Land Cruiser, select 1 before accelerating. Distances are compressed.';
  chart(from,target,air);
 }
 function flights(){
  const list=airlines[carrier.value];
  hub=list.includes(origin.name)?origin:stop('Nairobi');
  options(fly,list.filter(n=>n!==hub.name).map(stop),p=>p.name+'  ·  '+p.code,business.active()?.town||fly.value||'Mombasa');
  $('nyFlight').hidden=carrier.value!=='KQ';refresh();
 }
 const city=$('usCity'),search=$('usSearch');
 const sorted=[...cities].sort((a,b)=>a.name.localeCompare(b.name)||a.state.localeCompare(b.state));
 function dispatchCard(){
  const job=business.usCase(city.value);
  $('usAccept').disabled=!job;
  const p=job?.place;
  $('usCarrier').textContent=p?.local?'Local':'Delta';
  $('usCode').textContent=p?.code||'—';
  $('usClient').textContent=job?.client||'No match';
  $('usLocation').textContent=job?p.district+' · '+p.name+', '+p.state:'';
  $('usTitle').textContent=job?.title||'Try another city';
  $('usFee').textContent=job?money(job.reward):'';
  $('usBrief').textContent=job?job.stage===3?'The suspect is down. Complete the police handover to collect the reward.':job.brief+' Stop the assault and hand the suspect to police.':'';
  $('usAccept').textContent=p?.local&&job.stage<=1?'Start patrol':['Go to JFK','Board at JFK','Resume patrol','Resume handover'][job?.stage||0];
  if(job&&!job.stage&&business.rival.status('patrol/'+job.id)==='stolen')$('usAccept').textContent='Reclaim from Samson';
  $('usSummary').textContent=(job?.index?job.index+' closed here · ':'')+'Fictional routes, license and cases';
 }
 function filterUS(key){
  const q=search.value.trim().toLowerCase();
  const byCode=sorted.filter(p=>p.code.toLowerCase()===q||p.state.toLowerCase()===q);
  const list=byCode.length?byCode:sorted.filter(p=>[p.name,p.district,p.name+', '+p.state].some(x=>x.toLowerCase().includes(q)));
  const preferred=list.find(p=>p.key===key)||list.find(p=>p.name.toLowerCase()===q)||list[0];
  city.replaceChildren(...list.map(p=>new Option(p.name+', '+p.state+'   ·   '+p.code,p.key)));
  city.value=preferred?.key||'';
  $('usCount').textContent='Destinations  /  '+list.length+(list.length===1?' city':' cities');
  dispatchCard();
 }
 function showUS(){
  search.value='';filterUS(business.usCase().id);
  $('usPicks').replaceChildren();
  for(const p of [cities[0],cities[4],cities[8],cities[9],cities[6]]){
   const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>{search.value='';filterUS(p.key);};$('usPicks').append(b);
  }
 }
 search.oninput=()=>filterUS();
 city.onchange=dispatchCard;
 $('usAccept').onclick=()=>business.acceptUS(city.value);
 const showWorld=setupWorld(business,(place,kind,fight)=>{close();chase(place,kind,fight);});
 function showPage(which){
  page=which;$('nyFlight').hidden=true;
  $('balance').textContent=money(business.balance());$('balance').hidden=page==='jobs';
  $('jobPage').hidden=page!=='jobs';$('routePage').hidden=page==='jobs'||page==='us'||page==='world';$('worldPage').hidden=page!=='world';$('usPage').hidden=page!=='us';
  $('atlasTitle').textContent=page==='world'?'World chase':page==='us'?'USA jobs':'Explore Kenya';
  $('regionLabel').textContent=page==='world'?'Special assignment':page==='us'?'JFK  /  United States':origin.name+' / Kenya';
  for(const key of ['air','roads','jobs','us','world'])$(key+'Tab').setAttribute('aria-selected',String(page===key));
  panel.firstElementChild.scrollTop=0;
  if(page==='world'){
   const here=where();
   const key=here.country?here.key:here.state?'us-'+(here.key||'NY-new-york'):game.area?'ke-'+here.id:null;
   showWorld(key,game.riding?.kind);return;
  }
  if(page==='us'){showUS();return;}
  if(page==='jobs'){business.render($('jobPage'));return;}
  const air=page==='air';
  $('roadFields').hidden=$('driveButtons').hidden=air;$('airFields').hidden=$('toGate').hidden=!air;
  if(air)flights();else refresh();
 }
 function open(which='roads'){
  if((game.area?.intl&&game.area.kind!=='town')||!panel.hidden||!$('panel').hidden||!['playing','title'].includes(game.status))return;
  if(where().country&&which==='roads')which='world';
  if(where().state&&which==='roads')which='us';
  origin=where().state||where().country?stop('Nairobi'):where();previous=game.status;game.status=previous==='title'?'title':'paused';
  controls.reset();sound.sync();panel.hidden=false;
  $('regionLabel').textContent=origin.name+' / Kenya';
  const items=places.filter(p=>p!==origin).sort((a,b)=>a.name.localeCompare(b.name));
  const preferred=business.active()?.town||(origin.name==='Nakuru'?'Eldoret':'Nakuru');
  options(road,items,p=>p.name+(p.name!==p.county?' · '+p.county:''),preferred);
  $('quickPicks').replaceChildren();
  for(const name of ['Nairobi','Nakuru','Eldoret','Mombasa','Tatu City'].filter(n=>n!==origin.name)){
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>{road.value=name;refresh();};$('quickPicks').append(b);
  }
  showPage(which);$('atlasClose').focus({preventScroll:true});
 }
 function close(){
  if(panel.hidden)return;
  panel.hidden=true;game.status=previous;controls.reset();sound.sync();focus();
 }
 for(const key of ['air','roads','jobs','us','world'])$(key+'Tab').onclick=()=>showPage(key);
 $('worldQuick').onclick=()=>open('world');
 $('usQuick').onclick=()=>open('us');
 $('explore').onclick=$('journey').onclick=()=>open();
 $('atlasClose').onclick=close;road.onchange=fly.onchange=refresh;carrier.onchange=flights;
 $('homeVisit').onclick=()=>{close();home();};
 $('byCar').onclick=()=>{close();depart(stop(road.value),'sedan');};
 $('byLandCruiser').onclick=()=>{close();depart(stop(road.value),'landcruiser');};
 $('byBike').onclick=()=>{close();depart(stop(road.value),'bike');};
 $('nyFlight').onclick=()=>business.accept('ny');
 $('toGate').onclick=()=>{close();gate(hub,stop(fly.value),carrier.value);};
 panel.addEventListener('click',e=>{if(e.target===panel)close();});
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='KeyT'&&!['SELECT','INPUT'].includes(e.target.tagName)){
   e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)panel.hidden?open():close();
  }else if(!panel.hidden){
   if(e.code==='Escape'){e.preventDefault();close();}
   e.stopImmediatePropagation();
  }
 },true);
 return {close,open,get visible(){return !panel.hidden;}};
}
