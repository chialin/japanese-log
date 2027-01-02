#!/usr/bin/env node
// scripts/build-vocab.mjs
// 掃課程頁單字卡 → js/vocab-data.js（vocab.html 用）＋ data/vocab.json（複習題庫 fukushuu 用）。
// tag 來自 data/vocab-tags.json（沒登記的字會列警告）；
// JS 生成卡片的頁面（數字、日にち）登記在 data/vocab-extra.json。
// 文法標籤 grammar：文法書 grammar.html 收錄的課裡，沒有詞性（.word-pos）的卡＝例句或變化練習，
// 自動標上那一課的檔名（去掉 .html）；有詞性的是那一課順便教的新字，不貼。
// 卡片上有 data-grammar 就改用它（補標其他課的句子、或修正自動標錯的）。規則見複習 repo 的 docs/adr/0001。
// form：sentence（完整句子，複習出成作文題）／phrase（片語）／word（單字）。有詞性的卡是 word，
// 其他卡看 data-kind；兩個都沒有的列警告（新課要補，見 docs/adr/0002）。
// 用法：寫完新課程後 `node scripts/build-vocab.mjs`，產物一起 commit。

import { readFile, writeFile } from 'node:fs/promises';
import { scanLessons } from './lib/vocab-scan.mjs';
import { readYomi } from './lib/yomi.mjs';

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

export function formFor(rec) {
  if (rec.form) return rec.form;
  if (rec.hasPos) return 'word';
  return /[。？！?!]$/.test(rec.text) ? 'sentence' : 'word';
}

export function mergeWords(records, grammarSlugs = new Set()) {
  const map = new Map();
  for (const { lesson, grammar: _g, hasPos, form, ...e } of records) {
    const key = e.text + '|' + e.kana;
    if (!map.has(key)) map.set(key, { ...e, form: formFor({ text: e.text, hasPos, form }), lessons: [], grammar: [] });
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
  const noForm = [...new Set(records.filter((r) => r.lesson && !r.hasPos && !r.form).map((r) => `${r.text}（${r.lesson.href.replace('lessons/', '')}）`))];
  const badGrammar = [...new Set(records.flatMap((r) => r.grammar || []).filter((g) => !grammarSlugs.has(g)))];

  const tagMap = await readJson('data/vocab-tags.json', {});
  const untagged = [], yomi = readYomi();
  for (const w of words) {
    if (yomi.has(w.text)) w.say = yomi.get(w.text);   // 唸的時候改用假名（複習 app 用）；text 是進度的編號，不能改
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
  const fc = {}; for (const w of words) fc[w.form] = (fc[w.form] || 0) + 1;
  console.log(`📝 句子 ${fc.sentence || 0}／片語 ${fc.phrase || 0}／單字 ${fc.word || 0}`);
  if (noForm.length) {
    console.log(`⚠️  ${noForm.length} 張卡沒有詞性也沒有 data-kind（句子加 data-kind="sentence"、片語 "phrase"、單字補 .word-pos）：`);
    console.log('   ' + noForm.join('、'));
  }
  if (badGrammar.length) {
    console.log(`⚠️  data-grammar 寫了文法書裡沒有的課（檔名去掉 .html，要先收進 grammar.html）：${badGrammar.join('、')}`);
  }
  if (untagged.length) {
    console.log(`⚠️  ${untagged.length} 個字還沒有 tag（補進 data/vocab-tags.json 後重跑）：`);
    console.log('   ' + untagged.join('、'));
  }
}
