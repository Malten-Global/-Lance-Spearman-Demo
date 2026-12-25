// Fictional short pursuit courses. All places use the same road scale.
import {cities} from './america.js?v=052';
import {places} from './routes.js?v=050';
const stops=`Africa
Kampala|Uganda|lakes
Entebbe|Uganda|lakes
Kigali|Rwanda|hills
Arusha|Tanzania|savanna
Dar es Salaam|Tanzania|coast
Addis Ababa|Ethiopia|hills
Juba|South Sudan|savanna
Mogadishu|Somalia|coast
Lagos|Nigeria|harbor
Abuja|Nigeria|metro
Accra|Ghana|coast
Dakar|Senegal|harbor
Cairo|Egypt|desert
Casablanca|Morocco|coast
Marrakesh|Morocco|desert
Tunis|Tunisia|coast
Kinshasa|DR Congo|metro
Luanda|Angola|harbor
Lusaka|Zambia|savanna
Harare|Zimbabwe|savanna
Johannesburg|South Africa|metro
Cape Town|South Africa|harbor
Durban|South Africa|coast
North America
Toronto|Canada|lakes
Vancouver|Canada|harbor
Montreal|Canada|metro
Calgary|Canada|hills
Mexico City|Mexico|metro
Cancún|Mexico|coast
Guatemala City|Guatemala|hills
Panama City|Panama|harbor
Kingston|Jamaica|coast
Santo Domingo|Dominican Republic|coast
South America
Rio de Janeiro|Brazil|coast
São Paulo|Brazil|metro
Buenos Aires|Argentina|harbor
Montevideo|Uruguay|coast
Lima|Peru|desert
Santiago|Chile|hills
Bogotá|Colombia|hills
Quito|Ecuador|hills
Cartagena|Colombia|harbor
Europe
London|United Kingdom|metro
Manchester|United Kingdom|metro
Edinburgh|United Kingdom|hills
Dublin|Ireland|harbor
Paris|France|metro
Marseille|France|coast
Rome|Italy|metro
Milan|Italy|metro
Amsterdam|Netherlands|harbor
Rotterdam|Netherlands|harbor
Brussels|Belgium|metro
Madrid|Spain|hills
Barcelona|Spain|coast
Lisbon|Portugal|harbor
Berlin|Germany|metro
Frankfurt|Germany|metro
Hamburg|Germany|harbor
Vienna|Austria|hills
Zurich|Switzerland|lakes
Warsaw|Poland|metro
Prague|Czechia|hills
Copenhagen|Denmark|harbor
Stockholm|Sweden|harbor
Visby|Sweden|coast
Oslo|Norway|hills
Athens|Greece|coast
Istanbul|Türkiye|harbor
Asia
Dubai|United Arab Emirates|desert
Abu Dhabi|United Arab Emirates|desert
Riyadh|Saudi Arabia|desert
Doha|Qatar|desert
Amman|Jordan|hills
Mumbai|India|coast
New Delhi|India|metro
Bengaluru|India|metro
Karachi|Pakistan|harbor
Dhaka|Bangladesh|metro
Bangkok|Thailand|metro
Singapore|Singapore|harbor
Kuala Lumpur|Malaysia|metro
Jakarta|Indonesia|coast
Manila|Philippines|coast
Hanoi|Vietnam|lakes
Hong Kong|China|harbor
Shanghai|China|metro
Beijing|China|metro
Seoul|South Korea|metro
Taipei|Taiwan|hills
Tokyo|Japan|metro
Osaka|Japan|harbor
Oceania
Sydney|Australia|harbor
Melbourne|Australia|coast
Perth|Australia|coast
Brisbane|Australia|south
Auckland|New Zealand|harbor
Wellington|New Zealand|hills
Suva|Fiji|coast`;
const list=[];
function add(key,name,country,region,zone,sub=''){
 const id=list.length;
 list.push(Object.freeze({id,key,name,country,zone,region,sub,
  reward:80000+5000*(id%7),label:name+(sub?', '+sub:'')+' · '+country}));
}
const zones={central:'savanna',north:'desert',rift:'hills',lake:'lakes',highlands:'hills',coast:'coast'};
for(const p of places)add('ke-'+p.id,p.name,'Kenya','Africa',zones[p.zone]||'savanna');
for(const p of cities)add('us-'+p.key,p.name,'USA','North America',p.zone,p.state);
let region;
for(const line of stops.split('\n')){
 if(!line.includes('|')){region=line;continue;}
 const [name,country,zone]=line.split('|');
 add(country+'-'+name,name,country,region,zone);
}
export const courses=Object.freeze(list);
const lookup=new Map(courses.map(p=>[p.key,p]));
export const courseByKey=key=>lookup.get(key);
export const rides=['sedan','landcruiser','bike'];
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

export function setupWorld(business,launch){
 const el=id=>document.getElementById(id);
 const map=el('worldCity'),query=el('worldSearch'),region=el('worldRegion'),car=el('worldRide');
 const regions=[...new Set(courses.map(c=>c.region))];
 const alphabetical=[...courses].sort((a,b)=>a.label.localeCompare(b.label));
 function detail(){
  const p=courseByKey(map.value);
  const claim=p?business.rival.status(p.key):'';
  el('startChase').disabled=el('challengeSamson').disabled=!p;
  el('startChase').textContent=claim==='stolen'?'Recover contract':claim==='returned'?'Start recovered chase':'Start chase';
  el('challengeSamson').hidden=claim==='stolen';
  el('claimNotice').textContent=claim==='stolen'?'Samson took this job. Pin him to reclaim it.':
   claim==='risk'?'Samson is tracking your next contract.':claim==='returned'?'Contract recovered. Win the chase to collect.':'Challenge Samson for this contract.';
  el('worldName').textContent=p?.name||'No match';
  el('worldFee').textContent=p?'KSh '+p.reward.toLocaleString('en-US'):'';
  el('worldPlace').textContent=p?[p.sub,p.country,p.region].filter(Boolean).join('  /  '):'Try a different city or region';
  el('worldCarNote').textContent=car.value==='landcruiser'?'Start in first with X. Shift up with X and down with Z.':'Automatic gears · Hold W or Gas to accelerate.';
 }
 function filter(preferred){
  const q=norm(query.value);
  const result=alphabetical.filter(p=>(!region.value||p.region===region.value)&&norm(p.label).includes(q));
  map.replaceChildren(...result.map(p=>new Option(p.label,p.key)));
  map.value=(result.find(p=>p.key===preferred)||result.find(p=>norm(p.name)===q)||result[0])?.key||'';
  el('worldCount').textContent='Location  ·  '+result.length+' available';
  detail();
 }
 region.onchange=query.oninput=()=>filter();
 car.onchange=map.onchange=detail;
 el('challengeSamson').onclick=()=>{
  const p=courseByKey(map.value);
  if(p&&rides.includes(car.value))launch(p,car.value,true);
 };
 el('startChase').onclick=()=>{
  const p=courseByKey(map.value);
  if(p&&rides.includes(car.value))launch(p,car.value);
 };
 return (preferred,kind)=>{
  const record=business.chaseRecord();
  const selected=courseByKey(preferred)||courseByKey(record.last)||courses[0];
  query.value='';
  region.replaceChildren(...['',...regions].map(r=>new Option(r||'All regions',r)));
  region.value='';car.value=kind||record.ride||'sedan';
  const held=business.rival.snapshot().held.filter(id=>courseByKey(id));
  const last=courseByKey(held.at(-1)),resume=el('heldContract');
  resume.hidden=!last;
  if(last){
   resume.textContent='Stolen job   /   '+last.name+'   ›';
   resume.onclick=()=>{region.value='';query.value='';filter(last.key);};
  }
  el('worldTotals').textContent=record.closed+' cleared  /  '+courses.length+' locations';
  filter(selected.key);
  const picks=el('worldPicks');picks.replaceChildren();
  for(const name of ['Nairobi','Baltimore','London','Tokyo','Sydney','Rio de Janeiro']){
   const p=courses.find(c=>c.name===name);
   const b=document.createElement('button');b.textContent=name;
   b.onclick=()=>{region.value='';query.value='';filter(p.key);};
   picks.append(b);
  }
 };
}
