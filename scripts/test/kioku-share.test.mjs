import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadShare, renderWordPage, renderHubSection, shareLinkHtml } from '../lib/kioku-share.mjs';

const REAL = JSON.parse(readFileSync(new URL('../../data/kioku-share.json', import.meta.url), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(REAL));

test('loadShare：真資料 45 個字、五組、第一組 22 個', () => {
  const d = loadShare(REAL);
  assert.equal(d.items.length, 45);
  assert.equal(d.groups.length, 5);
  assert.equal(d.items.filter((i) => i.group === 1).length, 22);
});

test('loadShare：slug 重複要中止並說出是哪個', () => {
  const d = clone();
  d.items[1].slug = 'yuubinkyoku';
  assert.throws(() => loadShare(d), /重複.*yuubinkyoku/);
});

test('loadShare：group 超出範圍', () => {
  const d = clone();
  d.items[0].group = 6;
  assert.throws(() => loadShare(d), /group/);
});

test('loadShare：缺 headline', () => {
  const d = clone();
  delete d.items[0].headline;
  assert.throws(() => loadShare(d), /headline/);
});

test('loadShare：slug 只能是小寫英數和 -', () => {
  const d = clone();
  d.items[0].slug = 'Yuubin Kyoku';
  assert.throws(() => loadShare(d), /slug/);
});

const data = loadShare(REAL);
const bySlug = (s) => data.items.find((i) => i.slug === s);
const groupOf = (it) => data.groups.find((g) => g.id === it.group);
const page = (s, siblings = []) => renderWordPage(bySlug(s), groupOf(bySlug(s)), siblings, data.items.length);

test('renderWordPage：郵便局（紅色、萌典、來源、標題）', () => {
  const it = bySlug('yuubinkyoku');
  const h = page('yuubinkyoku');
  assert.ok(h.includes('<title>郵便局（ゆうびんきょく）怎麼記：郵便局 的「局」就是台語的 kiok｜日語單字記憶法</title>'));
  assert.ok(h.includes('class="mnemonic taigi"'));
  assert.ok(h.includes('mi-taigi'));
  assert.ok(h.includes(`href="https://www.moedict.tw/'局"`));
  assert.ok(h.includes('href="../lessons/2026-08-05-doko.html"'));
  assert.ok(h.includes(`<p class="page-subtitle">${it.headline}</p>`));
  assert.ok(!h.includes('word-item'));
});

test('renderWordPage：パン 片假名不加括號、藍色、沒有萌典', () => {
  const h = page('pan');
  assert.ok(h.includes('<h1 class="page-title">パン怎麼記</h1>'));
  assert.ok(h.includes('class="mnemonic"'));
  assert.ok(!h.includes('mnemonic taigi'));
  assert.ok(!h.includes('moedict'));
});

test('renderWordPage：同組其他字列出來，不含自己', () => {
  const sib = ['shashin', 'shoukai', 'kantan'].map(bySlug);
  const h = page('yuubinkyoku', sib);
  for (const s of ['shashin', 'shoukai', 'kantan']) assert.ok(h.includes(`href="${s}.html"`));
  assert.ok(!h.includes('href="yuubinkyoku.html"'));
});

test('renderWordPage：標題裡的特殊字要跳脫', () => {
  const it = { ...bySlug('pan'), word: 'a<b', slug: 'ab' };
  const h = renderWordPage(it, groupOf(it), [], 1);
  assert.ok(h.includes('<title>a&lt;b怎麼記'));
});

test('renderHubSection：45 個連結、五組標題', () => {
  const h = renderHubSection(data);
  assert.equal((h.match(/href="kioku\//g) || []).length, 45);
  for (const g of data.groups) assert.ok(h.includes(g.title));
});

test('shareLinkHtml：一個字、兩個字、略過不存在的', () => {
  const idx = { yuubinkyoku: '郵便局', shinkansen: '新幹線', ichi: '一' };
  assert.equal(shareLinkHtml(['yuubinkyoku'], idx, '../'),
    '<span class="mn-share"><a href="../kioku/yuubinkyoku.html">分享這個字：郵便局 →</a></span>');
  assert.equal(shareLinkHtml(['ichi', 'shinkansen'], idx, '../'),
    '<span class="mn-share"><a href="../kioku/ichi.html">分享這個字：一・新幹線 →</a></span>');
  assert.equal(shareLinkHtml(['nope', 'shinkansen'], idx, '../'),
    '<span class="mn-share"><a href="../kioku/shinkansen.html">分享這個字：新幹線 →</a></span>');
  assert.equal(shareLinkHtml(['nope'], idx, '../'), '');
});
