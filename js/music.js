/* original music, generated live with WebAudio (off by default). every room has its own style; walking between rooms crossfades. */
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// one bar per chord, 8 half-beats to a bar. kick / snare / hat / bassline: which half-beats they play on
const THEMES = {
  office: { name: 'lofi', bpm: 74, swing: .08, cut: 2000, crackle: .5, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], bass: [41, 40, 38, 36],
    kick: [0, 5], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], bassline: [0, 5], tune: [72, 74, 76, 79, 81], tuneOdds: .16, voice: 'keys' },
  'creative studio': { name: 'dance class', bpm: 112, swing: 0, cut: 5200, crackle: 0, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]], bass: [45, 41, 36, 43],
    kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7], bassline: [0, 3, 5, 7], tune: [69, 72, 74, 76, 79, 81], tuneOdds: .42, voice: 'pluck', stab: [1, 4, 6] },
  nook: { name: 'rainy day piano', bpm: 60, swing: .06, cut: 2600, crackle: .7, chords: [[50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 59, 64], [57, 60, 64, 67]], bass: [38, 43, 36, 45],
    kick: [], snare: [], hat: [], bassline: [0], tune: [72, 74, 76, 77, 79, 83, 84], tuneOdds: .38, voice: 'piano', roll: .09 },
  closet: { name: 'runway house', bpm: 120, swing: 0, cut: 4200, crackle: 0, chords: [[56, 60, 63, 67], [56, 60, 63, 67], [53, 56, 60, 63], [58, 61, 65, 68]], bass: [44, 44, 41, 46],
    kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7], bassline: [1, 3, 5, 7], tune: [75, 77, 80, 82], tuneOdds: .1, voice: 'pluck', stab: [3, 6] },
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
        if (T.stab ? T.stab.includes(e) : e === 0) T.chords[bar].forEach((m, i) => voice(m, t0 + i * (T.roll || 0), T.stab ? beat * .5 : beat * 4, .045));
        if (T.bassline.includes(e)) keys(T.bass[bar] - (T.stab ? 0 : 12), t0, T.stab ? beat * .45 : beat * 1.8, .12);
        for (const k of ['kick', 'snare', 'hat']) if (T[k].includes(e)) drum(t0, k);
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
