/* One canonical widget payload, independent of the active screen. */
(function(root){
'use strict';
function summary(s,d){
 var list=function(k){return Array.isArray(s[k])?s[k]:[];};
 var log=(s.dailyLogs||{})[d]||{}, tasks=list('tasks').filter(x=>x.date===d), habits=list('habits');
 var sum=t=>list('transactions').filter(x=>x.date===d&&x.type===t).reduce((a,x)=>a+(Number.isFinite(Number(x.amount))?Number(x.amount):0),0);
 var notes=list('notes').filter(x=>!x.archived&&!x.deleted);
 var clean=x=>String(x||'').replace(/\s+/g,' ').trim().slice(0,160);
 var events=list('events').filter(x=>x.date>=d).sort((a,b)=>(a.date+(a.startTime||'')).localeCompare(b.date+(b.startTime||'')));
 return {date:d,income:sum('income'),expense:sum('expense'),tasks:tasks.length,done:tasks.filter(x=>x.done).length,taskList:tasks.filter(x=>!x.done).slice(0,3).map(x=>'• '+clean(x.title)).join('\n'),habits:habits.length,habitsKept:habits.filter(x=>x.doneByDate&&x.doneByDate[d]).length,mood:log.mood==null?null:log.mood,waterMl:log.waterMl==null?(Number(log.waterGlasses)||0)*250:log.waterMl,waterGoal:(Number(log.waterGoalGlasses)||16)*250,notes:notes.length?clean(notes[0].title)||'Untitled note':'',events:events.slice(0,3).map(x=>x.date.slice(5)+'  '+clean(x.title)).join('\n')};
}
if(typeof module==='object'&&module.exports)module.exports=summary;else root.D3WidgetSummary=summary;
})(typeof window==='undefined'?globalThis:window);
