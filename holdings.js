(() => {
'use strict';
const $=id=>document.getElementById(id),E=window.PTP;
let context=null;
function state(){return window.holdingGameState()}
function line(parent,label,value){const el=document.createElement('div');el.className='line';const a=document.createElement('span'),b=document.createElement('b');a.textContent=label;b.textContent=value;el.append(a,b);parent.append(el)}
function text(parent,value,tag='p'){const n=document.createElement(tag);n.textContent=value;parent.append(n);return n}
function format(n){return n==null?'Unknown':n.toLocaleString()}
function render(){
 if(!context)return;
 const {id,title,population,county,unitCount,representatives,settlements=[]}=context;
 const root=$('holding-body'),s=state(),bonus=E.developmentBonus(s,(context.economicCounty?.id||id).replace('historical-county:','')),regional=context.precinctRows?E.precinctEconomy(context.economicCounty,context.precinctRows,s.day,bonus):null,econ=regional?(unitCount!=null?regional.county:regional.units[id]):E.economy(context,s.day,bonus),record=s.holdings[id]||{projects:[]};
 root.replaceChildren();text(root,title,'h3');line(root,'County',county||'Unknown');line(root,'Population',format(econ.population));
 if(unitCount!=null)line(root,'Precincts',format(unitCount));
 text(root,unitCount!=null?'County baseline: '+format(population)+' residents; growth is simulated.':'Population apportioned from the county total; growth is simulated.','small');if(econ.area!=null){line(root,'Area',econ.area.toLocaleString(undefined,{maximumFractionDigits:2})+' km²');line(root,'Population density',Math.round(econ.population/econ.area).toLocaleString()+' / km²');line(root,'Urbanization',Math.round(econ.urbanization*100)+' / 100')}
 if(settlements.length){text(root,'Historical settlements','h3');for(const city of settlements)line(root,city.name,format(city.population)+' (1900)')}
 const history=E.holdingHistory(s,(context.economicCounty?.id||id).replace('historical-county:',''),id);text(root,'Population and wealth over time','h3');for(const [key,label] of [['population','Population'],['wealth','Wealth index']]){text(root,label,'small');if(history.length<2){text(root,'Monthly history will appear as time advances.','small');continue}const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 300 95');svg.style.width='100%';const low=Math.min(...history.map(x=>x[key])),high=Math.max(...history.map(x=>x[key])),span=Math.max(1,high-low),pts=history.map((h,i)=>[12+276*i/(history.length-1),75-60*(h[key]-low)/span]);const path=document.createElementNS(svg.namespaceURI,'polyline');path.setAttribute('points',pts.map(x=>x.join(',')).join(' '));path.setAttribute('fill','none');path.setAttribute('stroke','#b5a67b');path.setAttribute('stroke-width','2');svg.append(path);root.append(svg);line(root,'First → latest',Math.round(history[0][key]).toLocaleString()+' → '+Math.round(history.at(-1)[key]).toLocaleString());text(root,'Monthly recorded county history; precinct values apportioned.','small')}
 if(unitCount==null){text(root,'Last general election','h3');const results=E.lastPrecinctResults(s,id);if(!results.length)text(root,'No recorded election yet.','small');for(const r of results){text(root,r.date+' · '+r.chamber+' district '+r.district);const total=r.candidates.reduce((n,x)=>n+x.votes,0);for(const x of r.candidates)line(root,x.name+' · '+x.party,format(x.votes)+' ('+(100*x.votes/Math.max(1,total)).toFixed(1)+'%)');line(root,'Votes cast',format(total));line(root,'Share of residents voting',(100*total/Math.max(1,r.population)).toFixed(1)+'%')}}
 text(root,'Economy','h3');text(root,'Simulated development ratings (0–100)','small');
 for(const key of ['wealth','agriculture','industry','infrastructure','education','development']){
   line(root,key[0].toUpperCase()+key.slice(1),Math.round(econ[key])+' / 100');
   const track=document.createElement('div'),fill=document.createElement('div');
   track.style.cssText='height:5px;background:#202824;margin:3px 0 7px';
   fill.style.cssText='height:100%;background:#b5a67b;width:'+econ[key]+'%';track.append(fill);root.append(track);
 }
 if(econ.wealthUnits!=null)line(root,'Economic wealth units',econ.wealthUnits.toLocaleString());const countyKey=(context.economicCounty?.id||id).replace('historical-county:',''),finance=E.countyFinance(s,countyKey,econ);line(root,'Monthly taxable income','$'+finance.monthlyIncome.toLocaleString());line(root,'Projected monthly flat tax','$'+finance.tax.toLocaleString());line(root,'Estimated farmers',finance.farmers.toLocaleString());line(root,'Scheduled monthly farm subsidy','$'+finance.scheduledSubsidy.toLocaleString());if(unitCount!=null)line(root,'Last farm subsidy received','$'+finance.subsidy.toLocaleString());
 text(root,'Population and income','h3');for(const g of finance.groups){line(root,g.name,format(g.population)+' residents');text(root,'Income '+String.fromCharCode(36)+format(g.income)+' · tax '+String.fromCharCode(36)+format(g.tax)+' · subsidy approval '+g.farmApproval+'%','small')}text(root,'Simulated economic groups, not historical occupational counts.','small');text(root,'Political interests','h3');for(const [key,value] of Object.entries(econ.interests))line(root,key[0].toUpperCase()+key.slice(1),value+' / 100');
 text(root,'Relative influence, not population shares.','small');
 text(root,'Public policy preferences','h3');for(const [key,label] of [['farm','Farm subsidy'],['drink16','Age 16'],['drink18','Age 18'],['drink21','Age 21'],['drinkfree','No drinking age'],['drinkban','Prohibition']])line(root,label,E.publicPolicy(econ,key)+'%');text(root,'Simulated approval estimates; positions are not mutually exclusive.','small');text(root,'Public construction','h3');for(const p of E.fiscal(s).projects.filter(p=>p.county===(context.economicCounty?.id||id).replace('historical-county:','')))line(root,p.type,p.status);text(root,'Development proposals','h3');
 for(const p of record.projects){line(root,E.PROJECTS[p.type]?.name||p.type,p.status);text(root,'Proposed '+p.date+' · awaiting authority and funding','small')}
 text(root,'Proposals require public approval and funding. Campaign funds are not spent.','small');
 for(const [key,p] of Object.entries(E.PROJECTS)){const b=document.createElement('button');b.textContent='Propose '+p.name.toLowerCase();b.disabled=s.event||record.projects.some(x=>x.type===key);b.onclick=()=>{if(E.propose(s,id,title,key)){window.refreshGame?.();render()}};root.append(b)}
 text(root,'Representation','h3');for(const r of representatives||[]){const p=text(root,r.name+' · '+(r.party||'Party unknown'));if(r.url){const a=document.createElement('a');a.href=r.url;a.target='_blank';a.rel='noopener';a.textContent=' Profile';p.append(a)}}
 if(!representatives?.length)text(root,'No verified officeholder assigned.');
}
window.inspectHolding=data=>{context=data;render();window.openGamePanel('holding')};window.refreshHolding=render;
})();
