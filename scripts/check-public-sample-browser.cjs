// Run after build:client with vite preview --host 127.0.0.1 on port 4173.
// Like check-workspace-header-browser.cjs, use a local Playwright installation.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = "http://127.0.0.1:" + (process.env.PREVIEW_PORT || "4173");

async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(6000);
  let requests = 0;
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url === "https://api.github.com/repos/yuxino/Koma") {
      requests++;
      const json = { full_name: "Yuxino/KOMA", stargazers_count: requests === 1 ? 0 : 1262 };
      return requests === 2 ? route.fulfill({ status: 403 }) : route.fulfill({ json });
    }
    if (url === origin + "/api/auth/session") return route.fulfill({ json: { enabled: true, authenticated: false } });
    return url.startsWith(origin + "/") ? route.continue() : route.abort();
  });
  const count = page.locator("[data-star-count]");
  await page.goto(origin + "/zh/");
  await page.waitForSelector('[data-sample-ready="true"]');
  await count.getByText("0", { exact: true }).waitFor();
  const size = (await count.boundingBox()).width;
  await page.locator('a[href="#sample"]').first().tap();
  const video = page.locator("#sample video");
  await page.waitForFunction(() => document.querySelector("video").currentTime === 4);
  const position = async () => (await video.boundingBox()).y;
  await page.getByRole("button", { name: "播放", exact: true }).first().tap();
  await page.waitForFunction(() => document.querySelector("video").currentTime > 4.5);
  await page.locator(".language-picker summary").tap();
  const time = await video.evaluate(v => v.currentTime);
  const top = await position();
  await page.locator('.language-menu a[lang="en"]').tap();
  await page.waitForSelector('html[lang="en"]');
  await page.waitForFunction(t => !document.querySelector("video").paused && document.querySelector("video").currentTime > t, time);
  assert.equal(await page.locator("#sample-caption-query").inputValue(), "train");
  assert.ok(Math.abs(await position() - top) < 2);
  assert.equal(new URL(page.url()).hash, "#sample");
  await page.getByRole("button", { name: "Pause", exact: true }).first().tap();
  const paused = await video.evaluate(v => v.currentTime);
  const pausedTop = await position();
  await page.locator(".language-picker summary").tap();
  await page.locator('.language-menu a[lang="zh-CN"]').tap();
  await page.waitForSelector('html[lang="zh-CN"]');
  assert.equal(await video.evaluate(v => v.paused && v.currentTime), paused);
  assert.ok(Math.abs(await position() - pausedTop) < 2);
  assert.equal(await page.locator("#sample-caption-query").inputValue(), "电车");
  await page.goto(origin + "/guide/");
  await count.getByText("0", { exact: true }).waitFor();
  assert.equal(requests, 1);
  await page.clock.install();
  await page.reload();
  await page.clock.fastForward(601000);
  await count.getByText("—").waitFor();
  assert.equal(requests, 2);
  await page.clock.fastForward(301000);
  await count.getByText("1,262").waitFor();
  assert.equal(requests, 3);
  assert.equal((await count.boundingBox()).width, size);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log({ width, top, paused, requests });
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
  try { for (const width of [390, 320]) await check(browser, width); }
  finally { await browser.close(); }
})();
