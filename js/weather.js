/* live NYC weather + time of day, and the sky painted behind the windows */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const hash = (x, y = 0) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export const wx = { override: null, timeOverride: null, live: null, ok: false, temp: null, weather: 'clear', phase: 'day', flash: 0, nextFlash: 4 };
const SKY = {
  clear:  { dawn: ['#e2a2a3', '#f6d4a4'], day: ['#7fb0db', '#d3e6ee'], dusk: ['#6c5a8f', '#eb9e70'], night: ['#141a3a', '#3a3463'] },
  cloudy: { dawn: ['#b9a2a8', '#dcc8b6'], day: ['#a7b5c3', '#d6dce0'], dusk: ['#6e6480', '#bf957f'], night: ['#1e2136', '#38384f'] },
  rain:   { dawn: ['#8f8b9a', '#b5adb0'], day: ['#8693a3', '#b6bfc8'], dusk: ['#545066', '#8a7a82'], night: ['#151927', '#2a2d3f'] },
  snow:   { dawn: ['#cdbfc8', '#ece2e0'], day: ['#c6d0db', '#eef1f4'], dusk: ['#8f86a2', '#d2bdb8'], night: ['#262b44', '#4a4e69'] },
  fog:    { dawn: ['#c7b9ba', '#e1d6cc'], day: ['#c8c5c2', '#e3ded7'], dusk: ['#8f8590', '#c2aea4'], night: ['#33333e', '#55525c'] },
  storm:  { dawn: ['#5f5a6a', '#857c84'], day: ['#566070', '#868c98'], dusk: ['#3b3749', '#625866'], night: ['#0f111b', '#232533'] },
};
const wmo = c => c <= 1 ? 'clear' : c <= 3 ? 'cloudy' : (c === 45 || c === 48) ? 'fog' : ((c >= 71 && c <= 77) || c === 85 || c === 86) ? 'snow' : c >= 95 ? 'storm' : 'rain';
export const WORD = { clear: 'clear', cloudy: 'cloudy', rain: 'rainy', snow: 'snowy', fog: 'foggy', storm: 'stormy' };
function nyHours() { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()); return (+p.find(x => x.type === 'hour').value % 24) + (+p.find(x => x.type === 'minute').value) / 60; }
let sun = null;
function approxSun() { const n = new Date(), doy = Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 864e5), c = Math.cos(2 * Math.PI * (doy - 172) / 365); return { rise: 6.35 - .98 * c, set: 18.5 + 2 * c }; }
function phaseNow() { const h = nyHours(), s = sun || approxSun(); if (h < s.rise - .6 || h > s.set + .75) return 'night'; if (h < s.rise + .75) return 'dawn'; if (h > s.set - .9) return 'dusk'; return 'day'; }

export async function fetchWeather(onChange) {
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=40.7128&longitude=-74.006&current=temperature_2m,weather_code&daily=sunrise,sunset&forecast_days=1&temperature_unit=fahrenheit&timezone=America%2FNew_York');
    if (!r.ok) throw 0; const j = await r.json();
    const hm = s => +s.slice(11, 13) + s.slice(14, 16) / 60;
    sun = { rise: hm(j.daily.sunrise[0]), set: hm(j.daily.sunset[0]) };
    wx.live = wmo(j.current.weather_code); wx.temp = Math.round(j.current.temperature_2m); wx.ok = true;
  } catch { wx.ok = false; wx.live = 'clear'; }   // on failure: clear sky at the real NYC time, no label
  update(); onChange?.();
}
export function update() {
  wx.weather = wx.override || wx.live || 'clear';
  wx.phase = wx.timeOverride || phaseNow();
}
export function label() {
  if (wx.override || wx.timeOverride) return `preview: ${WORD[wx.weather]}, ${wx.phase}`;
  return wx.ok ? `NYC, ${wx.temp}°F, ${WORD[wx.weather]}` : '';
}
// how the room should look: n = share of the night render, plus colour grading
export function lookTarget() {
  const ph = wx.phase, w = wx.weather;
  const n = { night: 1, dawn: .55, dusk: .5, day: 0 }[ph];
  const dim = { clear: 0, cloudy: .1, rain: .2, snow: .04, fog: .12, storm: .34 }[w] * (ph === 'night' ? .4 : 1);
  const desat = { clear: 0, cloudy: .15, rain: .28, snow: .12, fog: .3, storm: .35 }[w];
  const warm = ph === 'dusk' ? .22 : ph === 'dawn' ? .16 : 0;
  return { n, dim, desat, warm, haze: w === 'fog' ? .1 : 0, cool: (w === 'rain' || w === 'storm' || w === 'snow') ? .12 : 0 };
}
export function tickStorm(dt) {
  if (wx.weather === 'storm' && !reduce) { wx.nextFlash -= dt; if (wx.nextFlash <= 0) { wx.flash = 1; wx.nextFlash = 5 + Math.random() * 7; } wx.flash = Math.max(0, wx.flash - dt * 2.5); } else wx.flash = 0;
}

// skyline: f = height as a fraction of the window (some proper skyscrapers), sp = spire, st = stepped top
const skyline = (() => { const b = []; let x = 0, i = 0; while (x < 1600) { const w = 14 + Math.floor(hash(i, 1) * 24), r = hash(i, 2), big = hash(i, 5) > .72; b.push({ x, w, f: big ? .62 + r * .3 : .22 + r * .38, sp: hash(i, 3) > .8, st: hash(i, 6) > .6 }); x += w + (hash(i, 4) < .3 ? 3 : 0); i++; } return b; })();

// the office window sits behind the monitors, so it gets its own taller row of towers.
// [left edge, width, top] as fractions of the window (top: 0 = top of the glass), layer (0 = far, 1 = near), shape
const TOWERS = [
  [-.02, .13, .36, 0], [.2, .1, .3, 0, 'step'], [.42, .12, .4, 0], [.6, .1, .27, 0, 'step'], [.86, .14, .34, 0],
  [.05, .16, .3, 1, 'empire'], [.27, .12, .44, 1], [.37, .1, .34, 1, 'slant'], [.5, .12, .3, 1, 'chrysler'], [.65, .1, .46, 1, 'step'], [.74, .13, .24, 1, 'taper'], [.9, .12, .42, 1],
];
function drawTowers(ctx, q, u, cols, lit) {
  const [bl, br, tr, tl] = q, W = br[0] - bl[0], H = bl[1] - tl[1], base = br[1] + 8;
  const rect = (x, y, w, h) => ctx.fillRect(x, y, w, h), poly = (...pts) => { ctx.beginPath(); pts.forEach((a, i) => i ? ctx.lineTo(...a) : ctx.moveTo(...a)); ctx.fill(); };
  TOWERS.forEach(([fx, fw, ft, layer, shape], n) => {
    const x = bl[0] + fx * W, w = fw * W, c = x + w / 2, y = tl[1] + (tr[1] - tl[1]) * Math.min(1, Math.max(0, fx + fw / 2)) + ft * H;
    ctx.fillStyle = cols[layer];
    if (shape === 'empire') { rect(x, y + H * .1, w, base); rect(x + w * .16, y + H * .035, w * .68, H * .08); rect(x + w * .32, y - H * .01, w * .36, H * .06); poly([c - w * .09, y], [c, y - H * .13], [c + w * .09, y]); }
    else if (shape === 'chrysler') { rect(x, y + H * .07, w, base); ctx.beginPath(); ctx.ellipse(c, y + H * .075, w * .42, H * .075, 0, Math.PI, 0); ctx.fill(); poly([c - w * .1, y + H * .01], [c, y - H * .12], [c + w * .1, y + H * .01]); }
    else if (shape === 'taper') { poly([x, base], [x + w * .2, y], [x + w * .8, y], [x + w, base]); rect(c - u, y - H * .11, 2 * u, H * .12); }
    else if (shape === 'slant') poly([x, base], [x, y + H * .06], [x + w, y], [x + w, base]);
    else { rect(x, y, w, base); if (shape === 'step') rect(x + w * .22, y - H * .035, w * .56, H * .04); }
    // rows of windows: lit at night, a soft reflection by day
    const inset = shape === 'taper' ? w * .22 : 4 * u; ctx.fillStyle = lit ? '#ffd98a' : `rgba(255,255,255,${layer ? .2 : .13})`;
    for (let j = 0, yy = y + H * (shape === 'empire' || shape === 'chrysler' ? .12 : .08); yy < base; yy += 8 * u, j++)
      for (let i = 0, xx = x + inset; xx < x + w - inset - 2 * u; xx += 6.5 * u, i++) if (hash(i + n * 17, j) < (lit ? .42 : .75)) rect(xx, yy, 2.6 * u, 3.6 * u);
  });
}

/* paints the sky behind each window opening (image-pixel coordinates; the room image is drawn on top) */
export function drawSky(ctx, windows, t, u) {
  const w8 = wx.weather, ph = wx.phase, night = ph === 'night';
  const [top, bot] = SKY[w8][ph];
  for (const win of windows) {
    const q = win.quad, xs = q.map(p => p[0]), ys = q.map(p => p[1]);
    const x0 = Math.min(...xs) - 6, x1 = Math.max(...xs) + 6, y0 = Math.min(...ys) - 6, y1 = Math.max(...ys) + 6, w = x1 - x0, h = y1 - y0;
    const tall = h > 260 * u;
    const mx = (xs[0] + xs[1] + xs[2] + xs[3]) / 4, my = (ys[0] + ys[1] + ys[2] + ys[3]) / 4;
    ctx.save(); ctx.beginPath(); q.forEach((p, i) => { const dx = p[0] - mx, dy = p[1] - my, l = Math.hypot(dx, dy) || 1, ex = p[0] + dx / l * 4, ey = p[1] + dy / l * 4; i ? ctx.lineTo(ex, ey) : ctx.moveTo(ex, ey); }); ctx.closePath(); ctx.clip();   // clip to the window itself
    const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    const wx0 = x0 * 1.3;
    if (night && (w8 === 'clear' || w8 === 'cloudy')) for (let k = 0; k < (tall ? 18 : 9); k++) { ctx.globalAlpha = .5 + .5 * Math.sin(t * 1.5 + k * 2); ctx.fillStyle = '#fff6da'; ctx.fillRect(x0 + (k * 37 + wx0) % w, y0 + (k * 13) % (h * .4), 1.8 * u, 1.8 * u); }
    ctx.globalAlpha = 1;
    if (w8 === 'clear' || (w8 === 'cloudy' && !night)) {
      const cx = x0 + w * .7, cy = y0 + (ph === 'day' || night ? h * .2 : h * .6), R = Math.min(w, h) * .09;
      const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, R * 5); glow.addColorStop(0, night ? 'rgba(246,236,200,.55)' : 'rgba(255,240,190,.8)'); glow.addColorStop(1, 'rgba(255,240,190,0)');
      ctx.fillStyle = glow; ctx.fillRect(x0, y0, w, h);
      ctx.fillStyle = night ? '#f4ead0' : ph === 'day' ? '#fff3c4' : '#ffcf8f'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      if (night) { ctx.fillStyle = top; ctx.beginPath(); ctx.arc(cx + R * .5, cy - R * .3, R * .88, 0, 7); ctx.fill(); }
    }
    const nC = { clear: 1, cloudy: 3, rain: 4, storm: 5, snow: 3, fog: 2 }[w8] * (tall ? 2 : 1);
    ctx.fillStyle = w8 === 'storm' ? (night ? 'rgba(38,40,54,.95)' : 'rgba(77,82,98,.95)') : night ? 'rgba(58,61,85,.9)' : w8 === 'rain' ? 'rgba(154,163,174,.95)' : 'rgba(250,250,250,.92)';
    for (let k = 0; k < nC; k++) {
      const cx = x0 + ((k * 61 + wx0 * .5 + (reduce ? 0 : t * (3 + k) * u)) % (w + 60 * u)) - 30 * u, cy = y0 + h * (.1 + (k % 3) * (tall ? .07 : .1));
      ctx.beginPath(); ctx.ellipse(cx, cy, 22 * u, 8 * u, 0, 0, 7); ctx.ellipse(cx + 12 * u, cy - 5 * u, 14 * u, 8 * u, 0, 0, 7); ctx.ellipse(cx - 12 * u, cy - 2 * u, 10 * u, 6 * u, 0, 0, 7); ctx.fill();
    }
    // skyline: taller windows see more of the city
    const bcol = night ? '#25223c' : ph === 'dusk' ? '#5e4866' : w8 === 'fog' ? '#b3adae' : '#8a7f98';
    const bwU = u * (tall ? 1.6 : 1), H = h * (tall ? .92 : .85);
    const lightsOn = night || ph === 'dusk' || w8 === 'storm';
    if (win.room === 'office') drawTowers(ctx, q, u, [night ? '#34304f' : ph === 'dusk' ? '#7d6483' : w8 === 'fog' ? '#c4bfbf' : '#a9a3b8', bcol], lightsOn);
    else for (const b of skyline) {
      const bx = x0 + b.x * bwU - (wx0 % (900 * u)), bw = b.w * bwU, bh = b.f * H; if (bx > x1 || bx + bw < x0) continue;
      ctx.fillStyle = bcol; ctx.fillRect(bx, y1 - bh, bw, bh);
      if (b.st) ctx.fillRect(bx + bw * .2, y1 - bh - bh * .07, bw * .6, bh * .07 + 1);
      if (b.sp) ctx.fillRect(bx + bw / 2 - u, y1 - bh - bh * (b.st ? .2 : .14), 2 * u, bh * .14);
      if (lightsOn) { ctx.fillStyle = '#ffd98a'; const st = 6 * u; for (let yy = y1 - bh + 4 * u; yy < y1 - 3 * u; yy += st) for (let xx = bx + 3 * u; xx < bx + bw - 3 * u; xx += 5 * u) if (hash(xx | 0, yy | 0) < .35) ctx.fillRect(xx, yy, 2 * u, 2.5 * u); }
    }
    if (w8 === 'rain' || w8 === 'storm') {
      ctx.strokeStyle = night ? 'rgba(170,190,230,.55)' : 'rgba(230,238,246,.7)'; ctx.lineWidth = u;
      ctx.beginPath(); const n = (w8 === 'storm' ? 40 : 26) * (tall ? 3 : 1);
      for (let k = 0; k < n; k++) { const ry = y0 + ((k * 23 * u + (reduce ? 0 : t * 260 * u)) % (h + 20)) - 10, rx = x0 + (k * 31 * u + wx0) % w - (ry - y0) * .25; ctx.moveTo(rx, ry); ctx.lineTo(rx - 3 * u, ry + 10 * u); }
      ctx.stroke();
    }
    if (w8 === 'snow') { ctx.fillStyle = '#fff'; for (let k = 0; k < (tall ? 110 : 40); k++) { const s = .4 + (k % 5) * .12; ctx.beginPath(); ctx.arc(x0 + ((k * 37 * u + Math.sin(t + k) * 6 + wx0) % w), y0 + ((k * 19 * u + (reduce ? 0 : t * 30 * s * u)) % h), (1.2 + (k % 3) * .5) * u, 0, 7); ctx.fill(); } }
    if (w8 === 'fog') { const fg = ctx.createLinearGradient(0, y0, 0, y1); fg.addColorStop(0, night ? 'rgba(110,105,120,.35)' : 'rgba(235,230,224,.45)'); fg.addColorStop(1, night ? 'rgba(110,105,120,.8)' : 'rgba(235,230,224,.85)'); ctx.fillStyle = fg; ctx.fillRect(x0, y0, w, h); }
    if (wx.flash > 0) { ctx.fillStyle = `rgba(240,240,255,${wx.flash * .85})`; ctx.fillRect(x0, y0, w, h); }
    ctx.restore();
  }
}
