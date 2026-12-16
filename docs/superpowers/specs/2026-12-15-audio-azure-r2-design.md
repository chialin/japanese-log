# 音檔換成 Azure Mayu，並搬到 Cloudflare R2

日期：2026-12-15

## 為什麼要做

- 想把全站發音從 VOICEVOX（波音リツ）換成 Azure 的 `ja-JP-MayuNeural`，音質比較自然。
- mp3 佔 repo 約 74%。每次整批重生，舊檔都永久留在 git 歷史裡，repo 只會越來越大。
  換聲音等於整批重生一次，正好趁這次把音檔移出 git。

## 決定

音檔不再進 git，改放 Cloudflare R2，用自訂網域送出：

```
https://audio.nihongo.chialin.me/mayu/<sha256(text) 前 16 字元>.mp3
```

- **聲音名稱放在路徑**（`mayu/`），不放進 hash。檔名演算法不變，`tts.js` 只要換 base 網址；
  以後再換聲音，換一個資料夾名稱即可，不會播到瀏覽器快取裡的舊聲音。
- **自訂網域，不用 `r2.dev`**：自訂網域走 Cloudflare CDN 快取，`r2.dev` 不快取而且有流量限制。
  `chialin.me` 的 DNS 已經在 Cloudflare，可以直接綁。
- 上傳時設 `Cache-Control: public, max-age=31536000, immutable`、`Content-Type: audio/mpeg`。
  檔名就是內容的 hash，內容變了檔名就變，可以放心快取一年。
- 用 `<audio>` 播放不需要 CORS，R2 不必設 CORS 規則。

## 各部分怎麼改

### scripts/generate-audio.mjs

- 加 `--engine azure|voicevox`，**預設 azure**。VOICEVOX 的程式碼保留（`--engine voicevox`）。
- Azure：金鑰照複習 app 的做法，從 `local/azure-tts.env` 讀 `AZURE_KEY_REF`（1Password 位置）與
  `AZURE_REGION`，用 `op read` 取金鑰，只放在記憶體、不印出。聲音預設 `ja-JP-MayuNeural`，`--voice` 可換。
- 向 Azure 要 `riff-24khz-16bit-mono-pcm`（WAV），沿用現有的兩段式峰值正規化（-1.5 dBFS），
  再編成 **48 kbps 單聲道 mp3**（現在是 128 kbps 立體聲，檔案會小很多）。
- 免費方案（F0）有每分鐘請求數上限：一次只送一句，句與句之間至少隔 3.2 秒，
  遇到 429 照 `Retry-After` 等待後重試。整站 2229 句約兩小時，放背景跑。
- 本機輸出仍是 `audio/<hash>.mp3`。`audio/` 改成**本機快取**（`.gitignore`），
  複習 app 與跟讀頁照舊從本機讀，不用改。
- VOICEVOX 那套「短字補『。』、比對讀音」只在 `--engine voicevox` 時做。Azure 一樣可能把短字的漢字唸錯，
  聽到唸錯的處理方式不變：把 `data-text` 改成假名、刪掉那個 mp3、重跑。

### scripts/upload-audio.mjs（新增）

- 用 `npx wrangler r2 object put` 把 `audio/*.mp3` 傳到 bucket `nihongo-audio` 的 `mayu/` 底下。
- 已上傳的檔名記在 `.cache/audio-uploaded.txt`，只傳新的；`--all` 整批重傳。
- 同時開幾個上傳，2229 個檔幾分鐘內傳完。

### js/tts.js

- `AUDIO_BASE` 改成 `https://audio.nihongo.chialin.me/mayu/`。
- 載入時在 `<head>` 插一個 `<link rel="preconnect">` 到音檔網域，第一次按播放時不用等建立連線。
- 找不到檔案時退回 `speechSynthesis` 的行為不變。

### 部署與 repo

- `git rm -r --cached audio`，`.gitignore` 加 `/audio/`。
- **順序**：先產生、上傳、確認 R2 網址播得到，才 commit 並 push 新的 `tts.js`。
  Cloudflare Pages 一 push 就部署，提早 push 會讓線上發音全部退回機器音。
- 文件：CLAUDE.md 的 TTS 段落、記憶檔改成新流程。

### 清 git 歷史（另外確認後才做）

線上確認沒問題後，用 `git filter-repo --path audio --invert-paths` 清掉歷史裡的 mp3，再 force push。
這會改寫整個歷史，要先跟 Scarlett 確認。另外 `.git` 裡約 681 MB 的未打包物件，可以用 `git gc` 收掉。

## 免費額度用到多少

數字查自官方頁面（2026-12-15）：[R2 計價](https://developers.cloudflare.com/r2/pricing/)、
[Azure Speech 計價](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/)、
[Azure Speech 配額](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/speech-services-quotas-and-limits)。
全站目前有 2229 句要發音，共 18,199 字，其中漢字 4,256 個。

### Cloudflare R2（每月免費額度）

| 項目 | 免費額度 | 本站用量 | 佔額度 |
|------|------|------|------|
| 儲存空間 | 10 GB | 2229 個檔 × 約 15 KB ≈ 35 MB | 約 0.3% |
| 寫入（Class A，上傳一個檔算一次） | 100 萬次 | 整站上傳一次 2229 次；平常一堂新課幾十次 | 約 0.2% |
| 讀取（Class B，從 R2 拿一個檔算一次） | 1000 萬次 | 見下方說明 | 幾乎是 0 |
| 流量（egress） | 不收費 | — | — |

- 讀取：音檔走自訂網域，大部分播放會由 Cloudflare 的快取送出，不會回 R2 拿檔。
  就算每按一次播放都算一次讀取，也要一個月按一千萬次才會超過。
- 刪除檔案不收費。
- 超過以後的價格：儲存每 GB 每月 0.015～0.0185 美元，寫入每百萬次 4.5 美元，讀取每百萬次 0.36 美元。
  以本站的量，就算超過也是每個月幾分錢。

### Azure Speech（免費方案 F0，每月）

| 項目 | 額度 | 本站用量 | 佔額度 |
|------|------|------|------|
| Neural 語音合成字數 | 50 萬字 | 整站重生一次約 22,500 字 | 約 4.5% |
| 請求速度 | 每 60 秒 20 次（不能調高） | 腳本句間隔 3.2 秒，約每分鐘 18 次 | 在限制內 |

- 計費字數：標點、空格都算；**漢字一個算兩個字**。SSML 的 `<speak>`、`<voice>` 標籤不算。
  全站 18,199 字加上 4,256 個漢字多算的一份，約 22,500 字。
- 也就是說，一個月內整站重生二十次左右才會用完。平常一堂新課只新增幾十句、幾百字。
- F0 用完不會自動扣款，當月剩下的請求會被拒絕，等下個月重置。

## 要 Scarlett 自己做的事

1. Cloudflare 後台開通 R2（免費額度內不收費，但 Cloudflare 要求先登記付款方式）。
2. `npx wrangler login`，在瀏覽器授權。
3. 執行時 1Password 會跳出授權，讓腳本讀 Azure 金鑰。

## 不做的事

- 即時合成（Cloudflare Worker 轉接 Azure）：以後想省掉產生音檔的步驟再做，可以直接接在這個 R2 上。
- 私人 repo `local/kaiwa` 的會話音檔照舊放在 `local/`，不上 R2。
