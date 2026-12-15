import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadShare } from '../lib/kioku-share.mjs';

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
