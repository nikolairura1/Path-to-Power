((root,factory)=>{const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PTP=api})(globalThis,()=>{
'use strict';
const VERSION=2, START='1902-11-05', TASKS=['Cultivate contacts','Raise funds','Research legislation'];
const characters=Object.freeze([
{id:'p',name:'Thomas Whitfield',education:'University of Texas',profession:'Attorney',years:8,party:'Democratic',office:'Representative-elect'},
{id:'a',name:'Edward Callahan',education:'None',profession:'Editor',years:15,party:'Democratic',office:'Representative-elect'},
{id:'b',name:'James Mercer',education:'University of Texas',profession:'Attorney',years:17,party:'Democratic',office:'Representative-elect'},
{id:'c',name:'Robert Hale',education:'Baylor',profession:'Merchant',years:12,party:'Republican',office:'Representative-elect'}
].map(Object.freeze));
function initial(){return {version:VERSION,day:0,seed:1902,money:480,opinion:{a:0,b:0,c:0},support:[],task:TASKS[0],taskDays:0,event:false,answered:false,publicStanding:0,holdings:{},log:['The election has concluded. The next legislative session approaches.']}}
function date(s){return new Date(Date.UTC(1902,10,5+s.day)).toISOString().slice(0,10)}
function log(s,x){s.log.unshift(date(s)+' — '+x);s.log=s.log.slice(0,100)}
function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
function factors(s,c){return [['Base reluctance',-30],['Same party',c.party===characters[0].party?15:0],['Shared education',c.education===characters[0].education?10:0],['Shared profession',c.profession===characters[0].profession?5:0],['Legal experience',Math.min(16,characters[0].years*2)],['Personal relationship',s.opinion[c.id]??0],['Already committed',s.support.includes(c.id)?-100:0]]}
function score(s,c){return factors(s,c).reduce((n,x)=>n+x[1],0)}
function advance(s){if(s.event)return false;s.day++;s.taskDays++;if(s.taskDays>=7){s.taskDays=0;if(s.task==='Raise funds'){s.money+=40;log(s,'Secretary secured $40 in support.')}else if(s.task===TASKS[0]){s.opinion.a+=3;s.opinion.b+=3;log(s,'Secretary improved legislative relationships.')}else log(s,'Secretary prepared a legislative briefing.')}if(!s.answered&&s.day>=5)s.event=true;return true}
function assign(s,task){if(!TASKS.includes(task))return false;s.task=task;s.taskDays=0;return true}
function resolve(s,i){if(!s.event||!Number.isInteger(i)||i<0||i>2)return false;s.publicStanding+=[8,3,-5][i];s.opinion.b+=[-8,2,8][i];s.event=false;s.answered=true;log(s,['Endorsed stronger railroad regulation.','Proposed a railroad compromise.','Opposed new railroad regulation.'][i]);return true}
function request(s,id){const c=characters.find(c=>c.id===id&&id!=='p');if(!c||s.support.includes(id)||s.event)return null;const accepted=rng(s)<1/(1+Math.exp(-score(s,c)/8));if(accepted)s.support.push(id);else s.opinion[id]-=4;log(s,c.name+(accepted?' promised committee support.':' refused committee support.'));return accepted}
function serialize(s){return JSON.stringify(s)}
function deserialize(raw){const s=JSON.parse(raw);if(!s||![1,VERSION].includes(s.version))throw Error('Unsupported save version');if(!Number.isInteger(s.day)||s.day<0||s.day>1000000||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!Number.isFinite(s.money)||!Number.isFinite(s.publicStanding)||!TASKS.includes(s.task)||!Number.isInteger(s.taskDays)||s.taskDays<0||s.taskDays>6||!Array.isArray(s.support)||!s.support.every(id=>['a','b','c'].includes(id))||new Set(s.support).size!==s.support.length||!Array.isArray(s.log)||!s.log.every(x=>typeof x==='string')||!['a','b','c'].every(id=>Number.isFinite(s.opinion?.[id]))||typeof s.event!=='boolean'||typeof s.answered!=='boolean')throw Error('Invalid save state');if(s.holdings!=null&&(typeof s.holdings!=='object'||Array.isArray(s.holdings)))throw Error('Invalid holdings');s.holdings??={};for(const h of Object.values(s.holdings)){if(!h||!Array.isArray(h.projects))throw Error('Invalid holding projects')}s.version=VERSION;return s}
return Object.freeze({VERSION,START,TASKS,characters,initial,date,log,factors,score,advance,assign,resolve,request,serialize,deserialize});
});
