# 學會的東西還會再出現嗎：間隔複習的「畢業」與文法路線怎麼排

## 1. 執行摘要

Scarlett 問：「學會的東西是不是就不會再出現了？像現在式之後是過去式，那接下來是什麼？」這其實是兩個問題：一個是**複習排程**（一個字或一個句型練熟以後，還要不要繼續考），一個是**課程路線**（文法照什麼順序往下學、怎麼知道該學下一個）。這份研究對照 WaniKani、Bunpro、Anki／FSRS、Duolingo 這四個系統的官方文件與公司發表的論文，再對照《げんき（Genki）》與《みんなの日本語（Minna no Nihongo）》的官方目次，最後整理成可以拿來討論的設計選項。

研究得到四個主要結論：

- **「畢業」有兩派做法，兩派都有官方根據。** WaniKani 與 Bunpro 讓字或文法走完固定的格子就「燒掉」或「精通」，之後不再出現（Bunpro 另外提供可選的模式讓精通的項目每六個月回來一次）。Anki／FSRS 和 Duolingo 則沒有畢業，只讓間隔越拉越長，或讓「熟練度」隨時間衰退、提醒你回去練。她目前的設計（第 5 格每 30 天永遠重複）屬於第二派，但間隔不會再往上長，這點兩派都沒有。
- **Bunpro 是以「文法點」為單位在記熟練度，每次複習換一句新的例句。** WaniKani 與她目前的 app 是以「單一項目」（一個字、一個句子）為單位。Duolingo 的 HLR 模型以「詞＋文法標記」（lexeme tag，例如某動詞的動名詞形）為單位，再把它們平均成一個技能的熟練度。
- **解鎖下一段內容的規則都很具體。** WaniKani 是「本級九成的漢字到 Guru 才升級」；Duolingo 舊版技能樹是「上一排每個技能都完成 Level 0 才解鎖下一排」，2022 年後改成一條線、把複習直接排進路線裡。在た形（ta-kei）之後，《げんき》與《みんなの日本語》兩本主流教材接下來都是：普通形（futsuu-kei）→ 〜と思います（to omoimasu）→ 名詞修飾 → 可能形 → 〜たら（tara）等條件句，順序大同小異。
- **題型從「認得」升到「自己說出來」，Duolingo 與研究都支持，但研究也指出「練哪個方向，就強在哪個方向」。** 只練選擇題的話，自己造句的能力不會自動長出來；而且「答對一次就不再考」在實驗中對長期記憶不利。

## 2. 背景與脈絡

複習 app 的規則寫在 `local/review/review.mjs`：

| 項目 | 現況 |
|------|------|
| 排程 | Leitner 五格，離開第 1～5 格後分別隔 1／3／7／14／30 天再出（`INTERVALS = [1, 3, 7, 14, 30]`） |
| 第 5 格 | 答對後留在第 5 格，30 天後再出，**永遠不畢業** |
| 答錯 | 直接回第 1 格 |
| 題庫 | `data/vocab.json` 裡的單字與句子（從課程頁的字卡抽出來），加上 `local/kaiwa/*.json` 的會話句。**沒有「文法點」這個單位** |
| 題型 | 跟著格子升級：単語（tango）第 1 格看日文選中文、第 2 格聽音選日文、第 3 格起看中文自己打日文；作文（sakubun）第 1～2 格字塊排序、第 3 格起自己打或說 |

新的課程內容有兩個來源：她實際上的課，以及手排的文法書 `grammar.html`。文法書目前十一章＋附錄，共 66 篇，照「先學的、後面會用到的放前面」排：句子的骨架 → こそあど（ko-so-a-do）→ ある／いる（aru / iru）→ 動詞和ます形（masu-kei）→ 過去・現在・進行中 → 頻率 → 形容詞 → 比較 → て形（te-kei）→ た形（ta-kei）→ 會做・想做。

所以她的問題可以拆成兩半：

1. 第 5 格的東西會一直每 30 天回來，這樣對嗎？別的系統怎麼處理「學會了」？
2. 第十一章之後要接什麼？誰來決定「可以往下學了」？

## 3. 研究問題與發現過程

| 問題 | 查了什麼 |
|------|------|
| 一、學會的東西會不會停止複習 | WaniKani 官方知識庫、Bunpro 官方支援頁與官方公告、Anki 官方手冊、FSRS 開源專案 wiki、Duolingo 的 ACL 2016 論文與官方部落格 |
| 二、文法路線怎麼排、怎麼解鎖 | Duolingo 部落格（路線改版、CEFR、Duolingo Score）、Bunpro 牌組說明、WaniKani 升級規則、《げんき》第三版官方大綱、《みんなの日本語》與《いろどり》的文型對照表 |
| 三、熟練度記在「文法點」還是「單一項目」 | Bunpro 官方說明、Duolingo HLR 論文、Birdbrain 部落格 |
| 四、題型怎麼隨熟練度升級 | Duolingo 部落格與 EDM 2021 論文；記憶與二語習得研究（Karpicke & Roediger 2008、Kang 等 2007、Pyc & Rawson 2009、Steinel 等 2007） |

原則上只用一手資料（官方文件、公司論文、出版社目次、期刊論文）。少數地方只找得到摘要或二手整理，會在內文標出來。

## 4. 技術分析

### 4.1 學會的東西會不會停止複習

#### WaniKani：走完九格就「燒掉」，不再出現

WaniKani 官方知識庫列出九個階段與間隔（第 3 級以後）：Apprentice 1～4 分別隔 4 小時、8 小時、1 天、2 天；Guru 1 隔 1 週、Guru 2 隔 2 週；Master 隔 1 個月；Enlightened 隔 4 個月；最後是 Burned。第 1、2 級的 Apprentice 間隔比較短。官方原文說 Burned 的項目「no longer show up in reviews」，也就是不再出現在複習裡。如果覺得自己其實忘了，可以在該項目頁面手動「unburn」，項目會回到 Apprentice（[WaniKani: SRS Stages](https://knowledge.wanikani.com/wanikani/srs-stages/)）。

重點：**畢業是自動的，回鍋是手動的。** 從第一次學到燒掉，把各段間隔加起來最短也要將近六個月。

#### Bunpro：十二次後「精通」，可選擇讓精通的項目每六個月回來

Bunpro 官方說明寫，每個文法點總共有十二個 SRS 間隔，走完就算「mastered」（官方直接說這等於 WaniKani 的「burned」）。間隔是 4 小時、8 小時、24 小時、2 天、4 天、8 天、2 週、1 個月、2 個月、4 個月，最後 6 個月（[Bunpro: General Settings Overview](https://bunpro.jp/support/account/General-Overview)）。官方也提供手動把文法標成「已知」的按鈕，按下去會直接設成 SRS 12，也可以手動設成中間任何一格（[Bunpro: Marking grammar as 'known' & Setting manual SRS levels](https://bunpro.jp/support/using-bunpro/Marking-grammar-as-'known'-&-Setting-manual-SRS-levels)）。

2025 年 8 月，Bunpro 團隊在官方論壇公告新增「Master+」模式（預設關閉）：打開後，到達 Master（SRS 12）的項目會照 Master 的間隔（預設六個月）繼續出現；後來又改成每天最多大約二十題，避免一次全部到期（[Bunpro 官方公告：New Review Settings Aug 27th 2025](https://community.bunpro.jp/t/new-review-settings-aug-27th-2025/146676)）。這是官方團隊在官方論壇發的公告，但不是支援文件；在公告下的回覆裡，團隊成員補充這些複習是隨機挑的。

另外 Bunpro 有一套「Ghost Reviews（幽靈複習）」：某個句子答錯時，**那一句**會另外進一條獨立的小排程（4 小時、12 小時、24 小時、48 小時），走完四次就消失，原本那個文法點的排程照舊（[Bunpro: Review Settings](https://bunpro.jp/support/account/Review-Settings)）。換句話說，答錯不一定要把整個文法點打回原點，可以只針對錯的那一句加練。設定裡還有「Minimal」選項：同一句錯兩次以上才產生幽靈。

社群裡有人抱怨精通的東西被忘掉（例如 [Bunpro's bad SRS algorithm is discouraging](https://community.bunpro.jp/t/bunpros-bad-srs-algorithm-is-discouraging/90066)），這是使用者的意見，不是官方資料，只當作「畢業制有人會不放心」的佐證。

#### Anki／FSRS：沒有畢業，間隔一直拉長

Anki 官方手冊的牌組選項說明：「Maximum interval」預設是 100 年，可以調小；「Desired retention」控制排到複習時你記得的機率，目標調低的話每天要做的複習會少很多（[Anki Manual: Deck Options](https://docs.ankiweb.net/deck-options.html)）。也就是說，Anki 不會讓卡片畢業，但熟的卡片間隔會長到幾乎不出現。

FSRS 是 Anki 內建的另一套排程演算法，開源專案的說明把記憶拆成三個量：難度 D、穩定度 S（記得的機率從 100% 掉到 90% 要幾天）、可提取度 R（此刻想得起來的機率）。使用者只需要選一個目標記憶率，合理範圍是 70%～97%，目標越高、每天複習越多（[ABC of FSRS](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS)）。FSRS-4.5 的間隔公式是 I(r, S) = S / FACTOR ×（r^(1/DECAY) − 1），目標記憶率 r = 0.9 時，間隔就等於穩定度 S。說明也提到，FSRS 的穩定度增長會趨近一個上限，跟 SM-2 不一樣（[The Algorithm](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm)）。

Anki 唯一會讓卡片「停下來」的機制是反方向的：一張卡忘了八次（預設值），會被標成「leech（水蛭）」並暫停，讓使用者自己決定怎麼處理（[Anki Manual: Leeches](https://docs.ankiweb.net/leeches.html)）。停下來的是**學不起來**的卡，不是學會的卡。

#### Duolingo：熟練度會衰退，沒有畢業

Duolingo 的研究團隊在 ACL 2016 發表的論文（Settles & Meeder）提出「半衰期迴歸（Half-Life Regression，HLR）」：用遺忘曲線 p = 2^(−Δ/h) 估計學習者此刻想得起來某個字的機率，Δ 是距離上次練習的時間、h 是這個字在她記憶裡的半衰期；h 由練過幾次、對幾次、錯幾次，以及這個字本身的特徵用機器學習估出來。論文寫到：

- Duolingo 一開始用的就是 Leitner 的變形來管理技能強度條，改用 HLR 的原因是學習者抱怨「Leitner 的強度條沒有反映他們真正學會什麼」。
- HLR 預測記憶率的誤差比基準方法少 45% 以上，在約一百萬人、六週的線上實驗裡，每日活躍度提高 12%。
- 技能下方的強度條代表「隨機抽一個這個技能的字，現在答得出來的平均機率」，四格是「金色」，少於四格表示該練了；強度條會持續衰退，直到再練習為止。

（[Settles & Meeder 2016, ACL Anthology](https://aclanthology.org/P16-1174/)，[PDF](https://aclanthology.org/P16-1174.pdf)）

論文也提到一個值得注意的副作用：HLR 組的學習者做「練習」的次數反而變少，原因是以前很多人練習只是為了「讓樹保持金色」，但練習內容不是他們最需要的。換成更準的模型後，練習變得更有針對性（同上，User Experiment I）。

2022 年改版成一條路線之後，Duolingo 官方部落格說，路線本身就照間隔複習排：概念學過之後不久會再出現，再出現的間隔越拉越長，練習關卡直接排在路線上，「Practice is also forward progress（練習也是往前走）」（[Duolingo Blog: new home screen design](https://blog.duolingo.com/new-duolingo-home-screen-design)）。另一篇部落格說，個人化的練習課會用間隔複習加上答題正確率來挑要複習的字和文法（[Duolingo Blog: spaced repetition for learning](https://blog.duolingo.com/spaced-repetition-for-learning)）。官方說明沒有提到任何東西會「畢業」。

#### 小結：四個系統怎麼處理「學會了」

| 系統 | 有沒有畢業 | 最長間隔 | 答錯怎麼辦 |
|------|------|------|------|
| WaniKani | 有，Burned 後不再出現，可手動回鍋 | 4 個月（之後燒掉） | 本研究未查 |
| Bunpro | 有，SRS 12 精通；可選 Master+ 每 6 個月回來 | 6 個月 | 原排程照舊，錯的那一句另開幽靈複習 |
| Anki／FSRS | 沒有，間隔一直拉長 | 預設上限 100 年 | 回到重學；忘八次就暫停 |
| Duolingo | 沒有，強度條會衰退 | 由模型估計，沒有固定上限 | 影響半衰期估計 |
| 她的 app | 沒有，第 5 格每 30 天一次 | 30 天 | 直接回第 1 格 |

### 4.2 文法路線怎麼排、怎麼解鎖

#### WaniKani：本級九成漢字到 Guru 才升級

WaniKani 官方說明：升級要把本級「指定數量」的漢字練到 Guru，部首和單字不算；但部首要到 Guru 才會解鎖用到它的漢字（[WaniKani: How Do I Level Up?](https://knowledge.wanikani.com/WaniKani/getting-started/level-up/)）。另一頁寫明這個數量是本級漢字的 90%（[WaniKani: Level Progress](https://knowledge.wanikani.com/widgets/level-progress/)）。SRS 階段頁也說，到 Guru 會解鎖相關項目（[WaniKani: SRS Stages](https://knowledge.wanikani.com/wanikani/srs-stages/)）。

重點：**解鎖看的是「練到第幾格」，不是「學過了沒」**，而且不要求百分之百。

#### Bunpro：JLPT 牌組與教科書牌組

Bunpro 官方入門說明：官方牌組分成 Grammar 和 Vocab，另有教科書牌組（Textbook 分頁）。以 N5 文法牌組為例，官方說它是照「我們手工排的、最能讓你接上真實日文的順序」排 N5 的所有文法點（[Bunpro: Brief Overview](https://bunpro.jp/support/getting-started/brief-overview)）。本研究沒找到官方文件說明 Bunpro 是否有「練到某格才解鎖下一個文法點」的規則，**不確定**。教科書牌組（例如對應《げんき》《Tobira》）的具體內容與排序方式，官方支援頁沒有專文說明，也**未查證**。

#### Duolingo：從技能樹到一條線，再對齊 CEFR

Duolingo 研究團隊在 EDM 2021 的論文描述舊版技能樹：一開始只有第一個技能能點，上一排所有技能都完成 Level 0 之後，下一排才解鎖（[Portnoff et al. 2021, EDM](https://research.duolingo.com/papers/portnoff.edm21.pdf)）。

2022 年改版成一條路線後，官方部落格說，原本同一個技能的幾個等級被拆開、跟其他技能的等級交錯排在路線上，讓新概念和需要複習的舊概念混在一起；每個單元有一本 guidebook 講重點，Legendary（傳說）挑戰則當作整個單元的加強練習（[Duolingo Blog: new home screen design](https://blog.duolingo.com/new-duolingo-home-screen-design)）。

課程內容的順序，Duolingo 說是照歐洲語言共同參考框架（CEFR）的「Can Do」描述重新編排，A1、A2 各約八百個字，每段結束有一個對齊 CEFR 的小考；小考結果也拿來找出大家最容易錯的句型，回頭修改課程（[Duolingo Blog: how are Duolingo courses evolving](https://blog.duolingo.com/how-are-duolingo-courses-evolving)）。2024 年起，部分課程顯示「Duolingo Score」（0～160 分，對照 CEFR 等級），分數隨完成課程與單元上升（[Duolingo Blog: Duolingo Score](https://blog.duolingo.com/duolingo-score/)）。官方說明裡沒提到分數會不會下降。

重點：**Duolingo 現在是「一條線＋把複習排進線裡」，不是「學完才解鎖」**；順序由課程設計者照 CEFR 決定。

#### 教科書的順序：た形之後通常接什麼

這裡用兩本主流教材的官方或半官方目次。

**《げんき》第三版**（出版社 The Japan Times 官方大綱，[GENKI 3rd Edition Syllabus](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf)）：

| 課 | 主要文法 |
|------|------|
| 第 6 課 | て形（te-kei）、〜てください（te kudasai）、〜てもいいです（te mo ii desu）、〜てはいけません（te wa ikemasen）、〜から（kara） |
| 第 7 課 | 〜ている（te iru，進行與結果狀態）、形容詞的て形連接 |
| 第 8 課 | 普通形（short forms）、〜と思います（to omoimasu）、〜と言っていました（to itte imashita）、〜ないでください（naide kudasai）、動詞＋のが好きです（no ga suki desu） |
| 第 9 課 | 過去普通形（食べた tabeta）、用動詞修飾名詞、もう〜ました／まだ〜ていません（mou ~mashita / mada ~te imasen） |
| 第 10 課 | 比較、〜つもりだ（tsumori da）、形容詞＋なる（naru） |
| 第 11 課 | 〜たい（tai）、〜たり〜たりする（tari ~tari suru）、〜ことがある（koto ga aru） |
| 第 12 課 | 〜んです（n desu）、〜すぎる（sugiru）、〜ほうがいいです（hou ga ii desu）、〜ので（node）、〜なければいけません（nakereba ikemasen） |
| 第 13 課 | 可能形（potential verbs）、〜し（shi）、〜そうです（sou desu，看起來）、〜てみる（te miru） |
| 第 14～17 課 | ほしい（hoshii）、あげる／くれる／もらう（ageru / kureru / morau）、意向形（ikou-kei）、〜ておく（te oku）、〜たら（tara） |

**《みんなの日本語 初級》**（課號取自國際交流基金網域上的《みんなの日本語》與《いろどり》文型對照表，[Sentence Patterns: Minna no Nihongo and IRODORI](https://yg.jpf.go.jp/wp-content/uploads/2023/11/Sentence-Patterns-Minna-no-Nihongo-and-IRODORI.20211027.pdf)。這不是出版社スリーエーネットワーク的官方目次，是對照用的表格；出版社的公開頁只有課的結構說明，見 [3A Network: Structure](https://plus.3anet.co.jp/mnc/touser_en/)）：

| 課 | 主要文型 |
|------|------|
| 第 13 課 | 欲しいです（hoshii desu）、V-たいです（tai desu） |
| 第 14～16 課 | V-てください、V-ています、V-てもいいですか、V-てはいけません、V-てから（te kara） |
| 第 17 課 | V-ないでください、V-なければなりません（nakereba narimasen）、V-なくてもいいです（nakute mo ii desu） |
| 第 18 課 | V-る ことができます（koto ga dekimasu）、V-る まえに（mae ni） |
| 第 19 課 | V-た ことがあります、V-たり V-たりします、〜くなります／〜になります |
| 第 20 課 | 普通體（futsuu-tai） |
| 第 21 課 | 〔普通形〕と思います、〔普通形〕でしょう？ |
| 第 22 課 | 名詞修飾（用句子修飾名詞） |
| 第 25 課 | V-たら（tara）〈假定條件〉 |
| 第 26 課 | 〜んです（n desu） |
| 第 27 課 | 可能動詞（kanou-doushi） |
| 第 28 課 | V-ながら（nagara）、〜し、〜し（shi） |
| 第 31～32 課 | 意向形、〜つもりです（tsumori desu）、V-た ほうがいいです |
| 第 35 課 | V-ば（ba）〈假定條件〉 |

兩本書的共同點：**た形學完以後，下一步幾乎都是「普通形（常體）」→「〜と思います」→「用句子修飾名詞」**，因為這三個都要用到辭書形、ない形、た形，而它們又是可能形、〜たら、〜ほうがいい 這些後面句型的基礎。

對照 `grammar.html` 現有篇目：〜たことがあります、〜たり〜たりします、〜ので、〜し、ことができます、〜たいです 都已經有了。兩本書都排在前面、但 `grammar.html` 目前**沒有獨立一篇**的，包括：〜てください／〜てもいいですか／〜てはいけません（て形的請求與許可）、〜ないでください、〜なければなりません、普通形（只有形容詞的〜い／〜だ）、〜と思います、名詞修飾、〜つもりです、〜ほうがいいです、〜てから／〜まえに、可能動詞、〜たら。（這些字串在其他課的例句裡有出現，只是沒有一篇文法課專門講。）

### 4.3 熟練度記在「文法點」還是「單一項目」

| 系統 | 記錄單位 | 依據 |
|------|------|------|
| WaniKani | 單一項目（部首、漢字、單字各自一條） | [SRS Stages](https://knowledge.wanikani.com/wanikani/srs-stages/) |
| Bunpro | **文法點**。每個文法點一條排程，答對後「下次會看到這個文法點的新句子」 | [General Settings Overview](https://bunpro.jp/support/account/General-Overview) |
| Duolingo HLR | **詞＋文法標記**（lexeme tag：詞根、詞性、時態、人稱等），再平均成技能強度 | [Settles & Meeder 2016](https://aclanthology.org/P16-1174.pdf) |
| Duolingo Birdbrain | 學習者能力 × 每一題的難度，用來挑「難度剛好」的題目 | [Duolingo Blog: introducing Birdbrain](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain) |
| 她的 app | 單一項目（一個字、一個句子） | `local/review/review.mjs` |

**Bunpro** 的做法最接近她會想要的「文法有沒有學會」：排程掛在文法點上，每次複習換一句例句，所以考的是「會不會用這個文法」，不是「記不記得這一句」。答錯時只讓那一句進幽靈複習。

**Duolingo HLR** 的論文寫得很清楚：每個練習題都被自動標上 lexeme tag，例如一題法文翻譯題因為含有動名詞形的 être，就被標成 être.V.GER，所以這題會出現在「動名詞」技能的練習裡。模型的權重也顯示，不規則變化、過去分詞、未完成體這類文法形式的半衰期比較短，也就是比較容易忘（[Settles & Meeder 2016](https://aclanthology.org/P16-1174.pdf)）。換句話說，**一個句子可以同時貢獻給好幾個文法點的熟練度**。

**Birdbrain** 的官方部落格說，它同時估計「這個學習者會多少」和「每種教材有多難」，用來預測學習者答不答得對，再讓課程產生器挑出對這個人來說難度剛好的題目；太簡單表示已經會了，就可以跳過（[Duolingo Blog: introducing Birdbrain](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain)）。部落格沒有公開模型細節。

### 4.4 題型怎麼隨熟練度升級

#### Duolingo：先認得，再自己產出

Duolingo 研究團隊的 EDM 2021 論文：舊版每個技能有五個等級，每個等級教同樣的內容、換不同題型；前面的等級是被動辨認（例如把外語單字和圖片配對），後面的等級要回想並用外語產出（例如把母語句子翻成外語）（[Portnoff et al. 2021](https://research.duolingo.com/papers/portnoff.edm21.pdf)）。官方部落格的說法一致：Level 1 認識新字、Level 2 著重閱讀與聽力的辨認、Level 3 著重口說與發音；前面的等級是「把東西記進去（encoding）」，後面是「把東西拿出來（retrieving）」。表現好的話，演算法也會挑下一個等級的難題給你（[Duolingo Blog: difficult exercises](https://blog.duolingo.com/duolingo-difficult-exercises)，2021-09-24）。

另一篇部落格用 Review Exercises（在後面的課裡隨機插一題前面的內容）測量記憶，發現把技能練到更高等級（也就是做過更難的題型）的人，之後比較答得出來（[Duolingo Blog: review exercises](https://blog.duolingo.com/review-exercises-help-measure-learner-recall)）。

#### 研究：越費力的提取記得越久，但練哪個方向就強在哪個方向

- **「答對一次就不再考」不好。** Karpicke & Roediger（2008，*Science*）讓受試者學外語單字對，比較「答對後還繼續考」與「答對後就不再考」的條件，一週後的成績取決於有沒有繼續被考，繼續讀（不考）沒有幫助（[補充資料 PDF](https://learninglab.psych.purdue.edu/downloads/2008/2008_Karpicke_Roediger_ScienceSupportingMaterial.pdf)；[華盛頓大學新聞稿](https://source.washu.edu/2008/02/practicing-information-retrieval-is-key-to-memory-retention/)）。補充資料明講，「學到想得起來就丟掉」是學生常被教的做法。我沒有讀到論文正文的具體百分比，這裡不引用數字。
- **簡答比選擇題記得久。** Kang、McDermott & Roediger（2007）比較中間考選擇題或簡答題、三天後再考：有給正解回饋時，簡答題的效果最好；沒有回饋時，選擇題跟只讀一遍差不多（[論文 PDF](https://www.gwern.net/docs/spaced-repetition/2007-kang.pdf)；[期刊資訊](https://scilit.com/publications/6697d1f685ffe7e51398e9a9fa8a162e)）。作者的解釋是：提取越費力，記得越牢。
- **答對次數越多越好，但效果會遞減。** Pyc & Rawson（2009）用外語單字對，讓受試者練到答對 1～10 次不等，答對次數越多最後成績越好，但每多一次的進步越來越小（[論文 PDF](https://core.ac.uk/download/357306317.pdf)）。這可以拿來想「要答對幾次才算畢業」。
- **練哪個方向，就強在哪個方向。** Steinel、Hulstijn & Steinel（2007，*SSLA*）讓學習者學外語慣用語：練「外語→母語」的人辨認測驗比較好，練「母語→外語」的人產出測驗比較好，三週後仍然如此（[萊頓大學典藏](https://scholarlypublications.universiteitleiden.nl/handle/1887/14200)）。也就是說，**選擇題練得再熟，也不會自動變成能自己說出來**；如果目標是會話，題型最後要停在產出。

這四項研究都是單字或句子層級的實驗，不是文法點層級，套到「文法」上是推論，不是直接證據。

### 4.5 熟練度怎麼彙總、怎麼顯示

4.3 講的是熟練度「記在哪裡」，這一節講的是另一半：一組東西（一個等級、一個技能、一副牌、一個文法點底下的好幾句）要怎麼**合成一個數字或一條進度條**，給學習者看「這一塊我會多少」。四個系統的做法差很多，主要差在四件事：算的是「各格有幾個」還是「平均值」、「學會」的門檻在哪、還沒學的算不算進分母、數字會不會隨時間往下掉。

#### WaniKani：本級各類有幾個到 Guru，另外一個小工具列各階段的數量

WaniKani 官方知識庫說明首頁的「Level Progress」小工具：部首、漢字、單字各一列，顯示「目前選的這一級裡，這類項目共幾個、已經到 Guru 或過關的有幾個」，官方的例子是部首 27 個裡過了 9 個；底下一條綠色條顯示「離升級還差幾個漢字到 Guru」，只需要本級九成的漢字，例如第 5 級 45 個漢字要 41 個（[WaniKani: Level Progress](https://knowledge.wanikani.com/widgets/level-progress/)）。同一頁還寫了兩件跟彙總有關的細節：

- 點開某一類會列出每個項目，還沒上過的項目會標「Lessons」（在課程佇列裡），還沒解鎖的會用虛線框標「Locked」。官方**沒有明講**分母有沒有算到這些還沒開始的項目，但它們出現在同一個清單裡，分母又是「本級這一類的項目數」，看起來是算進去的；這是我的推論。
- 一個項目一旦到過 Guru，在 Level Progress 裡就「永久」算到 Guru，之後答錯掉回 Apprentice 也不會扣回來。也就是說這個數字只會往上，不會衰退。

另一個「Item Spread」小工具則是**各階段的數量**：表格模式依 Apprentice／Guru／Master／Enlightened／Burned 五類列出數量，圖表模式拆到每一個 SRS 階段，但圖表不顯示 Burned。官方說它計的是「目前在複習佇列裡」的項目，沒提到 Lessons 或 Locked 的項目，所以還沒開始學的應該不在裡面（[WaniKani: Item Spread](https://knowledge.wanikani.com/widgets/item-spread/)）。這個數字依目前所在的階段計，答錯掉格就會跟著變。

#### Bunpro：官方文件幾乎沒寫，目前看到的都是論壇資料

Bunpro 的官方支援頁只寫了每個文法點有十二個 SRS 間隔、走完算「mastered」（[General Settings Overview](https://bunpro.jp/support/account/General-Overview)），個人統計頁的說明也只有一句「從 Profile 按鈕可以看到最新的複習紀錄」（[Bunpro: Personalized Stat Page](https://bunpro.jp/support/using-bunpro/Personalized-Stat-Page)）。**官方文件裡找不到**階段名稱、進度條怎麼算、沒學過的文法點怎麼顯示。

以下只有論壇資料，**不是官方文件**：

- 2022 年 7 月一則使用者開的討論串裡，回覆者 Jake 說進度條改成三段：「Beginner & Adept」「Seasoned & Expert」「Master」，滑鼠移上去可以看到每個 SRS 等級的數量；同串的 Daru 貼了三組配色試作（[Bunpro 論壇：New progress bar looking slick](https://community.bunpro.jp/t/new-progress-bar-looking-slick/50034)）。這兩位從發言內容看是團隊成員（「我們做了這三組配色」），但頁面上沒標身分，**我無法確認**。
- 一位沒有標身分的使用者說，Master 以外的每一階又分成二到四個小階，例如 Beginner 1～4、Expert 1～2（[Bunpro 論壇：Question about progress stages](https://community.bunpro.jp/t/question-about-progress-stages/58323)）。十二個間隔對應到這五個名稱的確切切法，**沒有找到官方說明**。
- 統計頁上每個 N 等級旁的百分比，論壇上的使用者解釋成「這個等級的答對率」，不是「學會了幾成」（[Bunpro 論壇：Percentage in statistics](https://community.bunpro.jp/t/percentage-in-statistics/23936)，回答者未標示為官方）。

所以 Bunpro 看起來也是「各階段的數量＋顏色條」，但「沒學過的文法點算不算進分母」**不確定**。

#### Duolingo：從「平均記憶率＋會衰退」改成「完成了幾關」

Duolingo 的做法前後換過兩套，差別正好是本節要比的那幾件事。

**舊版技能樹的強度條。** Settles & Meeder（2016）的論文寫得很明確：每個技能下面的強度條，代表「隨機抽一個這個技能裡的目標字，學習者此刻答得出來的平均機率」；四格時技能是金色、算是記得很新鮮，少於四格表示變舊了、該練了；「隨著時間過去，強度條會持續更新並衰退，直到學習者練習為止」。論文也說，Duolingo 剛上線時是用類似 Leitner 的方法管理強度條的衰退，後來因為學習者抱怨「Leitner 的強度條沒有反映他們真正學會什麼」，才換成 HLR（[Settles & Meeder 2016](https://aclanthology.org/P16-1174.pdf)，第 2 節與 3.2 節）。所以強度條是**平均值**、**分母只有學過的字**（「這個技能課程裡的目標字」，技能本身要先完成才有強度條）、而且**會衰退**。官方部落格的說法一致：剛學完的技能通常是滿格金色，掉到一半就該練了；答對讓半衰期變長、記憶衰退變慢，答錯讓半衰期變短（[Duolingo Blog: how we learn how you learn](https://blog.duolingo.com/how-we-learn-how-you-learn)）。

**「裂開的技能」（cracked skills）。** 2022 年的改版公告提到舊版有「cracked」技能，說新路線讓你不用再「跳來跳去、回去練裂開的技能」（[Duolingo Blog: new home screen design](https://blog.duolingo.com/new-duolingo-home-screen-design)）。但裂開是用什麼規則算的、跟 HLR 強度條是什麼關係，**我沒有找到官方一手說明**，只有粉絲維基與個人部落格，這裡不採用。

**皇冠與等級。** 2018 年起每個技能有幾個皇冠等級，同樣的內容換更難的題型（見 4.4）。改版公告說，新路線上的每一個圓圈等於舊版一個技能的一個皇冠等級，而且「不再用皇冠追蹤進度，改成看你在路線上走到哪」（同上）。皇冠只會增加，**本研究沒看到官方說它會掉**。

**現在的路線與 Duolingo Score。** 路線上完成的關卡顯示成金色，Legendary 改成整個單元一起算（同上）。也就是說，現在的進度是**完成了幾關**，不是記憶率；複習改成直接排進路線裡（見 4.1）。Duolingo Score 官方只說「完成越多課、往後走越多單元，分數就越高」，沒有公開公式，也**沒說會不會下降**（[Duolingo Blog: Duolingo Score](https://blog.duolingo.com/duolingo-score/)）。

#### Anki：四種狀態的數量，加上答對率與估計記得幾張

Anki 官方手冊的統計頁說明：「Card Counts」是一張圓餅圖，分成 mature（成熟）、unseen（沒看過）、young/learn（還年輕或學習中）、suspended（暫停）幾塊，每塊的數量列在圖例，總數放在旁邊；「間隔 ≥ 21 天的卡片算 mature」（[Anki Manual: Statistics](https://docs.ankiweb.net/stats.html)）。所以 Anki 的分法是**照間隔長短**，不是照答對幾次；**沒看過的卡片算在圓餅裡**（分母包含 unseen）；而且因為 mature 是看目前的間隔，卡片忘了、間隔重設以後就會從 mature 掉回去。

同一頁還有兩種「會多少」的算法：

- **True Retention 表**：只算每張卡當天的第一次複習，按 Again 算錯、Hard／Good／Easy 算對；用 FSRS 的話，這個數字應該接近自己設定的目標記憶率（同上）。這是**答對率**，不是「學會了幾張」。
- **Estimated total knowledge（估計總知識量，FSRS 才有）**：「平均可提取度 × 至少複習過一次的卡片數」，也就是估計「現在記得的卡片有幾張」（同上）。這跟 Duolingo 舊強度條是同一個想法（平均記憶率），而且**只算複習過的卡**，沒看過的不算進去；可提取度會隨時間下降，這個數字也就會跟著掉。

#### 其他系統

Memrise 的「fully grown」、Renshuu、Torii 這次**沒有查**，不在比較表裡。

#### 比較表

| 系統 | 彙總單位 | 指標 | 「學會」的門檻 | 沒學過的算進分母嗎 | 會隨時間下降嗎 |
|------|------|------|------|------|------|
| WaniKani Level Progress | 一個等級（部首／漢字／單字分開） | 到 Guru 的個數／本級總數；升級門檻九成漢字 | Guru（間隔一週起） | 官方沒明講，Lessons／Locked 項目列在同一清單，推論有算 | 不會，到過 Guru 就永久算 |
| WaniKani Item Spread | 全部在複習中的項目 | 各階段的數量 | 不設門檻，只分五類 | 看起來不算（只計複習佇列） | 會，依目前階段 |
| Bunpro（論壇資料） | JLPT 等級／牌組 | 各階段數量，三色條（Beginner&Adept／Seasoned&Expert／Master） | Master（SRS 12） | 不確定 | 依目前階段（推論） |
| Duolingo 舊強度條 | 一個技能 | 技能內各字的平均記憶率（HLR），四格 | 四格＝金色 | 不算，只有學過的技能才有強度條 | 會，持續衰退直到練習 |
| Duolingo 路線／Score | 單元／整個課程 | 完成的關卡數；Score 公式未公開 | 關卡完成 | 路線上未完成的關卡看得到 | 官方沒說會下降 |
| Anki Card Counts | 一副牌或整個收藏 | 各狀態的數量（unseen／young・learn／mature／suspended） | mature＝間隔 ≥ 21 天 | 算（unseen 是一塊） | 會，忘了就掉回 young |
| Anki Estimated total knowledge | 一副牌或整個收藏 | 平均可提取度 × 複習過的卡數 | 不設門檻，是估計值 | 不算 | 會 |

幾個看得出來的模式：

- **「各格有幾個」和「平均記憶率」是兩種不同的問題。** 數量回答的是「走到哪裡了」（進度），平均記憶率回答的是「現在還記得多少」（狀態）。Anki 兩種都給；Duolingo 從後者換到了前者。
- **門檻通常放在間隔約一週到三週的地方**：WaniKani 的 Guru 是間隔一週起，Anki 的 mature 是 21 天。
- **要拿來當「升級／解鎖」條件的數字，傾向做成只升不降**（WaniKani Level Progress 到過 Guru 就永久算），免得已經解鎖的東西又被鎖回去；給人看「該複習了」的數字，才讓它下降（Duolingo 強度條、Anki mature）。
- **分母要不要算沒學過的，取決於數字想回答什麼。** 想回答「這一級我完成多少」（WaniKani、Anki 圓餅）就算進去；想回答「學過的東西還記得多少」（Duolingo 強度條、Anki 估計總知識量）就不算。

#### 套到這個 app

前提：題目設定是 Leitner 七格（離開第 1～7 格後分別隔 1／3／7／14／30／60／120 天；`review.mjs` 目前還是五格 `[1, 3, 7, 14, 30]`），第 1～2 格是選擇題、第 3 格起要自己打出答案，句子用 `grammar.html` 的 66 篇（十一章）貼標籤。依 `review.mjs` 的寫法，題型由**目前所在的格子**決定（`modeFor(deck, box)`），答對才往下一格。所以一句在第 3 格，代表「第 2 格的選擇題答對了、下一次要自己打」，**還沒有答對過任何一題產出題**；第一次產出題答對之後才會到第 4 格（隔 7 天）。

已經提出的候選做法是：「第 3 格以上的句子占全部的比例，沒練過的算進分母，顯示成『N 句：X 句會用／Y 句練習中／Z 句還沒練』」。對照上面的系統：

- **形式上最像 WaniKani Level Progress**：數量、有門檻、分母包含還沒開始的。三段的分法也接近 Bunpro 論壇上描述的三色條。
- **門檻的意義要留意**：照上面 `review.mjs` 的邏輯，第 3 格是「認得了、還沒自己打對過」。如果「會用」是指能自己產出，第 4 格以上才是第一次有產出的證據；對照間隔，第 4 格（剛隔 7 天）也剛好對到 WaniKani Guru 的一週。Anki 的 mature（≥ 21 天）大約對到第 6 格（隔 30 天）以上。
- **它會下降**（答錯回第 1 格，句子就從「會用」掉到「練習中」），這點像 Anki mature、不像 WaniKani Level Progress。如果之後要拿它當 4.2 選項 J 的「解鎖門檻」，就要決定要不要比照 WaniKani 改成「到過就算」。
- **它不會因為時間過去而下降**，只有答錯才會掉；逾期沒複習的句子還是算「會用」。這點跟 Duolingo 強度條不同。

以下是幾種可以拿來討論的顯示方式，**只是選項，不是決定**：

| 選項 | 做法 | 對照 | 代價 |
|------|------|------|------|
| P. 三段比例（候選做法） | 每個文法點顯示「會用／練習中／還沒練」三個數字，分母包含沒練過的；門檻放第 3 格或第 4 格 | WaniKani Level Progress、Bunpro 三色條 | 最好懂；但第 3 格與第 4 格的意義差一次產出，要先定門檻 |
| Q. 各格的數量條 | 一條橫條切成「沒練過＋第 1～7 格」八段，滑鼠移上去看數字 | WaniKani Item Spread、Bunpro 進度條的 hover | 資訊最完整；文法點一多（66 篇）會很擠，需要再收成章節層級 |
| R. 照間隔分「年輕」與「成熟」 | 沒練過／練習中（1～2 格，選擇題）／會用（3～5 格）／熟了（6 格以上，間隔 ≥ 30 天） | Anki Card Counts 的 young／mature | 多一段，但把「剛會」和「穩了」分開；門檻怎麼對到 21 天要再定 |
| S. 另外加一個會衰退的「新鮮度」 | 對練過的句子估一個此刻記得的機率（例如用 2^(−距離上次天數／目前間隔) 粗估），取平均，跟 P 或 Q 並列顯示；沒練過的不算 | Duolingo 舊強度條（HLR）、Anki 估計總知識量 | 能看出「很久沒碰、該回去練了」；但公式是自己定的近似值，沒有 HLR 那種用資料訓練的權重，數字的準度無從驗證 |

還沒決定的問題：

- 門檻用第 3 格（選擇題過了）還是第 4 格（產出答對過一次）？
- 「會用」要看目前的格子（會掉），還是到過就算（只升不降）？前者適合提醒複習，後者適合當解鎖條件，也可以兩個都顯示。
- 一句話貼了好幾個文法標籤時，要不要每個文法點都算一次？（Duolingo HLR 的 lexeme tag 就是一題算給好幾個標籤，見 4.3。）

## 5. 解決方案探索與評估

這裡把「學會了要怎麼辦」和「下一個要學什麼」分開列，每個選項都附上依據與代價，不做決定。

### 5.1 學會的東西要不要畢業

| 選項 | 做法 | 依據 | 代價 |
|------|------|------|------|
| A. 維持現狀 | 第 5 格永遠每 30 天一次 | 跟 Anki、Duolingo 一樣不畢業 | 題庫越長越大，每 30 天的量會一直累積；熟字跟剛學的字間隔一樣，跟兩派都不一樣 |
| B. 間隔繼續拉長、不畢業 | 第 5 格之後加 60、120、180 天之類 | Bunpro 到 6 個月、WaniKani 到 4 個月、Anki 上限 100 年 | 改動小；熟字出現頻率自然下降 |
| C. 走完就畢業 | 例如在最後一格連續答對 N 次就不再出 | WaniKani Burned、Bunpro mastered | 最省時間；但 Karpicke & Roediger 的實驗顯示「不再考」不利長期記憶 |
| D. 畢業＋偶爾抽考 | 畢業的項目每天隨機抽少量回來（像 Bunpro Master+ 每天約二十題、Duolingo Review Exercises 隨機插一題） | Bunpro Master+、Duolingo Review Exercises | 要多一個「畢業池」的狀態；抽錯了要決定回哪一格 |
| E. 答錯不打回第 1 格 | 只往下掉一兩格，或像 Bunpro 那樣只讓那一句另開一條短排程 | Bunpro Ghost Reviews | 第 5 格的東西錯一次不會一夕回到每天考 |

### 5.2 熟練度要不要記在文法點上

| 選項 | 做法 | 依據 | 代價 |
|------|------|------|------|
| F. 維持只記單一項目 | 跟現在一樣 | WaniKani | 無法回答「た形學會了沒」 |
| G. 句子貼文法標籤，彙總成文法點熟練度 | 每個句子標上它用到的 `grammar.html` 篇目（一句可以有好幾個），文法點的熟練度＝底下句子的平均或最弱的那幾句 | Duolingo HLR 的 lexeme tag、技能強度條 | 要替現有句子補標籤；`build-vocab.mjs` 要能讀到標籤 |
| H. 排程直接掛在文法點上，每次換一句例句 | 像 Bunpro：文法點有自己的格子，複習時從這個文法點的句子裡抽一句沒考過的 | Bunpro 官方說明 | 改動最大；每個文法點要有夠多的句子可以輪替 |

### 5.3 下一個文法要怎麼決定

| 選項 | 做法 | 依據 | 代價 |
|------|------|------|------|
| I. 照教科書順序列「建議下一篇」 | 把 4.2 那張「た形之後」的清單，跟 `grammar.html` 現有篇目對照，列出還沒有的 | 《げんき》第三版大綱、《みんなの日本語》文型表 | 純手動、零程式；但課的來源有一半是實際上課，不一定照這個順序 |
| J. 解鎖門檻 | 某一章的句子大多數升到第 N 格，才提示「可以學下一章」 | WaniKani 九成漢字到 Guru | 要先有選項 G 或 H 的文法點熟練度 |
| K. 一條線、複習排進路線 | 新課與舊章節的複習交錯，不做門檻 | Duolingo 2022 路線 | 要 app 知道「路線」；跟她「照上課進度」的現況比較不合 |

### 5.4 題型要怎麼升級

| 選項 | 做法 | 依據 | 代價 |
|------|------|------|------|
| L. 維持現有三段 | 選中文 → 聽音選日文 → 自己打 | Duolingo 等級設計 | 已經是「辨認→產出」的方向 |
| M. 產出前移 | 例如第 2 格就開始讓她自己打，選擇題只留給第 1 格 | Kang 等 2007（簡答比選擇題好）、Steinel 等 2007（練哪個方向強在哪個方向） | 一開始比較挫折；答對率會掉 |
| N. 最後一格加「會話式」題型 | 例如給情境、自己說一句用到這個文法的話，而不是翻譯固定一句 | Duolingo 後段等級著重口說；Bunpro 每次換例句 | 答案不唯一，要靠 Claude 判斷對錯 |

## 6. 對這個 app 的啟示

以下是可以帶去討論的設計選項，對應她目前的設計，每一項都標了根據。**都只是選項，不是決定。**

1. **畢業門檻**（對應「第 5 格每 30 天永遠重複」）
   - 不畢業但間隔繼續拉長（例如加 60／120／180 天）：Bunpro 最長 6 個月（[Bunpro](https://bunpro.jp/support/account/General-Overview)）、WaniKani 最長 4 個月（[WaniKani](https://knowledge.wanikani.com/wanikani/srs-stages/)）、Anki 預設上限 100 年（[Anki](https://docs.ankiweb.net/deck-options.html)）。
   - 畢業，但每天隨機抽少量畢業項目回來：Bunpro Master+（[公告](https://community.bunpro.jp/t/new-review-settings-aug-27th-2025/146676)）、Duolingo Review Exercises（[部落格](https://blog.duolingo.com/review-exercises-help-measure-learner-recall)）。
   - 要考慮的反證：答對後就不再考，一週後的記憶比較差（[Karpicke & Roediger 2008 補充資料](https://learninglab.psych.purdue.edu/downloads/2008/2008_Karpicke_Roediger_ScienceSupportingMaterial.pdf)）；答對次數越多越好但效果遞減（[Pyc & Rawson 2009](https://core.ac.uk/download/357306317.pdf)）。
   - 未決問題：畢業要看「第幾格」、「連續答對幾次」，還是「最後一次答的是產出題」？

2. **答錯要退幾格**（對應「答錯直接回第 1 格」）
   - 只退一兩格，或比照 Bunpro Ghost：原排程不動、錯的那一句另開 4 小時～48 小時的短排程（[Bunpro Review Settings](https://bunpro.jp/support/account/Review-Settings)）。
   - Anki 的反方向機制：忘太多次的卡（預設八次）標成 leech 並暫停（[Anki Leeches](https://docs.ankiweb.net/leeches.html)）。可以想成「這張卡的問題不在排程，而在卡片本身」，送回去改課程頁或拆成更小的題。

3. **以文法點記熟練度，對應 `grammar.html` 的章節**（對應「題庫只有單字和句子」）
   - 輕量版：替 `data/vocab.json` 的句子加上文法標籤（`grammar.html` 的篇目或章節，一句可多個），app 彙總顯示「第九章 て形：幾句在第幾格」。依據：Duolingo HLR 的 lexeme tag 與技能強度條（[Settles & Meeder 2016](https://aclanthology.org/P16-1174.pdf)）。
   - 重量版：排程直接掛在文法點上，每次複習從這個文法點的句子裡換一句。依據：Bunpro（[General Settings Overview](https://bunpro.jp/support/account/General-Overview)）。
   - 未決問題：標籤要手寫在課程頁上（例如字卡加一個屬性），還是 `build-vocab.mjs` 依句子所在的課自動推？文法課以外的課（會話紀錄、單字課）裡的句子要不要也標？

4. **「下一個文法」建議**（回答她的「過去式之後是什麼」）
   - 照兩本教材的順序，た形之後主流是：普通形 → 〜と思います → 名詞修飾 → 〜てください／〜てもいい／〜ないでください 這組請求與許可 → 〜なければなりません → 〜ほうがいいです → 可能動詞 → 〜たら（[《げんき》第三版大綱](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf)、[《みんなの日本語》文型對照表](https://yg.jpf.go.jp/wp-content/uploads/2023/11/Sentence-Patterns-Minna-no-Nihongo-and-IRODORI.20211027.pdf)）。
   - 形式可以是：`grammar.html` 尾端加一段「還沒學的」清單（純手寫），或 app 在某一章大部分句子升到第 N 格時提示（比照 WaniKani 九成到 Guru，[Level Progress](https://knowledge.wanikani.com/widgets/level-progress/)）。後者要先有第 3 點。
   - 未決問題：實際上課的進度跟教科書順序不一樣時，以哪個為準？

5. **題型階梯**（對應「第 1～2 格選擇題／排序，第 3 格起產出」）
   - 現有設計已經是「辨認→產出」，跟 Duolingo 的等級設計一致（[Portnoff et al. 2021](https://research.duolingo.com/papers/portnoff.edm21.pdf)、[Duolingo Blog](https://blog.duolingo.com/duolingo-difficult-exercises)）。
   - 可以考慮產出提早（簡答比選擇題記得久，[Kang 等 2007](https://www.gwern.net/docs/spaced-repetition/2007-kang.pdf)），或把畢業條件綁在「產出題答對」（練哪個方向就強在哪個方向，[Steinel 等 2007](https://scholarlypublications.universiteitleiden.nl/handle/1887/14200)）。
   - 若做了文法點熟練度，最高一格可以加「給情境、自己用這個文法說一句」的開放題，比照 Bunpro 每次換例句的精神；這跟 [Native Camp 研究](2026-11-14-native-camp-free-talk.md) 想補的「即時組句」是同一件事。

6. **注意事項**
   - Bunpro 的教科書牌組怎麼排、有沒有解鎖門檻，本研究沒有查到官方說明。
   - Duolingo Birdbrain 的模型細節沒有公開，只有部落格層級的描述。
   - 記憶研究都是單字或句子層級，用到「文法點」上是推論。

## 7. 參考資料

**WaniKani（官方知識庫）**
- [SRS Stages](https://knowledge.wanikani.com/wanikani/srs-stages/)：九個階段、間隔、Burned 不再出現、unburn
- [How Do I Level Up?](https://knowledge.wanikani.com/WaniKani/getting-started/level-up/)：升級看漢字到 Guru
- [Level Progress](https://knowledge.wanikani.com/widgets/level-progress/)：九成漢字到 Guru；到過 Guru 就永久計入；Lessons／Locked 項目的標示
- [Item Spread](https://knowledge.wanikani.com/widgets/item-spread/)：各 SRS 類別的數量，只計複習佇列

**Bunpro（官方支援頁與官方公告）**
- [General Settings Overview](https://bunpro.jp/support/account/General-Overview)：十二個間隔、mastered、每次換新句子
- [Review Settings](https://bunpro.jp/support/account/Review-Settings)：Ghost Reviews、題型與作答方式
- [Marking grammar as 'known' & Setting manual SRS levels](https://bunpro.jp/support/using-bunpro/Marking-grammar-as-'known'-&-Setting-manual-SRS-levels)
- [Brief Overview](https://bunpro.jp/support/getting-started/brief-overview)：JLPT 與教科書牌組
- [Personalized Stat Page](https://bunpro.jp/support/using-bunpro/Personalized-Stat-Page)：只說統計在 Profile，沒有細節
- [New Review Settings Aug 27th 2025（官方論壇公告）](https://community.bunpro.jp/t/new-review-settings-aug-27th-2025/146676)：Master+、Minimum SRS for Ghosts
- [Bunpro's bad SRS algorithm is discouraging（使用者討論，非官方）](https://community.bunpro.jp/t/bunpros-bad-srs-algorithm-is-discouraging/90066)
- [New progress bar looking slick（論壇討論，回覆者疑似團隊成員，未標身分）](https://community.bunpro.jp/t/new-progress-bar-looking-slick/50034)：進度條改成三段
- [Question about progress stages（使用者討論，非官方）](https://community.bunpro.jp/t/question-about-progress-stages/58323)：各階段的小階
- [Percentage in statistics（使用者討論，非官方）](https://community.bunpro.jp/t/percentage-in-statistics/23936)：N 等級百分比是答對率

**Anki／FSRS**
- [Anki Manual: Deck Options](https://docs.ankiweb.net/deck-options.html)：Desired retention、Maximum interval
- [Anki Manual: Leeches](https://docs.ankiweb.net/leeches.html)
- [Anki Manual: Statistics](https://docs.ankiweb.net/stats.html)：Card Counts、mature＝間隔 ≥ 21 天、True Retention、Estimated total knowledge
- [ABC of FSRS](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/ABC-of-FSRS)：D／S／R、目標記憶率 70%～97%
- [FSRS: The Algorithm](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm)：間隔公式

**Duolingo（論文與官方部落格）**
- [Settles & Meeder (2016) A Trainable Spaced Repetition Model for Language Learning, ACL](https://aclanthology.org/P16-1174/)（[PDF](https://aclanthology.org/P16-1174.pdf)）：HLR、lexeme tag、強度條、從 Leitner 換掉的原因
- [Portnoff et al. (2021) Methods for Language Learning Assessment at Scale, EDM](https://research.duolingo.com/papers/portnoff.edm21.pdf)：技能等級與題型、解鎖規則
- [How we learn how you learn](https://blog.duolingo.com/how-we-learn-how-you-learn)：強度條、半衰期、掉到一半就該練
- [Introducing Birdbrain](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain)
- [New Duolingo home screen design](https://blog.duolingo.com/new-duolingo-home-screen-design)：2022 路線改版；一個圓圈＝舊版一個皇冠等級、不再用皇冠追蹤進度、cracked 技能
- [Spaced repetition for learning](https://blog.duolingo.com/spaced-repetition-for-learning)
- [How are Duolingo courses evolving](https://blog.duolingo.com/how-are-duolingo-courses-evolving)：CEFR 對齊
- [Duolingo Score](https://blog.duolingo.com/duolingo-score/)
- [Difficult exercises](https://blog.duolingo.com/duolingo-difficult-exercises)：等級與題型
- [Review exercises help measure learner recall](https://blog.duolingo.com/review-exercises-help-measure-learner-recall)
- [Guide to Duolingo Practice Hub](https://blog.duolingo.com/guide-to-duolingo-practice-hub/)

**教科書目次**
- [GENKI 3rd Edition Syllabus（The Japan Times）](https://bookclub2.japantimes.co.jp/download/files/genki3/genki-3rd_syllabus_E.pdf)
- [Sentence Patterns: Minna no Nihongo and IRODORI（jpf.go.jp 網域上的對照表）](https://yg.jpf.go.jp/wp-content/uploads/2023/11/Sentence-Patterns-Minna-no-Nihongo-and-IRODORI.20211027.pdf)
- [みんなの日本語 初級 第3版 構成說明（スリーエーネットワーク）](https://plus.3anet.co.jp/mnc/touser_en/)

**記憶與二語習得研究**
- [Karpicke & Roediger (2008) 補充資料](https://learninglab.psych.purdue.edu/downloads/2008/2008_Karpicke_Roediger_ScienceSupportingMaterial.pdf)；[華盛頓大學新聞稿](https://source.washu.edu/2008/02/practicing-information-retrieval-is-key-to-memory-retention/)
- [Kang, McDermott & Roediger (2007) Test format and corrective feedback](https://www.gwern.net/docs/spaced-repetition/2007-kang.pdf)
- [Pyc & Rawson (2009) Testing the retrieval effort hypothesis](https://core.ac.uk/download/357306317.pdf)
- [Steinel, Hulstijn & Steinel (2007) Second language idiom learning in a paired-associate paradigm](https://scholarlypublications.universiteitleiden.nl/handle/1887/14200)
