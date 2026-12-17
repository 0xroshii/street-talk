// Street Talk audio: tactile procedural Web Audio effects (work offline) plus the pack's native voice through
// speechSynthesis. Nothing here knows any word: the view passes ttsText + ttsLang from the language pack.
// API: window.StreetTalkAudio = { unlock, setOptions, getOptions, playSfx, speak, speakSlowChunks, stop, hasVoice, voiceName }
(() => {
  const opts = { sfx: true, voice: true, slow: false };
  const RATE_NORMAL = 0.96, RATE_SLOW = 0.65, RATE_CHUNK = 0.75, CHUNK_PAUSE_MS = 260;

  // ---------------------------------------------------------------- Web Audio effects
  let ctx = null, master = null;
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch { return null; }
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch { /* ignore */ } }
    return ctx;
  }
  function tone(freq, start, dur, { type = 'sine', gain = 0.25, slide = 0 } = {}) {
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(start, dur, { gain = 0.2, freq = 2400, q = 0.9 } = {}) {
    const c = ac(); if (!c) return;
    const t0 = c.currentTime + start;
    const len = Math.max(1, Math.ceil(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let seed = 22695477; // deterministic grain, no Math.random needed
    for (let i = 0; i < len; i++) { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; d[i] = ((seed / 4294967296) * 2 - 1) * (1 - i / len); }
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  const SFX = {
    tap() { noise(0, 0.025, { gain: 0.16, freq: 3200 }); tone(1400, 0, 0.04, { type: 'triangle', gain: 0.05 }); },
    tile() { noise(0, 0.04, { gain: 0.22, freq: 1600, q: 1.4 }); tone(520, 0, 0.07, { type: 'triangle', gain: 0.09 }); },
    correct() { tone(660, 0, 0.16, { gain: 0.18 }); tone(990, 0.08, 0.24, { gain: 0.15 }); tone(1320, 0.16, 0.3, { gain: 0.08, type: 'triangle' }); },
    wrong() { tone(196, 0, 0.18, { type: 'triangle', gain: 0.14, slide: -40 }); tone(147, 0.07, 0.22, { type: 'triangle', gain: 0.1 }); },
    complete() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.34, { gain: 0.15, type: 'triangle' })); },
    next() { noise(0, 0.08, { gain: 0.06, freq: 900, q: 0.6 }); tone(880, 0.02, 0.06, { gain: 0.05 }); },
    hint() { tone(1175, 0, 0.12, { gain: 0.08 }); tone(1568, 0.07, 0.16, { gain: 0.06 }); },
    undo() { tone(620, 0, 0.06, { type: 'triangle', gain: 0.07, slide: -180 }); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.15, 0.38, { gain: 0.12, type: 'triangle' })); },
  };
  function playSfx(kind) {
    if (!opts.sfx) return;
    const fn = SFX[kind] || SFX.tap;
    try { fn(); } catch { /* effects are optional */ }
  }
  function unlock() {
    ac();
    // iOS/Safari: speechSynthesis also needs a first call inside a user gesture.
    try {
      if (window.speechSynthesis && !unlock.done) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
        unlock.done = true;
      }
    } catch { /* ignore */ }
  }

  // ---------------------------------------------------------------- native voice
  const synth = () => (typeof window !== 'undefined' && window.speechSynthesis ? window.speechSynthesis : null);
  let voices = [];
  function loadVoices() { try { voices = synth() ? synth().getVoices() || [] : []; } catch { voices = []; } return voices; }
  if (synth()) {
    loadVoices();
    try { synth().addEventListener ? synth().addEventListener('voiceschanged', loadVoices) : (synth().onvoiceschanged = loadVoices); } catch { /* ignore */ }
  }
  function voicesReady(timeout = 900) {
    if (!synth()) return Promise.resolve([]);
    if (loadVoices().length) return Promise.resolve(voices);
    return new Promise((resolve) => {
      const started = Date.now();
      const poll = () => { if (loadVoices().length || Date.now() - started > timeout) resolve(voices); else setTimeout(poll, 80); };
      poll();
    });
  }
  const PREFERRED = /premium|enhanced|neural|natural|siri|tingting|ting-ting|meijia|mei-jia|xiaoxiao|yunxi|yaoyao|huihui|google\s+(普通话|mandarin)|kanya|narisa|premwadee|pattara/i;
  function pickVoice(lang) {
    const want = String(lang || 'zh-CN').toLowerCase().replace('_', '-');
    const base = want.split('-')[0];
    const norm = (v) => String(v.lang || '').toLowerCase().replace('_', '-');
    const exact = voices.filter((v) => norm(v) === want);
    // zh-CN: prefer mainland voices over zh-TW / zh-HK when no exact match.
    const near = voices.filter((v) => norm(v).startsWith(base) && !(base === 'zh' && /-(hk|tw)$/.test(norm(v)) && want === 'zh-cn'));
    const anyBase = voices.filter((v) => norm(v).startsWith(base));
    const list = exact.length ? exact : near.length ? near : anyBase;
    return list.find((v) => PREFERRED.test(v.name)) || list.find((v) => v.localService) || list[0] || null;
  }

  let generation = 0;
  let keepAlive = null;
  function clearKeepAlive() { if (keepAlive) { clearInterval(keepAlive); keepAlive = null; } }
  function stop() {
    generation += 1;
    clearKeepAlive();
    try { synth() && synth().cancel(); } catch { /* ignore */ }
  }

  // Speak one utterance. Resolves { ok, reason } and never rejects, even without TTS (headless, muted voice).
  function utter(text, lang, rate, gen) {
    return new Promise((resolve) => {
      const s = synth();
      if (!s || typeof SpeechSynthesisUtterance === 'undefined') return resolve({ ok: false, reason: 'no-tts' });
      let settled = false, started = false;
      const finish = (ok, reason) => { if (settled) return; settled = true; clearKeepAlive(); clearTimeout(startWatch); clearTimeout(endWatch); resolve({ ok, reason }); };
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      const v = pickVoice(lang);
      if (v) u.voice = v;
      u.rate = rate; u.pitch = 1; u.volume = 1;
      u.onstart = () => { started = true; };
      u.onend = () => finish(true, 'end');
      u.onerror = (e) => finish(false, (e && e.error) || 'error');
      // Safari watchdog: if onstart never fires the engine is stuck; reset it once and resolve.
      const startWatch = setTimeout(() => {
        if (started || settled || gen !== generation) return;
        try { s.cancel(); } catch { /* ignore */ }
        finish(false, 'stalled');
      }, 2500);
      // Upper bound so a lost onend (Chrome/Safari bug) never hangs the UI.
      const endWatch = setTimeout(() => finish(started, 'timeout'), 3000 + (String(text).length * 420) / Math.max(0.3, rate));
      try {
        if (s.paused) s.resume();
        s.speak(u);
      } catch (err) { finish(false, 'speak-failed'); return; }
      // Chrome keepalive: long utterances get cut after ~15 s unless the queue is nudged.
      clearKeepAlive();
      keepAlive = setInterval(() => {
        if (settled || gen !== generation) { clearKeepAlive(); return; }
        try { if (s.speaking && !s.paused) { s.pause(); s.resume(); } } catch { /* ignore */ }
      }, 10000);
    });
  }

  async function speak(ttsText, ttsLang = 'zh-CN', { slow } = {}) {
    if (!opts.voice || !ttsText) return { ok: false, reason: opts.voice ? 'empty' : 'muted' };
    stop();
    const gen = generation;
    await voicesReady();
    if (gen !== generation) return { ok: false, reason: 'cancelled' };
    const useSlow = slow === undefined ? opts.slow : !!slow;
    return utter(String(ttsText), ttsLang, useSlow ? RATE_SLOW : RATE_NORMAL, gen);
  }

  // Word-by-word listening: each token at 0.75x with a short pause between them. Cancelled by stop()/speak().
  async function speakSlowChunks(tokenTexts, ttsLang = 'zh-CN') {
    const list = (tokenTexts || []).map((x) => String(x || '').trim()).filter(Boolean);
    if (!opts.voice || !list.length) return { ok: false, reason: opts.voice ? 'empty' : 'muted' };
    stop();
    const gen = generation;
    await voicesReady();
    let spoke = 0;
    for (let i = 0; i < list.length; i++) {
      if (gen !== generation) return { ok: false, reason: 'cancelled', spoke };
      const res = await utter(list[i], ttsLang, RATE_CHUNK, gen);
      if (res.ok) spoke += 1;
      else if (res.reason === 'no-tts') return { ok: false, reason: 'no-tts', spoke };
      if (i < list.length - 1) await new Promise((r) => setTimeout(r, CHUNK_PAUSE_MS));
    }
    return { ok: gen === generation, reason: gen === generation ? 'end' : 'cancelled', spoke };
  }

  function setOptions(next = {}) {
    for (const k of ['sfx', 'voice', 'slow']) if (k in next) opts[k] = !!next[k];
    if (!opts.voice) stop();
    return getOptions();
  }
  function getOptions() { return { ...opts }; }
  function hasVoice(lang = 'zh-CN') { loadVoices(); return !!(synth() && pickVoice(lang)); }
  function voiceName(lang = 'zh-CN') { loadVoices(); const v = pickVoice(lang); return v ? v.name : ''; }

  window.StreetTalkAudio = { unlock, setOptions, getOptions, playSfx, speak, speakSlowChunks, stop, hasVoice, voiceName, voicesReady };
})();
