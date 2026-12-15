// 單字記憶法分享頁：讀 data/kioku-share.json、產生 kioku/<slug>.html 與 kioku.html 上半部的入口區塊。
// 純函式，build-kioku.mjs 負責寫檔；測試在 scripts/test/kioku-share.test.mjs。

const REQUIRED = ['slug', 'group', 'word', 'romaji', 'meaning', 'headline', 'body', 'source', 'sourceTitle', 'speak'];

/** 驗證資料檔，不合法就 throw，訊息說出是哪一筆。 */
export function loadShare(json) {
  const groups = json?.groups;
  const items = json?.items;
  if (!Array.isArray(groups) || !Array.isArray(items)) throw new Error('kioku-share.json 要有 groups 和 items 兩個陣列');
  const ids = new Set(groups.map((g) => g.id));
  const seen = new Set();
  items.forEach((it, i) => {
    const who = it?.slug || `第 ${i + 1} 筆`;
    for (const k of REQUIRED) {
      if (it[k] === undefined || it[k] === '') throw new Error(`kioku-share.json：${who} 少了 ${k}`);
    }
    if (!/^[a-z0-9-]+$/.test(it.slug)) throw new Error(`kioku-share.json：slug「${it.slug}」只能用小寫英數和 -`);
    if (seen.has(it.slug)) throw new Error(`kioku-share.json：slug 重複：${it.slug}`);
    seen.add(it.slug);
    if (!ids.has(it.group)) throw new Error(`kioku-share.json：${who} 的 group ${it.group} 不存在`);
    if (typeof it.reading !== 'string') throw new Error(`kioku-share.json：${who} 的 reading 要是字串（沒有就留空）`);
    if (it.ref !== undefined && !Array.isArray(it.ref)) throw new Error(`kioku-share.json：${who} 的 ref 要是陣列`);
  });
  return { groups, items };
}
