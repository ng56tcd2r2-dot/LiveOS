// Dependency-free Node smoke tests: node prototype/tests/backup.test.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const data = new Map();
let failWrite = false;
const window = { localStorage: {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => { if (failWrite) throw Error("storage blocked"); data.set(key, value); },
    removeItem: key => data.delete(key)
}};
const context = vm.createContext({ window, console });
for (const file of ["session.js", "control.js", "storage.js", "state.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../js", file), "utf8"), context);
}
const storage = window.LiveOSStorage, state = window.LiveOSState;
const clone = value => JSON.parse(JSON.stringify(value));
let count = 0;
function check(name, fn) { fn(); count++; console.log("PASS " + name); }
state.startSession("study");
state.handleQuickAction("water");
state.handleQuickAction("focus");
state.saveQuickNote("synthetic test note");
const todo = state.addTodo("synthetic test todo");
state.toggleTodo(todo.id);
state.exitSession({status:"Completed",note:"synthetic review"});
state.startSession("planning");
const backup = clone(state.getExportData());
const key = "liveos.prototype.state.v1";
check("export version and extra metrics", () => {assert.equal(backup.version,1);assert.equal(backup.focusMinutes,25);});
check("same-day restore retains active session, todo, notes and history", () => {
    storage.restoreBackup(backup);
    const saved = JSON.parse(data.get(key));
    assert.equal(saved.activeSession.id,"planning");
    assert(saved.todos.find(t=>t.id===todo.id).completed);
    assert(saved.quickLogs.some(l=>l.payload.note==="synthetic test note"));
    assert.equal(saved.sessionHistory[0].review.status,"Completed");
});
check("legacy format", () => {const old=clone(backup);delete old.version;delete old.focusMinutes;delete old.noInstagramMinutes;delete old.control;delete old.metricValues;storage.restoreBackup(old);assert.equal(JSON.parse(data.get(key)).focusMinutes,0);});
for (const [name, mutate] of [
    ["unsupported version",b=>b.version=99],["bad metric",b=>b.water=-1],["unknown session",b=>b.activeSession.id="invalid"],["malformed log",b=>b.quickLogs=[null]],["duplicate todo",b=>b.todos.push(b.todos[0])],["future date",b=>b.date="2999-01-01"],["unknown payload",b=>b.quickLogs[0].payload.futureField=true]
]) check(name+" preserves storage",()=>{const bad=clone(backup);mutate(bad);const before=data.get(key);assert.throws(()=>storage.restoreBackup(bad));assert.equal(data.get(key),before);});
check("write failure preserves storage",()=>{const before=data.get(key);failWrite=true;try{assert.throws(()=>storage.restoreBackup(backup));assert.equal(data.get(key),before);}finally{failWrite=false;}});
check("older backup applies declared daily reset",()=>{const old=clone(backup);old.date="2000-01-01";storage.restoreBackup(old);const saved=JSON.parse(data.get(key));assert.equal(saved.activeSession,null);assert.equal(saved.water,0);assert.equal(saved.quickLogs.length,backup.quickLogs.length);assert(saved.todos.every(t=>!t.completed));assert.equal(saved.sessionHistory.length,backup.sessionHistory.length);});
console.log(count + " checks passed");
