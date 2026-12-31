const assert=require('assert');global.window={};global.history={};
require('../website/plus/assist.js');
const stub=(c,S)=>{const m=/^(income|expense) (\d+(?:\.\d+)?) ?(.*)$/.exec(c);if(!m)return{status:'info',reply:'engine:'+c};
 return{status:'executed',reply:'',mutatedState:{...S,transactions:[{id:'t'+Math.random(),type:m[1],amount:+m[2],note:m[3],category:'Other',date:'x'},...S.transactions]}}};
const run=window.__d3x(stub),empty=()=>({transactions:[],notes:[],tasks:[],events:[],reminders:[],goals:[],dailyLogs:{},selfCareRoutines:[],settings:{}});
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
let fail=0;
for(const [text,type,amount,cat,off] of [['I got salary 20k','income',20000,'Salary',0],['I received 5000 from my friend','income',5000,null,0],['Spent 500 on food','expense',500,'Food',0],['Paid electricity bill 1200','expense',1200,'Bills & Utilities',0],['Spent 2 thousand on shopping yesterday','expense',2000,'Shopping',-1],['Paid ₹1,20,000 rent','expense',120000,'Bills & Utilities',0],['I spent rupees 250 for petrol.','expense',250,'Transport',0]]){
 try{const t=run(text,empty(),{}).mutatedState.transactions[0];assert.deepStrictEqual([t.type,t.amount,t.date],[type,amount,day(off)]);if(cat)assert.strictEqual(t.category,cat);console.log('PASS',text)}
 catch(e){fail=1;console.log('FAIL',text,e.message.replace(/\s+/g,' ').slice(0,90))}}
process.exitCode=fail;

const r=window.__d3merge({notes:[{id:'a',body:'local'}]},{notes:[{id:'a',body:'old'},{id:'b'}]});
assert.strictEqual(r.added,1);assert.strictEqual(r.state.notes[0].body,'local');console.log('PASS merge keeps local data');
