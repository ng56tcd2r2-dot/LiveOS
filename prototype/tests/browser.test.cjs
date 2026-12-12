// Node 22+ and an installed Chromium/Chrome. No npm dependencies, credentials or paid service.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const {existsSync} = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const http = require("node:http");
const {spawn} = require("node:child_process");

const root = path.resolve(__dirname,"..");
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=12000){
    const end=Date.now()+ms;
    let last;
    while(Date.now()<end){
        try{const result=await fn();if(result)return result;}catch(e){last=e;}
        await sleep(100);
    }
    throw Error("Timed out: "+label+(last?"; "+last.message:""));
}
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json",".png":"image/png"};
const server=http.createServer(async(req,res)=>{
    try{
        const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
        const target=path.resolve(root,"."+ (pathname.endsWith("/")?pathname+"index.html":pathname));
        if(!target.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
        const body=await fs.readFile(target);
        res.writeHead(200,{"Content-Type":mime[path.extname(target)]||"application/octet-stream","Cache-Control":"no-cache"});
        res.end(body);
    }catch{res.writeHead(404);res.end();}
});
function cdp(url){
    const ws=new WebSocket(url);
    const pending=new Map(),listeners=new Map();
    let serial=0;
    const ready=new Promise((resolve,reject)=>{ws.addEventListener("open",resolve,{once:true});ws.addEventListener("error",reject,{once:true});});
    ws.addEventListener("message",event=>{
        const m=JSON.parse(event.data);
        if(m.id&&pending.has(m.id)){
            const p=pending.get(m.id);pending.delete(m.id);clearTimeout(p.timer);
            if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);
        }
        if(m.method)for(const cb of listeners.get(m.method)||[])cb(m.params);
    });
    return {ready,send(method,params={}){
        return new Promise((resolve,reject)=>{
            const id=++serial;
            const timer=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout: "+method));},15000);
            pending.set(id,{resolve,reject,timer});
            ws.send(JSON.stringify({id,method,params}));
        });
    },on(method,fn){const list=listeners.get(method)||[];list.push(fn);listeners.set(method,list);},close(){ws.close();}};
}
async function main(){
    const tmp=await fs.mkdtemp(path.join(os.tmpdir(),"liveos-browser-"));
    const profile=path.join(tmp,"profile");
    const downloads=path.join(tmp,"downloads");
    await fs.mkdir(downloads);
    let chrome,client,chromeLog="",spawnError;
    try{
        await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve);});
        const url="http://127.0.0.1:"+server.address().port+"/";
        const executable=process.env.CHROME_BIN||["/usr/bin/google-chrome","/usr/bin/chromium","/usr/bin/chromium-browser","/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);
        if(!executable)throw Error("Set CHROME_BIN to an installed Chromium/Chrome executable");
        chrome=spawn(executable,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--no-first-run","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:["ignore","ignore","pipe"]});
        chrome.on("error",e=>{spawnError=e;});
        chrome.stderr.on("data",b=>{chromeLog=(chromeLog+b).slice(-4000);});
        const port=await until(async()=>{if(spawnError)throw spawnError;return (await fs.readFile(path.join(profile,"DevToolsActivePort"),"utf8")).split("\n")[0];},"Chrome startup");
        const targets=await until(async()=>{const a=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();return a.find(t=>t.type==="page");},"Chrome target");
        client=cdp(targets.webSocketDebuggerUrl);await client.ready;
        const send=(method,params)=>client.send(method,params);
        const errors=[];
        let chooser=null;
        client.on("Runtime.exceptionThrown",p=>errors.push(p.exceptionDetails?.exception?.description||p.exceptionDetails?.text||"Uncaught error"));
        client.on("Page.javascriptDialogOpening",p=>{
            errors.push("Unexpected dialog: "+p.message);
            send("Page.handleJavaScriptDialog",{accept:false}).catch(e=>errors.push(e.message));
        });
        client.on("Page.fileChooserOpened",p=>{chooser=p;});
        await send("Runtime.enable");await send("Page.enable");await send("DOM.enable");await send("Network.enable");
        await send("Page.setDownloadBehavior",{behavior:"allow",downloadPath:downloads});
        await send("Emulation.setDeviceMetricsOverride",{width:1280,height:800,deviceScaleFactor:1,mobile:false});
        async function js(expression,userGesture=false){
            const r=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true,userGesture});
            if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
            return r.result.value;
        }
        const q=selector=>"document.querySelector("+JSON.stringify(selector)+")";
        const click=selector=>js(q(selector)+".click()",true);
        const wait=(expression,label)=>until(()=>js(expression),label);
        const ready=()=>wait("!!window.LiveOSState && !!document.querySelector('[data-session-id=study]')","app ready");
        const check=async(name,fn)=>{await fn();console.log("PASS "+name);};
        await send("Page.navigate",{url});await ready();
        await check("desktop clock, zero metrics and both History entries",async()=>{
            assert.equal(await js("document.querySelectorAll('[data-open-history]').length"),2);
            assert.equal(await js("document.querySelector('[data-report-time]').textContent"),await js("new Date().toTimeString().slice(0,5)"));
            assert.equal(await js("window.state.metrics.water.current"),0);
            assert(await js("document.documentElement.scrollWidth<=innerWidth+2"));
        });
        await check("state selection, simulated scene, manual control and reapply",async()=>{
            await click("[data-session-id=study]");
            assert.equal(await js("state.activeSession.id"),"study");
            assert.equal(await js("state.control.devices.light"),85);
            await click("[data-open-environment]");
            assert(await js("document.querySelector('[data-environment]').open"));
            await js("(()=>{const x=document.querySelector('[data-device=light]');x.value=20;x.dispatchEvent(new Event('change',{bubbles:true}));})()");
            assert.equal(await js("state.control.devices.light"),20);
            await click("[data-reapply-scene]");
            assert.equal(await js("state.control.devices.light"),85);
            await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
            await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
            await wait("!document.querySelector('[data-environment]').open","Escape closes environment");
        });
        await check("session exit review preserves scene",async()=>{
            await click("[data-exit-session]");
            assert(await js("!document.querySelector('[data-review-panel]').hidden"));
            await js("document.querySelector('[data-review-form]').requestSubmit()");
            assert(await js("state.activeSession===null&&state.control.activeId===null&&state.control.devices.light===85&&state.sessionHistory[0].review.status==='Completed'"));
        });
        async function note(text){
            await click("[data-action-id=quick-note]");
            await js(q("[data-note-input]")+".value="+JSON.stringify(text));
            await js(q("[data-note-form]")+".requestSubmit()");
        }
        await check("water, note, todo and History drawer",async()=>{
            await click("[data-action-id=water]");
            await note("synthetic browser note");
            await click("[data-add-todo]");
            await js(q("[data-todo-input]")+".value='synthetic browser todo'");
            await js(q("[data-todo-form]")+".requestSubmit()");
            assert.equal(await js("state.metrics.water.current"),250);
            await click("[data-open-history]");
            assert(await js("!document.querySelector('[data-history-drawer]').hidden&&document.querySelector('[data-history-notes]').textContent.includes('synthetic browser note')"));
            await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
            await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Escape",code:"Escape",windowsVirtualKeyCode:27});
            assert(await js("document.querySelector('[data-history-drawer]').hidden"));
            await js("document.querySelectorAll('[data-open-history]')[1].click()");
            assert(await js("!document.querySelector('[data-history-drawer]').hidden"));
            await click("[data-close-history]");
        });
        await check("reload restores data without replaying actions",async()=>{
            const count=await js("state.control.actions.length");
            await send("Page.reload");await ready();
            assert.equal(await js("state.metrics.water.current"),250);
            assert.equal(await js("state.control.actions.length"),count);
            assert(await js("state.quickLogs.some(x=>x.payload.note==='synthetic browser note')"));
        });
        const file=path.join(downloads,"liveos-export.json");
        await check("actual JSON download",async()=>{
            await click("[data-open-history]");await click("[data-export-data]");
            await until(async()=>{const s=await fs.readFile(file,"utf8");return JSON.parse(s);},"download");
            const backup=JSON.parse(await fs.readFile(file,"utf8"));
            assert.equal(backup.water,250);assert.equal(backup.control.devices.light,85);
            await click("[data-close-history]");
        });
        async function chooseFile(filename){
            chooser=null;
            await send("Page.setInterceptFileChooserDialog",{enabled:true});
            await click("[data-import-data]");
            const event=await until(()=>chooser,"backup file chooser opened");
            assert(event.backendNodeId,"file chooser must identify input");
            await send("DOM.setFileInputFiles",{backendNodeId:event.backendNodeId,files:[filename]});
            await send("Page.setInterceptFileChooserDialog",{enabled:false});
        }
        async function importPrompt(){
            const result=await until(async()=>{
                const status=await js("({open:document.querySelector('[data-import-confirm]').open,feedback:document.querySelector('[data-history-feedback]').textContent})");
                return status.open||status.feedback.startsWith("Import failed")?status:null;
            },"backup validation and confirmation");
            assert(result.open,result.feedback);
        }
        await check("valid JSON restore and confirmation",async()=>{
            await note("discarded after restore");
            await click("[data-open-history]");
            await chooseFile(file);
            await importPrompt();
            await click("[data-cancel-import]");
            assert(await js("state.quickLogs.some(x=>x.payload.note==='discarded after restore')"));
            await chooseFile(file);
            await importPrompt();
            await click("[data-confirm-import]");
            await wait("!!window.state && !state.quickLogs.some(x=>x.payload.note==='discarded after restore')","restored backup");
            await ready();
            assert.equal(await js("state.metrics.water.current"),250);
        });
        await check("malformed JSON rejected without replacement",async()=>{
            const bad=path.join(tmp,"invalid.json");await fs.writeFile(bad,"{bad json");
            const before=await js("localStorage.getItem('liveos.prototype.state.v1')");
            await click("[data-open-history]");await chooseFile(bad);
            await wait("document.querySelector('[data-history-feedback]').textContent.includes('Import failed')","invalid backup rejected");
            assert.equal(await js("localStorage.getItem('liveos.prototype.state.v1')"),before);
            await click("[data-close-history]");
        });
        await check("offline cached launch",async()=>{
            await wait("!!navigator.serviceWorker.controller","service worker controls page");
            await send("Network.emulateNetworkConditions",{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
            await send("Page.reload");await ready();
            assert.equal(await js("state.metrics.water.current"),250);
            await send("Network.emulateNetworkConditions",{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
        });
        await check("mobile viewport and Environment dialog",async()=>{
            await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
            await wait("innerWidth===390","mobile viewport");
            assert(await js("document.documentElement.scrollWidth<=innerWidth+2"));
            await click("[data-open-environment]");
            assert(await js("document.querySelector('[data-environment]').open&&document.querySelector('[data-environment]').getBoundingClientRect().width<=innerWidth"));
            await click("[data-close-environment]");
        });
        assert.equal(errors.length,0,errors.join("\n"));
        console.log("Browser acceptance passed (10 checks)");
    }catch(error){console.error(chromeLog);throw error;}
    finally{
        if(client)client.close();
        if(chrome){chrome.kill();await sleep(250);}
        server.close();
        await fs.rm(tmp,{recursive:true,force:true}).catch(()=>{});
    }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
