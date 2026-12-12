import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeWords } from '../build-vocab.mjs';

test('mergeWords：同字多課合併、lessons 舊→新、整體新→舊', () => {
  const L = (date) => ({ date, href: `lessons/${date}-x.html`, title: 'x' });
  const rec = (text, date) => ({
    text, ja: text, kana: text, romaji: 'x', meaning: 'x', kind: 'word', lesson: L(date),
  });
  const words = mergeWords([
    rec('棚', '2026-08-18'), rec('山', '2026-08-07'), rec('棚', '2026-08-19'),
  ]);
  assert.equal(words.length, 2);
  assert.equal(words[0].text, '棚'); // 首課 8/18 比 山 8/07 新 → 排前面
  assert.deepEqual(words[0].lessons.map((l) => l.date), ['2026-08-18', '2026-08-19']);
});

test('mergeWords：同課同字兩筆 → lessons 去重', () => {
  const L = (date, href = `lessons/${date}-x.html`) => ({ date, href, title: 'x' });
  const rec = (text, date, href) => ({
    text, ja: text, kana: text, romaji: 'x', meaning: 'x', kind: 'word', lesson: L(date, href),
  });
  // 同課（2026-05-04）的はい出現兩次（單字區＋例句區）
  const words = mergeWords([
    rec('はい', '2026-05-04', 'lessons/2026-05-04-ha-row.html'),
    rec('はい', '2026-05-04', 'lessons/2026-05-04-ha-row.html'),
  ]);
  assert.equal(words.length, 1);
  assert.equal(words[0].lessons.length, 1); // 去重後只有一筆
  assert.equal(words[0].lessons[0].date, '2026-05-04');
});

test('mergeWords：文法課裡沒有詞性的卡（例句、變化）自動貼標籤，有詞性的新字和別的課不貼', () => {
  const slugs = new Set(['2026-12-08-shi-shi']);
  const rec = (text, href, extra = {}) => ({
    text, ja: text, kana: text, romaji: 'x', meaning: 'x', kind: 'word',
    lesson: { date: href.slice(8, 18), href, title: 'x' }, ...extra,
  });
  const words = mergeWords([
    rec('安いし、近いです', 'lessons/2026-12-08-shi-shi.html'),
    rec('安い', 'lessons/2026-12-08-shi-shi.html', { hasPos: true }),
    rec('会話の句。', 'lessons/2026-11-24-kaiwa.html'),
  ], slugs);
  const by = Object.fromEntries(words.map((w) => [w.text, w]));
  assert.deepEqual(by['安いし、近いです'].grammar, ['2026-12-08-shi-shi']);
  assert.equal(by['安い'].grammar, undefined);
  assert.equal(by['安い'].hasPos, undefined);   // 只拿來判斷，不寫進產物
  assert.equal(by['会話の句。'].grammar, undefined);
});

test('mergeWords：data-grammar 取代自動標籤，同句多課的標籤合併', () => {
  const slugs = new Set(['2026-12-08-shi-shi', '2026-12-09-node']);
  const rec = (href, grammar) => ({
    text: '雨だし、行きません。', ja: 'x', kana: 'x', romaji: 'x', meaning: 'x', kind: 'word',
    lesson: { date: href.slice(8, 18), href, title: 'x' }, ...(grammar ? { grammar } : {}),
  });
  const words = mergeWords([
    rec('lessons/2026-12-08-shi-shi.html'),
    rec('lessons/2026-11-24-kaiwa.html', ['2026-12-09-node']),
  ], slugs);
  assert.deepEqual(words[0].grammar, ['2026-12-08-shi-shi', '2026-12-09-node']);
});

test('grammarLessonSlugs：只收 book-part 裡的 lessons 連結', async () => {
  const { grammarLessonSlugs } = await import('../build-vocab.mjs');
  const html = '<a href="lessons/2026-01-01-out.html"></a><section class="book-part" id="ch1"><a href="lessons/2026-12-08-shi-shi.html"></a></section>';
  assert.deepEqual([...grammarLessonSlugs(html)], ['2026-12-08-shi-shi']);
});

import { formFor } from '../build-vocab.mjs';
import { extractFromHtml as _ex } from '../lib/vocab-scan.mjs';

test('formFor：data-kind 優先，有詞性算單字，都沒有才看句號', () => {
  assert.equal(formFor({ text: '昨日、寿司を食べた', form: 'sentence' }), 'sentence');
  assert.equal(formFor({ text: '走っている電車', form: 'phrase' }), 'phrase');
  assert.equal(formFor({ text: '電車', hasPos: true }), 'word');
  assert.equal(formFor({ text: '寒いです。' }), 'sentence');
  assert.equal(formFor({ text: '待って' }), 'word');
});

test('vocab-scan 讀得到 word-item 的 data-kind', () => {
  const html = '<div class="word-item" data-kind="phrase" data-text="次の駅"><div class="word-content"><div class="word-ja">次の駅</div><div class="word-romaji">tsugi no eki</div><div class="word-meaning">下一站</div></div></div>';
  assert.equal(_ex(html)[0].form, 'phrase');
});
