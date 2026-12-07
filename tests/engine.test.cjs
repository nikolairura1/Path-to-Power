const test=require('node:test'),assert=require('node:assert/strict'),E=require('../engine.js');
test('clock starts after the election and stops for unresolved event',()=>{const s=E.initial();assert.equal(E.date(s),'1902-11-05');for(let i=0;i<5;i++)assert.equal(E.advance(s),true);assert.equal(s.event,true);assert.equal(E.advance(s),false);assert.equal(s.day,5);assert.equal(E.resolve(s,1),true);assert.equal(E.advance(s),true);assert.equal(s.day,6)});
test('identical action sequences reproduce identical results',()=>{function run(){const s=E.initial();E.request(s,'a');E.assign(s,'Raise funds');for(let i=0;i<5;i++)E.advance(s);E.resolve(s,0);for(let i=0;i<16;i++)E.advance(s);E.request(s,'b');return s}assert.deepEqual(run(),run());assert.equal(run().money,600)});
test('saves preserve RNG, local projects and old format',()=>{const s=E.initial();E.request(s,'a');s.holdings['historical-county:travis']={projects:[{type:'school',status:'Proposed'}]};assert.deepEqual(E.deserialize(E.serialize(s)),s);s.version=1;assert.equal(E.deserialize(E.serialize(s)).version,2)});
test('invalid actions do not modify state',()=>{const s=E.initial(),before=E.serialize(s);assert.equal(E.resolve(s,0),false);assert.equal(E.assign(s,'invalid'),false);assert.equal(E.request(s,'p'),null);assert.equal(E.serialize(s),before);assert.throws(()=>E.deserialize('{"version":99}'));assert.throws(()=>E.deserialize('{"version":2}'))});

test('economic profiles distinguish urban and rural holdings and grow deterministically',()=>{const city={id:'city',population:90000,settlements:[{population:50000}]},farm={id:'farm',population:12000,settlements:[]};const a=E.economy(city,0),b=E.economy(farm,0);assert.ok(a.industry>b.industry);assert.ok(a.infrastructure>b.infrastructure);assert.ok(E.economy(city,360).population>a.population);assert.deepEqual(E.economy(city,360),E.economy(city,360));for(const k of ['wealth','agriculture','industry','infrastructure','education','development'])assert.ok(a[k]>=0&&a[k]<=100)});
test('development proposals are saved and do not spend campaign funds',()=>{const s=E.initial(),cash=s.money;assert.equal(E.propose(s,'county:x','Example','road'),true);assert.equal(E.propose(s,'county:x','Example','road'),false);assert.equal(s.money,cash);assert.equal(E.deserialize(E.serialize(s)).holdings['county:x'].projects.length,1)});

test('precinct economies preserve county totals and bounded weighted ratings at multiple dates',()=>{
 const county={id:'historical-county:test',population:12783,settlements:[{population:6500}]};
 const rows=[['urban',.4,.95],['suburb',8,.65],['farm',300,.05],['ranch',600,.01]];
 for(const day of [0,30,360,3600]){
   const result=E.precinctEconomy(county,rows,day),units=Object.values(result.units),c=result.county;
   for(const key of ['population','wealthUnits','monthlyRevenue'])assert.equal(units.reduce((n,u)=>n+u[key],0),c[key]);
   for(const key of ['wealth','agriculture','industry','infrastructure','education','development']){
     assert.ok(units.every(u=>u[key]>=0&&u[key]<=100));
     assert.ok(Math.abs(units.reduce((n,u)=>n+u[key]*u.population,0)/c.population-c[key])<1e-8);
   }
   assert.ok(result.units.urban.industry>result.units.farm.industry);
   assert.ok(result.units.farm.agriculture>result.units.urban.agriculture);
 }
});

test('historical careers use historical contacts and preserve relationships in saves',()=>{
 const terms=[{character_id:'tx-lrl:1',name:'Example A',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A']},{character_id:'tx-lrl:2',name:'Example B',party:'Democrat',session:28,chamber:'house',district:'2',counties:['B']}];
 E.configureRoster(terms);const s=isolatedCareer('tx-lrl:1');assert.equal(E.player(s).name,'Example A');assert.deepEqual(E.contacts(s).map(c=>c.id).sort(),['tx-lrl:2','tx-lrl:governor-sayers']);assert.equal(E.cultivate(s,'tx-lrl:2'),true);assert.equal(E.cultivate(s,'tx-lrl:2'),false);assert.equal(s.money,470);assert.equal(s.opinion['tx-lrl:2'],5);assert.equal(E.factors(s,E.character('tx-lrl:2')).find(x=>x[0]==='Shared education')[1],0);assert.deepEqual(E.deserialize(E.serialize(s)),s);
});

test('three active goals, negotiated support and staff capacity',()=>{
 const s=E.initial();assert.equal(E.createGoal(s,'committee'),true);assert.equal(E.createGoal(s,'rail'),true);assert.equal(E.createGoal(s,'schools'),true);assert.equal(E.createGoal(s,'roads'),false);
 const g=E.activeGoals(s)[0];s.opinion.a=1000;
 assert.equal(E.negotiate(s,'a',g.id,{kind:'staff'}).accepted,true);
 assert.equal(E.diplomacy(s).staffJob.remaining,7);assert.equal(E.assign(s,'Raise funds'),false);
 assert.equal(E.offerCheck(s,'b',g.id,{kind:'staff'}).ok,false);
 for(let i=0;i<5;i++)E.advance(s);E.resolve(s,1);E.advance(s);E.advance(s);
 assert.equal(E.diplomacy(s).staffJob,null);assert.equal(E.diplomacy(s).deals[0].status,'fulfilled');assert.equal(s.taskDays,0);
 assert.deepEqual(E.deserialize(E.serialize(s)),s);
});
test('breaking a staff commitment removes support and harms credibility',()=>{
 const s=E.initial();E.createGoal(s,'committee');s.opinion.a=1000;const g=E.activeGoals(s)[0];E.negotiate(s,'a',g.id,{kind:'staff'});
 assert.equal(E.breakDeal(s,E.diplomacy(s).deals[0].id),true);assert.equal(g.support.length,0);assert.equal(E.diplomacy(s).credibility,-12);assert.equal(E.diplomacy(s).staffJob,null);
});
test('donor negotiations never debit player cash and record independent consent',()=>{
 const s=E.initial();E.createGoal(s,'rail');s.opinion.a=1000;const g=E.activeGoals(s)[0],cash=s.money;
 const r=E.negotiate(s,'a',g.id,{kind:'donor',target:'trade'});assert.equal(r.ok,true);assert.equal(s.money,cash);assert.equal(E.diplomacy(s).donations.length,1);assert.equal(g.support.length,r.accepted?1:0);
});
test('reciprocal endorsement is recorded and cannot be sold twice',()=>{
 const s=E.initial();E.createGoal(s,'committee');E.createGoal(s,'rail');s.opinion.a=1000;const [g,h]=E.activeGoals(s),target=E.ambitions(E.character('a'))[0];
 assert.equal(E.negotiate(s,'a',g.id,{kind:'reciprocal',target}).accepted,true);
 assert.equal(E.offerCheck(s,'a',h.id,{kind:'reciprocal',target}).ok,false);
 const deal=E.diplomacy(s).deals[0];assert.equal(deal.status,'pending');assert.equal(E.diplomacy(s).npcSupport['a:'+target],undefined);assert.equal(E.fulfillDeal(s,deal.id),true);assert.equal(E.diplomacy(s).npcSupport['a:'+target],1);assert.equal(s.opinion.a,1008);assert.equal(E.fulfillDeal(s,deal.id),false);
});

test('diplomacy is deterministic and opinion changes the verdict at zero',()=>{
 const s=E.initial();E.createGoal(s,'rail');const g=E.activeGoals(s)[0],offer={kind:'none'};
 s.opinion.a=0;const initial=E.offerCheck(s,'a',g.id,offer);assert.equal(initial.accepts,initial.score>=0);
 s.opinion.a=-initial.score-1;const no=E.offerCheck(s,'a',g.id,offer);assert.equal(no.score,-1);assert.equal(no.accepts,false);
 const seed=s.seed;assert.equal(E.negotiate(s,'a',g.id,offer).accepted,false);assert.equal(s.seed,seed);
 s.opinion.a+=1;const yes=E.offerCheck(s,'a',g.id,offer);assert.equal(yes.score,0);assert.equal(yes.accepts,true);
 assert.equal(E.negotiate(s,'a',g.id,offer).accepted,true);assert.equal(s.seed,seed);
});

test('concrete bill votes resolve promises and restrict voting to the sitting chamber',()=>{
 const terms=Array.from({length:5},(_,i)=>({character_id:'tx-lrl:'+String(i+1),name:'Legislator '+i,party:'Democrat',session:27,chamber:i===4?'senate':'house',district:String(i+1),counties:['A']}));
 E.configureRoster(terms);const s=isolatedCareer('tx-lrl:1');
 const own=E.introduceBill(s,'rail','Test railway bill');assert.ok(own);E.answerEvent(s,'ok');delete own.stage;own.voteDay=30;assert.equal(E.billGoal(s,own.id),true);
 const goal=E.activeGoals(s)[0];assert.equal(goal.subject.id,own.id);assert.equal(E.offerCheck(s,'tx-lrl:5',goal.id,{kind:'none'}).ok,false);
 const npc=E.contacts(s).find(c=>E.chamberOf(c)==='house'&&E.ambitions(c).some(k=>Object.hasOwn(E.BILL_TYPES,k)));
 const type=E.ambitions(npc).find(k=>Object.hasOwn(E.BILL_TYPES,k));
 const other=E.npcBill(s,npc.id,type);assert.ok(other);delete other.stage;other.voteDay=30;
 s.opinion[npc.id]=100;assert.equal(E.negotiate(s,npc.id,goal.id,{kind:'billvote',target:other.id}).accepted,true);
 const deal=E.diplomacy(s).deals[0];assert.equal(E.fulfillDeal(s,deal.id),false);
 assert.equal(E.voteBill(s,other.id,'yes'),true);assert.equal(E.voteBill(s,own.id,'yes'),true);
 for(let i=0;i<5;i++)E.advance(s);E.resolve(s,1);for(let i=5;i<30;i++)E.advance(s);
 assert.equal(deal.status,'fulfilled');assert.equal(other.votes['tx-lrl:1'],'yes');assert.equal(own.votes[npc.id],'yes');assert.ok(['passed','failed'].includes(own.status));assert.equal(Object.keys(own.votes).length,4);
 assert.deepEqual(E.deserialize(E.serialize(s)),s);
});

test('bill forecasts incorporate constituency, party and sponsor opinion and match actual votes',()=>{
 const terms=Array.from({length:4},(_,i)=>({character_id:'tx-lrl:'+String(i+1),name:'Member '+i,party:i===3?'Republican':'Democrat',session:27,chamber:'house',district:String(i+1),counties:[i%2?'Urban':'Rural']}));
 E.configureRoster(terms);
 E.configureConstituencies({urban:{id:'urban',population:80000,settlements:[{population:70000}]},rural:{id:'rural',population:10000,settlements:[]}});
 const s=isolatedCareer('tx-lrl:1'),b=E.introduceBill(s,'rail'),npc=E.character('tx-lrl:2');E.answerEvent(s,'ok');delete b.stage;b.voteDay=30;
 const before=E.billIntention(s,b,npc);
 assert.ok(before.factors.some(x=>x[0]==='Constituency interests'));
 s.opinion[npc.id]=100;
 const after=E.billIntention(s,b,npc);assert.equal(after.score-before.score,60);assert.equal(after.vote,'yes');
 E.voteBill(s,b.id,'yes');const expected=E.forecastBill(s,b);
 s.answered=true;s.day=b.voteDay-1;E.advance(s);
 assert.deepEqual(b.tally,expected.tally);assert.equal(Object.keys(b.votes).length,4);
});

test('committee and floor decisions pause for unrecorded votes and progress through both chambers',()=>{
 const terms=Array.from({length:6},(_,i)=>({character_id:'tx-lrl:'+String(i+1),name:'Member '+i,party:'Democrat',session:27,chamber:i<3?'house':'senate',district:String(i+1),counties:['A']}));
 E.configureRoster(terms);const s=isolatedCareer('tx-lrl:1');s.answered=true;
 const b=E.introduceBill(s,'roads');assert.equal(b.stage,'committee');assert.equal(E.currentEvent(s).kind,'notice');E.answerEvent(s,'ok');
 for(const c of E.contacts(s))s.opinion[c.id]=1000;
 assert.equal(E.billGoal(s,b.id),true);const g=E.activeGoals(s)[0];for(const c of E.contacts(s).filter(c=>E.chamberOf(c)==='house'))assert.equal(E.negotiate(s,c.id,g.id,{kind:'none'}).accepted,true);
 s.day=b.voteDay-1;E.advance(s);assert.equal(E.currentEvent(s).kind,'vote');assert.equal(E.advance(s),false);E.answerEvent(s,'yes');assert.equal(b.stage,'floor');E.answerEvent(s,'ok');
 s.day=b.voteDay-1;E.advance(s);assert.equal(E.currentEvent(s).kind,'vote');E.answerEvent(s,'yes');assert.equal(b.chamber,'senate');assert.equal(b.stage,'committee');E.answerEvent(s,'ok');
 for(const c of E.contacts(s).filter(c=>E.chamberOf(c)==='senate'))assert.equal(E.negotiate(s,c.id,g.id,{kind:'none'}).accepted,true);
 s.day=b.voteDay-1;E.advance(s);assert.equal(b.stage,'floor');E.answerEvent(s,'ok');
 s.day=b.voteDay-1;E.advance(s);assert.equal(b.stage,'governor');E.answerEvent(s,'ok');
 s.day=b.voteDay-1;E.advance(s);if(b.stage==='override'){E.answerEvent(s,'ok');s.day=b.voteDay-1;E.advance(s);if(E.currentEvent(s)?.kind==='vote')E.answerEvent(s,'yes');while(E.currentEvent(s))E.answerEvent(s,'ok');if(b.stage==='override'){s.day=b.voteDay-1;E.advance(s)}}assert.ok(['enacted','vetoed'].includes(b.status));assert.ok(b.rollcalls.length>=4);assert.equal(E.currentEvent(s).kind,'notice');
});
test('speaker vote event elects a leader and party-line voting is deterministic',()=>{
 const terms=Array.from({length:4},(_,i)=>({character_id:'tx-lrl:'+String(i+1),name:'Member '+i,party:'Democrat',session:27,chamber:'house',district:String(i+1),counties:['A']}));
 E.configureRoster(terms);const s=isolatedCareer('tx-lrl:1');s.answered=true;
 assert.equal(E.beginSpeakerElection(s),true);s.day=13;E.advance(s);const e=E.currentEvent(s);assert.equal(e.kind,'speaker');E.answerEvent(s,e.candidates[0]);assert.ok(E.institutions(s).house.leader);E.answerEvent(s,'ok');
 const b=E.introduceBill(s,'rail');E.answerEvent(s,'ok');for(const c of E.contacts(s))s.opinion[c.id]=1000;E.preferences(s).partyLine=true;
 s.day=b.voteDay-1;E.advance(s);assert.equal(b.rollcalls[0].votes[s.playerId],'yes');assert.notEqual(E.currentEvent(s)?.kind,'vote');
});

test('speaker commitments affect election and committee appointment authority follows enacted rule',()=>{
 const terms=Array.from({length:6},(_,i)=>({character_id:'tx-lrl:'+String(i+1),name:'Member '+i,party:'Democrat',session:27,chamber:i<4?'house':'senate',district:String(i+1),counties:['A']}));
 E.configureRoster(terms);const s=isolatedCareer('tx-lrl:1');s.answered=true;
 assert.equal(E.beginSpeakerElection(s),true);assert.equal(E.speakerGoal(s),true);
 const g=E.activeGoals(s)[0];for(const c of E.contacts(s).filter(c=>E.chamberOf(c)==='house')){s.opinion[c.id]=1000;assert.equal(E.negotiate(s,c.id,g.id,{kind:'none'}).accepted,true)}
 assert.equal(E.speakerVote(s,s.playerId),true);s.day=13;E.advance(s);assert.equal(E.institutions(s).house.leader,s.playerId);assert.equal(g.status,'completed');E.answerEvent(s,'ok');
 const type=Object.keys(E.COMMITTEES).find(k=>E.institutions(s).house.committees[k].chair!==s.playerId);
 assert.equal(E.appointmentGoal(s,type),true);const chairGoal=E.activeGoals(s)[0];assert.equal(chairGoal.subject.rule,'speaker');
 s.day=chairGoal.subject.day-1;E.advance(s);assert.equal(E.institutions(s).house.committees[type].chair,s.playerId);assert.equal(chairGoal.status,'completed');
});
test('governor is playable and can enact committee selection reform',()=>{
 E.configureRoster([]);const s=isolatedCareer('tx-lrl:governor-sayers');assert.ok(E.player(s).executive);s.answered=true;
 const b={id:'bill-test',type:'chairrule',title:'Chair Election Act',chamber:'house',origin:'senate',sponsor:'npc',status:'pending',stage:'governor',voteDay:1,ruleTarget:'elected',votes:{}};
 E.legislature(s).bills.push(b);E.advance(s);assert.equal(E.currentEvent(s).kind,'governor');assert.equal(E.answerEvent(s,'sign'),true);assert.equal(b.status,'enacted');assert.equal(E.appointmentRule(s),'elected');
});

test('hourly clock advances daily systems only at midnight',()=>{const s=E.initial();for(let i=0;i<23;i++)E.advanceHour(s);assert.equal(s.day,0);assert.equal(s.hour,23);E.advanceHour(s);assert.equal(s.day,1);assert.equal(s.hour,0)});
test('policy promises respond to actions and expire after one year',()=>{const s=E.initial();E.createGoal(s,'committee');s.opinion.a=1000;const g=E.activeGoals(s)[0],type=E.ambitions(E.character('a'))[0];E.negotiate(s,'a',g.id,{kind:'reciprocal',target:type});const deal=E.diplomacy(s).deals[0];E.policyAction(s,type,deal.obligation.position);assert.equal(deal.honored,true);E.policyAction(s,type,deal.obligation.position==='yes'?'no':'yes');assert.equal(deal.status,'broken');});

function isolatedCareer(id){const s=E.startCareer(id);s.autonomy=false;return s}
test('observer runs autonomous elections and bills without events',()=>{E.configureRoster(Array.from({length:8},(_,i)=>({character_id:'tx-lrl:'+i,name:'Member '+i,party:'Democrat',session:27,chamber:i<4?'house':'senate',district:String(i),counties:['A']})));const s=E.startObserver();for(let i=0;i<100;i++)assert.equal(E.advance(s),true);assert.ok(E.institutions(s).house.leader);assert.ok(E.legislature(s).bills.length>0);assert.equal(E.currentEvent(s),null);assert.equal(E.player(s).id,'observer')});
test('house bylaws take effect without a second chamber or governor',()=>{E.configureRoster(Array.from({length:4},(_,i)=>({character_id:'tx-lrl:'+i,name:'Member '+i,party:'Democrat',session:27,chamber:'house',district:String(i),counties:['A']})));const s=isolatedCareer('tx-lrl:1');s.answered=true;const b=E.introduceBill(s,'approval');assert.equal(b.stage,'floor');E.answerEvent(s,'ok');for(const c of E.contacts(s))s.opinion[c.id]=1000;E.voteBill(s,b.id,'yes');s.day=b.voteDay-1;E.advance(s);assert.equal(b.status,'enacted');assert.equal(E.approvalRequired(s),true);assert.equal(b.rollcalls.length,1)});
test('starting drinking statute and calendar are explicit',()=>{const s=E.startObserver();assert.equal(E.statute(s).drinkingAge,18);assert.equal(E.session(s).open,false);s.day=70;assert.equal(E.session(s).open,true);assert.equal(E.DRINK.drinkban,'ban')});
test('local projects alter county economic attributes',()=>{const d={id:'county:a',population:10000,settlements:[]},base=E.economy(d,0),improved=E.economy(d,0,{wealth:3,infrastructure:8,education:0});assert.ok(improved.infrastructure>base.infrastructure);assert.ok(improved.monthlyRevenue>base.monthlyRevenue)});

test('farm subsidy is a funded transfer and flat tax applies to all counties',()=>{E.configureConstituencies({rural:{id:'rural',population:10000,settlements:[]},urban:{id:'urban',population:10000,settlements:[{population:10000}]}});const s=E.startObserver();E.statute(s).farmSubsidy=1;const before=E.fiscal(s).cash;for(let i=0;i<30;i++)E.advance(s);const f=E.fiscal(s);assert.ok(f.subsidies>0);assert.equal(f.cash,before+f.revenue-f.operating-f.subsidies);assert.ok(f.counties.rural.subsidy>f.counties.urban.subsidy);assert.ok(f.counties.urban.tax>0);assert.ok(E.developmentBonus(s,'rural').wealth>E.developmentBonus(s,'urban').wealth)});
test('endorsement bargains can contain multiple commitments without transferring votes',()=>{E.configureRoster(Array.from({length:8},(_,i)=>({character_id:'tx-lrl:'+i,name:'Member '+i,party:'Democrat',session:27,chamber:'house',district:String(i),counties:['A']})));const s=isolatedCareer('tx-lrl:1');E.beginSpeakerElection(s);E.speakerGoal(s);const e=E.institutions(s).house.election,id=e.candidates.find(x=>x!==s.playerId);for(const c of E.contacts(s))s.opinion[c.id]=100;const items=[{kind:'policy',target:'farm'},{kind:'policy',target:'rail'}];assert.ok(E.endorsementCheck(s,id,items).accepts);assert.equal(E.endorseCandidate(s,id,items),true);assert.equal(e.candidates.includes(s.playerId),false);assert.equal(e.vote,id);assert.equal(E.diplomacy(s).incoming.length,2);assert.equal(E.diplomacy(s).goals[0].status,'withdrawn');assert.equal(E.speakerSeats(s,id).length,8)});

test('incoming roster excludes lame ducks and opens on January 13',()=>{E.configureRoster([{character_id:'tx-lrl:old',name:'Old',party:'Democrat',session:27,chamber:'house',district:'1',counties:['A']},{character_id:'tx-lrl:new',name:'New',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A']}]);assert.equal(E.startCareer('tx-lrl:old'),null);const s=E.startCareer('tx-lrl:new');s.answered=true;const draft=E.introduceBill(s,'farm');assert.equal(draft.stage,'draft');assert.equal(E.voteBill(s,draft.id,'yes'),false);for(let i=0;i<69;i++)E.advance(s);assert.equal(E.date(s),'1903-01-13');assert.equal(E.currentEvent(s).title,'Legislature convenes');E.answerEvent(s,'ok');assert.equal(draft.stage,'committee')});
test('law locks cover all variants and expire at the next session',()=>{const s=E.startObserver();s.day=70;E.legislature(s).enactments={'1903:drinking':'bill-1'};assert.equal(E.lawLocked(s,'drink21'),true);assert.equal(E.lawLocked(s,'drinkban'),true);s.day+=731;assert.equal(E.lawLocked(s,'drink21'),false)});
test('deficit is financed with debt and tax drag lowers growth',()=>{E.configureConstituencies({a:{id:'a',population:10000,settlements:[]}});const s=E.startObserver();E.fiscal(s).cash=0;E.statute(s).farmSubsidy=10;for(let i=0;i<30;i++)E.advance(s);assert.ok(E.fiscal(s).cash<0);assert.equal(E.fiscal(s).debt,-E.fiscal(s).cash);const d={id:'a',population:10000,settlements:[]};assert.ok(E.economy(d,360,{taxRate:.2}).population<E.economy(d,360,{taxRate:0}).population)});

test('population groups conserve population, income and taxes',()=>{const s=E.startObserver(),d={population:12345,wealth:48,agriculture:65,industry:20,education:30},f=E.countyFinance(s,'a',d);assert.equal(f.groups.reduce((n,g)=>n+g.population,0),d.population);assert.equal(f.groups.reduce((n,g)=>n+g.income,0),f.monthlyIncome);assert.equal(f.groups.reduce((n,g)=>n+g.tax,0),f.tax)});

test('campaign groups reconcile votes and election results persist through installation',()=>{
 E.configureRoster(Array.from({length:6},(_,i)=>({character_id:'tx-lrl:'+i,name:'Member '+i,party:'Democrat',session:28,chamber:i<3?'house':'senate',district:String(i),counties:['A']})));
 E.configureConstituencies({a:{id:'a',population:10000,settlements:[]}});
 const s=E.startCareer('tx-lrl:1');s.answered=true;s.day=Math.round((Date.parse('1904-11-07')-Date.parse('1902-11-05'))/86400000);
 const before=E.electionForecast(s,s.playerId);assert.equal(before.groups.reduce((n,g)=>n+g.votes[0]+g.votes[1],0),before.total);
 assert.equal(E.campaignPlatform(s,'farm','yes'),true);assert.equal(E.campaignVisit(s),true);assert.equal(E.campaignVisit(s),false);
 assert.equal(E.advance(s),true);assert.equal(E.date(s),'1904-11-08');assert.equal(E.electionState(s).history.length,1);assert.equal(E.electionState(s).history[0].results.length,6);
 while(E.currentEvent(s))E.answerEvent(s,'ok');const save=E.deserialize(E.serialize(s)),winner=E.electionState(save).pending[s.playerId];
 save.day=Math.round((Date.parse('1905-01-09')-Date.parse('1902-11-05'))/86400000);E.advance(save);assert.equal(E.electionState(save).officeholders[s.playerId],winner);assert.ok(E.chamberMembers(save,'house').some(c=>c.id===winner));assert.equal(E.electionState(save).officeLost,winner!==s.playerId);
});

test('precinct votes aggregate exactly and paid polling is a dated non-mutating sample',()=>{
 E.configureRoster([{character_id:'tx-lrl:1',name:'Member',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A','B']}]);
 E.configureConstituencies({a:{id:'a',population:10000,settlements:[]},b:{id:'b',population:5000,settlements:[]}});
 E.configurePrecincts({a:[['a1',10,.1],['a2',1,.9]],b:[['b1',5,.3]]});
 const s=E.startCareer('tx-lrl:1'),r=E.electionForecast(s,s.playerId);assert.equal(r.precincts.length,3);
 for(let i=0;i<2;i++){assert.equal(r.precincts.reduce((n,p)=>n+p.votes[i],0),r.candidates[i].votes);assert.equal(r.counties.reduce((n,p)=>n+p.votes[i],0),r.candidates[i].votes)}
 assert.equal(r.precincts.reduce((n,p)=>n+p.population,0),15000);assert.notEqual(r.precincts[0].groups[0].population,r.precincts[1].groups[0].population);
 const before=s.money,p=E.commissionPoll(s,s.playerId,400);assert.equal(s.money,before-75);assert.equal(p.candidates[0].percent+p.candidates[1].percent,100);assert.ok(p.moe>4&&p.moe<5);assert.deepEqual(E.commissionPoll(s,s.playerId,400),p);assert.equal(s.money,before-75);assert.deepEqual(E.electionForecast(s,s.playerId).candidates,r.candidates);
 E.configurePrecincts({});
});

test('statements do not change actual election intentions unless testing is enabled',()=>{E.configureRoster([{character_id:'tx-lrl:1',name:'Member',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A']}]);E.configureConstituencies({a:{id:'a',population:10000,settlements:[]}});const s=E.startCareer('tx-lrl:1'),before=E.electionForecast(s,s.playerId).candidates.map(x=>x.votes);E.campaignPlatform(s,'farm','yes');assert.deepEqual(E.electionForecast(s,s.playerId).candidates.map(x=>x.votes),before);assert.equal(E.electionForecast(s,s.playerId,'primary').mode,'primary');});
test('session statistics distinguish drafts from introduced and enacted bills',()=>{const s=E.startObserver();E.legislature(s).bills=[{sessionId:'1903',stage:'committee',status:'pending'},{sessionId:'1903',stage:'finished',status:'enacted'},{stage:'draft',status:'pending'}];const x=E.sessionStats(s,'1903');assert.equal(x.introduced,2);assert.equal(x.committee,1);assert.equal(x.enacted,1);assert.equal(E.sessionCountdown(s).days,69)});

test('demographic cohorts conserve population and migration conserves state residents',()=>{E.configureRoster([{character_id:'tx-lrl:1',name:'Member',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A','B']}]);E.configureConstituencies({a:{id:'a',population:10000,settlements:[]},b:{id:'b',population:20000,settlements:[]}});E.configurePrecincts({a:[['a1',10,.1]],b:[['b1',1,.9]]});const s=E.startObserver();for(let i=0;i<30;i++)E.advance(s);const a=E.demographicCounty(s,'a'),b=E.demographicCounty(s,'b');assert.equal(a.netMigration+b.netMigration,0);assert.equal(a.population+b.population,30000+a.births+b.births-a.deaths-b.deaths);const race=E.electionForecast(s,'tx-lrl:1');assert.equal(race.precincts.reduce((n,p)=>n+p.population,0),a.population+b.population);for(const p of race.precincts){assert.equal(p.groups.reduce((n,g)=>n+g.population,0),p.population);assert.ok(p.groups.filter(g=>g.age==='Under voting age').every(g=>g.votes[0]+g.votes[1]===0))}assert.ok(E.parties(s).Democrat);E.configurePrecincts({})});
test('autonomous primary selects nominees before general election',()=>{E.configureRoster([{character_id:'tx-lrl:1',name:'Member',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A']}]);const s=E.startObserver();s.day=Math.round((Date.parse('1904-07-26')-Date.parse('1902-11-05'))/86400000)-1;E.advance(s);assert.equal(E.electionState(s).primaries.length,1);assert.ok(E.electionState(s).nominations['tx-lrl:1']);const r=E.electionForecast(s,'tx-lrl:1');assert.notEqual(E.character(r.candidates[0].id).party,E.character(r.candidates[1].id).party)});

test('party convention campaign resolves leadership and rule proposals autonomously',()=>{
 E.configureRoster(Array.from({length:5},(_,i)=>({character_id:'tx-lrl:'+i,name:'Member '+i,party:'Democrat',session:28,chamber:'house',district:String(i+1),counties:['A']})));
 E.configureConstituencies({a:{id:'a',population:10000,settlements:[]}});E.configurePrecincts({});
 const s=E.startCareer('tx-lrl:4');s.answered=true;s.day=Math.round((Date.parse('1904-06-28')-Date.parse('1902-11-05'))/86400000)-1;E.advance(s);
 assert.equal(E.partyContest(s,'Democrat').status,'pending');assert.equal(E.homeRace(s).baseId,s.playerId);
 assert.ok(E.runPartyChair(s,'Democrat'));assert.ok(E.supportPartyChair(s,'Democrat',s.playerId));assert.ok(E.proposePartyRule(s,'Democrat','nomination','nomination','convention'));
 s.opinion['tx-lrl:0']=100;assert.ok(E.seekPartySupport(s,'Democrat','tx-lrl:0').accepted);
 while(E.currentEvent(s))E.answerEvent(s,'ok');for(let i=0;i<14;i++){E.advance(s);while(E.currentEvent(s))E.answerEvent(s,'ok')}
 assert.equal(E.partyContest(s,'Democrat').status,'resolved');assert.equal(E.parties(s).Democrat.conventions.length,1);assert.ok(E.partyContest(s,'Democrat').proposals[0].total>0);
});

test('economic summary stays an array after financial settlement',()=>{
 E.configureConstituencies({a:{id:'a',population:10000,settlements:[]}});const s=E.startObserver();for(let i=0;i<30;i++)E.advance(s);assert.ok(!Array.isArray(E.fiscal(s).counties));assert.ok(Array.isArray(E.economicSummary(s).counties));assert.equal(E.economicSummary(s).counties.sort((a,b)=>a.tax-b.tax).length,1);
});
test('party aliases are merged and executive promises settle on actual signature',()=>{
 E.configureRoster([{character_id:'tx-lrl:1',name:'One',party:'Democratic',session:28,chamber:'house',district:'1',counties:['A']},{character_id:'tx-lrl:2',name:'Two',party:'Democrat',session:28,chamber:'house',district:'2',counties:['A']}]);const s=E.startCareer('tx-lrl:governor-sayers');s.answered=true;s.autonomy=false;s.opinion['tx-lrl:1']=100;
 assert.equal(E.character('tx-lrl:1').party,'Democrat');assert.ok(!E.parties(s).Democratic);
 const bills=E.legislature(s).bills,b={id:'b1',type:'farm',title:'Farm Act',sponsor:'tx-lrl:1',stage:'governor',status:'pending',chamber:'house',terms:{monthlyPerFarmer:.5},rollcalls:[],votes:{},voteDay:0};bills.push(b,{id:'b2',type:'roads',title:'Road Act',sponsor:'tx-lrl:2',stage:'floor',status:'pending',chamber:'house',votes:{},voteDay:100});assert.ok(E.billGoal(s,'b2'));const g=E.activeGoals(s)[0];assert.ok(E.negotiate(s,'tx-lrl:1',g.id,{kind:'signbill',target:'b1'}).accepted);assert.ok(E.billBriefing(s,b).effect.includes('0.50'));E.advance(s);assert.equal(E.currentEvent(s).kind,'governor');assert.ok(E.answerEvent(s,'sign'));assert.equal(E.diplomacy(s).deals[0].status,'fulfilled');
});
test('private citizen trades convention vote for legislative support',()=>{
 E.configureRoster(Array.from({length:5},(_,i)=>({character_id:'tx-lrl:'+i,name:'Member '+i,party:'Democrat',session:28,chamber:'house',district:String(i+1),counties:['A']})));const s=E.startCareer('tx-lrl:4');s.answered=true;E.electionState(s).officeLost=true;E.electionState(s).officeholders={'tx-lrl:4':'tx-lrl:challenger:tx-lrl:4'};s.day=Math.round((Date.parse('1904-06-28')-Date.parse('1902-11-05'))/86400000)-1;E.advance(s);while(E.currentEvent(s))E.answerEvent(s,'ok');
 const e=E.partyContest(s,'Democrat'),id=e.candidates[0];s.opinion[id]=100;E.legislature(s).bills.push({id:'b1',type:'roads',title:'Road Act',sponsor:id,chamber:'house',stage:'draft',status:'pending',votes:{}});assert.ok(E.billGoal(s,'b1'));assert.ok(E.negotiate(s,id,E.activeGoals(s)[0].id,{kind:'partyvote',target:id}).accepted);assert.ok(E.supportPartyChair(s,'Democrat',id));for(let i=0;i<14;i++){E.advance(s);while(E.currentEvent(s))E.answerEvent(s,'ok')}assert.equal(E.diplomacy(s).deals[0].status,'fulfilled');
});

test('party departure requires confirmation and approval updates sitting caucus',()=>{
 E.configureRoster([{character_id:'tx-lrl:1',name:'One',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A']},{character_id:'tx-lrl:2',name:'Two',party:'Republican',session:28,chamber:'house',district:'2',counties:['A']}]);const s=E.startCareer('tx-lrl:1');assert.ok(E.requestMembershipChange(s,'Independent'));assert.equal(E.player(s).party,'Democrat');assert.ok(E.answerEvent(s,'cancel'));assert.equal(E.player(s).party,'Democrat');assert.ok(E.requestMembershipChange(s,'Independent'));assert.ok(E.answerEvent(s,'confirm'));assert.equal(E.chamberMembers(s,'house').find(c=>c.id===s.playerId).party,'Independent');assert.ok(E.answerEvent(s,'ok'));s.opinion['tx-lrl:2']=-100;assert.ok(E.requestMembershipChange(s,'Republican'));assert.equal(E.currentEvent(s).title,'Membership rejected');assert.equal(E.player(s).party,'Independent');assert.ok(E.answerEvent(s,'ok'));s.opinion['tx-lrl:2']=100;assert.ok(E.requestMembershipChange(s,'Republican'));assert.equal(E.currentEvent(s).title,'Membership accepted');assert.equal(E.chamberMembers(s,'house').find(c=>c.id===s.playerId).party,'Republican');assert.ok(E.holdsSeat(s,s.playerId));assert.ok(!E.partyMembers(s,'Democrat').some(c=>c.id===s.playerId));
});
test('precinct colors use saved returns and simulated starting results persist',()=>{
 E.configureRoster([{character_id:'tx-lrl:1',name:'One',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A']},{character_id:'tx-lrl:2',name:'Two',party:'Democrat',session:28,chamber:'senate',district:'2',counties:['A']}]);E.configureConstituencies({a:{id:'historical-county:a',population:10000,settlements:[]}});E.configurePrecincts({a:[['p1',1,.4],['p2',2,.6]]});const s=E.startCareer('tx-lrl:1');assert.ok(E.seedPrecinctElection(s));assert.ok(E.lastPrecinctResults(s,'p1').length===2);assert.equal(E.precinctElectionResult(s,'p1').date,'1902-11-04');assert.ok(E.precinctElectionResult(s,'p1').simulated);assert.equal(E.seedPrecinctElection(s),false);const es=E.electionState(s);es.lastPrecinctResults.p1=[{date:'1904-11-08',chamber:'house',candidates:[{party:'Republican',votes:60},{party:'Democrat',votes:40}]}];assert.equal(E.precinctElectionColor(s,'p1'),'#9d403c');es.membership={[s.playerId]:'Republican'};assert.equal(E.precinctElectionColor(s,'p1'),'#9d403c');assert.equal(E.precinctElectionColor(s,'p1','senate'),'#b5b9a2');E.configurePrecincts({});
});

test('staff hires are unique, paid and persistent; assignments produce actual income',()=>{
 E.configureRoster([{character_id:'tx-lrl:1',name:'One',party:'Democrat',session:28,chamber:'house',district:'1',counties:['A']},{character_id:'tx-lrl:2',name:'Two',party:'Democrat',session:28,chamber:'house',district:'2',counties:['A']}]);const s=E.startCareer('tx-lrl:1');s.answered=true;s.autonomy=false;
 const c=E.staffApplicants(s,'treasurer')[0],before=s.money;assert.ok(E.staffHire(s,'treasurer',c.id));assert.equal(s.money,before-c.salary);assert.equal(E.staffHire(s,'chief',c.id),false);assert.ok(E.staffAssign(s,'treasurer','fundraise'));for(let i=0;i<7;i++)E.advance(s);assert.ok(E.staffCouncil(s).totalRaised>0);assert.ok(s.money>before-c.salary);const saved=E.deserialize(E.serialize(s));assert.equal(saved.council.positions.treasurer.person,c.id);assert.equal(saved.council.positions.treasurer.task,'fundraise');assert.ok(E.staffDismiss(saved,'treasurer'));assert.equal(E.staffMonthlyCost(saved),0);
});
test('staff payroll recurs and unpaid employees resign',()=>{
 const s=E.startCareer('tx-lrl:1');s.answered=true;s.autonomy=false;const c=E.staffApplicants(s,'chief')[0];assert.ok(E.staffHire(s,'chief',c.id));for(let i=0;i<30;i++)E.advance(s);assert.equal(E.staffCouncil(s).totalPaid,c.salary*2);s.money=0;for(let i=0;i<30;i++)E.advance(s);assert.ok(!s.council.positions.chief);assert.equal(E.currentEvent(s).title,'Staff resignation');
});
test('staff outreach and campaign organization affect existing systems',()=>{
 const s=E.startCareer('tx-lrl:1');s.answered=true;s.autonomy=false;const c=E.staffApplicants(s,'campaign')[0];assert.ok(E.staffHire(s,'campaign',c.id));assert.equal(E.staffAssign(s,'campaign','organize'),false);assert.ok(E.staffAssign(s,'campaign','outreach','tx-lrl:2'));for(let i=0;i<7;i++)E.advance(s);assert.ok(s.opinion['tx-lrl:2']>0);E.electionState(s).candidacy={id:'tx-lrl:1',person:s.playerId,stage:'primary'};assert.ok(E.staffAssign(s,'campaign','organize'));for(let i=0;i<7;i++)E.advance(s);assert.ok(E.electionState(s).outreach[s.playerId].score>0);
});
