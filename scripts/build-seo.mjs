#!/usr/bin/env node
// 給搜尋引擎和社群預覽用的標籤＋sitemap（冪等，可以一直重跑）
//
// 1. 每一頁 <head> 裡插一段 <!-- seo:start --> … <!-- seo:end -->：
//    description、canonical、Open Graph（LINE／Facebook／Threads 預覽卡）、Twitter card。
//    描述的來源依序是：頁面自己手寫的 <meta name="description">（保留不動）→ .page-subtitle
//    → 首頁 log 卡片的 .lesson-summary → <title>。
// 2. 產生 sitemap.xml，lastmod 取該檔最後一次 commit 的日期。
//
// 網址一律用 Cloudflare Pages 的正式格式：去掉 .html，index.html 是 /。
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://nihongo.chialin.me';
const SITE_NAME = '日本語學習日誌';
const OG_IMAGE = `${SITE}/images/og.png`;
// 單字記憶法頁有自己的預覽圖（scripts/build-og.mjs 產生），其他頁共用 images/og.png
const ogImageOf = (p) => {
  const own = p.match(/^kioku\/(.+)\.html$/) && `images/og/kioku/${p.slice(6, -5)}.jpg`;
  return own && existsSync(join(ROOT, own)) ? `${SITE}/${own}` : OG_IMAGE;
};
const SKIP = new Set(['404.html', 'lessons/_skeleton.html']);

const list = (dir) =>
  existsSync(join(ROOT, dir))
    ? readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.html')).map((f) => (dir === '.' ? f : `${dir}/${f}`))
    : [];
const pages = [...list('.'), ...list('lessons'), ...list('readings'), ...list('kioku')].filter((p) => !SKIP.has(p)).sort();

const decode = (s) =>
  s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
   .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const toText = (html) =>
  decode(html.replace(/<rt>[\s\S]*?<\/rt>/g, '').replace(/<rp>[\s\S]*?<\/rp>/g, '').replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ').trim();
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clip = (s, n = 150) => ([...s].length > n ? [...s].slice(0, n - 1).join('') + '…' : s);
// 同一課的印刷／Supernote 版（xxx-a5.html）：canonical 指回正式那一課，也不進 sitemap
const printOf = (p) => {
  const base = p.replace(/-a5\.html$/, '.html');
  return base !== p && existsSync(join(ROOT, base)) ? base : null;
};
const urlOf = (p) => (p === 'index.html' ? `${SITE}/` : `${SITE}/${p.replace(/\.html$/, '')}`);

// 首頁 log 卡片的摘要，當作沒有副標的課的退路
const indexHtml = readFileSync(join(ROOT, 'index.html'), 'utf8');
const summaries = new Map();
for (const m of indexHtml.matchAll(/<a class="lesson-link[^"]*" href="([^"]+)"[\s\S]*?<div class="lesson-summary">([\s\S]*?)<\/div>/g)) {
  summaries.set(m[1], toText(m[2]));
}

// 結構化資料（JSON-LD）：首頁宣告網站名稱；課程頁和單字記憶法頁標成文章，附麵包屑（網站 › 哪本書 › 這一頁）。
// 只放不會每次 build 都變的資料（日期取檔名，不取 git 時間），免得每次 commit 後頁面又跟著改。
const bookData = (() => {
  try {
    const js = readFileSync(join(ROOT, 'js/book-data.js'), 'utf8');
    return JSON.parse(js.slice(js.indexOf('{'), js.lastIndexOf('}') + 1));
  } catch { return {}; }
})();
const crumb = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(item ? { item } : {}) })),
});
const jsonLd = (p, { title, desc, url }) => {
  const site = { '@type': 'WebSite', name: SITE_NAME, alternateName: '日本語学習日誌', url: `${SITE}/`, inLanguage: 'zh-Hant' };
  if (p === 'index.html') return { '@context': 'https://schema.org', ...site };
  const book = bookData[p];
  const isKioku = p.startsWith('kioku/');
  if (!p.startsWith('lessons/') && !isKioku) return null;
  const date = p.match(/(\d{4}-\d{2}-\d{2})/)?.[1];
  const article = {
    '@type': 'Article',
    headline: [...title].length > 110 ? [...title].slice(0, 109).join('') + '…' : title,
    description: desc,
    image: ogImageOf(p),
    url,
    inLanguage: 'zh-Hant',
    ...(date ? { datePublished: date } : {}),
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${SITE}/` },
  };
  const trail = [[SITE_NAME, `${SITE}/`]];
  if (isKioku) trail.push(['日語單字記憶法', `${SITE}/kioku`]);
  else if (book) trail.push([book.book, urlOf(book.bookHref)]);
  trail.push([title.split(/\s*[—｜：]\s*/)[0] || title]);
  return { '@context': 'https://schema.org', '@graph': [article, crumb(trail)] };
};
const ldScript = (obj) => obj
  ? [`<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`]
  : [];

const BLOCK_RE = /[ \t]*<!-- seo:start[\s\S]*?<!-- seo:end -->\n?/;
const warnings = [];
let changed = 0;

for (const p of pages) {
  const file = join(ROOT, p);
  const html = readFileSync(file, 'utf8');
  const bare = html.replace(BLOCK_RE, '');

  const title = toText(bare.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
  const handDesc = bare.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const subtitle = bare.match(/<p class="page-subtitle"[^>]*>([\s\S]*?)<\/p>/)?.[1];
  let desc = handDesc ? decode(handDesc) : subtitle ? toText(subtitle) : summaries.get(p) || title;
  const main = printOf(p);
  if (main && !handDesc && !subtitle) desc = summaries.get(main) || title;
  else if (!handDesc && !subtitle && !summaries.get(p)) warnings.push(`${p}：沒有副標也沒有摘要，描述先用標題`);
  desc = clip(desc);

  const url = urlOf(main ?? p);
  const lines = [
    '<!-- seo:start（scripts/build-seo.mjs 產生，不要手改） -->',
    ...(handDesc ? [] : [`<meta name="description" content="${attr(desc)}">`]),
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:type" content="${p.startsWith('lessons/') || p.startsWith('readings/') || p.startsWith('kioku/') ? 'article' : 'website'}">`,
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    '<meta property="og:locale" content="zh_TW">',
    `<meta property="og:title" content="${attr(title)}">`,
    `<meta property="og:description" content="${attr(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${ogImageOf(p)}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">',
    ...ldScript(main ? null : jsonLd(p, { title, desc, url })),
    '<!-- seo:end -->',
  ];
  const block = lines.join('\n') + '\n';

  // 插在 favicon 那行後面；沒有 favicon 就插在 </title> 後面
  let out;
  const anchor = bare.match(/<link rel="icon"[^>]*>\n/) ?? bare.match(/<\/title>\n/);
  if (!anchor) { warnings.push(`${p}：找不到 <title>，跳過`); continue; }
  const at = anchor.index + anchor[0].length;
  out = bare.slice(0, at) + block + bare.slice(at);

  if (out !== html) { writeFileSync(file, out); changed++; }
}

// sitemap.xml
const lastmod = (p) => {
  try {
    const d = execFileSync('git', ['log', '-1', '--format=%cs', '--', p], { cwd: ROOT, encoding: 'utf8' }).trim();
    return d || new Date().toISOString().slice(0, 10);
  } catch { return new Date().toISOString().slice(0, 10); }
};
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<!-- scripts/build-seo.mjs 產生，不要手改 -->',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.filter((p) => !printOf(p)).map((p) => `  <url><loc>${urlOf(p)}</loc><lastmod>${lastmod(p)}</lastmod></url>`),
  '</urlset>',
  '',
].join('\n');
writeFileSync(join(ROOT, 'sitemap.xml'), sitemap);

console.log(`build-seo: ${pages.length} 頁，更新 ${changed} 頁，sitemap.xml 已寫入`);
for (const w of warnings) console.warn(`  ⚠️ ${w}`);
