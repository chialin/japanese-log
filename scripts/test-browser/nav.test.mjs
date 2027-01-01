// 手機版選單：各種寬度下，每個選項都要排成一行，而且不能超出畫面。
// 用真的瀏覽器量，所以要先有 Playwright；GitHub Actions 每次更新都會跑（.github/workflows/layout-check.yml）。
// 本機執行：npm install --no-save playwright-core && BROWSER_CHANNEL=chrome node --test scripts/test-browser/*.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright-core'); } catch { pw = require('playwright'); }

const root = new URL('../../', import.meta.url);
// 320 最窄的手機、360 Android、375～430 各代 iPhone、560／561 手機版樣式的分界、640／641 另一個分界
const WIDTHS = [320, 360, 375, 390, 402, 430, 560, 561, 640, 641];
const latestLesson = readdirSync(new URL('lessons/', root)).filter(f => /^\d{4}-.*(?<!-a5)\.html$/.test(f)).sort().at(-1);
const PAGES = ['index.html', 'grammar.html', 'kamoku.html', 'kanji.html', 'vocab.html', 'resources.html', `lessons/${latestLesson}`];

let browser;
before(async () => { browser = await pw.chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined }); });
after(() => browser?.close());

test('手機版選單每個選項都是一行', { concurrency: 4 }, async t => {
  await Promise.all(PAGES.map(path => t.test(path, async () => {
    const page = await browser.newPage();
    try {
      await page.goto(new URL(path, root).href, { timeout: 20000 });
      await page.waitForSelector('.site-nav');
      await page.evaluate(() => document.fonts.ready);
      const problems = [];
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        const result = await page.evaluate(() => {
          const nav = document.querySelector('.site-nav');
          const box = nav.getBoundingClientRect();
          const links = [...nav.querySelectorAll('a:not(.nav-home)')].map(a => {
            const range = document.createRange();
            range.selectNodeContents(a);
            const rects = [...range.getClientRects()].filter(r => r.width > 0);
            return {
              label: a.textContent.trim(),
              lines: new Set(rects.map(r => Math.round(r.top))).size,
              outside: rects.some(r => r.left < box.left || r.right > box.right),
            };
          });
          return { links, navOutside: box.left < 0 || box.right > document.documentElement.clientWidth };
        });
        assert.equal(result.links.length, 5, '選單應該有五個選項');
        for (const { label, lines, outside } of result.links) {
          if (lines !== 1) problems.push(`${width}px：「${label}」排成 ${lines} 行`);
          if (outside) problems.push(`${width}px：「${label}」超出選單`);
        }
        if (result.navOutside) problems.push(`${width}px：選單超出畫面`);
      }
      assert.deepEqual(problems, []);
    } finally { await page.close(); }
  })));
});
