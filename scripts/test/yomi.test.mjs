import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readYomi } from '../lib/yomi.mjs';

const { words } = JSON.parse(readFileSync(new URL('../../data/vocab.json', import.meta.url), 'utf8'));

test('唸錯的漢字改送假名，題庫也帶著同一個唸法', () => {
  const yomi = readYomi();
  assert.equal(yomi.get('壁'), 'かべ');
  for (const [text, kana] of yomi) {
    assert.match(kana, /^[ぁ-ん]+$/, text);
    for (const w of words.filter((x) => x.text === text)) { assert.equal(w.say, kana, text); if (/^[ぁ-ん]+$/.test(w.kana)) assert.equal(w.kana, kana, text); }
  }
  assert.ok(words.every((w) => !w.say || yomi.has(w.text)));
});
