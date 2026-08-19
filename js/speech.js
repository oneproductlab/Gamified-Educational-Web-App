/*
 * Speech module — audio support for instructions & questions using the
 * Web Speech API (text-to-speech). No external dependencies; degrades
 * gracefully when unsupported.
 */
const Speech2 = (function () {
  const MUTE_KEY = 'mathstars.muted';
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

  /*
   * Dora-style engaging voice:
   * - explicitly pick a FEMALE English voice
   * - higher pitch (child-like, playful)
   * - slightly slower, friendly pacing
   */
  const FEMALE_HINTS = ['female', 'kate', 'stephanie', 'victoria', 'susan', 'samantha', 'karen', 'serena', 'zira', 'sonia', 'libby', 'olivia', 'amy', 'emma', 'linda', 'heather', 'eva' , 'google uk english female'];
  let pickedVoice = null;

  function pickVoice() {
    if (pickedVoice || !supported()) return pickedVoice;
    try {
      const voices = window.speechSynthesis.getVoices();
      const en = voices.filter(function (v) { return /^en/i.test(v.lang); });
      pickedVoice = en.find(function (v) {
        const n = (v.name || '').toLowerCase();
        return FEMALE_HINTS.some(function (h) { return n.indexOf(h) !== -1; });
      }) || null;
    } catch (e) {}
    return pickedVoice;
  }

  function supported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  // voices load async in some browsers — retry selection when the list arrives
  if (supported()) {
    try {
      window.speechSynthesis.onvoiceschanged = pickVoice;
    } catch (e) {}
  }

  function speak(text) {
    if (muted || !supported() || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      const v = pickVoice();
      if (v) u.voice = v;
      u.pitch = 1.3;    // warm female tone without the squeak
      u.rate = 0.85;    // slow, encouraging pacing so kids can follow
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function stop() {
    if (!supported()) return;
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }

  function toggle() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
    if (muted) stop();
    return muted;
  }

  function isMuted() { return muted; }

  return { speak: speak, stop: stop, toggle: toggle, isMuted: isMuted, supported: supported };
})();

/*
 * Sfx module — synthesized sound effects via Web Audio (no audio files).
 * Honors the same mute toggle as Speech2. All effects are generated
 * procedurally: correct 'ding', wrong 'boing', monster 'roar', 'fanfare'.
 */
const Sfx = (function () {
  let ctx = null;

  function enabled() {
    try { return !Speech2.isMuted(); } catch (e) { return true; }
  }

  function ac() {
    if (ctx === null) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = AC ? new AC() : false;
      } catch (e) { ctx = false; }
    }
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  // basic oscillator with pitch+volume envelope
  function tone(c, opts) {
    const o = c.createOscillator();
    const g = c.createGain();
    const t0 = c.currentTime + (opts.at || 0);
    o.type = opts.type || 'sine';
    o.frequency.setValueAtTime(opts.f0, t0);
    if (opts.f1) o.frequency.exponentialRampToValueAtTime(Math.max(opts.f1, 1), t0 + opts.dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.25, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + opts.dur + 0.05);
  }

  // filtered white-noise burst (for the monster roar)
  function noise(c, opts) {
    const dur = opts.dur || 0.4;
    const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = opts.cutoff || 700;
    const g = c.createGain();
    const t0 = c.currentTime + (opts.at || 0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opts.vol || 0.35, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(c.destination);
    src.start(t0); src.stop(t0 + dur);
  }

  function play(kind) {
    if (!enabled()) return;
    const c = ac();
    if (!c) return;
    try {
      switch (kind) {
        case 'ding':     // correct answer — bright chime
          tone(c, { f0: 988, dur: 0.35, type: 'sine', vol: 0.28 });
          tone(c, { f0: 1480, dur: 0.30, type: 'sine', vol: 0.14, at: 0.05 });
          break;
        case 'boing':    // wrong answer — soft wobble "uh-oh"
          tone(c, { f0: 220, f1: 90, dur: 0.35, type: 'triangle', vol: 0.3 });
          break;
        case 'fanfare':  // lesson complete — little arpeggio
          tone(c, { f0: 523, dur: 0.16, type: 'square', vol: 0.18 });
          tone(c, { f0: 659, dur: 0.16, type: 'square', vol: 0.18, at: 0.12 });
          tone(c, { f0: 784, dur: 0.16, type: 'square', vol: 0.18, at: 0.24 });
          tone(c, { f0: 1046, dur: 0.4, type: 'square', vol: 0.22, at: 0.36 });
          break;
        case 'roar': {   // new monster — growl sweep + rumble noise
          tone(c, { f0: 320, f1: 65, dur: 0.65, type: 'sawtooth', vol: 0.32 });
          tone(c, { f0: 160, f1: 45, dur: 0.65, type: 'square', vol: 0.18 });
          noise(c, { dur: 0.5, vol: 0.22, cutoff: 500, at: 0.05 });
          break;
        }
      }
    } catch (e) { /* never let audio break the game */ }
  }

  return { play: play };
})();