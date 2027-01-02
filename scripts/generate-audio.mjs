#!/usr/bin/env node
// scripts/generate-audio.mjs
//
// 掃所有 lesson / reading HTML 的 data-text=""，丟給 VOICEVOX engine
// 批次生成 mp3，存到 audio/<sha256-16>.mp3。
//
// Pre-req:
//   1. 安裝 VOICEVOX (https://voicevox.hiroshiba.jp/) 並開啟 app（會自動啟動 engine on :50021）
//   2. 系統需有 ffmpeg（brew install ffmpeg）
//
// 短字（2-4 字無空格）句尾補「。」並降 intonation，避免 TTS 抑揚過頭。
// 含漢字的短字會另外比對「加。前後」VOICEVOX 判讀的讀音，不一樣就在最後列警告
// （例：登って。→ とおって、買って。→ かいって）；看到警告就把 data-text 改成假名再重生。
// 單字／句子維持一般合成。全部用兩段式峰值正規化拉到 -1.5 dBFS（不經限幅器，不破音）。
// （孤立單音不再餵進來——所有頁面已移除單音 data-text，故無單音特殊處理。）
//
// 2026-12-15 起預設用 Azure（ja-JP-MayuNeural），音檔放 Cloudflare R2，不進 git：
//   audio/ 只是本機快取（.gitignore），生完跑 node scripts/upload-audio.mjs 上傳。
//   Azure 金鑰：~/.config/nihongo/azure-tts.env（舊位置 local/azure-tts.env 也可以）的 AZURE_KEY_REF（1Password 位置）＋ AZURE_REGION，用 op read 取。
//   免費方案有每分鐘請求上限，一次一句、句間隔 3.2 秒，429 會等待重試。
//   設計見 docs/superpowers/specs/2026-12-15-audio-azure-r2-design.md
//
// 指定重音的例外（2026-12-21 起）：data/accent-audio.json 列的 data-text 不交給 Azure，
//   改用 VOICEVOX 照 kana（AquesTalk 記法，' 標在重音那一拍後面）唸，給講重音的課用。
//   需要先開 VOICEVOX app。Azure 沒辦法指定日語重音，SSML phoneme 的標記實測沒有作用。
//
// 雲端模式（2026-12-31 起）：--cloud 給雲端的 Claude Code 用，不需要 1Password、wrangler。
//   合成和上傳都交給自己的發音服務（Cloudflare Worker，在複習 repo 的 mcp-azure-tts/），Azure 金鑰只存在那裡。
//   呼叫服務的通行碼存在雲端環境的 Network secrets，由代理在送出時補上，這支程式不讀也不帶任何金鑰。
//   已經有哪些音檔是問服務，不看本機的 audio/；生完直接上傳，不用再跑 upload-audio.mjs。
//
// 用法：
//   node scripts/generate-audio.mjs --cloud            # 雲端：生成並上傳線上還沒有的音檔
//   node scripts/generate-audio.mjs --cloud --dry-run  # 雲端：只列出缺哪些，不生成
//   node scripts/generate-audio.mjs --pull             # 把線上已有、本機沒有的音檔下載到 audio/（給 Mac 的複習 app）
//   node scripts/generate-audio.mjs                    # Azure Mayu（預設）
//   node scripts/generate-audio.mjs --voice ja-JP-NanamiNeural   # 換 Azure 聲音（R2 資料夾也要跟著換）
//   node scripts/generate-audio.mjs --engine voicevox  # 改用 VOICEVOX（預設角色 波音リツ, id=9）
//   node scripts/generate-audio.mjs --speaker 16       # 換角色（例：store-phrasebook 用九州そら 16）
//   node scripts/generate-audio.mjs --list-speakers    # 列出所有可選角色
//   node scripts/generate-audio.mjs --force            # 強制重新生成（即使 cache 已存在）
//   node scripts/generate-audio.mjs --from-json ../fukushuu/kaiwa --out ../fukushuu/kaiwa/audio
//       # 不掃 HTML，改讀資料夾裡每個 *.json 的 items[].text（有 audioText 就用 audioText），
//       # 輸出到 --out。給私人的複習 repo 的會話句子用，音檔不進公開的 audio/。

import { readFile, writeFile, mkdir, readdir, access, unlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import path from 'node:path';
import { homedir } from 'node:os';
import { readYomi } from './lib/yomi.mjs';

// 用 127.0.0.1 而非 localhost：Node fetch 會把 localhost 解析成 IPv6 ::1，
// 但 VOICEVOX engine 只監聽 IPv4，會導致連線失敗。
const ENGINE = 'http://127.0.0.1:50021';
const ROOT = process.cwd();

// ── arg parse ────────────────────────────
const args = process.argv.slice(2);
const argAfter = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : null; };
const FROM_JSON = argAfter('--from-json');
const AUDIO_DIR = argAfter('--out') || 'audio';
const force = args.includes('--force');
const listOnly = args.includes('--list-speakers');
const speakerIdx = args.indexOf('--speaker');
const SPEAKER = speakerIdx >= 0 ? parseInt(args[speakerIdx + 1], 10) : 9;
const SPEED = 1.0;
const ENGINE_NAME = argAfter('--engine') || 'azure';
const AZ_VOICE = argAfter('--voice') || 'ja-JP-MayuNeural';
const AZ_GAP_MS = 3200;
const CLOUD = args.includes('--cloud');
const DRY_RUN = args.includes('--dry-run');
const PULL = args.includes('--pull');
const PUBLIC_BASE = 'https://audio.nihongo.chialin.me/mayu/';
const SERVICE = (process.env.NIHONGO_AUDIO_SERVICE || 'https://nihongo-azure-tts-mcp.chialin-shr.workers.dev').replace(/\/$/, '');
if (CLOUD && ['--from-json', '--out', '--force', '--engine', '--voice', '--speaker', '--list-speakers', '--pull'].some((f) => args.includes(f))) {
  console.error('--cloud 只做網站的課程音檔，只能搭配 --dry-run'); process.exit(1);
}
if (DRY_RUN && !CLOUD) { console.error('--dry-run 只能搭配 --cloud'); process.exit(1); }
if (!['azure', 'voicevox'].includes(ENGINE_NAME)) { console.error('--engine 只能是 azure 或 voicevox'); process.exit(1); }

// ── Azure ────────────────────────────────
let AZ = null; // { key, region }，只放記憶體
// 設定檔的位置：先看 AZURE_TTS_ENV，再看 ~/.config/nihongo/，最後是舊位置 local/
async function findAzureEnv() {
  const files = [process.env.AZURE_TTS_ENV, path.join(homedir(), '.config/nihongo/azure-tts.env'), path.join(ROOT, 'local/azure-tts.env')].filter(Boolean);
  for (const f of files) if (await access(f).then(() => true, () => false)) return f;
  throw new Error(`找不到 azure-tts.env，找過：${files.join('、')}`);
}
async function azureInit() {
  const file = await findAzureEnv();
  const env = Object.fromEntries((await readFile(file, 'utf8'))
    .split('\n').map(l => l.match(/^\s*([A-Z_]+)\s*=\s*'?([^']*?)'?\s*$/)).filter(Boolean).map(m => [m[1], m[2]]));
  if (!/^[a-z0-9]+$/.test(env.AZURE_REGION || '')) throw new Error('azure-tts.env 的 AZURE_REGION 不對');
  const key = execFileSync('op', ['read', env.AZURE_KEY_REF], { encoding: 'utf8' }).trim();
  if (!key) throw new Error('1Password 沒有拿到 Azure 金鑰');
  AZ = { key, region: env.AZURE_REGION };
  console.log(`✅ Azure ${AZ.region} / ${AZ_VOICE}`);
}

const xmlEscape = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let azLast = 0;

async function synthesizeAzure(text) {
  if (!AZ) await azureInit();
  const ssml = `<speak version='1.0' xml:lang='ja-JP'><voice name='${AZ_VOICE}'>${xmlEscape(text)}</voice></speak>`;
  for (let attempt = 1; ; attempt++) {
    const wait = azLast + AZ_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    azLast = Date.now();
    const res = await fetch(`https://${AZ.region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': AZ.key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm',
        'User-Agent': 'japanese-log-generate-audio',
      },
      body: ssml,
    });
    if (res.ok) return { wav: Buffer.from(await res.arrayBuffer()), warning: null };
    if ((res.status === 429 || res.status >= 500) && attempt < 6) {
      const ra = parseInt(res.headers.get('retry-after') || '', 10);
      await sleep((Number.isFinite(ra) ? ra : 10 * attempt) * 1000);
      continue;
    }
    throw new Error(`Azure ${res.status}`);
  }
}

// ── 雲端模式：發音服務 ─────────────────────
// Node 的 fetch 要設 NODE_USE_ENV_PROXY=1 才會走代理，通行碼是代理補上的；沒設就帶著它重開自己。
if (CLOUD && process.env.HTTPS_PROXY && process.env.NODE_USE_ENV_PROXY !== '1') {
  const r = spawnSync(process.execPath, process.argv.slice(1), { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}

async function service(method, route, body) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(SERVICE + route, { method, body });
    if (res.status === 429 && attempt < 6) {
      const ra = parseInt(res.headers.get('retry-after') || '', 10);
      await sleep((Number.isFinite(ra) ? ra : 10 * attempt) * 1000);
      continue;
    }
    return res;
  }
}

async function serviceError(res) {
  const { error, code } = await res.json().catch(() => ({}));
  const e = new Error(`發音服務 ${res.status}${error ? '：' + error : ''}`);
  // 只看代碼，不比對訊息文字，訊息怎麼改、用什麼語言都沒關係。舊版服務沒有代碼，它的 403 只代表額度用完
  e.dailyLimit = code ? code === 'daily_limit' : res.status === 403 && Boolean(error);
  return e;
}

async function listOnline() {
  let res;
  try { res = await service('GET', '/audio/list'); }
  catch (e) { throw new Error(`連不到發音服務 ${SERVICE}（${e.cause?.message || e.message}）。確認雲端環境的 Network secrets 有加這個網域`); }
  if (res.status === 404) throw new Error('發音服務不認得通行碼，或還沒部署新版。設定步驟見複習 repo 的 machi/README.md');
  if (!res.ok) throw await serviceError(res);
  return new Set((await res.json()).files);
}

async function synthesizeCloud(text) {
  const wait = azLast + AZ_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  azLast = Date.now();
  const res = await service('POST', '/audio/speak', JSON.stringify({ text }));
  if (!res.ok) throw await serviceError(res);
  return { wav: Buffer.from(await res.arrayBuffer()), warning: null };
}

async function uploadCloud(filename, filepath) {
  const res = await service('PUT', `/audio/file/${filename}`, await readFile(filepath));
  if (!res.ok && res.status !== 409) throw await serviceError(res); // 409：線上已經有了
}

// ── --pull：下載線上已有的音檔 ─────────────
async function pullMissing(texts) {
  const names = [];
  for (const text of texts.keys()) {
    const f = hashText(text) + '.mp3';
    if (!(await access(path.join(AUDIO_DIR, f)).then(() => true, () => false))) names.push(f);
  }
  let ok = 0, missing = 0, failed = 0, next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < names.length) {
      const f = names[next++];
      try {
        const res = await fetch(PUBLIC_BASE + f);
        if (res.status === 404) { missing++; continue; }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await writeFile(path.join(AUDIO_DIR, f), Buffer.from(await res.arrayBuffer()));
        ok++;
      } catch (e) { failed++; console.log(`✗ ${f} ${e.message}`); }
    }
  }));
  console.log(`完成。下載: ${ok}, 線上也沒有: ${missing}, 失敗: ${failed}`);
  if (failed) process.exitCode = 1;
}

// ── 1. ping engine ───────────────────────
async function pingEngine() {
  try {
    const r = await fetch(`${ENGINE}/version`);
    const v = (await r.text()).replace(/"/g, '');
    console.log(`✅ VOICEVOX engine v${v} ok`);
  } catch {
    console.error('❌ VOICEVOX engine 連不到 (' + ENGINE + ')');
    console.error('   請先打開 VOICEVOX app（會自動啟動 engine），或手動跑 engine。');
    process.exit(1);
  }
}

// ── 2. list speakers (helper) ────────────
async function listSpeakers() {
  const r = await fetch(`${ENGINE}/speakers`);
  const speakers = await r.json();
  console.log('\n可用角色：\n');
  for (const sp of speakers) {
    console.log(`  ${sp.name}`);
    for (const st of sp.styles) {
      console.log(`    ├ id=${String(st.id).padStart(3)} ${st.name}`);
    }
  }
  console.log('\n用 --speaker <id> 指定，例如：node scripts/generate-audio.mjs --speaker 16');
}

// ── 3. 掃 HTML 收集 data-text ────────────
async function collectTexts() {
  if (FROM_JSON) return collectJsonTexts(FROM_JSON);
  const dirs = ['lessons', 'readings', 'kioku'];
  const files = [];
  for (const dir of dirs) {
    try {
      const entries = await readdir(path.join(ROOT, dir));
      for (const e of entries) {
        if (e.endsWith('.html')) files.push(path.join(dir, e));
      }
    } catch {}
  }
  // 也掃根目錄的 my-name-katakana.html 之類
  const rootEntries = await readdir(ROOT);
  for (const e of rootEntries) {
    if (e.endsWith('.html') && e !== 'index.html') files.push(e);
  }

  const yomi = readYomi(); // 單獨唸會唸錯的漢字，改做假名的音檔
  const texts = new Map(); // text → list of files
  for (const file of files) {
    const html = await readFile(path.join(ROOT, file), 'utf8');
    const matches = html.matchAll(/data-text="([^"]+)"/g);
    for (const m of matches) {
      const raw = decodeHtmlEntities(m[1]), text = yomi.get(raw) ?? raw;
      if (!texts.has(text)) texts.set(text, []);
      texts.get(text).push(file);
    }
  }
  return texts;
}

async function collectJsonTexts(dir) {
  const texts = new Map();
  for (const e of (await readdir(path.join(ROOT, dir))).filter((n) => n.endsWith('.json')).sort()) {
    const file = path.join(dir, e);
    const data = JSON.parse(await readFile(path.join(ROOT, file), 'utf8'));
    for (const it of data.items || []) {
      const text = it.audioText || it.text;
      if (!text) continue;
      if (!texts.has(text)) texts.set(text, []);
      texts.get(text).push(file);
    }
  }
  return texts;
}

function decodeHtmlEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

// ── 4. hash → 檔名 ───────────────────────
function hashText(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16);
}

// ── 5. 單句生成 ──────────────────────────
async function audioQuery(text) {
  const res = await fetch(
    `${ENGINE}/audio_query?text=${encodeURIComponent(text)}&speaker=${SPEAKER}`,
    { method: 'POST' }
  );
  if (!res.ok) throw new Error(`audio_query failed: ${res.status}`);
  return res.json();
}

// audio_query 的 moras 串成片假名，給讀音比對用
function queryKana(query) {
  return query.accent_phrases.flatMap(p => p.moras.map(m => m.text)).join('');
}

const HAS_KANJI = /[\u4e00-\u9fff]/;

// 回傳 { wav, warning }；warning 只在「加。」改變了讀音時才有值
async function synthesize(text) {
  // 短字（≤4 字無空格）：句尾加「。」騙模型當完整句、降 intonation 避免抑揚過頭
  const isShort = text.length <= 4 && !text.includes(' ');
  const synthText = isShort ? text + '。' : text;

  // 一律 1x（2026-07-21）—— 原本依字長放慢（1字0.55／2字0.7／≤4字0.85），
  // 但實測放慢反而拖沓不自然，使用者選擇統一正常語速。
  const speedScale = SPEED;

  // step a: audio_query
  const query = await audioQuery(synthText);

  // 加了「。」可能讓 VOICEVOX 換一種漢字讀法，跟不加的比一次
  let warning = null;
  if (isShort && HAS_KANJI.test(text)) {
    const plain = queryKana(await audioQuery(text));
    const used = queryKana(query);
    if (plain !== used) warning = `不加「。」唸 ${plain}，加了唸 ${used}（音檔用的是後者）`;
  }
  query.speedScale = speedScale;
  // 給短字（1-2 個 kana）多一點頭尾空白，避免神經模型 render 太擠造成破音
  query.prePhonemeLength = 0.3;
  query.postPhonemeLength = 0.3;
  if (isShort) {
    query.intonationScale = 0.5;
  }

  // step b: synthesis (returns WAV binary)
  const synthRes = await fetch(`${ENGINE}/synthesis?speaker=${SPEAKER}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(query),
  });
  if (!synthRes.ok) throw new Error(`synthesis failed: ${synthRes.status}`);
  return { wav: Buffer.from(await synthRes.arrayBuffer()), warning };
}

// ── 5b. 指定重音（data/accent-audio.json）────
let ACCENT = new Map(), ACCENT_SPEAKER = 9, accentPinged = false;
try {
  const j = JSON.parse(await readFile(path.join(ROOT, 'data/accent-audio.json'), 'utf8'));
  ACCENT = new Map((j.items || []).map(it => [it.text, it.kana]));
  if (j.speaker) ACCENT_SPEAKER = j.speaker;
} catch {}

async function synthesizeAccent(text, kana) {
  if (!accentPinged) { await pingEngine(); accentPinged = true; }
  const post = async (url, body) => {
    const r = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { method: 'POST' });
    if (!r.ok) throw new Error(`VOICEVOX ${r.status} ${url.split('?')[0]}`);
    return r;
  };
  const q = await (await post(`${ENGINE}/audio_query?speaker=${ACCENT_SPEAKER}&text=${encodeURIComponent(text)}`)).json();
  q.accent_phrases = await (await post(`${ENGINE}/accent_phrases?speaker=${ACCENT_SPEAKER}&is_kana=true&text=${encodeURIComponent(kana)}`)).json();
  q.speedScale = SPEED;
  const res = await post(`${ENGINE}/synthesis?speaker=${ACCENT_SPEAKER}`, q);
  return { wav: Buffer.from(await res.arrayBuffer()), warning: null };
}

// ── 6. WAV → MP3：兩段式峰值正規化 ────────
// VOICEVOX 輸出 volumeScale=1.0（不在合成端放大，避免預先削波），
// 改在這裡量測真實峰值、補一個靜態增益拉到 -1.5 dBFS。
// 不經 loudnorm 的動態限幅器 → 不會擠壓失真（破音），短字與長句響度也一致。
const PEAK_TARGET_DB = -1.5;

function ffmpegRun(args, wavBuf) {
  return new Promise((resolve, reject) => {
    const ff = spawn('ffmpeg', args);
    let stderr = '';
    ff.stderr.on('data', d => { stderr += d.toString(); });
    ff.on('error', reject);
    ff.on('exit', code => {
      if (code === 0) resolve(stderr);
      else reject(new Error(`ffmpeg exit ${code}: ${stderr}`));
    });
    if (wavBuf) { ff.stdin.write(wavBuf); ff.stdin.end(); }
  });
}

async function wavToMp3(wavBuf, outPath) {
  const tmpWav = outPath.replace(/\.mp3$/, '.tmp.wav');
  await writeFile(tmpWav, wavBuf);
  try {
    // pass 1: 量測峰值
    const det = await ffmpegRun(
      ['-loglevel', 'info', '-i', tmpWav, '-af', 'volumedetect', '-f', 'null', '-']
    );
    const m = det.match(/max_volume:\s*(-?[\d.]+) dB/);
    const maxDb = m ? parseFloat(m[1]) : -1.5;
    const gainDb = (PEAK_TARGET_DB - maxDb).toFixed(2);
    // pass 2: 補靜態增益後編碼
    await ffmpegRun([
      '-y', '-loglevel', 'error', '-i', tmpWav,
      '-af', `volume=${gainDb}dB`,
      // Azure：48 kbps 單聲道（放 R2，越小越快）；VOICEVOX 維持舊設定
      ...(ENGINE_NAME === 'azure' ? ['-ac', '1', '-b:a', '48k'] : ['-b:a', '128k']),
      '-codec:a', 'libmp3lame',
      outPath,
    ]);
  } finally {
    await unlink(tmpWav).catch(() => {});
  }
}

// ── main ─────────────────────────────────
if (ENGINE_NAME === 'voicevox' || listOnly) await pingEngine();

if (listOnly) {
  await listSpeakers();
  process.exit(0);
}

// Azure 金鑰等到真的要合成 Azure 的句子才拿（全部都是快取或指定重音時不跳 1Password）
if (ENGINE_NAME !== 'azure') console.log(`🎙  VOICEVOX speaker_id=${SPEAKER}, speed=${SPEED}`);

const texts = await collectTexts();
console.log(`📝 ${texts.size} 句獨立文字（去重）`);

await mkdir(AUDIO_DIR, { recursive: true });

if (PULL) { await pullMissing(texts); process.exit(); }

let online = null; // 雲端模式：線上已有的檔名
if (CLOUD) {
  try { online = await listOnline(); } catch (e) { console.error('❌ ' + e.message); process.exit(1); }
  console.log(`☁️  線上已有 ${online.size} 個音檔`);
}

let generated = 0, skipped = 0, failed = 0;
const readingWarnings = [];
const needMac = []; // 指定重音的句子要用 Mac 上的 VOICEVOX
let missingCount = 0;
const total = texts.size;
let i = 0;

for (const [text, files] of texts) {
  i++;
  const filename = hashText(text) + '.mp3';
  const filepath = path.join(AUDIO_DIR, filename);

  if (CLOUD) {
    if (online.has(filename)) { skipped++; continue; }
    if (ACCENT.has(text)) { needMac.push(text); continue; }
    if (DRY_RUN) { console.log(`缺 ${filename}  ${text}`); missingCount++; continue; }
  } else if (!force) {
    try {
      await access(filepath);
      skipped++;
      continue;
    } catch {} // 不存在 → 生成
  }

  process.stdout.write(`[${i}/${total}] ${text.slice(0, 30).padEnd(30)} → ${filename}  `);
  try {
    const { wav, warning } = ACCENT.has(text) ? await synthesizeAccent(text, ACCENT.get(text))
      : CLOUD ? await synthesizeCloud(text)
      : ENGINE_NAME === 'azure' ? await synthesizeAzure(text) : await synthesize(text);
    await wavToMp3(wav, filepath);
    if (CLOUD) await uploadCloud(filename, filepath);
    generated++;
    console.log(warning ? '✓ ⚠️ 讀音' : '✓');
    if (warning) readingWarnings.push({ text, files, warning, filename });
  } catch (err) {
    failed++;
    console.log('✗ ' + err.message);
    if (CLOUD && err.dailyLimit) { console.log('今天的額度用完了，等額度重新計算後再跑一次，做好的不會重做。'); break; }
  }
}

if (needMac.length) console.log(`\n⚠️  ${needMac.length} 句指定重音的要在 Mac 用 VOICEVOX 做：${needMac.join('、')}`);
if (DRY_RUN) { console.log(`\n線上缺 ${missingCount} 句，已存在: ${skipped}`); process.exit(); }
console.log(`\n完成。新生成: ${generated}, 已存在: ${skipped}, 失敗: ${failed}`);
console.log(`輸出資料夾: ${AUDIO_DIR}/`);
if (ENGINE_NAME === 'azure' && AUDIO_DIR === 'audio' && generated && !CLOUD) console.log('➡️  記得上傳：node scripts/upload-audio.mjs');

if (CLOUD && failed) process.exitCode = 1;

if (readingWarnings.length) {
  console.log(`\n⚠️  ${readingWarnings.length} 個短字的讀音可能被 VOICEVOX 唸錯，請聽一下：`);
  for (const { text, files, warning, filename } of readingWarnings) {
    console.log(`   ${text}：${warning}`);
    console.log(`      → ${[...files].join(', ')}（${filename}）`);
  }
  console.log('   唸錯的話：把那個字加進 js/tts.js 的 YOMI，再跑一次。');
}
