// js/tts.js — 共用日文 TTS
//
// 行為：
//   1. 先嘗試播預先生成的 mp3（Azure Mayu，放 Cloudflare R2：AUDIO_BASE/<sha256-16>.mp3）
//   2. 找不到（404）→ fallback 到瀏覽器內建 speechSynthesis（Kyoko/O-ren）
//
// 使用方式：
//   <script src="../js/tts.js"></script>   // lessons/, readings/ 等子目錄
//   <script src="js/tts.js"></script>       // 根目錄路徑
//
//   await JTalk.speak('ほんを よむ', button, { rate: 0.8 });
//
// hash 演算法跟 scripts/generate-audio.mjs 必須一致：sha256(text utf8) 前 16 字元

window.JTalk = (function () {
  // 音檔放在 Cloudflare R2（2026-12-15 起，不再放 repo 的 audio/）。
  // 資料夾是聲音名稱：換聲音就換資料夾，瀏覽器不會播到快取裡的舊聲音。
  // 上傳用 scripts/upload-audio.mjs；設計見 docs/superpowers/specs/2026-12-15-audio-azure-r2-design.md
  const AUDIO_ORIGIN = 'https://audio.nihongo.chialin.me';
  const AUDIO_BASE = AUDIO_ORIGIN + '/mayu/';
  // 同名的音檔換過聲音就加一，不然瀏覽器會用存了一年的舊檔（2：漏換的 94 個音檔，從 VOICEVOX 換成 Azure）
  const AUDIO_VER = '3';
  // 漢字單獨出現時，Azure 會唸錯（壁 唸成 へき）的字，改播假名的音檔。data-text 照舊寫漢字，不要改：複習進度用它當編號。
  // 要寫成合法的 JSON（最後一筆不加逗號），scripts/lib/yomi.mjs 會讀這一段給產生音檔和複習題庫用。
  const YOMI = {
    "壁": "かべ", "道": "みち", "北": "きた", "南": "みなみ", "紙": "かみ", "歯": "は", "車": "くるま", "店": "みせ",
    "糊": "のり", "船": "ふね", "魚": "さかな", "蓋": "ふた", "煙": "けむり", "喉": "のど", "鮭": "しゃけ", "八回": "はっかい",
    "牛皿": "ぎゅうざら", "その後": "そのあと", "私達": "わたしたち", "月会費": "げっかいひ", "本棚": "ほんだな"
  };

  // 先跟音檔網域建立連線，第一次按播放時不用等
  try {
    const l = document.createElement('link');
    l.rel = 'preconnect';
    l.href = AUDIO_ORIGIN;
    document.head.appendChild(l);
  } catch {}

  // ── 播放音量（0–1，存 localStorage 跨頁記住）──
  // 預設 0.5：使用者反映外接喇叭下原音量太大。音檔本身已正規化到 -1.5 dBFS，
  // 不重生音檔、只在播放端衰減。
  const VOL_KEY = 'jtalk-volume';
  const DEFAULT_VOL = 0.5;
  let _volume = (function () {
    try {
      const v = parseFloat(localStorage.getItem(VOL_KEY));
      if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
    } catch {}
    return DEFAULT_VOL;
  })();
  function getVolume() { return _volume; }
  function setVolume(v) {
    _volume = Math.min(1, Math.max(0, Number(v) || 0));
    try { localStorage.setItem(VOL_KEY, _volume); } catch {}
    if (_currentAudio) _currentAudio.volume = _volume;   // 播放中即時生效
    return _volume;
  }

  // ── 預載日文聲音（fallback 用）──
  let _jaVoice = null;
  function getJaVoice() {
    if (_jaVoice) return _jaVoice;
    const voices = speechSynthesis.getVoices();
    const ja = voices.filter(v => v.lang.startsWith('ja') && !v.name.includes('Otoya'));
    _jaVoice =
      ja.find(v => v.name.includes('Kyoko')) ||
      ja.find(v => v.name.includes('O-ren')) ||
      ja.find(v => v.name.includes('Hana')) ||
      ja[0] || null;
    return _jaVoice;
  }
  if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.onvoiceschanged = () => { _jaVoice = null; getJaVoice(); };
    if (speechSynthesis.getVoices().length > 0) getJaVoice();
  }

  // ── SHA-256 hash → 前 16 字元 ──
  async function hashText(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16);
  }

  // ── 按鈕狀態 ──
  function setBtnPlaying(button) {
    if (!button) return;
    // 同時加 .playing 和 .speaking — 不同 lesson 的 CSS 用不同 class 名稱
    button.classList.add('playing', 'speaking');
    if (button.classList.contains('play-btn') || button.classList.contains('small-play-btn')) {
      button.dataset._origText = button.textContent;
      button.textContent = '🔊';
    }
  }
  function setBtnIdle(button) {
    if (!button) return;
    button.classList.remove('playing', 'speaking');
    if (button.dataset._origText !== undefined) {
      button.textContent = button.dataset._origText || '▶';
      delete button.dataset._origText;
    }
  }

  // ── 中斷正在播放的東西 ──
  let _currentAudio = null;
  function stopAll() {
    try { speechSynthesis.cancel(); } catch {}
    if (_currentAudio) {
      try { _currentAudio.pause(); } catch {}
      _currentAudio = null;
    }
  }

  // ── 主函式 ──
  async function speak(text, button, opts = {}) {
    const rate = opts.rate || 1.0;
    if (Object.hasOwn(YOMI, text)) text = YOMI[text];
    stopAll();
    setBtnPlaying(button);

    // 1. 嘗試本地 mp3
    try {
      const filename = (await hashText(text)) + '.mp3';
      const url = `${AUDIO_BASE}${filename}?v=${AUDIO_VER}`;
      const audio = new Audio(url);
      audio.playbackRate = rate;
      audio.volume = _volume;
      _currentAudio = audio;

      await new Promise((resolve, reject) => {
        audio.addEventListener('ended', () => {
          if (_currentAudio === audio) _currentAudio = null;
          setBtnIdle(button);
          resolve();
        });
        audio.addEventListener('error', () => reject(new Error('local audio not available')));
        audio.play().catch(reject);
      });
      return; // ✓ 本地音檔播完
    } catch {
      // 2. fallback 到 speechSynthesis
      _currentAudio = null;
    }

    await new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      u.rate = rate;
      u.pitch = 1;
      u.volume = _volume;
      const v = getJaVoice();
      if (v) u.voice = v;
      u.onend = () => { setBtnIdle(button); resolve(); };
      u.onerror = () => { setBtnIdle(button); resolve(); };
      speechSynthesis.speak(u);
    });
  }

  return { speak, hashText, stopAll, getVolume, setVolume, AUDIO_BASE };
})();
