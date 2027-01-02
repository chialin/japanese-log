# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A pure static-HTML Japanese learning log. No build system, no package manager, no dependencies — every file opens directly in a browser. Deployed via Cloudflare Pages（Git 整合，直接連 GitHub repo；無 build 指令，output 目錄＝根目錄）到 https://nihongo.chialin.me。

The learner (Scarlett) is studying from zero. She finished the hiragana 五十音 and (from 2026-05-14) started katakana, so both kana are now in scope for lesson content. Each lesson page teaches either a 五十音 row (5 kana + vocabulary) or a thematic topic (numbers, seasons, phrases).

## No Build Commands

沒有建置步驟。push 到 `main` 或開 PR 時 GitHub Actions 會跑兩個檢查：題庫格式（`vocab-check.yml`）和手機版選單（`layout-check.yml`，
用瀏覽器量 320～641px，選項折成兩行就失敗；改導覽列或 `shared.css` 的 `.site-nav` 後先看它，本機跑法寫在 `scripts/test-browser/nav.test.mjs` 開頭）。
Development workflow:
- Open HTML files directly in a browser to preview
- `git add . && git commit -m "..." && git push` — Cloudflare Pages auto-deploys in ~1 分鐘

## Architecture

### File Structure

```
index.html                       ← 首頁：calendar + log（棕色主題）
shared.css                       ← 全站共用元件樣式（masthead/word-item/play-btn/...）
grammar.html                     ← 文法書：75 篇文法課照學習順序排成十一章＋附錄，最後一段「還沒學的文法」是手寫清單（青碧，手寫）
kamoku.html                      ← 課程：文法課以外的課分成五部（棕橘，手寫）
kioku.html                       ← 日語單字記憶法：精選單字入口＋全站記憶貼紙＋我的筆記（產物，build-kioku.mjs 產生，從 kamoku.html 的入口卡進去）
kioku/<slug>.html                ← 一個字一頁的單字記憶法頁（產物，資料在 data/kioku-share.json），給分享和搜尋用
data/kioku-share.json            ← 單字記憶法頁的資料（手寫）
data/my-notes.html               ← 「我的筆記」：不屬於任何一課的記憶筆記（手寫 HTML 片段）
js/book-data.js                  ← 兩本書的閱讀順序，build-book.mjs 從上面兩頁產生（產物）
vocab.html                       ← 単語帳：全站單字索引（檢索），小豆色票，自動產生資料靠 build-vocab
resources.html                   ← 資源入口，分四類：會話／多読（外部讀本清單）／速查表／練字帖（棕色主題）；
                                   **會話類一律置頂**，包在 `<section class="kaiwa">` 裡用金茶 #a9762a
                                   標示（分隔線＋卡片左邊框）；之後新增的會話整理頁都放進這一區；
                                   credits.html 只放在頁尾，不在這裡列卡片
jikan.html                       ← 時間速記表：星期／日期／月份／時刻／期間（棕色主題，從 resources.html 連過去）
tenin.html                       ← 店員對話總整理：照情境（進門／內用外帶／點餐／結帳／其他的店／敬語）
                                   列句子＋相關課程（棕色主題，手寫索引頁）；store-phrasebook.html 從這裡進，
                                   不再單獨掛在 resources.html。**新增店員相關的課時要手動加進對應的情境**
my-name-katakana.html            ← 「私の名前」自我介紹（藍色主題）
lessons/YYYY-MM-DD-topic.html    ← 每日課程（棕色主題）
readings/YYYY-MM-DD-topic.html   ← 閱讀筆記（深紅主題，真實日文短文素材；目前目錄為空）
images/epub/*.png                ← EPUB 用的いらすとや插圖（build-epub.mjs 讀這裡）
data/quiz.json                   ← 全站課後小測驗（產物，build-quiz.mjs 產生），複習 app 讀這份
data/vocab*.json                 ← 単語帳資料（vocab.json／vocab-tags.json／vocab-extra.json），build-vocab.mjs 產出＋登記
```

全站導覽列固定五個入口（2026-11-24 起）：文法（`grammar.html`）／課程（`kamoku.html`）／漢字（`kanji.html`）／檢索（`vocab.html`）／資源（`resources.html`）。
自製迷你多読（`tadoku.html`、`tadoku/*`、`images/tadoku/`）已於 2026-11-24 整個刪除：只有三篇、兩篇跟會話課重複，質感不夠。7/28 搬家那課的完整對話搬回 [hikkoshi-kaiwa](lessons/2026-07-28-hikkoshi-kaiwa.html) 第十段；要撈舊版看 `git log -- tadoku/`。`resources.html` 的多読區只剩外部讀本清單「多読起步」。
「關於我」（`my-name-katakana.html`）**已從導覽列移到頁尾**（`site-footer` 第一個連結）。

### 兩本書：grammar.html（文法書）與 kamoku.html（課程）（2026-11-24 起）

全站每一課都收進其中一本「書」，可以像讀書一樣從頭一篇一篇往下讀。兩頁都是**手寫**（不是產物），
跟 `index.html` 的 log 是不同的清單：log 照日期，書照閱讀順序。

| 書 | 收什麼 | 怎麼分 | 每段裡的順序 |
|------|------|------|------|
| `grammar.html` 文法書（青碧） | 文法課（index 掛 `grammar` class 的） | 十一章＋附錄：句子的骨架／這個那個／有和在／動詞和ます形／過去現在進行中／多常做做幾次／形容詞／比較和「最」／て形／た形／會做想做／附錄 音的規則 | **依賴關係**：先學、後面會用到的放前面（た形排在て形後面，因為變法一樣） |
| `kamoku.html` 課程（棕橘） | 其他所有課 | 五部：假名／單字（一組一組的字）／說法（某件事怎麼說）／會話紀錄（會話課講過的事）／生活中的日文（菜單、傳單、廣播、店員） | **上課日期由舊到新**，新課接在該部最後面 |

結構：開頭一個 `.book-toc` 目次（左邊膠囊標籤＋直線，右邊「名稱 …… N 課」＋一行說明），
下面每章／部是一個 `<section class="book-part" id="..." data-tag="第四章" data-name="動詞和ます形">`，
裡面一個 `.lesson-list`。樣式在 shared.css「書的目次與翻頁」那段，顏色跟著 `--accent`。

**新增一課時**：把卡片貼進對應那一章／部的 `<ul>`（文法課照依賴關係找位置，其他課貼在該部最後），
**再把目次那一列的「N 課」和段落開頭「共 N 課」各加一**。然後跑 `build-all.sh`——
`build-book.mjs` 會把順序寫進 `js/book-data.js`，`js/site-chrome.js` 在每一課開頭插「文法書 · 第四章 … · 第 3 篇／共 11 篇 · 建議先讀」，
底部插「上一篇／下一篇」，課程頁本身**不用手寫翻頁**。首頁 log 有、但兩本書都沒收的課，腳本會列警告。

### 記憶小撇步 kioku.html 與「我的筆記」（2026-11-24 起）

`kioku.html` 是**產物**：`build-kioku.mjs` 掃全站的 `.mnemonic`／`.mnemonic.taigi` 貼紙，照上課日期由舊到新排，
每組附連回原課的標題，頁面上可以照紅／藍篩選、搜尋。要改貼紙就改課程頁，重跑 `build-all.sh`。

Scarlett 在對話裡講自己的記法時（例如「借りる 我都想成…」）：
- **屬於某一課**→ 照〈記憶小撇步 `.mnemonic`〉的規則寫成貼紙，放進那一課（台語線索紅、其他藍）。
- **不屬於任何一課**（整體的心得、跨很多課的規律）→ 寫進 `data/my-notes.html`，會出現在 kioku.html 最上面的「我的筆記」。
  標題寫「我的筆記 — …（日期）」。
- 兩種都公開在網站上；提到真實的人等私人內容才放私人的複習 repo。寫完跑 `build-all.sh`。

#### 單字記憶法頁 kioku/<slug>.html（2026-12-15 起）

為了讓人搜「日語 單字 記憶 諧音」找得到、也方便分享，精選的字各有一頁 `kioku/<slug>.html`，
網址是 `https://nihongo.chialin.me/kioku/<slug>`，kioku.html 上半部是這些字的入口（分組列出）。
設計見 [docs/superpowers/specs/2026-12-15-kioku-share-design.md](docs/superpowers/specs/2026-12-15-kioku-share-design.md)。

- **資料在 `data/kioku-share.json`**，頁面是 `build-kioku.mjs` 用 `scripts/lib/kioku-share.mjs` 產生的，**不要手改 `kioku/*.html`**。
  `groups` 是分組（`taigi: true` 的那組貼紙是紅色台語線索），`items` 每個字一筆：
  `slug`（網址，小寫英數＋連字號）、`group`、`word`、`reading`（假名，片假名字可留空）、`romaji`、`meaning`、
  `headline`（一句話的記法，也是頁面副標和搜尋描述）、`body`（貼紙內文）、`source`／`sourceTitle`（出處那一課）、
  `speak`（給 TTS 唸的文字）、`ref`（台語詞，會變成萌典連結，選填）、`noSticker`（出處那課沒有貼紙，只有單字卡，選填）。
- **課程頁的貼紙要掛 `data-share="<slug>"`**，貼紙右下角就會出現「分享這個字」連到那一頁（`js/kioku-share-link.js` 插的）。
  一張貼紙講好幾個字就寫多個 slug，用空白隔開，連結指到第一個。`build-kioku.mjs` 會列出不存在的 slug、和出處那課還沒標的字。
- **新增一個字**：在 json 加一筆 → 原課貼紙加 `data-share` → 跑 `generate-audio.mjs`（會掃 `kioku/`）＋ `upload-audio.mjs` → 跑 `build-all.sh`。
  `build-seo.mjs` 會自動幫新頁加描述、放進 sitemap。台語讀音照下面〈音讀連結〉的規則先查萌典。
- 刪掉一筆，對應的 `kioku/<slug>.html` 會在下次 build 時自動刪除；記得把課程頁的 `data-share` 一起拿掉。

每個 HTML 都長同一個樣子：
1. 自己的 `<style>` 裡只放 `:root` 色票（其餘版面交給 `shared.css`）
2. 然後 `<link rel="stylesheet" href="(../)?shared.css">`
3. `<body>` 裡用 `<div class="wrap">`、`<header class="masthead">`、`<a class="back-link">` 開頭

新增頁面**必先選定類型**——類型決定色票、目錄位置、可用樣板區塊。

### index.html — How the Calendar Works

Each `<a class="lesson-link">` in `#lesson-list` carries:
- `data-date="2026-05-03"` — ISO date（**唯一會被 JS 讀到的屬性**，驅動 calendar）
- `data-kana="5"` / `data-words="8"` — 該課的假名數／單字數，**目前純紀錄用、不會顯示**

> 首頁原本頂端有一組 Lessons / Words / Kana 統計方塊（由 `data-kana`／`data-words` 即時加總），
> **2026-07-28 已移除**（含 `.stats` CSS、`#stats` 區塊與加總 JS）。`data-kana` / `data-words` 保留在
> `<li>` 上當作紀錄，新增課程時照填即可；要不要再拿來做視覺化再說。

### index.html — Milestones（歩み 大事件時間軸）

日曆上方有一條 `<ol class="milestones">` 時間軸，記錄**學習階段的轉折點**——不是每日課程，
而是「換了新的假名系統」「上課形式改變」這種大事件（2026-07-28 新增）。純靜態 HTML，沒有 JS。

新增一筆時：
1. 在 `<ol class="milestones">` **末尾**追加 `<li class="ms">`（舊→新排序，跟下面的 Log 相反）
2. 把上一筆的 `class="ms current"` 改回 `class="ms"`，並移除它 `.ms-date` 裡的 `<span class="ms-badge">now</span>`
3. 新的那筆掛 `class="ms current"` ＋ `now` badge（實心圓點＋標籤靠這兩個）
4. `.ms-body` 的 `href` 指向那天的代表課程頁

判斷標準：**這件事會讓之後的學習內容長得不一樣**才放進來，否則只進 Log。

The calendar is built dynamically from `data-date` attributes. 一次顯示**一個月**（2026-11-24 起）：左邊是年份下拉＋該年有課的月份清單（附當月課數），點月份換右邊的日曆；預設停在最新一堂課的月份。沒課的月份不列出來，新月份、新年份都會自動出現，不必動 calendar 邏輯。手機版（≤600px）藏起左邊清單，改成日曆上方一顆標題按鈕「2026 年 11 月 ▾ 22 堂」，點了展開年份＋十二個月方塊，選完自動收起（不用橫向滑動，這是她從比較稿挑的版本）。

### Adding a New Page

**Step 1 — 決定類型**（決定目錄、色票、可用樣板區塊）：

| 類型 | 放在 | 起手用什麼 |
|------|------|------|
| `lessons/*`（每日課程，含五十音行／主題／文法／概念） | `lessons/YYYY-MM-DD-<slug>.html` | **複製 [`lessons/_skeleton.html`](lessons/_skeleton.html)**，依「子類型」加上對應 CSS 區塊（見下表） |
| 閱讀筆記（真實日文短文） | `readings/YYYY-MM-DD-topic.html` | **目前沒有現存範例**（唯一一篇 2026-05-05「蝶の話」已於 2026-07-28 刪除，要撈舊版看 `git log -- readings/`）；色票與 `shared.css` 的 `readings/` 規則都還在 |
| 一次性介紹頁 | 根目錄 | 複製 [my-name-katakana](my-name-katakana.html) |

**Step 2 — 把 skeleton 內所有 `TODO:` 註解區塊填掉**（標題、masthead、divider、word-item …），不需要的 `<section>` 整段刪。色票寫死在 `:root`，**不要改**。

**Step 3 — 加子類型專屬 CSS／HTML 區塊**（從下方「子類型 → 樣板對照」表挑最近的範本，把它的 `<style>` 與結構複製過來）。

**Step 4 — 在 `index.html` `<ul id="lesson-list">` 插入新 `<li>`，位置由日期決定**：

```html
<li>
  <a class="lesson-link" href="lessons/YYYY-MM-DD-topic.html"
     data-kana="5" data-words="10" data-date="YYYY-MM-DD">
    <div class="lesson-meta">2026 · May 6 · Wed · Lesson</div>
    <div class="lesson-title">は行五音 + 單字 <span class="arrow">→</span></div>
    <div class="lesson-summary">は・ひ・ふ・へ・ほ + 單字與句子</div>
  </a>
</li>
```

**排序規則（清單一律新→舊）：**
- **不是無條件插到最前面**——先看清單第一筆的 `data-date`，把新 `<li>` 放到**它自己日期該在的位置**。
- **同一天有多篇**時，新的那篇放在該日其他篇的**最前面**（同日之間＝新→舊）。
- **補寫前幾天的課**時更要注意，往下找到對應日期再插入。
- 改完用這行驗一次，有輸出就是有錯位：

```bash
grep -o 'data-date="[0-9-]*"' index.html | sed 's/data-date="//;s/"//' | awk 'p!="" && $0>p {print "順序錯: "p" -> "$0} {p=$0}'
```

> 2026-08-05 踩過一次：新增 8/4 兩篇時照舊插到 `<ul>` 開頭，但當時最上面已經是
> 8/5 的課，結果 8/4 壓在 8/5 上面（commit `efba4ed` 修正）。
> Calendar 靠 `data-date` 動態計算，不受清單順序影響，所以**錯了只會在 Log 這一段看出來**。
>
> 另外，清單中間夾著幾張 `.dl-link`（EPUB／PDF 下載卡），它們沒有 `data-date`、
> 位置是跟著對應那天的課程手動擺的，重排時不要把它們一起搬走。

`lesson-meta` 結尾的 `· Lesson` / `· Reading` 是純文字標籤，給人讀的；機器靠 `href` 前綴 (`readings/` / `lessons/` / `my-name-katakana.html`) 自動換左邊框顏色（CSS attribute selector，見 shared.css 的 `.lesson-link[href^="..."]` 規則）。
**文法課例外**——它跟一般課程一樣住在 `lessons/`，前綴分不出來，要在 `<a>` 上手動多加一個 `grammar` class（`class="lesson-link grammar"`）左邊框才會變綠。

Calendar 會自動重算——`data-date` 提供即可，新月份不必動 calendar 邏輯（`data-kana` / `data-words` 目前不顯示，照填當紀錄）。

**Step 5 — 確保 favicon link 存在**（特別是非複製 `lessons/_skeleton.html` 的手寫頁、或新類型的產生器頁）：最簡單做法是執行 `node scripts/add-favicon.mjs`（冪等，已有 `rel="icon"` 的頁會自動跳過；root 頁注入 `favicon.svg`、`lessons/`／`readings/` 注入 `../favicon.svg`）。favicon 功能已於 2026-05-17 完成（見 [docs/superpowers/specs/2026-05-17-favicon-design.md](docs/superpowers/specs/2026-05-17-favicon-design.md)），`_skeleton.html` 已內含該 link，但手寫新頁或新產生器樣板不會自動帶上。

**Step 4.5 — 把卡片也貼進 `grammar.html` 或 `kamoku.html`**（見上面〈兩本書〉）。

**Step 6 — 跑 `scripts/build-all.sh`**：一次跑完 `build-kanji.mjs`（重新產生 `kanji.html`、
`js/kanji-data.js`、`js/kanji-index.js`，掃全站 `<ruby>` 標音）＋ `build-vocab.mjs`（重新產生
`js/vocab-data.js`、`data/vocab.json`，掃全站單字卡）＋ `check-vocab.mjs`（檢查 `data/vocab.json` 的格式）＋ `build-quiz.mjs`（重新產生 `data/quiz.json`，掃全站課後小測驗，複習 app 的「課程小測驗」用）＋ `build-book.mjs`（重新產生 `js/book-data.js`）＋ `build-kioku.mjs`（重新產生 `kioku.html`、`kioku/*.html`、`js/kioku-share-index.js`）＋ `build-seo.mjs`（見下方〈SEO〉），任一步失敗就中止。
跟 `generate-audio.mjs` 同性質——內容改了就要重跑，產物 kanji／vocab／book／kioku **一起跟這次的課程 commit**。
（Anki 牌組功能已於 2026-11-23 移除，複習改用複習 app；要撈舊版看 `git log -- anki/`。）

> `check-vocab.mjs` 失敗＝有卡片的日文、讀音、意思是空的，或 `<ruby>` 沒寫好、漢字沒標讀音，這種卡進了複習 app 題目會壞。
> 照它列的課程頁改好再重跑。push 到 `main` 或開 PR 時，GitHub Actions 也會跑一次。

> 新單字沒登記 tag 時，`build-vocab.mjs` 會列警告（沒 tag 的字仍會產出，只是 vocab.html
> 篩選不到）。照警告把該字補進 `data/vocab-tags.json` 再重跑一次——tag 集合見該檔既有 15 類，
> 挑最貼近的分類即可，別憑空造新類。

> 只有在出現**全新的漢字**時才需要另外跑一次 `node scripts/fetch-kanjidic.mjs`
> 更新 `data/kanji-readings.json`（會連網下載 KANJIDIC2）。腳本會列出查無讀音的字。

**Step 6.5 — 複習的新題目先看過**：新課的單字和句子會自動進複習題庫，出題前要先由 Claude 看過選項和字塊。
在複習 repo（`../nihongo-fukushuu`）跑 `node app/unreviewed.mjs` 列出新題目，照那邊 skill 的〈看過新題目〉寫好、開 PR，
跟這次的課一起請 Scarlett 合併。沒看過的題目會照規則自動產生選項，品質比較差。

**Step 7 — 主動問要不要複習**：課程頁做完、`build-all.sh` 跑完、截完圖之後，
**主動問 Scarlett「要不要現在複習？」**（不用等她開口）。她答應就給她複習的網址（2026-12-31 起，手機和 Mac 共用）：
https://nihongo-fukushuu.chialin.me ，不在對話裡出題。
剛做好的課合併進 `main`、網站部署好之後，打開複習頁就會有新題，不用先開 Mac。

### SEO（2026-12-15 起）

`scripts/build-seo.mjs`（`build-all.sh` 最後一步，冪等）做兩件事：
- 每一頁 `<head>` 的 favicon 那行後面插一段 `<!-- seo:start --> … <!-- seo:end -->`：description、canonical、
  Open Graph（LINE／Facebook／Threads 的預覽卡）、Twitter card，以及結構化資料 JSON-LD（2026-12-15 起）：
  首頁是 `WebSite`；`lessons/*` 和 `kioku/*` 是 `Article`（`datePublished` 取檔名日期）＋麵包屑
  （網站 › 文法書／課程（照 `js/book-data.js`）或 日語單字記憶法 › 這一頁）。**這段是產物，不要手改**，改來源再重跑。
  JSON-LD 刻意不放 git 時間這類每次 commit 都會變的值，否則每次 build 都會改到全站。
- 產生 `sitemap.xml`（lastmod＝該檔最後一次 commit 日期）。`robots.txt` 是手寫的，只補 Sitemap 位置；
  線上看到的版本前面會多一大段 Cloudflare 自動加的 AI 爬蟲規則，那是正常的。

描述的來源依序是：頁面自己手寫的 `<meta name="description">`（放在 seo 區塊外面，腳本不會動）→ `.page-subtitle`
→ 首頁 log 卡片的 `.lesson-summary` → `<title>`。所以**新課只要有 `page-subtitle` 就有描述**，
沒有副標的頁腳本會列警告，補一行手寫 description 即可。
網址用 Cloudflare Pages 的正式格式（去掉 `.html`，首頁是 `/`）。`xxx-a5.html` 這種同一課的印刷版，
canonical 會指回 `xxx.html` 且不進 sitemap。

社群預覽圖全站共用 `images/og.png`（1200×630），原稿是 `scripts/og-image.html`，重出的指令寫在該檔開頭。

**單字記憶法頁例外，每個字有自己的預覽圖** `images/og/kioku/<slug>.jpg`（2026-12-15 起），
由 `scripts/build-og.mjs`（`build-all.sh` 裡排在 build-seo 前面）從 `data/kioku-share.json` 產生：
樣板在 `scripts/lib/og-word.mjs`（左邊大字＋讀音，右邊分類標籤＋那句記法，紅＝台語線索、藍＝其他；她從三種比較稿挑的 A 樣式）。
用無頭 Google Chrome 截圖、`sips` 轉 JPEG；字型從 Google Fonts 載，**要連網**。只重出內容有變的字
（比對 `.cache/og/<slug>.html`），整批重出加 `--force`。產物要一起 commit。
這些頁的描述也不是取副標，是 `wordDescription()` 組的「字（讀音，romaji）是『意思』。記法。」＋貼紙內文，約 120 字。

### 複習系統（2026-11-09 起，2026-12-25 起是獨立專案）

複習的網址是 https://nihongo-fukushuu.chialin.me ，作答紀錄在 Cloudflare 的資料庫。程式和會話句子在私人 repo `chialin/nihongo-fukushuu`（2026-12-31 前叫 `japanese-log-local`），跟這個 repo 並排放。
app 只讀這裡的 `data/vocab.json`、`data/quiz.json`、`js/book-data.js`、`grammar.html` 和本機的 `audio/`，**改這幾個檔案的格式前先確認 app 還讀得到**。
- 她說「複習」「考我」「整理會話」「整理街拍」「處理回報」，或要改 app 時，讀那個 repo 的 `.claude/skills/fukushuu/SKILL.md` 照做。
  位置是 `../nihongo-fukushuu`、`../japanese-log-local`（雲端 session 可能還用舊名稱），Mac 還沒搬資料夾前是 `local/`。
- 新課跑完 `build-vocab` 就會進題庫：標 `data-kind="sentence"` 的句子進作文，片語和單字進單字（[ADR 0002](docs/adr/0002-card-kind-sentence-phrase-word.md)）。
- 會話課前用 [kaiwa-junbi.html](kaiwa-junbi.html) 的工作表準備，研究見 [docs/research/2026-11-14-native-camp-free-talk.md](docs/research/2026-11-14-native-camp-free-talk.md)。

### TTS — Azure Mayu 預生 mp3，放 Cloudflare R2（2026-12-15 起）＋ speechSynthesis（fallback）

**音檔一律預先生成 mp3，不靠瀏覽器即時合成。** 聲音是 Azure 的 `ja-JP-MayuNeural`（2026-12-15 前是 VOICEVOX 波音リツ）。
音檔**不進 git**，放 Cloudflare R2 的 bucket `nihongo-audio`，網址 `https://audio.nihongo.chialin.me/mayu/<sha256-16>.mp3`。
`audio/` 只是本機快取（`.gitignore`），複習 app 與跟讀頁從這裡讀。設計與免費額度用量見
[docs/superpowers/specs/2026-12-15-audio-azure-r2-design.md](docs/superpowers/specs/2026-12-15-audio-azure-r2-design.md)。

**新增／更新教材發音的工作流：**
1. 可發音元素照舊帶 `data-text="<日文>"`（kanji+kana 混寫即可）。
2. 跑 `node scripts/generate-audio.mjs`：掃全站 `data-text`，增量生成 `audio/<sha256-16>.mp3`。
   金鑰從 1Password 拿（`~/.config/nihongo/azure-tts.env` 只寫位置與區域，舊位置 `local/azure-tts.env` 也讀得到），會跳 1Password 授權。
   免費方案每分鐘最多 20 次請求，腳本一句隔 3.2 秒；新課幾十句約兩三分鐘。
3. 跑 `node scripts/upload-audio.mjs` 上傳新檔到 R2（只傳沒傳過的，記在 `.cache/audio-uploaded-mayu.txt`）。
   需要先 `npx wrangler login` 過一次。**上傳完才 push 課程頁**，不然線上會退回機器音。
4. 聽一下短字有沒有唸錯漢字。唸錯就把那個字和假名加進 `js/tts.js` 的 `YOMI`，重跑 1～3 和 `build-all.sh`
   （2027-01-02 起；**不要改 `data-text`**，複習進度用它當編號，改了那個字會變回沒學過）。單獨一個漢字最容易唸錯：Azure 把 壁 唸成 へき、道 唸成 どう。
   重生同一句會覆寫 R2 上的同名檔，但線上快取一年，**要換掉已上線的音，讓檔名變（加進 `YOMI`）比較可靠**。
- **要指定重音的句子不交給 Azure**（2026-12-21 起）：Azure 可以標日語重音（SSML `phoneme`，`alphabet="sapi"`，片假名加 `'` 或 `+`），但只當參考、不保證照做（2027-01-01 實測 Mayu 的 箸が 標了 は 還是不夠高；Scarlett 聽過後決定維持 VOICEVOX），
  講重音的課裡用來比較的音檔（箸が／橋が／端が 這種），列進 `data/accent-audio.json`（`text` 是 data-text，
  `kana` 用 AquesTalk 記法：`'` 放在重音那一拍後面，平板型放在片語最後一拍後面，`/` 分開片語，長音寫 ティイ 不寫 ー），
  `generate-audio.mjs` 會改用 VOICEVOX（波音リツ）照指定的重音唸，要先開 VOICEVOX app。
  生完可以用 ffmpeg 抽音高確認高低對不對，再上傳。已經上線的音要換，記得改 data-text（例如句尾加或拿掉「。」）讓檔名變。
- 換聲音：`--voice <Azure 聲音名>` 生成、`upload-audio.mjs --prefix <新資料夾>` 上傳、`js/tts.js` 的 `AUDIO_BASE` 換資料夾。
- 舊的 VOICEVOX 還能用：`--engine voicevox`（短字補「。」與讀音比對只在 VOICEVOX 做）。

**雲端 session（手機上的 Claude Code）用 `--cloud` 做音檔**（2026-12-31 起，不需要 1Password 和 wrangler）：
合成和上傳都經過自己的發音服務（Cloudflare Worker，在複習 repo 的 `mcp-azure-tts/`），Azure 金鑰只存在那裡。
通行碼存在雲端環境的 Network secrets，由代理補上，Claude 看不到，**也不要想辦法把它讀出來**。
設定步驟在複習 repo 的 `machi/README.md`〈課程音檔 API〉。
1. 照常寫課程頁、跑 `build-all.sh`、commit。
2. 跑 `node scripts/generate-audio.mjs --cloud --dry-run` 看缺哪些，再跑 `node scripts/generate-audio.mjs --cloud` 生成並上傳，
   不用跑 `upload-audio.mjs`。一句隔 3.2 秒，每天最多 500 句。
3. push 到 `claude/...` 工作分支，請 Scarlett 在預覽網址聽過短字再合併進 `main`。唸錯就加進 `js/tts.js` 的 `YOMI` 再跑一次；
   這個模式不能覆寫或刪除線上的音檔。
4. 列在 `data/accent-audio.json` 的句子要用 VOICEVOX，`--cloud` 會跳過並列出來，回 Mac 再做。
5. 如果 `--cloud` 連不上或不認得通行碼，**只 push 到工作分支、不要合併**，把分支名告訴 Scarlett，回 Mac 做音檔。
6. `build-og.mjs` 在雲端找不到 Chrome 會警告並跳過，新增單字記憶法頁的字時，預覽圖也要回 Mac 再跑一次 `build-all.sh` 補上。

雲端做的音檔不會出現在 Mac 的 `audio/`。複習 app 要用時，在 Mac 跑 `node scripts/generate-audio.mjs --pull` 下載。

**不要印出金鑰**：測試 1Password 或 Azure 時，不要跑會把金鑰輸出到畫面的指令（例如單獨跑 `op read`），只看成功或失敗。

**單音不發音：** 單一假名（`data-text` 只有 1 個 kana）一律不生 mp3、也不綁 click→speak，
kana 卡片純視覺對照。只有單字／句子（含外來語）才有發音。

**客戶端：** 每頁載入 `js/tts.js`，用 `JTalk.speak(text, button, { rate })`。
`JTalk` 先試 R2 上的 `mayu/<hash>.mp3`，播不了才 fallback 到 `speechSynthesis`。

**fallback 的語音偏好（女聲優先，僅在沒 mp3 時生效）：** `Kyoko → O-ren → Hana`，
再退到任一 `ja` 語音；排除男聲 `Otoya`。

**生成參數（寫死在 `scripts/generate-audio.mjs`）：** Azure 回傳 24 kHz WAV，兩段式峰值正規化拉到 -1.5 dBFS
（不要用 loudnorm 去加大聲，會破音），再編成 48 kbps 單聲道 mp3。

Speed slider: `0.5x` to `1.2x`, default **`0.8x`** (slightly slower for learning)。
綁 `.speed-control input` 控制傳給 `JTalk.speak` 的 `rate`。

### EPUB — 給 Supernote A5X 離線閱讀

`node scripts/build-epub.mjs [輸出路徑.epub]`（2026-07-28 新增）把某一天的課程**重新編排**成一本 EPUB，
不是把網頁直接倒出來——章節結構、內容與速記表都手寫在腳本裡（`chapters` 陣列 ＋ `VOCAB`），
要出別天的就改那份資料再跑。

**產物要進版控**：輸出固定放 `epub/`（預設路徑，資料夾不存在會自動建），
並且**跟著 commit** —— `index.html` 的 Log 最上面有一列 `.dl-link` 下載卡直接連過去
（`href="epub/xxx.epub" download`），Cloudflare Pages 直接當靜態檔案送出，不需要另開頁面。
`.gitignore` 只擋根目錄誤產出的 `/*.epub`。
新增別天的電子書時，記得同步加一張 `.dl-link`（它不是 `.lesson-link`，日曆與清單邏輯會略過）。

排版是針對 **Supernote A5X（1404×1872、10.3" E-ink 灰階）** 調的，改動前先理解這些限制：
- **不靠顏色分辨資訊**（灰階螢幕），改用邊框粗細：`.alert` 粗實線左邊、`.note` 雙線左邊
- **不要用底色填滿**，E-ink 上會變成髒網點；只用白底 ＋ 1px 邊框
- 字級一律 `em`（保留裝置自己的縮放）、行距 1.85、插圖寬 32% 並用 `sips` 轉灰階
- 版面用 `<table>` 而非 flex/grid（E-ink 閱讀器支援參差）
- 同時輸出 EPUB3 `nav.xhtml` 與 EPUB2 `toc.ncx`，目次才一定讀得到
- 打包時 `mimetype` 必須是 zip 第一項且**不壓縮**（`zip -X0`），否則部分閱讀器不認

### Design System

#### 字體（全站統一）

從 Google Fonts 載入這三套，全部 serif 風格：
- **Shippori Mincho** — 主要日文字 + 中文標題（標題、`.kana-big`、`.word-ja`、`.phrase-ja`）
- **Noto Serif TC** — 繁體中文正文
- **Cormorant Garamond** — 拉丁字斜體（meta、`.romaji`、`.subtitle`、divider）

不可改成 sans-serif，視覺定調是「文學感／信箋感」。

#### 色票（按類型套用）

每頁 `<style>` 裡的 `:root` 決定主色，`shared.css` 透過 `var(--accent)` 等變數消化掉差異。**只有色票會變，版面結構保持一致**。

| 類型 | 色票（主色） | `--paper` | `--accent` |
|------|------|------|------|
| `index.html` + `lessons/*` | 棕橘 / 茶色 | `#fdf6f0` | `#c96830` |
| `my-name-katakana.html`（自我介紹） | 海軍藍 | `#f2f6fb` | `#2a5f9e` |
| `readings/*`（閱讀筆記） | 深紅 / 暗朱 | `#f4ece0` | `#8b3a3a` |
| `grammar.html` ＋ 它收錄的文法課 | 青碧 / 松葉綠 | `#f2f7f0` | `#3f7a52` |
| `vocab.html`（単語帳） | 小豆／海老茶 | `#fbf3f1` | `#96504b` |
| 生活會話課（`lessons/*` 裡講真實生活情境的課） | 煙燻玫瑰 | `#f8f2f3` | `#94485c` |

> **文法課用青碧色票**（2026-08-11 起）——`grammar.html` 文法書，以及它收錄的每一篇
> `lessons/*` 文法課，都換成青碧，進頁面一眼就知道「這篇在講規則」。
> 檔案仍住在 `lessons/`，只有 `:root` 那行不一樣（註解寫「文法課 — 青碧／松葉綠色票」）。
>
> **新增文法課時要做兩件事**：① 頁面 `:root` 用青碧那組，不要用棕橘
> ② `index.html` 的 `<li>` 掛 `class="lesson-link grammar"`（多一個 `grammar`），
> log 卡片的左邊框才會是綠的。一般課程／單字課／會話練習維持棕橘、不加 class。

#### 漢字注音（Furigana / HTML Ruby）與插圖出處標示

* 生成或編寫任何含漢字標音的頁面（如 `lessons/*`）時，**直接在 HTML 樣板內寫入 `<ruby>漢字<rt>平假名</rt></ruby>` 標籤**。
* 不依賴事後 JS 腳本轉換，維持靜態 HTML 直出的架構。
* `<rt>` 一律標示**平假名 (Hiragana)**，字型顏色由 CSS (`var(--accent)`) 統一發揮調控。
* **ruby / rt 的樣式統一寫在 [shared.css](shared.css)**（`ruby{margin-inline:.25em;line-height:2.1}`、`rt{font-size:.55em;letter-spacing:-.02em}`），舊頁 `<style>` 裡殘留的同名規則會被後載入的 shared.css 蓋掉，新頁不必再抄一份。
* **讀音要逐段對齊，不要整串壓在一個 base 上**——rt 比 base 寬時會往兩側溢出去擠到鄰字。
  例：`<ruby>18<rt>じゅうはっ</rt>歳<rt>さい</rt></ruby>`、`<ruby>29<rt>にじゅうきゅう</rt>分<rt>ふん</rt></ruby>`，
  而不是 `<ruby>18歳<rt>じゅうはっさい</rt></ruby>` 或把數字留在 ruby 外面（`29<ruby>分<rt>にじゅうきゅうふん</rt></ruby>`）。
  熟字訓（20歳＝はたち、一昨日＝おととい）無法拆，維持整組標即可。
* 頁面用了插圖時，`.credit` 要標示來源：`插圖來源：<a href="https://www.irasutoya.com/" target="_blank" rel="noopener">いらすとや</a>（かわいいフリー素材集） ｜ AI 生成客製插圖（AI Generated Illustration）`

`jikan.html`（時間速記表）掛在 `resources.html` 底下，用一般棕橘色票。
（原本的 `vocab-quiz.html` 看圖猜詞測驗已於 2026-08-11 刪除，要撈舊版看 `git log -- vocab-quiz.html`。）

完整變數請看 [shared.css](shared.css) 用到的這組（每頁都要備齊）：
`--paper`, `--paper-deep`, `--ink`, `--ink-soft`, `--ink-mute`, `--accent`, `--accent-soft`, `--accent-pale`, `--line`, `--bg-spot-1`, `--bg-spot-2`。

`index.html` 另外定義兩個對照色，給清單卡片左邊框用：
```css
--reading-accent: #8b3a3a;  /* readings/* 卡片左邊框 */
--about-accent:   #2a5f9e;  /* my-name-katakana.html 卡片左邊框 */
--grammar-accent: #3f7a52;  /* 文法課卡片左邊框；文法課住在 lessons/ 底下，href 前綴分不出來，
                               改用 .lesson-link.grammar 手動標 */
```

#### 類型 → 樣板對照

各類頁面共用 `shared.css` 的這組基礎結構：`.wrap` / `.masthead` / `.back-link` / `.page-title` / `.page-subtitle` / `.speed-control` / `.divider` / `.tip` `.note` `.alert` `.warning` `.mnemonic` / `.compare` / `.play-btn` / `.next-link` / `.acc`（高低アクセント）。

#### 元件開頭的圓章 icon `.ui-ic`（2026-11-07 起）

tip／note／alert／warning／section-title／quiz-title／看解答 `<summary>` 開頭**一律用自製圓章 icon，不放 emoji**。
主色實心圓＋白色和風小物，顏色跟著每頁 `--accent` 走（CSS 在 [shared.css](shared.css)）。

| 元件 | class | 圖 |
|------|------|------|
| `.section-title` | `ui-book` | 卷軸 |
| `.tip` | `ui-tip` | 御守り |
| `.note` | `ui-note` | 付箋 |
| `.alert`／`.warning` | `ui-alert` | 立て札 |
| `.quiz-title`（和練習用的小標） | `ui-quiz` | 毛筆 |
| `<summary>` 看解答 | `ui-ans` | 鑰匙 |

```html
<div class="tip"><span class="ui-ic ui-tip" aria-hidden="true"></span><strong>讀完這篇可以這樣說</strong><br>…</div>
<div class="section-title"><span class="ui-ic ui-book" aria-hidden="true"></span>例句</div>
<summary><span class="ui-ic ui-ans" aria-hidden="true"></span>看解答</summary>
```

- 新的 icon 也要自製 SVG，先做比較頁給 Scarlett 選樣式再套用，不要直接放 emoji。
- 小標前面的主題小圖（🍽️、🚃 這類）還是 emoji，之後要換再另外設計。

#### 生活會話課：煙燻玫瑰色票＋選回答練習 `.chat-practice`（2026-12-17 起）

**生活中發生的事**（剪頭髮、看醫生、跟店員來回對話這類，有一段真實對話可以練的課）用這一套，
是她從三種粉紅 × 三種樣板的比較稿挑的（C 選回答練習 × 煙燻玫瑰）。第一篇是
[kesaki-soroeru](lessons/2026-12-17-kesaki-soroeru.html)。

- **色票**：頁面 `:root` 用煙燻玫瑰那組（註解寫「生活會話課 — 煙燻玫瑰色票」），整組從 kesaki-soroeru 複製：
  `--paper:#f8f2f3;--paper-deep:#ede0e3;--ink:#2f2427;--ink-soft:#52404a;--ink-mute:#7b6268;--accent:#94485c;--accent-soft:#d4a6b3;--accent-pale:#efdfe4;--line:#e3cfd5;--bg-spot-1:#f6ecef;--bg-spot-2:#ecdce1;`
- **log 卡片**：`index.html`、`kamoku.html`、`tenin.html` 的 `<a>` 都掛 `class="lesson-link seikatsu"`，左邊框才會是玫瑰色
  （`index.html` 的 `:root` 有 `--seikatsu-accent`，其他頁 shared.css 直接 fallback 到 `#94485c`）。
- **對話用 `.chat-practice`**（CSS 在 shared.css 最後面，JS 是 `js/chat-practice.js`，頁尾在 `tts.js` 後面載入）：
  店員說的話是左邊白泡泡，下面列回答選項；點選項就換成右邊自己的泡泡並唸出來，可以按「換一句」重選。
  選項帶 `data-note` 時，選了會跳出提醒，用來放「這樣回會被誤會」的說法（例：いいです）。

```html
<div class="chat-practice">
  <div class="cp-turn">
    <div class="cp-scene">洗頭的時候</div>
    <div class="cp-row staff" data-text="かゆいところはありませんか">
      <div class="cp-avatar" aria-hidden="true">店員</div>
      <div class="cp-body">
        <div class="cp-bubble">かゆいところはありませんか？</div>
        <div class="cp-ro">kayui tokoro wa arimasen ka?</div>
        <div class="cp-zh">有哪裡會癢嗎？</div>
      </div>
      <button class="play-btn" aria-label="播放">▶</button>
    </div>
    <div class="cp-opts">
      <div class="cp-hint">選一句回答</div>
      <button class="cp-opt" type="button" data-text="大丈夫です" data-ro="daijoubu desu." data-zh="沒有，不用了。"><ruby>大<rt>だい</rt>…</ruby>です。</button>
    </div>
  </div>
</div>
```

- 對話放在第一段（「一、以〇〇為主軸，先自己選一句回答看看」），後面幾段照舊用單字卡拆開講，單字卡才會進単語帳和複習題庫
  （`.chat-practice` 裡的句子**不會**被 `build-vocab.mjs` 收），所以重要的句子在後面要有一張 `.word-item`。
- 文法課、單字課、一般主題課維持原本的色票，不要套這一套。

#### 高低アクセント `.acc`（2026-08-11 收進 shared.css）

**全站只有這一套重音標記樣式，不要在頁面裡另外自創示意圖**（底線／色塊／階梯圖）。
CSS 在 [shared.css](shared.css)（`.acc` / `.acc-k` / `.ar` / `.ar-legend` / `.acc-note`），新頁直接用 class。

符號照老師板書：`↗` 往上升、`↘` 往下掉、`→` 維持平平的，**箭頭標在它作用的那個音前面**；
平板型兩頭都是 `→`。標記**掛在單字卡 `.word-content` 內**，放在 `.word-romaji` 與 `.word-meaning` 之間。

```html
<div class="word-item" data-text="山">
  <div class="word-content">
    <div class="word-ja"><ruby>山<rt>やま</rt></ruby></div>
    <div>
      <span class="acc"><span class="acc-k"><span class="ar">↘</span>や<span class="ar">↗</span>ま</span></span>
      <span class="acc-note">尾高型</span>
    </div>
    <div class="word-romaji">yama</div>
    …
```

範例見 [kankouchi-he](lessons/2026-08-07-kankouchi-he.html)（尾高／中高／平板三型齊全）與
[masu-kei-tango](lessons/2026-08-11-masu-kei-tango.html)（映画＝→えーが→）。

**唯一的例外**（2026-12-21，她從 [mockups/akusento-lines.html](mockups/akusento-lines.html) 三種比較稿挑了 B）：
專講聲調規則的 [akusento](lessons/2026-12-21-akusento.html) 那一課，箭頭下面另外加了 `.pitch-dots` 點線圖
（每拍一個點，高在上、低在下，往下掉的線橘紅、助詞虛線空心點），用來解釋四種型和て形的差別。
SVG 是寫死在頁面裡的靜態圖，樣式只寫在那一頁的 `<style>`。**其他課照舊只用箭頭，不要加點線圖。**

#### 詞性標籤 `.word-pos`（2026-11-22 起，新字卡片必加）

「本課的新字」的每張 `.word-item` 都要標詞性，放在 `.word-romaji` 之後（有 `.acc` 重音列時放在重音列前面）、`.word-meaning` 之前：

```html
<div class="word-romaji">tozan</div>
<div class="word-pos">名詞（＋する）</div>
<div class="word-meaning">…</div>
```

標籤用這幾種寫法：`名詞`、`名詞（＋する）`（可以加 をします 當動作用的，例：登山・読書・昼寝）、
`動詞（五段）`／`動詞（一段）`／`動詞（不規則）`、`い形容詞`、`な形容詞`、`副詞`、`代名詞`、`連體詞`、`助詞`、`疑問詞`、`接續詞`、
`量詞`（年・月・キロ 這種接在數字後面的）、`接頭語`、`感嘆詞`（はい・いいえ）、`招呼語`（いただきます・すみません 這類固定說法）。
它是獨立的 div，不會寫進単語帳的 meaning 欄。例句卡片不用標詞性，**改標 `data-kind`**（見下）。
⚠️ **沒有詞性的卡一律在開頭標籤加 `data-kind`**（2026-12-12 起，見 [ADR 0002](docs/adr/0002-card-kind-sentence-phrase-word.md)）：
`sentence`（完整句子，有述語、可以單獨說出口：寒かったです、見てください、わかりました，**有沒有句號都算**）、
`phrase`（片語：走っている電車、一日に三回、店内で、反義詞對）、`word`（單獨一個動詞變化 待って、打招呼的固定說法 さようなら）。
複習 app 照這個出題：句子出作文題（組句、打整句），其他出單字題。沒標的卡 `build-vocab.mjs` 會列警告。
例：`<div class="word-item" data-kind="sentence" data-text="昨日、寿司を食べた">`。
⚠️ 詞性也是**文法標籤**的依據（2026-12-12 起）：文法書收錄的課裡，沒有 `.word-pos` 的卡會被 `build-vocab.mjs` 當成例句或變化練習，
自動標上那一課的文法，給複習 app 算文法熟練度（見複習 repo 的 ADR 0001）。
所以文法課的新字一定要標詞性，否則會被算進文法；別的課裡練到某個文法的句子，可以在卡上加 `data-grammar="2026-12-08-shi-shi"`（文法課檔名去掉 .html，多個用空白隔開）手動補標。
2026-11-22 已用 Sudachi 斷詞＋人工校對，把全站舊頁的單字卡一次補齊（句子、片語、「名詞＋です」的卡片沒有標）。
範例見 [tari-tari](lessons/2026-11-19-tari-tari.html)。

#### 記憶小撇步 `.mnemonic`（2026-08-05 新增）

**自己想出來的聯想／諧音記法**用 `.mnemonic`，**貼紙樣式**——2px 圓角外框（`border-radius:16px`）＋ 白底 ＋ 淺色投影，
跟課本內容（棕橘的 `.tip` / `.note` / `.alert`）明確區隔＝「這是我自己的聯想，不是老師教的」。

**分兩種，用顏色區別**（2026-11-07 起）：

| 種類 | class | 顏色 | 標題 |
|------|------|------|------|
| 台語線索：用台語讀音連到日文音讀 | `.mnemonic.taigi` | 紅 `#d92818` | icon `mi-taigi`（對話框）＋ `台語線索 — …` |
| 其他記法：字形、字義、日文詞群、生活情境、語源 | `.mnemonic` | 藍 `#2b6cb0` | icon `mi-memo`（閃光）＋ `我的記憶小撇步 — …` |

```html
<div class="mnemonic taigi">
  <span class="mi mi-taigi" aria-hidden="true"></span><strong>台語線索 — 標題</strong><br>
  內容（裡面的 <span class="compare">…</span> 與 <a> 會自動跟著變色）
</div>
<div class="mnemonic">
  <span class="mi mi-memo" aria-hidden="true"></span><strong>我的記憶小撇步 — 標題</strong><br>
  內容
</div>
```

- **icon 是自製的線條 SVG，不用 emoji**（2026-11-07）：`.mi` 用 CSS mask 畫，顏色自動跟著貼紙（紅／藍）；
  不在貼紙裡時（店員會話帖的 `.memo`、規則框標題）退回該頁的 `--accent`。書籍版 PDF 會把 `.ic` 藏起來，不受影響。
- 內文只是說「台語對不上，所以改用字義記」的，屬於**其他記法**（藍），不是台語線索。
- 新寫的貼紙如果同時有台語和別的記法，拆成兩張，各用各的顏色。（2026-11-07 批次分類時，舊的混合貼紙只要用到台語當線索就歸紅色，沒有拆。）

範例：台語線索見 [doko](lessons/2026-08-05-doko.html) 的「郵便局＝ゆうびん＋台語的局(kiok)」，其他記法見 [directions](lessons/2026-06-01-directions.html) 的「ひがし 的 ひ 就是太陽」。
⚠️ 台羅的入聲調符（U+030D，如 `kio̍k`）在 Klee One / Shippori Mincho 下會顯示成豆腐框，
寫台語拼音時**去掉調符**（`kiok`／`ioh`）。

#### 聯想詞彙 `.rs-*`（2026-11-04 新增）

新單字跟學過的字**唸起來像、共用某段音或某個漢字**時，用這組樣板畫出來（CSS 在 [shared.css](shared.css)）。
有三種，**照當次單字的情況挑**，同一頁可以並用：

| 情況 | 用哪個 | 結構 |
|------|------|------|
| 新字跟以前學過的某個字共用音或漢字（最常見，預設用這個） | D 舊詞接新詞 `.rs-pairs` > `.rs-pair` | 左 `.rs-card.old`（附 `.rs-old` 日期連結回那一課）＋ 中 `.rs-bridge`（`.snd` 共同的音）＋ 右 `.rs-card.new` |
| 新字是兩個字合成的（広い＋場所＝広場、登ります＋口＝登り口） | B 音節積木 `.rs-eq` | 每個假名一格 `.rs-b`，來自第一個字的用 `.c1`（棕橘），第二個字的用 `.c2`（金茶），丟掉的音留白 |
| 同一個音／字尾／漢字已經串起**四個字以上**（〜ぐち、音讀 かい） | C 放射圖 `.rs-hub` | 3×3 格，`.rs-center` 固定在正中間，周圍 `.rs-spoke`（新字加 `.is-new`），最多八格 |

共用的小元件：`.rs-hl`（用粗底線標出共同的音；不用底色，避免蓋到上面的假名）、`.rs-new`（「新」標籤）、`.rs-old`（學過的日期，用 `<a>` 連回那一課）。
範例見 [hiroba-noboriguchi](lessons/2026-11-03-hiroba-noboriguchi.html)（三種都有）。

- 「學過」的字一定要真的在之前的課出現過，日期連結要指到那一頁（跟〈舊詞回連〉同一條規則）。
- 這組樣板只管**日文內部**的聯想；跟台語的聯想照舊寫在 `.mnemonic.taigi` 紅貼紙。

#### 漢字音讀對照（2026-08-05 新增）

[kanji.html](kanji.html) 是**產物，不要手改**——由 `node scripts/build-kanji.mjs` 從全站
`<ruby>` 標音自動產生。課程頁的漢字徽章與頁尾「本課出現的漢字」由 `js/kanji-link.js`
在執行期插入（掛在 `js/site-chrome.js` 上），**新頁不必做任何事**就會自己長出來。

同一個漢字有好幾種唸法、想寫怎麼分辨時，手寫在 `data/kanji-notes.json`（字 → 標題、說明、每種唸法的例字、詳細說明的那一課），
`build-kanji.mjs` 會把它放進漢字頁那個字的讀音上方。例：重。

要讓一個漢字進入這個系統，唯一條件是**在課程頁用 `<ruby>` 標音**。內文裡沒標音的漢字不會被收。

音讀＝`--accent` 棕橘、訓讀＝`#a9762a` 金茶、台語線索＝`.mnemonic.taigi` 紅貼紙，與全站一致。

#### 收尾整理 `.sum-*`（2026-11-08 起，取代「整理成一張表」）

課程倒數第二段（小測驗前面）的整理**不再用 `.joshi-table` 表格**，照內容挑一種樣板（CSS 在 [shared.css](shared.css)）：

| 內容長什麼樣 | 樣板 | 範例 |
|------|------|------|
| 「想說的／句型／例句」一條一條（最常見） | A 句型卡 `.sum-cards` > `.sum-card`（`.want`／`.pat`／`.ex` ＋ `.ro`） | [yori-no-hou-ga](lessons/2026-11-06-yori-no-hou-ga.html) |
| 照規則或詞性分組（く／に、加不加 さ） | B 分成幾堆 `.sum-bins` > `.sum-bin`，例外另放 `.sum-exc` 虛線框 | [kunarimashita](lessons/2026-11-08-kunarimashita.html)、[omosa-kyori](lessons/2026-10-04-omosa-kyori.html) |
| 本身有順序（頻率、遠近、次數） | C 刻度軸 `.sum-scale`，`.sum-zone`（`.neg` 亮琥珀）分段 | [hindo](lessons/2026-08-20-hindo.html) |
| 兩個方向都要對照（詞性 × 時態） | D 變化格 `.sum-grid`，格子帶 `data-h="欄名"`，手機會自動疊成兩欄 | [karakatta-desu](lessons/2026-08-31-karakatta-desu.html) |

- 段落開頭照樣先用 `.lead` 鋪一兩句；標題寫結論（見下方〈中文的寫法〉的收尾句型），不叫「整理成一張表」或「速記表」。
- 例字盡量不要跟正文例句重複，**每個日文都附羅馬拼音**。
- ⚠️ 樣板裡的日文**不要用 `td.col-ja`**——`kanji-link.js` 會在那種格子插漢字徽章，把版面撐亂。

#### 跨頁連結卡 `.next-link`（2026-08-05 統一）

`.next-link` ＋ `.next-kicker` `.next-title` `.next-arrow` `.next-sub` 已收進 **shared.css**，新頁直接用 class，
**不要再寫 inline style**（舊頁 `<style>` 裡的同名副本先留著，會被後載入的 shared.css 蓋掉）。

**同一天的另一堂課**一律加 `.same-day`，kicker 文字固定寫 `— 同一天 / Same day —`：

```html
<a href="2026-08-04-onaka-suita.html" class="next-link same-day">
  <span class="next-kicker">— 同一天 / Same day —</span>
  <span class="next-title">頁面標題 <span class="next-arrow">→</span></span>
  <span class="next-sub">一句話說明</span>
</a>
```

`.same-day` 會把左邊框、kicker、hover 箭頭換成金茶 `#a9762a`（＋淡金底）——跟主色 `--accent`（棕橘 `#c96830`）
同屬暖色系但偏黃，一眼分得出來又不跳出配色。其餘用途的 kicker 文字不限（Related / Prev / 複習 / 前情提要 …），但都維持預設棕橘。

剩下的依「子類型」挑用對應區塊：

| 子類型 | 範例檔 | 主要使用的 CSS 區塊 |
|------|------|------|
| 五十音行 | [a-row](lessons/2026-04-29-a-row.html), [ka-row](lessons/2026-04-30-ka-row.html), [na-row](lessons/2026-05-03-na-row.html), [ha-row](lessons/2026-05-04-ha-row.html) | `.gojuon` + 5×`.kana-card` / `.row-btn` / `.section` + `.section-title` + `.word-item` `.word-content` `.word-ja` `.word-romaji` `.word-meaning` |
| 主題 — 數字 | [numbers](lessons/2026-05-03-numbers.html) | `.number-card` + `.number-big` / `.readings` `.reading-row` `.reading-info` / `.japanese` + `.romaji` / `.count-all` |
| 主題 — 季節 | [seasons](lessons/2026-05-04-seasons.html) | `.seasons` + `.season-card` (spring/summer/autumn/winter) / `.extras` + `.extra-item` / 自有 `.all-seasons-btn` `.small-play-btn` |
| 主題 — 句型／問候 | [ashita](lessons/2026-05-02-ashita.html) | `.category` + `.category-title` / `.phrase` `.phrase-content` `.phrase-ja` `.phrase-romaji` `.phrase-meaning` / `.warning` |
| 文法 — 助詞／音變 | [joshi-wa](lessons/2026-05-10-joshi-wa.html), [joshi-2](lessons/2026-05-10-joshi-2.html), [dakuten-sokuon](lessons/2026-05-09-dakuten-sokuon.html) | `.joshi-table` + `.col-kana` `.col-romaji` `.col-role` `.col-meaning` / `.j-mark`（行內助詞高亮）/ `.vs-grid` + `.vs-col` 對照欄 / `.next-link` 跨頁 |
| 文法 — 詞彙概念（人稱／音讀） | [jinshou](lessons/2026-05-13-jinshou.html), [onyomi-sensei](lessons/2026-05-13-onyomi-sensei.html) | 自製 `.pron-card` / `.job-card`（漢字大＋假名小＋羅馬＋意思的卡片）/ `.kanji-spot` 單字大字解析 / 收尾整理改用 `.sum-grid`（見〈收尾整理 `.sum-*`〉） |
| 假名概念 | [kana](lessons/2026-05-04-kana.html) | 自有 `.tree-box` `.branch-card` (hira/kata) / `.compare-table` / `.example-row` + `.ex-hira` `.ex-kata` |
| 自我介紹（片假名） | [my-name-katakana](my-name-katakana.html) | 自有 `.card`（藍色主題、結構接近 reading hero） |
| 閱讀筆記 | *（已無現存頁，樣式僅存於 git 歷史）* | `.hero` + `.hero-title` `.hero-sub` `.hero-meta` / `.vertical-text` + `.vertical-card` / `.particles` + `.particle` / `.row` + `.kana` + `.translate` / `.grammar` |

#### 插圖（いらすとや）

需要插圖時一律用 **[いらすとや](https://www.irasutoya.com/)**。（原本給多読故事用，多読已於 2026-11-24 刪除；目前只有 EPUB 用到，放 `images/epub/`。）

**規則：**
- **一定要下載自存到 `images/<用途>/`，不要直連他們的 CDN。** 檔名沿用いらすとや原檔名（例如 `study_nihongo.png`），方便回溯出處。
- **只能從 irasutoya.com 本站下載**——他們的 FAQ 明講不要拿第三方網站上的いらすとや圖（「外部のサイトでいらすとやの素材と思われる画像をダウンロードして利用をすることもトラブルの元となりますのでご遠慮ください」）。
- 授權：個人／商業都免費。**商業用途單一作品超過 21 張要付費**——本站是個人學習日誌，不受此限，但別無限制地加圖。禁止「把素材本身當商品轉售」。
- 頁尾要放一行 `.credit` 標示出處（非強制，但該做）。

**找圖的方法**（搜尋頁是 JS 動態載入，抓不到，要用 Blogger JSON feed）：

```bash
curl -s "https://www.irasutoya.com/feeds/posts/default?q=<關鍵字URL編碼>&alt=json&max-results=6"
```

回傳 JSON 裡每個 `entry.content.$t` 內含 `<img src="...">`，那就是圖片網址。網址中的 `/s400/` 是尺寸參數，統一取 `s400` 即可（頁面顯示約 180px 高，s400 足夠清晰）。

> ⚠️ `.japanese` / `.romaji` / `.meaning` 是 shared.css 既有的 class（`.japanese` 為 20px）；`.phrase-ja` / `.phrase-romaji` 是**另一組**給 `.phrase` 用的。兩組別混用，寫錯會變成沒有作用的死碼。

#### 共通 JS 慣例

- 每頁底部都有同一份 TTS init（見下節），並綁定 `.speed-control input` 控制 `rate`
- 每個 `.kana-card`、`.word-item`、`.phrase`、`.number-card` 等元素帶 `data-text="<日文>"`，但只有內層 `.play-btn` 綁 click 發音——元素本身不綁，避免滑鼠拖曳選字複製時誤觸發音
- 五十音行頁多一個 `.row-btn` 把該行 5 個 kana 連著唸；數字頁則用 `.count-all`

## Content Guidelines

### 中文的寫法（所有頁面一律遵守）

頁面的中文要讀起來像**一篇為她寫的教學文章**，用**台灣中文**的寫法與語氣。
語氣與用字的細節（不要賣關子的文案腔、少用破折號、標題不用比喻、時間用絕對說法）
見 [docs/writing-style.md](docs/writing-style.md)，寫頁面前先讀一次。

- **小節標題用一般中文口語說明事情的方式寫**——寫成**完整的句子**，像在跟人講話一樣，
  把那一段的結論講出來。「一、二、三」的編號留著，重點是編號後面那句話。
  ✗ 名詞式標題（「一、七格時間軸」「四、發音：拍子怎麼數」「七、速記表」）看不出那段在說什麼，
  也不要拿數量當主題（「七格」「五個詞」）。

  照段落位置挑句型，這幾組是定案的寫法（見下方兩篇範例）：

  | 段落的角色 | 句型 | 實例 |
  |------|------|------|
  | 開場，先把全部攤開 | 以〇〇為主軸，列出／把…排出來 | 一、以今天為主軸，列出前後幾天的說法<br>一、以頻率高低為主軸，把這組詞排出來 |
  | 講某件事的性質、規律 | 〇〇是…的 | 二、前綴是有規則的<br>三、漢字的唸法是整組配上去的<br>三、每個詞的語感是這樣分的 |
  | 解釋原因 | 〇〇是因為… | 四、唸不順是因為拍子少算了 |
  | 講怎麼用 | …是這樣用的 | 五、放進句子裡是這樣用的 |
  | 要讀者自己比較 | …，差別在哪裡 | 五、同一句話換個副詞，差別在哪裡 |
  | 提醒陷阱 | 有〇個地方容易講錯／有幾種說法特別容易寫錯 | 六、有兩個地方容易講錯 |
  | 收尾（2026-11-08 起不再用表格） | 最後把〇〇放在一起看／分成兩邊：…／照〇〇排一次：… | 六、最後把比較的說法放在一起看<br>八、最後把字分成兩邊：い形容詞用 く，其他都用 に<br>七、最後照頻率高低排一次：あまり 以下句尾要用否定 |

  | 收尾的小測驗 | 換你自己做做看 · Self-Quiz | 八、換你自己做做看 · Self-Quiz |

  小測驗那段的內容規格（3～5 題，**每一題各自附一個 `<details>` 解答**）不變，只是標題也照口語的寫法。
- **開頭第一塊先講主題**：用 `.tip` 寫「讀完這篇可以這樣說」（文法課——`index.html` 掛 `grammar` class 的那些——改寫「讀完這篇可以這樣用」）——先講什麼情境會用到，再說這篇要處理哪幾件事，
  先用一句話講情境，再用 `<ul class="tip-list">` 條列讀完可以做到的事（2026-11-07 起改成條列），每條是完整短句。後面才一段一段展開。
- **每個小節開頭先鋪陳一兩句再帶出重點**，不要一進去就丟表格。
- **內文提到數量用中文**（三拍、四個、兩天前），阿拉伯數字留給真正的數據（時刻、百分比、日期、年份）。
- **寫完要重新校稿一次**再交出去（讀一遍全文抓語意錯誤、不像中文的句子、全形符號不一致）。

範例見 [從大前天到大後天](lessons/2026-08-22-shiasatte.html) 與 [頻率副詞](lessons/2026-08-20-hindo.html)。


- **Language**: Lesson content is in Traditional Chinese (繁體中文) with Japanese text. UI labels mix Chinese, Japanese, and English naturally.
- **Hiragana and katakana** are both allowed in lesson content. Hiragana rows build vocabulary from already-learned kana; katakana row lessons instead pair each kana with its hiragana counterpart and use a few common 外來語 (loanwords, not restricted to learned rows).
- 五十音行（行）課程每頁恰好 5 個 kana：附羅馬拼音、發音重點、單字、用已學 kana 拼出來的簡單句子。
- 主題課程（數字／季節／句型／假名概念）專注在日常實用。
- 閱讀筆記（readings/）拿真實日文短文當素材，標出假名讀法、單字、助詞、文法句型。
- **課後複習小測驗 (Self-Quiz)**：每日課程講義與筆記末尾必須附上「課後複習小測驗（Self-Quiz）」，提供 3~5 題造句或單字翻譯測驗。**一題配一個解答，各自可以開合**（2026-11-03 起）：
  每個 `<li>` 裡放題目，緊接著一個 `<details class="quiz-ans"><summary><span class="ui-ic ui-ans" aria-hidden="true"></span>看解答</summary><p>日文<br>romaji</p></details>`，
  不要把全部答案塞進同一個 `<details>`。範例見 [bunka-no-hi-bouldering](lessons/2026-11-03-bunka-no-hi-bouldering.html)。
  **這些題目也會進複習 app 的「課程小測驗」**（2027-01-01 起，`build-quiz.mjs` 產生 `data/quiz.json`）：解答第一行寫日文、第二行寫羅馬拼音，app 才能自動判對錯；
  解答不是一句日文的（為什麼、差在哪），app 會讓她自己對答案。題目要離開課文也看得懂，不要寫「上面這三句」。
  題目的編號就是作答紀錄的編號，已經上線的小測驗不要調換順序，新題加在最後面。跑 `node scripts/build-quiz.mjs --check` 可以看每題怎麼判斷。

### 音讀連結：漢字音／台語對應（必做）

**每次出現新單字，先檢查它的讀音能不能跟中文漢字音或台語連起來。找得到就一定要
① 在回覆裡告訴 Scarlett，② 用 `.mnemonic.taigi` 紅貼紙寫進頁面。**

日語漢字音（音讀）跟台語都保留了中古漢語的層次，是這個學習者最省力的記憶捷徑——
**判準是「唸出來像不像」**，不是「有沒有推導規律」。2026-12-15 起放寬：**不用整個詞都像，
至少一個字唸起來像就可以寫**，但貼紙要照實說哪幾個字對得上、哪幾個對不上。

| 判準 | 例 |
|------|------|
| ✅ **整個詞都對得上** | 局 kiok → きょく（郵便局・薬局）、写真 sia-tsin → しゃしん、電池 tian-ti → でんち |
| ✅ **至少一個字唸起來像**（日文多一拍 く／き／つ／ち 也算像） | 大学 tai-hak → だいがく（大 一樣、学 多一拍）、韓国 han-kok → かんこく（国 一樣）、学生 hak-sing → がくせい |
| ✅ **同一漢字＝同一音讀** | 会 → かい（会話・教会・会社），一個字認得就整組通 |
| ❌ **只有尾音／某條規律對得上，沒有一個字唸起來像** | 十 tsap → じゅう、平 ping → へい、空 khong → くう、後 hio → ご |

❌ 那類**一律不要寫**。「-ng 收尾到日文變長音」這種說法對怎麼唸完全沒有幫助——
台語 -ng 收尾的字對到 えい／おう／よう 都有，講了還是要一個一個背，等於沒有捷徑。
唸起來不像就別提台語，改用日文內部的詞群（例：じつ ＝ 平日・休日・本日 一組）
或字形／部首／生活情境去記。

**台語讀音一律先查台語萌典再寫**（2026-12-15 起）：網址是 `https://www.moedict.tw/'寫真`（詞前面加半形 `'` 是台語版），
腳本可以查 `https://www.moedict.tw/t/<詞>.json`。資料是教育部《臺灣台語常用詞辭典》。憑記憶寫會出錯
（例：辭典沒收「翕寫真」，拍照是 翕相 hip-siòng；天氣 平常唸白話音 thinn-khì，不是 thian-khì；街 是 ke，不是 kai）。
辭典註明「源自日語」的詞（紹介、電氣、料理 的菜餚義）要照實寫，不要說成台語本來就有。
貼紙裡提到的台語詞**附萌典連結**當出處：`<a href="https://www.moedict.tw/'寫真" target="_blank" rel="noopener">寫真</a>`。

寫法：`.mnemonic.taigi` 紅色貼紙（見上面 Design System）。標題前放 `<span class="mi mi-taigi">`，寫「台語線索 — …」。
唸起來不像、改用日文詞群／字形／情境去記的，用藍色 `.mnemonic`，標題前放 `<span class="mi mi-memo">`，寫「我的記憶小撇步 — …」。
⚠️ 台語拼音**去掉入聲調符**（寫 `kiok` 不寫 `kio̍k`），字型缺該字符會變豆腐框。
⚠️ 對不上就別硬湊——牽強的聯想比沒有更難記。日文固有詞（訓讀，如 たまご・たき）通常
跟漢字音無關，這種就改用字形／部首或生活情境去記。

### 外来語：一定要標來源語言（必做）

**每次出現片假名外來語，都要交代它從哪個語言、哪個字借來的，並點出跟原字的語感落差。**
外來語不是「英文照唸」——借進日文之後常常縮小、位移，或分裂成好幾個詞，只當英文記一定會用錯。

| 要交代的 | 例 |
|------|------|
| 來源語言＋原字 | ガラス ← 荷蘭語 glas（**不是**英語 glass） |
| 跟原字的落差 | プール ← 英語 pool，但日文幾乎只指游泳池 |
| 同源分裂成好幾個詞 | ガラス（材質）／グラス（高腳杯，英語 glass）／コップ（一般杯子，荷蘭語 kop） |

⚠️ **別預設外來語都來自英語，也別預設它是什麼時候進來的**——各語言各有各的年代與領域：

| 年代 | 來源語 | 走的路 | 例 |
|------|------|------|------|
| 16 世紀 | 葡萄牙語 | 傳教士與貿易 | パン（pão）・カステラ・タバコ・テンプラ・ビードロ |
| 江戶 | 荷蘭語 | 長崎出島的**貿易**（通詞、商人） | ガラス（glas）・ゴム（gom）・ギヤマン（diamant） |
| 江戶後期 | 荷蘭語 | **蘭学**（荷蘭文書籍的學術翻譯） | メス（mes）・ピンセット（pincet）・レンズ・アルコール |
| 明治～大正 | 德語 | 醫學（醫學典範從荷蘭轉向德國） | カルテ・アルバイト・ノイローゼ |
| 明治～大正 | 法語 | 藝術與料理 | アトリエ・クレヨン・デッサン |
| 戰後～現在 | 英語 | 幾乎所有新詞 | 絕大多數 |

⚠️ **「荷蘭語來的」跟「蘭学來的」不是同一件事**——荷蘭人 1609 年就到平戶，
蘭学是十八世紀後半才成形的學術活動。日常物品（ガラス・コップ）走貿易線，
醫學器械（メス・ピンセット）才是蘭学線。寫成「經蘭学傳入」之前先想一下這個字
是不是學術詞。

⚠️ 不確定來源就直說不確定，不要猜一個英文字硬套上去。有爭議的也要講明：
例如 コップ 有荷蘭語 kop 與葡萄牙語 copo 兩說。

⚠️ 這條跟上面的音讀／台語連結是**互補**的：漢字詞查漢字音，片假名詞查來源語言，
兩邊都是「這個字為什麼長這樣」的答案，每個新字至少要走過其中一條。

### 舊詞回連：出現過的單字／句型要附連結（必做）

**新頁面用到的單字或句型，如果之前的課教過，一定要連回那一頁。** 這個 log 的價值在於
累積，孤立的頁面等於重學一次。

做法：
1. 寫完頁面後，拿主要單字／句型去全站搜一次：

```bash
grep -rln "練習\|会話\|乗ります" lessons/ readings/ *.html
```

2. 有命中就補連結，二選一：
   - **行內連結**（單一個詞、順帶一提）：`<a href="2026-05-10-joshi-2.html" style="color:var(--accent);">7/29 的課</a>`
   - **頁尾 `.next-link`**（整段概念、值得回頭複習）：kicker 寫 `— Related —`，
     同一天的另一篇則用 `.same-day` ＋ `— 同一天 / Same day —`
3. **雙向連結**：新頁連回舊頁之後，也去舊頁補一張連到新頁的卡（像 7/28 hikkoshi-kaiwa
   的「夫 vs ご主人」補連到 8/4 的「丈夫三種說法」）。舊頁如果還在用 inline style 寫
   連結卡，順手改成 shared.css 的 class 版。


## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the default five triage labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
