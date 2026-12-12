#!/usr/bin/env node
// scripts/classify-kinds.mjs
// 替課程頁上「沒有詞性、也還沒有 data-kind」的卡猜一個種類：sentence（完整句子）／phrase（片語）／word（單字或單一個字的變化）。
// 用 Sudachi 斷詞看句尾：句尾是 です・ます・た・だ・ない、動詞或形容詞的終止形、か・ね・よ，就是句子；
// 句尾是名詞或助詞的是片語；只有一個實詞的是單字。分不清的標 unsure，交給人看。
// 規則見 docs/adr/0002（每張卡標 data-kind）。
//
//   node scripts/classify-kinds.mjs [--out 路徑.json]   只輸出分類結果，不改任何頁面
//
// 需要 uv（uvx 會自動抓 sudachipy＋sudachidict_core）。

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { extractFromHtml } from './lib/vocab-scan.mjs';

const CONTENT = /^(名詞|代名詞|動詞|形容詞|形状詞|副詞|連体詞)/;

export function classify(text, tokens) {
  if (/[。？！?!]$/.test(text)) return { kind: 'sentence', why: '句號結尾' };
  const t = tokens.filter((x) => !/^(補助記号|空白)/.test(x.pos));
  if (!t.length) return { kind: 'unsure', why: '斷不出詞' };
  const content = t.filter((x) => CONTENT.test(x.pos) && !/非自立/.test(x.pos));
  const last = t[t.length - 1];
  const prev = t[t.length - 2];
  const polite = t.some((x) => /^助動詞/.test(x.pos) && /^(です|でし|ます|まし|ませ)/.test(x.surface));
  const hasCase = t.some((x) => /^助詞,(格助詞|係助詞|副助詞)/.test(x.pos));
  const question = last.surface === 'か' && /^助詞,(終助詞|副助詞)/.test(last.pos) && t.length >= 3;
  const endsPredicate =
    /^助動詞/.test(last.pos) && !/連体形|連用形/.test(last.form) ||
    /^(動詞|形容詞)/.test(last.pos) && /終止形|命令形/.test(last.form) ||
    /^形状詞/.test(last.pos) && prev && /^助詞,(格助詞|係助詞)/.test(prev.pos) ||
    question || /^助詞,終助詞/.test(last.pos) && ['よ', 'ね', 'わ'].includes(last.surface) && polite;
  if (content.length <= 1) {
    // 只有一個實詞：待って、書いた 這種單獨的變化算單字；有 です・ます、命令、疑問或助詞的算句子
    if (endsPredicate && (polite || hasCase || question || /命令形/.test(last.form))) return { kind: 'sentence', why: '短句（只有一個實詞）' };
    return { kind: 'word', why: content.length ? '只有一個實詞' : '沒有實詞' };
  }
  if (endsPredicate) return { kind: 'sentence', why: '句尾是述語' };
  if (/^(名詞|代名詞)/.test(last.pos)) return { kind: 'phrase', why: '句尾是名詞' };
  if (/^助詞,(格助詞|係助詞|副助詞|並立助詞)/.test(last.pos)) return { kind: 'phrase', why: '句尾是助詞' };
  if (/^(動詞|形容詞|助動詞)/.test(last.pos) && /連体形/.test(last.form)) return { kind: 'phrase', why: '句尾是連體形' };
  return { kind: 'unsure', why: `句尾是 ${last.surface}（${last.pos.split(',')[0]}${last.form && last.form !== '*' ? '・' + last.form : ''}）` };
}

function tokenize(texts) {
  const out = execFileSync('uvx', ['-q', '--from', 'sudachipy', '--with', 'sudachidict_core', 'sudachipy', '-a'],
    { input: texts.map((s) => s.replace(/\s+/g, ' ')).join('\n') + '\n', encoding: 'utf8', maxBuffer: 64 << 20 });
  const res = []; let cur = [];
  for (const line of out.split('\n')) {
    if (line === 'EOS') { res.push(cur); cur = []; continue; }
    if (!line) continue;
    const [surface, pos] = line.split('\t');
    const p = pos.split(',');
    cur.push({ surface, pos, form: p[5] || '' });
  }
  return res;
}

if (process.argv[1] && process.argv[1].endsWith('classify-kinds.mjs')) {
  const outPath = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : null;
  const cards = [];
  for (const n of (await readdir('lessons')).filter((n) => n.endsWith('.html') && !n.startsWith('_')).sort()) {
    const html = await readFile(`lessons/${n}`, 'utf8');
    for (const e of extractFromHtml(html)) if (!e.hasPos && !e.form) cards.push({ file: n, text: e.text, kana: e.kana, meaning: e.meaning });
  }
  // 改錯題的 data-text 只有正解；斷詞用 data-text
  const toks = tokenize(cards.map((c) => c.text));
  const rows = cards.map((c, i) => ({ ...c, ...classify(c.text, toks[i] || []) }));
  const count = {};
  for (const r of rows) count[r.kind] = (count[r.kind] || 0) + 1;
  console.log(`共 ${rows.length} 張卡：` + Object.entries(count).map(([k, n]) => `${k} ${n}`).join('、'));
  if (outPath) await writeFile(outPath, JSON.stringify(rows, null, 1));
}
