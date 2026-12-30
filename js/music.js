/* original lofi, generated live with WebAudio (off by default) */
export function startMusic() {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const master = ac.createGain(); master.gain.value = 0; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2000;
  master.connect(lp); lp.connect(ac.destination); master.gain.linearRampToValueAtTime(.2, ac.currentTime + 2.5);
  const nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), ch = nb.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() < .0007 ? (Math.random() * 2 - 1) * .5 : (Math.random() * 2 - 1) * .015;
  const cr = ac.createBufferSource(); cr.buffer = nb; cr.loop = true; const cg = ac.createGain(); cg.gain.value = .5; cr.connect(cg); cg.connect(master); cr.start();
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], bass = [41, 40, 38, 36], pent = [72, 74, 76, 79, 81];
  const beat = 60 / 74; let next = ac.currentTime + .1, step = 0;
  const keys = (m, t0, dur, vol) => { for (const [type, det, v] of [['sine', 0, 1], ['triangle', -6, .35]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = mtof(m); o.detune.value = det; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * v, t0 + .02); g.gain.exponentialRampToValueAtTime(vol * v * .25, t0 + dur * .7); g.gain.linearRampToValueAtTime(0, t0 + dur); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .05); } };
  const drum = (t0, k) => {
    if (k === 'kick') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + .18); g.gain.setValueAtTime(.55, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .3); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + .32); return; }
    const s = ac.createBufferSource(); s.buffer = noise; const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = k === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = k === 'hat' ? 7000 : 1800;
    const v = k === 'hat' ? .05 : .18, len = k === 'hat' ? .05 : .2; g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + len); s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + len + .02);
  };
  const timer = setInterval(() => { while (next < ac.currentTime + .5) {
    const bar = Math.floor(step / 8) % 4, e = step % 8, t0 = next + (e % 2 ? beat * .08 : 0);
    if (e === 0) { chords[bar].forEach(m => keys(m, t0, beat * 4, .045)); keys(bass[bar] - 12, t0, beat * 1.8, .12); }
    if (e === 5) keys(bass[bar] - 12, t0, beat, .09);
    if (e === 0 || e === 5) drum(t0, 'kick'); if (e === 2 || e === 6) drum(t0, 'snare'); drum(t0, 'hat');
    if (e % 2 && Math.random() < .28) keys(pent[Math.floor(Math.random() * 5)] - (bar === 3 ? 2 : 0), t0, beat * .9, .03);
    next += beat / 2; step++; } }, 100);
  return { stop() { master.gain.linearRampToValueAtTime(0, ac.currentTime + .6); setTimeout(() => { clearInterval(timer); ac.close(); }, 700); } };
}

