import test from 'node:test';
import assert from 'node:assert/strict';
import { extractQuiz, text } from '../lib/quiz-scan.mjs';
import { align, romajiToKana, writable } from '../lib/quiz-read.mjs';
import { quizOf } from '../build-quiz.mjs';

const got = (html) => extractQuiz('<body>' + html).items.map((x) => [x.q.map(text).join('|'), x.a.map(text).join('|')]);
const DICT = new Map(Object.entries({ 一番: ['いちばん'], 安: ['やす', 'あん'], 明日: ['あした', 'あす'], 雪: ['ゆき'], 降: ['ふ', 'お'], 思: ['おも'], 靴: ['くつ'], 東京: ['とうきょう'], 大: ['おお', 'だい'] }).map(([k, v]) => [k, new Set(v)]));

test('小測驗的幾種排法都抓得到，題目和解答對得起來', () => {
  const one = '<details class="quiz-ans"><summary>看解答</summary><p>答</p></details>';
  assert.deepEqual(got(`<ol class="quiz-ol"><li>甲${one}</li><li>乙${one}</li></ol>`), [['甲', '答'], ['乙', '答']]);
  assert.deepEqual(got('<ol class="quiz-ol"><li>甲</li><li>乙<br>丙</li></ol><details><summary>點擊查看解答</summary><p>1. 一</p><p>2. 二，3. 不是題號</p></details>'), [['甲', '一'], ['乙|丙', '二，3. 不是題號']]);
  assert.deepEqual(got('<div class="divider">六</div><p><b>1.</b> 甲<br><b>2.</b> 乙</p><details><summary>解答</summary><ol><li>一</li><li>二</li></ol></details>'), [['甲', '一'], ['乙', '二']]);
  assert.deepEqual(got('<details><summary>第一題：甲</summary><p>一</p></details><details><summary>Q2 乙</summary><p>二</p></details>'), [['甲', '一'], ['乙', '二']]);
  assert.deepEqual(got('<div class="q-item">1. 甲</div><details><summary>解答</summary><p>一</p></details>'), [['甲', '一']]);
  assert.equal(extractQuiz('<body><div class="divider">六</div><p>1. 甲<br>2. 乙</p><details><summary>解答</summary><p>1. 一</p></details>').skipped.length, 1);
  assert.deepEqual(got('<details><summary>補充說明</summary><p>不是題目</p></details>'), []);
});
test('羅馬拼音換成假名，再對回漢字', () => {
  for (const [r, k] of [['ichiban yasui', 'いちばんやすい'], ['zasshi', 'ざっし'], ['matcha', 'まっちゃ'], ["kin'en", 'きんえん'], ['gōkei', 'ごうけい'], ['x', '']]) assert.equal(romajiToKana(r), k);
  assert.equal(align('これが一番安いです。', romajiToKana('kore ga ichiban yasui desu.'), DICT).ruby, 'これが<ruby>一番<rt>いちばん</rt></ruby><ruby>安<rt>やす</rt></ruby>いです。');
  assert.equal(align('東京は大きい', romajiToKana('tōkyō wa ōkii'), DICT).kana, 'とうきょうはおおきい');
  assert.equal(align('カレー', romajiToKana('karee'), DICT).kana, 'カレー');
  assert.equal(align('靴', romajiToKana('kaban'), DICT).sure, false);
  assert.equal(align('これは靴です', romajiToKana('sore wa kutsu desu'), DICT), null);
});
test('答案是一句日文的才自動判對錯，問觀念的自己對答案', () => {
  const w = (q, ...a) => writable([q], a, DICT);
  const a = w('我覺得明天會下雪。', '明日は雪が降ると思います。', 'ashita wa yuki ga furu to omoimasu.', '降ります 先換成常體 降る。');
  assert.deepEqual([a.kana, a.romaji, a.note], ['あしたはゆきがふるとおもいます。', 'ashita wa yuki ga furu to omoimasu.', ['降ります 先換成常體 降る。']]);
  assert.equal(w('「きれくなりました」錯在哪裡？', 'きれい 是な形容詞，要說 きれいになりました。', 'kirei ni narimashita.').kana, 'きれいになりました。');
  assert.deepEqual(w('我想買鞋。', '靴を買いたいです。（靴が買いたいです 也可以）', 'kutsu o kaitai desu.').also, ['靴が買いたいです']);
  assert.equal(w('為什麼用 に？', 'に 表示目的地。', 'ni'), null);
  assert.equal(w('把 安い 和 明日 接上 し。', '安いし（yasui shi）、明日だし（ashita da shi）'), null);
  assert.equal(w('這是靴嗎？', 'これは靴です。', 'sore wa kaban desu.'), null, '拼音對不起來就不猜');
});
test('題號當編號；提到「第 1 題」的把第 1 題一起帶著', () => {
  const html = '<title>課 — x</title><body><div class="divider">六、換你自己做做看</div><p>1. 甲<br>2. 把第 1 題改成否定</p><details><summary>解答</summary><p>1. 一</p><p>2. 二</p></details>';
  const { lessons, items } = quizOf([{ name: '2026-01-02-x.html', html }], DICT);
  assert.deepEqual(lessons, [{ date: '2026-01-02', href: 'lessons/2026-01-02-x.html', title: '課' }]);
  assert.deepEqual(items.map((x) => x.id), ['2026-01-02-x#1', '2026-01-02-x#2']);
  assert.match(items[1].q[0], /第 1 題：甲 → 一/);
});
