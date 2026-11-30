'use strict';
/* Foguetório — som 100% sintetizado com WebAudio (sem arquivos).
   Explosões sobem numa escala pentatônica durante a cadeia; a trilha é um baião procedural
   (zabumba, triângulo e sanfona). */

const SFX = (() => {
  let ac = null, master = null, sfxBus = null, musBus = null, verb = null, noiseBuf = null;
  let sfxOn = true, musOn = true;
  let lastBoom = 0, burst = 0, lastTick = 0, lastPop = 0, lastCrackle = 0;
  const PENTA = [0, 2, 4, 7, 9];

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    master = ac.createGain();
    master.gain.value = 0.9;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.25;
    master.connect(comp);
    comp.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? 0.75 : 0; sfxBus.connect(master);
    musBus = ac.createGain(); musBus.gain.value = musOn ? 0.3 : 0; musBus.connect(master);
    const len = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    verb = ac.createConvolver();
    const il = Math.floor(ac.sampleRate * 1.6), ib = ac.createBuffer(2, il, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ib.getChannelData(c); for (let i = 0; i < il; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / il, 2.6); }
    verb.buffer = ib;
    const vg = ac.createGain(); vg.gain.value = 0.22;
    verb.connect(vg); vg.connect(sfxBus);
    if (musOn) startMusic();
  }
  const ok = () => ac && sfxOn && ac.state === 'running';

  function envGain(t, a, peak, dur, dest) {
    const gn = ac.createGain();
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    gn.connect(dest);
    return gn;
  }
  function tone(type, f, t, dur, vol, dest, to, glide) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + (glide || dur));
    o.connect(envGain(t, 0.005, vol, dur, dest || sfxBus));
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function noise(t, dur, type, freq, q, vol, dest, a) {
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, t); if (q) f.Q.value = q;
    s.connect(f);
    f.connect(envGain(t, a || 0.004, vol, dur, dest || sfxBus));
    s.start(t, Math.random() * 1.5, dur + 0.05);
    return f;
  }
  function panner(p) {
    if (!ac.createStereoPanner) return sfxBus;
    const n = ac.createStereoPanner();
    n.pan.value = p || 0;
    n.connect(sfxBus);
    n.connect(verb);
    return n;
  }
  function noteFreq(i) {
    const n = i < 15 ? i : 10 + ((i - 15) % 5);
    return 261.63 * Math.pow(2, (Math.floor(n / 5) * 12 + PENTA[n % 5]) / 12);
  }

  // ---------------------------------------------------------------- efeitos
  function boom(size = 1, idx = 0, p = 0, v = 1) {
    if (!ok()) return;
    const t = ac.currentTime;
    if (t - lastBoom < 0.04) { if (++burst > 2) return; } else burst = 0;
    lastBoom = t;
    const out = panner(p);
    const sz = U.clamp(size, 0.5, 2.2);
    const f = noise(t, 0.45 + 0.35 * sz, 'lowpass', 2600 / Math.sqrt(sz), 0.7, 0.55 * Math.min(1.3, sz) * v, out, 0.003);
    f.frequency.exponentialRampToValueAtTime(160, t + 0.5 * sz);
    tone('sine', 120, t, 0.3 * sz, 0.5 * Math.min(1.3, sz) * v, out, 36, 0.26);
    if (idx > 0) {
      const nf = noteFreq(idx - 1);
      tone('triangle', nf, t + 0.012, 0.55, 0.085 * v, out);
      tone('sine', nf * 2, t + 0.012, 0.3, 0.03 * v, out);
    }
  }
  function pop(idx = 0, p = 0, v = 1) {
    if (!ok()) return;
    const t = ac.currentTime;
    if (t - lastPop < 0.03) return;
    lastPop = t;
    const out = panner(p);
    noise(t, 0.12, 'bandpass', 1800, 1.2, 0.3 * v, out);
    if (idx > 0) tone('triangle', noteFreq(idx - 1), t, 0.35, 0.06 * v, out);
  }
  function crackle(v = 1) {
    if (!ok()) return;
    const t0 = ac.currentTime;
    if (t0 - lastCrackle < 0.15) return;
    lastCrackle = t0;
    for (let i = 0; i < 12; i++) noise(t0 + 0.08 + Math.random() * 0.5, 0.025, 'highpass', 3500, 0.5, (0.15 + Math.random() * 0.2) * v);
  }
  function launch(p = 0, v = 1) {
    if (!ok()) return;
    const t = ac.currentTime, out = panner(p);
    const f = noise(t, 0.62, 'bandpass', 500, 1.6, 0.13 * v, out, 0.1);
    f.frequency.exponentialRampToValueAtTime(2800, t + 0.55);
  }
  function volley(n) {
    if (!ok()) return;
    const t = ac.currentTime;
    const f = noise(t, 0.5, 'lowpass', 900, 0.5, 0.18, sfxBus, 0.01);
    f.frequency.exponentialRampToValueAtTime(300, t + 0.4);
  }
  function whistle(v = 1) {
    if (!ok()) return;
    const t = ac.currentTime;
    const o = tone('sine', 900, t, 0.55, 0.07 * v, sfxBus, 2600, 0.5);
    const lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = 22; lg.gain.value = 60;
    lfo.connect(lg); lg.connect(o.frequency);
    lfo.start(t); lfo.stop(t + 0.6);
  }
  function charge(v = 1) {
    if (!ok()) return;
    const t = ac.currentTime;
    tone('sawtooth', 70, t, 0.6, 0.05 * v, sfxBus, 420, 0.58);
    tone('sine', 140, t, 0.6, 0.06 * v, sfxBus, 840, 0.58);
  }
  function spark() {
    if (!ok()) return;
    const t = ac.currentTime;
    noise(t, 0.25, 'highpass', 4000, 0.7, 0.2);
    tone('square', 1400, t, 0.05, 0.03);
  }
  function whoosh() {
    if (!ok()) return;
    const t = ac.currentTime;
    const f = noise(t, 0.7, 'bandpass', 300, 2, 0.3, sfxBus, 0.15);
    f.frequency.exponentialRampToValueAtTime(1600, t + 0.35);
    f.frequency.exponentialRampToValueAtTime(400, t + 0.7);
  }
  function tick(kind) {
    if (!ok()) return;
    const t = ac.currentTime;
    if (kind === 'timer') { tone('square', 1568, t, 0.035, 0.035); tone('sine', 784, t, 0.08, 0.06); return; }
    if (t - lastTick < 0.035) return;
    lastTick = t;
    const f = kind === 'mult' ? 880 : kind === 'xmult' ? 1175 : kind === 'money' ? 1568 : 660;
    tone('square', f, t, 0.07, 0.035);
    tone('sine', f * 1.5, t + 0.03, 0.09, 0.03);
  }
  function chainEnd(total, count) {
    if (!ok()) return;
    const t = ac.currentTime;
    const big = count >= 10, huge = count >= 20;
    const notes = huge ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : big ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((f, i) => tone('triangle', f, t + i * 0.045, 0.9, 0.06));
    noise(t, 0.3, 'highpass', 5000, 0.5, 0.08);
  }
  function cheer(level) {
    if (!ok()) return;
    const t = ac.currentTime;
    const v = Math.min(0.28, 0.1 + level / 250);
    const f = noise(t, 1.6, 'bandpass', 900, 0.6, v, sfxBus, 0.25);
    f.frequency.linearRampToValueAtTime(1500, t + 0.5);
    noise(t + 0.05, 1.3, 'bandpass', 2300, 1.4, v * 0.5, sfxBus, 0.3);
  }
  function win() {
    if (!ok()) return;
    const t = ac.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => { tone('triangle', f, t + i * 0.09, 0.5, 0.08); tone('sine', f / 2, t + i * 0.09, 0.4, 0.04); });
    [523.25, 659.25, 783.99].forEach(f => tone('triangle', f, t + 0.6, 1.4, 0.05));
  }
  function lose() {
    if (!ok()) return;
    const t = ac.currentTime;
    [392, 369.99, 349.23, 329.63].forEach((f, i) => {
      const o = tone('sawtooth', f, t + i * 0.32, i === 3 ? 1.0 : 0.3, 0.05);
      if (i === 3) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = 8; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.96); l.stop(t + 2); }
    });
  }
  function buy() {
    if (!ok()) return;
    const t = ac.currentTime;
    noise(t, 0.08, 'highpass', 3000, 0.5, 0.15);
    tone('square', 1568, t + 0.04, 0.12, 0.04);
    tone('square', 2093, t + 0.11, 0.25, 0.04);
  }
  function deny() {
    if (!ok()) return;
    const t = ac.currentTime;
    tone('square', 220, t, 0.12, 0.04);
    tone('square', 185, t + 0.1, 0.16, 0.04);
  }
  function ui() {
    if (!ok()) return;
    tone('sine', 620, ac.currentTime, 0.07, 0.06, sfxBus, 900, 0.05);
  }
  function coin() {
    if (!ok()) return;
    const t = ac.currentTime;
    tone('square', 988, t, 0.07, 0.03);
    tone('square', 1319, t + 0.06, 0.12, 0.03);
  }
  // conquista desbloqueada: arpejo brilhante
  function unlock() {
    if (!ok()) return;
    const t = ac.currentTime;
    [659.25, 783.99, 987.77, 1318.5].forEach((f, i) => { tone('triangle', f, t + i * 0.07, 0.4, 0.07); tone('sine', f * 2, t + i * 0.07, 0.25, 0.02); });
    noise(t + 0.3, 0.45, 'highpass', 6000, 0.5, 0.06);
  }
  // pavio queimou sozinho: chiado que morre
  function fizzle() {
    if (!ok()) return;
    const t = ac.currentTime;
    const f = noise(t, 0.55, 'bandpass', 3200, 1, 0.2);
    f.frequency.exponentialRampToValueAtTime(500, t + 0.5);
  }
  // fogos de fundo: estrondo abafado, longe
  function distant(p = 0) {
    if (!ok()) return;
    const t = ac.currentTime;
    const out = panner(p);
    noise(t + 0.08, 0.9, 'lowpass', 420, 0.5, 0.1, out, 0.03);
    tone('sine', 72, t + 0.08, 0.45, 0.07, out, 40, 0.35);
  }

  // ---------------------------------------------------------------- música: baião procedural
  const M = { on: false, step: 0, next: 0, timer: null, bpm: 98 };
  const CH = [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 58]];
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function zab(t, v) {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(96, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.16);
    o.connect(envGain(t, 0.004, 0.55 * v, 0.32, musBus));
    o.start(t); o.stop(t + 0.36);
    noise(t, 0.05, 'lowpass', 500, 0.5, 0.15 * v, musBus);
  }
  function slap(t) { noise(t, 0.035, 'highpass', 2600, 0.6, 0.07, musBus); }
  function tri(t, open) {
    tone('sine', 2637, t, open ? 0.28 : 0.045, open ? 0.028 : 0.014, musBus);
    tone('sine', 3951, t, open ? 0.22 : 0.035, open ? 0.016 : 0.008, musBus);
  }
  function bass(t, m) { tone('triangle', mf(m), t, 0.28, 0.12, musBus); }
  function stab(t, chord) {
    for (const m of chord) {
      for (const det of [-7, 7]) {
        const o = ac.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = mf(m + 12);
        o.detune.value = det;
        const f = ac.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 1500;
        o.connect(f);
        f.connect(envGain(t, 0.012, 0.014, 0.2, musBus));
        o.start(t); o.stop(t + 0.25);
      }
    }
  }
  function playStep(st, t) {
    const bar = Math.floor(st / 16) % 4, s8 = st % 8, chord = CH[bar];
    if (s8 === 0) { zab(t, 1); bass(t, chord[0] - 12); }
    if (s8 === 3) { zab(t, 0.65); bass(t, chord[2] - 12); }
    if (s8 === 6) zab(t, 0.35);
    if (s8 === 2 || s8 === 6) slap(t);
    tri(t, s8 === 2 || s8 === 6);
    if (s8 === 4) stab(t, chord);
  }
  function schedule() {
    if (!ac || !M.on) return;
    const spb = 60 / M.bpm / 4;
    while (M.next < ac.currentTime + 0.14) {
      playStep(M.step, M.next);
      M.next += spb;
      M.step = (M.step + 1) % 64;
    }
  }
  function startMusic() {
    if (!ac || M.on) return;
    M.on = true;
    M.next = ac.currentTime + 0.1;
    M.step = 0;
    M.timer = setInterval(schedule, 30);
  }
  function stopMusic() { M.on = false; if (M.timer) clearInterval(M.timer); M.timer = null; }

  function setSfx(v) { sfxOn = !!v; if (sfxBus) sfxBus.gain.value = sfxOn ? 0.75 : 0; }
  function setMusic(v) {
    musOn = !!v;
    if (musBus) musBus.gain.value = musOn ? 0.3 : 0;
    if (musOn) startMusic(); else stopMusic();
  }
  function suspend(v) {
    if (!ac) return;
    try { v ? ac.suspend() : ac.resume(); } catch (e) { /* ignora */ }
  }

  return { init, boom, pop, crackle, launch, volley, whistle, charge, spark, whoosh, tick, chainEnd, cheer, win, lose, buy, deny, ui, coin, unlock, fizzle, distant, setSfx, setMusic, suspend };
})();
