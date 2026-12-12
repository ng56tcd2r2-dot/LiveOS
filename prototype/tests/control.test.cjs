// node prototype/tests/control.test.cjs — no package installation required.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const data = new Map(); let failWrite=false;
function boot(){
    const window={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>{if(failWrite)throw Error("blocked");data.set(k,v);},removeItem:k=>data.delete(k)}};
    const context=vm.createContext({window,console});
    for(const file of ["session.js","control.js","storage.js","state.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname,"../js",file),"utf8"),context);
    return window;
}
let w=boot(), n=0;
const check=(name,fn)=>{fn();n++;console.log("PASS "+name);};
const clone=x=>JSON.parse(JSON.stringify(x)), key="liveos.prototype.state.v1";
const s=()=>w.LiveOSState, c=()=>w.state.control;
check("cold start does not execute scene",()=>{assert.equal(c().activeId,null);assert.equal(c().actions.length,0);});
check("activate Study with scene and session",()=>{assert(s().startSession("study"));assert.equal(c().activeId,"study");assert.equal(c().devices.light,85);assert.equal(w.state.activeSession.id,"study");});
check("repeat activation is idempotent",()=>{const before=JSON.stringify(c()),h=w.state.sessionHistory.length;assert(s().startSession("study"));assert.equal(JSON.stringify(c()),before);assert.equal(w.state.sessionHistory.length,h);});
check("switch state ends prior session",()=>{assert(s().startSession("sleep"));assert.equal(c().devices.light,0);assert.equal(c().transitions[0].from,"study");assert.equal(w.state.sessionHistory[0].review.status,"Partial");});
check("manual override",()=>{assert(s().setVirtualDevice("light",20));assert.equal(c().devices.light,20);assert.equal(c().actions[0].source,"manual");});
check("reapply scene",()=>{assert(s().reapplyScene());assert.equal(c().devices.light,0);});
check("invalid command batch atomic",()=>{const before=JSON.stringify(c());assert.throws(()=>w.LiveOSControl.execute(c(),[{device:"light",value:30},{device:"temperature",value:99}],"manual",new Date().toISOString()));assert.equal(JSON.stringify(c()),before);});
check("invalid state rejected",()=>{const before=JSON.stringify(c());assert.equal(s().startSession("invalid"),false);assert.equal(JSON.stringify(c()),before);});
check("storage failure is atomic",()=>{const before=JSON.stringify(c()),session=w.state.activeSession.id,disk=data.get(key);failWrite=true;try{assert.equal(s().startSession("workout"),false);assert.equal(s().setVirtualDevice("light",40),false);assert.equal(s().exitSession(),false);assert.equal(JSON.stringify(c()),before);assert.equal(w.state.activeSession.id,session);assert.equal(data.get(key),disk);}finally{failWrite=false;}});
check("reload does not replay",()=>{const before=JSON.stringify(c());w=boot();assert.equal(JSON.stringify(c()),before);assert.equal(w.state.activeSession.id,"sleep");});
check("same-day backup preserves control without replay",()=>{const backup=clone(s().getExportData());assert(s().setVirtualDevice("light",40));w.LiveOSStorage.restoreBackup(backup);w=boot();assert.equal(JSON.stringify(c()),JSON.stringify(backup.control));});
check("malformed backup cannot replace data",()=>{const backup=clone(s().getExportData()),before=data.get(key);backup.control.devices.light=999;assert.throws(()=>w.LiveOSStorage.restoreBackup(backup));assert.equal(data.get(key),before);});
check("exit retains environment and records transition",()=>{const before=JSON.stringify(c().devices);assert(s().exitSession({status:"Completed"}));assert.equal(c().activeId,null);assert.equal(JSON.stringify(c().devices),before);assert.equal(w.state.activeSession,null);});
check("legacy backup baseline has no fabricated actions",()=>{assert(s().startSession("study"));const b=clone(s().getExportData());delete b.control;w.LiveOSStorage.restoreBackup(b);w=boot();assert.equal(c().activeId,"study");assert.equal(c().actions.length,0);assert.equal(c().transitions.length,0);});
check("older backup separates state from daily session",()=>{const b=clone(s().getExportData());b.date="2000-01-01";w.LiveOSStorage.restoreBackup(b);w=boot();assert.equal(w.state.activeSession,null);assert.equal(c().activeId,"study");assert(s().leaveLifeState());assert.equal(c().activeId,null);});
check("bounded transition and action histories",()=>{let x=w.LiveOSControl.initial();for(let i=0;i<130;i++)x=w.LiveOSControl.transition(x,i%2?"sleep":"study");assert.equal(x.transitions.length,100);assert.equal(x.actions.length,100);assert.equal(w.LiveOSControl.hydrate(x).activeId,x.activeId);});
check("corrupt saved control preserved and disabled",()=>{const raw=JSON.parse(data.get(key));raw.control.devices.light=-1;data.set(key,JSON.stringify(raw));w=boot();assert.equal(c(),null);assert.equal(s().startSession("study"),false);assert.equal(JSON.parse(data.get(key)).control.devices.light,-1);});
console.log(n+" checks passed");
