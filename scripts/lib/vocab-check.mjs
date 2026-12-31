// scripts/lib/vocab-check.mjs
// 檢查 data/vocab.json 的格式。複習 app 直接拿這份出題，欄位空白或標籤壞掉，題目就會壞。
// 回傳錯誤訊息的陣列，空的就是沒問題。

export const FORMS = ['sentence', 'phrase', 'word'];
// 早期的卡把讀音寫在括號裡，沒有逐字標 <rt>，所以「漢字要標讀音」只檢查這天以後的課
export const STRICT_FROM = '2026-12-25';

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isDate = (v) => /^\d{4}-\d\d-\d\d$/.test(v || '') && !Number.isNaN(Date.parse(v));

function rubyProblem(ja) {
  if (/<(?!\/?(?:ruby|rt)>)/.test(ja)) return '有 ruby、rt 以外的標籤';
  // 照順序走一遍：<ruby> 裡面才能有 <rt>，而且都要關起來
  let open = '';
  for (const [, close, name] of ja.matchAll(/<(\/?)(ruby|rt)>/g)) {
    const next = { '|ruby': 'ruby', 'ruby|rt': 'rt', 'rt|/rt': 'ruby', 'ruby|/ruby': '' }[`${open}|${close}${name}`];
    if (next === undefined) return 'ruby 標音的標籤沒有配對好';
    open = next;
  }
  if (open) return 'ruby 標音的標籤沒有關起來';
  if (/<rt>\s*<\/rt>/.test(ja)) return '有空白的讀音';
  return '';
}

export function checkVocab(data, { lessonExists = () => true } = {}) {
  const words = data?.words;
  if (!Array.isArray(words) || !words.length) return ['題庫是空的，或不是 { words: [...] } 的格式'];
  const errors = [];
  const seen = new Set();
  words.forEach((w, i) => {
    const lessons = Array.isArray(w?.lessons) ? w.lessons : [];
    const bad = (msg) => errors.push(`${isText(w?.text) ? w.text : `第 ${i + 1} 筆`}（${lessons[0]?.href || '沒有課程'}）：${msg}`);

    const empty = ['text', 'ja', 'kana', 'romaji', 'meaning'].filter((k) => !isText(w?.[k]));
    if (empty.length) bad(`${empty.join('、')} 是空的`);
    if (!FORMS.includes(w?.form)) bad(`form 要是 ${FORMS.join('、')}，現在是 ${w?.form}`);
    for (const k of ['tags', 'grammar']) {
      if (w?.[k] === undefined && k === 'grammar') continue;
      if (!Array.isArray(w?.[k]) || !w[k].every(isText)) bad(`${k} 要是文字的陣列`);
    }
    if (!lessons.length) bad('沒有 lessons');
    for (const l of lessons) {
      if (!isDate(l?.date)) bad(`課程日期不對：${l?.date}`);
      if (!isText(l?.title)) bad('課程沒有標題');
      if (!isText(l?.href) || !lessonExists(l.href)) bad(`找不到課程頁：${l?.href}`);
    }
    if (isText(w?.ja)) { const p = rubyProblem(w.ja); if (p) bad(p); }
    if (lessons[0]?.date >= STRICT_FROM && !/→/.test(w?.ja || '') && /\p{Script=Han}/u.test(w?.kana || '')) bad('漢字沒有標讀音');

    const key = `${w?.text}|${w?.kana}`;
    if (seen.has(key)) bad('同一張卡出現兩次');
    seen.add(key);
  });
  return errors;
}
