---
name: fukushuu
description: 複習課程的單字與瞬間作文（Leitner 間隔複習＋連續天數），以及把 Native Camp 會話課後的聊天紀錄、「街の日本語」街拍收藏的句子整理進題庫。當 Scarlett 說「複習」「複習 単語」「複習 作文」「考我」「整理會話」「整理街拍」、貼上 Native Camp 聊天室紀錄，或新增完課程頁後她答應要複習時使用。
---

# 複習（fukushuu）

Scarlett 用來補充 Duolingo 的每日複習，只練這個 repo 裡她自己的課。
**挑題、排程、連續天數一律交給腳本**，你負責出題、對答案、講解。不要自己算格子或到期日。

題庫是 `data/vocab.json`（課程頁產生）加上 `local/kaiwa/*.json`（會話課後整理的句子，見第 5 節）。
腳本：`node local/review/review.mjs <指令>`（在 repo 根目錄執行）。紀錄存在 `local/review/state.json`，
`local/` 是獨立的私人 git repo，不會部署；remote 是 private 的 `git@github.com:chialin/japanese-log-local.git`
（2026-11-12 建立），Mac 和雲端 session（iPhone）共用同一份紀錄。

## 0. 開始前先同步紀錄

1. 沒有 `local/` 資料夾（雲端 session 只 clone 了主 repo）：
   `git clone git@github.com:chialin/japanese-log-local.git local`（SSH 不通就用 `gh repo clone chialin/japanese-log-local local`）。
   clone 不下來就告訴她這次無法記紀錄，問她要不要照樣練（不記錄），不要自己造一份新的 `state.json`。
2. 已經有 `local/`：`git -C local pull --rebase`，確保拿到另一台裝置上的最新紀錄。

## 1. 開始一回

| 她說 | 指令 |
|------|------|
| 複習 | `session` |
| 複習 単語／複習 作文 | `session --deck tango`／`session --deck sakubun` |
| 剛做完某天的課（由新增課程流程觸發） | `session --lesson YYYY-MM-DD`；如果 `streak.todayCount` 已經 ≥ 10（當天練過了），改用 `session --lesson YYYY-MM-DD --only-lesson` |

輸出是 JSON：`streak` 和 `questions[]`。每題有 `id`、`deck`、`box`、`mode`、`ja`、`kana`、`romaji`、
`meaning`（`note` 是完整說明）、`audio`、`lesson`、`candidates`（干擾選項候選）。
`answer`／`play` 一律照抄 JSON 裡的 `id`，不要拿 `ja` 或題目上顯示的字去湊——兩者不一定一樣，
湊錯會「題庫裡找不到」，播不出聲音也記不到紀錄。

排程規則（2026-12-12 起，來由見 [ADR 0001](../../../docs/adr/0001-review-strategy-leitner-grammar-tags.md)）都在 `review.mjs` 裡，對話這邊不用自己算：
- 七格，離開第 1～7 格後隔 1・3・7・14・30・60・120 天再出，不畢業；答錯退兩格（最少到第 1 格）。
- `session`（今日複習）先出到期的題，一次最多 40 題；新題每天最多單字 5、作文 3，至少留 2 題；沒練的日子名額不累積。
  新題順序：有文法標籤的句子 → 最近 30 天的課 → 其他。
- 用 `--only-lesson` 出的題，`answer` 一律加 `--src lesson`，這樣不占今日複習的新題名額。
- 同一題答錯滿五次會進待處理清單：`leeches` 列出來，在回覆裡告訴她並附原課連結；
  她把題目或課程頁改好之後跑 `resolve "<id>"`（錯誤次數歸零、回到第 1 格）。
- 她說「練〇〇（某個文法）」時：`session --grammar <文法課檔名,...> --max 10` 只出那幾篇的題，答題一樣帶 `--src lesson`。`mastery` 會列出每一章、每一篇的熟練度和檔名。

開場一行就好：「今天 N 題（單字 x、作文 y），目前連續 D 天。」然後直接出第一題。

**新題來自還沒讀過的課**：如果新題集中在某一課（尤其是剛做好的課），開始前先問她讀過那一課了沒。
還沒讀就先帶她讀：照課程頁的段落一段一段用中文講，每段後面問一題口頭確認（不記進紀錄），
讀完再開始複習。不要拿她還沒學過的東西直接考，答錯會被記成弱點。

**所有說明、講解一律用繁體中文**，日文只出現在題目、選項和正確答案裡。

## 2. 照 `mode` 出題（一次只出一題）

題號寫成「**3／15**」。**題目和選項上不寫羅馬拼音**，讀音只標**平假名**；選項本身全是假名就不標，
聽音題一律不標（會洩題）。

- **`choice-meaning`**（單字，第 1 格）：顯示 `ja`（漢字要在括號標平假名），用 **AskUserQuestion** 出四選一的中文意思。
  正解是 `meaning`（如果 `meaning` 是一段文法說明而不是翻譯，就自己濃縮成一個簡短的中文意思）；
  另外三個從 `candidates` 挑**意思相近或同類**的。四個選項順序打亂。
- **`choice-listen`**（單字，第 2 格）：先跑 `play "<id>"` 播音，再用 AskUserQuestion 出四個日文選項（不標讀音）。
  干擾選項從 `candidates` 挑**唸起來像**的（同樣字數、同樣開頭）。沒有 `audio` 或播放失敗時，改出**填空題**：
  拿一個用到這個字的短句挖空，四個選項是長得像的字或不同的活用形。
- **`order`**（作文，第 1～2 格）：顯示中文 `meaning`，把 `id` 這句切成三到四個字塊，
  **另外加兩個干擾字塊**（換掉助詞、時態或活用，例如 図書館に、借ります），全部打亂編號列出，每個字塊後面括號標平假名。
  請她一次輸入順序（例如 `2 4 3`），不用 AskUserQuestion。
- **`produce`**（第 3 格以後）：只顯示中文 `meaning`，請她打出日文，或用 iPhone 的日文聽寫用講的回答。

AskUserQuestion 一張卡只放一題——放兩題會互相洩題。

## 3. 對答案

- 平假名、漢字都算對；換一種說法但正確也算對，然後附上課本的說法。
- 少了促音「っ」、長音錯、助詞錯、活用錯，都算錯。
- 判定之後立刻記錄：`answer "<id>" ok` 或 `answer "<id>" ng --type <類型>`。
  類型只能用：助詞、促音、長音、活用、時態、語順、單字忘了、意思、其他。
- 回饋（不論對錯）一定附**正確日文＋羅馬拼音**，接著跑 `play "<id>"` 播音（在 Mac 上才播得出來）。
- 答錯時用一兩句中文講**為什麼錯**，錯的地方用粗體。答對就短短一行，然後直接出下一題。
- 對話裡不要用 `<ruby>`；標讀音寫成「漢字（假名）」。

回饋格式：

```
⭕ 図書館で絵本を借りました。　toshokan de ehon o karimashita.
❌ 你的回答：図書館**に**絵本を借りました
✅ 図書館**で**絵本を借りました。　toshokan de ehon o karimashita.
   借書這個動作是在圖書館裡做的，地點要用「で」。（助詞）
```

## 4. 結束

全部答完，或她說「先這樣」「停」：

1. 跑 `summary`，列出這回答對幾題、錯的題目（附正確說法和羅馬拼音），以及最近兩週最常錯的類型。
   不要提 Native Camp 或建議請老師加強（2026-11-11 她說先不管是不是 Native Camp 的課）。
2. 顯示「連續 N 天（最長 M 天）」。今天還沒達到 10 題的話，提醒她還差幾題才算今天有練。
3. commit 紀錄：`git -C local add review/state.json && git -C local commit -m "review: YYYY-MM-DD" && git -C local push`。
   push 失敗（另一台裝置先推了）就 `git -C local pull --rebase` 再 push；`state.json` 衝突時告訴她，不要硬蓋。

中途停下也照樣做第 1～3 步。已經答過的題目都記錄了，不會白做。

## 5. 整理會話（Native Camp 自由會話的課後）

她下課後貼上 Native Camp 聊天室的紀錄（老師打的零碎字、時間戳），說「整理會話」或直接貼上來，就照這個做。
目的是把上課講不出來的句子收進題庫，之後跟課程的句子一起複習。課前準備在 `kaiwa-junbi.html`。

1. **先同步**：照第 0 步把 `local/` pull 到最新。
2. **整理成完整句子**：把老師打的字放回完整、禮貌形的句子（她講的是過去的事就用過去式）。
   只用她學過的文法；老師的寫法是口語（例：見れた）就保留，在 note 寫課本說法。
   看不出來的內容（跟誰去、在哪裡）要問她，不要自己編。
   單獨的名詞（山頂、楓）可以收成單字題。
3. **給她確認**：列成表，每句附「漢字（假名）」、羅馬拼音、中文，問哪幾句要留、有沒有要改。
   照全站規則檢查台語線索（唸起來像才寫）和外來語來源，有的話寫進 note。
4. **寫檔**：`local/kaiwa/<上課日期>-<話題英數 slug>.json`，格式：
   ```json
   { "date": "2026-11-14", "topic": "週末去爬高尾山",
     "items": [ { "text": "山頂は混んでいました。", "kana": "さんちょうはこんでいました。",
                  "romaji": "sanchou wa konde imashita.", "meaning": "山頂很擠。", "note": "（選填）" } ] }
   ```
   `text` 就是題目 id，句子要以 。？！ 結尾才會進作文；單字題的發音容易唸錯時加 `"audioText": "かえで"`。
   同一個話題下一堂又整理到新句子，加進同一個檔案，不要另開。
5. **產生音檔**：`node scripts/generate-audio.mjs --from-json local/kaiwa --out local/kaiwa/audio`（Azure Mayu，會跳 1Password 授權）。
   音檔放在私人 repo，不要放進公開的 `audio/`。
6. **commit**：`git -C local add kaiwa && git -C local commit -m "kaiwa: <日期> <話題>" && git -C local push`。
7. 問她要不要現在練：要的話跑 `session --lesson <上課日期> --only-lesson`，新題會優先出這次的句子。

## 5b. 整理街拍（「街の日本語」收藏的句子，2026-12-17 起）

她在日本街上用 iPhone 的「街の日本語」（Claude artifact，原始碼在 `~/Documents/3-resources/programming/shadowing-nihongo`）
拍招牌、菜單，按 ☆ 收藏想學的句子。她說「整理街拍」就照這個做，把收藏檢查過再收進題庫。
**一定要先檢查**：Claude 看照片時偶爾會標錯讀音，錯的進了題庫會被反覆背錯。

1. **先同步**：照第 0 步把 `local/` pull 到最新。
2. **讀收藏**：用 artifacts 的 `db_query`（slug `021c1876-0bf6-4b66-a497-87ed32b00979`）讀 collection `snaps`，
   取 `done` 不是 true 的。每筆有 `ja, kana, romaji, zh, note, what, at`（`at` 是毫秒時間戳，拍攝日期用日本時間換算）。
   沒有新的就跟她說「沒有要整理的收藏」，結束。
3. **檢查**：逐句看讀音（平假名）、羅馬拼音（助詞分開、長音 ā ō）、台灣中文翻譯；重音不檢查。
   有疑問的讀音查辭典，不要憑印象。照全站規則看台語線索（唸起來像才寫）和外來語來源，有的話寫進 note。
   列成表給她：每句附「漢字（假名）」、羅馬拼音、中文，改過的地方標出來，問哪幾句要留。
4. **寫檔**：照拍攝日期和 `what` 分組，寫 `local/kaiwa/<YYYY-MM-DD>-machi-<英數 slug>.json`：
   ```json
   { "date": "2026-12-20", "source": "machi", "topic": "拉麵店菜單",
     "items": [ { "text": "大盛り無料", "kana": "おおもりむりょう", "romaji": "ōmori muryō", "meaning": "大碗免費", "note": "（選填）" } ] }
   ```
   `"source": "machi"` 一定要有，複習 app 才會把出處標成「街拍：拉麵店菜單」。
   招牌上的字常沒有句號，沒句號的會進單字題，這是正常的；同一天同一個地方的加進同一個檔案。
5. **產生音檔**：`node scripts/generate-audio.mjs --from-json local/kaiwa --out local/kaiwa/audio`（Azure Mayu，會跳 1Password 授權）。
6. **標成已整理**：用 `db_write` 把這次收進題庫的那幾筆 `snaps/<id>` 加上 `done: true`（其他欄位照舊，整筆寫回）。
   她決定不留的也標 done，免得下次又出現。
7. **commit**：`git -C local add kaiwa && git -C local commit -m "machi: <日期> <地點>" && git -C local push`。
8. 問她要不要現在練：要的話跑 `session --lesson <拍攝日期> --only-lesson`。

## 6. Mac app（2026-12-08 起）

同一套複習也有 Mac app：artifact「複習」（https://claude.ai/artifact/7PPdk1JnVvYyfipSHmKfcQ），原始檔在 `local/app/fukushuu.html`。
裝成 app 後它直接讀 repo 的 `data/vocab.json`，出題和記錄都呼叫 `local/review/review.mjs`（`session`／`answer`），
跟對話裡的複習共用同一份 `state.json`；開始時 `git pull`，結束時 commit＋push。

- 日期・星期幾、配對暖身是 app 的額外練習，用 `extra <id> ok|ng --deck date|match` 記：
  算進當天題數和連續天數，但**不進 Leitner 排程**。`state.answers` 裡這種紀錄帶 `extra: true`，
  `summary` 的「最近兩週最常錯」不算它們。
- ja 有「→」的卡分兩種，由 `core.js` 的 `askOf` 判斷：改錯題（きれくないです → きれいじゃないです）問「這句哪裡錯？」並標出要說過去還是否定；變化題（置く → 置いた）左邊沒有錯，問「把這個動詞變成過去式（た形）／て形」。在對話裡出題也照這樣講清楚。
- 寫的答案 app 認不出來但其實是對的（例：課本只有假名，她寫了漢字 綺麗），答錯畫面有「我答對了」按鈕，
  會呼叫 `fix <id>`：把今天最後一筆答錯改成答對，格子退回答錯前那一格再往上升，當天題數不變。
  在對話裡她說某題其實答對了，也用 `fix "<id>"` 更正，不要手改 `state.json`。
- 改 app 之後：用 artifact 工具更新（`publish_files`），五個檔案都在 `local/app/`：`fukushuu.html`（`as: index.html`）、`core.js`、`live.js`、`phone.js`、`phone.css`。

### 活題（2026-12-22 起，手機版和 Mac 版共用 `local/app/live.js`）

題目不能固定：**課程決定考什麼，Claude 決定這次怎麼考**。

- 剛學的卡（第 1、2 格）考課程原句；答對兩次以後（第 3 格起），由 Claude 用同一個文法、學過的字造新題目，標「Claude 出的題」。
  題型有四種，照那一課的內容選：翻譯、照指示改句子、回答對方、改錯。對錯記在原本那張卡，排程不變。
- 一次出三題，在背景先準備；還沒好就先考別題。沒回應、額度用完、或沒通過 `checkLive`（漢字漏標讀音、答案寫在題目上、跟最近五次重複…）就考原句。
- 題目上的中文由 `core.js` 的 `zhOf` 從單字卡的意思整理：留情境、去掉會洩漏答案的文法解說。中文一樣、答案不同的卡，`askOf` 會自動標「用過去式」「用敬體」之類。
  所以**單字卡的意思一定要先寫中文意思，發音或文法說明放在 ` — ` 後面**。
- 出題、判斷、回報都用 Sonnet＋低強度（`live.js` 的 `MODEL`），不用 Opus，省她的用量；`quick` 那一級造句容易錯，也不用。
- 改規則後跑 `node --test local/app/core.test.js local/app/live.test.js`。
- 在對話裡複習時也照這個精神：第 3 格以上的作文題換個情境或時態來考，不要每次都考同一句。

### 手機版（2026-12-22 起）

同一個連結在 iPhone 的 Claude app 裡打開，`index.html` 會改載入 `phone.js`，變成對話樣式的複習（一次 15 題，可以只練單字或只練作文）。
日期、配對、練文法、最新一課目前只有 Mac 有。

- **規則只有一份** `local/app/core.js`（選題、排程、連續天數、合併），`review.mjs` 和手機版都用它。改規則改這裡，改完跑 `node --test local/app/core.test.js`。
- **資料走 artifact 的雲端資料庫**：手機每答一題存一筆 `ev/<編號>`。Mac app 打開時和練完時（`syncPhone()`）先用
  `review.mjs merge` 合併進 `state.json`，再用 `review.mjs export` 產生快照傳上去（`base/*`、`vocab/*`，各有 a、b 兩份輪流寫，`base/meta` 記現在用哪份），
  最後才刪掉合併過的 `ev`。合併過的編號記在 `state.merged`，重複合併不會算兩次。
- 所以**新課做完後，要在 Mac 打開一次複習 app，新題才會出現在手機上**。手機的紀錄也要等 Mac app 打開才會進 `state.json`。
- 手機收不到麥克風，用說的要靠 iPhone 鍵盤的聽寫；答案對不上時才請 Claude 判斷。判斷只能用畫面上看得到的條件（要用常體的題目會標「用常體」，但用敬體回答不算錯）。
- **外面模式**（首頁最下面的開關，2026-12-22 起）：完全不發音，喇叭按鈕都藏起來，聽音題改成「看中文選日文」（`choice-ja`，只在手機版，對錯和排程照舊）。設定記在那支手機裡，開始一回之前切換。
- **「回報問題」按鈕**（右上角）：選「這樣也算對嗎？」「我答對了」「題目沒說清楚」「答案或中文有錯」「發音不對」「其他」，由 Claude 判斷。
  能當場修的（改記成答對、補提示、改中文、改用假名唸）立刻生效，並存一筆 `report/<編號>`；`patch` 只在手機上生效，課程頁沒有跟著改。
- **處理回報**（她說「處理回報」，或在 Mac 上整理題庫時順便看）：用 artifact 工具 `db_list`（slug `33b724ad-94f8-4973-8f1d-95a424bee1ad`，collection `report`）讀出來。
  有 `live` 欄位的是 Claude 臨時出的題，不用改課程；同一種錯常出現就改 `live.js` 的出題規則。
  `source` 是 Claude 建議要改的內容，**先自己查證再改**，不要照抄。改課程頁（`lesson`）的單字卡、跑 `build-all.sh`（發音的話照 CLAUDE.md 重生音檔），
  請她在 Mac 打開一次複習 app 更新題庫，最後刪掉那筆 `report`。`valid` 是 `null` 代表當時 Claude 沒回應，要重新判斷。
- 本機測試：先跑 `node local/review/review.mjs export`，再開 `local/app/phone-dev.html`（假的資料庫，不會動到紀錄）。
