#!/usr/bin/env node
// scripts/build-vocab.mjs
// 掃課程頁單字卡 → js/vocab-data.js（vocab.html 用）＋ data/vocab.json（複習題庫 fukushuu 用）。
// tag 來自 data/vocab-tags.json（沒登記的字會列警告）；
// JS 生成卡片的頁面（數字、日にち）登記在 data/vocab-extra.json。
// 文法標籤 grammar：文法書 grammar.html 收錄的課裡，沒有詞性（.word-pos）的卡＝例句或變化練習，
// 自動標上那一課的檔名（去掉 .html）；有詞性的是那一課順便教的新字，不貼。
// 卡片上有 data-grammar 就改用它（補標其他課的句子、或修正自動標錯的）。規則見 docs/adr/0001。
// 用法：寫完新課程後 `node scripts/build-vocab.mjs`，產物一起 commit。

import { readFile, writeFile } from 'node:fs/promises';
import { scanLessons } from './lib/vocab-scan.mjs';

export const slugOf = (href) => href.replace(/^.*\//, '').replace(/\.html$/, '');

// 一筆紀錄的文法標籤：手動 data-grammar 優先，否則文法課裡沒有詞性的卡就標那一課
export function grammarFor(rec, grammarSlugs) {
  if (rec.grammar) return rec.grammar;
  const slug = rec.lesson && slugOf(rec.lesson.href);
  return !rec.hasPos && slug && grammarSlugs.has(slug) ? [slug] : [];
}

// 文法書收錄的課（grammar.html 裡每個 book-part 的 lessons/ 連結）
export function grammarLessonSlugs(html) {
  const out = new Set();
  for (const sec of html.matchAll(/<section class="book-part"[\s\S]*?<\/section>/g)) {
    for (const m of sec[0].matchAll(/href="lessons\/([^"]+)\.html"/g)) out.add(m[1]);
  }
  return out;
}

export function mergeWords(records, grammarSlugs = new Set()) {
  const map = new Map();
  for (const { lesson, grammar: _g, hasPos, ...e } of records) {
    const key = e.text + '|' + e.kana;
    if (!map.has(key)) map.set(key, { ...e, lessons: [], grammar: [] });
    const w = map.get(key);
    w.lessons.push(lesson);
    for (const g of grammarFor({ ...e, grammar: _g, hasPos, lesson }, grammarSlugs)) if (!w.grammar.includes(g)) w.grammar.push(g);
  }
  const words = [...map.values()];
  for (const w of words) {
    // 去重：對每個 word 的 lessons 以 date+'|'+href 去重
    const seen = new Set();
    w.lessons = w.lessons.filter(lesson => {
      const dedup = lesson.date + '|' + lesson.href;
      if (seen.has(dedup)) return false;
      seen.add(dedup);
      return true;
    });
    w.lessons.sort((a, b) => a.date.localeCompare(b.date));
    if (!w.grammar.length) delete w.grammar;
  }
  words.sort((a, b) => b.lessons[0].date.localeCompare(a.lessons[0].date));
  return words;
}

async function readJson(path, fallback) {
  try { return JSON.parse(await readFile(path, 'utf8')); } catch { return fallback; }
}

// 直接執行才跑（讓測試 import mergeWords 時不動檔案）
if (process.argv[1] && process.argv[1].endsWith('build-vocab.mjs')) {
  const records = await scanLessons();
  const extra = await readJson('data/vocab-extra.json', []);
  const grammarSlugs = grammarLessonSlugs(await readFile('grammar.html', 'utf8'));
  const words = mergeWords([...records, ...extra], grammarSlugs);
  const badGrammar = [...new Set(records.flatMap((r) => r.grammar || []).filter((g) => !grammarSlugs.has(g)))];

  const tagMap = await readJson('data/vocab-tags.json', {});
  const untagged = [];
  for (const w of words) {
    w.tags = tagMap[w.text] ?? (w.kind === 'phrase' ? ['問候・句型'] : []);
    if (!w.tags.length) untagged.push(w.text);
  }

  const generated = new Date().toISOString().slice(0, 10);
  await writeFile(
    'js/vocab-data.js',
    '// 由 scripts/build-vocab.mjs 產生，請勿手動編輯\n' +
      'window.VOCAB_DATA = ' + JSON.stringify(words) + ';\n' +
      'window.VOCAB_META = ' + JSON.stringify({ generated }) + ';\n',
    'utf8'
  );
  await writeFile('data/vocab.json',
    JSON.stringify({ generated, words }, null, 1), 'utf8');

  const months = new Set(words.map((w) => w.lessons[0].date.slice(0, 7)));
  console.log(`✅ ${words.length} 筆（word ${words.filter((w) => w.kind === 'word').length}` +
    ` / phrase ${words.filter((w) => w.kind === 'phrase').length}），跨 ${months.size} 個月`);
  const tagged = words.filter((w) => w.grammar);
  console.log(`📚 ${tagged.length} 題有文法標籤，涵蓋 ${new Set(tagged.flatMap((w) => w.grammar)).size} 篇文法課`);
  if (badGrammar.length) {
    console.log(`⚠️  data-grammar 寫了文法書裡沒有的課（檔名去掉 .html，要先收進 grammar.html）：${badGrammar.join('、')}`);
  }
  if (untagged.length) {
    console.log(`⚠️  ${untagged.length} 個字還沒有 tag（補進 data/vocab-tags.json 後重跑）：`);
    console.log('   ' + untagged.join('、'));
  }
}
