// 生活會話「選回答練習」 .chat-practice（2026-12-17 起，樣式在 shared.css）
// 每一題 .cp-turn：店員的 .cp-row.staff ＋ 選項 .cp-opts > .cp-opt。
// 點選項 → 唸出來、把選項換成右邊自己的泡泡（附 romaji／中文），有 data-note 就跳出提醒，
// 再放一顆「換一句」可以重選。選項的日文寫在按鈕裡（可含 <ruby>），
// 唸的文字用 data-text，romaji／中文用 data-ro／data-zh。
(function () {
  function rate() {
    const r = document.querySelector('.speed-control input');
    const v = r ? parseFloat(r.value) : NaN;
    return Number.isFinite(v) ? v : 0.8;
  }
  function speak(text, button) {
    if (window.JTalk) return JTalk.speak(text, button, { rate: rate() });
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function init(turn) {
    const opts = turn.querySelector('.cp-opts');
    if (!opts) return;
    let answer = null;
    turn.querySelectorAll('.cp-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        const row = el('div', 'cp-row me');
        const body = el('div', 'cp-body');
        const bubble = el('div', 'cp-bubble');
        bubble.innerHTML = opt.innerHTML; // 作者寫的選項 HTML（含 ruby），不是使用者輸入
        body.append(bubble);
        if (opt.dataset.ro) body.append(el('div', 'cp-ro', opt.dataset.ro));
        if (opt.dataset.zh) body.append(el('div', 'cp-zh', opt.dataset.zh));
        const btn = el('button', 'play-btn', '▶');
        btn.setAttribute('aria-label', '播放');
        const text = opt.dataset.text || opt.textContent.trim();
        btn.addEventListener('click', e => { e.stopPropagation(); speak(text, btn); });
        row.append(body, btn);
        answer = el('div', 'cp-answer');
        answer.style.display = 'flex';
        answer.style.flexDirection = 'column';
        answer.style.gap = '10px';
        answer.append(row);
        if (opt.dataset.note) answer.append(el('div', 'cp-note', opt.dataset.note));
        const reset = el('button', 'cp-reset', '換一句');
        reset.type = 'button';
        reset.addEventListener('click', () => {
          answer.remove(); answer = null; opts.hidden = false;
          const first = opts.querySelector('.cp-opt'); if (first) first.focus();
        });
        answer.append(reset);
        opts.hidden = true;
        opts.after(answer);
        speak(text, btn);
        reset.focus({ preventScroll: true });
      });
    });
  }
  function ready() {
    document.querySelectorAll('.chat-practice .cp-turn').forEach(init);
    document.querySelectorAll('.chat-practice .cp-row.staff').forEach(row => {
      const btn = row.querySelector('.play-btn');
      if (btn && row.dataset.text) btn.addEventListener('click', e => { e.stopPropagation(); speak(row.dataset.text, btn); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
