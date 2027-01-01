#!/bin/sh
# 新增課程後一步跑完：漢字索引 → 單字索引 → 題庫格式檢查 → 課程小測驗 → 書的翻頁資料 → 記憶小撇步頁 → 單字預覽圖 → SEO 標籤與 sitemap（任一步失敗就中止）
set -e
cd "$(dirname "$0")/.."
node scripts/build-kanji.mjs
node scripts/build-vocab.mjs
node scripts/check-vocab.mjs
node scripts/build-quiz.mjs
node scripts/build-book.mjs
node scripts/build-kioku.mjs
node scripts/build-og.mjs
node scripts/build-seo.mjs
