// Run after build:client with vite preview --host 127.0.0.1 on port 4173.
// Like check-workspace-header-browser.cjs, use a local Playwright installation.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = "http://127.0.0.1:" + (process.env.PREVIEW_PORT || "4173");

async function check(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(6000);
  let requests = 0;
  await page.route("**/*", async route => {
    const url = route.request().url();
    if (url === "https://api.github.com/repos/yuxino/Koma") {
      requests++;
      const json = { full_name: "Yuxino/KOMA", stargazers_count: requests === 1 ? 0 : 1262 };
      if (requests === 2) {
        const status = width === 390 ? 403 : 429;
        const now = Math.floor(await page.evaluate(() => Date.now()) / 1000);
        const retry = status === 403 ? "1800" : new Date((now + 1200) * 1000).toUTCString();
        return route.fulfill({ status, headers: {
          "Access-Control-Expose-Headers": "Retry-After, X-RateLimit-Reset",
          "Retry-After": retry, "X-RateLimit-Reset": String(now + (status === 403 ? 900 : 1800))
        } });
      }
      return route.fulfill({ json });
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
  await checkHistory(page, width, "zh-CN", "en");
  await checkHistory(page, width, "en", "zh-CN");
  await page.goto(origin + "/guide/");
  await count.getByText("0", { exact: true }).waitFor();
  assert.equal(requests, 1);
  await page.clock.install();
  await page.reload();
  const wake = () => page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("online"));
    window.dispatchEvent(new Event("focus"));
  });
  await page.clock.fastForward(601000);
  assert.equal(requests, 1);
  await wake();
  await count.getByText("—").waitFor();
  assert.equal(requests, 2);
  await page.clock.fastForward(301000);
  await wake();
  await page.locator(".language-picker summary").tap();
  await page.locator('.language-menu a[lang="zh-CN"]').tap();
  await page.waitForURL(origin + "/zh/guide/");
  await page.goBack();
  await page.waitForURL(origin + "/guide/");
  await page.reload();
  await wake();
  await page.clock.fastForward(1480000);
  await wake();
  assert.equal(await count.textContent(), "—");
  assert.equal(requests, 2);
  await page.clock.fastForward(21000);
  assert.equal(requests, 2);
  await wake();
  await count.getByText("1,262").waitFor();
  assert.equal(requests, 3);
  assert.equal((await count.boundingBox()).width, size);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log({ width, top, paused, requests });
  await page.close();
}

async function checkHistory(page, width, first, second) {
  const path = first === "en" ? "/" : "/zh/";
  const video = page.locator("#sample video");
  const position = async () => (await video.boundingBox()).y;
  const waitForSample = () => page.waitForFunction(() => document.querySelector("video").currentTime === 4);
  await page.goto(origin + path);
  await page.waitForSelector('[data-sample-ready="true"]');
  await page.locator('a[href="#sample"]').first().tap();
  await waitForSample();
  await (await video.elementHandle()).waitForElementState("stable");
  const tops = [await position()];
  for (const lang of [second, first]) {
    await page.locator(".language-picker summary").tap();
    await page.locator('.language-menu a[lang="' + lang + '"]').tap();
    await page.waitForSelector('html[lang="' + lang + '"]');
    tops.push(await position());
  }
  // The final entry has the same URL as the first, but a different reading point.
  await page.evaluate(() => new Promise(resolve => {
    document.addEventListener("scrollend", () => resolve(), { once: true });
    window.scrollBy(0, 64);
  }));
  tops[2] = await position();
  for (const [action, index] of [["goBack", 1], ["goBack", 0], ["goForward", 1], ["goForward", 2]]) {
    const lang = index === 1 ? second : first;
    await page[action]();
    await page.waitForSelector('html[lang="' + lang + '"]');
    const frames = await video.evaluate(async v => {
      const ys = [];
      for (let i = 0; i < 12; i++) {
        await new Promise(requestAnimationFrame);
        ys.push(v.getBoundingClientRect().top);
      }
      return ys;
    });
    assert.ok(frames.every(y => Math.abs(y - tops[index]) < 2), JSON.stringify({ width, action, index, tops, frames }));
    assert.equal(await video.evaluate(v => v.paused && v.currentTime), 4);
    assert.equal(await page.locator("#sample-caption-query").inputValue(), lang === "en" ? "train" : "电车");
    assert.equal(new URL(page.url()).hash, "#sample");
  }
  console.log({ width, first, tops });
  await page.locator(".koma-sections summary").tap();
  await page.locator('.koma-sections a[href="#faq"]').tap();
  await page.waitForFunction(() => location.hash === "#faq" && document.querySelector("#faq").getBoundingClientRect().top < innerHeight);
  await page.goBack();
  await page.waitForFunction(y => Math.abs(document.querySelector("video").getBoundingClientRect().top - y) < 2, tops[2]);
  await page.goForward();
  await page.waitForFunction(() => location.hash === "#faq" && document.querySelector("#faq").getBoundingClientRect().top < innerHeight);
  await page.goto(origin + path + "#sample");
  await page.reload();
  await waitForSample();
  const direct = await position();
  assert.ok(direct >= 60 && direct < 160);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE });
  try { for (const width of [390, 320]) await check(browser, width); }
  finally { await browser.close(); }
})();
