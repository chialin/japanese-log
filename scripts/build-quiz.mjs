#!/usr/bin/env node
// scripts/build-quiz.mjs
// 掃課程頁最後的小測驗 → data/quiz.json，複習 app（nihongo-fukushuu）拿來出「課程小測驗」。產物，不要手改，改課程頁再重跑。
// 每題：id（課程檔名#第幾題）、lesson（第幾課，對到 lessons）、ask（段落標題寫的做法，例：把下面的動詞變成て形）、
//   q 題目、a 解答（一行一格）、write（答案是一句日文、讀音也確定的才有，app 會自動判對錯；沒有的自己對答案）。
// id 用題號，所以已經上線的課不要調換小測驗的順序，新題加在最後面，不然作答紀錄會對到別題。
// 用法：node scripts/build-quiz.mjs（build-all.sh 會跑，排在 build-vocab 後面）。--check 列出判斷結果給人看，不寫檔。
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { extractQuiz, text } from './lib/quiz-scan.mjs';
import { writable } from './lib/quiz-read.mjs';
import { kataToHira, readingVariants } from './lib/kanji-align.mjs';
import { titleOf } from './lib/vocab-scan.mjs';

// 漢字的讀法：單字卡上標過的，加上漢字字典的單字讀音
export function readingsOf(words, kanji = {}) {
  const dict = new Map(), add = (k, r) => dict.set(k, (dict.get(k) || new Set()).add(r));
  for (const w of words) {
    const rs = [...w.ja.matchAll(/<ruby>([\s\S]*?)<\/ruby>/g)];
    for (const [i, m] of rs.entries()) {
      const pairs = [...m[1].matchAll(/([^<]+)<rt>([^<]*)<\/rt>/g)];
      for (const [, k, r] of pairs) add(k, r);
      if (pairs.length > 1) add(pairs.map((p) => p[1]).join(''), pairs.map((p) => p[2]).join(''));
      const n = rs[i + 1]; if (n && n.index === m.index + m[0].length) { const p2 = [...n[1].matchAll(/([^<]+)<rt>([^<]*)<\/rt>/g)]; add([...pairs, ...p2].map((p) => p[1]).join(''), [...pairs, ...p2].map((p) => p[2]).join('')); }
    }
  }
  for (const [k, { on = [], kun = [] }] of Object.entries(kanji)) for (const r of [...on, ...kun]) {
    const stem = kataToHira(r).replace(/^-|-$/g, '').split('.')[0];
    if (stem) for (const v of readingVariants(stem)) add(k, v);
  }
  return dict;
}
// 「七、換你自己做做看」「五題」「依提示寫出日文」沒有說要做什麼，不用帶去複習
// 舊課有幾題對不起來或看不懂，已經看過，不用每次都提醒；這天以後的課有問題才列出來
const WARN_FROM = '2026-12-25';
const askOf = (head) => { const s = head.replace(/^\p{Extended_Pictographic}️?\s*/u, ''); return /Self-Quiz|小測驗|^.題$|試試|依提示|回答看看|變變看|翻譯|翻成|說說看$|^用日文/.test(s) ? '' : s; };

export function quizOf(pages, dict) {
  const lessons = [], items = [], warn = [];
  const tell = (name, s) => { if (name >= WARN_FROM) warn.push(name + s); };
  for (const { name, html } of pages) {
    const r = extractQuiz(html), slug = name.replace(/\.html$/, '');
    r.skipped.forEach((s) => tell(name, `：${s}`));
    if (!r.items.length) continue;
    lessons.push({ date: name.slice(0, 10), href: `lessons/${name}`, title: titleOf(html) });
    r.items.forEach((x, i) => {
      if (!x.q.length || !x.a.length) { tell(name, `：第 ${i + 1} 題是空的`); return; }
      if (/^這[兩三四]句/.test(text(x.q[0]))) return;   // 說的是課文裡的句子，離開那一頁就看不懂
      const w = writable(x.q, x.a, dict), ask = askOf(x.head);
      if (w) { if (!w.sure) tell(name, `#${i + 1}：讀音請看一下 ${w.ja.replace(/<\/?ruby>/g, '').replace(/<rt>/g, '[').replace(/<\/rt>/g, ']')}`); delete w.sure; }
      // 「把第 1 題改成 あります 版」：複習時題目分開出，把第 1 題一起帶著
      const no = +x.q.map(text).join('').match(/第 ?(\d+) ?題/)?.[1], refs = no && r.items[no - 1] ? [`第 ${no} 題：${r.items[no - 1].q.join(' ')} → ${r.items[no - 1].a[0]}`] : [];
      items.push({ id: `${slug}#${i + 1}`, lesson: lessons.length - 1, ...(ask ? { ask } : {}), q: [...refs, ...x.q], a: x.a, ...(w ? { write: w } : {}) });
    });
  }
  return { lessons, items, warn };
}

if (process.argv[1]?.endsWith('build-quiz.mjs')) {
  const { words } = JSON.parse(await readFile('data/vocab.json', 'utf8'));
  const names = (await readdir('lessons')).filter((n) => /^\d{4}-\d\d-\d\d-.*\.html$/.test(n) && !/-a5\.html$/.test(n)).sort();
  const pages = await Promise.all(names.map(async (name) => ({ name, html: await readFile(`lessons/${name}`, 'utf8') })));
  const { lessons, items, warn } = quizOf(pages, readingsOf(words, JSON.parse(await readFile('data/kanji-readings.json', 'utf8'))));
  if (process.argv.includes('--check')) {
    for (const x of items) console.log(`${x.id} [${x.ask || ''}] ${x.q.map(text).join(' / ')} || ${x.write ? '自動：' + x.write.ja.replace(/<\/?ruby>/g, '').replace(/<rt>/g, '[').replace(/<\/rt>/g, ']') + (x.write.also ? ' 也可以：' + x.write.also.join('、') : '') + (x.write.note ? ' 說明：' + x.write.note.map(text).join(' / ') : '') : '自己對：' + x.a.map(text).join(' / ')}`);
  } else await writeFile('data/quiz.json', JSON.stringify({ lessons, items }, null, 1) + '\n', 'utf8');
  console.log(`✅ 課程小測驗 ${items.length} 題（${lessons.length} 課），${items.filter((x) => x.write).length} 題可以自動判對錯`);
  if (warn.length) console.log(`⚠️  ${warn.length} 個地方要看一下：\n   ${warn.join('\n   ')}`);
}
