// js/tts.js 的 YOMI（Azure 單獨唸會唸錯的字 → 改送的假名）。網站播放、產生音檔、複習題庫都照這一份。
import { readFileSync } from 'node:fs';

export function readYomi(src = readFileSync(new URL('../../js/tts.js', import.meta.url), 'utf8')) {
  const m = src.match(/const YOMI = (\{[^}]*\});/);
  if (!m) throw new Error('js/tts.js 裡找不到 YOMI');
  return new Map(Object.entries(JSON.parse(m[1])));
}
