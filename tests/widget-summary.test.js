const assert=require('node:assert/strict');
const summary=require('../website/plus/widget-summary');
const d='2027-01-01';
const state={tasks:[{date:d,done:true,title:'Finished'},{date:d,title:'Next'},{date:'2026-12-31',title:'Old'}],habits:[{doneByDate:{[d]:true}},{}],transactions:[{date:d,type:'income',amount:100.25},{date:d,type:'expense',amount:20.5}],notes:[{title:'Private title',body:'Do not show body'}],dailyLogs:{[d]:{waterGlasses:2,mood:3,waterGoalGlasses:8}}};
const before=JSON.stringify(state), x=summary(state,d);
assert.equal(x.tasks,2);assert.equal(x.done,1);assert.equal(x.taskList,'• Next');assert.equal(x.habitsKept,1);assert.equal(x.income,100.25);assert.equal(x.expense,20.5);assert.equal(x.notes,'Private title');assert.equal(x.waterMl,500);assert.equal(x.waterGoal,2000);assert.equal(x.mood,3);assert.equal(summary({},d).mood,null);assert.equal(JSON.stringify(state),before);console.log('Widget summary regression tests passed');
