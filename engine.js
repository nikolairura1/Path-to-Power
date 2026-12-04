((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PTP=api})(globalThis,()=>{
'use strict';
const VERSION=2, START='1902-11-05', TASKS=['Cultivate contacts','Raise funds','Research legislation'];
const characters=Object.freeze([
{id:'p',name:'Thomas Whitfield',education:'University of Texas',profession:'Attorney',years:8,party:'Democratic',office:'Representative-elect'},
{id:'a',name:'Edward Callahan',education:'None',profession:'Editor',years:15,party:'Democratic',office:'Representative-elect'},
{id:'b',name:'James Mercer',education:'University of Texas',profession:'Attorney',years:17,party:'Democratic',office:'Representative-elect'},
{id:'c',name:'Robert Hale',education:'Baylor',profession:'Merchant',years:12,party:'Republican',office:'Representative-elect'}
].map(Object.freeze));

let roster=characters;
function configureRoster(terms,portraits={}){
 const byId=new Map();
 for(const t of terms.filter(t=>t.session===27||t.session===28)){
   const p=byId.get(t.character_id)||{id:t.character_id,name:t.name,party:t.party,education:null,profession:null,years:null,terms:[],home:t.home,profile_url:t.profile_url,portrait:portraits[t.character_id.split(':').pop()]};
   p.terms.push({session:t.session,chamber:t.chamber,district:t.district,counties:t.counties});
   byId.set(p.id,p);
 }
 roster=[...characters,...[...byId.values()].map(p=>({...p,office:p.terms.some(t=>t.session===27)?'27th Legislature member':'28th Legislature member (incoming)'}))];
 return roster.slice();
}
function character(id){return roster.find(c=>c.id===id)}
function player(s){return character(s.playerId)||characters[0]}
function contacts(s){return roster.filter(c=>c.id!==player(s).id&&(s.playerId?c.id.startsWith('tx-lrl:'):['a','b','c'].includes(c.id)))}
function startCareer(id){
 const c=character(id);if(!c||!id.startsWith('tx-lrl:'))return null;
 const s=initial();s.playerId=id;s.money=480;s.opinion={};s.log=[c.name+' begins a political career. Starting campaign funds and relationships are simulated.'];return s;
}
function cultivate(s,id){const c=character(id);if(!c||id===player(s).id||s.event||s.money<10||s.lastVisit?.[id]===s.day)return false;
 s.lastVisit??={};s.lastVisit[id]=s.day;s.money-=10;s.opinion[id]=(s.opinion[id]||0)+5;log(s,'Met with '+c.name+' (+5 relationship; $10 expenses).');return true}

function initial(){return {version:VERSION,day:0,seed:1902,money:480,opinion:{a:0,b:0,c:0},support:[],task:TASKS[0],taskDays:0,event:false,answered:false,publicStanding:0,holdings:{},log:['The election has concluded. The next legislative session approaches.']}}
function date(s){return new Date(Date.UTC(1902,10,5+s.day)).toISOString().slice(0,10)}
function log(s,x){s.log.unshift(date(s)+' — '+x);s.log=s.log.slice(0,100)}
function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function factors(s,c){const p=player(s);return [['Base reluctance',-30],['Same party',c.party&&c.party!=='Unknown'&&c.party===p.party?15:0],['Shared education',c.education&&c.education===p.education?10:0],['Shared profession',c.profession&&c.profession===p.profession?5:0],['Career experience',p.years==null?0:Math.min(16,p.years*2)],['Personal relationship',s.opinion[c.id]??0],['Already committed',s.support.includes(c.id)?-100:0]]}
function score(s,c){return factors(s,c).reduce((n,x)=>n+x[1],0)}
function advance(s){if(s.event)return false;s.day++;s.taskDays++;if(s.taskDays>=7){s.taskDays=0;if(s.task==='Raise funds'){s.money+=40;log(s,'Secretary secured $40 in support.')}else if(s.task===TASKS[0]){for(const c of contacts(s).slice(0,2))s.opinion[c.id]=(s.opinion[c.id]||0)+3;log(s,'Secretary improved legislative relationships.')}else log(s,'Secretary prepared a legislative briefing.')}if(!s.answered&&s.day>=5)s.event=true;return true}
function assign(s,task){if(!TASKS.includes(task))return false;s.task=task;s.taskDays=0;return true}
function resolve(s,i){if(!s.event||!Number.isInteger(i)||i<0||i>2)return false;s.publicStanding+=[8,3,-5][i];const c=contacts(s)[1];if(c)s.opinion[c.id]=(s.opinion[c.id]||0)+[-8,2,8][i];s.event=false;s.answered=true;log(s,['Endorsed stronger railroad regulation.','Proposed a railroad compromise.','Opposed new railroad regulation.'][i]);return true}
function request(s,id){const c=contacts(s).find(c=>c.id===id);if(!c||s.support.includes(id)||s.event)return null;const accepted=rng(s)<1/(1+Math.exp(-score(s,c)/8));if(accepted)s.support.push(id);else s.opinion[id]=(s.opinion[id]||0)-4;log(s,c.name+(accepted?' promised committee support.':' refused committee support.'));return accepted}
function serialize(s){return JSON.stringify(s)}
function deserialize(raw){const s=JSON.parse(raw);if(!s||![1,VERSION].includes(s.version))throw Error('Unsupported save version');if(!Number.isInteger(s.day)||s.day<0||s.day>1000000||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isFinite(s.money)||!Number.isFinite(s.publicStanding)||!TASKS.includes(s.task)||!Number.isInteger(s.taskDays)||s.taskDays<0||s.taskDays>6||!Array.isArray(s.support)||!s.support.every(id=>typeof id==='string'&&(s.playerId?id.startsWith('tx-lrl:'):['a','b','c'].includes(id)))||new Set(s.support).size!==s.support.length||!Array.isArray(s.log)||!s.log.every(x=>typeof x==='string')||(!s.opinion||typeof s.opinion!=='object'||Array.isArray(s.opinion)||!Object.values(s.opinion).every(Number.isFinite)||(!s.playerId&&!['a','b','c'].every(id=>Number.isFinite(s.opinion[id]))))||typeof s.event!=='boolean'||typeof s.answered!=='boolean')throw Error('Invalid save state');if(s.holdings!=null&&(typeof s.holdings!=='object'||Array.isArray(s.holdings)))throw Error('Invalid holdings');s.holdings??={};for(const h of Object.values(s.holdings)){if(!h||!Array.isArray(h.projects))throw Error('Invalid holding projects')}s.version=VERSION;return s}

// Gameplay calibration, not historical economic observations.
// One deterministic profile per historical county. Urbanization uses known city
// population only as a broad signal; no licensed NHGIS extract is distributed.
const clamp=x=>Math.max(0,Math.min(100,x));
const round=x=>Math.round(x*100)/100;
const hash=x=>{let h=2166136261;for(const ch of String(x)){h=Math.imul(h^ch.charCodeAt(0),16777619)}return h>>>0};
function baseline(data){
 const population=Math.max(0,Number(data.population)||0);
 const urban=Math.min(1,(data.settlements||[]).reduce((n,c)=>n+(Number(c.population)||0),0)/Math.max(1,population));
 const density=clamp(Math.log10(1+population)*16);
 const variation=(key,span)=>((hash(data.id+':'+key)%1000)/999-.5)*span;
 const agriculture=clamp(64-urban*45+variation('farm',30));
 const industry=clamp(8+urban*65+density*.19+variation('industry',16));
 const infrastructure=clamp(10+urban*50+density*.27+variation('roads',20));
 const education=clamp(22+urban*35+density*.15+variation('school',16));
 const wealth=clamp(12+agriculture*.24+industry*.34+infrastructure*.19);
 const development=clamp((industry+infrastructure+education+wealth)/4);
 return {population,wealth:round(wealth),agriculture:round(agriculture),industry:round(industry),infrastructure:round(infrastructure),education:round(education),development:round(development)};
}
function economy(data,day){
 const b=baseline(data.economicCounty||data),share=data.economicCounty?Math.max(0,Number(data.population)||0)/Math.max(1,data.economicCounty.population):1,months=Math.max(0,Math.floor(day/30));
 // Recalculate from the immutable baseline: viewing a holding has no effect.
 // A thirty-day simulation month avoids calendar-dependent drift.
 for(let i=0;i<months&&i<2400;i++){
   const growth=.0005+b.infrastructure*.000025+b.industry*.00002;
   b.population*=1+growth;
   b.wealth=clamp(b.wealth+(b.industry+b.agriculture-50)*.003);
   b.industry=clamp(b.industry+b.infrastructure*.002*(1-b.industry/100));
   b.education=clamp(b.education+b.wealth*.0015*(1-b.education/100));
   b.development=clamp((b.industry+b.infrastructure+b.education+b.wealth)/4);
 }
 b.population=Math.round(b.population*share);
 for(const k of ['wealth','agriculture','industry','infrastructure','education','development'])b[k]=round(b[k]);
 return {...b,monthlyRevenue:Math.round(b.population*(.015+b.wealth*.0015)),interests:{farmers:Math.round(b.agriculture),business:Math.round(b.industry),workers:Math.round(b.industry*.7),professionals:Math.round(b.education*.65)}};
}

const METRICS=['wealth','agriculture','industry','infrastructure','education','development'];
function apportion(total,weights){
 const sum=weights.reduce((a,b)=>a+b,0),raw=weights.map(w=>total*(sum?w/sum:1/weights.length)),out=raw.map(Math.floor);
 let left=total-out.reduce((a,b)=>a+b,0);
 const order=raw.map((v,i)=>i).sort((a,b)=>(raw[b]-out[b])-(raw[a]-out[a])||a-b);
 for(let i=0;i<left;i++)out[order[i]]++;
 return out;
}
// Bounded scores with the exact county population-weighted mean (before display rounding).
function distributeRating(target,raw,pop){
 const n=pop.reduce((a,b)=>a+b,0);if(!n)return raw.map(()=>target);
 let lo=-100,hi=100;
 for(let i=0;i<48;i++){const mid=(lo+hi)/2,mean=raw.reduce((s,v,j)=>s+clamp(v+mid)*pop[j],0)/n;if(mean<target)lo=mid;else hi=mid}
 return raw.map(v=>clamp(v+(lo+hi)/2));
}
const regionalCache=new WeakMap();
function precinctEconomy(county,rows,day){
 const month=Math.max(0,Math.floor(day/30));let cached=regionalCache.get(rows);
 if(cached?.month===month&&cached.id===county.id)return cached.result;
 const target=economy(county,day),noise=(id,key)=>(hash(id+':'+key)%1000/999-.5);
 // Small urban precincts have comparable or higher population than large rural ones.
 const weights=rows.map(([id,area,u])=>(.65+1.1*u)*(1+noise(id,'population')*.7));
 const pop=apportion(target.population,weights),metrics={};
 for(const key of METRICS){
   const tilt={wealth:30,agriculture:-60,industry:65,infrastructure:48,education:32,development:42}[key];
   const raw=rows.map(([id,area,u])=>target[key]+tilt*(u-.5)+noise(id,key)*22);
   metrics[key]=distributeRating(target[key],raw,pop);
 }
 const revenue=apportion(target.monthlyRevenue,pop.map((p,i)=>p*(.015+metrics.wealth[i]*.0015)));
 // Additive capital proxy is apportioned independently of the bounded wealth rating.
 const capital=apportion(Math.round(target.population*target.wealth),pop.map((p,i)=>p*metrics.wealth[i]));
 const units={};
 rows.forEach(([id,area,u],i)=>{
   const v=Object.fromEntries(METRICS.map(k=>[k,metrics[k][i]]));
   units[id]={...v,population:pop[i],area,urbanization:u,monthlyRevenue:revenue[i],wealthUnits:capital[i],interests:{farmers:Math.round(v.agriculture),business:Math.round(v.industry),workers:Math.round(v.industry*.7),professionals:Math.round(v.education*.65)}};
 });
 const result={county:{...target,wealthUnits:capital.reduce((a,b)=>a+b,0)},units};
 regionalCache.set(rows,{month,id:county.id,result});return result;
}

const PROJECTS=Object.freeze({railroad:{name:'Railroad connection',days:540},road:{name:'Road improvements',days:180},school:{name:'Public school',days:365},water:{name:'Waterworks',days:365}});
function propose(s,id,title,type){
 if(s.event||typeof id!=='string'||!id||!Object.hasOwn(PROJECTS,type))return false;
 const rec=s.holdings[id]??(s.holdings[id]={projects:[]});
 if(rec.projects.some(p=>p.type===type))return false;
 const p=PROJECTS[type];rec.projects.push({type,status:'Proposed',date:date(s),durationDays:p.days});log(s,p.name+' proposed for '+title);return true;
}
return Object.freeze({VERSION,START,TASKS,PROJECTS,characters,configureRoster,character,player,contacts,startCareer,cultivate,initial,date,log,factors,score,advance,assign,resolve,request,serialize,deserialize,baseline,economy,precinctEconomy,propose});
});
