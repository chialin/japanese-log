# 單字記憶法分享頁 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 45 個精選單字記法做成 `/kioku/<slug>` 單字頁，kioku.html 改版成入口頁，全部進 SEO 與 sitemap。

**Architecture:** 內容手寫在 `data/kioku-share.json`；純函式（驗證、單字頁、入口區塊）放 `scripts/lib/kioku-share.mjs` 並有 node:test 測試；`scripts/build-kioku.mjs` 呼叫它們寫出 `kioku/*.html`、kioku.html 上半部與 `js/kioku-share-index.js`。課程頁貼紙的分享連結由執行期 JS 依 `data-share` 屬性插入。

**Tech Stack:** Node（ESM、`node:test`），純靜態 HTML，Cloudflare Pages。

**Spec:** `docs/superpowers/specs/2026-12-15-kioku-share-design.md`

## Global Constraints

- 網址：單字頁 `https://nihongo.chialin.me/kioku/<slug>`，入口頁 `/kioku`（kioku.html）。
- 單字頁 `<title>`：`{word}{reading ? '（'+reading+'）' : ''}怎麼記：{headline}｜日語單字記憶法`。
- 單字頁 `page-title`：`{word}（{reading}）怎麼記`，片假名詞（reading 空）不加括號；`page-subtitle` = headline。
- kioku.html `<title>`／`page-title`：「日語單字記憶法：用台語、諧音和漢字記日文單字」；副標「從零開始學日文時，自己整理出來的單字記法」。
- 第一組貼紙紅色 `.mnemonic.taigi`＋`mi-taigi`，其他組藍色 `.mnemonic`＋`mi-memo`。
- 萌典連結格式 `https://www.moedict.tw/'<詞>`，顯示「台語讀音查證：萌典「詞」↗」，`target="_blank" rel="noopener"`。
- 色票棕橘：`--paper:#fdf6f0;--paper-deep:#f5e8d8;--ink:#2a1810;--ink-soft:#4a3020;--ink-mute:#8a6040;--accent:#c96830;--accent-soft:#f0b48a;--accent-pale:#fce8d8;--line:#f0d0b8;--bg-spot-1:#fdf0e5;--bg-spot-2:#f8e0c8;`
- 字體照全站（Shippori Mincho／Noto Serif TC／Cormorant Garamond），引 `shared.css`、`js/site-chrome.js`、`js/tts.js`，有 favicon link。
- 所有產物（`kioku/*.html`、kioku.html、`js/kioku-share-index.js`）檔頭註明「產物，不要手改」。
- 單字頁不得用 `.word-item`（避免 build-vocab 收進去）。
- **不要改 `lessons/*.html`，直到「全站台語貼紙查萌典」session（local_ea02d3e8）完成並 commit**（只影響 Task 5）。

## Review Focus

- 資料檔有人手改出錯（slug 重複、group 不在 1–5、少欄位）→ build 要中止並說出哪一筆，不是產出壞頁。（Task 1 測試）
- 從資料檔移除一個字 → 舊的 `kioku/<slug>.html` 要被刪掉，不能留在 sitemap。（Task 3 驗證）
- 詞裡有 HTML 特殊字（body 允許 ruby/strong；title、attribute 不可破）→ `<title>`、`data-text`、og 內容要跳脫。（Task 2 測試）
- 萌典連結的詞是中文 → 連結照字面放（瀏覽器會編碼），但 `'` 前綴不可漏。（Task 2 測試）
- 課程頁的 `data-share` 寫了不存在的 slug → build 列警告，執行期不插壞連結。（Task 4 測試／Task 5 驗證）

---

### Task 1: 資料檔與驗證

**Files:**
- Create: `data/kioku-share.json`
- Create: `scripts/lib/kioku-share.mjs`
- Test: `scripts/test/kioku-share.test.mjs`

**Interfaces:**
- Produces: `loadShare(json: object) -> { groups: Group[], items: Item[] }`，不合法時 throw `Error`，訊息含出錯的 slug 或索引。
  - `Group = { id: 1..5, title: string, lead: string, taigi: boolean }`
  - `Item = { slug, group, word, reading, romaji, meaning, headline, body, source, sourceTitle, speak, ref?: string[] }`（`speak` = 要播的字）

- [ ] **Step 1:** 寫一次性轉換（scratchpad，不進 repo）：讀 `mockups/kioku-share-data.js` 的 `window.G`，轉成 `{ "groups": [...], "items": [...] }` 寫入 `data/kioku-share.json`（2 空格縮排）。欄位對應：`w→word, r→reading, ro→romaji, m→meaning, hl→headline, b→body, ref→ref`；`src` 存在時 `source = "lessons/"+src+".html"`，否則 `"kioku.html"`；`sourceTitle` = `st` 去掉〈〉；`unsure` 丟掉；`group` = 組的索引+1；組的 `title` 去掉「一、」這類編號前綴，`taigi` 只有第一組 true。`speak`：在 `[word, reading]` 中取第一個 `audio/<sha256(text) hex 前16>.mp3` 存在的；都不存在就用 `reading || word`。
- [ ] **Step 2: 寫失敗測試**：
  - `loadShare(真資料)` → `items.length === 45`、`groups.length === 5`、`items.filter(i=>i.group===1).length === 22`
  - 同 slug 兩筆 → throws `/重複.*yuubinkyoku/`
  - `group: 6` → throws `/group/`
  - 缺 `headline` → throws `/headline/`
  - slug 不符 `^[a-z0-9-]+$` → throws
- [ ] **Step 3:** Run `node --test scripts/test/kioku-share.test.mjs` → FAIL（loadShare 未定義）
- [ ] **Step 4:** 實作 `loadShare`；必填：slug, group, word, romaji, meaning, headline, body, source, sourceTitle, speak（reading 可空字串）。
- [ ] **Step 5:** Run 同上 → PASS
- [ ] **Step 6:** Commit `data/kioku-share.json scripts/lib/kioku-share.mjs scripts/test/kioku-share.test.mjs`，訊息「單字記憶法：精選資料檔與驗證」

### Task 2: 單字頁與入口區塊的 HTML

**Files:**
- Modify: `scripts/lib/kioku-share.mjs`
- Test: `scripts/test/kioku-share.test.mjs`

**Interfaces:**
- Consumes: Task 1 的 `Group`、`Item`
- Produces:
  - `renderWordPage(item: Item, group: Group, siblings: Item[], total: number) -> string`（完整 HTML，從 `kioku/` 目錄看的相對路徑：`../shared.css`、`../js/...`、`../favicon.svg`、來源 `../${source}`、入口 `../kioku.html`）
  - `renderHubSection(data) -> string`（kioku.html 上半部：自我介紹 `.tip`＋五組列表，連結 `kioku/<slug>.html`）
  - `escapeHtml(s) -> string`、`escapeAttr(s) -> string`

版面照 `mockups/kioku-share-views.html` ① ②（麵包屑、`.hero-word` 大字卡＋`.play-btn`、貼紙、分享兩鈕、同組其他字 `.more`、兩張 `.next-link`；入口列表 `.hub-list`）。比較稿裡的 `.hero-word`／`.share-row`／`.more`／`.hub-*` 樣式搬進 `shared.css` 新段「單字記憶法」。分享鈕：`navigator.share` 有就用，沒有就複製 `https://nihongo.chialin.me/kioku/<slug>`。播放鍵綁 `JTalk.speak(item.speak, btn, { rate: 1 })`。

- [ ] **Step 1: 寫失敗測試**：
  - 郵便局：含 `<title>郵便局（ゆうびんきょく）怎麼記：郵便局 的「局」就是台語的 kiok｜日語單字記憶法</title>`、`class="mnemonic taigi"`、`mi-taigi`、`href="https://www.moedict.tw/'局"`、`href="../lessons/2026-08-05-doko.html"`、`<p class="page-subtitle">` 等於 headline
  - パン：`<h1 class="page-title">パン怎麼記</h1>`（沒有括號）、`class="mnemonic"` 且不含 `taigi`、不含 `moedict`
  - siblings 三筆 → `.more` 裡有三個 `href="<slug>.html"`，不含自己
  - word 為 `a<b` 的假資料 → `<title>` 含 `a&lt;b`
  - 不含 `word-item`
  - `renderHubSection` → 含 45 個 `href="kioku/`、五個組標題
- [ ] **Step 2:** Run `node --test scripts/test/kioku-share.test.mjs` → FAIL
- [ ] **Step 3:** 實作三個函式＋shared.css 樣式。
- [ ] **Step 4:** Run → PASS
- [ ] **Step 5:** Commit「單字記憶法：單字頁與入口區塊樣板」

### Task 3: build-kioku 產出單字頁、kioku.html 改版

**Files:**
- Modify: `scripts/build-kioku.mjs`
- Modify: `js/site-chrome.js:6`（`siteChromePrefix` 加 `kioku`）
- Modify: `kamoku.html:52` 附近的入口卡文字
- Create（產物）: `kioku/*.html`、新版 `kioku.html`

**Interfaces:**
- Consumes: `loadShare`、`renderWordPage`、`renderHubSection`

- [ ] **Step 1:** `build-kioku.mjs` 讀 `data/kioku-share.json` → `loadShare`；建 `kioku/`，每筆寫 `kioku/<slug>.html`；刪除 `kioku/` 裡不在資料中的 `.html`。
- [ ] **Step 2:** kioku.html：`<title>`、`page-title`、`page-subtitle` 換成 Global Constraints 的值；把原說明段落移到分隔標題「全站的記憶貼紙（照上課日期排）」之下；上半部插入 `renderHubSection`。篩選列、我的筆記、貼紙群照舊（篩選 JS 只作用於 `.kioku-group`，入口區塊不受影響）。
- [ ] **Step 3:** `siteChromePrefix()` 的 regex 改成 `/\/(lessons|readings|kioku)\//`；kanji-link 與翻頁的判斷維持只看 lessons／readings（不動）。
- [ ] **Step 4:** `kamoku.html` 入口卡標題改「日語單字記憶法」，說明改「用台語、諧音和漢字記日文單字，一個字一頁可以分享」。
- [ ] **Step 5:** Run `node scripts/build-kioku.mjs` → 輸出新增一行「單字頁 45 頁」；`ls kioku | wc -l` = 45。暫時從 JSON 拿掉一筆重跑 → 對應檔案被刪；還原後重跑 → 45。
- [ ] **Step 6:** `preview_start npx-serve`，開 `/kioku`、`/kioku/yuubinkyoku`、`/kioku/pan`：導覽列連結正確、播放鍵有聲音（或 404 fallback）、萌典連結、來源連結可點、console 無錯。截圖。
- [ ] **Step 7:** Commit「kioku.html 改版成日語單字記憶法入口，產生 45 個單字頁」

### Task 4: SEO、發音、課程頁分享連結的執行期程式

**Files:**
- Modify: `scripts/build-seo.mjs`（`pages` 加 `...list('kioku')`；`og:type` 對 `kioku/` 也是 `article`）
- Modify: `scripts/generate-audio.mjs:77`（`dirs` 加 `'kioku'`）
- Modify: `scripts/build-kioku.mjs`（另外寫 `js/kioku-share-index.js`：`window.KIOKU_SHARE = { slug: word, … }`；掃 `lessons/*.html` 的 `data-share`，不存在的 slug 列警告；精選中（source 不是 kioku.html）沒被任何貼紙標到的列警告）
- Create: `js/kioku-share-link.js`、Modify: `js/site-chrome.js`（lessons 頁且有 `[data-share]` 時載入 index＋link）
- Test: `scripts/test/kioku-share.test.mjs`

**Interfaces:**
- Produces: `shareLinkHtml(slugs: string[], index: Record<string,string>, prefix: string) -> string`（放在 `scripts/lib/kioku-share.mjs` 測；`js/kioku-share-link.js` 照同一邏輯，瀏覽器版不 import）。輸出 `<span class="mn-share"><a href="../kioku/a.html">分享這個字：郵便局 →</a></span>`；多個字時 `分享這個字：一・新幹線 →` 連到第一個；不在 index 的 slug 略過，全部不在就回傳 `''`。

- [ ] **Step 1: 寫失敗測試**：單一 slug、兩個 slug（「・」連接）、一個不存在 → 略過、全部不存在 → `''`。
- [ ] **Step 2:** Run → FAIL；實作；Run → PASS
- [ ] **Step 3:** 改 build-seo、generate-audio、site-chrome、寫 `js/kioku-share-link.js`；`.mn-share` 樣式搬進 shared.css。
- [ ] **Step 4:** Run `scripts/build-all.sh` → 成功；`grep -c '/kioku/' sitemap.xml` = 45；`grep -c 'seo:start' kioku/*.html | grep -v ':1'` 無輸出。
- [ ] **Step 5:** VOICEVOX 有開就跑 `node scripts/generate-audio.mjs`（增量，不加 --force），沒開就跳過並在回報裡說。
- [ ] **Step 6:** Commit「單字頁進 SEO 與 sitemap，課程頁貼紙可掛分享連結」

### Task 5: 在課程頁貼紙標 data-share（等萌典 session commit 後）

**Files:**
- Modify: 各精選字 `source` 指到的 `lessons/*.html`（約 30 個檔）

- [ ] **Step 1:** 確認 local_ea02d3e8 已結束且已 commit（`git log -3`、`git status` 乾淨）；沒有就停下來回報。
- [ ] **Step 2:** 對每筆 `source` 是 lessons 的資料，在那課講到這個字的 `.mnemonic` 開頭標籤加 `data-share="<slug>"`（同一張講到多個精選字就空白分隔）。找不到明確對應的貼紙就記下來，不硬標。
- [ ] **Step 3:** `node scripts/build-kioku.mjs` → 沒有「未被標到」與「slug 不存在」的警告（找不到貼紙而記下的除外）。
- [ ] **Step 4:** 瀏覽器開 `/lessons/2026-08-05-doko` 確認貼紙右下角出現「分享這個字：郵便局 →」且可點。
- [ ] **Step 5:** Commit「課程頁貼紙加上分享連結」

### Task 6: 文件

**Files:**
- Modify: `CLAUDE.md`（檔案結構加 `kioku/`、`data/kioku-share.json`、`js/kioku-share-*.js`；新增「單字記憶法分享頁」一節：資料檔欄位、`data-share`、新增一個字的步驟、萌典 `ref`；把 kioku.html 的描述改成入口頁；build-all 說明裡 build-kioku 多產出單字頁）

- [ ] **Step 1:** 寫入上述內容（照 docs/writing-style.md 的語氣）。
- [ ] **Step 2:** Commit「CLAUDE.md：單字記憶法分享頁的做法」
