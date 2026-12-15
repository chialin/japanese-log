#!/usr/bin/env node
// 單字記憶法頁的社群預覽圖：data/kioku-share.json → images/og/kioku/<slug>.jpg
//
// 用無頭 Chrome 截圖（字型從 Google Fonts 載，所以要連網），再用 sips 轉成 JPEG 省空間。
// 只重出內容有變的字：樣板 HTML 存在 .cache/og/<slug>.html，跟上次一樣而且圖還在就跳過。
// 資料裡刪掉的字，對應的圖也會刪掉。沒有 Chrome 就列警告跳過，不讓 build-all 中止。
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadShare } from './lib/kioku-share.mjs';
import { renderOgWord } from './lib/og-word.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'images/og/kioku');
const CACHE = join(ROOT, '.cache/og');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const force = process.argv.includes('--force');

const { groups, items } = loadShare(JSON.parse(readFileSync(join(ROOT, 'data/kioku-share.json'), 'utf8')));
mkdirSync(OUT, { recursive: true });
mkdirSync(CACHE, { recursive: true });

// 資料裡已經沒有的字，圖跟快取一起刪
const slugs = new Set(items.map((it) => it.slug));
for (const f of readdirSync(OUT)) {
  if (f.endsWith('.jpg') && !slugs.has(f.slice(0, -4))) unlinkSync(join(OUT, f));
}

const todo = [];
for (const it of items) {
  const html = renderOgWord(it, groups.find((g) => g.id === it.group));
  const src = join(CACHE, `${it.slug}.html`);
  const jpg = join(OUT, `${it.slug}.jpg`);
  if (!force && existsSync(jpg) && existsSync(src) && readFileSync(src, 'utf8') === html) continue;
  writeFileSync(src, html);
  todo.push({ slug: it.slug, src, jpg });
}

if (todo.length && !existsSync(CHROME)) {
  console.warn(`⚠️ build-og：找不到 Google Chrome，${todo.length} 張預覽圖沒有更新`);
  process.exit(0);
}

for (const { slug, src, jpg } of todo) {
  const png = join(CACHE, `${slug}.png`);
  execFileSync(CHROME, ['--headless', '--hide-scrollbars', '--window-size=1200,630', '--virtual-time-budget=5000',
    `--screenshot=${png}`, src], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', png, '--out', jpg], { stdio: 'ignore' });
}
console.log(`✅ images/og/kioku/：${items.length} 張預覽圖，這次重出 ${todo.length} 張`);
