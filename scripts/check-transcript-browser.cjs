// Optional native browser regression, with an existing Playwright installation:
// PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_EXECUTABLE=/path/to/chromium node scripts/check-transcript-browser.cjs
// No external services, API keys, user recordings, or browser installation are needed.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { build } = require("esbuild");

const root = path.resolve(__dirname, "..");
const entry = `
import {createElement} from "react";
import {createRoot} from "react-dom/client";
import {ResultView} from "./src/client/features/analyzer/App.tsx";
import "./src/client/styles/atelier-foundation.css";
import "./src/client/styles/theme.css";
import "./src/client/styles/session-shell.css";
const cues = Array.from({length: 10000}, (_, index) => ({
  startMs:index*1000, endMs:index*1000+(index%100===0?1500:900),
  text:"Original line "+index+(index<3 || index%100===0?" special marker":""), speaker:String(index%2+1)
}));
window.fetch = async (url) => {
  if (!String(url).endsWith("/subtitles")) throw Error("Unexpected fixture request");
  return {ok:true,json:async()=>({cues:cues.map(cue=>({...cue,originalText:cue.text,text:"Translated "+cue.text}))})};
};
const job = {
  id:"12345678-1234-1234-1234-123456789abc",source:"upload",title:"Synthetic lesson",
  createdAt:1700000000000,updatedAt:1700000000000,status:"done",
  progress:{stage:"done",percent:100,detail:"Done"},
  result:{title:"Synthetic lesson",durationMs:10000000,summary:"Local fixture",tags:[],
    chapters:[{title:"Chapter",summary:"Summary",startMs:0,endMs:5000}],
    transcript:cues,hasSubtitles:false,frames:[],videoUrl:"/fixture.webm"},error:null,owned:true
};
createRoot(document.getElementById("root")).render(createElement(ResultView,{job,language:"en",onDelete:async()=>true,onRestart:()=>{}}));
`;

async function main() {
  const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
  const temporary = await fs.mkdtemp(path.join(os.tmpdir(), "koma-transcript-browser-"));
  let browser, server;
  try {
    await build({
      stdin:{contents:entry,resolveDir:root,sourcefile:"transcript-fixture.tsx"}, bundle:true,
      platform:"browser",format:"iife",jsx:"automatic",outfile:path.join(temporary,"fixture.js"),
      external:["/*.webp","/*.svg","/*.png","/*.woff2"],define:{"process.env.NODE_ENV":'"production"'},
      plugins:[{name:"expose-result-for-test",setup(plugin){
        plugin.onLoad({filter:/[\\/]analyzer[\\/]App\.tsx$/},async ({path:source})=>({
          contents:(await fs.readFile(source,"utf8"))+"\nexport { ResultView };\n",loader:"tsx",resolveDir:path.dirname(source)
        }));
      }}]
    });
    server = http.createServer(async (req,res)=>{
      if (req.url === "/") {
        res.setHeader("Content-Type","text/html");
        return res.end('<!doctype html><meta charset=utf-8><link rel=stylesheet href="/fixture.css"><div id=root></div><script src="/fixture.js"></script>');
      }
      if (req.url === "/fixture.js" || req.url === "/fixture.css") {
        res.setHeader("Content-Type",req.url.endsWith(".js")?"application/javascript":"text/css");
        return res.end(await fs.readFile(path.join(temporary,req.url.slice(1))));
      }
      res.writeHead(404);res.end();
    });
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    const origin = "http://127.0.0.1:"+server.address().port;
    browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    await page.route("**/*",route=>route.request().url().startsWith(origin)||route.request().url().startsWith("blob:")?route.continue():route.abort());
    await page.goto(origin);
    await page.waitForFunction(()=>document.querySelectorAll(".transcript-line").length===10000);
    // Generate a silent local recording to exercise natural video events and real seeking.
    const playback = await page.evaluate(async ()=>{
      const canvas=document.createElement("canvas");canvas.width=320;canvas.height=180;
      const ctx=canvas.getContext("2d"),stream=canvas.captureStream(20),recorder=new MediaRecorder(stream),chunks=[];
      recorder.ondataavailable=event=>chunks.push(event.data);
      const finished=new Promise(resolve=>recorder.onstop=resolve);recorder.start();
      let index=0;const timer=setInterval(()=>{ctx.fillStyle=index++%2?"#457b9d":"#abc";ctx.fillRect(0,0,320,180)},50);
      await new Promise(resolve=>setTimeout(resolve,3200));recorder.stop();await finished;clearInterval(timer);stream.getTracks().forEach(track=>track.stop());
      const video=document.querySelector("video");video.src=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}));video.muted=true;
      await new Promise(resolve=>video.addEventListener("loadedmetadata",resolve,{once:true}));
      let events=0;video.addEventListener("timeupdate",()=>events++);await video.play();
      await new Promise(resolve=>setTimeout(resolve,2200));video.pause();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
      return {events,time:video.currentTime,active:[...document.querySelectorAll(".transcript-line.active")].map(row=>row.textContent.match(/Original line ([0-9]+)/)[1])};
    });
    assert(playback.events>=2 && playback.time>1.8);
    assert.deepEqual(playback.active,["2"]);
    const video=page.locator("video"), search=page.locator("input[type=search]");
    await search.fill("special marker");
    assert.equal(await page.locator(".transcript-line").count(),102);
    await search.press("Enter");await search.press("Enter");
    await page.waitForFunction(()=>Math.abs(document.querySelector("video").currentTime-1)<.1);
    assert(await search.evaluate(element=>document.activeElement===element));
    assert.equal(await page.locator(".transcript-line.active").count(),2); // overlap at 1s
    await page.locator(".transcript-line").nth(2).click();
    await page.waitForFunction(()=>Math.abs(document.querySelector("video").currentTime-2)<.1);
    assert.equal(await video.evaluate(element=>element.paused),true);
    await page.locator(".result-view-switch button").nth(1).click();
    await page.locator(".result-view-switch button").nth(0).click();
    assert.equal(await search.inputValue(),"special marker");
    await page.locator(".subtitle-toolbar select").selectOption("zh-CN");
    await page.locator(".subtitle-translate-action").click();
    await page.waitForFunction(()=>document.querySelector(".transcript-line")?.textContent.includes("Translated"));
    await page.locator(".subtitle-bilingual input").click();assert(await page.locator(".transcript-original").count()>0);
    await page.locator(".subtitle-toolbar select").selectOption("original");
    await page.waitForFunction(()=>!document.querySelector(".transcript-line")?.textContent.includes("Translated"));
    assert.equal(await search.inputValue(),"special marker");
    await search.focus();await video.evaluate(element=>{element.currentTime=1.25});
    await page.waitForFunction(()=>document.querySelectorAll(".transcript-line.active").length===2);
    assert(await search.evaluate(element=>document.activeElement===element));
    console.log("Transcript browser regression passed: 10,000 cues, native playback, seek, overlap, search, focus and bilingual restore.");
  } finally {
    await browser?.close();server?.close();await fs.rm(temporary,{recursive:true,force:true});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1});
