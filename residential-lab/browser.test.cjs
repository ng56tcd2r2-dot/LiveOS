// Dependency-free actual Chromium DOM and interaction smoke test.
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{spawnSync}=require("node:child_process");
const chrome=process.env.CHROME_BIN||["/usr/bin/google-chrome","/usr/bin/chromium","/usr/bin/chromium-browser"].find(fs.existsSync);
if(!chrome)throw Error("Chrome or Chromium is required");
const folder=fs.mkdtempSync(path.join(os.tmpdir(),"liveos-lab-"));
try{
 const fixture=fs.readFileSync(path.join(__dirname,"index.html"),"utf8").replace("</body>",`<script>
 (function(){const $=id=>document.getElementById(id),click=id=>$(id).click();let n=0;
 function check(v,m){if(!v)throw Error(m);n++}
 function go(m){$("slider").value=m;$("slider").dispatchEvent(new Event("input"))}
 try{
 check($("clock").textContent==="06:25","initial render");
 click("nextStep");check($("bedStatus").textContent==="鬧鐘響起","alarm");
 click("silence");check($("bedStatus").textContent!=="鬧鐘響起","silence");
 click("nextStep");check($("r-bedroom").classList.contains("lit"),"morning");
 go(396);check($("r-bathroom").textContent.includes("75%"),"bathroom light");
 check($("r-hall").textContent.includes("35%")&&$("r-living").textContent.includes("50%"),"common lights prepared");
 go(409);check($("r-bedroom").textContent.includes("60%")&&$("r-bedroom").textContent.includes("晨間保留")&&$("r-bedroom").textContent.includes("除濕 關"),"bedroom reserved");
 go(412);check($("r-bathroom").textContent.includes("0%"),"bathroom exit");
 go(430);check($("r-bedroom").textContent.includes("燈 0%")&&$("r-bedroom").textContent.includes("除濕 開")&&!$("r-bedroom").textContent.includes("晨間保留"),"dressing completed");
 go(480);check($("homeStatus").textContent.includes("cleaning"),"weekday clean");
 $("weekend").checked=true;$("weekend").dispatchEvent(new Event("change"));go(480);
 check($("homeStatus").textContent.includes("TV ON")&&!$("homeStatus").textContent.includes("cleaning"),"weekend");
 $("weekend").checked=false;$("weekend").dispatchEvent(new Event("change"));$("multi").checked=true;$("multi").dispatchEvent(new Event("change"));go(1381);
 check($("homeStatus").textContent.includes("TV ON")&&$("r-living").classList.contains("lit"),"multi resident");
 $("target").value="living";click("sensor");check($("r-living").classList.contains("unknown"),"fault");
 click("network");check($("status").textContent.includes("離線"),"offline");
 $("brightness").value="25";click("manual");check($("r-living").textContent.includes("25%"),"manual offline");
 click("reset");check($("clock").textContent==="06:25","reset");
 document.body.dataset.browserResult="PASS-"+n;
 }catch(e){document.body.dataset.browserResult="FAIL-"+e.message;}
 })();
 <\/script></body>`);
 const file=path.join(folder,"fixture.html");fs.writeFileSync(file,fixture);
 const r=spawnSync(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--no-first-run","--user-data-dir="+path.join(folder,"profile"),"--dump-dom","file://"+file],{encoding:"utf8",timeout:45000,maxBuffer:4*1024*1024});
 if(r.error||r.status!==0||!r.stdout.includes('data-browser-result="PASS-16"'))throw Error(String(r.error||r.stdout.match(/data-browser-result="[^"]+"/)?.[0]||r.stderr||"No result"));
 console.log("PASS 16 real browser interaction checks");
}finally{fs.rmSync(folder,{recursive:true,force:true});}
