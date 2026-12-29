// 零依赖动作游戏程序化音效引擎 (Web Audio API) + 英语/中文语音朗读 (Web Speech API)
window.SoundFX = (function () {
  let ctx = null;
  let muted = false;
  let speechRate = 0.88;

  function getCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
    if (muted) return;
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, volume = 0.12, delay = 0) {
    if (muted) return;
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  return {
    setMuted(flag) { muted = Boolean(flag); },
    isMuted() { return muted; },
    setSpeechRate(rate) { speechRate = Math.max(0.6, Math.min(1.15, Number(rate) || 0.88)); },
    getSpeechRate() { return speechRate; },

    click() { playTone(560, 0.06, 'triangle', 0.1); },
    hop() { playTone(380, 0.11, 'sine', 0.12, 0, 740); },
    jump() { playTone(290, 0.16, 'triangle', 0.14, 0, 680); },
    whoosh() { playTone(460, 0.08, 'sine', 0.09, 0, 220); },
    gem(combo = 0) {
      const f = Math.min(1480, 620 + combo * 45);
      playTone(f, 0.08, 'sine', 0.11, 0, f * 1.18);
    },
    laser() { playTone(760, 0.07, 'square', 0.05, 0, 320); },
    smash() {
      playNoise(0.14, 0.15, 0);
      playTone(523, 0.1, 'triangle', 0.16, 0, 880);
      playTone(784, 0.15, 'triangle', 0.16, 0.07, 1175);
    },
    turbo() {
      playTone(330, 0.25, 'sawtooth', 0.09, 0, 990);
      playTone(523, 0.25, 'triangle', 0.14, 0.05, 1320);
    },
    boom() {
      playNoise(0.28, 0.2, 0);
      playTone(140, 0.28, 'sawtooth', 0.16, 0, 42);
    },
    hurt() {
      playNoise(0.12, 0.14, 0);
      playTone(230, 0.18, 'sawtooth', 0.13, 0, 95);
    },
    bossWarn() {
      playTone(440, 0.16, 'sawtooth', 0.11, 0, 300);
      playTone(440, 0.16, 'sawtooth', 0.11, 0.22, 300);
      playTone(520, 0.25, 'sawtooth', 0.13, 0.44, 240);
    },
    correct() {
      playTone(523.25, 0.1, 'triangle', 0.15, 0);
      playTone(659.25, 0.1, 'triangle', 0.15, 0.07);
      playTone(783.99, 0.16, 'triangle', 0.16, 0.14);
    },
    wrong() {
      playTone(260, 0.14, 'sawtooth', 0.09, 0);
      playTone(190, 0.2, 'sawtooth', 0.09, 0.1);
    },
    mine() {
      playNoise(0.08, 0.12, 0);
      playTone(210, 0.07, 'square', 0.09, 0);
      playTone(520, 0.09, 'triangle', 0.12, 0.04);
    },
    place() {
      playTone(340, 0.06, 'triangle', 0.13, 0, 480);
    },
    gacha() {
      [523, 587, 659, 784, 1046].forEach((n, idx) => playTone(n, 0.14, 'triangle', 0.14, idx * 0.07));
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.09, 0.18, 0.27, 0.4, 0.5];
      notes.forEach((n, i) => playTone(n, 0.22, 'triangle', 0.16, times[i]));
    },
    speak(text, lang = 'en-US', customRate) {
      if (muted || !text) return;
      if (!('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang;
        utter.rate = customRate || (lang.startsWith('en') ? speechRate : 0.98);
        utter.pitch = 1.05;
        const voices = window.speechSynthesis.getVoices() || [];
        const preferred = voices.find(v =>
          lang.startsWith('en')
            ? /en-US|en_US|en-GB/i.test(v.lang) && /Samantha|Jenny|Aria|Google|Natural|Zira/i.test(v.name)
            : /zh-CN|zh_CN/i.test(v.lang)
        ) || voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()));
        if (preferred) utter.voice = preferred;
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }
  };
})();
