// The save only stores claims on existing contracts. The board supplies the
// destination and prize. Recovering a contract never pays out the mission fee.
import {courseByKey,courses,rides} from './world.js?v=058';
import {places} from './routes.js?v=050';
export function createRivalry(raw,save,kenyan,american,closed){
 const held=new Set(),returned=new Set();
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:0;
 function terms(id){
  if(typeof id!=='string')return;
  if(id.startsWith('protection/')){
   const job=kenyan(id.slice(11));
   if(job?.type!=='contract')return;
   const town=places.find(p=>p.name===job.town);
   if(town)return {id,job,place:courseByKey('ke-'+town.id),title:'Protection',reward:job.reward};
  }else if(id.startsWith('patrol/')){
   const job=american(id.slice(7));
   if(job)return {id,job,place:courseByKey('us-'+job.id),title:job.title,reward:job.reward};
  }else{
   const place=courseByKey(id);
   if(place)return {id,place,title:'World chase',reward:place.reward};
  }
 }
 for(const [key,set] of [['held',held],['returned',returned]]){
  for(const id of Array.isArray(raw?.[key])?raw[key]:[]){
   if(terms(id)&&!held.has(id))set.add(id);
  }
 }
 const record={wins:count(raw?.wins),losses:count(raw?.losses),ride:rides.includes(raw?.ride)?raw.ride:'sedan',
  takenAt:raw?.takenAt===closed()?closed():-1};
 function snapshot(){return {...record,held:[...held],returned:[...returned]};}
 function status(id){
  if(held.has(id))return 'stolen';
  if(returned.has(id))return 'returned';
  const c=terms(id);if(!c)return '';
  if(c.job?.us)return !c.job.stage&&c.job.index%2===1?'risk':'';
  if(c.job)return ['c2','c4','c6'].includes(c.job.id)?'risk':'';
  return closed()%2===1&&record.takenAt!==closed()?'risk':'';
 }
 function take(id,ride){
  const c=terms(id);if(!c)return;
  if(rides.includes(ride))record.ride=ride;
  if(!c.job)record.takenAt=closed();
  returned.delete(id);held.delete(id);held.add(id);save();
  return {...c,ride:record.ride};
 }
 function resolve(id,won){
  if(!held.has(id))return false;
  if(won){held.delete(id);returned.add(id);record.wins++;}
  else record.losses++;
  save();return true;
 }
 function release(id){returned.delete(id);}
 return {snapshot,status,take,resolve,release,terms,latest:()=>[...held].at(-1)||courses[0].key,toJSON:snapshot};
}
