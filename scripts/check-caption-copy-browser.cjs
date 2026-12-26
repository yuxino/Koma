// Opt-in actual-browser regression against npm run build:client output.
// PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/check-caption-copy-browser.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const dist = path.resolve(__dirname, "../dist");
const jobIds = ["a","b","c","d"].map(letter=>letter.repeat(32));
const source = ["Opening","Koma is a caption toool.","Check the timing.","Closing"];
const edited = "Koma is a caption tool.";
const mime = {".html":"text/html",".js":"application/javascript",".css":"text/css",".mp4":"video/mp4",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml"};
function serve(req,res) {
  const request = new URL(req.url,"http://127.0.0.1");
  const file = path.resolve(dist,"."+request.pathname);
  if (!file.startsWith(dist+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {res.writeHead(404);return res.end();}
  const length=fs.statSync(file).size;
  res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||"");
  if (range) {
    const start=Number(range[1]),end=Math.min(length-1,range[2]?Number(range[2]):length-1);
    if (start>end) {res.writeHead(416,{"Content-Range":"bytes */"+length});return res.end();}
    res.writeHead(206,{"Content-Range":`bytes ${start}-${end}/${length}`,"Content-Length":end-start+1,"Accept-Ranges":"bytes"});
    return fs.createReadStream(file,{start,end}).pipe(res);
  }
  res.writeHead(200,{"Content-Length":length,"Accept-Ranges":"bytes"});
  fs.createReadStream(file).pipe(res);
}
async function main() {
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
  const server=http.createServer(serve);
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const origin="http://127.0.0.1:"+server.address().port;
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
  const page=await browser.newPage({viewport:{width:1340,height:880},locale:"en-US"});
  const requests=[],errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const shot=async name=>{if(process.env.CAPTION_SCREENSHOTS) await page.screenshot({path:path.join(process.env.CAPTION_SCREENSHOTS,name+".png")});};
  try {
    await page.route("**/*",async route=>{
      const url=route.request().url(),method=route.request().method();
      if(url.startsWith("blob:"))return route.continue();
      if(!url.startsWith(origin+"/"))return route.abort();
      const pathname=new URL(url).pathname;requests.push({method,pathname});
      if(pathname.startsWith("/jobs/"))return route.fulfill({path:path.join(dist,"app.html"),contentType:"text/html"});
      if(pathname==="/api/auth/session")return route.fulfill({json:{enabled:true,authenticated:true,user:{id:"1",login:"fixture"},legacyJobCount:0}});
      if(pathname.startsWith("/api/my/jobs"))return route.fulfill({json:{jobs:[]}});
      if(pathname.endsWith("/subtitles"))return route.fulfill({json:{cues:[{startMs:0,endMs:2900,text:"Translation",originalText:"Opening"}]}});
      if(pathname.startsWith("/api/jobs/")){
        const id=pathname.split("/").at(-1);
        const lines=id===jobIds[0]?source:id===jobIds[1]?["Second video"]:id===jobIds[2]?["Alpha","Bravo"]:[];
        return route.fulfill({json:{id,status:"done",createdAt:1760000000000,owned:true,visibility:"private",
          result:{title:"Caption workshop",videoUrl:"/koma-coast.mp4?v=2",durationMs:12000,summary:"Original notes",frames:[],tags:[],chapters:[],
          transcript:lines.map((text,index)=>({startMs:id===jobIds[2]?0:index*3000,endMs:index*3000+2900,text}))}}});
      }
      if(pathname.startsWith("/api/"))return route.fulfill({json:{}});
      return route.continue();
    });
    await page.goto(origin+"/jobs/"+jobIds[0]);
    const rows=page.locator(".transcript-line"),edit=page.locator(".edit-copy"),field=page.locator("#copy-text");
    const button=name=>page.getByRole("button",{name,exact:true});
    await rows.nth(1).press("Enter");
    await page.waitForFunction(()=>Math.abs(document.querySelector("video").currentTime-3)<.1 && document.querySelector("video").readyState>=2 && document.querySelector("video").videoWidth>0 && !document.querySelector("video").error);
    await shot("entry");
    await edit.press("Enter");
    assert.equal(await field.inputValue(),source[1]);assert(await field.evaluate(e=>e===document.activeElement));
    await field.fill(edited);await shot("edit");
    assert.equal(await page.evaluate(()=>window.dispatchEvent(new Event("beforeunload",{cancelable:true}))),false);
    const unload=page.waitForEvent("dialog",{timeout:5000});
    await page.evaluate(()=>setTimeout(()=>location.reload(),0));
    const unloadDialog=await unload;
    assert.equal(unloadDialog.type(),"beforeunload");await unloadDialog.dismiss();
    assert.equal(await field.inputValue(),edited);
    await button("Undo line edits").press("Enter");
    assert.equal(await field.inputValue(),source[1]);
    for(const invalid of ["  ","x\n\ny","<b>foo","00 --> 02"]){
      await field.fill(invalid);
      assert(await button("Next").isDisabled());assert(await button("Download SRT").isDisabled());
      assert(await page.locator("#copy-validation").isVisible());
      assert((await field.getAttribute("aria-describedby")).includes("copy-validation"));
    }
    await field.fill(edited);await button("Next").click();assert.equal(await field.inputValue(),source[2]);await button("Previous").click();assert.equal(await field.inputValue(),edited);
    await page.evaluate(()=>{window.realCreate=URL.createObjectURL;URL.createObjectURL=()=>{throw Error("fixture blocked")}});
    await button("Download SRT").click();assert(await page.locator("dialog [role=alert]").isVisible());await shot("failure");
    await page.evaluate(()=>{URL.createObjectURL=window.realCreate});
    async function save(locator){const [download]=await Promise.all([page.waitForEvent("download"),locator.click()]);return fs.readFileSync(await download.path(),"utf8");}
    for(const ext of ["srt","vtt"]){
      const data=await save(button("Download "+ext.toUpperCase()));
      const lines=data.split("\n");
      assert.deepEqual(lines.filter(line=>line.includes("-->")),[0,3,6,9].map(i=>`00:00:${String(i).padStart(2,"0")}.000 --> 00:00:${String(i+2).padStart(2,"0")}.900`.replaceAll(".",ext==="srt"?",":".")));
      assert.deepEqual(lines.filter(line=>line&&!/^\d+$/.test(line)&&!line.includes("-->")&&line!=="WEBVTT"),[source[0],edited,source[2],source[3]]);
      assert(await page.locator(".copy-download-status").isVisible());
    }
    page.once("dialog",dialog=>dialog.dismiss());await field.press("Escape");assert.equal(await field.inputValue(),edited);
    page.once("dialog",dialog=>dialog.accept());await field.press("Escape");await field.waitFor({state:"detached"});
    assert(await edit.evaluate(e=>e===document.activeElement));
    assert.equal(await page.evaluate(()=>window.dispatchEvent(new Event("beforeunload",{cancelable:true}))),true);
    assert((await rows.nth(1).innerText()).includes("toool"));
    assert((await save(page.locator(".subtitle-export button").first())).includes("toool"));
    assert((await save(page.locator(".result-utility-bar button").first())).includes("toool"));
    assert.equal(requests.filter(r=>r.method!=="GET").length,0);
    await page.locator(".subtitle-translate-action").click();await rows.first().getByText("Translation",{exact:true}).waitFor();
    assert.equal(await edit.count(),0);assert((await save(page.locator(".subtitle-export button").first())).includes("Translation"));
    await page.locator(".subtitle-toolbar select").selectOption("original");
    await rows.nth(1).click();await edit.click();assert.equal(await field.inputValue(),source[1]);await field.press("Escape");
    await page.locator(".theme-toggle").first().click();await edit.click();await shot("dark");await field.press("Escape");
    await page.locator(".theme-toggle").first().click();
    await page.getByText("中文",{exact:true}).first().click();await page.setViewportSize({width:390,height:844});
    await rows.nth(1).click();await edit.click();await field.fill("Koma 是一款字幕工具。");
    await shot("zh-mobile");
    assert((await save(button("下载 VTT"))).includes("Koma 是一款字幕工具。"));
    await page.setViewportSize({width:320,height:640});
    assert(await page.locator("dialog").evaluate(d=>d.scrollWidth<=d.clientWidth&&d.getBoundingClientRect().width<=innerWidth));
    await shot("zh-small");
    const switchJob=id=>page.evaluate(id=>{history.pushState({},"","/jobs/"+id);dispatchEvent(new PopStateEvent("popstate"))},id);
    await switchJob(jobIds[1]);await page.getByText("Second video",{exact:true}).first().waitFor();assert.equal(await field.count(),0);
    await edit.click();assert.equal(await field.inputValue(),"Second video");await field.press("Escape");
    await switchJob(jobIds[2]);await rows.nth(1).click();await edit.click();assert.equal(await field.inputValue(),"Bravo");
    await field.fill("Charlie");page.once("dialog",dialog=>dialog.accept());await button("取消").click();
    await edit.click();assert.equal(await field.inputValue(),"Bravo");await field.press("Escape");
    await switchJob(jobIds[3]);await page.locator(".transcript-empty").waitFor();assert.equal(await edit.count(),0);
    assert.equal(requests.filter(r=>r.method==="POST").length,1);assert.deepEqual(errors,[]);
    console.log("PASS: original copy, real seek, keyboard focus, refresh guard, exact SRT/VTT, download retry, translation isolation, Chinese mobile, overlap and task switching; no production requests.");
  } finally {await browser.close();server.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1});
