/* the apartment's music, played live with WebAudio (off by default). every spot has its own track and walking between them crossfades.
   see musicSpot() in app.js for which one plays where. satie and beethoven are the real (public domain) tunes, the rest are original.
   play(p, bar, s, loop) says what sounds on step s of a bar; p holds the instruments. gain evens out the loudness. */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const hit = (pat, s) => pat[s % pat.length] !== '.' && pat[s % pat.length] !== ' ';
// a tune as [step, note, length] triples per bar
const tune = (p, v, bar, s, vol) => { for (const [at, m, len] of bar || []) if (at === s) for (const n of [].concat(m)) p[v](n, len, vol); };
const ELISE = [[76,75,76,71,74,72],[69,0,0,60,64,69],[71,0,0,64,68,71],[72,0,0,64,76,75],[76,75,76,71,74,72],[69,0,0,60,64,69],[71,0,0,64,72,71],[69,0,0,0,76,75]];
const ELISE_L = [0,[45,52,57],[40,52,56],[45,52,57],0,[45,52,57],[40,52,56],[45,52,57]];
const GYM = { 4: [[2,78,2],[4,81,2]], 5: [[0,79,2],[2,78,2],[4,73,2]], 6: [[0,71,2],[2,73,2],[4,74,2]], 7: [[0,69,6]], 8: [[0,66,6]] };
const TEENTAAL = 'Dha Dhin Dhin Dha Dha Dhin Dhin Dha Dha tin tin ta ta Dhin Dhin Dha'.split(' ');
const LEHRA = [[0,74,3],[3,73,1],[4,71,2],[6,69,2],[8,68,2],[10,69,2],[12,66,4],[16,64,2],[18,66,2],[20,68,2],[22,66,2],[24,64,2],[26,66,2],[28,69,2],[30,71,1],[31,73,1]];
const TAAN = [[0,74,4],[4,76,2],[6,78,2],[8,76,1],[9,74,1],[10,73,1],[11,71,1],[12,69,4]];
const VOL = .55;
const THEMES = {
  office: { name: 'sunset vibes', bpm: 80, bars: 4, swing: .2, cut: 4800, verb: .32, crackle: .2, gain: 0.67,
    play(p, b, s, l) { const c = [[56,60,63,67],[55,58,62,65],[53,56,60,63],[51,55,58,62]][b]; if (s === 0) { c.forEach(m => p.pad(m, 16, .04)); p.bass(c[0] - 24, 5, .22); } if (s === 6) p.bass(c[0] - 24, 3, .16);
    if (hit('x.....x.x.......', s)) p.kick(.55); if (hit('....x.......x...', s)) p.clap(.14); if (hit('x.x.x.x.x.x.x.xx', s)) p.hat(.07);
    if (hit('..x..x..x...x...', s)) p.vibes(c[(s + b + l) % 4] + 12, 6, .09); if (s === 14 && b % 2) p.vibes(c[2] + 24, 8, .06); } },
  nook: { name: 'satie, gymnopédie no. 1', bpm: 72, bars: 12, steps: 6, div: .5, cut: 4600, verb: .42, gain: 0.71,
    play(p, b, s) { const G = b % 2 === 0; if (s === 0) p.grand(G ? 43 : 38, 6, .15); if (s === 2) (G ? [59, 62, 66] : [57, 61, 66]).forEach(m => p.grand(m, 4, .06)); tune(p, 'grand', GYM[b], s, .17); } },
  closet: { name: 'front row house', bpm: 122, bars: 4, cut: 8000, verb: .16, gain: 0.48,
    play(p, b, s, l) { const r = [0, 0, -4, -2][b], c = [57, 60, 64, 67, 71].map(m => m + r); if (s % 4 === 0) p.kick(.75); if (s % 8 === 4) p.clap(.2); if (s % 4 === 2) p.open(.11); if (s % 2) p.hat(.04);
    if (hit('x..x..x...x..x..', s)) c.slice(1).forEach(m => p.stab(m, 2, .055)); if (hit('..x..xx...x..xx.', s)) p.synbass(33 + r, 1.6, .24); if (l % 2 && b % 2 && hit('....x..x..x.....', s)) p.vibes(c[(s >> 1) % 5] + 12, 4, .05); } },
  // a kathak class: teentaal (16 beats) on tabla, a tanpura drone, the repeating lehra melody on harmonium, and ankle bells. a tihai every 4th cycle lands on beat one
  dance: { name: 'kathak, teentaal', bpm: 132, bars: 4, steps: 32, div: .5, cut: 7500, verb: .3, gain: 0.72,
    play(p, b, s, l) { if (s % 8 === 0) p.tanpura([45, 50, 50, 38][s / 8 % 4], 14, .1);
    tune(p, 'reed', LEHRA, s, .05); if (b % 2) tune(p, 'sitar', b === 1 ? LEHRA : TAAN, s, .1);
    if (b === 3 && s >= 16) { const k = (s - 16) % 6; if (k === 4) { p.ge(.42); p.na(.17); p.bells(.05); } else if (k < 4) { p.na(.1, k % 2 ? .75 : 1.32); p.bells(.018); } return; }
    if (s % 2 === 0) { const i = s / 2, bol = TEENTAAL[i]; if (bol[0] === 'D') p.ge(i ? .32 : .44); if (bol.endsWith('in')) p.tin(.13); else p.na(.16); p.bells(i ? i % 4 ? .022 : .035 : .06); }
    else if (b === 2 || s % 8 === 7) { p.na(.06, s % 4 === 1 ? 1.32 : .75); if (b === 2) p.bells(.014); } } },
  instruments: { name: 'garage rock', bpm: 132, bars: 4, cut: 8500, verb: .1, gain: 0.34,
    play(p, b, s) { const R = [[40,'x..x..x.x.......'],[43,'x..x..x.........'],[45,'x..x..x.x.......'],[38,'x..x....x.x.x.x.']][b]; if (hit(R[1], s)) { p.dist(R[0], 2.4, .1); p.dist(R[0] + 7, 2.4, .08); p.dist(R[0] + 12, 2.4, .05); } if (s % 2 === 0) p.bass(R[0] - (R[0] > 42 ? 12 : 0), 1.8, .2); if (hit('x.....x.xx......', s)) p.kick(.85); if (hit('....x.......x...', s)) p.snare(.6, 1700); if (s % 2 === 0) p.hat(.1); if (s === 0 && b === 0) p.open(.2); } },
  keys: { name: 'beethoven, für elise', bpm: 72, bars: 8, steps: 6, div: .25, cut: 7000, verb: .24, gain: 0.37,
    play(p, b, s) { const n = ELISE[b][s]; if (n) p.grand(n, b % 4 === 0 || s > 2 ? 1.6 : 3, .15); const L = ELISE_L[b]; if (L && s < 3) p.grand(L[s], 3, .1); } },
  bedroom: { name: 'falling asleep', bpm: 50, bars: 4, steps: 8, div: .5, cut: 1500, crackle: .25, gain: .52,
    play(p, b, s) { if (s === 0) [[53, 60, 64, 67], [57, 60, 64, 71], [50, 57, 60, 65], [48, 55, 62, 64]][b].forEach(m => p.hush(m, .045)); if (Math.random() < .24) p.chime([84, 86, 88, 91, 93][Math.floor(Math.random() * 5)], .03); } },
};

/* ---------------------------------------------------------------- instruments */
function kit(ac) {
  const R = ac.sampleRate, buf = (sec, f, ch = 1) => { const b = ac.createBuffer(ch, Math.ceil(R * sec), R); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / R, i, d); } return b; };
  const k = { white: buf(2, () => Math.random() * 2 - 1), hall: buf(2.6, t => (Math.random() * 2 - 1) * Math.exp(-t * 2.6) * Math.min(1, t * 90), 2), strings: {} };
  k.dust = buf(4, () => Math.random() < .0006 ? (Math.random() * 2 - 1) * .5 : (Math.random() * 2 - 1) * .012);
  // a plucked string (Karplus-Strong): a burst of noise going round a delay line
  k.string = (m, bright, hold) => k.strings[[m, bright, hold]] ||= (() => { const f = hz(m), P = R / f - .5, n = Math.floor(P), fr = P - n, len = Math.ceil(R * 3), b = ac.createBuffer(1, len, R), d = b.getChannelData(0); let q = 0, dc = 0;
    for (let i = 0; i <= n; i++) { q += (Math.random() * 2 - 1 - q) * bright; d[i] = q; } for (let i = 0; i <= n; i++) dc += d[i] / (n + 1); for (let i = 0; i <= n; i++) d[i] -= dc;
    for (let i = n + 2; i < len; i++) { const x = d[i - n] * (1 - fr) + d[i - n - 1] * fr, y = d[i - n - 1] * (1 - fr) + d[i - n - 2] * fr; d[i] = hold * .5 * (x + y); } let mx = 0; for (const v of d) mx = Math.max(mx, Math.abs(v)); for (let i = 0; i < len; i++) d[i] /= mx; return b; })();
  return k;
}
function band(ac, K, dest, T) {
  const out = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain(), hall = ac.createConvolver(); lp.type = 'lowpass'; lp.frequency.value = T.cut || 8000; out.connect(lp); lp.connect(dest);
  hall.buffer = K.hall; wet.gain.value = (T.verb || 0) * .8; const send = ac.createGain(); send.connect(hall); hall.connect(wet); wet.connect(lp);
  const melodic = ac.createGain(); melodic.connect(out); melodic.connect(send);
  const S = 60 / T.bpm * (T.div || .25); let t0 = 0;
  const env = (vol, t, dur, at, sus, rel = .08) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(Math.max(1e-4, vol * sus), t + Math.max(at + .01, dur)); g.gain.linearRampToValueAtTime(0, t + Math.max(at + .01, dur) + rel); return g; };
  const osc = (type, f, t, dur, vol, at, sus, rel, to = melodic) => { const o = ac.createOscillator(), g = env(vol, t, dur, at, sus, rel); o.type = type; o.frequency.value = f; o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + (rel || .08) + .05); return o; };
  const noise = (t, len, vol, type, f, q = .7) => { const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = K.white; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + len); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + len + .02); };
  const filt = (type, f, q, to = melodic) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; };
  let amp; const drive = () => { if (amp) return amp; amp = ac.createGain(); const w = ac.createWaveShaper(), c = new Float32Array(2048), hp = filt('highpass', 90, .5), cab = filt('lowpass', 3200, .8, hp), g = ac.createGain(); for (let i = 0; i < 2048; i++) c[i] = Math.tanh((i / 1024 - 1) * 4.5); w.curve = c; w.oversample = '4x'; g.gain.value = .19; amp.connect(w); w.connect(g); g.connect(cab); return amp; };
  const p = {
    grand(m, len, vol) { const f = hz(m), d = Math.max(.25, len * S), ring = Math.min(d, 4.5), t = t0 + Math.random() * .008, v = vol * (.92 + Math.random() * .16); [[1, 1, 1], [2, .42, .7], [3, .2, .5], [4, .1, .35], [5.02, .05, .25]].forEach(([n, a, k]) => { if (f * n < 9000) osc('sine', f * n, t, ring, v * a, .004, Math.pow(.09, Math.min(1, ring / 1.6)) * k, .18); }); osc('triangle', f * 1.001, t, ring * .8, v * .3, .003, .05, .15); },
    vibes(m, len, vol) { const f = hz(m), d = Math.max(.7, len * S); osc('sine', f, t0, d, vol, .003, .08, .3); osc('sine', f * 4, t0, d * .35, vol * .28, .002, .04); },
    pad(m, len, vol) { const f = hz(m), d = len * S; for (const k of [.996, 1, 1.004]) osc('triangle', f * k, t0, d, vol * .6, Math.min(1.4, d * .35), .6, .8); },
    stab(m, len, vol) { const l = filt('lowpass', 1500, 2), d = len * S; for (const k of [.995, 1.005]) osc('sawtooth', hz(m) * k, t0, d, vol * .7, .005, .1, .1, l); },
    bass(m, len, vol) { const d = len * S; osc('sine', hz(m), t0, d, vol, .012, .4, .06, out); osc('triangle', hz(m) * 2, t0, d, vol * .22, .01, .15, .05, out); },
    synbass(m, len, vol) { const l = filt('lowpass', 700, 3, out), d = len * S; osc('sawtooth', hz(m), t0, d, vol * .8, .005, .35, .03, l); osc('sine', hz(m), t0, d, vol, .006, .5, .03, out); },
    sub(m, len, vol) { const o = osc('sine', hz(m), t0, len * S, vol, .004, .25, .06, out); o.frequency.setValueAtTime(hz(m) * 2.2, t0); o.frequency.exponentialRampToValueAtTime(hz(m), t0 + .05); osc('triangle', hz(m) * 2, t0, len * S, vol * .16, .004, .2, .05, out); },
    sitar(m, len, vol) { const s = ac.createBufferSource(), w = ac.createWaveShaper(), g = ac.createGain(), pre = ac.createGain(), c = new Float32Array(512), d = len * S; for (let i = 0; i < 512; i++) { const x = i / 256 - 1; c[i] = x > 0 ? Math.tanh(x * 5) : x * .8; } w.curve = c; s.buffer = K.string(m, .95, .998); s.playbackRate.setValueAtTime(.944, t0); s.playbackRate.exponentialRampToValueAtTime(1, t0 + .07); pre.gain.value = 1.4; g.gain.setValueAtTime(vol, t0); g.gain.setValueAtTime(vol, t0 + d); g.gain.linearRampToValueAtTime(0, t0 + d + .12); const h = filt('highpass', 260, .6); s.connect(pre); pre.connect(w); w.connect(g); g.connect(h); s.start(t0); s.stop(t0 + d + .13); },
    tanpura(m, len, vol) { const s = ac.createBufferSource(), w = ac.createWaveShaper(), c = new Float32Array(512), g = env(vol, t0, len * S, .03, .12, .4); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; c[i] = x > 0 ? Math.tanh(x * 3) : x * .9; } w.curve = c; s.buffer = K.string(m, .7, .9995); s.connect(w); w.connect(g); g.connect(melodic); s.start(t0); s.stop(t0 + len * S + .45); },
    reed(m, len, vol) { const l = filt('lowpass', 2300, .6), d = len * S; for (const k of [.998, 1.002]) osc('sawtooth', hz(m) * k, t0, d * .94, vol * .6, .035, .8, .06, l); osc('square', hz(m - 12), t0, d * .94, vol * .3, .04, .8, .06, l); },
    dist(m, len, vol) { const s = ac.createBufferSource(), g = env(vol * 9, t0, len * S, .003, .5, .03); s.buffer = K.string(m, .8, .998); s.connect(g); g.connect(drive()); s.start(t0); s.stop(t0 + len * S + .1); },
    hush(m, vol) { const f = hz(m), d = S * 8; osc('sine', f, t0, d * .875, vol, d * .35, .6, d * .375); osc('sine', f * 1.004, t0, d * .875, vol * .6, d * .4, .6, d * .375); },
    chime(m, vol) { const f = hz(m), d = S * 6; osc('triangle', f, t0, d * .7, vol, .006, .08, d * .3); osc('sine', f * 2, t0, d * .42, vol * .3, .004, .03, d * .18); },
    kick(vol) { const o = osc('sine', 48, t0, .26, vol, .002, .01, .03, out); o.frequency.setValueAtTime(150, t0); o.frequency.exponentialRampToValueAtTime(46, t0 + .09); noise(t0, .012, vol * .25, 'highpass', 1500); },
    snare(vol, f) { noise(t0, .17, vol, 'bandpass', f, .6); const o = osc('triangle', 185, t0, .09, vol * .7, .002, .02, .02, out); o.frequency.exponentialRampToValueAtTime(140, t0 + .08); },
    clap(vol) { for (const d of [0, .011, .023]) noise(t0 + d, d > .02 ? .16 : .02, vol * 1.8, 'bandpass', 1400, 1.1); },
    hat(vol, late = 0) { noise(t0 + late * S, .04, vol, 'highpass', 7500); }, open(vol) { noise(t0, .16, vol, 'highpass', 7000); },
    ge(vol) { const o = osc('sine', 85, t0, .32, vol, .003, .02, .04, out); o.frequency.setValueAtTime(78, t0); o.frequency.exponentialRampToValueAtTime(118, t0 + .16); },
    tin(vol) { osc('sine', 590, t0, .34, vol, .001, .03, .05); osc('sine', 890, t0, .2, vol * .3, .001, .03); noise(t0, .01, vol * .4, 'bandpass', 2400); },
    bells(vol) { for (let i = 0; i < 6; i++) osc('sine', 4200 + Math.random() * 3800, t0 + Math.random() * .035, .07 + Math.random() * .08, vol * (.4 + Math.random() * .6), .001, .02, .02); },
    na(vol, k = 1) { osc('sine', 590 * k, t0, .16, vol, .001, .02, .03); osc('sine', 1180 * k, t0, .09, vol * .5, .001, .02); noise(t0, .015, vol * .8, 'bandpass', 3000); },
  };
  const loops = []; const bed = (b, vol, f, wave) => { const s = ac.createBufferSource(), g = ac.createGain(), l = filt(f ? 'lowpass' : 'highpass', f || 200, .5, out); s.buffer = b; s.loop = true; g.gain.value = vol; s.connect(g); g.connect(l); s.start(); loops.push(s); if (wave) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = .11; a.gain.value = vol * .75; o.connect(a); a.connect(g.gain); o.start(); loops.push(o); } };
  if (T.crackle) bed(K.dust, T.crackle, 0);
  const n = T.steps || 16; let i = 0, next = 0;
  return {
    start(t) { next = t; },
    until(t) { while (next < t) { const s = i % n, bar = Math.floor(i / n) % T.bars, loop = Math.floor(i / n / T.bars); t0 = next + (T.swing && s % 2 ? S * T.swing : 0); T.play(p, bar, s, loop); next += S; i++; } },
    late(t) { if (next < t - .3) next = t + .05; },
    stop() { for (const s of loops) try { s.stop(); } catch {} lp.disconnect(); },
  };
}

export function startMusic(room) {
  const ac = new (window.AudioContext || window.webkitAudioContext)(), K = kit(ac);
  const out = ac.createDynamicsCompressor(), master = ac.createGain(); out.threshold.value = -8; out.ratio.value = 12; out.attack.value = .002; out.release.value = .12; master.gain.value = VOL; out.connect(master); master.connect(ac.destination);
  function player(T) {
    const bus = ac.createGain(); bus.gain.value = 0; bus.connect(out);
    const b = band(ac, K, bus, T), tick = () => { b.late(ac.currentTime); b.until(ac.currentTime + 1.2); }; b.start(ac.currentTime + .1); tick();
    const timer = setInterval(tick, 100), fade = (v, s) => { const now = ac.currentTime; bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(bus.gain.value, now); bus.gain.linearRampToValueAtTime(v, now + s); };
    fade(T.gain, .6);
    return { stop(s) { fade(0, s); clearInterval(timer); setTimeout(() => { b.stop(); bus.disconnect(); }, s * 1000 + 100); } };
  }
  let room_ = null, now = null;
  const api = {
    get name() { return THEMES[room_].name; },
    setRoom(r) { if (r === room_ || !THEMES[r]) return false; now?.stop(1.4); room_ = r; now = player(THEMES[r]); return true; },
    stop() { now?.stop(.6); setTimeout(() => ac.close(), 800); },
  };
  api.setRoom(THEMES[room] ? room : 'office');
  return api;
}
