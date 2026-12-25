#!/usr/bin/env node
// scripts/check-vocab.mjs
// 確認 data/vocab.json 格式正確，有錯就列出來並以失敗結束。
// build-all.sh、GitHub Actions（push、PR、同步複習題庫之前）都會跑。
// 用法：node scripts/check-vocab.mjs

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkVocab } from './lib/vocab-check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let data;
try { data = JSON.parse(readFileSync(path.join(ROOT, 'data/vocab.json'), 'utf8')); } catch (e) {
  console.error(`❌ data/vocab.json 讀不出來：${e.message}`);
  process.exit(1);
}
const errors = checkVocab(data, { lessonExists: (href) => existsSync(path.join(ROOT, href)) });
if (errors.length) {
  console.error(`❌ data/vocab.json 有 ${errors.length} 個問題，改課程頁再重跑 build-all.sh：`);
  for (const e of errors) console.error('   ' + e);
  process.exit(1);
}
console.log(`✅ 題庫格式檢查通過（${data.words.length} 筆）`);
