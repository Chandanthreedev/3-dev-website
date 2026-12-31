/* Natural-language layer over the built-in Smart Assistant engine */
(function(){
var FIX={tommorow:'tomorrow',tomorow:'tomorrow',tmrw:'tomorrow',recieved:'received',recived:'received',payed:'paid',spend:'spent',meting:'meeting',remeber:'remember',remmember:'remember',calender:'calendar',dont:"don't",im:"I'm",teh:'the',adn:'and',definately:'definitely',seperate:'separate',i:'I'};
var MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],DAY=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
var VERB="(?:i )?(?:please |also |then )*(?:received|got|earned|spent|paid|bought|add|note|remember|remind|schedule|meeting|drank|slept|did|completed|meditated|goal|task|finish|submit|call|save|write)\\b";
function fix(s){return s.replace(/\b[a-z]+\b/gi,function(w){var f=FIX[w.toLowerCase()];return f||w})}
function polish(s){s=fix(s.trim()).replace(/\s+/g,' ').replace(/\s+([,.!?])/g,'$1');s=s.replace(/(^|[.!?]\s+)([a-z])/g,function(m,a,b){return a+b.toUpperCase()});return /[.!?]$/.test(s)?s:s+'.'}
function iso(d){return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
function when(c){
 var d=new Date(),m,found=false,text=c;
 function take(re,fn){if(!found&&(m=re.exec(text))&&fn(m)!==false){found=true;text=text.replace(m[0],' ')}}
 take(/\b(20\d\d)-(\d\d)-(\d\d)\b/,function(m){d=new Date(+m[1],m[2]-1,+m[3])});
 var named=function(day,mon,y){var i=MON.indexOf(mon.slice(0,3).toLowerCase()),n=new Date();d=new Date(y?+y:n.getFullYear(),i,+day);if(!y&&iso(d)<iso(n))d.setFullYear(d.getFullYear()+1)};
 var M='(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
 take(RegExp('\\b(?:on )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?'+M+'\\b(?: (20\\d\\d))?','i'),function(m){named(m[1],m[2],m[3])});
 take(RegExp('\\b(?:on )?'+M+' (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?','i'),function(m){named(m[2],m[1],m[3])});
 take(/\b(day after tomorrow|tomorrow|today|yesterday)\b/i,function(m){var k=m[1].toLowerCase();d.setDate(d.getDate()+(k=='tomorrow'?1:k=='yesterday'?-1:k=='today'?0:2))});
 take(/\b(?:on |next |by )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i,function(m){d.setDate(d.getDate()+((DAY.indexOf(m[1].toLowerCase())-d.getDay()+7)%7||7))});
 var time=null;
 text=text.replace(/\b(?:at |by )?(\d{1,2})(?::(\d\d))? ?(am|pm)\b|\bat (\d{1,2}):(\d\d)\b/i,function(a,h,mi,ap,h2,m2){h=+(h||h2);mi=mi||m2||'00';if(ap){h=h%12+(ap.toLowerCase()=='pm'?12:0)}time=('0'+h).slice(-2)+':'+mi;return ' '});
 return {date:iso(d),time:time,text:text.replace(/\s+/g,' ').trim()};
}
function split(s){return s.split(RegExp('\\n+|;|[.!?](?=\\s|$)|,? and then |,? then |,? also |(?:,| and) (?='+VERB+')','i')).map(function(x){return x&&x.trim()}).filter(Boolean)}
var id=function(p){return p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
function ok(reply,state){return{status:'executed',reply:reply,mutatedState:state,celebrate:true}}
function add(S,key,item,same,label){
 if((S[key]||[]).some(same))return{status:'info',reply:'Already saved, not duplicated: '+label};
 var n=Object.assign({},S);n[key]=[item].concat(S[key]||[]);return ok(label,n)}
function log(S,date,change){var L=Object.assign({},S.dailyLogs),b={date:date,priorities:['','',''],mood:4,energy:4,waterGlasses:0,waterGoalGlasses:16,waterMl:0,steps:0,stepsGoal:8000,calories:0,caloriesGoal:400,caloriesBurned:0,sleepHours:0,focusMinutes:0,proteinGrams:0,fibreGrams:0,studyHours:0,gratitude:'',reflection:'',tomorrowNote:''};var e=Object.assign(b,L[date]);change(e);L[date]=e;return Object.assign({},S,{dailyLogs:L})}
function money(s){return s.replace(/(\d),(?=\d)/g,'$1').replace(/\b(\d+(?:\.\d+)?) ?(k|thousand|lakhs?|lacs?|crores?)\b/gi,function(a,n,u){u=u.toLowerCase();return String(Math.round(n*(u[0]=='l'?1e5:u[0]=='c'?1e7:1e3)))})}
function one(engine,raw,S,opts){
 var c=money(fix(raw)).replace(/^(please|also|then|and)\s+/i,''),m,w=when(c),t=w.text,low=c.toLowerCase();
 var title=function(re){var s=t.replace(re,'').replace(/^\W*(to|that|about|for|on)\s+/i,'').replace(/\s+(on|at|by|for)$/i,'').trim();return s.charAt(0).toUpperCase()+s.slice(1)};
 if(/^(delete|remove|clear|reset|wipe|erase|open|go to|show|view|check|how much|what|list|lock)\b/i.test(c))return engine(c,S,opts);
 if((m=/^(?:(?:add|save|write) (?:a |this )?(?:(?:to (?:my )?)?notes?|down)|add (.+) to (?:my )?notes?$|note(?: down)?|write down)\b[\s:,-]*(?:that )?/i.exec(c))){
  var body=polish(m[1]||c.slice(m[0].length));if(body.length<2)return{status:'needs_clarification',reply:'What should the note say?'};
  var now=new Date().toISOString();
  return add(S,'notes',{id:id('nt'),title:body.slice(0,48),body:body,folder:'Daily Notes',date:iso(new Date()),tags:['assistant'],color:'none',pinned:false,archived:false,locked:false,createdAt:now,updatedAt:now},function(n){return n.body===body},'Saved note: '+body)}
 var future=/\b(remind|need to|have to|should|must|will|schedule|remember|don't forget|to pay)\b/i.test(low);
 var amt=/(₹|\brs\.? ?|\binr ?)?\b(\d[\d,]*(?:\.\d+)?) ?(k\b|lakhs?\b)?(?! ?(?:emails?|calls?|people|hours?|hrs?|minutes?|mins?|km|steps|glass(?:es)?|ml|days?|times|pages)\b)/i.exec(t);
 if(!future&&amt&&/\b(received|got|earned|credited|income|salary|refund|spent|paid|bought|expense)\b/i.test(low)){
  var v=parseFloat(amt[2].replace(/,/g,''))*(/^k/i.test(amt[3]||'')?1e3:/^l/i.test(amt[3]||'')?1e5:1);
  var inc=/\b(received|got|earned|credited|income|refund)\b/i.test(low)||(/\bsalary\b/i.test(low)&&!/\b(paid|spent)\b/i.test(low));
  var desc=t.replace(amt[0],' ').replace(/\b(i|add|received|got|earned|credited|income|spent|paid|bought|expense|rupees|of|as)\b/gi,' ').replace(/\s+/g,' ').trim();
  var r=engine((inc?'income ':'expense ')+v+' '+desc,S,opts);
  if(!r.mutatedState)return r;
  var old={};S.transactions.forEach(function(x){old[x.id]=1});
  var tx=r.mutatedState.transactions.filter(function(x){return !old[x.id]})[0];
  if(tx){if(!/\bagain\b/i.test(low)&&S.transactions.some(function(x){return x.date===w.date&&x.amount===tx.amount&&x.type===tx.type&&x.note===tx.note}))return{status:'info',reply:'Same entry already recorded. Add the word "again" to record it twice: '+raw};
   tx.date=w.date;
    var cm=[[/\bsalary\b/,'Salary'],[/\b(food|lunch|dinner|breakfast|groceries|grocery|coffee|tea)\b/,'Food'],[/\b(electricity|water bill|gas bill|internet|recharge|rent|bill)\b/,'Bills & Utilities'],[/\b(shopping|clothes)\b/,'Shopping'],[/\b(petrol|diesel|fuel|cab|auto|bus|metro)\b/,'Transport']].filter(function(p){return p[0].test(low)})[0];
    if(cm)tx.category=cm[1];r.reply='Recorded '+tx.type+' of ₹'+v.toLocaleString('en-IN')+' ('+tx.category+') on '+w.date}
  return r}
 if(!future&&(m=/\b(?:drank|had)\b.*?(\d+(?:\.\d+)?) ?(ml|l\b|lit(?:re|er)s?|glass(?:es)?)(?: of)?(?: water)?/i.exec(c))&&/water|ml|lit/i.test(m[0])){
  var ml=Math.round(+m[1]*(/^ml/i.test(m[2])?1:/^g/i.test(m[2])?250:1000));
  return ok('Added '+ml+' ml water',log(S,w.date,function(e){e.waterMl=(e.waterMl||0)+ml;e.waterGlasses=Math.round(e.waterMl/250)}))}
 if(!future&&(m=/\bslept\b.*?(\d+(?:\.\d+)?) ?(?:hours?|hrs?)/i.exec(c)))return ok('Logged '+m[1]+' h sleep',log(S,w.date,function(e){e.sleepHours=+m[1]}));
 if(!future&&/\b(did|done|completed|finished|meditated)\b/i.test(low)&&(m=/skin ?care|hair ?care|meditat|mindful/i.exec(low))){
  var want=/hair/.test(m[0])?'scr_hair':/medit|mindful/.test(m[0])?'scr_mind':/night|evening|pm\b/.test(low)?'scr_pm':'scr_am',hit;
  var list=(S.selfCareRoutines||[]).map(function(r){if(r.id!==want)return r;hit=r.name;return Object.assign({},r,{steps:r.steps.map(function(s){var d=Object.assign({},s.doneByDate);d[w.date]=true;return Object.assign({},s,{doneByDate:d})})})});
  if(hit)return ok('Marked '+hit+' complete',Object.assign({},S,{selfCareRoutines:list}))}
 if((m=/^(?:add |set |new |create )?(?:a )?goal\b[\s:]*/i.exec(t))){var g=title(m[0]&&/^(?:add |set |new |create )?(?:a )?goal\b[\s:]*/i);if(g)return add(S,'goals',{id:id('gl'),title:g,year:S.settings.selectedYear,quarter:'Year',category:'personal',targetValue:100,currentValue:0,unit:'%',milestones:[],done:false},function(x){return x.title===g},'Added goal: '+g)}
 var re;
 if(/^(?:add |set |create )?(?:a )?(remind|alarm)|^don't forget/i.test(t)){
  re=/^(?:add |set |create )?(?:a )?(?:remind(?:er)?(?: me)?|alarm)|^don't forget/i;var a=title(re);if(!a)return{status:'needs_clarification',reply:'What should I remind you about?'};
  var time=w.time||'09:00';return add(S,'reminders',{id:id('rm'),title:a,date:w.date,time:time,repeat:'none',kind:/alarm/i.test(t)?'alarm':'reminder',area:'personal',done:false},function(x){return x.title===a&&x.date===w.date&&x.time===time},'Reminder: '+a+' on '+w.date+' at '+time)}
 if(/^(remember|schedule|meeting|appointment|event|add (an? )?(event|meeting|appointment))\b|\b(meeting|appointment|birthday|anniversary)\b/i.test(t)){
  var n=title(/^(?:remember(?: that)?|schedule(?: an?)?|add (?:an? )?(?:event|appointment)?|event)\s*/i)||'Event',st=w.time||'10:00',meet=/meeting|appointment|schedule/i.test(c);
  var r2=add(S,'events',{id:id('ev'),title:n,date:w.date,startTime:st,area:meet?'work':'personal',kind:'event'},function(x){return x.title===n&&x.date===w.date&&x.startTime===st},'Calendar: '+n+' on '+w.date+' at '+st);
  if(meet&&r2.mutatedState){r2.mutatedState.reminders=[{id:id('rm'),title:n,date:w.date,time:st,repeat:'none',kind:'reminder',area:'work',done:false}].concat(S.reminders);r2.reply+=' (+ reminder)'}
  return r2}
 var k=title(/^(?:i )?(?:(?:add|create|new) (?:a )?task|need to|have to|should|must|will)[\s:]*/i);
 if(k.length<3)return{status:'needs_clarification',reply:'I could not understand: '+raw};
 return add(S,'tasks',{id:id('tk'),title:k,date:w.date,time:w.time||undefined,priority:/urgent|important|asap|high/i.test(c)?'high':'medium',area:'personal',done:false,tags:['assistant'],createdAt:new Date().toISOString()},function(x){return x.title===k&&x.date===w.date&&!x.done},'Task: '+k+' on '+w.date)}
var undo=null,KEYS=['transactions','accounts','notes','tasks','events','reminders','goals','dailyLogs','selfCareRoutines'];
var snap=function(s){return JSON.stringify(KEYS.map(function(k){return s[k]}))};
window.__d3x=function(engine){return function(text,S,opts){
 if(/^\s*undo\b/i.test(text)){if(!undo||snap(S)!==undo.after)return{status:'info',reply:'Nothing safe to undo (data has changed since the last command).'};var back=Object.assign({},S);KEYS.forEach(function(k){back[k]=undo.before[k]});undo=null;return ok('Undone.',back)}
 var parts=split(text);
 if(/^\s*(add |save |write )?(a )?note\b/i.test(text))parts=text.trim().split(/(?:\n|;|[.!?]\s)\s*(?=(?:i )?(?:received|spent|paid|drank|slept|schedule|remind|remember|did|finish|submit|need to|add|goal)\b)/i);
 if(/^\s*(add |save |write )?(a )?note\b/i.test(text))parts=[parts[0]].concat(split(parts.slice(1).join('\n')));
 if(!parts.length)return engine(text,S,opts);
 var cur=S,res=parts.map(function(p){var r=one(engine,p,cur,opts);if(parts.length>1&&r.status==='confirm_required')r={status:'info',reply:'Run this on its own to confirm: '+p};if(r.mutatedState)cur=r.mutatedState;return r});
 if(cur!==S)undo={before:S,after:snap(cur)};
 if(res.length===1)return res[0];
 var done=res.filter(function(r){return r.mutatedState}).length;
 return{status:done?'executed':'info',reply:done+' of '+res.length+' instructions saved',details:res.map(function(r){return r.reply}),mutatedState:done?cur:undefined,celebrate:!!done}}};
window.__d3routines=function(list){
 var out=list.filter(Boolean).map(function(r){return Object.assign({},r,{steps:(Array.isArray(r.steps)?r.steps:[]).filter(Boolean).map(function(s,i){return typeof s==='string'?{id:r.id+'_'+i,label:s,doneByDate:{}}:Object.assign({},s,{doneByDate:s.doneByDate||{}})})})});
 if(!out.some(function(r){return r.id==='scr_mind'}))out.push({id:'scr_mind',name:'Mindfulness',steps:['5 minutes of breathing','Gratitude note','Screen-free wind down'].map(function(l,i){return{id:'mind_'+i,label:l,doneByDate:{}}})});
 return out};
var here=null,popping=false;
window.__d3nav=function(tab,set){window.onpopstate=function(e){popping=true;set((e.state&&e.state.d3)||'home')};if(here===null)history.replaceState({d3:tab},'');else if(here!==tab&&!popping)history.pushState({d3:tab},'');popping=false;here=tab};
})();

/* Restore adds missing records only; it never overwrites */
window.__d3merge=function(S,B){var n=Object.assign({},S),added=0;
['transactions','accounts','notes','tasks','events','reminders','goals'].forEach(function(k){var have={};(S[k]||[]).forEach(function(x){have[x.id]=1});var more=(B[k]||[]).filter(function(x){return x&&x.id&&!have[x.id]});if(more.length){n[k]=(S[k]||[]).concat(more);added+=more.length}});
var L=Object.assign({},S.dailyLogs);Object.keys(B.dailyLogs||{}).forEach(function(d){if(!L[d]){L[d]=B.dailyLogs[d];added++}});n.dailyLogs=L;return{state:n,added:added}};
