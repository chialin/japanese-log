import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkVocab } from '../lib/vocab-check.mjs';
import { extractFromHtml } from '../lib/vocab-scan.mjs';

const word = (extra = {}) => ({
  text: '山', ja: '<ruby>山<rt>やま</rt></ruby>', kana: 'やま', romaji: 'yama', meaning: '山', form: 'word', tags: ['自然'],
  lessons: [{ date: '2026-12-26', href: 'lessons/x.html', title: 'x' }], ...extra,
});
const check = (extra, opt) => checkVocab({ words: [word(extra)] }, opt);

test('正常的卡沒有錯誤', () => assert.deepEqual(check(), []));

for (const [name, extra, re] of [
  ['欄位空白', { ja: '', kana: '' }, /ja、kana 是空的/],
  ['form 不對', { form: undefined }, /form/],
  ['ruby 沒有關', { ja: '<ruby>山<rt>やま</ruby>' }, /ruby/],
  ['其他標籤', { ja: '<span>山</span>' }, /以外的標籤/],
  ['讀音空白', { ja: '<ruby>山<rt></rt></ruby>' }, /空白的讀音/],
  ['日期不對', { lessons: [{ date: '12/26', href: 'lessons/x.html', title: 'x' }] }, /日期/],
  ['沒有課程', { lessons: [] }, /lessons/],
  ['新課漢字沒標讀音', { ja: '山', kana: '山' }, /漢字沒有標讀音/],
]) test(`抓得到：${name}`, () => assert.match(check(extra).join('\n'), re));

test('抓得到：課程頁不存在、重複、空題庫', () => {
  assert.match(check({}, { lessonExists: () => false })[0], /找不到課程頁/);
  assert.match(checkVocab({ words: [word(), word()] })[0], /出現兩次/);
  assert.equal(checkVocab({ words: [] }).length, 1);
  assert.equal(checkVocab(null).length, 1);
});

test('舊課的括號讀音、改錯題的「→」不算錯', () => {
  assert.deepEqual(check({ ja: '山（やま）', kana: '山（やま）', lessons: [{ date: '2026-05-16', href: 'x', title: 'x' }] }), []);
  assert.deepEqual(check({ ja: '寒いでした → 寒かったです', kana: '寒いでした → さむかったです' }), []);
});

test('只有拍子格的卡也有日文和假名', () => {
  const card = (t, m) => `<div class="word-item" data-text="${t}"><div class="mora">${m}<em>四拍</em></div><div class="word-romaji">x</div></div>`;
  const [a, b] = extractFromHtml(card('たまに', '<span>た</span><span>ま</span><span>に</span>') + card('全く', '<span>ま</span><span>っ</span><span>た</span><span>く</span>'));
  assert.deepEqual([a.ja, a.kana], ['たまに', 'たまに']);
  assert.deepEqual([b.ja, b.kana], ['<ruby>全く<rt>まったく</rt></ruby>', 'まったく']);
});

test('意思要先寫中文翻譯，不能一開頭就是說明', () => {
  for (const m of ['超口語版 — 朋友間最常講', '講哪一天做，日子後面用 に', '促音音變（じゅうはち ＋ さい）', '（常體）— です']) assert.match(check({ meaning: m }).join('\n'), /意思開頭/, m);
  for (const m of ['12 月 31 日吃蕎麥麵 — 講哪一天做，日子後面用 に', '18 歲 — 促音音變', '肚子餓了（常體）／丁寧體＝お腹が空きました', '02 食べない（非過去・否定）— 我不吃肉', 'YouTube']) assert.deepEqual(check({ meaning: m }), [], m);
  assert.deepEqual(check({ ja: '寒いでした → 寒かったです', meaning: 'い形容詞，時態在 寒い 身上' }), []);
});
