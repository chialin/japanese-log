// 單字記憶法頁的社群預覽圖（1200×630）樣板：左邊大字＋讀音，右邊分類標籤＋那句記法。
// 2026-12-15 她從 mockups/og-word 三種樣式裡挑了這一種（A 左字右說明）。
// 純函式，scripts/build-og.mjs 負責用無頭 Chrome 截圖。

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 記法裡的假名詞和英文字不要從中間斷行（じゃが、building）。 */
export const keepWords = (s) =>
  esc(s).replace(/[぀-ヿー]+|[A-Za-z][A-Za-z'-]*/g, (w) => `<span class="nb">${w}</span>`);

/** 字數越多字越小，讓五、六個字的詞也放得進左欄。 */
export function wordFontSize(word) {
  const n = [...word].length;
  return n <= 3 ? 128 : n === 4 ? 104 : n === 5 ? 86 : 72;
}

export function renderOgWord(it, group) {
  const color = group.taigi ? '#d92818' : '#2b6cb0';
  const big = it.reading ? `<ruby>${esc(it.word)}<rt>${esc(it.reading)}</rt></ruby>` : esc(it.word);
  return `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;800&family=Noto+Serif+TC:wght@500;700&family=Cormorant+Garamond:ital@1&display=block" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1200px;height:630px;overflow:hidden}
body{--c:${color};background:#fdf6f0;color:#2a1810;font-family:'Noto Serif TC',serif;position:relative;
  background-image:radial-gradient(circle at 10% 15%,#fdf0e5 0,transparent 40%),radial-gradient(circle at 90% 88%,#f8e0c8 0,transparent 45%)}
ruby{ruby-align:center}
rt{font-size:.3em;color:var(--c);font-weight:500;letter-spacing:.08em}
.bar{position:absolute;left:0;top:0;bottom:0;width:22px;background:var(--c)}
.l{position:absolute;left:80px;top:0;bottom:0;width:500px;display:flex;flex-direction:column;justify-content:center}
.w{font-family:'Shippori Mincho',serif;font-weight:800;font-size:${wordFontSize(it.word)}px;line-height:1.3;white-space:nowrap}
.ro{font-family:'Cormorant Garamond',serif;font-style:italic;font-size:34px;color:#8a6040;margin-top:6px}
.mn{font-size:30px;color:#4a3020;margin-top:8px}
.r{position:absolute;left:620px;right:70px;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;border-left:2px solid #f0d0b8;padding-left:48px}
.tag{align-self:flex-start;background:var(--c);color:#fff;font-size:22px;padding:6px 18px;border-radius:99px;margin-bottom:26px;white-space:nowrap}
.h{font-size:40px;font-weight:700;line-height:1.55;text-wrap:balance}
.nb{white-space:nowrap}
.ft{position:absolute;left:80px;bottom:38px;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:24px;color:#8a6040}
</style></head>
<body>
<div class="bar"></div>
<div class="l"><div class="w">${big}</div><div class="ro">${esc(it.romaji)}</div><div class="mn">${esc(it.meaning)}</div></div>
<div class="r"><span class="tag">${group.taigi ? '台語線索' : '記憶法'}・${esc(group.title)}</span><div class="h">${keepWords(it.headline)}</div></div>
<div class="ft">日語單字記憶法 · nihongo.chialin.me</div>
</body></html>
`;
}
