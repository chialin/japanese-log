// 課程頁貼紙右下角的「分享這個字」：讀貼紙上的 data-share="slug slug"，連到 kioku/<slug>.html。
// 字的名稱來自 js/kioku-share-index.js（build-kioku.mjs 產生）。邏輯跟 scripts/lib/kioku-share.mjs 的 shareLinkHtml 一樣。
(function () {
  const index = window.KIOKU_SHARE || {};
  document.querySelectorAll('.mnemonic[data-share]').forEach((el) => {
    const ok = el.dataset.share.split(/\s+/).filter((s) => index[s]);
    if (!ok.length || el.querySelector('.mn-share')) return;
    const span = document.createElement('span');
    span.className = 'mn-share';
    const a = document.createElement('a');
    a.href = '../kioku/' + ok[0] + '.html';
    a.textContent = '分享這個字：' + ok.map((s) => index[s]).join('・') + ' →';
    span.appendChild(a);
    el.appendChild(span);
  });
})();
