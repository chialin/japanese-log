// scripts/lib/quiz-read.mjs
// 小測驗的解答大多只有日文加羅馬拼音，漢字沒標讀音。這裡用羅馬拼音把讀音對回每個漢字，
// 對得起來的題目複習 app 才能自動判對錯；對不起來就當成「自己對答案」的題目，不會用猜的。
import { text, isJa } from './quiz-scan.mjs';

const ROWS = { '': 'あいうえお', k: 'かきくけこ', g: 'がぎぐげご', s: 'さ_すせそ', z: 'ざ_ずぜぞ', t: 'た__てと', d: 'だ__でど', n: 'なにぬねの', h: 'はひ_へほ', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ', m: 'まみむめも', y: 'や_ゆ_よ', r: 'らりるれろ', w: 'わ___を' };
const TABLE = { shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ', ti: 'てぃ', di: 'でぃ', she: 'しぇ', che: 'ちぇ', je: 'じぇ', wi: 'うぃ', we: 'うぇ', va: 'ゔぁ' };
for (const [c, row] of Object.entries(ROWS)) [...row].forEach((k, i) => { if (k !== '_') TABLE[c + 'aiueo'[i]] = k; });
for (const [c, k] of Object.entries({ ky: 'き', gy: 'ぎ', sh: 'し', ch: 'ち', j: 'じ', ny: 'に', hy: 'ひ', by: 'び', py: 'ぴ', my: 'み', ry: 'り' })) Object.assign(TABLE, { [c + 'a']: k + 'ゃ', [c + 'u']: k + 'ゅ', [c + 'o']: k + 'ょ' });

// 羅馬拼音 → 平假名；有認不得的字母就回傳空字串。ō ū 這種長音寫成 おう うう
export const romajiToKana = (s) => { const ws = s.split(/[\s-]+/).map(wordToKana); return ws.includes(null) ? '' : ws.join(''); };
function wordToKana(s) {   // 一個字一個字換，ichiban yasui 才不會變成 いちばにゃすい
  let r = s.toLowerCase().replace(/ā/g, 'aa').replace(/ī/g, 'ii').replace(/ū/g, 'uu').replace(/ē/g, 'ee').replace(/ō/g, 'ou').replace(/[\s.,?!;:"~〜…。、？！-]/g, ''), out = '';
  while (r) {
    if (/^n(?![aiueoy])/.test(r)) { out += 'ん'; r = r.slice(r[1] === "'" ? 2 : 1); continue; }
    if (/^([kstpcgdbjzf])\1|^tch/.test(r)) { out += 'っ'; r = r.slice(1); continue; }
    const n = [3, 2, 1].find((k) => r.length >= k && TABLE[r.slice(0, k)]);
    if (!n) return null;
    out += TABLE[r.slice(0, n)]; r = r.slice(n);
  }
  return out;
}

const hira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const SKIP = /[\s　、。？！?!「」・〜~,.]/;
const DAN = ['あかがさざただなはばぱまやらわゃぁ', 'いきぎしじちにひびぴみりぃ', 'うくぐすずつぬふぶぷむゆるゅ', 'えけげせぜてでねへべぺめれぇ', 'おこごそぞとどのほぼぽもよろをょぉ'];
const SAME = { は: 'はわ', を: 'をお', へ: 'へえ', づ: 'づず', ぢ: 'ぢじ' };
const isRun = (c) => /[\p{Script=Han}々0-9]/u.test(c);
const loose = (s) => s.replace(/おう|おお/g, 'おう').replace(/([おこごそぞとどのほぼぽもよろょ])お/g, '$1う').replace(/([えけげせぜてでねへべぺめれ])え/g, '$1い');

function tokens(ja) {   // { run: 漢字, r: 已經標好的讀音 } 或 { c: 一個假名或符號 }
  const out = [];
  for (const m of ja.matchAll(/<ruby>([\s\S]*?)<\/ruby>|([^<])/gu)) {
    if (m[1]) for (const [, run, r] of m[1].matchAll(/([^<]+)<rt>([^<]*)<\/rt>/g)) out.push({ run, r });
    else if (isRun(m[2])) { if (out.at(-1)?.run && out.at(-1).r === undefined) out.at(-1).run += m[2]; else out.push({ run: m[2] }); }
    else out.push({ c: m[2] });
  }
  return out;
}

// dict：漢字 → Set(讀音)。回傳標好讀音的 { ruby, kana }，對不起來回傳 null
export function align(ja, reading, dict = new Map()) {
  const ts = tokens(ja), target = hira(reading).replace(new RegExp(SKIP.source, 'g'), ''), known = (run, r) => [...(dict.get(run) || [])].find((x) => loose(x) === loose(r));
  let best = null;
  const walk = (i, at, got, score) => {
    if (i === ts.length) { if (at === target.length && (!best || score > best.score)) best = { got, score }; return; }
    const t = ts[i];
    if (t.r !== undefined) { for (const r of [t.r, loose(t.r)]) if (loose(target.slice(at, at + r.length)) === loose(r)) return walk(i + 1, at + r.length, got, score); return; }
    if (t.c) {
      if (SKIP.test(t.c)) return walk(i + 1, at, got, score);
      const h = hira(t.c), prev = target[at - 1];
      if (h === 'ー') { const d = DAN.findIndex((x) => x.includes(prev)); return ['あいうえお'[d], d === 4 ? 'う' : d === 3 ? 'い' : ''].includes(target[at]) ? walk(i + 1, at + 1, got, score) : undefined; }
      if ((SAME[h] || h).includes(target[at]) && target[at]) return walk(i + 1, at + 1, got, score);
      return;
    }
    // 沒標音的漢字：整段對一個讀音，或照認得的字切開（一番安い → 一番＋安）
    const fit = (run, r0, acc, sc) => {
      if (!run) return walk(i + 1, r0, [...got, acc], sc);
      for (let k = run.length; k >= 1; k--) {
        const head = run.slice(0, k), rest = run.slice(k);
        for (let n = 1; n <= k * 5 && r0 + n <= target.length; n++) {
          const r = target.slice(r0, r0 + n); if (/^[んっゃゅょー]/.test(r) || /^[ゃゅょ]/.test(target[r0 + n] || '')) continue;
          const kn = known(head, r);
          if (kn) fit(rest, r0 + n, [...acc, [head, kn]], sc + 10 * k - 1);
          else if (k === run.length) walk(i + 1, r0 + n, [...got, [...acc, [head, r]]], sc - n / 100);
        }
      }
    };
    fit(t.run, at, [], score);
  };
  walk(0, 0, [], 0);
  if (!best) return null;
  let n = 0; const full = ts.flatMap((t) => (t.c ? t : t.r !== undefined ? { ...t, given: true } : best.got[n++].map(([run, r]) => ({ run, r }))));
  return { ruby: full.map((t) => (t.c ? t.c : `<ruby>${t.run}<rt>${t.r}</rt></ruby>`)).join(''), kana: full.map((t) => t.c ?? t.r).join(''), sure: full.every((t) => t.c || t.given || dict.get(t.run)?.has(t.r)) };
}

const ROMAJI = /^[a-zāīūēōA-Z][a-zāīūēōA-Z\s,.?!;:'’"…〜~-]*$/;
const ASK = /為什麼|差在哪|哪一?[個句]|什麼意思|各[是要怎有寫填]|還是|兩[個句]|怎麼[分唸讀]|唸|讀音|一樣嗎|幾拍|舉|兩種|哪一系|同樣的規則/;
const FIX = /哪裡(錯|怪)|錯在哪|哪裡要改|錯了/;

// 可以自動判對錯的題目 → { ja, kana, romaji, also }；要自己對答案的回傳 null
export function writable(q, lines, dict) {
  // 「kanojo wa shashin o torimasen. 照片是…」拼音和說明寫在同一行的，拆成兩行
  const a = lines.flatMap((l, i) => { const m = i && l.match(/^([a-zāīūēō][a-zāīūēō\s,'-]*[.?])\s*(?:—\s*)?([^\sa-z.].*)$/i); return m ? [m[1], m[2]] : [l]; });
  const ask = q.map(text).join(' ').replace(/（[^（）]*）|\s—\s.*$/g, ''), first = a[0] || '', fix = FIX.test(ask);
  const roman = (s) => ROMAJI.test(s) ? s : '';
  const inParen = first.match(/[（(]([^（）()]+)[）)]/)?.[1] || '';
  const romaji = roman(text(inParen)) || roman(text(a[1] || ''));
  let ja = fix ? (first.match(/(?:：|說 ?|應該是 ?)([^：]+)$/)?.[1] || first) : first;
  ja = ja.replace(/[（(][\s\S]*$/, '').replace(/\s*(—|→)[\s\S]*$/, '').trim();
  const t = text(ja), end = t.search(/[。？?][^」]/);
  if (!fix && ASK.test(ask) && !/か[。？]?$/.test(t)) return null;   // 問觀念的自己對答案；「哪一個最好吃？」這種答案是一句問句的，是翻譯題
  if ([...first.matchAll(/[（(][a-zāīūēō ]+[）)]/g)].length > 1) return null;   // 一題要寫兩個答案
  if (!t || (!isJa(t) && !/^[ぁ-ゖ\s]+$/.test(text(inParen))) || /[＝／：；，\/→A-Za-z]|也可以/.test(t)) return null;
  // 一個句子後面接著中文說明：「お腹が空きました。身體狀態句的主語用 が。」只留第一句，但「寿司を食べてみました。とてもおいしかったです。」要兩句都留
  const cuts = [ja]; if (end >= 0) { const i = ja.search(/[。？?]/); if (i >= 0) cuts.push(ja.slice(0, i + 1)); }
  const readings = [romaji && romajiToKana(romaji), /^[ぁ-ゖァ-ヺー\s　、。？?！]+$/.test(text(inParen)) && text(inParen)].filter(Boolean);
  for (const c of cuts) {
    let hit = null;
    for (const r of readings) { hit = align(c, r, dict); if (hit) break; }
    if (!hit && !readings.length) {   // 沒有拼音：每個漢字都標好了，或只有一種唸法，才算
      const ts = tokens(c), only = ts.map((x) => (x.c ? x.c : x.r ?? (!/[0-9一二三四五六七八九十百千何]/.test(x.run) && dict.get(x.run)?.size === 1 ? [...dict.get(x.run)][0] : null)));
      if (c === cuts.at(-1) && !only.includes(null)) hit = align(c, hira(only.join('')).replace(/ー/g, ''), dict) || { ruby: ts.map((x, i) => (x.c ? x.c : `<ruby>${x.run}<rt>${only[i]}</rt></ruby>`)).join(''), kana: only.join(''), sure: true };
    }
    if (!hit) continue;
    const also = [...a.map(text).join('\n').matchAll(/(?:^|[（。；：\n])\s*([^（）。；：\n]*?[ぁ-ゖ][^（）。；：\n]*?)(?:（[a-zāīūēō ,.?'-]+）)?\s*也(?:可以?|對)/g)].map((m) => m[1].trim()).filter((s) => !/[，；]|[换換用]/.test(s));
    // 解答裡除了這句日文和拼音以外的說明
    const note = [a[0].replace(c, '').replace(/[（(][a-zāīūēō\s.,?'-]+[）)]/gi, ''), ...a.slice(1)].map((l) => l.trim().replace(/^[。—\s]+/, '').replace(/[，。]?\s*(?:要說|應該是|要改成|改成)?\s*：?$/, (m) => (/說|是|成|：/.test(m) ? '。' : m))).filter((l) => text(l) && !ROMAJI.test(text(l)) && text(l) !== `（${text(inParen)}）`);
    return { ja: hit.ruby.trim(), kana: hit.kana.trim(), ...(romaji ? { romaji } : {}), ...(also.length ? { also } : {}), ...(fix ? { fix: true } : {}), ...(note.length ? { note } : {}), sure: hit.sure };
  }
  return null;
}
