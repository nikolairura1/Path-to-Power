(() => {
'use strict';
const $=id=>document.getElementById(id);
const projects={railroad:{name:'Railroad connection',days:540},road:{name:'Road improvements',days:180},school:{name:'Public school',days:365},water:{name:'Waterworks',days:365}};
let context=null;
function state(){return window.holdingGameState()}
function records(){return state().holdings??(state().holdings={})}
function record(id){return records()[id]??{projects:[]}}
function line(parent,label,value){const el=document.createElement('div');el.className='line';const a=document.createElement('span'),b=document.createElement('b');a.textContent=label;b.textContent=value;el.append(a,b);parent.append(el)}
function text(parent,value,tag='p'){const n=document.createElement(tag);n.textContent=value;parent.append(n);return n}
function format(n){return n==null?'Not yet available':n.toLocaleString()}
function render(){if(!context)return;const {id,title,population,county,unitCount,representatives,estimated,settlements=[]}=context;const root=$('holding-body');root.replaceChildren();text(root,title,'h3');line(root,'County',county||'Unknown');line(root,'Population',format(population));if(unitCount!=null)line(root,'Precincts',format(unitCount));text(root,estimated?'1900 population estimate allocated from county census totals.':'Historical county census baseline.','small');if(settlements.length){text(root,'Historical settlements','h3');for(const city of settlements)line(root,city.name,format(city.population)+' (1900)');text(root,'City populations are included in county totals, not additional population.','small')}text(root,'Demographics','h3');for(const name of ['Age distribution','Sex distribution','Race / ethnicity','Occupations','Literacy'])line(root,name,'Not yet imported');text(root,'Economy','h3');line(root,'Household wealth','Not yet imported');line(root,'Property valuation','Not yet imported');line(root,'Economic output','Not yet modeled');text(root,'Infrastructure','h3');const r=record(id);for(const [key,p] of Object.entries(projects)){const existing=r.projects.find(x=>x.type===key);line(root,p.name,existing?existing.status:'Historical status unknown');if(existing)text(root,'Proposed '+existing.date+' · awaiting authority and funding','small')}
text(root,'Development proposals','h3');text(root,'Propose a local improvement. Approval and financing will require the appropriate public authority; proposals do not spend campaign funds or create infrastructure.');
for(const [key,p] of Object.entries(projects)){const b=document.createElement('button');b.textContent='Propose '+p.name.toLowerCase();b.disabled=r.projects.some(x=>x.type===key);b.onclick=()=>{const rec=records()[id]??(records()[id]={projects:[]});if(rec.projects.some(x=>x.type===key))return;rec.projects.push({type:key,status:'Proposed',date:window.holdingGameDate(),durationDays:p.days});window.holdingGameLog(p.name+' proposed for '+title);render()};root.append(b)}
text(root,'Representation','h3');for(const r of representatives||[]){const p=text(root,r.name+' · '+(r.party||'Party unknown'));if(r.url){const a=document.createElement('a');a.href=r.url;a.target='_blank';a.rel='noopener';a.textContent=' Profile';p.append(a)}}if(!representatives?.length)text(root,'No verified officeholder assigned.');
}
window.inspectHolding=function(data){context=data;render();window.openGamePanel('holding')};
window.refreshHolding=render;
})();