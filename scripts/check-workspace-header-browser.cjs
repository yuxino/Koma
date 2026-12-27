// Optional actual-browser layout regression: run npm run build:client first.
// PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/check-workspace-header-browser.cjs
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http"),path=require("node:path");
const dist=process.env.DIST||path.resolve(__dirname,"../dist"),shots=process.env.SHOTS;
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||"playwright");
const jobId="a".repeat(32);
const mime={".html":"text/html",".js":"application/javascript",".css":"text/css",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml",".mp4":"video/mp4"};
function serve(req,res){const pathname=new URL(req.url,"http://localhost").pathname,file=path.resolve(dist,"."+pathname);if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");fs.createReadStream(file).pipe(res)}
// Use only local validation. No upload or URL analysis request is needed.
async function checkSourceLanguage(page, language) {
  const submit = page.locator('.capture-foot [type="submit"]');
  const field = page.locator('input[type="file"]');
  const alert = page.locator('#analysis-form-error');
  const toggle = page.locator('.language-button').first();
  const zh = language === "zh";
  async function checkBoth() {
    await alert.waitFor();
    const original = await alert.innerText();
    assert.equal(/[一-龥]/.test(original), zh);
    await toggle.click();
    assert.equal(/[一-龥]/.test(await alert.innerText()), !zh);
    await toggle.click();
    assert.equal(await alert.innerText(), original);
  }
  await submit.click();
  await checkBoth();
  for (const size of [0, 1024 * 1024 + 1]) {
    await field.setInputFiles({ name: "sample.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(size) });
    await checkBoth();
  }
  await page.locator('.mode-switch button').nth(1).click();
  await submit.click();
  await checkBoth();
  await page.locator('.url-field input').fill('https://example.invalid/share');
  await submit.click();
  await checkBoth();
}

(async()=>{const server=http.createServer(serve);await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port;
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});try{for(const width of [320,360,375,390,640,1440])for(const lang of ["zh","en"])for(const mode of(width===1440?["light"]:["light","dark"])){const context=await b.newContext({viewport:{width,height:width===320?640:width===390?844:900},locale:lang==="zh"?"zh-CN":"en-US",colorScheme:mode});const p=await context.newPage();const errors=[],external=[];
await p.route("**/*",async r=>{const u=r.request().url();if(/^https:\/\/(api\.github\.com|img\.shields\.io)\//.test(u))external.push(new URL(u).origin);if(u.startsWith("blob:"))return r.continue();if(!u.startsWith(origin+"/"))return r.abort();const q=new URL(u).pathname;
if(q.startsWith("/jobs/"))return r.fulfill({path:path.join(dist,"app.html"),contentType:"text/html"});
if(q==="/api/health")return r.fulfill({json:{limits:{maxUploadBytes:1048576,maxDurationSeconds:900}}});
if(q==="/api/auth/session")return r.fulfill({json:{enabled:true,authenticated:true,user:{id:"1",login:"fixture"},legacyJobCount:0}});
if(q.startsWith("/api/my/jobs"))return r.fulfill({json:{jobs:[]}});
if(q.startsWith("/api/jobs/"))return r.fulfill({json:{id:jobId,status:"done",source:"upload",createdAt:1760000000000,owned:true,visibility:"private",result:{title:lang==="zh"?"一份具有较长名称的字幕学习记录":"A long multilingual caption workshop title",videoUrl:"/koma-coast.mp4?v=2",durationMs:12000,summary:"Original notes",frames:[],tags:[],chapters:[],transcript:[{startMs:0,endMs:2900,text:"Opening"},{startMs:3000,endMs:5900,text:"Next cue"}]}}});
if(q.startsWith("/api/"))return r.fulfill({json:{}});return r.continue()});p.on("pageerror",e=>errors.push(e.message));
await p.goto(origin+"/jobs/"+jobId);await p.locator(".result-heading").waitFor();await p.waitForTimeout(300);
if((await p.locator("html").getAttribute("lang"))?.startsWith("zh") !== (lang==="zh")) {await p.locator(".language-button").first().click();await p.waitForTimeout(300);}
await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(250);
const report=await p.evaluate(()=>{const box=e=>{const r=e.getBoundingClientRect();return{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),right:Math.round(r.right),bottom:Math.round(r.bottom)}};const sels=[".site-header",".header-inner",".brand-lockup",".header-actions",".workspace-nav",".result-heading",".result-heading h1",".result-actions",".result-utility-bar"];const header=document.querySelector(".site-header");const buttons=[...header.querySelectorAll("button,a")].filter(e=>e.getBoundingClientRect().width>0);const hit=buttons.map(e=>{const r=e.getBoundingClientRect();return{label:(e.getAttribute("aria-label")||e.textContent||"").trim().slice(0,32),...box(e),hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}});return {documentWidth:document.documentElement.scrollWidth,rects:Object.fromEntries(sels.map(s=>[s,document.querySelector(s)?box(document.querySelector(s)):null])),hit,headline:document.querySelector(".result-heading h1")?.textContent,scrollY:scrollY,theme:document.documentElement.dataset.theme};});
{
  const r=report.rects;
  assert.equal(report.documentWidth,width);
  assert(r[".brand-lockup"].right+5<=r[".header-actions"].x,`brand/header overlaps at ${lang} ${width}: ${JSON.stringify(r)}`);
  assert(r[".workspace-nav"].bottom<=r[".site-header"].bottom, "navigation overflows header");
  assert(r[".result-heading"].y>=r[".site-header"].bottom, "first content covered by header");
  assert(report.hit.every(x=>x.hit), "header hit target blocked");
  const repo=p.locator(".site-header a.repository-link");
  assert.equal(await repo.locator("[data-star-count]").count(), 0);
  assert.equal(await repo.getAttribute("href"), "https://github.com/yuxino/Koma");
  assert.match(await repo.getAttribute("aria-label"), /GitHub/);
  const rect=await repo.boundingBox();assert(rect.width>=44&&rect.height>=44);
  assert.deepEqual(external, []);
}
if(shots)await p.screenshot({path:path.join(shots,`private-${lang}-${width}-${mode}.png`)});
await p.locator(".account-trigger").click();assert(await p.locator(".account-panel").isVisible());await p.keyboard.press("Escape");await p.locator(".account-panel").waitFor({state:"detached"});
{
 await p.locator(".workspace-nav button").nth(1).press("Enter");await p.locator(".workspace-library").waitFor();
 await p.locator(".workspace-nav button").nth(0).press("Enter");await p.locator(".workspace-compose").waitFor();
 if(width===375&&mode==="light")await checkSourceLanguage(p,lang);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
}
console.log(JSON.stringify({width,lang,mode,...report,errors,accountOpened:true}));await context.close();
}}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
