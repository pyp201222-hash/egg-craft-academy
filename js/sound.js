// 真人美式英语发声（有道真人音频主通道 + 手机首触解锁防静音 + 离线TTS兜底）+ 街机动作音效引擎
window.SoundFX = (function () {
  let ctx = null;
  let muted = false;
  let speechRate = 0.9;
  let unlocked = false;

  // 复用单个 Audio 实例，首次点击解锁后在 iOS/安卓游戏过程中可随时自动播放英语！
  const voiceAudio = new Audio();
  voiceAudio.preload = 'auto';
  voiceAudio.crossOrigin = 'anonymous';
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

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

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    getCtx();
    try {
      voiceAudio.muted = true;
      voiceAudio.src = SILENT_WAV;
      const p = voiceAudio.play();
      if (p && p.then) {
        p.then(() => {
          voiceAudio.pause();
          voiceAudio.muted = false;
        }).catch(() => {
          voiceAudio.muted = false;
          unlocked = false;
        });
      } else {
        voiceAudio.muted = false;
      }
    } catch (e) {
      voiceAudio.muted = false;
    }
  }

  // 在用户第一次触屏/点击页面任何地方时自动解锁移动端音频策略
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(evt => {
    window.addEventListener(evt, unlock, { passive: true });
  });

  function playTone(freq, duration, type = 'sine', volume = 0.14, delay = 0, slideTo = null) {
    if (muted) return;
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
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

  function speakWebSpeechFallback(text, lang, rate) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang || 'en-US';
      utter.rate = rate || speechRate;
      utter.pitch = 1.04;
      const voices = window.speechSynthesis.getVoices() || [];
      const prefix = (lang || 'en').slice(0, 2).toLowerCase();
      const v = voices.find(item => item.lang && item.lang.toLowerCase().startsWith(prefix));
      if (v) utter.voice = v;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  function speak(text, lang = 'en-US', customRate) {
    if (muted || !text) return;
    const rate = customRate || speechRate;
    const isEnglish = !lang || lang.toLowerCase().startsWith('en');

    // 英语优先走真人美式发音 MP3（国内直连毫秒级，解决华为/小米/苹果无英文TTS哑巴问题）
    if (isEnglish) {
      const encoded = encodeURIComponent(String(text).trim());
      const url = `https://dict.youdao.com/dictvoice?audio=${encoded}&type=2`;
      try {
        voiceAudio.pause();
        voiceAudio.muted = false;
        voiceAudio.volume = 1.0;
        voiceAudio.src = url;
        voiceAudio.playbackRate = Math.max(0.65, Math.min(1.15, rate));
        voiceAudio.onerror = () => speakWebSpeechFallback(text, lang, rate);
        const p = voiceAudio.play();
        if (p && p.catch) {
          p.catch(() => speakWebSpeechFallback(text, lang, rate));
        }
        return;
      } catch (e) {
        speakWebSpeechFallback(text, lang, rate);
        return;
      }
    }
    speakWebSpeechFallback(text, lang, rate);
  }

  return {
    unlock,
    setMuted(flag) { muted = Boolean(flag); },
    isMuted() { return muted; },
    setSpeechRate(rate) { speechRate = Math.max(0.65, Math.min(1.15, Number(rate) || 0.9)); },
    getSpeechRate() { return speechRate; },

    click() { playTone(580, 0.06, 'triangle', 0.1); },
    hop() { playTone(380, 0.11, 'sine', 0.12, 0, 740); },
    jump() { playTone(290, 0.16, 'triangle', 0.14, 0, 700); },
    whoosh() { playTone(480, 0.08, 'sine', 0.09, 0, 220); },
    gem(combo = 0) {
      const f = Math.min(1560, 620 + combo * 45);
      playTone(f, 0.08, 'sine', 0.11, 0, f * 1.2);
    },
    laser() { playTone(820, 0.06, 'square', 0.045, 0, 340); },
    smash() {
      playNoise(0.14, 0.15, 0);
      playTone(523, 0.1, 'triangle', 0.16, 0, 920);
      playTone(784, 0.15, 'triangle', 0.16, 0.07, 1240);
    },
    turbo() {
      playTone(330, 0.28, 'sawtooth', 0.09, 0, 1080);
      playTone(523, 0.28, 'triangle', 0.15, 0.05, 1380);
    },
    boom() {
      playNoise(0.3, 0.22, 0);
      playTone(150, 0.3, 'sawtooth', 0.17, 0, 38);
    },
    hurt() {
      playNoise(0.12, 0.14, 0);
      playTone(230, 0.18, 'sawtooth', 0.13, 0, 90);
    },
    bossWarn() {
      playTone(440, 0.15, 'sawtooth', 0.12, 0, 290);
      playTone(440, 0.15, 'sawtooth', 0.12, 0.2, 290);
      playTone(540, 0.25, 'sawtooth', 0.14, 0.4, 220);
    },
    correct() {
      playTone(523.25, 0.1, 'triangle', 0.15, 0);
      playTone(659.25, 0.1, 'triangle', 0.15, 0.07);
      playTone(783.99, 0.16, 'triangle', 0.16, 0.14);
    },
    wrong() {
      playTone(260, 0.14, 'sawtooth', 0.09, 0);
      playTone(180, 0.2, 'sawtooth', 0.09, 0.1);
    },
    mine() {
      playNoise(0.08, 0.12, 0);
      playTone(220, 0.07, 'square', 0.09, 0);
      playTone(540, 0.09, 'triangle', 0.12, 0.04);
    },
    place() { playTone(350, 0.06, 'triangle', 0.13, 0, 500); },
    gacha() {
      [523, 587, 659, 784, 1046].forEach((n, idx) => playTone(n, 0.14, 'triangle', 0.14, idx * 0.07));
    },
    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.09, 0.18, 0.27, 0.4, 0.5];
      notes.forEach((n, i) => playTone(n, 0.22, 'triangle', 0.16, times[i]));
    },
    speak
  };
})();
