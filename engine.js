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
function canonicalParty(name){return /^democratic(?: party)?$/i.test(String(name).trim())?'Democrat':name}
function configureRoster(terms,portraits={}){
 const byId=new Map();
 const target=terms.some(t=>t.session===28)?28:27;
 for(const t of terms.filter(t=>t.session===target)){
   const p=byId.get(t.character_id)||{id:t.character_id,name:t.name,party:canonicalParty(t.party),education:null,profession:null,years:null,terms:[],home:t.home,profile_url:t.profile_url,portrait:portraits[t.character_id.split(':').pop()]};
   p.terms.push({session:t.session,chamber:t.chamber,district:t.district,counties:t.counties});
   byId.set(p.id,p);
 }
 roster=[...characters,{id:'tx-lrl:governor-sayers',name:'Joseph Draper Sayers',party:'Democrat',office:'Governor of Texas',executive:true,portrait:'https://www.lrl.texas.gov/scanned/members/photos/large/S/Sayers%2C-Joseph.jpg',home:'Bastrop',terms:[],education:null,profession:null,years:null},...[...byId.values()].map(p=>({...p,office:target===28?'28th Legislature member':'27th Legislature member'}))];
 return roster.slice();
}
function character(id){if(typeof id==='string'&&id.startsWith('staff:'))return staffCandidate(id);const found=roster.find(c=>c.id===id);if(found)return found;if(typeof id==='string'&&(id.startsWith('tx-lrl:challenger:')||id.startsWith('tx-lrl:opposition:')||id.startsWith('tx-lrl:opposition-challenger:'))){const opposition=id.startsWith('tx-lrl:opposition');const prefix=id.startsWith('tx-lrl:opposition-challenger:')?'tx-lrl:opposition-challenger:':opposition?'tx-lrl:opposition:':'tx-lrl:challenger:';const original=roster.find(c=>c.id===id.slice(prefix.length));if(original){const first=['William','Charles','James','Robert','Edward','Thomas','Henry','Samuel'],last=['Hayes','Morgan','Bennett','Reed','Foster','Brooks','Parker','Mitchell'];return {...original,id,name:first[hash(id)%first.length]+' '+last[hash(id+'surname')%last.length]+' (simulated)',portrait:'assets/default-portrait.svg',profile_url:null,party:opposition?(original.party==='Democrat'?'Republican':'Democrat'):original.party,office:'Simulated challenger'}}}return undefined}
const observerCharacter={id:'observer',name:'Observer',party:'None',office:'Non-playing observer',terms:[]};
function player(s){if(s.observer)return observerCharacter;const raw=character(s.playerId)||characters[0],p={...raw,party:s.electionState?.membership?.[raw.id]??raw.party};if(!s.playerId)return p;const held=legislativeTitles(s).find(t=>t.holder===p.id);if(held)return {...p,terms:held.terms,office:held.name,executive:false};if(p.executive)return p;return {...p,terms:[],office:'Private citizen',executive:false}}
function startObserver(){const s=initial();s.observer=true;s.answered=true;s.log=['Observer mode: autonomous political simulation.'];return s}
function contacts(s){const extra=Object.values(s.electionState?.officeholders||{}).filter(id=>id.includes(':challenger:')||id.includes(':opposition:')||id.includes(':opposition-challenger:')).map(character).filter(Boolean);return [...roster,...extra].map(c=>({...c,party:s.electionState?.membership?.[c.id]??c.party})).filter(c=>c.id!==player(s).id&&((s.playerId||s.observer)?c.id.startsWith('tx-lrl:'):['a','b','c'].includes(c.id)))}
function startCareer(id){
 const c=character(id);if(!c||!id.startsWith('tx-lrl:'))return null;
 const s=initial();s.playerId=id;s.money=480;s.opinion={};s.log=[c.name+' begins a political career. Starting campaign funds and relationships are simulated.'];return s;
}
function cultivate(s,id){const c=character(id);if(!c||id===player(s).id||s.event||s.money<10||s.lastVisit?.[id]===s.day)return false;
 s.lastVisit??={};s.lastVisit[id]=s.day;s.money-=10;recordOpinion(s,id,5,'Personal meeting');log(s,'Met with '+c.name+' (+5 relationship; $10 expenses).');return true}


const STAFF_ROLES=Object.freeze({
chief:{name:'Chief of Staff',skill:'administration',salary:24,tasks:{coordinate:'Coordinate the council',outreach:'Cultivate a politician'}},
treasurer:{name:'Treasurer',skill:'finance',salary:18,tasks:{fundraise:'Raise campaign funds'}},
campaign:{name:'Campaign Manager',skill:'organization',salary:24,tasks:{organize:'Organize the active campaign',outreach:'Cultivate a politician'}},
liaison:{name:'Legislative Liaison',skill:'diplomacy',salary:20,tasks:{lobby:'Lobby on a pending bill',outreach:'Cultivate a politician',coalition:'Seek support for a political goal'}},
press:{name:'Press Secretary',skill:'communication',salary:16,tasks:{publicity:'Improve public reputation'}},
policy:{name:'Policy Adviser',skill:'research',salary:18,tasks:{research:'Prepare a policy briefing',review:'Research a pending bill'}}
});
function staffCandidate(id){const m=/^staff:(\d+)$/.exec(id);if(!m)return null;const n=Number(m[1]);if(n>=24)return null;const first=['Arthur','Thomas','William','Henry','Charles','Edward','George','Robert','James','Samuel','Frank','Walter'],last=['Hale','Bennett','Reed','Foster','Morgan','Brooks','Parker','Mitchell','Ward','Harrison','Clark','Ellis'];const skills=Object.fromEntries(['administration','finance','organization','diplomacy','communication','research'].map(k=>[k,30+hash(id+':'+k)%61]));return {id,name:first[n%12]+' '+last[(n*5+Math.floor(n/12))%12],portrait:'assets/default-portrait.svg',party:['Democrat','Republican','Independent','Populist'][hash(id+':party')%4],skills,experience:1+hash(id+':experience')%19,ambition:['Public office','Political influence','Professional advancement','Financial security'][hash(id+':ambition')%4],baseLoyalty:35+hash(id+':loyalty')%41,simulated:true}}
function staffCouncil(s){return s.council??(s.council={positions:{},history:[],lastPayroll:s.day,totalPaid:0,totalRaised:0,briefings:[]})}
function staffApplicants(s,role){const spec=STAFF_ROLES[role];if(!spec)return [];const used=new Set(Object.values(s.council?.positions||{}).map(x=>x.person));return Array.from({length:24},(_,n)=>staffCandidate('staff:'+n)).filter(c=>!used.has(c.id)).map(c=>({...c,opinion:s.opinion[c.id]||0,salary:spec.salary+Math.floor((c.skills[spec.skill]-30)/15)*3})).sort((a,b)=>b.skills[spec.skill]-a.skills[spec.skill]||a.name.localeCompare(b.name))}
function staffHire(s,role,id){if(s.observer||!s.playerId||s.event||currentEvent(s)||!STAFF_ROLES[role]||s.council?.positions?.[role])return false;const c=staffApplicants(s,role).find(c=>c.id===id);if(!c||s.money<c.salary)return false;const council=staffCouncil(s);s.money-=c.salary;council.totalPaid+=c.salary;council.positions[role]={person:id,salary:c.salary,loyalty:Math.min(100,c.baseLoyalty+(c.party===player(s).party?10:0)),hired:s.day,paidThrough:s.day+30,task:null,target:null,progress:0,completed:0};council.history.push({day:s.day,person:id,role,action:'Hired'});log(s,c.name+' hired as '+STAFF_ROLES[role].name+' ($'+c.salary+'/month).');return true}
function staffDismiss(s,role){const p=s.council?.positions?.[role];if(!p||s.event||currentEvent(s))return false;const c=staffCandidate(p.person);staffCouncil(s).history.push({day:s.day,person:p.person,role,action:'Dismissed'});delete s.council.positions[role];recordOpinion(s,p.person,-10,'Dismissed from staff');log(s,c.name+' dismissed.');return true}
function staffTargets(s,task){if(task==='outreach')return contacts(s).map(c=>({id:c.id,label:c.name+' · '+c.party}));if(task==='lobby'||task==='review')return pendingBills(s).filter(b=>b.stage!=='governor'||task==='review').map(b=>({id:b.id,label:b.title+' · '+b.stage}));if(task==='coalition')return activeGoals(s).map(g=>({id:g.id,label:goalTitle(s,g)}));return []}
function staffAssign(s,role,task,target=null){const p=s.council?.positions?.[role];if(!p||s.event||currentEvent(s))return false;if(task===null||task==='idle'){p.task=null;p.target=null;p.progress=0;return true}if(!Object.hasOwn(STAFF_ROLES[role].tasks,task))return false;if(['outreach','lobby','review','coalition'].includes(task)&&!staffTargets(s,task).some(x=>x.id===target))return false;if(task==='organize'&&!['primary','general'].includes(s.electionState?.candidacy?.stage))return false;if(p.task===task&&p.target===target)return true;p.task=task;p.target=target;p.progress=0;return true}
function staffEffectiveness(s,role){const p=s.council?.positions?.[role],c=p&&staffCandidate(p.person);if(!c)return 0;const chief=s.council.positions.chief,chiefBonus=role!=='chief'&&chief?.task==='coordinate'?Math.floor(staffCandidate(chief.person).skills.administration/20):0;return Math.max(1,Math.round(c.skills[STAFF_ROLES[role].skill]*(.5+p.loyalty/200)+chiefBonus))}
function staffTick(s){if(!s.playerId||s.observer||!s.council)return;const council=staffCouncil(s);for(const [role,p] of Object.entries(council.positions)){const c=staffCandidate(p.person);if(!c){delete council.positions[role];continue}if(s.day>=p.paidThrough){if(s.money<p.salary){council.history.push({day:s.day,person:p.person,role,action:'Resigned: unpaid salary'});delete council.positions[role];notify(s,'Staff resignation',c.name+' resigned because you could not pay the salary.');continue}s.money-=p.salary;council.totalPaid+=p.salary;p.paidThrough+=30;p.loyalty=Math.min(100,p.loyalty+1)}if(!p.task)continue;if(role==='chief'&&s.diplomacy?.staffJob)continue;const effect=staffEffectiveness(s,role),duration=p.task==='research'||p.task==='review'?14:7;p.progress++;if(p.progress<duration)continue;p.progress=0;p.completed++;let result='';const amount=Math.max(1,Math.round(effect/20));
switch(p.task){
case 'coordinate':p.loyalty=Math.min(100,p.loyalty+1);result='coordinated the council';break;
case 'fundraise':{const raised=12+Math.round(effect*.55);s.money+=raised;council.totalRaised+=raised;result='raised $'+raised;break}
case 'outreach':if(!character(p.target)){p.task=null;break}recordOpinion(s,p.target,amount,'Staff outreach');result='improved relations with '+character(p.target).name+' (+'+amount+')';break;
case 'organize':{const es=electionState(s);if(!['primary','general'].includes(es.candidacy?.stage)){p.task=null;break}const o=es.outreach[s.playerId]??(es.outreach[s.playerId]={score:0,last:-100});const before=o.score;o.score=Math.min(30,o.score+amount);result='organized campaign supporters (+'+(o.score-before)+' outreach)';if(o.score===30)p.task=null;break}
case 'lobby':{const b=pendingBills(s).find(b=>b.id===p.target);if(!b||b.stage==='governor'){p.task=null;break}const eligible=voters(s,b).filter(x=>x.id!==s.playerId&&billIntention(s,b,x).vote!=='yes').sort((a,b1)=>billIntention(s,b,b1).score-billIntention(s,b,a).score).slice(0,2);const l=legislature(s);l.influence??={};for(const x of eligible){const k=b.id+':'+x.id;l.influence[k]=Math.min(35,(l.influence[k]||0)+amount*2)}result=eligible.length?'lobbied '+eligible.map(x=>x.name).join(' and ')+' on '+b.title:'found no additional opponents to lobby';break}
case 'coalition':{const g=activeGoals(s).find(g=>g.id===p.target);if(!g){p.task=null;break}const candidates=contacts(s).map(x=>({x,q:offerCheck(s,x.id,g.id,{kind:'none'})})).filter(x=>x.q.ok&&x.q.accepts).sort((a,b)=>b.q.score-a.q.score);const best=candidates[0];if(best){negotiate(s,best.x.id,g.id,{kind:'none'});result='secured voluntary support from '+best.x.name}else result='found no willing supporter for '+goalTitle(s,g);break}
case 'publicity':s.publicStanding+=amount;result='improved public standing (+'+amount+')';break;
case 'research':{const key=Object.keys(BILL_TYPES).filter(k=>!isBylaw(k))[hash(p.person+':'+s.day)%Object.keys(BILL_TYPES).filter(k=>!isBylaw(k)).length];council.briefings.push({day:s.day,person:p.person,title:BILL_TYPES[key],body:'Prepared policy analysis for '+BILL_TYPES[key]+'.',type:key});result='prepared a '+BILL_TYPES[key]+' briefing';break}
case 'review':{const b=pendingBills(s).find(b=>b.id===p.target);if(!b){p.task=null;break}const f=forecastBill(s,b);council.briefings.push({day:s.day,person:p.person,title:b.title,body:billBriefing(s,b).effect+' Current projected votes: '+f.tally.yes+' yea, '+f.tally.no+' nay, '+f.tally.abstain+' abstain.',bill:b.id});result='prepared a voting analysis of '+b.title;p.task=null;break}
}if(result){council.history.push({day:s.day,person:p.person,role,action:result});log(s,c.name+' '+result+'.')}council.history=council.history.slice(-100);council.briefings=council.briefings.slice(-20)}}
function staffMonthlyCost(s){return Object.values(s.council?.positions||{}).reduce((n,p)=>n+p.salary,0)}

function initial(){return {version:VERSION,day:0,seed:1902,money:480,opinion:{a:0,b:0,c:0},support:[],task:TASKS[0],taskDays:0,event:false,answered:false,publicStanding:0,holdings:{},log:['The election has concluded. The next legislative session approaches.']}}
function advanceHour(s){if(s.event||currentEvent(s))return false;s.hour=(s.hour||0)+1;if(s.hour>=24){s.hour=0;return advance(s)}return true}
function date(s){return new Date(Date.UTC(1902,10,5+s.day)).toISOString().slice(0,10)}
function log(s,x){s.log.unshift(date(s)+' — '+x);s.log=s.log.slice(0,100)}
function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function factors(s,c){const p=player(s);return [['Base reluctance',-30],['Same party',c.party&&c.party!=='Unknown'&&c.party===p.party?15:0],['Shared education',c.education&&c.education===p.education?10:0],['Shared profession',c.profession&&c.profession===p.profession?5:0],['Career experience',p.years==null?0:Math.min(16,p.years*2)],['Personal relationship',s.opinion[c.id]??0],['Already committed',s.support.includes(c.id)?-100:0]]}
function score(s,c){return factors(s,c).reduce((n,x)=>n+x[1],0)}
function advance(s){if(s.event||currentEvent(s))return false;s.day++;if((s.observer||s.playerId)&&s.autonomy!==false)calendarTick(s);fiscalTick(s);if((s.observer||s.playerId)&&s.autonomy!==false)tickWorld(s);if(s.observer){tickLegislature(s);return true}const busy=!!s.diplomacy?.staffJob;tickDiplomacy(s);tickLegislature(s);if(s.playerId){staffTick(s)}else if(!busy)s.taskDays++;if(!s.playerId&&s.taskDays>=7){s.taskDays=0;if(s.task==='Raise funds'){s.money+=40;log(s,'Secretary secured $40 in support.')}else if(s.task===TASKS[0]){for(const c of contacts(s).slice(0,2))recordOpinion(s,c.id,3,'Staff outreach');log(s,'Secretary improved legislative relationships.')}else log(s,'Secretary prepared a legislative briefing.')}if(!s.answered&&s.day>=5)s.event=true;return true}
function assign(s,task){if(s.diplomacy?.staffJob||!TASKS.includes(task))return false;s.task=task;s.taskDays=0;return true}
function resolve(s,i){if(!s.event||!Number.isInteger(i)||i<0||i>2)return false;s.publicStanding+=[8,3,-5][i];const c=contacts(s)[1];if(c)recordOpinion(s,c.id,[-8,2,8][i],'Railroad event position');s.event=false;s.answered=true;policyAction(s,'rail',i===0?'yes':i===2?'no':'compromise');log(s,['Endorsed stronger railroad regulation.','Proposed a railroad compromise.','Opposed new railroad regulation.'][i]);return true}
function request(s,id){const c=contacts(s).find(c=>c.id===id);if(!c||s.support.includes(id)||s.event)return null;const accepted=score(s,c)>=0;if(accepted)s.support.push(id);else recordOpinion(s,id,-4,'Rejected support request');log(s,c.name+(accepted?' promised committee support.':' refused committee support.'));return accepted}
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
function economy(data,day,bonus=null){return economyFromBaseline(baseline(data.economicCounty||data),day,bonus,data.economicCounty?Math.max(0,Number(data.population)||0)/Math.max(1,data.economicCounty.population):1)}
function economyFromBaseline(base,day,bonus=null,share=1){const b={...base},months=Math.max(0,Math.floor(day/30));
 // Recalculate from the immutable baseline: viewing a holding has no effect.
 // A thirty-day simulation month avoids calendar-dependent drift.
 for(let i=0;i<months&&i<2400;i++){
   const tax=bonus?.taxHistory?.[i]??bonus?.taxRate??0;const growth=.0005+b.infrastructure*.000025+b.industry*.00002-tax*.018;
   b.population*=1+growth;
   b.wealth=clamp(b.wealth+(b.industry+b.agriculture-50)*.003-tax*1.5);
   b.industry=clamp(b.industry+b.infrastructure*.002*(1-b.industry/100));
   b.education=clamp(b.education+b.wealth*.0015*(1-b.education/100));
   b.development=clamp((b.industry+b.infrastructure+b.education+b.wealth)/4);
 }
 if(bonus){for(const k of ['wealth','infrastructure','education'])b[k]=clamp(b[k]+(bonus[k]||0));b.development=clamp((b.industry+b.infrastructure+b.education+b.wealth)/4)}b.population=Math.round(b.population*share);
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
function precinctEconomy(county,rows,day,bonus=null){
 const month=Math.max(0,Math.floor(day/30));let cached=regionalCache.get(rows);
 if(cached?.month===month&&cached.id===county.id&&cached.bonus===JSON.stringify(bonus))return cached.result;
 const target=economy(county,day,bonus),noise=(id,key)=>(hash(id+':'+key)%1000/999-.5);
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
 regionalCache.set(rows,{month,id:county.id,bonus:JSON.stringify(bonus),result});return result;
}


const GOALS=Object.freeze({electioncalendar:{title:'Change general election date',need:7,days:90},
 farm:{title:'Support agricultural subsidies',need:6,days:90},
 approval:{title:'Reform bill introduction rules',need:5,days:30},drink16:{title:'Lower drinking age to 16',need:6,days:90},drink18:{title:'Set drinking age to 18',need:6,days:90},drink21:{title:'Raise drinking age to 21',need:6,days:90},drinkfree:{title:'Abolish drinking age',need:6,days:90},drinkban:{title:'Prohibit alcohol',need:6,days:90},
 chairrule:{title:'Reform committee chair appointments',need:8,days:90},
 committee:{title:'Secure a committee appointment',need:5,days:60},
 rail:{title:'Advance railroad regulation',need:8,days:90},
 schools:{title:'Build support for public education',need:6,days:90},
 roads:{title:'Build support for road funding',need:6,days:90},
 nomination:{title:'Build a nomination coalition',need:10,days:120},
 taxes:{title:'Build support for tax reform',need:7,days:90}
});
const DONORS=Object.freeze([{id:'farm',name:'Agricultural association',amount:50,preference:'roads'},{id:'trade',name:'Merchants association',amount:75,preference:'rail'},{id:'prof',name:'Professional network',amount:40,preference:'schools'}]);
function diplomacy(s){return s.diplomacy??(s.diplomacy={goals:[],deals:[],donations:[],attempts:{},npcSupport:{},staffJob:null,credibility:0,sequence:0})}
function activeGoals(s){return diplomacy(s).goals.filter(g=>g.status==='active')}
function createGoal(s,type){const d=diplomacy(s);if(s.event||!Object.hasOwn(GOALS,type)||activeGoals(s).length>=3||activeGoals(s).some(g=>g.type===type))return false;
 d.goals.push({id:'g'+(++d.sequence),type,subject:{kind:type==='committee'?'committee':type==='nomination'?'nomination':'policy',id:type,prototype:true},start:s.day,status:'active',support:[]});log(s,'New political goal: '+GOALS[type].title);return true}
function policyPreference(c,type){const local=constituency(c),base=hash(c.id+':policy:'+type)%41-20;const impact=local?({farm:(publicPolicy(local,'farm')-50)*1.5,rail:(local.agriculture-local.industry)*.65,schools:(65-local.education)*.5,roads:(65-local.infrastructure)*.5,taxes:(50-local.wealth)*.5}[type]||0):0;return Math.round(base+impact)}
function ambitions(c){const keys=Object.keys(GOALS).filter(k=>!c.executive||!['committee','chairrule'].includes(k));return keys.slice().sort((a,b)=>policyPreference(c,b)-policyPreference(c,a)||a.localeCompare(b)).slice(0,3)}
function goalProgress(s,g){if(g.subject?.kind==='speaker-support')return {support:g.support.length,required:Math.floor(chamberMembers(s,'house').length/2)+1,days:s.day-g.start,requiredDays:Math.max(1,g.subject.day-g.start)};if(g.subject?.kind==='party-chair')return {support:g.support.length,required:Math.floor(partyMembers(s,g.subject.id).length/2)+1,days:s.day-g.start,requiredDays:Math.max(1,g.subject.day-g.start)};if(g.subject?.kind==='speaker'||g.subject?.kind==='chair'){const need=g.subject.kind==='speaker'?Math.floor(chamberMembers(s,'house').length/2)+1:appointmentForecast(s,g).required;return {support:g.support.length,required:need,days:s.day-g.start,requiredDays:g.subject.day-g.start}}const spec=GOALS[g.type],b=g.subject?.kind==='bill'?legislature(s).bills.find(b=>b.id===g.subject.id):null;return {support:g.support.length,required:b?Math.floor(chamberMembers(s,b.chamber).length/2)+1:spec.need,days:s.day-g.start,requiredDays:b?Math.max(1,(b.voteDay??s.day+30)-g.start):spec.days}}
function offerCheck(s,id,goalId,offer){
 const c=contacts(s).find(c=>c.id===id),d=diplomacy(s),g=activeGoals(s).find(g=>g.id===goalId);
 if(g?.subject?.kind==='party-chair'&&(!partyMembers(s,g.subject.id).some(m=>m.id===id)||partyContest(s,g.subject.id)?.status!=='pending'||partyContest(s,g.subject.id)?.pledges[id]))return {ok:false,reason:'Not an eligible convention delegate'};
 if(g?.subject?.kind==='bill'&&(!holdsSeat(s,id)||chamberOf(c)!==legislature(s).bills.find(b=>b.id===g.subject.id)?.chamber))return {ok:false,reason:'This politician cannot vote in that chamber'};
 if(g?.subject?.kind==='speaker-support'&&(institutions(s).house.election?.status!=='pending'||!institutions(s).house.election.candidates.includes(g.subject.id)||institutions(s).house.election.lobbied?.[id]))return {ok:false,reason:'Election unavailable or voter already pledged'};if(['speaker','speaker-support'].includes(g?.subject?.kind)&&!chamberMembers(s,'house').some(x=>x.id===id))return {ok:false,reason:'Only House members elect the Speaker'};if(g?.subject?.kind==='chair'&&(chamberOf(c)!=='house'||(g.subject.rule==='speaker'&&institutions(s).house.leader!==id)))return {ok:false,reason:'This politician has no appointment authority'};
 if(!c||!g||s.event||g.support.includes(id))return {ok:false,reason:'Unavailable or already committed'};
 
 const f=factors(s,c).filter(x=>x[0]!=='Already committed');if(g.subject?.kind==='bill'){const b=legislature(s).bills.find(b=>b.id===g.subject.id);if(b)f.push(['Bill-specific policy position',Math.round(billIntention(s,b,c).score*.65)])}if(g.subject?.kind==='speaker-support')f.push(['Candidate preference',Math.round((speakerSeats(s,g.subject.id).find(x=>x.id===id)?.score||0)*.65)]);if(g.subject?.kind==='speaker')f.push(['Speaker preference',Math.round(speakerSeats(s).find(x=>x.id===id)?.score||0)]);if(g.subject?.kind==='chair')f.push(['Appointment preference',appointmentIntention(s,g,c).score]);f.push(['Credibility',d.credibility],['Shared objective',ambitions(c).includes(g.type)?18:0]);
 if(offer.kind==='signbill'){const b=pendingBills(s).find(b=>b.id===offer.target&&b.sponsor===id);if(!player(s).executive||!b||isBylaw(b.type)||d.deals.some(x=>x.status==='pending'&&x.obligation?.subject===b.id))return {ok:false,reason:'No eligible executive promise'};f.push(['Promise executive signature',45]);}else if(offer.kind==='partyvote'){const e=partyContest(s,player(s).party);if(!e||e.status!=='pending'||!e.candidates.includes(id)||offer.target!==id||d.deals.some(x=>x.status==='pending'&&x.obligation?.kind==='party-vote'))return {ok:false,reason:'No eligible convention vote'};f.push(['Promise convention vote',35]);}else if(offer.kind==='appoint'){if(institutions(s).house.leader!==player(s).id||appointmentRule(s)!=='speaker'||chamberOf(c)!=='house'||!Object.hasOwn(COMMITTEES,offer.target)||d.deals.some(x=>x.status==='pending'&&x.obligation?.kind==='appointment'&&x.target===offer.target))return {ok:false,reason:'No appointment authority or chair already promised'};f.push(['Promise committee chair',45]);}else if(offer.kind==='billvote'){const b=pendingBills(s).find(b=>b.id===offer.target&&b.sponsor===id);if(!b||b.stage==='governor'||b.id===g.subject?.id||b.chamber!==chamberOf(player(s))||d.deals.some(x=>x.obligation?.subject===b.id&&x.person===id&&x.status!=='broken'))return {ok:false,reason:'Unavailable bill or existing promise'};f.push(['Promise a yes vote on their bill',35]);}else if(offer.kind==='reciprocal'){
   if(!ambitions(c).includes(offer.target)||d.deals.some(x=>x.person===id&&x.kind==='reciprocal'&&x.target===offer.target&&x.status!=='broken'))return {ok:false,reason:'Reciprocal support already offered or invalid'};
   f.push(['Reciprocal endorsement',35]);
 }else if(offer.kind==='staff'){
   if(d.staffJob)return {ok:false,reason:'Secretary already assigned to a favor'};
   f.push(['Seven days of staff assistance',28]);
 }else if(offer.kind==='donor'){
   const donor=DONORS.find(x=>x.id===offer.target);if(!donor||d.donations.some(x=>x.donor===donor.id&&s.day-x.day<30))return {ok:false,reason:'Donor unavailable for 30 days'};
   f.push(['Donor introduction',24]);
 }else if(offer.kind!=='none')return {ok:false,reason:'Unknown offer'};
 const sum=f.reduce((n,x)=>n+x[1],0);
 const donorScore=offer.kind==='donor'?-20+(s.opinion[id]||0)+d.credibility+(DONORS.find(x=>x.id===offer.target).preference===g.type?30:0):null;return {ok:true,factors:f,score:sum,accepts:sum>=0,donorScore,donorAccepts:donorScore==null?null:donorScore>=0};
}
function negotiate(s,id,goalId,offer){
 const q=offerCheck(s,id,goalId,offer);if(!q.ok)return {ok:false,reason:q.reason};
 const d=diplomacy(s),g=activeGoals(s).find(g=>g.id===goalId),c=character(id);
 d.attempts[id+':'+goalId]=s.day;
 if(!q.accepts){log(s,c.name+' declined the proposed agreement.');return {ok:true,accepted:false}}
 if(offer.kind==='donor'){
   const donor=DONORS.find(x=>x.id===offer.target),accepted=q.donorAccepts;
   d.donations.push({donor:donor.id,person:id,day:s.day,amount:accepted?donor.amount:0});
   if(!accepted){log(s,donor.name+' declined the contribution request; no deal was made.');return {ok:true,accepted:false}}
   log(s,donor.name+' independently contributed '+String.fromCharCode(36)+donor.amount+' to '+c.name+' in the simulation.');
 }
 const deal={id:'d'+(++d.sequence),person:id,goal:goalId,kind:offer.kind,target:offer.target||null,day:s.day,status:['staff','reciprocal','billvote','appoint','signbill','partyvote'].includes(offer.kind)?'pending':'fulfilled',obligation:offer.kind==='signbill'?{kind:'executive-signature',subject:offer.target,beneficiary:id}:offer.kind==='partyvote'?{kind:'party-vote',subject:player(s).party,year:partyContest(s,player(s).party).year,vote:id,beneficiary:id}:offer.kind==='appoint'?{kind:'appointment',subject:offer.target,beneficiary:id,deadline:s.day+90}:offer.kind==='billvote'?{kind:'bill-vote',subject:offer.target,vote:'yes',beneficiary:id}:offer.kind==='reciprocal'?{kind:'policy',subject:offer.target,position:policyPreference(c,offer.target)>=0?'yes':'no',beneficiary:id,deadline:s.day+365}:null};
 d.deals.push(deal);g.support.push(id);if(g.subject?.kind==='speaker-support'){const e=institutions(s).house.election;e.lobbied??={};e.lobbied[id]=g.subject.id;}if(g.subject?.kind==='party-chair')partyContest(s,g.subject.id).pledges[id]=player(s).id;
 if(offer.kind==='staff')d.staffJob={deal:deal.id,person:id,remaining:7};
 if(offer.kind==='reciprocal'){const k=id+':'+offer.target;log(s,'Promised to endorse '+c.name+' on '+GOALS[offer.target].title+'.')}
 log(s,c.name+' committed support to '+goalTitle(s,g)+'.');return {ok:true,accepted:true}
}
function breakDeal(s,id){const d=diplomacy(s),deal=d.deals.find(x=>x.id===id&&x.status==='pending');if(!deal||s.event)return false;
 deal.status='broken';publicConduct(s,player(s).id,-3);if(d.staffJob?.deal===id)d.staffJob=null;const g=d.goals.find(x=>x.id===deal.goal);if(g){g.support=g.support.filter(x=>x!==deal.person);if(g.subject?.kind==='speaker-support'){const e=institutions(s).house.election;if(e?.status==='pending'&&e.lobbied?.[deal.person]===g.subject.id)delete e.lobbied[deal.person];}if(g.subject?.kind==='party-chair'){const e=partyContest(s,g.subject.id);if(e?.status==='pending')delete e.pledges[deal.person]}}d.credibility=Math.max(-60,d.credibility-12);recordOpinion(s,deal.person,-15,'Broken promise');log(s,'Broke political commitment to '+character(deal.person)?.name+'.');return true}
function fulfillDeal(s,id,actualVote=false){
 const d=diplomacy(s),deal=d.deals.find(x=>x.id===id&&x.status==='pending'&&(x.kind==='reciprocal'||(actualVote&&['billvote','signbill','partyvote'].includes(x.kind))));if(!deal||s.event)return false;
 deal.status='fulfilled';const k=deal.person+':'+deal.target;d.npcSupport[k]=(d.npcSupport[k]||0)+1;
 recordOpinion(s,deal.person,8,'Honored promise');d.credibility=Math.min(60,d.credibility+3);log(s,'Kept endorsement promise to '+character(deal.person)?.name+'.');return true;
}
function cancelGoal(s,id){const g=activeGoals(s).find(x=>x.id===id);if(!g||s.event)return false;g.status='abandoned';log(s,'Abandoned '+goalTitle(s,g)+'; outstanding promises remain binding.');return true}
function tickDiplomacy(s){const d=diplomacy(s);for(const x of d.incoming||[])if(x.status==='pending'&&x.kind==='policy'&&s.day>=x.day+365)x.status='expired';for(const deal of d.deals.filter(x=>x.status==='pending')){const o=deal.obligation;if(deal.kind==='reciprocal'&&s.day>=(o?.deadline??deal.day+365)){deal.status='expired';log(s,'Policy promise expired: '+character(deal.person)?.name)}else if(o?.kind==='appointment'){if(s.day>=o.deadline)breakDeal(s,deal.id);else if(!deal.reminded&&s.day>=deal.day+30){deal.reminded=true;notify(s,'Outstanding appointment promise','You promised '+character(deal.person)?.name+' the chair of '+COMMITTEES[o.subject]+'.')}}}if(d.staffJob&&--d.staffJob.remaining<=0){const job=d.staffJob,deal=d.deals.find(x=>x.id===job.deal);if(deal)deal.status='fulfilled';recordOpinion(s,job.person,5,'Staff favor completed');d.credibility=Math.min(60,d.credibility+2);d.staffJob=null;log(s,'Secretary completed promised assistance for '+character(job.person)?.name+'.')}
 for(const g of activeGoals(s)){if(['bill','speaker','chair','speaker-support','party-chair'].includes(g.subject?.kind))continue;const p=goalProgress(s,g);if(p.support>=p.required&&p.days>=p.requiredDays&&!d.deals.some(x=>x.goal===g.id&&x.status==='pending')){g.status='completed';s.publicStanding+=10;d.credibility=Math.min(60,d.credibility+3);log(s,'Coalition secured: '+GOALS[g.type].title+' (+10 public standing).');}}
}


const BILL_TYPES={electioncalendar:'General Election Calendar Act',farm:'Farm Subsidy Act',rail:'Railroad Rate Regulation Act',schools:'Public School Appropriations Act',roads:'County Road Improvement Act',taxes:'Revenue Reform Act',chairrule:'Committee Chair Selection Bylaw',approval:'Bill Introduction Bylaw',drink16:'Drinking Age: 16',drink18:'Drinking Age: 18',drink21:'Drinking Age: 21',drinkfree:'Abolish Drinking Age',drinkban:'Prohibit Drinking'};
function legislature(s){return s.legislature??(s.legislature={bills:[],sequence:0})}
function chamberOf(c){return c?.terms?.find(t=>t.session===28||t.session===27)?.chamber||null}
function legislativeTitles(s){const es=electionState(s);return roster.filter(c=>chamberOf(c)).map(c=>({id:c.id,kind:'legislative',name:'State '+(chamberOf(c)==='house'?'Representative':'Senator')+' · District '+c.terms[0].district,chamber:chamberOf(c),terms:c.terms,holder:Object.hasOwn(es.officeholders,c.id)?es.officeholders[c.id]:c.id}))}
function holdsSeat(s,id){return legislativeTitles(s).some(t=>t.holder===id)}
function affiliatedCharacter(s,id){const c=character(id);return c?{...c,party:s.electionState?.membership?.[id]??c.party}:null}
function chamberMembers(s,ch){return legislativeTitles(s).filter(t=>t.chamber===ch&&t.holder).map(t=>{const c=affiliatedCharacter(s,t.holder);return c?{...c,terms:t.terms,office:t.name}:null}).filter(Boolean)}
function officesHeld(s,id){const out=legislativeTitles(s).filter(t=>t.holder===id).map(({id,name,kind})=>({id,name,kind}));if(character(id)?.executive)out.push({id:'tx-governor',name:'Governor of Texas',kind:'executive'});const inst=legislature(s).institutions;if(inst?.house?.leader===id)out.push({id:'tx-speaker',name:'Speaker of the House',kind:'leadership'});for(const [ch,body] of Object.entries(inst||{}))for(const [k,com] of Object.entries(body.committees||{}))if(com.chair===id)out.push({id:ch+':'+k,name:'Chair · '+com.name,kind:'committee'});for(const p of Object.values(parties(s)))if(p.chair===id)out.push({id:'party:'+p.name,name:p.name+' state chairman',kind:'party'});return out}
function careerHistory(s,id){return (electionState(s).careerHistory||[]).filter(r=>r.id===id)}
function careerTargets(s){const p=character(s.playerId);if(!p||s.observer)return [];const home=homeRace(s),base=home&&character(home.baseId),keys=new Set((base?.terms[0]?.counties||[p.home||'']).map(n=>n.toLowerCase()));return legislativeTitles(s).filter(t=>t.terms[0]?.counties?.some(n=>keys.has(n.toLowerCase()))).map(t=>({id:t.id,name:t.name,holder:t.holder}))}
function campaignCalendar(s,year){if(s.observer||!s.playerId)return;const es=electionState(s),days=partyPrimaryDay(s,player(s).party);if(days===120&&es.careerDecisionYear!==year&&!es.candidacy&&es.withdrawnYear!==year){es.careerDecisionYear=year;events(s).push({kind:'career-run',year,title:'The next election approaches',body:'Will you seek office this election cycle?',choices:[['run','Run for office'],['stay','Do not run / retire at end of term']]})}const ca=es.candidacy;if(!ca||ca.person!==s.playerId||ca.stage==='defeated')return;const general=ca.stage==='general',remaining=general?electionDay(s):days;if([60,30,7].includes(remaining)&&ca.lastEvent!==ca.stage+':'+remaining){ca.lastEvent=ca.stage+':'+remaining;const record=voteRecord(s,s.playerId).at(-1);events(s).push({kind:'campaign-event',title:general?'General election campaign':'Primary campaign',body:record?'Voters are asking about your '+record.vote+' vote on '+(BILL_TYPES[record.type]||record.type)+'. How will you campaign?':'Local voters want to hear from you about economic conditions and your record.',choices:[['visit','Hold a public meeting ($25)'],['organize','Organize party supporters'],['decline','Continue without spending']]})}}
function careerChoices(s,e,choice){const es=electionState(s);if(e.kind==='career-run'){if(choice==='stay'){es.retiringYear=e.year;es.candidacy=null;return true}if(choice!=='run')return false;events(s).push({kind:'career-level',year:e.year,title:'Choose jurisdiction',body:'Where will you seek office?',choices:[['state','State'],['federal','Federal']]});return true}if(e.kind==='career-level'){if(!['state','federal'].includes(choice))return false;events(s).push({kind:'career-branch',year:e.year,level:choice,title:'Choose branch',body:'Choose the type of office.',choices:choice==='state'?[['legislative','Legislative']]:[],});if(choice==='federal'){events(s).pop();events(s).push({kind:'notice',title:'Federal career unavailable',body:'Federal elections are not simulated yet. Choose a state office.',});events(s).push({...e,choices:[['state','State']]})}return true}if(e.kind==='career-branch'){if(choice!=='legislative')return false;events(s).push({kind:'career-office',year:e.year,title:'Choose office',body:'Offices in or overlapping your home constituency.',choices:[...careerTargets(s).map(t=>[t.id,t.name+(t.holder===s.playerId?' (reelection)':'')]),['cancel','Do not run']]});return true}if(e.kind==='career-office'){if(choice==='cancel'){es.retiringYear=e.year;return true}if(!careerTargets(s).some(t=>t.id===choice))return false;es.candidacy={id:choice,person:s.playerId,day:s.day,stage:'primary'};es.retiringYear=e.year;log(s,'Declared candidacy for '+legislativeTitles(s).find(t=>t.id===choice).name);return true}return false}
function withdrawCandidacy(s){const es=electionState(s),ca=es.candidacy;if(!ca||!['primary','general'].includes(ca.stage)||s.event||currentEvent(s))return false;es.withdrawnYear=new Date(Date.UTC(1902,10,5+s.day)).getUTCFullYear();es.retiringYear=es.withdrawnYear;if(es.nominations?.[ca.id]===ca.person)es.nominations[ca.id]=character('tx-lrl:challenger:'+ca.id)?.id||ca.id;ca.stage='withdrawn';log(s,'Withdrew from the election.');return true}
function declareCandidacy(s,id){const es=electionState(s);if(s.event||currentEvent(s)||s.observer||es.candidacy||es.withdrawnYear===new Date(Date.UTC(1902,10,5+s.day)).getUTCFullYear()||partyPrimaryDay(s,player(s).party)<=0||partyPrimaryDay(s,player(s).party)>180||!careerTargets(s).some(t=>t.id===id))return false;es.candidacy={id,person:s.playerId,day:s.day,stage:'primary'};es.retiringYear=new Date(Date.UTC(1902,10,5+s.day)).getUTCFullYear();log(s,'Declared candidacy for '+legislativeTitles(s).find(t=>t.id===id).name);return true}

function introduceBill(s,type,title,terms={}){
 const ch=chamberOf(player(s));if(!ch||s.event||currentEvent(s)||!Object.hasOwn(BILL_TYPES,type)||!draftAllowed(s,player(s),type))return null;
 const l=legislature(s);if(l.bills.some(b=>b.type===type&&b.chamber===ch&&b.status==='pending'))return null;
 const b={id:'bill-'+(++l.sequence),type,terms:type==='electioncalendar'?{month:[8,9,10,11].includes(Number(terms.month))?Number(terms.month):10}:type==='farm'?{monthlyPerFarmer:Math.max(0,Math.min(10,Number(terms.monthlyPerFarmer??1)||0))}:type==='taxes'?{rate:Math.max(0,Math.min(.25,Number(terms.rate??statute(s).flatTax+.01)||0))}:{},title:String(title||BILL_TYPES[type]).trim().slice(0,100)||BILL_TYPES[type],chamber:ch,sponsor:player(s).id,introduced:s.day,voteDay:s.day+30,status:'pending',votes:{}};
 l.bills.push(b);if(s.playerId)billGoal(s,b.id,true);if(inSession(s)){stageBill(s,b);log(s,'Introduced '+b.title+' in the '+ch+'.')}else{b.stage='draft';b.voteDay=null;log(s,'Prepared '+b.title+' for the next session.')}return b;
}
function billGoal(s,id,automatic=false){
 const b=legislature(s).bills.find(b=>b.id===id&&b.status==='pending'),d=diplomacy(s);
 if(!b||b.stage==='governor'||s.event)return false;if(activeGoals(s).some(g=>g.subject?.id===id))return true;if(!automatic&&activeGoals(s).length>=3)return false;
 d.goals.push({id:'g'+(++d.sequence),type:b.type,subject:{kind:'bill',id:b.id,vote:'yes'},start:s.day,status:'active',support:[]});log(s,'Seeking votes for '+b.title+'.');return true;
}
function speakerSupportGoal(s,id){const e=institutions(s).house.election,d=diplomacy(s);if(s.observer||e?.status!=='pending'||!e.candidates.includes(id))return null;const old=activeGoals(s).find(g=>g.subject?.kind==='speaker-support'&&g.subject.id===id);if(old)return old;const g={id:'g'+(++d.sequence),type:'nomination',subject:{kind:'speaker-support',id,day:e.day},start:s.day,status:'active',support:[]};d.goals.push(g);return g}
function goalTitle(s,g){if(g?.subject?.kind==='speaker-support')return 'Elect '+(character(g.subject.id)?.name||g.subject.id)+' Speaker';if(!g)return 'Political agreement';if(g.subject?.kind==='party-chair')return 'Elect me '+g.subject.id+' chairman';if(g.subject?.kind==='speaker')return 'Elect me Speaker';if(g.subject?.kind==='chair')return 'Chair of '+COMMITTEES[g.subject.id];return g.subject?.kind==='bill'?(legislature(s).bills.find(b=>b.id===g.subject.id)?.title||GOALS[g.type].title):GOALS[g.type].title}
function pendingBills(s){return legislature(s).bills.filter(b=>b.status==='pending')}
function voteBill(s,id,vote){if(!inSession(s))return false;
 const b=pendingBills(s).find(b=>b.id===id);
 if(!b||s.event||!(b.stage?voters(s,b):chamberMembers(s,b.chamber)).some(c=>c.id===player(s).id)||b.stage==='governor'||!['yes','no','abstain'].includes(vote))return false;
 b.votes[player(s).id]=vote;log(s,'Recorded intended vote '+vote+' on '+b.title+'.');return true;
}
function npcBill(s,id,type){
 const c=contacts(s).find(c=>c.id===id),ch=chamberOf(c);
 if(!ch||!holdsSeat(s,id)||(!player(s).executive&&ch!==chamberOf(player(s)))||s.event||currentEvent(s)||!Object.hasOwn(BILL_TYPES,type)||!ambitions(c).includes(type)||!introductionAllowed(s,c,type))return null;
 const l=legislature(s),existing=l.bills.find(b=>b.sponsor===id&&b.type===type&&b.status==='pending');
 if(existing)return existing;
 const b={id:'bill-'+(++l.sequence),type,title:BILL_TYPES[type],chamber:ch,sponsor:id,introduced:s.day,voteDay:s.day+30,status:'pending',votes:{}};
 l.bills.push(b);stageBill(s,b);log(s,c.name+' introduced '+b.title+'.');return b;
}

let constituencyData={};
function configureConstituencies(counties){countyInputs=counties||{};const next={};for(const [key,value] of Object.entries(counties||{})){if(Number.isFinite(value.population)&&value.population>=0)next[key]=baseline(value)}const prev=constituencyData;constituencyData=next;return Object.keys(next).length}
function constituency(c){const term=c.terms?.find(t=>t.session===28||t.session===27),rows=(term?.counties||[]).map(n=>constituencyData[n.toLowerCase().replace(/[^a-z0-9]/g,'')]).filter(Boolean);if(!rows.length)return null;const pop=rows.reduce((n,r)=>n+r.population,0);return Object.fromEntries(['wealth','agriculture','industry','education','infrastructure'].map(k=>[k,rows.reduce((n,r)=>n+r[k]*(pop?r.population:1),0)/(pop||rows.length)]))}
function billFactors(s,b,c){
 const sponsor=character(b.sponsor),local=constituency(c),g=activeGoals(s).find(g=>g.subject?.kind==='bill'&&g.subject.id===b.id);
 const debt=fiscal(s).cash<0?Math.min(35,10+Math.round(-fiscal(s).cash/100000)):0;const fiscalPosition=b.type==='taxes'?((b.terms?.rate??statute(s).flatTax+.01)>statute(s).flatTax?debt:-debt):b.type==='farm'?((b.terms?.monthlyPerFarmer??1)<statute(s).farmSubsidy?debt:-debt):['roads','schools'].includes(b.type)?-debt:0;
 const shock=b.type==='taxes'?Math.max(0,Math.abs((b.terms?.rate??statute(s).flatTax+.01)-statute(s).flatTax)-.01)*900:b.type==='farm'?Math.max(0,(b.terms?.monthlyPerFarmer??1)-statute(s).farmSubsidy-.15)*45:0;
 const f=[['Economic disruption',-Math.min(180,Math.round(shock))],['Fiscal concern: state debt',fiscalPosition],['NPC lobbying',legislature(s).influence?.[b.id+':'+c.id]||0],['Base reluctance',-8],['Policy preference',ambitions(c).includes(b.type)?18:-8],['Party alignment',c.party&&c.party!=='Unknown'&&sponsor?.party===c.party?10:-5],['Relationship with sponsor',sponsor?.id===player(s).id?Math.round((s.opinion[c.id]||0)*.6):sponsor?.id===c.id?0:Math.round((hash([c.id,sponsor?.id].sort().join(':'))%31-15)*.6)],['Individual political priorities',hash(c.id+':policy:'+b.type)%21-10]];
 if(local){const impact=b.type==='farm'?(publicPolicy(local,'farm')-50)*1.3:Object.hasOwn(DRINK,b.type)?(publicPolicy(local,b.type)-50)*.8:({rail:(local.agriculture-local.industry)*.35,schools:(65-local.education)*.35,roads:(65-local.infrastructure)*.35+local.agriculture*.12,taxes:(50-local.wealth)*.4}[b.type]||0);f.push(['Constituency interests',Math.round(impact)])}
 else f.push(['Constituency data unavailable',0]);
 return f;
}
function billIntention(s,b,c){
 if(b.status!=='pending')return {vote:b.votes[c.id]||'abstain',score:null,committed:false,factors:[]};
 const f=billFactors(s,b,c),score=f.reduce((n,x)=>n+x[1],0),g=activeGoals(s).find(g=>g.subject?.kind==='bill'&&g.subject.id===b.id),committed=!!g?.support.includes(c.id);
 const incoming=(diplomacy(s).incoming||[]).some(x=>x.status==='pending'&&x.person===c.id&&(x.kind==='bill'&&x.target===b.id||x.kind==='policy'&&x.target===b.type));
 const vote=c.id===player(s).id?(b.votes[c.id]||(s.preferences?.partyLine?partyVote(s,b):null)||'abstain'):(c.id===b.sponsor||committed||incoming||score>=0?'yes':'no');
 return {vote,score,committed,factors:f,marginal:!committed&&c.id!==b.sponsor&&c.id!==player(s).id&&Math.abs(score)<=12};
}
function forecastBill(s,b){const tally={yes:0,no:0,abstain:0},members=b.stage==='committee'?voters(s,b):chamberMembers(s,b.chamber);const seats=members.map(c=>{const intention=billIntention(s,b,c);tally[intention.vote]++;return {id:c.id,...intention}});return {seats,tally,required:b.stage==='override'?Math.ceil(members.length*2/3):Math.floor(members.length/2)+1,marginal:seats.filter(x=>x.marginal).sort((a,b)=>Math.abs(a.score)-Math.abs(b.score))}}

function resolveBill(s,b){
 const members=chamberMembers(s,b.chamber),d=diplomacy(s),g=activeGoals(s).find(g=>g.subject?.kind==='bill'&&g.subject.id===b.id);
 const votes={};for(const c of members){
  if(c.id===player(s).id)votes[c.id]=b.votes[c.id]||'abstain';
  else votes[c.id]=billIntention(s,b,c).vote;
 }
 b.votes=votes;b.tally={yes:0,no:0,abstain:0};for(const v of Object.values(votes))b.tally[v]++;
 b.status=b.tally.yes>members.length/2?'passed':'failed';
 if(g){g.status=b.status==='passed'?'completed':'failed';if(b.status==='passed')s.publicStanding+=10}
 for(const deal of d.deals.filter(x=>x.status==='pending'&&x.obligation?.kind==='bill-vote'&&x.obligation.subject===b.id)){
  if(votes[player(s).id]===deal.obligation.vote)fulfillDeal(s,deal.id,true);else breakDeal(s,deal.id);
 }
 const result=b.title+' '+b.status+' in the '+b.chamber+' ('+b.tally.yes+' yes, '+b.tally.no+' no, '+b.tally.abstain+' abstain).';log(s,result);if(b.sponsor===player(s).id||preferences(s).otherResults)notify(s,'Legislative result',result);
}

const COMMITTEES={electioncalendar:'Rules and Procedure',farm:'Agriculture',rail:'Railroads',schools:'Education',roads:'Roads and Bridges',taxes:'Revenue',chairrule:'Rules and Procedure',approval:'Rules and Procedure',drink16:'Public Welfare',drink18:'Public Welfare',drink21:'Public Welfare',drinkfree:'Public Welfare',drinkban:'Public Welfare'};
function institutions(s){
 const l=legislature(s);if(l.institutions){for(const ch of ['house','senate'])for(const [type,name] of Object.entries(COMMITTEES)){if(l.institutions[ch].committees[type])continue;const ids=chamberMembers(s,ch).slice().sort((a,b)=>hash(a.id+type)-hash(b.id+type)).slice(0,7).map(c=>c.id);l.institutions[ch].committees[type]={name,members:ids,chair:ids[0]||null}}return l.institutions}
 const result={};
 for(const ch of ['house','senate']){
  const members=chamberMembers(s,ch),sorted=members.slice().sort((a,b)=>a.id.localeCompare(b.id));
  const committees={};for(const [type,name] of Object.entries(COMMITTEES)){
   const ranked=sorted.slice().sort((a,b)=>Number(ambitions(b).includes(type))-Number(ambitions(a).includes(type))||(hash(a.id+type)-hash(b.id+type)));
   committees[type]={name,members:ranked.slice(0,Math.min(7,ranked.length)).map(c=>c.id),chair:ranked[0]?.id||null};
  }
  result[ch]={leader:null,committees,election:null};
 }
 l.institutions=result;return result;
}
function stageBill(s,b,silent=false){
 b.sessionId=session(s).id;b.origin=b.chamber;b.stage=b.chamber==='house'&&approvalRequired(s)&&institutions(s).house.leader!==b.sponsor?'approval':isBylaw(b.type)?'floor':'committee';if(b.type==='approval')b.ruleTarget=!approvalRequired(s);if(b.type==='chairrule')b.ruleTarget=appointmentRule(s)==='speaker'?'elected':'speaker';b.voteDay=s.day+(b.stage==='approval'?3:7);b.history=[];b.rollcalls=[];
 if(!silent&&b.sponsor===player(s).id)notify(s,'Bill introduced',b.title+' entered '+b.stage+' in the '+b.chamber+'.');
 return b;
}
function voters(s,b){
 const all=chamberMembers(s,b.chamber);
 return b.stage==='committee'?all.filter(c=>institutions(s)[b.chamber].committees[b.type].members.includes(c.id)):all;
}
function authorNotice(s,b,title,body){log(s,body);if(b.sponsor===player(s).id)notify(s,title,body)}
function finalBill(s,b,status,reason){if(status==='enacted'&&s.autonomy!==false){const l=legislature(s),key=(b.sessionId||session(s).id)+':'+lawKey(b.type);l.enactments??={};if(l.enactments[key]){status='expired';reason=b.title+' could not take effect because this law has already been changed this session.'}else l.enactments[key]=b.id}
 b.status=status;b.stage='finished';for(const deal of diplomacy(s).deals.filter(x=>x.status==='pending'&&x.obligation?.kind==='executive-signature'&&x.obligation.subject===b.id))deal.status='void';for(const deal of diplomacy(s).deals.filter(x=>x.status==='pending'&&x.obligation?.kind==='bill-vote'&&x.obligation.subject===b.id)){deal.status='void';log(s,'Vote obligation expired without an eligible floor vote.')}const g=activeGoals(s).find(g=>g.subject?.kind==='bill'&&g.subject.id===b.id);
 if(g){g.status=status==='enacted'?'completed':'failed';if(status==='enacted')s.publicStanding+=10}if(status==='enacted'&&Object.hasOwn(DRINK,b.type))statute(s).drinkingAge=DRINK[b.type];if(status==='enacted'&&b.type==='electioncalendar')statute(s).electionMonth=b.terms?.month??10;if(status==='enacted'&&b.type==='approval')legislature(s).approvalRequired=b.ruleTarget;if(status==='enacted')fundPolicy(s,b);if(status==='enacted'&&b.type==='chairrule'){legislature(s).appointmentRule=b.ruleTarget;log(s,'Committee chair selection changed to '+b.ruleTarget+'.')}
 log(s,reason);if(b.sponsor===player(s).id||preferences(s).otherResults)notify(s,'Final legislative result',reason);
}
function vetoBill(s,b){b.stage='override';b.chamber=b.origin||b.chamber;b.voteDay=s.day+14;b.votes={};b.tally=null;b.awaitingVote=false;authorNotice(s,b,'Governor veto',b.title+' was vetoed. Both chambers must approve an override by two-thirds.');if(b.sponsor!==player(s).id&&preferences(s).otherResults)notify(s,'Governor veto',b.title+' awaits override votes.');}
function advanceStage(s,b){
 if(b.stage==='governor'){
  if(player(s).executive){if(!b.awaitingVote){b.awaitingVote=true;events(s).push({kind:'governor',bill:b.id,title:'Executive decision: '+b.title,body:'Sign or veto the bill passed by both chambers.'})}return}
  const score=hash(b.id+':governor:'+b.type)%21-10+(b.type==='schools'||b.type==='roads'?8:2);
  if(score>=0)finalBill(s,b,'enacted',b.title+' was signed by the governor.');else vetoBill(s,b);return;
 }
 const members=voters(s,b),votes={};for(const c of members)votes[c.id]=c.id===player(s).id?(b.votes[c.id]||'abstain'):billIntention(s,b,c).vote;
 const tally={yes:0,no:0,abstain:0};for(const v of Object.values(votes))tally[v]++;
 const stage=b.stage,ch=b.chamber,passed=stage==='override'?members.length>0&&tally.yes>=Math.ceil(members.length*2/3):tally.yes>members.length/2;
 if(stage==='floor'||stage==='override'){resolveIncoming(s,b,votes);recordFloorVotes(s,b,votes)}b.rollcalls.push({stage,chamber:ch,day:s.day,votes,tally,passed});b.history.push({stage,chamber:ch,passed,day:s.day});b.tally=tally;
 if(stage==='floor'&&Object.hasOwn(votes,player(s).id)&&votes[player(s).id]!=='abstain')policyAction(s,b.type,votes[player(s).id]);
 if(stage==='floor')for(const deal of diplomacy(s).deals.filter(x=>x.status==='pending'&&x.obligation?.kind==='bill-vote'&&x.obligation.subject===b.id&&Object.hasOwn(votes,player(s).id))){
  if(votes[player(s).id]===deal.obligation.vote)fulfillDeal(s,deal.id,true);else breakDeal(s,deal.id);
 }
 if(!passed){b.votes=votes;finalBill(s,b,stage==='override'?'vetoed':'failed',b.title+' failed in the '+ch+' '+stage+' ('+tally.yes+' yea, '+tally.no+' nay).');return}
 if(stage==='override'){if(ch===(b.origin||ch)&&!b.overrideFirst){b.overrideFirst=true;b.chamber=ch==='house'?'senate':'house';b.voteDay=s.day+14;authorNotice(s,b,'Override advanced',b.title+' cleared the first override vote.')}else{b.votes=votes;finalBill(s,b,'enacted',b.title+' became law over the governor’s veto.');return}}
 else if(stage==='committee'){b.stage='floor';b.voteDay=s.day+10;authorNotice(s,b,'Committee approval',b.title+' cleared the '+ch+' committee and was scheduled for a floor vote.')}
 else if(isBylaw(b.type)){b.votes=votes;finalBill(s,b,'enacted',b.title+' adopted by the House.');return}
 else if(ch===b.origin){b.chamber=ch==='house'?'senate':'house';b.stage='committee';b.voteDay=s.day+7;authorNotice(s,b,'First chamber passed',b.title+' passed the '+ch+' and was referred to '+COMMITTEES[b.type]+' in the '+b.chamber+'.')}
 else{b.stage='governor';b.voteDay=s.day+10;authorNotice(s,b,'Sent to governor',b.title+' passed both chambers and awaits executive action.')}
 b.votes={};b.tally=null;
}
function beginSpeakerElection(s,automatic=false){
 const ch=chamberOf(player(s));if(!inSession(s)||(!automatic&&ch!=='house')||s.event||(!automatic&&currentEvent(s)))return false;
 const inst=institutions(s).house;if(inst.election?.status==='pending'||inst.leader)return false;
 const pool=chamberMembers(s,'house').filter(c=>c.id!==player(s).id).sort((a,b)=>hash(a.id+':speaker')-hash(b.id+':speaker'));const candidates=(ch==='house'?[player(s),...pool.slice(0,2)]:pool.slice(0,3)).map(c=>c.id);if(!candidates.length)return false;
 inst.election={status:'pending',candidates,day:s.day+14,vote:null};log(s,'Speaker election scheduled.');return true;
}
function speakerVote(s,id){if(!inSession(s))return false;const e=institutions(s).house.election;if(!e||e.status!=='pending'||!e.candidates.includes(id)||chamberOf(player(s))!=='house')return false;e.vote=id;return true}
function resolveSpeaker(s){const inst=institutions(s).house,e=inst.election;if(!e||e.status!=='pending')return;
 const votes={};for(const c of chamberMembers(s,'house')){const ranked=e.candidates.slice().sort((a,b)=>speakerScore(s,c,b)-speakerScore(s,c,a)||a.localeCompare(b));votes[c.id]=speakerChoice(s,c,e)}
 const tally=Object.fromEntries(e.candidates.map(id=>[id,Object.values(votes).filter(x=>x===id).length]));const winner=e.candidates.slice().sort((a,b)=>tally[b]-tally[a]||a.localeCompare(b))[0];e.status='completed';e.votes=votes;e.tally=tally;inst.leader=winner;for(const g of activeGoals(s).filter(g=>g.subject?.kind==='speaker-support'))g.status=g.subject.id===winner?'completed':'failed';for(const x of diplomacy(s).incoming||[]){if(x.status!=='pending'||x.kind!=='chair')continue;if(x.person===winner&&appointmentRule(s)==='speaker'){const com=inst.committees[x.target];com.chair=player(s).id;if(!com.members.includes(com.chair))com.members.push(com.chair);x.status='fulfilled';log(s,'New Speaker honored committee chair promise.')}else x.status='void'}if(winner===player(s).id)for(const id of e.candidates.filter(id=>id!==winner))recordOpinion(s,id,-10,'Lost Speaker election');else{inst.rivalries??={};for(const id of e.candidates.filter(id=>id!==winner))inst.rivalries[id+':'+winner]=-10}const goal=activeGoals(s).find(g=>g.subject?.kind==='speaker');if(goal){goal.status=winner===player(s).id?'completed':'failed';if(goal.status==='completed')s.publicStanding+=10}notify(s,'Speaker elected',character(winner).name+' elected Speaker in a simulated plurality contest.');
}
function speakerScore(s,c,id){const e=legislature(s).institutions?.house?.election;return (e?.endorsement?.to===id?(e.endorsement.boosts[c.id]||0):0)+ (c.id===id?100:0)+(c.party===character(id)?.party?20:0)+(id===player(s).id?(s.opinion[c.id]||0):hash(c.id+':'+id)%31-15)}
function speakerForecast(s){const e=institutions(s).house.election;if(!e)return null;const tally=Object.fromEntries(e.candidates.map(id=>[id,0]));for(const c of chamberMembers(s,'house')){const id=e.status==='completed'?e.votes[c.id]:speakerChoice(s,c,e);if(id)tally[id]++}return tally}
function npcContestEndorsement(s,e,kind,name){if(!e||e.status!=='pending'||e.npcEndorsed||e.candidates.length<3||s.day!==e.day-5)return;const p=player(s),forecast=kind==='speaker'?speakerForecast(s):partyChairForecast(s,name).totals,ranked=e.candidates.slice().sort((a,b)=>(forecast[b]||0)-(forecast[a]||0)||a.localeCompare(b)),from=ranked.at(-1),to=ranked.find(id=>id!==from&&character(id)?.party===character(from)?.party)||ranked[0];if(from===p.id||from===to||(forecast[from]||0)>Math.max(1,(forecast[to]||0)*.4))return;const committed=kind==='speaker'?e.vote===from:e.playerVote===from||e.conditionalVote?.candidate===from;e.npcEndorsed=true;e.npcEndorsement={from,to};e.candidates=e.candidates.filter(id=>id!==from);if(kind==='speaker'){if(e.vote===from)e.vote=null}else{if(e.playerVote===from)e.playerVote=null;if(e.conditionalVote?.candidate===from)e.conditionalVote=null;for(const id of Object.keys(e.pledges))if(e.pledges[id]===from)delete e.pledges[id]}log(s,character(from)?.name+' withdrew and endorsed '+character(to)?.name+'.');if(committed&&!s.observer)events(s).push({kind:'candidate-endorsement',contest:kind,party:name,candidate:to,title:'Your candidate withdrew',body:character(from)?.name+' endorsed '+character(to)?.name+'. Follow the endorsement or reconsider your vote.'});}
function tickSpeaker(s){if(!inSession(s))return false;const e=legislature(s).institutions?.house?.election;npcContestEndorsement(s,e,'speaker');if(e?.status==='pending'&&s.day>=e.day){if(!e.vote&&chamberOf(player(s))==='house'&&!s.observer){if(!events(s).some(x=>x.kind==='speaker'))events(s).push({kind:'speaker',title:'Election of the Speaker',body:'Choose a candidate for Speaker.',candidates:e.candidates});}else resolveSpeaker(s)}}


function appointmentRule(s){return legislature(s).appointmentRule??'speaker'}
function appointmentGoal(s,type){if(!inSession(s))return false;
 const ch=chamberOf(player(s)),d=diplomacy(s);if(ch!=='house'||!Object.hasOwn(COMMITTEES,type)||s.event||currentEvent(s)||activeGoals(s).length>=3||activeGoals(s).some(g=>g.subject?.kind==='chair'&&g.subject.id===type))return false;
 const inst=institutions(s).house;if(appointmentRule(s)==='speaker'&&!inst.leader)return false;
 if(inst.committees[type].chair===player(s).id)return false;
 d.goals.push({id:'g'+(++d.sequence),type:'committee',subject:{kind:'chair',id:type,rule:appointmentRule(s),day:s.day+14},start:s.day,status:'active',support:[]});return true;
}
function speakerGoal(s){
 const e=institutions(s).house.election,d=diplomacy(s);if(!e||e.status!=='pending'||!e.candidates.includes(player(s).id)||s.event||currentEvent(s)||activeGoals(s).length>=3||activeGoals(s).some(g=>g.subject?.kind==='speaker'))return false;
 d.goals.push({id:'g'+(++d.sequence),type:'committee',subject:{kind:'speaker',id:'speaker',day:e.day},start:s.day,status:'active',support:[]});return true;
}
function appointmentIntention(s,g,c){
 const inst=institutions(s).house,old=character(inst.committees[g.subject.id].chair),f=[['Base reluctance',-15],['Same party',c.party===player(s).party?15:0],['Personal opinion',s.opinion[c.id]||0],['Incumbent loyalty',old&&old.id===c.id?-40:0],['Committee interest',ambitions(c).includes(g.subject.id)?-8:5]];
 const score=f.reduce((a,x)=>a+x[1],0),committed=g.support.includes(c.id),eligible=g.subject.rule==='speaker'?c.id===inst.leader:chamberOf(c)==='house';
 return {id:c.id,vote:eligible?(c.id===player(s).id||committed||score>=0?'yes':'no'):'abstain',score,committed,factors:f,marginal:eligible&&!committed&&c.id!==player(s).id&&Math.abs(score)<=12,eligible};
}
function appointmentForecast(s,g){const seats=chamberMembers(s,'house').map(c=>appointmentIntention(s,g,c)),eligible=seats.filter(x=>x.eligible),tally={yes:0,no:0,abstain:0};for(const x of eligible)tally[x.vote]++;return {seats,tally,required:Math.floor(eligible.length/2)+1,marginal:eligible.filter(x=>x.marginal).sort((a,b)=>Math.abs(a.score)-Math.abs(b.score))}}
function tickAppointments(s){for(const g of activeGoals(s).filter(g=>g.subject?.kind==='chair'&&s.day>=g.subject.day)){const f=appointmentForecast(s,g),com=institutions(s).house.committees[g.subject.id];if(f.tally.yes>=f.required){com.chair=player(s).id;if(!com.members.includes(com.chair))com.members.push(com.chair);g.status='completed';s.publicStanding+=10;notify(s,'Committee appointment','You are now chair of '+com.name+'.')}else{g.status='failed';notify(s,'Committee appointment','Your bid for '+com.name+' chair failed.')}}}
function speakerChoice(s,c,e){const g=activeGoals(s).find(g=>g.subject?.kind==='speaker');return c.id===player(s).id?e.vote:e.lobbied?.[c.id]&&e.candidates.includes(e.lobbied[c.id])?e.lobbied[c.id]:g?.support.includes(c.id)?player(s).id:e.candidates.slice().sort((a,b)=>speakerScore(s,c,b)-speakerScore(s,c,a)||a.localeCompare(b))[0]}

function endorsementCheck(s,id,items){
 const e=institutions(s).house.election,p=player(s),candidate=character(id);
 if(!e||e.status!=='pending'||!e.candidates.includes(p.id)||!e.candidates.includes(id)||id===p.id||e.endorsement||s.event||currentEvent(s)||!candidate)return {ok:false,reason:'No eligible contested election'};
 if(!Array.isArray(items)||items.length>4||new Set(items.map(x=>x.kind+':'+x.target)).size!==items.length)return {ok:false,reason:'Choose up to four distinct requests'};
 const f=[['Value of endorsement',20],['Personal opinion',Math.round((s.opinion[id]||0)*.35)],['Same party',p.party===candidate.party?8:0]];
 const supporters=chamberMembers(s,'house').filter(c=>c.id!==p.id&&speakerChoice(s,c,e)===p.id),g=activeGoals(s).find(g=>g.subject?.kind==='speaker');
 const transferable=supporters.filter(c=>!g?.support.includes(c.id)||!diplomacy(s).deals.some(d=>d.goal===g.id&&d.person===c.id&&d.kind!=='none')).reduce((n,c)=>n+Math.max(0,Math.min(1,(s.opinion[c.id]||0)/100)),0);
 f.push(['Potential influence',Math.min(45,Math.round(transferable*3))]);
 for(const item of items){if(item.kind==='chair'){if(!Object.hasOwn(COMMITTEES,item.target)||appointmentRule(s)!=='speaker'||items.filter(x=>x.kind==='chair').length>1)return {ok:false,reason:'Invalid chair request'};f.push(['Committee chair promise',-30])}else if(item.kind==='policy'){if(!Object.hasOwn(BILL_TYPES,item.target)||isBylaw(item.target))return {ok:false,reason:'Invalid policy'};f.push(['Policy pledge: '+BILL_TYPES[item.target],-Math.max(8,20-policyPreference(candidate,item.target))])}else if(item.kind==='bill'){const b=pendingBills(s).find(b=>b.id===item.target&&b.sponsor===p.id&&b.chamber==='house');if(!b)return {ok:false,reason:'No eligible bill'};f.push(['Support your bill',-15])}else return {ok:false,reason:'Unknown request'}}
 const score=f.reduce((n,x)=>n+x[1],0);return {ok:true,score,accepts:score>=0,factors:f,supporters:supporters.length,transferable};
}
function endorseCandidate(s,id,items){
 const q=endorsementCheck(s,id,items);if(!q.ok||!q.accepts)return false;
 const e=institutions(s).house.election,p=player(s),g=activeGoals(s).find(g=>g.subject?.kind==='speaker'),d=diplomacy(s),boosts={};
 for(const c of chamberMembers(s,'house')){if(c.id===p.id||speakerChoice(s,c,e)!==p.id)continue;const transactional=g&&d.deals.some(x=>x.goal===g.id&&x.person===c.id&&x.kind!=='none');boosts[c.id]=Math.round(Math.max(0,Math.min(100,s.opinion[c.id]||0))*.55*(transactional?.1:1))}
 e.endorsement={from:p.id,to:id,boosts,items:items.map(x=>({...x}))};e.vote=id;e.candidates=e.candidates.filter(x=>x!==p.id);if(g)g.status='withdrawn';speakerSupportGoal(s,id);
 d.incoming??=[];for(const x of items)d.incoming.push({person:id,kind:x.kind,target:x.target,day:s.day,status:'pending'});
 log(s,'Withdrew and endorsed '+character(id).name+' in exchange for '+items.length+' commitments.');return true;
}
function resolveIncoming(s,b,votes){
 for(const x of diplomacy(s).incoming||[]){if(x.status!=='pending')continue;if(x.kind==='bill'&&x.target===b.id&&Object.hasOwn(votes,x.person)){x.status=votes[x.person]==='yes'?'fulfilled':'broken';log(s,character(x.person)?.name+' '+x.status+' promised vote on '+b.title)}if(x.kind==='policy'&&s.day>=x.day+365){x.status='expired';continue}if(x.kind==='policy'&&x.target===b.type&&Object.hasOwn(votes,x.person)&&votes[x.person]==='no'){x.status='broken';log(s,character(x.person)?.name+' contradicted their policy pledge')}}
}

function speakerSeats(s,candidate=player(s).id){const e=institutions(s).house.election;if(!e)return [];return chamberMembers(s,'house').map(c=>{const choice=e.status==='completed'?e.votes[c.id]:speakerChoice(s,c,e),score=speakerScore(s,c,candidate)-Math.max(...e.candidates.filter(id=>id!==candidate).map(id=>speakerScore(s,c,id)),0),committed=!!activeGoals(s).find(g=>g.subject?.kind==='speaker')?.support.includes(c.id);return {id:c.id,choice,vote:choice===candidate?'yes':choice?'no':'abstain',score,committed,marginal:e.status==='pending'&&!committed&&c.id!==player(s).id&&Math.abs(score)<=12,factors:[['Relative support for player',score]]}})}


function policyAction(s,type,position){
 for(const deal of diplomacy(s).deals.filter(x=>x.kind==='reciprocal'&&x.status==='pending'&&x.target===type)){
  const expected=deal.obligation?.position||'yes';
  if(position==='compromise')continue;
  if(position===expected){if(!deal.honored){deal.honored=true;s.opinion[deal.person]=(s.opinion[deal.person]||0)+8;diplomacy(s).credibility=Math.min(60,diplomacy(s).credibility+3);log(s,'Honored policy pledge to '+character(deal.person)?.name)}}
  else breakDeal(s,deal.id);
 }
}
function appointChair(s,type,id){if(!inSession(s))return false;
 const inst=institutions(s).house,com=inst.committees[type];
 if(inst.leader!==player(s).id||appointmentRule(s)!=='speaker'||!com||chamberOf(character(id))!=='house'||s.event||currentEvent(s))return false;
 if(!holdsSeat(s,id))return false;const old=com.chair;com.chair=id;if(!com.members.includes(id))com.members.push(id);
 if(old&&old!==id&&old!==player(s).id)recordOpinion(s,old,-8,'Removed from committee chair');
 if(id!==player(s).id)recordOpinion(s,id,10,'Committee chair appointment');
 for(const deal of diplomacy(s).deals.filter(x=>x.status==='pending'&&x.obligation?.kind==='appointment'&&x.target===type)){
  if(deal.person===id){deal.status='fulfilled';recordOpinion(s,id,8,'Appointment promise kept');diplomacy(s).credibility=Math.min(60,diplomacy(s).credibility+3)}else breakDeal(s,deal.id)
 }
 log(s,character(id).name+' appointed chair of '+com.name);return true
}

function tickWorld(s){npcInfluence(s);
 const house=institutions(s).house,cal=session(s),l=legislature(s);
 if(inSession(s)&&!house.leader&&!house.election)beginSpeakerElection(s,true);
 if(!cal.open||daysRemaining(s)<(approvalRequired(s)?42:35))return;
 const opening=date(s)===cal.start,quota=opening?4:(s.day%14===0?1:0);
 for(let i=0;i<quota&&pendingBills(s).length<8;i++){
  const pool=['house','senate'].flatMap(ch=>chamberMembers(s,ch)).filter(c=>c.id!==player(s).id);
  if(!pool.length)break;const sponsor=pool[hash('author:'+s.day+':'+i)%pool.length],law=statute(s),debt=fiscal(s).cash<0;
  const types=[...new Set(debt?[...(law.farmSubsidy>0?['farm']:[]),'taxes',...ambitions(sponsor)]:ambitions(sponsor))].filter(k=>Object.hasOwn(BILL_TYPES,k)&&introductionAllowed(s,sponsor,k)&&!pendingBills(s).some(b=>lawKey(b.type)===lawKey(k)));
  if(!types.length)continue;const type=debt?types[0]:types[hash('bill:'+s.day+':'+i)%types.length];
  const terms=type==='taxes'?{rate:Math.min(.25,law.flatTax+.005)}:type==='farm'?{monthlyPerFarmer:debt?Math.max(0,law.farmSubsidy-.25):.10}:{};
  const b={terms,id:'bill-'+(++l.sequence),type,title:BILL_TYPES[type],chamber:chamberOf(sponsor),sponsor:sponsor.id,introduced:s.day,status:'pending',votes:{}};l.bills.push(b);stageBill(s,b,true);log(s,sponsor.name+' introduced '+b.title+'.');
 }
}
function canAppoint(s,id){return holdsSeat(s,id)&&!s.observer&&institutions(s).house.leader===player(s).id&&appointmentRule(s)==='speaker'&&chamberOf(character(id))==='house'}
function appointmentCandidates(s,sort='name',party='',goal=''){return chamberMembers(s,'house').filter(c=>(!party||c.party===party)&&(!goal||ambitions(c).includes(goal))).sort((a,b)=>sort==='opinion'?(s.opinion[b.id]||0)-(s.opinion[a.id]||0)||a.name.localeCompare(b.name):sort==='party'?a.party.localeCompare(b.party)||a.name.localeCompare(b.name):a.name.localeCompare(b.name))}

const DRINK={drink16:16,drink18:18,drink21:21,drinkfree:'none',drinkban:'ban'};
function statute(s){const x=legislature(s).statutes??(legislature(s).statutes={drinkingAge:18,taxMultiplier:1});x.flatTax??=.05*x.taxMultiplier;x.farmSubsidy??=0;return x}
function isBylaw(type){return ['chairrule','approval'].includes(type)}
function session(s){const d=new Date(Date.UTC(1902,10,5+s.day)),year=d.getUTCFullYear(),jan=new Date(Date.UTC(year,0,1)),start=new Date(Date.UTC(year,0,8+(2-jan.getUTCDay()+7)%7)),end=new Date(Date.UTC(year,3,year===1903?1:30));return {id:String(year),open:year%2===1&&d>=start&&d<=end,next:year%2===0?year+1:d<start?year:year+2,start:start.toISOString().slice(0,10),end:end.toISOString().slice(0,10)}}
function lawKey(type){return Object.hasOwn(DRINK,type)?'drinking':type}
function lawLocked(s,type){return !!legislature(s).enactments?.[session(s).id+':'+lawKey(type)]}
function calendarTick(s){const now=session(s),l=legislature(s),previous=l.calendarOpen||false,d=new Date(Date.UTC(1902,10,5+s.day));campaignCalendar(s,d.getUTCFullYear());if(primaryDay(s)===28)startPartyContests(s,d.getUTCFullYear());resolvePartyContests(s);if(d.getUTCFullYear()%2===0)resolveDuePrimaries(s,d.getUTCFullYear());if(now.open&&!previous){l.calendarOpen=true;installElection(s);l.institutions=null;log(s,'Regular legislative session opened.');notify(s,'Legislature convenes','The regular session has opened. Prepared bills have been introduced. The clock will remain paused until you resume.');for(const b of pendingBills(s).filter(b=>b.stage==='draft')){stageBill(s,b,true);log(s,'Introduced prepared bill: '+b.title)}}else if(!now.open&&previous){l.calendarOpen=false;for(const b of pendingBills(s).filter(b=>b.stage!=='governor'&&b.stage!=='draft'))finalBill(s,b,'expired',b.title+' expired at adjournment.');log(s,'Regular session adjourned.');notify(s,'Session adjourned','Unfinished legislation expires. The next election approaches.')}
 if(d.getUTCFullYear()%2===0&&electionDay(s)===0&&l.lastElection!==d.getUTCFullYear()){l.lastElection=d.getUTCFullYear();resolveGeneralElection(s,l.lastElection)}
}

const CAMPAIGN_POLICIES={farm:'Farm subsidies',rail:'Railroad regulation',schools:'Education spending',roads:'Road construction',taxes:'Higher taxation',drink21:'Higher drinking age',drinkban:'Prohibition'};
function electionState(s){return s.electionState??(s.electionState={officeholders:{},platforms:{},outreach:{},history:[],pending:null,officeLost:false})}
function electionDay(s){const d=new Date(Date.UTC(1902,10,5+s.day));let y=d.getUTCFullYear();if(y%2)y++;function day(year){const month=statute(s).electionMonth??10,n=new Date(Date.UTC(year,month,1));return new Date(Date.UTC(year,month,2+(2-n.getUTCDay()+6)%7))}let next=day(y);if(next<d||(next.getTime()===d.getTime()&&electionState(s).history.some(h=>h.year===y)))next=day(y+2);return Math.round((next-d)/86400000)}
// Development-only statements; not electoral evidence unless explicitly enabled.
function campaignPlatform(s,type,position){if(s.observer||!s.playerId||!Object.hasOwn(CAMPAIGN_POLICIES,type)||!['yes','no','neutral'].includes(position)||s.event||currentEvent(s))return false;const es=electionState(s),p=es.platforms[s.playerId]??(es.platforms[s.playerId]={});p[type]=position;return true}
function electionTesting(s,enabled){electionState(s).testStatements=!!enabled}
function voteRecord(s,id){const es=electionState(s);return es.records?.[id]||[]}
function recordFloorVotes(s,b,votes){const es=electionState(s);es.records??={};for(const [id,v] of Object.entries(votes)){if(!Object.hasOwn(CAMPAIGN_POLICIES,b.type)&&!Object.hasOwn(DRINK,b.type))continue;const law=statute(s),direction=b.type==='taxes'&&(b.terms?.rate??law.flatTax+.01)<law.flatTax||b.type==='farm'&&(b.terms?.monthlyPerFarmer??1)<law.farmSubsidy?-1:1;const party=affiliatedCharacter(s,id)?.party||'Unknown',peers=Object.entries(votes).filter(([other,w])=>other!==id&&affiliatedCharacter(s,other)?.party===party&&w!=='abstain'),yes=peers.filter(x=>x[1]==='yes').length,no=peers.length-yes;const line=yes===no?null:yes>no?'yes':'no';(es.records[id]??=[]).push({bill:b.id,type:b.type,vote:v,direction,day:s.day,partyLine:line,plank:parties(s)[party]?.platform[b.type]??'neutral'})}}
function recordAlignment(s,id,prefs,primary=false){const records=voteRecord(s,id).filter(r=>r.vote!=='abstain'&&Object.hasOwn(prefs,r.type)),weighted=records.reduce((n,r)=>{const age=Math.max(0,s.day-r.day),weight=Math.pow(.5,age/1460);return {sum:n.sum+(prefs[r.type]-50)*(r.vote==='yes'?1:-1)*(r.direction||1)*weight,weight:n.weight+weight}},{sum:0,weight:0});return weighted.sum/Math.max(1,weighted.weight)}
// Fictional party discipline uses actual caucus votes, with distinct simulated plank preferences.
function partyPlank(party,type){const h=hash('plank:'+party+':'+type)%3;return h===0?'neutral':h===1?'yes':'no'}
function primaryDiscipline(s,id){const c=character(id),rows=voteRecord(s,id).filter(r=>r.vote!=='abstain');let n=0,w=0;for(const r of rows){const weight=Math.pow(.5,Math.max(0,s.day-r.day)/1460),plank=r.plank??parties(s)[c?.party]?.platform[r.type]??partyPlank(c?.party||'Unknown',r.type),position=(r.direction||1)===-1?(r.vote==='yes'?'no':'yes'):r.vote;n+=weight*((r.partyLine?(r.vote===r.partyLine?8:-18):0)+(plank!=='neutral'?(position===plank?8:-18):0));w+=weight}return n/Math.max(1,w)}
function sessionStats(s,id){const year=String(id??(session(s).open?session(s).id:session(s).next-2)),all=legislature(s).bills.filter(b=>String(b.sessionId??'')===year&&b.stage!=='draft'),counts={introduced:all.length,approval:0,committee:0,floor:0,governor:0,override:0,enacted:0,failed:0,vetoed:0,expired:0};for(const b of all){const key=b.status==='pending'?b.stage:b.status;if(Object.hasOwn(counts,key))counts[key]++}return {year,...counts}}
function sessionCountdown(s){if(session(s).open)return {open:true,days:daysRemaining(s)};const year=session(s).next,jan=new Date(Date.UTC(year,0,1)),start=new Date(Date.UTC(year,0,8+(2-jan.getUTCDay()+7)%7));return {open:false,days:Math.max(0,Math.round((start-Date.parse(date(s)))/86400000)),date:start.toISOString().slice(0,10)}}
function campaignVisit(s){if(s.observer||!s.playerId||s.event||currentEvent(s)||s.money<25||electionDay(s)>180)return false;const e=electionState(s),r=e.outreach[s.playerId]??(e.outreach[s.playerId]={score:0,last:-100});if(s.day-r.last<7||r.score>=20)return false;s.money-=25;r.last=s.day;r.score=Math.min(20,r.score+3);log(s,'Campaign visit improved local name recognition.');return true}
let precinctInputs={},countyInputs={};
function configurePrecincts(rows){precinctInputs=rows||{};return Object.values(precinctInputs).reduce((n,r)=>n+r.length,0)}
function candidatePlatform(s,c){const declared=electionState(s).platforms[c.id]||{};return Object.fromEntries(Object.keys(CAMPAIGN_POLICIES).map(k=>[k,declared[k]||((hash(c.id+':platform:'+k)%3===0)?'neutral':policyPreference(c,k)>=0?'yes':'no')]))}
function precinctPreferences(data,group){const p=Object.fromEntries(Object.keys(CAMPAIGN_POLICIES).map(k=>[k,publicPolicy(data,k)]));p.farm=({Farmers:95,Workers:25,Merchants:25,Professionals:25,Landowners:55})[group];p.taxes=Math.max(5,Math.min(95,p.taxes+({Farmers:0,Workers:8,Merchants:-12,Professionals:0,Landowners:-18})[group]));return p}

function parties(s){const es=electionState(s);if(!es.parties){es.parties={};for(const name of ['Democrat','Republican','Populist',...new Set(roster.map(c=>c.party).filter(p=>p&&p!=='Unknown'))]){if(es.parties[name])continue;const members=roster.filter(c=>c.party===name&&chamberOf(c));es.parties[name]={name,chair:members[0]?.id||null,platform:Object.fromEntries(Object.keys(CAMPAIGN_POLICIES).map(k=>[k,partyPlank(name,k)])),nomination:'primary',conventions:[]}}}if(es.parties.Democratic){if(!es.parties.Democrat)es.parties.Democrat={...es.parties.Democratic,name:'Democrat'};delete es.parties.Democratic}return es.parties}
function requestMembershipChange(s,name){if(s.observer||s.event||currentEvent(s))return false;const p=player(s);if(name==='Independent'){if(p.party==='Independent')return false;events(s).push({kind:'party-membership',title:'Leave the '+p.party+' party?',body:'You will become an independent. Your legislative seat will remain yours, but your party affiliation and convention rights will change.',party:name,choices:[['confirm','Leave party'],['cancel','Remain a member']]});return true}const result=changeMembership(s,name),chair=parties(s)[name]?.chair;events(s).push({kind:'notice',title:result.ok?'Membership accepted':'Membership rejected',body:result.ok?'The '+name+' chairman approved your application. You are now a member.':result.reason,candidate:chair});return true}
function changeMembership(s,name){if(s.observer||s.event||currentEvent(s)||electionState(s).candidacy&&['primary','general'].includes(electionState(s).candidacy.stage))return {ok:false,reason:'Unavailable during an active campaign or decision'};const p=player(s),es=electionState(s);es.membership??={};if(name==='Independent'){for(const party of Object.values(parties(s)))if(party.chair===p.id)party.chair=null;es.membership[p.id]='Independent';log(s,'Left the '+p.party+' party.');return {ok:true}}if(p.party!=='Independent')return {ok:false,reason:'Leave your current party first'};const target=parties(s)[name];if(!target?.chair)return {ok:false,reason:'No chairman available'};const score=(s.opinion[target.chair]||0)+diplomacy(s).credibility+10;if(score<0)return {ok:false,reason:'The chairman declined your application'};es.membership[p.id]=name;log(s,'The '+name+' chairman approved your membership.');return {ok:true}}
function partyMembers(s,name){return [...new Map([...roster.filter(c=>c.id.startsWith('tx-lrl:')),...['house','senate'].flatMap(ch=>chamberMembers(s,ch)),...(!s.observer&&player(s).party===name?[player(s)]:[])].map(c=>({...c,party:electionState(s).membership?.[c.id]??c.party})).filter(c=>c.party===name).map(c=>[c.id,c])).values()]}
function partyChairGoal(s,name){const d=diplomacy(s),e=partyContest(s,name);if(!e||e.status!=='pending'||!e.candidates.includes(player(s).id)||s.observer)return false;const old=activeGoals(s).find(g=>g.subject?.kind==='party-chair'&&g.subject.id===name);if(old)return old;if(activeGoals(s).length>=3)return false;const g={id:'g'+(++d.sequence),type:'nomination',subject:{kind:'party-chair',id:name,day:e.day},start:s.day,status:'active',support:[]};d.goals.push(g);return g}
function partyContest(s,name){const p=parties(s)[name];return p?.contest||null}
function startPartyContests(s,year){for(const p of Object.values(parties(s))){if(p.contest?.year===year)continue;const members=partyMembers(s,p.name);if(!members.length)continue;const ranked=members.slice().sort((a,b)=>primaryDiscipline(s,b.id)-primaryDiscipline(s,a.id)||a.id.localeCompare(b.id));const candidates=[...new Set([p.chair&&members.some(c=>c.id===p.chair)?p.chair:null,...ranked.slice(0,3).map(c=>c.id)].filter(Boolean))].slice(0,3);p.contest={year,day:s.day+14,status:'pending',candidates,pledges:{},playerVote:null,proposals:[]}}notify(s,'Party conventions approaching','Party leadership contests and proposed rules will be decided in fourteen days.');log(s,'Party convention campaigns opened.')}
function runPartyChair(s,name){const p=parties(s)[name],e=p?.contest,id=player(s).id;if(s.observer||player(s).party!==name||!e||e.status!=='pending'||e.candidates.includes(id))return false;e.candidates.push(id);return true}
function partyChairForecast(s,name){const p=parties(s)[name],e=p?.contest;if(!e)return null;const totals=Object.fromEntries(e.candidates.map(id=>[id,0])),seats=[];for(const c of partyMembers(s,name)){const scores=e.candidates.map(id=>{const score=(id===c.id?100:0)+(id===p.chair?8:0)+primaryDiscipline(s,id)*.45+(id===player(s).id?(s.opinion[c.id]||0)*.65:hash(c.id+':'+id+':chair')%31-15)+(e.pledges[c.id]===id?40:0);return {id,score}}).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));const condition=e.conditionalVote,q=condition&&e.proposals.find(q=>q.kind==='plank'&&q.target===condition.target&&q.value===condition.value),adopted=q&&Object.values(partyProposalVotes(s,p,q)).filter(v=>v==='yes').length>partyMembers(s,name).length/2;const playerChoice=condition?(adopted?condition.candidate:null):e.playerVote;const id=c.id===player(s).id&&condition?(playerChoice||null):c.id===player(s).id&&playerChoice?playerChoice:(e.lobbied?.[c.id]&&e.candidates.includes(e.lobbied[c.id])?e.lobbied[c.id]:e.pledges[c.id]&&e.candidates.includes(e.pledges[c.id])?e.pledges[c.id]:scores[0]?.id);if(id&&Object.hasOwn(totals,id))totals[id]++;seats.push({id:c.id,choice:id,scores})}return {totals,seats}}
function conditionalPartyVote(s,name,id,target,value){const p=parties(s)[name],e=p?.contest;if(s.observer||player(s).party!==name||e?.status!=='pending'||!e.candidates.includes(id)||!Object.hasOwn(CAMPAIGN_POLICIES,target)||!['yes','no','neutral'].includes(value))return null;const c=character(id),score=(s.opinion[id]||0)+15+(value==='neutral'?10-Math.abs(policyPreference(c,target)):(value==='yes'?1:-1)*policyPreference(c,target))-20;if(score<0)return {accepted:false,score};let q=e.proposals.find(q=>q.kind==='plank'&&q.target===target);if(q&&q.value!==value)return {accepted:false,score,reason:'Conflicting proposal already pending'};if(!q){q={kind:'plank',target,value,sponsor:player(s).id};e.proposals.push(q)}q.endorsers??=[];if(!q.endorsers.includes(id))q.endorsers.push(id);e.conditionalVote={candidate:id,target,value};e.playerVote=null;return {accepted:true,score}}
function partyProposalVotes(s,p,q){return Object.fromEntries(partyMembers(s,p.name).map(c=>[c.id,q.pledges?.[c.id]|| (c.id===q.sponsor||q.endorsers?.includes(c.id)||(['nomination','primary-open','primary-days'].includes(q.kind)?hash(c.id+':'+q.value)%100<55:q.value==='neutral'?Math.abs(policyPreference(c,q.target))<10:(q.value==='yes'?1:-1)*policyPreference(c,q.target)>0)?'yes':'no')]))}
function supportPartyChair(s,name,id){const e=partyContest(s,name);if(s.observer||player(s).party!==name||e?.status!=='pending'||!e.candidates.includes(id))return false;e.playerVote=id;e.conditionalVote=null;return true}
function seekPartySupport(s,name,id){const e=partyContest(s,name),p=player(s),c=character(id);if(s.observer||p.party!==name||e?.status!=='pending'||!e.candidates.includes(p.id)||!partyMembers(s,name).some(x=>x.id===id)||id===p.id||e.pledges[id]||s.money<10)return null;const factors=[['Personal opinion',(s.opinion[id]||0)],['Party record',Math.round(primaryDiscipline(s,p.id)-primaryDiscipline(s,id))],['Reluctance',-20],['Shared party',10]];const score=factors.reduce((n,x)=>n+x[1],0);s.money-=10;if(score>=0)e.pledges[id]=p.id;return {score,factors,accepted:score>=0}}
function lobbyClosedVote(s,kind,name,voter,target,choice='yes'){if(s.observer||s.event||currentEvent(s)||voter===s.playerId||s.money<10)return null;const c=character(voter);if(!c)return null;let e,q;if(kind==='speaker'){e=institutions(s).house.election;if(e?.status!=='pending'||!e.candidates.includes(target)||!chamberMembers(s,'house').some(x=>x.id===voter))return null}else{e=partyContest(s,name);if(e?.status!=='pending'||!partyMembers(s,name).some(x=>x.id===voter))return null;if(kind==='chair'&&!e.candidates.includes(target))return null;if(kind==='plank'){q=e.proposals.find(x=>x.target===target);if(!q||!['yes','no'].includes(choice))return null}}const map=q?(q.pledges??={}):(e.lobbied??={});if(map[voter])return null;const score=(s.opinion[voter]||0)+(c.party===player(s).party?15:0)+diplomacy(s).credibility-25;s.money-=10;if(score>=0)map[voter]=q?choice:target;return {accepted:score>=0,score}}
function proposePartyRule(s,name,kind,target,value){const p=parties(s)[name],e=p?.contest;if(s.observer||player(s).party!==name||e?.status!=='pending'||e.proposals.some(x=>x.kind===kind&&x.target===target))return false;if(kind==='primary-open'){target='primary-open';if(!['open','closed'].includes(value))return false}else if(kind==='primary-days'){target='primary-days';value=Number(value);if(![60,90,105,120].includes(value))return false}else if(kind==='nomination'){if(!['primary','convention'].includes(value))return false;target='method';if(value===p.nomination)return false}else if(kind==='plank'){if(!Object.hasOwn(CAMPAIGN_POLICIES,target)||!['yes','no','neutral'].includes(value)||p.platform[target]===value)return false}else return false;e.proposals.push({kind,target,value,sponsor:player(s).id});return true}
function partyConvention(s,year){for(const p of Object.values(parties(s))){const members=partyMembers(s,p.name);if(!members.length)continue;if(p.contest?.year!==year){const ranked=members.slice().sort((a,b)=>primaryDiscipline(s,b.id)-primaryDiscipline(s,a.id)||a.id.localeCompare(b.id));p.contest={year,status:'pending',candidates:ranked.slice(0,3).map(c=>c.id),pledges:{},proposals:[]}}const e=p.contest,f=partyChairForecast(s,p.name);if(e.status!=='pending')continue;p.chair=Object.keys(f.totals).sort((a,b)=>f.totals[b]-f.totals[a]||a.localeCompare(b))[0]||p.chair;e.status='resolved';e.winner=p.chair;e.totals=f.totals;for(const deal of diplomacy(s).deals.filter(x=>x.status==='pending'&&x.obligation?.kind==='party-vote'&&x.obligation.subject===p.name&&x.obligation.year===year)){const actual=f.seats.find(x=>x.id===player(s).id)?.choice;if(actual===deal.obligation.vote)fulfillDeal(s,deal.id,true);else breakDeal(s,deal.id)}for(const g of activeGoals(s).filter(g=>g.subject?.kind==='party-chair'&&g.subject.id===p.name))g.status=p.chair===player(s).id?'completed':'failed';for(const k of Object.keys(CAMPAIGN_POLICIES)){const avg=members.reduce((n,c)=>n+policyPreference(c,k),0)/members.length;p.platform[k]=avg>5?'yes':avg< -5?'no':'neutral'}for(const q of e.proposals||[]){q.votes=partyProposalVotes(s,p,q);const yes=Object.values(q.votes).filter(v=>v==='yes').length;q.yes=yes;q.total=members.length;q.passed=yes>members.length/2;if(q.passed){if(q.kind==='nomination')p.nomination=q.value;else if(q.kind==='primary-open')p.primaryOpen=q.value==='open';else if(q.kind==='primary-days')p.primaryDays=q.value;else p.platform[q.target]=q.value}}p.conventions.push({year,chair:p.chair,platform:{...p.platform},nomination:p.nomination,primaryDays:p.primaryDays??105,primaryOpen:p.primaryOpen??false,totals:e.totals,proposals:e.proposals})}log(s,'State party conventions selected leadership and platforms.')}
function resolvePartyContests(s){for(const p of Object.values(parties(s))){npcContestEndorsement(s,p.contest,'party',p.name);if(p.contest?.status==='pending'&&s.day>=p.contest.day){partyConvention(s,p.contest.year);notify(s,'Party convention results','State party leadership and rule votes have been decided.');break}}}
function homeRace(s){const p=character(s.playerId);if(!p)return null;const base=roster.find(c=>chamberOf(c)&&(c.id===p.id||electionState(s).officeholders[c.id]===p.id||p.id.endsWith(':'+c.id)));if(base)return {baseId:base.id,chamber:chamberOf(base),approximate:false};const home=String(p.home||'').toLowerCase().replace(/[^a-z0-9]/g,'');const match=roster.find(c=>chamberOf(c)==='house'&&(c.terms[0].counties||[]).some(n=>n.toLowerCase().replace(/[^a-z0-9]/g,'')===home));return match?{baseId:match.id,chamber:'house',approximate:true}:null}
function demographicState(s){return s.demographics??(s.demographics={counties:{},lastMonth:0})}
function demographicTick(s){const d=demographicState(s);if(s.day%30||d.lastMonth===s.day)return;const rows=Object.entries(constituencyData).map(([key,data])=>{const prev=d.counties[key]||{population:data.population,young:.38,adult:.49,older:.13};const local=economyFromBaseline(data,s.day,developmentBonus(s,key));const p=prev.population,births=Math.round(p*.0025),deaths=Math.round(p*(.0005+prev.older*.004)),young=prev.young*p+births-prev.young*p/252,adult=prev.adult*p+prev.young*p/252-prev.adult*p/480,older=Math.max(0,prev.older*p+prev.adult*p/480-deaths);return {key,population:Math.max(0,p+births-deaths),ages:[young,adult,older],births,deaths,attraction:Math.max(1,local.wealth+local.industry*.6+local.infrastructure*.3),moved:0}});if(!rows.length)return;const movers=rows.map(r=>Math.min(r.population,Math.round(r.population*.001))),total=movers.reduce((n,x)=>n+x,0),dest=apportion(total,rows.map(r=>r.population*r.attraction));rows.forEach((r,i)=>{const n=r.population,ages=apportion(n,r.ages),out=apportion(movers[i],ages),incoming=apportion(dest[i],[.25,.65,.10]),final=ages.map((x,j)=>x-out[j]+incoming[j]);r.population=n-movers[i]+dest[i];d.counties[r.key]={population:r.population,young:final[0]/Math.max(1,r.population),adult:final[1]/Math.max(1,r.population),older:final[2]/Math.max(1,r.population),births:r.births,deaths:r.deaths,netMigration:dest[i]-movers[i]}});d.lastMonth=s.day}
function demographicCounty(s,key){return demographicState(s).counties[key]||{population:constituencyData[key]?.population||0,young:.38,adult:.49,older:.13,births:0,deaths:0,netMigration:0}}
function localPartisanship(key,id,local,group){const u=local.urbanization??.5,a=(local.agriculture??50)/100,i=(local.industry??50)/100,w=(local.wealth??50)/100,e=(local.education??50)/100;const classBase={Farmers:[58,8,26,8],Workers:[46,25,15,14],Merchants:[39,45,5,11],Professionals:[40,42,4,14],Landowners:[64,24,3,9]}[group]||[50,25,12,13];const republican=Math.max(4,classBase[1]+(u-.5)*27+(i-.5)*22+(e-.5)*12+(w-.5)*15),populist=Math.max(3,classBase[2]+(a-.5)*25-(w-.5)*12),independent=classBase[3];return [Math.max(8,100-republican-populist-independent),republican,populist,independent]}
function cohortGroups(s,key,id,local){const d=demographicCounty(s,key),groups=[];for(const g of populationGroups(local)){const ages=apportion(g.population,[d.young,d.adult,d.older]);for(let i=0;i<3;i++){const age=['Under voting age','Adult','Older'][i],weights=localPartisanship(key,id,local,g.name),parts=apportion(ages[i],weights);['Democrat','Republican','Populist','Independent'].forEach((party,j)=>{const split=apportion(parts[j],party==='Independent'?[0,1]:[.65,.35]);for(let t=0;t<2;t++)if(split[t])groups.push({name:g.name,age,party,loyalty:t?'Moderate':'Loyalist',population:split[t]})})}}return groups}
function primaryDay(s){return electionDay(s)-105}
function primaryRules(s,name){const p=parties(s)[name];return {days:p?.primaryDays??105,open:p?.primaryOpen??false}}
function partyPrimaryDay(s,name){return electionDay(s)-primaryRules(s,name).days}
function conventionCountdown(s){const pending=Object.values(parties(s)).filter(p=>p.contest?.status==='pending').map(p=>p.contest.day);if(pending.length)return {active:true,days:Math.max(0,Math.min(...pending)-s.day)};let days=primaryDay(s)-28;if(days<0){const d=new Date(Date.UTC(1902,10,5+s.day)),year=d.getUTCFullYear()+(d.getUTCFullYear()%2?1:2),nov=new Date(Date.UTC(year,10,2)),election=new Date(Date.UTC(year,10,2+(2-nov.getUTCDay()+7)%7));days=Math.round((election-d)/86400000)-133}return {active:false,days:Math.max(0,days)}}

function resolveDuePrimaries(s,year){const es=electionState(s),days=electionDay(s);if(days<0||days>150)return;const due=Object.values(parties(s)).filter(p=>days===primaryRules(s,p.name).days);if(!due.length)return;es.primaryCompleted??={};const names=due.map(p=>p.name).filter(name=>!es.primaryCompleted[year+':'+name]);if(!names.length)return;resolvePrimaries(s,year,names);for(const name of names)es.primaryCompleted[year+':'+name]=true}
function resolvePrimaries(s,year,names=null){const es=electionState(s);es.primaries??=[];if(!names&&es.primaries.some(x=>x.year===year))return;const results=['house','senate'].flatMap(ch=>roster.filter(c=>chamberOf(c)===ch).filter(c=>!names||names.includes(affiliatedCharacter(s,es.officeholders[c.id]||c.id)?.party)).map(c=>electionForecast(s,c.id,'primary')).filter(Boolean));if(!results.length)return;for(const r of results){const p=parties(s)[affiliatedCharacter(s,r.candidates[0].id)?.party];if(p?.nomination==='convention'){const members=partyMembers(s,p.name),scores=r.candidates.map(c=>({id:c.id,score:primaryDiscipline(s,c.id)+(p.chair===c.id?12:0)+(c.id===player(s).id?members.reduce((n,m)=>n+(s.opinion[m.id]||0),0)/Math.max(1,members.length)*.4:0)}));r.winner=scores.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))[0].id;r.method='convention'}else r.method='primary'}es.nominations??={};for(const r of results)es.nominations[r.baseId]=r.winner;if(es.candidacy?.stage==='primary'&&results.some(r=>r.baseId===es.candidacy.id)){const ca=es.candidacy,won=es.nominations[ca.id]===ca.person;ca.stage=won?'general':'defeated';notify(s,'Your nomination result',won?'You won the nomination. The general election campaign begins.':'You lost the nomination. You may continue political work as a citizen.')}es.primaries.push({year,date:date(s),results:results.map(r=>({baseId:r.baseId,winner:r.winner,method:r.method,candidates:r.candidates.map(({id,name,votes})=>({id,name,votes}))}))});notify(s,'Party nominations','Party nominees have been selected.');log(s,'Party nomination results recorded.')}
function electionForecast(s,baseId,mode='general'){
 const base=character(baseId);if(!base||!chamberOf(base))return null;
 const es=electionState(s),retiring=es.retiringYear===new Date(Date.UTC(1902,10,5+s.day)).getUTCFullYear()&&(es.candidacy?.id!==baseId||['withdrawn','defeated'].includes(es.candidacy?.stage))&&(es.officeholders[baseId]||baseId)===s.playerId;const incumbentId=retiring?'tx-lrl:challenger:'+baseId:es.officeholders[baseId]||baseId;const inc=affiliatedCharacter(s,mode==='general'&&es.nominations?.[baseId]||incumbentId);let other=mode==='general'&&es.nominations?.[baseId]?character(inc.party===base.party?'tx-lrl:opposition:'+baseId:baseId):character(inc.id===baseId?'tx-lrl:challenger:'+baseId:inc.party!==base.party?'tx-lrl:opposition-challenger:'+baseId:baseId);if(retiring&&other?.id===s.playerId)other=character('tx-lrl:opposition-challenger:'+baseId);if(mode==='primary'&&es.candidacy?.stage==='primary'&&es.candidacy?.id===baseId&&es.candidacy.person!==inc.id&&affiliatedCharacter(s,es.candidacy.person)?.party===inc.party)other=character(es.candidacy.person);if(other)other=affiliatedCharacter(s,other.id);if(mode==='general'&&(!other||other.party===inc.party||other.id===inc.id)){const alternatives=[baseId,'tx-lrl:opposition:'+baseId,'tx-lrl:opposition-challenger:'+baseId,'tx-lrl:challenger:'+baseId].map(id=>affiliatedCharacter(s,id)).filter(x=>x&&x.id!==inc.id&&x.party!==inc.party&&(!retiring||x.id!==s.playerId));other=alternatives[0]||other}if(!other)return null;
 const a=candidatePlatform(s,inc),b=candidatePlatform(s,other),keys=[...new Set((base.terms[0].counties||[]).map(n=>n.toLowerCase().replace(/[^a-z0-9]/g,'')))],precincts=[],counties=[],groups={},discipline=primaryDiscipline(s,inc.id)-primaryDiscipline(s,other.id);
 const rows=keys.filter(k=>constituencyData[k]);if(!rows.length)rows.push('fallback');
 for(const k of rows){const raw=countyInputs[k]||{id:'historical-county:'+k,population:10000,settlements:[]},bonus=developmentBonus(s,k),data=constituencyData[k]||baseline(raw),county=economyFromBaseline(data,s.day,bonus),inputs=precinctInputs[k],units=inputs?.length?precinctEconomy(raw,inputs,s.day,bonus).units:{['estimated:'+k]:county},ct={key:k,votes:[0,0],population:0};
 const previous=economyFromBaseline(data,Math.max(0,s.day-360),{...bonus,wealth:0}),prospects=Math.max(-18,Math.min(18,(county.wealth-previous.wealth)*1.4+(county.population/Math.max(1,previous.population)-1)*100-(fiscal(s).cash<0?4:0)));
 const pop=demographicCounty(s,k).population||county.population,unitEntries=Object.entries(units),allocated=apportion(pop,unitEntries.map(([,u])=>u.population));for(const [index,[id,original]] of unitEntries.entries()){const local={...original,population:allocated[index]},pr={id,county:k,population:local.population,votes:[0,0],groups:[]};for(const g of cohortGroups(s,k,id,local)){
 const prefs=precinctPreferences(local,g.name),affinity=p=>Object.keys(CAMPAIGN_POLICIES).reduce((n,k)=>n+(p[k]==='neutral'?0:(prefs[k]-50)*(p[k]==='yes'?1:-1)),0)/Object.keys(CAMPAIGN_POLICIES).length;
 const party=(inc.party===other.party?0:(Number(g.party===inc.party)-Number(g.party===other.party))*(g.loyalty==='Loyalist'?42:20));
 const conduct=id=>Math.max(-20,Math.min(20,es.conduct?.[id]||0));
 const primary=mode==='primary',record=recordAlignment(s,inc.id,prefs,primary)-recordAlignment(s,other.id,prefs,primary);
 const factors=[['County economic prospects',prospects*(primary?.8:2)],['Party loyalty',primary?0:party],['Recorded legislative votes',record*(primary?.65:.22)],['Party plank and caucus discipline',primary?discipline*(g.loyalty==='Loyalist'?1:.4):discipline*(g.loyalty==='Loyalist'&&g.party===inc.party?.15:-.15)],['Incumbency',((es.officeholders[baseId]||baseId)===inc.id?4:0)-((es.officeholders[baseId]||baseId)===other.id?4:0)],['Campaign outreach',((es.outreach[inc.id]?.score||0)-(es.outreach[other.id]?.score||0))*.25],['Local political variation',0],['Development test statements',es.testStatements?(affinity(a)-affinity(b))*.4:0]];
 const score=factors.reduce((n,x)=>n+x[1],0),share=Math.max(.08,Math.min(.92,.5+score/100)),voters=g.age==='Under voting age'?0:primary&&!primaryRules(s,inc.party).open&&g.party!==inc.party?0:Math.round(g.population*(primary?.28:g.loyalty==='Loyalist'?.52:.38)),yes=Math.round(voters*share),votes=[yes,voters-yes];
 pr.groups.push({name:g.name+' · '+g.party+' · '+g.loyalty+' · '+g.age,class:g.name,party:g.party,loyalty:g.loyalty,age:g.age,population:g.population,preferences:prefs,votes,factors});pr.votes[0]+=yes;pr.votes[1]+=voters-yes;
 const agg=groups[g.name]??(groups[g.name]={name:g.name,population:0,votes:[0,0],factors:factors.map(([label])=>[label,0]),weight:0});agg.population+=g.population;agg.votes[0]+=yes;agg.votes[1]+=voters-yes;agg.weight+=voters;factors.forEach((x,i)=>agg.factors[i][1]+=x[1]*voters);
 }ct.population+=pr.population;ct.votes[0]+=pr.votes[0];ct.votes[1]+=pr.votes[1];precincts.push(pr)}counties.push(ct)}
 const av=counties.reduce((n,x)=>n+x.votes[0],0),bv=counties.reduce((n,x)=>n+x.votes[1],0);
 return {mode,baseId,chamber:chamberOf(base),district:base.terms[0].district,candidates:[{id:inc.id,name:inc.name,votes:av,platform:a},{id:other.id,name:other.name,votes:bv,platform:b}],groups:Object.values(groups).map(g=>({...g,factors:g.factors.map(([k,v])=>[k,v/Math.max(1,g.weight)])})),counties,precincts,winner:av>=bv?inc.id:other.id,total:av+bv}
}
function electionForecasts(s,ch){return roster.filter(c=>chamberOf(c)===ch).map(c=>electionForecast(s,c.id)).filter(Boolean)}
function electionRaces(s,ch){return roster.filter(c=>chamberOf(c)===ch).map(c=>({baseId:c.id,district:c.terms[0].district,name:character(electionState(s).officeholders[c.id]||c.id)?.name||c.name}))}
function commissionPoll(s,baseId,size=400){if(s.observer||!s.playerId||s.event||currentEvent(s)||! [100,400,1000].includes(size))return null;const cost={100:25,400:75,1000:150}[size],es=electionState(s);if(s.money<cost)return null;es.polls??=[];const existing=es.polls.find(p=>p.baseId===baseId&&p.day===s.day&&p.size===size);if(existing)return existing;const race=electionForecast(s,baseId);if(!race||!race.total)return null;const share=race.candidates[0].votes/race.total,moe=1.96*Math.sqrt(.25/size)*100;let yes=0;for(let i=0;i<size;i++){let h=hash(baseId+':poll:'+s.day+':'+size+':'+i);h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);h=(h^(h>>>16))>>>0;if(h/4294967296<share)yes++;}const poll={baseId,day:s.day,date:date(s),size,cost,moe,candidates:race.candidates.map((x,i)=>({id:x.id,name:x.name,percent:100*(i?size-yes:yes)/size}))};s.money-=cost;es.polls.push(poll);return poll}
function publicConduct(s,id,delta){const es=electionState(s);es.conduct??={};es.conduct[id]=Math.max(-40,Math.min(40,(es.conduct[id]||0)+delta))}
function resolveGeneralElection(s,year){const es=electionState(s),test=es.testStatements;es.testStatements=false;const results=['house','senate'].flatMap(ch=>electionForecasts(s,ch));es.testStatements=test;es.pending=Object.fromEntries(results.map(r=>[r.baseId,r.winner]));if(es.retiringYear===year||es.candidacy){for(const k of Object.keys(es.pending)){if(es.pending[k]!==s.playerId)continue;if(es.candidacy?.stage==='general'&&es.candidacy.id===k)continue;const race=results.find(r=>r.baseId===k);es.pending[k]=race.candidates.find(c=>c.id!==s.playerId)?.id||null;}}if(es.candidacy&&es.pending[es.candidacy.id]===es.candidacy.person){for(const k of Object.keys(es.pending))if(k!==es.candidacy.id&&es.pending[k]===es.candidacy.person){const race=results.find(r=>r.baseId===k);es.pending[k]=race.candidates.find(c=>c.id!==es.candidacy.person)?.id||null}}es.lastPrecinctResults={};for(const r of results)for(const p of r.precincts){(es.lastPrecinctResults[p.id]??=[]).push({date:date(s),chamber:r.chamber,district:r.district,baseId:r.baseId,population:p.population,candidates:r.candidates.map((x,i)=>({id:x.id,name:x.name,party:affiliatedCharacter(s,x.id)?.party||'Unknown',votes:p.votes[i]}))})}es.history.push({year,date:date(s),results:results.map(r=>({baseId:r.baseId,chamber:r.chamber,district:r.district,candidates:r.candidates.map(({id,name,votes})=>({id,name,votes})),winner:r.winner}))});const own=results.find(r=>r.candidates.some(c=>c.id===s.playerId));const changed=results.filter(r=>r.winner!==r.candidates[0].id).length;log(s,'General election: '+changed+' legislative seats changed hands.');notify(s,'General election results',changed+' seats changed hands.'+(own?' Your result: '+(own.winner===s.playerId?'elected':'defeated')+'. New terms begin at the next session.':''));es.outreach={};es.nominations=null;es.candidacy=null}
function installElection(s){const es=electionState(s);if(!es.pending)return;const before=legislativeTitles(s);es.officeholders=es.pending;es.pending=null;es.careerHistory??=[];for(const t of before){const next=es.officeholders[t.id];if(next!==t.holder){if(t.holder)es.careerHistory.push({id:t.holder,day:s.day,office:t.name,action:'Left office'});if(next)es.careerHistory.push({id:next,day:s.day,office:t.name,action:'Entered office'})}}const p=character(s.playerId);if(p&&chamberOf(p)){es.officeLost=!Object.values(es.officeholders).includes(p.id);if(es.officeLost){for(const b of pendingBills(s).filter(b=>b.sponsor===p.id&&b.stage==='draft'))finalBill(s,b,'expired',b.title+' expired because its sponsor lost office.');notify(s,'Term ended','You lost your seat and are now a private citizen. You can campaign to regain office at the next election.')}}}

function inSession(s){return s.autonomy===false||session(s).open}
function draftAllowed(s,c,type){return (!inSession(s)||!lawLocked(s,type))&&!!chamberOf(c)&&(!isBylaw(type)||chamberOf(c)==='house')&&(!Object.hasOwn(DRINK,type)||statute(s).drinkingAge!==DRINK[type])}
function introductionAllowed(s,c,type){return inSession(s)&&holdsSeat(s,c.id)&&draftAllowed(s,c,type)}
function daysRemaining(s){return session(s).open?Math.floor((Date.parse(session(s).end)-Date.parse(date(s)))/86400000):0}
function approvalRequired(s){return !!legislature(s).approvalRequired}
function speakerApproves(s,b){const leader=character(institutions(s).house.leader);if(!leader)return false;return leader.id===b.sponsor||billIntention(s,b,leader).score>=0}
function decideIntroduction(s,id,allow){const b=pendingBills(s).find(b=>b.id===id&&b.stage==='approval');if(!b||institutions(s).house.leader!==player(s).id)return false;if(allow){b.stage=isBylaw(b.type)?'floor':'committee';b.voteDay=s.day+7;authorNotice(s,b,'Introduction approved',b.title+' was approved for introduction.')}else finalBill(s,b,'failed',b.title+' was denied introduction.');return true}
function opinionFactors(s,id){const history=s.opinionHistory?.[id]||[],total=s.opinion[id]||0,known=history.reduce((n,x)=>n+x[1],0);return [['Starting / legacy relationship',total-known],...history]}
function recordOpinion(s,id,delta,reason){s.opinion[id]=(s.opinion[id]||0)+delta;s.opinionHistory??={};(s.opinionHistory[id]??=[]).push([reason,delta])}
function publicPolicy(data,type){const e=data,urban=Math.max(0,Math.min(1,(e.industry||0)/100)),traditional=Math.max(0,Math.min(1,(e.agriculture||0)/100)),strict=Math.max(0,Math.min(1,.45+traditional*.45-urban*.25));const pref={farm:.12+traditional*.85,drink16:.55-strict*.45,drink18:.65-strict*.2,drink21:.35+strict*.45,drinkfree:.50-strict*.45,drinkban:.12+strict*.55,rail:.35+traditional*.45-urban*.15,schools:.55+(100-(e.education||0))*.002,roads:.55+(100-(e.infrastructure||0))*.002,taxes:.45+(50-(e.wealth||0))*.003};return Math.round(100*Math.max(0,Math.min(1,pref[type]??.5)))}
function fiscal(s){return s.fiscal??(s.fiscal={cash:500000,revenue:0,expense:0,projects:[],lastMonth:0})}
function fundPolicy(s,b){const f=fiscal(s);if(b.type==='farm'){statute(s).farmSubsidy=b.terms?.monthlyPerFarmer??1;return}if(b.type==='taxes'){statute(s).flatTax=b.terms?.rate??Math.min(.25,statute(s).flatTax+.01);return}if(!['roads','schools'].includes(b.type))return;const rows=Object.entries(constituencyData).sort((a,b)=>(b[1].population*(100-b[1][b.type==='roads'?'infrastructure':'education']))-(a[1].population*(100-a[1][b.type==='roads'?'infrastructure':'education'])));const cost=20000;for(const [key] of rows.slice(0,3)){f.cash-=cost;f.capitalSinceClose=(f.capitalSinceClose||0)+cost;f.projects.push({county:key,type:b.type,start:s.day,finish:s.day+180,cost,status:'building'})}}

function populationGroups(data){
 const pop=Math.max(0,Math.round(data.population)),a=(data.agriculture||0)/100,i=(data.industry||0)/100,e=(data.education||0)/100,w=(data.wealth||0)/100;
 const names=['Farmers','Workers','Merchants','Professionals','Landowners'],weights=[.12+.65*a,.15+.55*i,.08+.12*i,.04+.12*e,.04+.05*w],counts=apportion(pop,weights),multipliers=[.85,.9,1.35,1.6,2.1],total=Math.round(pop*(1+(data.wealth||0)*.12)),income=apportion(total,counts.map((n,j)=>n*multipliers[j]));
 return names.map((name,j)=>({name,population:counts[j],income:income[j]}));
}
function farmerCount(data){return populationGroups(data)[0].population}
function incomeBase(data){return populationGroups(data).reduce((n,g)=>n+g.income,0)}
function countyFinance(s,key,data){
 const f=fiscal(s),law=statute(s),groups=populationGroups(data),base=groups.reduce((n,g)=>n+g.income,0),farmers=groups[0].population,subsidy=f.counties?.[key]?.subsidy||0,tax=Math.round(base*law.flatTax),taxes=apportion(tax,groups.map(g=>g.income));
 groups.forEach((g,i)=>{g.tax=taxes[i];g.subsidy=i===0?subsidy:0;g.netIncome=g.income-g.tax+g.subsidy;g.farmApproval=i===0?95:i===4?55:25});
 return {groups,farmers,monthlyIncome:base,tax,subsidy,scheduledSubsidy:Math.round(farmers*law.farmSubsidy),netIncome:base-tax+subsidy};
}
function lastPrecinctResults(s,id){return s.electionState?.lastPrecinctResults?.[id]||[]}
function precinctElectionResult(s,id,ch=chamberOf(player(s))||'house'){const rows=lastPrecinctResults(s,id).filter(r=>r.chamber===ch);if(!rows.length)return null;const totals={};let total=0;for(const r of rows)for(const c of r.candidates){const n=Number(c.votes)||0;totals[c.party]=(totals[c.party]||0)+n;total+=n}const ranked=Object.entries(totals).sort((a,b)=>b[1]-a[1]);if(!total||!ranked.length)return null;const margin=(ranked[0][1]-(ranked[1]?.[1]||0))/total*100;return {party:margin===0?'Tie':ranked[0][0],margin,total,date:rows[0].date,simulated:!!rows[0].simulated,chamber:ch}}
function precinctElectionColor(s,id,ch){const r=precinctElectionResult(s,id,ch);if(!r)return '#b5b9a2';const palettes={Democrat:['#b6c9dc','#7596bb','#365c91'],Republican:['#e3b5ae','#bf7770','#9d403c'],Populist:['#e4d9b3','#c1ab68','#927a36'],Independent:['#d8d8d1','#a5aaa0','#646e62'],Tie:['#b8b1c3','#b8b1c3','#b8b1c3']};return (palettes[r.party]||['#d5c2de','#aa8eb8','#79598c'])[r.margin>=15?2:r.margin>=5?1:0]}
function seedPrecinctElection(s){const es=electionState(s);if(es.lastPrecinctResults&&Object.keys(es.lastPrecinctResults).length&&(!Object.values(es.lastPrecinctResults).every(rows=>rows.every(r=>r.simulated))||es.baselineElectionVersion===3))return false;if(!Object.keys(precinctInputs).length||!roster.some(c=>chamberOf(c)))return false;const baselineState=initial();baselineState.observer=true;const out={};for(const ch of ['house','senate'])for(const t of legislativeTitles(baselineState).filter(t=>t.chamber===ch)){const r=electionForecast(baselineState,t.id,'general');if(!r)continue;for(const p of r.precincts)(out[p.id]??=[]).push({date:'1902-11-04',simulated:true,chamber:ch,district:r.district,baseId:t.id,population:p.population,candidates:r.candidates.map((x,i)=>({id:x.id,name:x.name,party:character(x.id)?.party||'Unknown',votes:p.votes[i]}))})}es.lastPrecinctResults=out;es.baselineElectionVersion=3;return true}
function holdingHistory(s,key,id){const rows=precinctInputs[key],raw=countyInputs[key],history=fiscal(s).localHistory?.[key]||[];if(!raw)return [];return history.map(h=>{if(!rows?.length||id===raw.id)return {day:h.day,population:h.population,wealth:h.wealth};const unit=precinctEconomy(raw,rows,h.day,h.bonus).units[id];const total=precinctEconomy(raw,rows,h.day,h.bonus).county.population;return unit?{day:h.day,population:Math.round(unit.population*h.population/Math.max(1,total)),wealth:unit.wealth}:null}).filter(Boolean)}
function budgetCommitments(s){const f=economicSummary(s),operating=f.baseOperating??Math.round(f.totalIncome*.035),interest=Math.round(Math.max(0,-f.cash)*.005),construction=f.projects.filter(p=>p.status==='building').reduce((n,p)=>n+p.cost,0);return {cash:f.cash,revenue:f.projectedTax,items:[{name:'Operations',amount:operating},{name:'Farm subsidies',amount:f.projectedSubsidy},{name:'Debt interest',amount:interest}],construction,capitalPaid:f.capitalSinceClose||0}}
function fiscalTick(s){
 if(s.autonomy===false)return;const f=fiscal(s);
 for(const p of f.projects)if(p.status==='building'&&s.day>=p.finish){p.status='complete';log(s,'Public '+p.type+' project completed in '+p.county)}
 if(s.day%30!==0)return;
 demographicTick(s);f.counties??={};const law=statute(s),rows=[];f.taxHistory??=[];while(f.taxHistory.length<Math.floor(s.day/30))f.taxHistory.push(law.flatTax);
 for(const [key,data] of Object.entries(constituencyData)){
  const local={...economyFromBaseline(data,s.day,developmentBonus(s,key)),population:demographicCounty(s,key).population};
  rows.push({key,local,...countyFinance(s,key,local)});f.localHistory??={};const history=f.localHistory[key]??(f.localHistory[key]=[]);if(!history.length)history.push({day:0,population:data.population,wealth:data.wealth,bonus:{taxRate:.05,wealth:0,infrastructure:0,education:0}});history.push({day:s.day,population:local.population,wealth:local.wealth,bonus:{...developmentBonus(s,key),taxHistory:undefined}});
 }
 const revenue=rows.reduce((n,r)=>n+r.tax,0);f.baseOperating??=Math.round(rows.reduce((n,r)=>n+r.monthlyIncome,0)*.035);const operating=f.baseOperating,requested=rows.reduce((n,r)=>n+r.scheduledSubsidy,0),paid=requested,interest=Math.round(Math.max(0,-f.cash)*.005);
 const payments=rows.length?apportion(Math.floor(paid),rows.map(r=>r.scheduledSubsidy)):[];
 rows.forEach((r,i)=>{const prev=f.counties[r.key]||{},payment=payments[i]||0;f.counties[r.key]={income:r.monthlyIncome,tax:r.tax,farmers:r.farmers,subsidy:payment,wealthBonus:Math.min(25,(prev.wealthBonus||0)*.98+payment/Math.max(1,r.local.population)*.4)}});
 f.cash+=revenue-operating-paid-interest;f.debt=Math.max(0,-f.cash);f.interest=interest;f.revenue=revenue;f.operating=operating;f.subsidies=paid;f.requestedSubsidies=requested;f.expense=operating+paid+interest+(f.capitalSinceClose||0);f.capitalSinceClose=0;f.lastMonth=s.day;
}
function developmentBonus(s,key){const f=fiscal(s),rows=f.projects.filter(p=>p.county===key&&p.status==='complete');return {taxRate:statute(s).flatTax,taxHistory:f.taxHistory||[],wealth:rows.length*3+(f.counties?.[key]?.wealthBonus||0),infrastructure:rows.filter(p=>p.type==='roads').length*8,education:rows.filter(p=>p.type==='schools').length*8}}
function economicSummary(s){const f=fiscal(s),rows=Object.entries(constituencyData).map(([key,data])=>({key,...countyFinance(s,key,economyFromBaseline(data,s.day,developmentBonus(s,key)))}));return {...f,counties:rows,totalIncome:rows.reduce((n,r)=>n+r.monthlyIncome,0),projectedTax:rows.reduce((n,r)=>n+r.tax,0),projectedSubsidy:rows.reduce((n,r)=>n+r.scheduledSubsidy,0)}}
function npcInfluence(s){const l=legislature(s);l.influence??={};if(!inSession(s)||s.day%7!==0)return;const bills=pendingBills(s).filter(b=>b.stage==='committee'||b.stage==='floor');if(!bills.length)return;const b=bills[hash('influence:'+s.day)%bills.length],pool=voters(s,b).filter(c=>c.id!==player(s).id&&c.id!==b.sponsor);if(!pool.length)return;const c=pool[hash('target:'+s.day)%pool.length];const key=b.id+':'+c.id;if((l.influence[key]||0)>=12)return;l.influence[key]=(l.influence[key]||0)+4;log(s,character(b.sponsor)?.name+' lobbied '+c.name+' on '+b.title)}

function preferences(s){return s.preferences??(s.preferences={partyLine:false,otherResults:true})}
function events(s){return s.events??(s.events=[])}
function currentEvent(s){return events(s)[0]||null}
function notify(s,title,body){if(s.observer)return;events(s).push({kind:'notice',title,body})}
function partyVote(s,b){const p=player(s),peers=(b.stage==='committee'?voters(s,b):chamberMembers(s,b.chamber)).filter(c=>c.id!==p.id&&c.party===p.party);if(!peers.length)return null;let yes=0,no=0;for(const c of peers){const v=billIntention(s,b,c).vote;if(v==='yes')yes++;if(v==='no')no++}return yes===no?null:yes>no?'yes':'no'}
function tickLegislature(s){
 for(const b of pendingBills(s)){
  if(b.stage==='draft'||s.day<b.voteDay||b.awaitingVote)continue;if(b.stage!=='governor'&&lawLocked(s,b.type)){finalBill(s,b,'expired',b.title+' superseded by a law already enacted this session.');continue}if(b.stage!=='governor'&&!inSession(s))continue;if(b.stage==='approval'){if(institutions(s).house.leader===player(s).id&&!s.observer){b.awaitingVote=true;events(s).push({kind:'intro',bill:b.id,title:'Introduction approval',body:b.title+' requests your permission to proceed.'})}else if(speakerApproves(s,b)){b.stage=isBylaw(b.type)?'floor':'committee';b.voteDay=s.day+7}else finalBill(s,b,'failed',b.title+' denied introduction by Speaker.');continue}
  if(b.stage==='governor'){advanceStage(s,b);continue}
  const eligible=(b.stage?voters(s,b):chamberMembers(s,b.chamber)).some(c=>c.id===player(s).id),id=player(s).id;
  if(eligible&&!Object.hasOwn(b.votes,id)){
   const auto=preferences(s).partyLine?partyVote(s,b):null;
   if(auto)b.votes[id]=auto;
   else{b.awaitingVote=true;events(s).push({kind:'vote',bill:b.id,title:(b.stage==='committee'?'Committee vote: ':'Floor vote: ')+b.title,body:'Your vote is required. Choose your position.'});continue}
  }
  if(b.stage)advanceStage(s,b);else resolveBill(s,b);
 }
 tickSpeaker(s);tickAppointments(s);
}
function answerEvent(s,choice){
 const e=currentEvent(s);if(!e)return false;if(e.kind==='party-membership'){if(!['confirm','cancel'].includes(choice))return false;events(s).shift();if(choice==='confirm'){const q=changeMembership(s,e.party);notify(s,q.ok?'Party membership ended':'Unable to leave party',q.ok?'You are now an independent.':q.reason)}return true}if(e.kind.startsWith('career-')){if(!e.choices?.some(x=>x[0]===choice))return false;events(s).shift();return careerChoices(s,e,choice)}if(e.kind==='campaign-event'){if(!e.choices.some(x=>x[0]===choice))return false;const es=electionState(s),o=es.outreach[s.playerId]??(es.outreach[s.playerId]={score:0,last:-100});if(choice==='visit'&&s.money>=25){s.money-=25;o.score=Math.min(30,o.score+5)}if(choice==='organize')o.score=Math.min(30,o.score+2);events(s).shift();return true}if(e.kind==='candidate-endorsement'){if(!['follow','reconsider'].includes(choice))return false;if(choice==='follow'){if(e.contest==='speaker')speakerVote(s,e.candidate);else supportPartyChair(s,e.party,e.candidate)}events(s).shift();return true}
 if(e.kind==='vote'){
  if(!['yes','no','abstain'].includes(choice))return false;
  const b=pendingBills(s).find(b=>b.id===e.bill);if(!b)return false;
  b.votes[player(s).id]=choice;b.awaitingVote=false;events(s).shift();if(b.stage)advanceStage(s,b);else resolveBill(s,b);return true;
 }
 if(e.kind==='intro'){if(!['yes','no'].includes(choice))return false;const b=pendingBills(s).find(b=>b.id===e.bill);if(!b)return false;events(s).shift();b.awaitingVote=false;return decideIntroduction(s,b.id,choice==='yes')}
 if(e.kind==='governor'){if(!['sign','veto'].includes(choice))return false;const b=pendingBills(s).find(b=>b.id===e.bill);if(!b||!player(s).executive)return false;events(s).shift();b.awaitingVote=false;for(const deal of diplomacy(s).deals.filter(x=>x.status==='pending'&&x.obligation?.kind==='executive-signature'&&x.obligation.subject===b.id)){if(choice==='sign')fulfillDeal(s,deal.id,true);else breakDeal(s,deal.id)}if(choice==='sign')finalBill(s,b,'enacted',b.title+' signed by the governor.');else vetoBill(s,b);return true}
 if(e.kind==='speaker'){if(!speakerVote(s,choice))return false;events(s).shift();resolveSpeaker(s);return true}
 if(e.kind==='notice'){events(s).shift();return true}
 return false;
}

const PROJECTS=Object.freeze({railroad:{name:'Railroad connection',days:540},road:{name:'Road improvements',days:180},school:{name:'Public school',days:365},water:{name:'Waterworks',days:365}});
function propose(s,id,title,type){
 if(s.event||typeof id!=='string'||!id||!Object.hasOwn(PROJECTS,type))return false;
 const rec=s.holdings[id]??(s.holdings[id]={projects:[]});
 if(rec.projects.some(p=>p.type===type))return false;
 const p=PROJECTS[type];rec.projects.push({type,status:'Proposed',date:date(s),durationDays:p.days});log(s,p.name+' proposed for '+title);return true;
}
function billBriefing(s,b){const law=statute(s),money=n=>'$'+Number(n).toFixed(2);let effect=({'rail':'Regulate railroad freight rates.','schools':'Authorize state-funded school construction in up to three counties.','roads':'Authorize state-funded road construction in up to three counties.','chairrule':'Change committee chair selection to '+(b.ruleTarget==='elected'?'House election':'Speaker appointment')+'.','approval':b.ruleTarget?'Require Speaker approval to introduce House bills.':'Remove Speaker approval for House bills.'})[b.type]||b.title;if(b.type==='electioncalendar')effect='Hold general elections on the first Tuesday after the first Monday in '+['January','February','March','April','May','June','July','August','September','October','November','December'][b.terms?.month??10]+'.';if(b.type==='taxes')effect='Change flat tax from '+(law.flatTax*100).toFixed(1)+'% to '+((b.terms?.rate??law.flatTax+.01)*100).toFixed(1)+'%.';if(b.type==='farm')effect='Change monthly subsidy per farmer from '+money(law.farmSubsidy)+' to '+money(b.terms?.monthlyPerFarmer??1)+'.';if(Object.hasOwn(DRINK,b.type)){const desc=v=>v==='ban'?'Prohibited':v==='none'?'No minimum age':'Minimum age '+v;effect='Drinking law: '+desc(law.drinkingAge)+' → '+desc(DRINK[b.type])+'.'}const rollcalls=(b.rollcalls||[]).map(r=>({...r,parties:partyTallies(r.votes)}));const forecast=b.stage==='governor'?[]:Object.entries(partyTallies(Object.fromEntries(forecastBill(s,b).seats.map(x=>[x.id,x.vote]))));return {effect,rollcalls,forecast}}
function partyTallies(votes){const out={};for(const [id,v] of Object.entries(votes||{})){const party=canonicalParty(character(id)?.party||'Unknown'),r=out[party]??(out[party]={yes:0,no:0,abstain:0});if(Object.hasOwn(r,v))r[v]++}return out}

return Object.freeze({speakerSupportGoal,localPartisanship,STAFF_ROLES,staffCandidate,staffCouncil,staffApplicants,staffHire,staffDismiss,staffTargets,staffAssign,staffEffectiveness,staffMonthlyCost,affiliatedCharacter,requestMembershipChange,seedPrecinctElection,precinctElectionColor,precinctElectionResult,withdrawCandidacy,changeMembership,lobbyClosedVote,primaryRules,partyPrimaryDay,legislativeTitles,officesHeld,careerHistory,careerTargets,declareCandidacy,lastPrecinctResults,holdingHistory,budgetCommitments,conditionalPartyVote,conventionCountdown,billBriefing,partyChairGoal,canonicalParty,homeRace,partyMembers,partyContest,partyChairForecast,runPartyChair,supportPartyChair,seekPartySupport,proposePartyRule,parties,demographicCounty,cohortGroups,primaryDay,sessionStats,sessionCountdown,electionTesting,voteRecord,partyPlank,primaryDiscipline,configurePrecincts,electionRaces,commissionPoll,holdsSeat,CAMPAIGN_POLICIES,electionState,electionDay,campaignPlatform,campaignVisit,electionForecast,electionForecasts,populationGroups,daysRemaining,lawLocked,inSession,endorsementCheck,endorseCandidate,countyFinance,economicSummary,statute,isBylaw,session,approvalRequired,opinionFactors,publicPolicy,fiscal,developmentBonus,DRINK,startObserver,canAppoint,appointmentCandidates,VERSION,START,TASKS,PROJECTS,characters,configureRoster,character,player,contacts,startCareer,cultivate,initial,date,log,factors,score,advance,assign,resolve,request,serialize,deserialize,baseline,economy,precinctEconomy,propose,GOALS,DONORS,diplomacy,activeGoals,createGoal,ambitions,goalProgress,offerCheck,negotiate,breakDeal,fulfillDeal,cancelGoal,BILL_TYPES,legislature,chamberOf,chamberMembers,configureConstituencies,billFactors,billIntention,forecastBill,introduceBill,billGoal,goalTitle,pendingBills,voteBill,npcBill,preferences,currentEvent,answerEvent,partyVote,COMMITTEES,institutions,voters,beginSpeakerElection,speakerVote,speakerForecast,advanceHour,policyPreference,policyAction,appointChair,speakerSeats,speakerGoal,appointmentGoal,appointmentForecast,appointmentRule});
});
