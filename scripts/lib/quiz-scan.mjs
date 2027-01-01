// scripts/lib/quiz-scan.mjs
// 從課程頁最後的小測驗抓出每一題和解答，給複習 app 出「課程小測驗」。
// 新課一題一個 <details>（寫在 <li> 裡）；2026-11 以前的舊課有另外幾種排法，這裡都認得：
//   第一題寫在 <summary> 裡、.q-item 後面接 <details>、全部題目列完才一個 <details>（用編號對）。

const text = (h) => h.replace(/<rt>[\s\S]*?<\/rt>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const isJa = (s) => /[ぁ-ゖァ-ヺ]/.test(s);

// 只留 ruby、rt 和換行，其他標籤拿掉；換行變成陣列，一行一格
function lines(html) {
  const flat = html.replace(/\s+/g, ' ').replace(/<br\s*\/?>|<\/?(p|div|li|ol|ul|hr)\b[^>]*>/g, '\n').replace(/<(?!\/?(?:ruby|rt)>)[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  return flat.split('\n').map((s) => s.trim()).filter((s) => text(s));
}

// 編號的清單切成一題一段：<li> 先換成編號，再找 1. 2. 3.（要照順序，內文剛好有數字才不會切錯）
function numbered(html) {
  let n = 0;
  const all = lines(html.replace(/<ol\b[^>]*>/g, () => { n = 0; return '\n'; }).replace(/<li\b[^>]*>/g, () => `\n${++n}. `));
  const out = []; let head = '';
  for (const l of all) {
    const m = l.match(/^(\d+)[.．、]\s*(.*)$/);
    if (m && +m[1] === out.length + 1) out.push([m[2]]);
    else if (out.length) out.at(-1).push(l);
    else head = l;
  }
  return { items: out, head };
}

const ANSWER = /解答|答案/, NTH = /^(第[一二三四五六七八九十\d]+題[：:]?|Q\d+(?!\d))\s*/;
export function extractQuiz(html) {
  const body = html.slice(html.indexOf('<body')), out = [], skipped = [];
  const details = [...body.matchAll(/<details\b[^>]*>\s*<summary\b[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
    .filter((m) => ANSWER.test(text(m[1])) || NTH.test(text(m[1])));
  // 這一題前面的段落標題（「填入 を / に / で」），題目本身沒寫要做什麼時看得懂
  const headOf = (at) => text([...body.slice(0, at).matchAll(/<div class="(?:quiz-title|section-title|divider)"[^>]*>([\s\S]*?)<\/div>/g)].at(-1)?.[1] || '');
  let from = 0;
  for (const m of details) {
    const before = body.slice(from, m.index), summary = m[1], head = headOf(m.index);
    from = m.index + m[0].length;
    if (NTH.test(text(summary))) { out.push({ head, q: lines(summary).map((l, i) => (i ? l : l.replace(NTH, ''))), a: lines(m[2]) }); continue; }
    const li = before.lastIndexOf('<li'), item = before.lastIndexOf('class="q-item"');
    if (li >= 0 && !before.slice(li).includes('</li>')) { out.push({ head, q: lines(before.slice(before.indexOf('>', li) + 1)), a: lines(m[2]) }); continue; }
    if (item >= 0) { out.push({ head, q: lines(before.slice(before.indexOf('>', item) + 1)).map((s, i) => (i ? s : s.replace(/^\d+[.．]\s*/, ''))), a: lines(m[2]) }); continue; }
    // 全部題目在前、解答一次列完
    const start = Math.max(before.lastIndexOf('class="quiz-ol"'), before.lastIndexOf('class="divider"'), before.lastIndexOf('class="section-title"'), before.lastIndexOf('class="quiz-title"'));
    const q = numbered(before.slice(before.indexOf('>', start) + 1)), a = numbered(m[2]);
    if (!q.items.length || q.items.length !== a.items.length) { skipped.push(`題目 ${q.items.length} 題、解答 ${a.items.length} 題，對不起來`); continue; }
    q.items.forEach((x, i) => out.push({ head, q: x, a: a.items[i] }));
  }
  return { items: out, skipped };
}
export { text, isJa, lines };
