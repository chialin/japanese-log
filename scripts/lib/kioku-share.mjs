// 單字記憶法分享頁：讀 data/kioku-share.json、產生 kioku/<slug>.html 與 kioku.html 上半部的入口區塊。
// 純函式，build-kioku.mjs 負責寫檔；測試在 scripts/test/kioku-share.test.mjs。

const REQUIRED = ['slug', 'group', 'word', 'romaji', 'meaning', 'headline', 'body', 'source', 'sourceTitle', 'speak'];

/** 驗證資料檔，不合法就 throw，訊息說出是哪一筆。 */
export function loadShare(json) {
  const groups = json?.groups;
  const items = json?.items;
  if (!Array.isArray(groups) || !Array.isArray(items)) throw new Error('kioku-share.json 要有 groups 和 items 兩個陣列');
  const ids = new Set(groups.map((g) => g.id));
  const seen = new Set();
  items.forEach((it, i) => {
    const who = it?.slug || `第 ${i + 1} 筆`;
    for (const k of REQUIRED) {
      if (it[k] === undefined || it[k] === '') throw new Error(`kioku-share.json：${who} 少了 ${k}`);
    }
    if (!/^[a-z0-9-]+$/.test(it.slug)) throw new Error(`kioku-share.json：slug「${it.slug}」只能用小寫英數和 -`);
    if (seen.has(it.slug)) throw new Error(`kioku-share.json：slug 重複：${it.slug}`);
    seen.add(it.slug);
    if (!ids.has(it.group)) throw new Error(`kioku-share.json：${who} 的 group ${it.group} 不存在`);
    if (typeof it.reading !== 'string') throw new Error(`kioku-share.json：${who} 的 reading 要是字串（沒有就留空）`);
    if (it.ref !== undefined && !Array.isArray(it.ref)) throw new Error(`kioku-share.json：${who} 的 ref 要是陣列`);
  });
  return { groups, items };
}

const SITE = 'https://nihongo.chialin.me';
const PALETTE =
  '--paper:#fdf6f0;--paper-deep:#f5e8d8;--ink:#2a1810;--ink-soft:#4a3020;--ink-mute:#8a6040;--accent:#c96830;--accent-soft:#f0b48a;--accent-pale:#fce8d8;--line:#f0d0b8;--bg-spot-1:#fdf0e5;--bg-spot-2:#f8e0c8;';
export const HUB_TITLE = '日語單字記憶法：用台語、諧音和漢字記日文單字';
export const HUB_SUBTITLE = '從零開始學日文時，自己整理出來的單字記法';

export const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const escapeAttr = (s) => escapeHtml(s).replace(/"/g, '&quot;');

const wordWithReading = (it) => (it.reading ? `${it.word}（${it.reading}）` : it.word);
const moedictLinks = (it) =>
  it.ref?.length
    ? `<div class="ks-ref">台語讀音查證：${it.ref
        .map((w) => `<a href="https://www.moedict.tw/'${escapeAttr(w)}" target="_blank" rel="noopener">萌典「${escapeHtml(w)}」↗</a>`)
        .join('、')}</div>`
    : '';

/**
 * 搜尋結果和社群預覽用的描述：「字（讀音，romaji）是『意思』。記法。」再接貼紙內文，最多 120 字。
 * 截斷時盡量停在句號，停不到才加「…」。
 */
export function wordDescription(it, max = 120) {
  const reading = it.reading ? `${it.reading}，${it.romaji}` : it.romaji;
  const head = `${it.word}（${reading}）是「${it.meaning}」。${it.headline.replace(/[。.]$/, '')}。`;
  const body = String(it.body).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const full = [...(head + body)];
  if (full.length <= max) return full.join('');
  const cut = full.slice(0, max - 1).join('');
  const stop = cut.lastIndexOf('。');
  return stop >= [...head].length + 20 ? cut.slice(0, stop + 1) : cut + '…';
}

/** 單字頁 kioku/<slug>.html 的完整 HTML（相對路徑以 kioku/ 為準）。 */
export function renderWordPage(it, group, siblings, total) {
  const title = `${wordWithReading(it)}怎麼記：${it.headline}｜日語單字記憶法`;
  const big = it.reading ? `<ruby>${escapeHtml(it.word)}<rt>${escapeHtml(it.reading)}</rt></ruby>` : escapeHtml(it.word);
  const taigi = group.taigi;
  const others = siblings.filter((s) => s.slug !== it.slug);
  const fromNote = it.source === 'kioku.html';
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<!-- 由 scripts/build-kioku.mjs 從 data/kioku-share.json 產生，產物，不要手改 -->
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeAttr(wordDescription(it))}">
<link rel="icon" type="image/svg+xml" href="../favicon.svg" />
<style>
/* 單字記憶法 — 棕橘色票 */
:root{${PALETTE}}
</style>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@400;500;600;700;800&family=Noto+Serif+TC:wght@300;400;500;600&family=Klee+One:wght@400;600&family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,400&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="../shared.css" />
<script src="../js/site-chrome.js" defer></script>
</head>
<body>
<div class="wrap">
<site-header></site-header>

  <div class="ks-crumb"><a href="../kioku.html">日語單字記憶法</a> › ${escapeHtml(group.title)}</div>
  <h1 class="page-title">${escapeHtml(wordWithReading(it))}怎麼記</h1>
  <p class="page-subtitle">${escapeHtml(it.headline)}</p>

  <div class="ks-hero" data-text="${escapeAttr(it.speak)}">
    <div>
      <div class="ks-big">${big}</div>
      <div class="ks-ro">${escapeHtml(it.romaji)}</div>
      <div class="ks-mean">${escapeHtml(it.meaning)}</div>
    </div>
    <button class="play-btn" aria-label="播放">▶</button>
  </div>

  <div class="mnemonic${taigi ? ' taigi' : ''}">
    <span class="mi ${taigi ? 'mi-taigi' : 'mi-memo'}" aria-hidden="true"></span><strong>${taigi ? '台語線索' : '記法'} — ${escapeHtml(it.headline)}</strong><br>
    ${it.body}
    ${moedictLinks(it)}
  </div>

  <div class="ks-share" data-url="${SITE}/kioku/${it.slug}">
    <button type="button" class="ks-share-btn">分享這一頁</button>
    <button type="button" class="ks-copy-btn">複製連結</button>
    <span class="ks-ok" aria-live="polite"></span>
  </div>
${others.length ? `
  <div class="section-title"><span class="ui-ic ui-book" aria-hidden="true"></span>同一種記法的其他字</div>
  <div class="ks-more">
${others.map((s) => `    <a href="${s.slug}.html">${escapeHtml(s.word)}<span class="r">${escapeHtml(s.romaji)}</span></a>`).join('\n')}
  </div>
` : ''}
  <a href="../${it.source}" class="next-link">
    <span class="next-kicker">— ${fromNote ? '出自我的筆記' : '出自哪一課'} —</span>
    <span class="next-title">${escapeHtml(it.sourceTitle)} <span class="next-arrow">→</span></span>
    <span class="next-sub">${fromNote ? '不屬於任何一課的記法，收在記憶小撇步最上面' : '看這個字在句子裡怎麼用'}</span>
  </a>
  <a href="../kioku.html" class="next-link">
    <span class="next-kicker">— 更多記法 —</span>
    <span class="next-title">日語單字記憶法：全部 ${total} 個字 <span class="next-arrow">→</span></span>
    <span class="next-sub">台語、諧音、漢字、外來語，一個字一頁</span>
  </a>

<site-footer></site-footer>
</div>
<script src="../js/tts.js"></script>
<script>
(function () {
  const hero = document.querySelector('.ks-hero');
  hero.querySelector('.play-btn').addEventListener('click', (e) => JTalk.speak(hero.dataset.text, e.currentTarget, { rate: 1 }));
  const box = document.querySelector('.ks-share');
  const ok = box.querySelector('.ks-ok');
  const url = box.dataset.url;
  const copy = async () => { await navigator.clipboard.writeText(url); ok.textContent = '已複製連結'; };
  box.querySelector('.ks-copy-btn').addEventListener('click', copy);
  box.querySelector('.ks-share-btn').addEventListener('click', () =>
    navigator.share ? navigator.share({ title: document.title, url }).catch(() => {}) : copy());
})();
</script>
</body>
</html>
`;
}

/** kioku.html 上半部：自我介紹＋五組精選單字（連結相對於根目錄）。 */
export function renderHubSection({ groups, items }) {
  return `  <div class="tip"><span class="ui-ic ui-tip" aria-hidden="true"></span><strong>這頁在講什麼</strong><br>
    我是會說台語的台灣人，從五十音開始學日文。學單字的時候發現，很多字用台語唸一次就記住了；有些字用諧音、拆字，
    或是知道它從哪個語言來，也比死背容易。這裡把這些記法一個字一頁整理出來，每一頁都可以單獨分享。</div>
${groups
  .map((g, gi) => {
    const list = items.filter((i) => i.group === g.id);
    return `
  <section class="ks-hub-grp">
    <div class="section-title"><span class="ui-ic ui-book" aria-hidden="true"></span>${'一二三四五六七八九十'[gi]}、${escapeHtml(g.title)}</div>
    <p class="ks-hub-lead">${escapeHtml(g.lead)}</p>
    <ul class="ks-hub-list${g.taigi ? ' taigi' : ''}">
${list
  .map(
    (it) => `      <li><a href="kioku/${it.slug}.html"><span class="w">${escapeHtml(it.word)}<small>${it.reading ? escapeHtml(it.reading) + '・' : ''}${escapeHtml(it.romaji)}</small></span><span class="h">${escapeHtml(it.headline)}</span><span class="arrow">→</span></a></li>`,
  )
  .join('\n')}
    </ul>
  </section>`;
  })
  .join('\n')}
`;
}

/** 課程頁貼紙右下角的「分享這個字」連結。js/kioku-share-link.js 在瀏覽器裡用同一套邏輯。 */
export function shareLinkHtml(slugs, index, prefix) {
  const ok = slugs.filter((s) => index[s]);
  if (!ok.length) return '';
  return `<span class="mn-share"><a href="${prefix}kioku/${ok[0]}.html">分享這個字：${ok.map((s) => index[s]).join('・')} →</a></span>`;
}
