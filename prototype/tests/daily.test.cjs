// node prototype/tests/daily.test.cjs
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const data=new Map(), key="liveos.prototype.state.v1";
let clock=new Date(2026,0,1,23,59,0).getTime(), blocked=false;
class Clock extends Date { constructor(...args){super(...(args.length?args:[clock]));} static now(){return clock;} }
function boot(){
    const window={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(blocked)throw Error("blocked");data.set(k,v);},removeItem:k=>data.delete(k)}};
    const context=vm.createContext({window,console,Date:Clock});
    for(const file of ["session.js","control.js","storage.js","state.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"../js",file),"utf8"),context);
    return window;
}
let w=boot(), n=0;
const s=()=>w.LiveOSState, state=()=>w.state;
const check=(name,fn)=>{fn();n++;console.log("PASS "+name);};
check("fresh metrics are not fabricated",()=>{assert.equal(state().metrics.water.current,0);assert.equal(state().metrics.steps.current,0);assert.equal(state().metrics.focusMinutes.current,0);});
check("goals do not cap actual intake",()=>{for(let i=0;i<12;i++)s().handleQuickAction("water");assert.equal(state().metrics.water.current,3000);});
check("all extra metrics persist",()=>{s().handleQuickAction("mood");w=boot();assert.equal(state().metrics.moodChecks.current,1);});
check("clock-only refresh does not write storage",()=>{const before=data.get(key);clock+=30000;assert(s().refreshClock());assert.equal(data.get(key),before);});
check("more than 30 notes survive",()=>{for(let i=0;i<35;i++)s().saveQuickNote("synthetic "+i);assert.equal(state().quickLogs.filter(l=>l.type==="note").length,35);});
check("midnight keeps history and active session",()=>{assert(s().startSession("study"));const t=s().addTodo("synthetic");s().toggleTodo(t.id);const count=state().quickLogs.length,actions=state().control.actions.length;clock=new Date(2026,0,2,0,0,1).getTime();assert(s().refreshClock());assert.equal(state().metrics.water.current,0);assert.equal(state().metrics.moodChecks.current,0);assert.equal(state().activeSession.id,"study");assert.equal(state().control.actions.length,actions);assert.equal(state().quickLogs.length,count);assert(state().todos.every(t=>!t.completed));});
check("storage failure rolls back normal writes",()=>{const before=data.get(key),count=state().quickLogs.length;blocked=true;try{assert(s().saveQuickNote("must not save").startsWith("Not saved"));assert.equal(s().addTodo("not saved"),null);assert.equal(state().quickLogs.length,count);assert.equal(data.get(key),before);}finally{blocked=false;}});
check("reload next day preserves captures and session",()=>{const count=state().quickLogs.length;clock=new Date(2026,0,3,10,0,0).getTime();w=boot();assert.equal(state().quickLogs.length,count);assert.equal(state().activeSession.id,"study");});
check("extra metric backup round trip",()=>{s().exitSession();s().handleQuickAction("mood");const backup=JSON.parse(JSON.stringify(s().getExportData()));s().handleQuickAction("mood");w.LiveOSStorage.restoreBackup(backup);w=boot();assert.equal(state().metrics.moodChecks.current,1);});
check("older backup keeps logs without reactivating session",()=>{const b=JSON.parse(JSON.stringify(s().getExportData()));b.date="2026-01-01";w.LiveOSStorage.restoreBackup(b);w=boot();assert.equal(state().activeSession,null);assert.equal(state().quickLogs.length,b.quickLogs.length);assert.equal(state().metrics.moodChecks.current,0);});
check("unreadable local snapshot is not overwritten",()=>{data.set(key,"{broken");w=boot();assert(w.LiveOSStorage.isLocked());assert.equal(s().startSession("study"),false);assert.equal(data.get(key),"{broken");});
console.log(n+" checks passed");
