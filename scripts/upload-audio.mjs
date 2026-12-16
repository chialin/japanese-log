#!/usr/bin/env node
// scripts/upload-audio.mjs
//
// 把本機快取 audio/*.mp3 上傳到 Cloudflare R2（bucket nihongo-audio，資料夾 mayu/），
// 線上網址是 https://audio.nihongo.chialin.me/mayu/<hash>.mp3（js/tts.js 讀這裡）。
// 設計見 docs/superpowers/specs/2026-12-15-audio-azure-r2-design.md
//
// 前置：npx wrangler login（一次就好）
//
// 用法：
//   node scripts/upload-audio.mjs            # 只傳還沒傳過的（記在 .cache/audio-uploaded.txt）
//   node scripts/upload-audio.mjs --all      # 全部重傳（例如整批重生之後）
//   node scripts/upload-audio.mjs --prefix nanami   # 換聲音時換資料夾（tts.js 的 AUDIO_BASE 也要跟著換）

import { readFile, writeFile, readdir, mkdir, appendFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';

const args = process.argv.slice(2);
const argAfter = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const BUCKET = 'nihongo-audio';
const PREFIX = argAfter('--prefix') || 'mayu';
const ALL = args.includes('--all');
const CONCURRENCY = 6;
const DIR = 'audio';
const LOG = `.cache/audio-uploaded-${PREFIX}.txt`;

await mkdir('.cache', { recursive: true });
const done = new Set(ALL ? [] : (await readFile(LOG, 'utf8').catch(() => '')).split('\n').filter(Boolean));
if (ALL) await writeFile(LOG, '');
const files = (await readdir(DIR)).filter((f) => /^[0-9a-f]{16}\.mp3$/.test(f) && !done.has(f)).sort();
console.log(`☁️  要上傳 ${files.length} 個檔到 r2://${BUCKET}/${PREFIX}/`);

function put(file) {
  return new Promise((resolve) => {
    const p = spawn('npx', ['--yes', 'wrangler', 'r2', 'object', 'put', `${BUCKET}/${PREFIX}/${file}`,
      '--file', path.join(DIR, file), '--remote',
      '--content-type', 'audio/mpeg',
      '--cache-control', 'public, max-age=31536000, immutable'], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => { err += d; });
    p.on('exit', (code) => resolve(code === 0 ? null : err.trim().split('\n').slice(-2).join(' ')));
  });
}

let ok = 0, failed = 0, next = 0;
async function worker() {
  while (next < files.length) {
    const f = files[next++];
    const err = await put(f);
    if (err) { failed++; console.log(`✗ ${f} ${err}`); }
    else { ok++; await appendFile(LOG, f + '\n'); }
    if ((ok + failed) % 100 === 0) console.log(`  ${ok + failed}/${files.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`\n完成。上傳: ${ok}, 失敗: ${failed}`);
if (failed) process.exit(1);
