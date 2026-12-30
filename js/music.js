/* original music, generated live with WebAudio (off by default). every room has its own style, and the studio has two (the dance
   floor and the instruments); walking between them crossfades. see musicSpot() in app.js for who plays where. */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// one bar per chord, 8 half-beats to a bar. kick / snare / hat / bassline: which half-beats they play on
const THEMES = {
  office: { name: 'lofi', bpm: 74, swing: .08, cut: 2000, crackle: .5, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], bass: [41, 40, 38, 36],
    kick: [0, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bassline: [0, 5], tune: [72, 74, 76, 79, 81], tuneOdds: .16, voice: 'keys' },
  nook: { name: 'classical', bpm: 66, swing: 0, cut: 4200, crackle: 0, chords: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], bass: [48, 45, 41, 43],
    kick: [], snare: [], hat: [], bassline: [0, 4], tune: [], tuneOdds: 0, voice: 'piano', arp: [0, 1, 2, 3, 2, 1, 2, 1],
    lead: [[76, 0, 79, 0, 77, 76, 74, 0], [72, 0, 76, 0, 74, 72, 71, 0], [69, 0, 72, 0, 77, 0, 76, 74], [74, 0, 71, 0, 72, 74, 67, 0]], leadVoice: 'strings' },
  closet: { name: 'runway', bpm: 122, swing: 0, cut: 4600, crackle: 0, chords: [[56, 60, 63, 67], [56, 60, 63, 67], [53, 56, 60, 63], [58, 61, 65, 68]], bass: [44, 44, 41, 46],
    kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7], bassline: [1, 3, 5, 7], tune: [75, 77, 80, 82], tuneOdds: .1, voice: 'pluck', stab: [3, 6] },
  dance: { name: 'hip hop', bpm: 92, swing: .16, cut: 3400, crackle: .25, chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]], bass: [33, 33, 29, 28],
    kick: [0, 3, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], roll16: [7], bassline: [], sub: [0, 3, 5], tune: [69, 72, 74, 76], tuneOdds: .18, voice: 'pluck', stab: [0, 3] },
  instruments: { name: 'electric guitar', bpm: 104, swing: 0, cut: 5200, crackle: 0, chords: [[40, 47, 52], [43, 50, 55], [45, 52, 57], [38, 45, 50]], bass: [28, 31, 33, 26],
    kick: [0, 3, 4], snare: [2, 6], hat: [0, 2, 4, 6], bassline: [0, 1, 3, 4, 6, 7], tune: [], tuneOdds: 0, voice: 'guitar', stab: [0, 1, 3, 4, 6],
    lead: [[64, 0, 67, 69, 0, 71, 69, 67], [74, 0, 71, 0, 69, 67, 0, 69], [76, 0, 74, 76, 0, 79, 76, 74], [71, 69, 67, 0, 64, 0, 62, 0]], leadVoice: 'guitar', leadEvery: 2 },
  keys: { name: 'live on the keyboard', bpm: 96, swing: .06, cut: 5200, crackle: 0, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], bass: [48, 45, 41, 43],
    kick: [], snare: [], hat: [], bassline: [0, 3, 4], tune: [76, 79, 81, 83, 84, 88], tuneOdds: .5, voice: 'piano', arp: [0, 2, 1, 3, 2, 3, 1, 2] },
  bedroom: { name: 'falling asleep', bpm: 50, swing: 0, cut: 1500, crackle: .25, chords: [[53, 60, 64, 67], [57, 60, 64, 71], [50, 57, 60, 65], [48, 55, 62, 64]], bass: [41, 45, 38, 36],
    kick: [], snare: [], hat: [], bassline: [], tune: [84, 86, 88, 91, 93], tuneOdds: .24, voice: 'pad' },
};
const VOL = .2;

export function startMusic(room) {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const vinyl = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), vd = vinyl.getChannelData(0); for (let i = 0; i < vd.length; i++) vd[i] = Math.random() < .0007 ? (Math.random() * 2 - 1) * .5 : (Math.random() * 2 - 1) * .015;

  function player(T) {
    const bus = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = T.cut; bus.gain.value = 0; bus.connect(lp); lp.connect(out);
    let hiss; if (T.crackle) { const s = hiss = ac.createBufferSource(), g = ac.createGain(); s.buffer = vinyl; s.loop = true; g.gain.value = T.crackle; s.connect(g); g.connect(bus); s.start(); }
    const tone = (type, f, t0, dur, vol, attack, sustain) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(Math.max(.0001, vol * sustain), t0 + Math.max(attack + .01, dur * .7)); g.gain.linearRampToValueAtTime(0, t0 + dur);
      o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + .05);
    };
    const keys = (m, t0, dur, vol) => { const f = mtof(m); tone('sine', f, t0, dur, vol, .02, .25); tone('triangle', f * .9965, t0, dur, vol * .35, .02, .25); };
    const VOICE = {
      keys,
      pluck: (m, t0, dur, vol) => { tone('sawtooth', mtof(m), t0, Math.min(dur, .22), vol * .5, .004, .03); tone('triangle', mtof(m), t0, Math.min(dur, .3), vol, .004, .04); },
      piano: (m, t0, dur, vol) => { const f = mtof(m); tone('triangle', f, t0, dur, vol, .006, .08); tone('sine', f * 2, t0, dur * .6, vol * .3, .004, .03); },
      pad: (m, t0, dur, vol) => { const f = mtof(m); tone('sine', f, t0, dur * 1.25, vol, dur * .35, .6); tone('sine', f * 1.004, t0, dur * 1.25, vol * .6, dur * .4, .6); },
    };
    // electric guitar: detuned saws into an overdriven amp
    let amp; const guitar = (m, t0, dur, vol, bend) => {
      if (!amp) { amp = ac.createGain(); const ws = ac.createWaveShaper(), cab = ac.createBiquadFilter(), lo = ac.createBiquadFilter(), post = ac.createGain(), c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 512 - 1) * 5); ws.curve = c; ws.oversample = '4x'; cab.type = 'lowpass'; cab.frequency.value = 2900; lo.type = 'highpass'; lo.frequency.value = 95; post.gain.value = .17; amp.connect(ws); ws.connect(cab); cab.connect(lo); lo.connect(post); post.connect(bus); }
      const g = ac.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * 5, t0 + .006); g.gain.exponentialRampToValueAtTime(vol * 1.6, t0 + dur * .8); g.gain.linearRampToValueAtTime(0, t0 + dur); g.connect(amp);
      for (const d of [-5, 5]) {
        const o = ac.createOscillator(); o.type = 'sawtooth'; const f = mtof(m); o.frequency.setValueAtTime(bend ? f * .944 : f, t0); if (bend) o.frequency.exponentialRampToValueAtTime(f, t0 + .09); o.detune.value = d;
        if (bend) { const v = ac.createOscillator(), a = ac.createGain(); v.frequency.value = 5.5; a.gain.setValueAtTime(0, t0); a.gain.linearRampToValueAtTime(f * .009, t0 + dur); v.connect(a); a.connect(o.frequency); v.start(t0); v.stop(t0 + dur); }
        o.connect(g); o.start(t0); o.stop(t0 + dur + .02);
      }
    };
    VOICE.guitar = guitar;
    VOICE.strings = (m, t0, dur, vol) => { for (const d of [.997, 1, 1.003]) tone('sawtooth', mtof(m) * d, t0, dur * 1.1, vol * .3, .09, .7); };
    const drum = (t0, k) => {
      if (k === 'kick') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + .18); g.gain.setValueAtTime(.55, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .3); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + .32); return; }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), hat = k === 'hat', len = hat ? .05 : .2;
      s.buffer = noise; f.type = hat ? 'highpass' : 'bandpass'; f.frequency.value = hat ? 7000 : 1800; g.gain.setValueAtTime(hat ? .05 : .18, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + len);
      s.connect(f); f.connect(g); g.connect(bus); s.start(t0); s.stop(t0 + len + .02);
    };
    const beat = 60 / T.bpm, voice = VOICE[T.voice]; let next = ac.currentTime + .08, step = 0;
    const timer = setInterval(() => {
      if (next < ac.currentTime - 1) next = ac.currentTime + .05;     // the tab was asleep: carry on from now
      while (next < ac.currentTime + 1.2) {
        const bar = Math.floor(step / 8) % 4, e = step % 8, t0 = next + (e % 2 ? beat * T.swing : 0);
        if (T.arp) voice(T.chords[bar][T.arp[e]], t0, beat * 1.6, .06);
        else if (T.stab ? T.stab.includes(e) : e === 0) T.chords[bar].forEach((m, i) => voice(m, t0 + i * (T.roll || 0), T.stab ? beat * .5 : beat * 4, .045));
        if (T.bassline.includes(e)) keys(T.bass[bar] - (T.stab ? 0 : 12), t0, T.stab ? beat * .45 : beat * 1.8, .12);
        if (T.sub?.includes(e)) tone('sine', mtof(T.bass[bar]) * 2, t0, beat * 1.1, .34, .008, .3);
        if (T.lead && Math.floor(step / 32) % (T.leadEvery || 1) === 0) { const n = T.lead[bar][e]; if (n) { let len = 1; while (e + len < 8 && !T.lead[bar][e + len]) len++; VOICE[T.leadVoice](n, t0, beat / 2 * len * .98, T.leadVoice === 'guitar' ? .05 : .07, true); } }
        for (const k of ['kick', 'snare', 'hat']) if (T[k].includes(e)) drum(t0, k);
        if (T.roll16?.includes(e)) for (const q of [.25, .5, .75]) drum(t0 + beat / 2 * q, 'hat');
        if (Math.random() < T.tuneOdds) (T.voice === 'pad' ? VOICE.piano : voice)(T.tune[Math.floor(Math.random() * T.tune.length)], t0, beat * (T.voice === 'pad' ? 3 : .9), .03);
        next += beat / 2; step++;
      }
    }, 100);
    const fade = (v, s) => { const now = ac.currentTime; bus.gain.cancelScheduledValues(now); bus.gain.setValueAtTime(bus.gain.value, now); bus.gain.linearRampToValueAtTime(v, now + s); };
    fade(VOL, 1.4);
    return { stop(s) { fade(0, s); clearInterval(timer); setTimeout(() => { hiss?.stop(); lp.disconnect(); }, s * 1000 + 100); } };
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
