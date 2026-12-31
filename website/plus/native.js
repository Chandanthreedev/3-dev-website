/* Android app only: run widget entries through Smart Assistant; save blob exports */
(function(){var N=window.D3Native;if(!N)return;
var busy=false, retryTimer=null, retryDelay=1200;
function scheduleRetry(){ if(retryTimer) return; retryTimer=setTimeout(function(){retryTimer=null;drain();}, retryDelay); retryDelay=Math.min(retryDelay*2, 15000); }
async function drain(){
 if(busy)return;
 var q;try{q=JSON.parse(N.pending()||"[]")}catch(e){return}
 if(!Array.isArray(q)||!q.length)return;
 if(!window.__dev3cur||window.__dev3dirty||!window.__dev3apply||!window.__d3engine){
  scheduleRetry(); return;
 }
 busy=true;
 try{
  var S=window.__dev3cur,run=window.__d3x(window.__d3engine),done=[],messages=[];
  for(var i=0;i<q.length;i++){
   var item=q[i];
   try{
    var result=run(item.text,S,{});
    if(!result.mutatedState&&result.status!=='info'){result=run('Add a note: '+item.text,S,{});result.reply='Not understood as a command. Kept as a note: '+item.text;}
    if(result.mutatedState)S=result.mutatedState;
    if(result.mutatedState||result.status==='info'){
     done.push(item.id);messages.push(result.reply||'Added to 3 DEV');
    }
   }catch(itemError){console.warn('3 DEV widget item remains queued',item.id,itemError)}
  }
  if(!done.length)return;
  await window.__dev3.save(S);
  var persisted=await window.__dev3.load();
  var keys=['transactions','events','notes','tasks'];
  if(!persisted||keys.some(function(k){return Array.isArray(S[k])&&(!Array.isArray(persisted[k])||persisted[k].length<S[k].length)}))return;
  N.done(JSON.stringify(done),messages.join('\n'));
  window.__dev3apply(S);window.__dev3cur=S;
  retryDelay=1200;
 }catch(error){console.error('3 DEV Quick Add sync failed; entries retained for retry',error); scheduleRetry();}
 finally{busy=false}
}
window.__d3drain=drain;
var last='';setInterval(function(){var S=window.__dev3cur;if(!S)return;var n=new Date(),d=new Date(n-n.getTimezoneOffset()*6e4).toISOString().slice(0,10);
var sum=function(t){return (S.transactions||[]).filter(function(x){return x.date===d&&x.type===t}).reduce(function(a,x){return a+(+x.amount||0)},0)};
var tk=(S.tasks||[]).filter(function(x){return !x.done&&x.date===d}),ev=(S.events||[]).filter(function(x){return x.date>=d}).sort(function(a,b){return (a.date+a.startTime).localeCompare(b.date+b.startTime)});
var j=JSON.stringify({date:d,income:sum('income'),expense:sum('expense'),notes:(S.notes||[]).length,tasks:tk.length,taskList:tk.slice(0,3).map(function(x){return '• '+x.title}).join('\n'),events:ev.slice(0,3).map(function(x){return x.date.slice(5)+'  '+x.title}).join('\n')});
if(j!==last){last=j;N.summary(j)}},3000);addEventListener('load',function(){setTimeout(drain,800)});
addEventListener('online',function(){retryDelay=1200;drain();});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[download]');if(a&&/^(blob|data):/.test(a.href)){e.preventDefault();save(a)}},true);
var click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download&&/^(blob|data):/.test(this.href))return save(this);click.call(this)};
function save(a){var name=a.download;fetch(a.href).then(r=>r.blob()).then(b=>{var f=new FileReader();f.onload=()=>N.saveFile(name,f.result.split(',')[1]);f.readAsDataURL(b)})}
})();
