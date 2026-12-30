/* divya's apartment — the walkable apartment.
   The apartment itself is modelled + rendered in Blender (blender/build_apartment.py) and comes
   in as images + scene.json (where every object, window, lamp and wall is). This file walks the
   avatar around it. All words live in content.js. */
import * as W from './weather.js';
import { startMusic } from './music.js';
import { PANELS, SPOT_ICON, ROOM_MENU, SAME, TOUR } from './panels.js';
import * as C from './content.js';

const ASSET = 'assets/apartment/';
const fresh = url => fetch(url, { cache: 'no-cache' });   // ask the server if the file changed, so a new render shows up on a normal refresh
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const q = new URLSearchParams(location.search);
// one dropped connection shouldn't lock visitors out: retry a few times before giving up
const retry = async (fn, tries = 4) => { for (let k = 1; ; k++) try { return await fn(); } catch (e) { if (k >= tries) throw e; await new Promise(r => setTimeout(r, 300 * k)); } };
const loadImg = src => retry(() => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; }));

let S, P, D, IMG = {}, DEPTH = null, FR = {}, u = 1;
const SLUG = { office: 'office', 'creative studio': 'studio', nook: 'nook', closet: 'closet', bedroom: 'bedroom' };
const ROOMC = { office: '#e9a84c', 'creative studio': '#8fb0c8', nook: '#c79bb8', closet: '#d48e8e', bedroom: '#b9cbe0' };
const roomAt = (X, Y) => S.rooms.find(({ floor: r }) => X >= r[0] && X < r[2] && Y >= r[1] && Y < r[3])?.name || 'office';   // floor = [x0, y0, x1, y1] in metres
const inside = (X, Y) => X > 0 && Y > 0 && X < S.bounds[2] && Y < S.bounds[3];

/* ---------------- projection helpers ---------------- */
const proj = (X, Y, Z = 0) => [P.origin[0] + X * P.x[0] + Y * P.y[0] + Z * P.z[0], P.origin[1] + X * P.x[1] + Y * P.y[1] + Z * P.z[1]];
let DET;
const unprojDir = (sx, sy) => [(sx * P.y[1] - P.y[0] * sy) / DET, (P.x[0] * sy - sx * P.x[1]) / DET];
const unprojFloor = (ix, iy) => unprojDir(ix - P.origin[0], iy - P.origin[1]);
const depthW = (X, Y, Z) => D.c0 + X * D.dx + Y * D.dy + Z * D.dz;
function sceneDepth(ix, iy) {
  const x = Math.floor(ix * D.scale), y = Math.floor(iy * D.scale);
  if (x < 0 || y < 0 || x >= DEPTH.w || y >= DEPTH.h) return Infinity;
  const i = (y * DEPTH.w + x) * 4, d = DEPTH.data;
  if (d[i + 3] < 128) return Infinity;
  return ((d[i] + d[i + 1] / 255) / 255) * (D.max - D.min) + D.min;
}

/* ---------------- walkability ---------------- */
const RAD = 0.17, CELL = 0.1;
let GX, GY, GRID;
function blocked(X, Y) {
  const b = S.bounds;
  if (X < b[0] + RAD || Y < b[1] + RAD || X > b[2] - RAD || Y > b[3] - RAD) return true;
  for (const r of S.solids) if (X > r[0] - RAD && X < r[2] + RAD && Y > r[1] - RAD && Y < r[3] + RAD) return true;
  return false;
}
function buildGrid() {
  GX = Math.ceil(S.bounds[2] / CELL); GY = Math.ceil(S.bounds[3] / CELL); GRID = new Uint8Array(GX * GY);
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) GRID[j * GX + i] = blocked((i + .5) * CELL, (j + .5) * CELL) ? 1 : 0;
}
const cellOf = (X, Y) => [clamp(Math.floor(X / CELL), 0, GX - 1), clamp(Math.floor(Y / CELL), 0, GY - 1)];
function nearestFree(X, Y) {
  const [ci, cj] = cellOf(X, Y);
  for (let r = 0; r < 40; r++) {
    let best = null, bd = 1e9;
    for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (i < 0 || j < 0 || i >= GX || j >= GY || GRID[j * GX + i]) continue;
      const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = [(i + .5) * CELL, (j + .5) * CELL]; }
    }
    if (best) return best;
  }
  return [X, Y];
}
function lineFree(a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.05);
  for (let k = 1; k <= n; k++) if (blocked(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false;
  return true;
}
function findPath(from, to) {
  const [si, sj] = cellOf(...from), [ti, tj] = cellOf(...to), N = GX * GY;
  const g = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = []; const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const s = sj * GX + si, t = tj * GX + ti; g[s] = 0; push(0, s);
  const H = k => Math.hypot(k % GX - ti, ((k / GX) | 0) - tj);
  while (heap.length) {
    const [, k] = pop(); if (closed[k]) continue; closed[k] = 1; if (k === t) break;
    const i = k % GX, j = (k / GX) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= GX || nj >= GY) continue;
      const nk = nj * GX + ni; if (GRID[nk] && nk !== t) continue;
      if (di && dj && (GRID[j * GX + ni] || GRID[nj * GX + i])) continue;
      const ng = g[k] + (di && dj ? 1.414 : 1); if (ng < g[nk]) { g[nk] = ng; came[nk] = k; push(ng + H(nk), nk); }
    }
  }
  if (came[t] < 0 && s !== t) return null;
  const cells = []; for (let k = t; k !== -1 && k !== s; k = came[k]) cells.push([(k % GX + .5) * CELL, (((k / GX) | 0) + .5) * CELL]);
  cells.reverse(); cells[cells.length - 1] = to;
  const out = []; let cur = from, i = 0;   // string-pull for smooth straight walks
  while (i < cells.length) { let j = cells.length - 1; while (j > i && !lineFree(cur, cells[j])) j--; out.push(cells[j]); cur = cells[j]; i = j + 1; }
  return out;
}

/* ---------------- state ---------------- */
const me = { X: 3.4, Y: 3.2, dir: 'front', moving: false, anim: 0, path: null, arrive: null, outfit: localStorage.getItem('outfit') || 'cozy' };
const cam = { x: 0, y: 0, k: 1, z: 0 };   // z = zoom relative to the whole-apartment view (0 = not set yet)
const keys = new Set();
let panelOpen = null, near = null, music = null, look = null, lookKey = '', hoverSpot = null;

/* ---------------- canvas ---------------- */
const view = $('#view'), ctx = view.getContext('2d');
const roomC = document.createElement('canvas'), rc = roomC.getContext('2d');
const avC = document.createElement('canvas'), ac = avC.getContext('2d', { willReadFrequently: true });
const occC = document.createElement('canvas'), oc = occC.getContext('2d');
let CW = 0, CH = 0, DPR = 1, BASE = 1;
function resize() {
  const r = $('#stage').getBoundingClientRect(); CW = r.width; CH = r.height; DPR = Math.min(2, devicePixelRatio || 1);
  view.width = Math.round(CW * DPR); view.height = Math.round(CH * DPR); view.style.width = CW + 'px'; view.style.height = CH + 'px';
  BASE = Math.min(CW / S.size[0], CH / S.size[1]) * 0.98;
}
const closeZoom = () => (CW < 700 ? 2.9 : CW < 1100 ? 2.2 : 1.9);
const toScreen = (ix, iy) => [(ix - cam.x) * cam.k + CW / 2, (iy - cam.y) * cam.k + CH / 2];
const toImage = (sx, sy) => [(sx - CW / 2) / cam.k + cam.x, (sy - CH / 2) / cam.k + cam.y];

function composeRoom(L) {
  const [w, h] = S.size;
  rc.globalCompositeOperation = 'copy'; rc.globalAlpha = 1; rc.drawImage(IMG.day, 0, 0);
  rc.globalCompositeOperation = 'source-over';
  if (L.n > 0) { rc.globalAlpha = L.n; rc.drawImage(IMG.night, 0, 0); rc.globalAlpha = 1; }
  if (L.desat > 0) { rc.globalCompositeOperation = 'saturation'; rc.globalAlpha = L.desat; rc.fillStyle = '#808080'; rc.fillRect(0, 0, w, h); rc.globalAlpha = 1; }
  rc.globalCompositeOperation = 'multiply';
  if (L.dim > 0) { rc.fillStyle = `rgb(${255 * (1 - L.dim)},${255 * (1 - L.dim)},${255 * (1 - L.dim * .8)})`; rc.fillRect(0, 0, w, h); }
  if (L.warm > 0) { rc.globalAlpha = L.warm; rc.fillStyle = W.wx.phase === 'dusk' ? '#ffb27a' : '#ffb9b0'; rc.fillRect(0, 0, w, h); rc.globalAlpha = 1; }
  if (L.cool > 0) { rc.globalAlpha = L.cool; rc.fillStyle = '#a9bede'; rc.fillRect(0, 0, w, h); rc.globalAlpha = 1; }
  rc.globalCompositeOperation = 'destination-in'; rc.drawImage(IMG.day, 0, 0);
  if (L.haze > 0) { rc.globalCompositeOperation = 'source-atop'; rc.globalAlpha = L.haze; rc.fillStyle = '#e8e2da'; rc.fillRect(0, 0, w, h); rc.globalAlpha = 1; }
  rc.globalCompositeOperation = 'source-over';
}

function drawAvatar(t) {
  const A = S.avatar, AV = A.scale, fr = FR[me.outfit]?.[me.dir]; if (!fr) return;
  const img = fr[me.moving ? 1 + (Math.floor(me.anim) % 6) : 0];
  const [fx, fy] = proj(me.X, me.Y, 0), [sw, sh] = A.size;
  // contact shadow
  const sr = 0.3 * Math.hypot(P.x[0], P.x[1]);
  const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, sr); g.addColorStop(0, 'rgba(30,18,24,.42)'); g.addColorStop(1, 'rgba(30,18,24,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(fx, fy, sr, sr * .5, 0, 0, 7); ctx.fill();
  // match the room light
  ac.globalCompositeOperation = 'copy'; ac.drawImage(img, 0, 0);
  const L = look, k = L.n * .5 + L.dim * .5;
  if (k > 0) { ac.globalCompositeOperation = 'multiply'; ac.fillStyle = `rgb(${255 - 140 * k},${255 - 160 * k},${255 - 115 * k})`; ac.fillRect(0, 0, sw, sh); }
  if (L.n > .3) { ac.globalCompositeOperation = 'source-atop'; ac.globalAlpha = .12 * L.n; ac.fillStyle = '#ffb35c'; ac.fillRect(0, 0, sw, sh); ac.globalAlpha = 1; }
  ac.globalCompositeOperation = 'destination-in'; ac.drawImage(img, 0, 0); ac.globalCompositeOperation = 'source-over';
  // hide the parts that are behind furniture (per-pixel depth test against the Blender depth map)
  const id = ac.getImageData(0, 0, sw, sh), px = id.data, dBase = depthW(me.X, me.Y, 0) - 0.07, ppz = -P.z[1];
  for (let j = 0; j < sh; j++) {
    const iy = fy + (j - A.foot[1]) / AV, hgt = Math.max(0, (fy - iy) / ppz), dA = dBase + hgt * D.dz;
    for (let i = 0; i < sw; i++) {
      const o = (j * sw + i) * 4; if (px[o + 3] === 0) continue;
      if (sceneDepth(fx + (i - A.foot[0]) / AV, iy) < dA - 0.08) px[o + 3] = 0;
    }
  }
  oc.putImageData(id, 0, 0);
  const breathe = (!me.moving && !reduce) ? Math.sin(t * 2.2) * .01 : 0;
  ctx.save(); ctx.translate(fx, fy); ctx.scale(1, 1 + breathe);
  ctx.drawImage(occC, -A.foot[0] / AV, -A.foot[1] / AV, sw / AV, sh / AV);
  ctx.restore();
}

function drawGlow(t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const base = .1 + look.n * .5;
  S.lamps.forEach((l, i) => {
    const flick = reduce ? 1 : 1 + Math.sin(t * 2.1 + i * 1.7) * .05 + Math.sin(t * 5.3 + i) * .025;
    const r = (l.kind === 'string' ? 60 : 110) * l.glow * u;
    const g = ctx.createRadialGradient(l.at[0], l.at[1], 0, l.at[0], l.at[1], r * flick * 1.4);
    g.addColorStop(0, `rgba(255,190,110,${base * .55 * flick})`); g.addColorStop(.45, `rgba(255,160,80,${base * .18})`); g.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = g; ctx.fillRect(l.at[0] - r * 1.5, l.at[1] - r * 1.5, r * 3, r * 3);
  });
  if (W.wx.flash > 0) for (const w of S.windows) {
    const cx = w.quad.reduce((s, p) => s + p[0], 0) / 4, cy = w.quad.reduce((s, p) => s + p[1], 0) / 4, r = 220 * u;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(235,240,255,${W.wx.flash * .35})`); g.addColorStop(1, 'rgba(235,240,255,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();
}
function drawSteam(t) {
  if (reduce) return;
  for (const [i, [x, y]] of S.steam.entries()) for (let k = 0; k < 3; k++) {
    const p = ((t * .35 + k / 3 + i * .37) % 1), yy = y - p * 46 * u, xx = x + Math.sin(t * 1.6 + k * 2 + p * 5) * 4 * u;
    ctx.fillStyle = `rgba(255,250,240,${(1 - p) * .28})`; ctx.beginPath(); ctx.arc(xx, yy, (2.5 + p * 5) * u, 0, 7); ctx.fill();
  }
}
const motes = Array.from({ length: 50 }, (_, i) => ({ x: W.hash(i, 9), y: W.hash(i, 10), s: W.hash(i, 11) }));
function drawMotes(t) {
  if (reduce) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const m of motes) {
    const x = m.x * S.size[0] + Math.sin(t * .2 + m.s * 9) * 30 * u, y = ((m.y * .8 + .1) * S.size[1] + Math.sin(t * .15 + m.s * 5) * 20 * u - t * 3 * m.s * u) % S.size[1];
    ctx.fillStyle = `rgba(255,225,170,${(.12 + .2 * Math.sin(t + m.s * 20) ** 2) * (.5 + look.n * .5)})`;
    ctx.beginPath(); ctx.arc(x, y < 0 ? y + S.size[1] : y, (1 + m.s * 1.5) * u, 0, 7); ctx.fill();
  }
  ctx.restore();
}

/* ---------------- movement ---------------- */
const SPEED = 2.9;
function setDirFromScreen(sx, sy) { me.dir = Math.abs(sy) > Math.abs(sx) * .8 ? (sy < 0 ? 'back' : 'front') : (sx > 0 ? 'right' : 'left'); }
function step(dt) {
  let vx = 0, vy = 0;
  const kx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), ky = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
  if (kx || ky) {
    me.path = null; me.arrive = null;
    const [wx_, wy_] = unprojDir(kx, ky), l = Math.hypot(wx_, wy_); vx = wx_ / l * SPEED; vy = wy_ / l * SPEED; setDirFromScreen(kx, ky);
  } else if (me.path?.length) {
    const [tx, ty] = me.path[0], dx = tx - me.X, dy = ty - me.Y, l = Math.hypot(dx, dy);
    if (l < 0.06) { me.path.shift(); if (!me.path.length) { me.path = null; const a = me.arrive; me.arrive = null; a?.(); } }
    else { vx = dx / l * SPEED; vy = dy / l * SPEED; setDirFromScreen(vx * P.x[0] + vy * P.y[0], vx * P.x[1] + vy * P.y[1]); }
  }
  me.moving = !!(vx || vy);
  if (me.moving) {
    // try the straight move; if something is in the way, slip around it (up to 70 degrees off), so
    // doorways and corners don't snag; last resort is sliding along one axis
    let moved = false;
    for (const a of [0, .35, -.35, .7, -.7, 1.05, -1.05]) {
      const c = Math.cos(a), sn = Math.sin(a), k = a ? Math.cos(a) : 1;
      const nx = me.X + (vx * c - vy * sn) * dt * k, ny = me.Y + (vx * sn + vy * c) * dt * k;
      if (!blocked(nx, ny)) { me.X = nx; me.Y = ny; moved = true; break; }
    }
    if (!moved) { const nx = me.X + vx * dt, ny = me.Y + vy * dt; if (!blocked(nx, me.Y)) me.X = nx; else if (!blocked(me.X, ny)) me.Y = ny; }
    me.anim += dt * 9;
  } else me.anim = 0;
}
function walkTo(X, Y, arrive) {
  const goal = blocked(X, Y) ? nearestFree(X, Y) : [X, Y];
  const p = findPath([me.X, me.Y], goal);
  if (!p) { arrive?.(); return; }
  me.path = p; me.arrive = arrive;
}
const rectDist = (r, X, Y) => Math.hypot(Math.max(r[0] - X, 0, X - r[2]), Math.max(r[1] - Y, 0, Y - r[3]));
function walkToSpot(s) {
  if (rectDist(s.foot, me.X, me.Y) < 0.75) { interact(s); return; }
  const cx = clamp(me.X, s.foot[0], s.foot[2]), cy = clamp(me.Y, s.foot[1], s.foot[3]);
  // aim for a free cell next to the object, on the side closest to the avatar
  let best = null, bd = 1e9;
  for (let a = 0; a < 24; a++) for (const rr of [0.35, 0.5, 0.7]) {
    const X = cx + Math.cos(a / 24 * 6.283) * rr, Y = cy + Math.sin(a / 24 * 6.283) * rr;
    if (blocked(X, Y) || rectDist(s.foot, X, Y) > 0.7) continue;
    const d = Math.hypot(X - me.X, Y - me.Y); if (d < bd) { bd = d; best = [X, Y]; }
  }
  const [gx, gy] = best || nearestFree((s.foot[0] + s.foot[2]) / 2, (s.foot[1] + s.foot[3]) / 2);
  walkTo(gx, gy, () => interact(s));
}
function findNear() {
  let best = null, bd = 0.75;
  for (const s of S.spots) { const d = rectDist(s.foot, me.X, me.Y); if (d < bd) { bd = d; best = s; } }
  return best;
}

/* ---------------- interact / panels ---------------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2200); }
function toggleMusic() {
  if (music) { music.stop(); music = null; } else music = startMusic();
  $('#sound').setAttribute('aria-pressed', !!music); $('#sound').innerHTML = music ? '<span aria-hidden="true">♪</span> music on' : '<span aria-hidden="true">♪</span> music off';
}
function interact(s) {
  if (s.id === 'speaker') { toggleMusic(); toast(music ? '♪ lofi on' : 'music off'); return; }
  openPanel(s.id);
}
const panelCtx = {
  get outfit() { return me.outfit; },
  setOutfit: id => setOutfit(id),
  weather: () => ({ ok: W.wx.ok, temp: W.wx.temp, word: W.WORD[W.wx.weather] }),
};
let panelCleanup = null, lastFocus = null;
function openPanel(id) {
  const def = PANELS[id]; if (!def) return;
  const spot = S.spots.find(s => s.id === id);
  if (panelOpen) panelCleanup?.(); else lastFocus = document.activeElement;   // stepping from one panel to the next
  const el = $('#panel');
  el.querySelector('.p-icon').textContent = def.icon;
  el.querySelector('.p-title').textContent = def.title;
  el.querySelector('.p-room').textContent = spot ? spot.room : '';
  el.querySelector('.p-body').innerHTML = def.body(panelCtx);
  el.querySelector('.p-body').scrollTop = 0;
  $('#panelWrap').hidden = false; panelOpen = id; keys.clear();
  panelCleanup = def.mount?.(el, panelCtx) || null;
  tourButtons(el, id);
  el.querySelector('.p-close').focus();
  history.replaceState(null, '', '#' + SLUG[roomAt(me.X, me.Y)] + '/' + id);
}
// go to an object and open it (bottom menu, prev / next)
function visit(id) {
  const s = S.spots.find(x => x.id === id); if (!s) return;
  me.path = null; me.arrive = null; teleportNear(s); openPanel(id);
}
const tourStep = (id, d) => { const i = TOUR.findIndex(t => t[0] === (SAME[id] || id)); return TOUR[(i + d + TOUR.length) % TOUR.length]; };
function tourButtons(el, id) {
  const [, prev] = tourStep(id, -1), [cur] = tourStep(id, 0), [, next] = tourStep(id, 1);
  el.querySelector('.p-prev').textContent = '‹ ' + prev; el.querySelector('.p-next').textContent = next + ' ›';
  el.querySelector('.p-count').textContent = `${TOUR.findIndex(t => t[0] === cur) + 1} / ${TOUR.length}`;
}
for (const [sel, d] of [['.p-prev', -1], ['.p-next', 1]]) $('#panel ' + sel).addEventListener('click', e => { visit(tourStep(panelOpen, d)[0]); e.currentTarget?.focus(); });
$('#aboutBtn').addEventListener('click', () => openPanel('photo')); $('#contactBtn').addEventListener('click', () => openPanel('letters'));
function closePanel() {
  if (!panelOpen) return;
  panelCleanup?.(); panelCleanup = null; $('#panelWrap').hidden = true; panelOpen = null;
  history.replaceState(null, '', '#' + SLUG[roomAt(me.X, me.Y)]);
  (lastFocus && document.body.contains(lastFocus) ? lastFocus : view).focus({ preventScroll: true });
}
$('#panelWrap').addEventListener('click', e => { if (e.target.id === 'panelWrap') closePanel(); });
$('#panel .p-close').addEventListener('click', closePanel);
$('#panel').addEventListener('keydown', e => {   // keep tab focus inside the panel
  if (e.key !== 'Tab') return;
  const f = [...$('#panel').querySelectorAll('button, a[href], summary, [tabindex="0"]')].filter(x => x.offsetParent);
  if (!f.length) return; const a = f[0], b = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
});

/* ---------------- outfits ---------------- */
async function loadOutfit(id) {
  if (FR[id]) return FR[id];
  const A = S.avatar, set = {};
  await Promise.all(A.dirs.map(async d => { set[d] = await Promise.all([...Array(A.frames)].map((_, f) => loadImg(ASSET + A.path.replace('{outfit}', id).replace('{dir}', d).replace('{frame}', f)))); }));
  return (FR[id] = set);
}
async function setOutfit(id) {
  if (!S.avatar.outfits.includes(id)) return;
  await loadOutfit(id); me.outfit = id; localStorage.setItem('outfit', id);
  toast('outfit changed ✦');
}

/* ---------------- HUD: labels, prompt, tooltip, bottom menu ---------------- */
const labelEls = [];
const hudBottom = () => { const bar = document.querySelector('.bar'); return bar ? bar.getBoundingClientRect().bottom : 0; };
function buildHud() {
  const ov = $('#labels');
  for (const r of S.rooms) {
    const b = document.createElement('button'); b.className = 'rlabel'; b.textContent = r.name; b.style.setProperty('--c', ROOMC[r.name]);
    b.addEventListener('click', () => goRoom(r.name)); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true');
    ov.appendChild(b); labelEls.push([b, r]);
  }
  // along the bottom: a button per room that opens the key to what's in it (also the keyboard-friendly way to open every object)
  $('#dockRooms').innerHTML = Object.keys(ROOM_MENU).map(n => `<button data-room="${n}" style="--c:${ROOMC[n]}" aria-expanded="false" aria-controls="key">${n} <span aria-hidden="true">▴</span></button>`).join('');
  $('#dockRooms').addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) b.dataset.room === keyRoom ? closeKey() : openKey(b); });
  $('#key').addEventListener('click', e => {
    const r = e.target.closest('[data-go]'), s = e.target.closest('[data-spot]'); if (!r && !s) return;
    closeKey(); if (r) goRoom(r.dataset.go); else visit(s.dataset.spot);
  });
  $('#key').addEventListener('keydown', e => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const f = [...$('#key').querySelectorAll('button')]; f[(f.indexOf(document.activeElement) + d + f.length) % f.length].focus();
  });
  addEventListener('pointerdown', e => { if (keyRoom && !e.target.closest('#key, #dockRooms')) closeKey(); });
  addEventListener('resize', () => closeKey());
}
let keyRoom = null, shownRoom = null;
function openKey(btn) {
  closeKey(); keyRoom = btn.dataset.room; keys.clear();
  btn.setAttribute('aria-expanded', true);
  const k = $('#key'); k.setAttribute('aria-label', `what's in the ${keyRoom}`); k.style.setProperty('--c', ROOMC[keyRoom]);
  k.innerHTML = `<button class="k-go" data-go="${keyRoom}">go to the ${keyRoom} →</button>` + ROOM_MENU[keyRoom].map(([id, label]) =>
    `<button data-spot="${id}"><span class="k-icon" aria-hidden="true">${SPOT_ICON[id]}</span><span><b>${label}</b>${(n => n && n !== label ? `<i>${n}</i>` : '')(S.spots.find(s => s.id === id)?.name)}</span></button>`).join('');
  k.hidden = false; k.scrollTop = 0;
  const r = btn.getBoundingClientRect(); k.style.left = clamp(r.left, 10, Math.max(10, innerWidth - k.offsetWidth - 10)) + 'px';
  k.querySelector('[data-spot]').focus({ preventScroll: true });
}
function closeKey() {
  if (!keyRoom) return;
  const btn = $(`#dockRooms [data-room="${keyRoom}"]`), had = $('#key').contains(document.activeElement);
  keyRoom = null; $('#key').hidden = true; btn.setAttribute('aria-expanded', false);
  if (had) btn.focus({ preventScroll: true });
}
function showRoom(name) {   // mark the room she's in
  if (name === shownRoom) return; shownRoom = name;
  for (const b of $('#dockRooms').children) b.toggleAttribute('aria-current', b.dataset.room === name);
}
function goRoom(name, snap = false) {
  const r = S.rooms.find(x => x.name === name); if (!r) return;
  me.path = null; [me.X, me.Y] = blocked(...r.entry) ? nearestFree(...r.entry) : r.entry; me.dir = 'front';
  history.replaceState(null, '', '#' + SLUG[name]);
  if (snap || reduce) snapCam();
}
function teleportNear(s) {
  const cx = (s.foot[0] + s.foot[2]) / 2, cy = (s.foot[1] + s.foot[3]) / 2;
  if (rectDist(s.foot, me.X, me.Y) < 1) return;
  for (const [dx, dy] of [[.7, .7], [.8, 0], [0, .8], [1.1, 1.1], [-.8, 0], [0, -.8]]) {
    const X = clamp(cx + dx, 0, S.bounds[2]), Y = clamp(cy + dy, 0, S.bounds[3]); if (!blocked(X, Y)) { me.X = X; me.Y = Y; me.dir = 'front'; return; }
  }
  [me.X, me.Y] = nearestFree(cx, cy);
}
function updateHud() {
  for (const [b, r] of labelEls) { const [sx, sy] = toScreen(...proj(...r.label)); b.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%)`; b.style.visibility = sy < hudBottom() + 14 ? 'hidden' : ''; }
  const pr = $('#prompt');
  if (near && !panelOpen && !me.path && !$('#bubble').classList.contains('show')) {
    const [sx, sy] = toScreen(...proj(me.X, me.Y, 1.68));
    pr.hidden = false; pr.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -100%)`;
    pr.innerHTML = `<span aria-hidden="true">${SPOT_ICON[near.id] || '✦'}</span> ${near.name} <kbd>${touch ? 'tap' : 'E'}</kbd>`;
  } else pr.hidden = true;
  const bu = $('#bubble');
  if (bu.classList.contains('show')) { const [sx, sy] = toScreen(...proj(me.X, me.Y, 1.7)); bu.style.transform = `translate(${clamp(sx, 170, CW - 170)}px, ${Math.max(sy, 230)}px) translate(-50%, -100%)`; }
  showRoom(roomAt(me.X, me.Y));
}
$('#prompt').addEventListener('click', () => near && interact(near));

/* ---------------- intro bubble ---------------- */
let introI = 0;
function showIntro() {
  introI = 0; $('#bubble').classList.add('show'); nextLine();
}
function nextLine() {
  const lines = localStorage.getItem('seenIntro') && !q.has('intro') ? ["oh hey, you're back! make yourself at home."] : C.intro;
  if (introI >= lines.length) { endIntro(); return; }
  const t = $('#bubble .b-text'), line = lines[introI++];
  clearInterval(nextLine.timer);
  if (reduce) t.textContent = line;
  else { let n = 0; t.textContent = ''; nextLine.timer = setInterval(() => { t.textContent = line.slice(0, ++n); if (n >= line.length) clearInterval(nextLine.timer); }, 18); }
  $('#bubble .b-next').textContent = introI >= lines.length ? 'let’s go ✦' : 'next ▸';
}
function endIntro() { clearInterval(nextLine.timer); $('#bubble').classList.remove('show'); localStorage.setItem('seenIntro', '1'); view.focus({ preventScroll: true }); }
$('#bubble .b-next').addEventListener('click', nextLine);
$('#bubble .b-skip').addEventListener('click', endIntro);

/* ---------------- input ---------------- */
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (panelOpen) closePanel(); else if (keyRoom) closeKey(); else if ($('#bubble').classList.contains('show')) endIntro(); return; }
  if (panelOpen || keyRoom) return;
  const tag = document.activeElement?.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if ($('#bubble').classList.contains('show')) { if (e.key === 'Enter' || e.key === ' ' || e.code === 'KeyE') { e.preventDefault(); nextLine(); } return; }
  if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); e.preventDefault(); return; }
  if (near && (e.code === 'KeyE' || ((e.key === 'Enter' || e.key === ' ') && document.activeElement === view))) { e.preventDefault(); interact(near); }
  if (e.code === 'KeyZ') toggleZoom();
});
addEventListener('keyup', e => { if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]); });
addEventListener('blur', () => keys.clear());

function spotAt(sx, sy) {
  const [ix, iy] = toImage(sx, sy);
  // on the floor (or a rug)? then it's a walk, not an object
  const [X, Y] = unprojFloor(ix, iy), ds = sceneDepth(ix, iy);
  const onFloor = Math.abs(ds - depthW(X, Y, 0)) < 0.05 && inside(X, Y);
  if (onFloor) return { floor: [X, Y] };
  const hits = S.spots.filter(s => ix >= s.rect[0] && ix <= s.rect[2] && iy >= s.rect[1] && iy <= s.rect[3]);
  // where the clicked pixel really is in the room (from the depth map), so overlapping objects don't steal each other's clicks
  const back = depthW(X, Y, 0) - ds, at = ds === Infinity ? null : [X - D.dx * back, Y - D.dy * back];
  const off = s => at ? Math.round(rectDist(s.foot, ...at) * 10) : 0;
  hits.sort((a, b) => off(a) - off(b) || (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]) - (b.rect[2] - b.rect[0]) * (b.rect[3] - b.rect[1]));
  if (hits[0]) return { spot: hits[0] };
  return ds === Infinity ? {} : { floor: [X, Y] };
}
view.addEventListener('pointermove', e => {
  if (touch) return;
  const r = view.getBoundingClientRect(), h = spotAt(e.clientX - r.left, e.clientY - r.top), tip = $('#tip');
  hoverSpot = h.spot || null;
  view.style.cursor = h.spot ? 'pointer' : h.floor ? 'crosshair' : 'default';
  if (!h.spot) { tip.hidden = true; return; }
  tip.innerHTML = `<b>${SPOT_ICON[h.spot.id] || ''} ${h.spot.name}</b>`; tip.hidden = false;
  tip.style.left = Math.min(innerWidth - 280, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 16) + 'px';
});
view.addEventListener('pointerleave', () => { $('#tip').hidden = true; });
view.addEventListener('click', e => {
  if (performance.now() - lastPinch < 350) return;
  if ($('#bubble').classList.contains('show')) { nextLine(); return; }
  const r = view.getBoundingClientRect(), h = spotAt(e.clientX - r.left, e.clientY - r.top);
  view.focus({ preventScroll: true });
  if (h.spot) { if (h.spot.id === 'speaker') { interact(h.spot); return; } walkToSpot(h.spot); }
  else if (h.floor) { const [X, Y] = h.floor; if (inside(X, Y)) walkTo(X, Y); ripple(e.clientX, e.clientY); }
});
function ripple(x, y) { if (reduce) return; const d = document.createElement('div'); d.className = 'ripple'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 600); }

const ZMIN = 0.85, ZMAX = 4.5;
function zoomLabel() {
  const close = cam.z > 1.25;
  $('#zoomBtn').setAttribute('aria-pressed', !close);
  $('#zoomBtn').innerHTML = close ? '<span aria-hidden="true">⤢</span> whole apartment' : '<span aria-hidden="true">⤡</span> follow me';
}
function setZoom(z) { cam.z = clamp(z, ZMIN, ZMAX); zoomLabel(); if (reduce) snapCam(); }
function toggleZoom() { setZoom((cam.z || closeZoom()) > 1.25 ? 1 : closeZoom()); }
// trackpad pinch (ctrl+wheel in chrome/firefox/edge), two-finger scroll, safari gestures, phone pinch
view.addEventListener('wheel', e => {
  e.preventDefault();
  const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
  setZoom(cam.z * Math.exp(-d * (e.ctrlKey ? 0.012 : 0.004)));
}, { passive: false });
let gz = 1;
addEventListener('gesturestart', e => { e.preventDefault(); gz = cam.z; });
addEventListener('gesturechange', e => { e.preventDefault(); setZoom(gz * e.scale); });
const pts = new Map(); let pinch0 = null;
view.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: cam.z }; } } });
view.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch0 && pts.size === 2) { const [a, b] = [...pts.values()]; setZoom(pinch0.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch0.d); }
});
let lastPinch = 0;
const endPt = e => { pts.delete(e.pointerId); if (pinch0 && pts.size < 2) { pinch0 = null; lastPinch = performance.now(); } };
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => view.addEventListener(t, endPt));
addEventListener('keydown', e => { if (panelOpen) return; if (e.key === '+' || e.key === '=') setZoom(cam.z * 1.2); if (e.key === '-' || e.key === '_') setZoom(cam.z / 1.2); });
$('#zoomBtn').addEventListener('click', toggleZoom);
$('#sound').addEventListener('click', toggleMusic);

/* ---------------- camera ---------------- */
function camTarget() {
  if (!cam.z) { cam.z = closeZoom(); zoomLabel(); }
  const k = BASE * cam.z, [ax, ay] = proj(me.X, me.Y, 0.8);
  if (cam.z <= 1.3) return [S.size[0] / 2, S.size[1] / 2, k];   // zoomed out: keep the whole apartment centred
  const hw = CW / 2 / k, hh = CH / 2 / k;  // follow her, but keep the view on the apartment (centred when zoomed out)
  const cl = (v, lo, hi, mid) => lo > hi ? mid : clamp(v, lo, hi);
  return [cl(ax, hw * .6, S.size[0] - hw * .6, S.size[0] / 2), cl(ay, hh * .55, S.size[1] - hh * .55, S.size[1] / 2), k];
}
function snapCam() { const [x, y, k] = camTarget(); cam.x = x; cam.y = y; cam.k = k; }

/* ---------------- loop ---------------- */
let last = performance.now(), lastGrain = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (now - last) / 1000); last = now; const t = now / 1000;
  W.tickStorm(dt);
  step(dt);
  near = findNear();
  const T = W.lookTarget();
  if (!look || reduce) look = { ...T }; else for (const k in T) look[k] += (T[k] - look[k]) * Math.min(1, dt * 2.5);
  const key = Object.values(look).map(v => v.toFixed(3)).join(',') + W.wx.phase;
  if (key !== lookKey) { composeRoom(look); lookKey = key; }
  const [tx, ty, tk] = camTarget(), e = reduce ? 1 : Math.min(1, dt * 4);
  cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e; cam.k += (tk - cam.k) * e;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, CW, CH);
  ctx.setTransform(cam.k * DPR, 0, 0, cam.k * DPR, (CW / 2 - cam.x * cam.k) * DPR, (CH / 2 - cam.y * cam.k) * DPR);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  W.drawSky(ctx, S.windows, t, u);
  ctx.drawImage(roomC, 0, 0);
  drawAvatar(t); drawSteam(t); drawGlow(t); drawMotes(t);
  updateHud();
  if (!reduce && now - lastGrain > 90) { grain(); lastGrain = now; }
}
function grain() { const gr = $('#grain'), gc = gr.getContext('2d'), im = gc.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } gc.putImageData(im, 0, 0); }

function refreshWx() { W.update(); const l = W.label(), c = $('#wx'); c.hidden = !l; c.textContent = l; document.body.dataset.phase = W.wx.phase; }

/* ---------------- start ---------------- */
(async () => {
  const bar = $('#loadbar');
  try {
    S = await retry(async () => (await fresh(ASSET + 'scene.json')).json()); S.spots = S.spots.filter(x => PANELS[x.id]);   // only things that open something are labelled
    P = S.projection; D = S.depth; u = S.size[0] / 2800;
    DET = P.x[0] * P.y[1] - P.y[0] * P.x[1];
    bar.style.width = '15%';
    const depthP = retry(async () => (await fresh(ASSET + D.file)).blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then(bm => {
      const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0);
      DEPTH = { w: bm.width, h: bm.height, data: x.getImageData(0, 0, bm.width, bm.height).data };
    });
    [IMG.day, IMG.night] = await Promise.all(['room-day.webp', 'room-night.webp'].map(async f => loadImg(URL.createObjectURL(await retry(async () => (await fresh(ASSET + f)).blob()))))); bar.style.width = '65%';
    if (!S.avatar.outfits.includes(me.outfit)) me.outfit = S.avatar.outfits[0];
    await Promise.all([depthP, loadOutfit(me.outfit)]); bar.style.width = '100%';
  } catch (err) { $('#loading p').textContent = 'hmm, the door is stuck. try refreshing?'; console.error(err); return; }
  roomC.width = S.size[0]; roomC.height = S.size[1];
  avC.width = occC.width = S.avatar.size[0]; avC.height = occC.height = S.avatar.size[1];
  buildGrid(); resize(); buildHud();
  // preview flags (not shown in the UI): ?wx=snow&time=dusk
  if (q.get('wx')) W.wx.override = q.get('wx'); if (q.get('time')) W.wx.timeOverride = q.get('time');
  refreshWx(); W.fetchWeather(refreshWx);
  setInterval(() => W.fetchWeather(refreshWx), 15 * 60 * 1000); setInterval(refreshWx, 60 * 1000);
  // where to start: #room or #room/object
  const [hr, hs] = decodeURIComponent(location.hash.slice(1)).split('/');
  const room = Object.keys(SLUG).find(k => SLUG[k] === hr);
  if (room) goRoom(room); else { [me.X, me.Y] = nearestFree(me.X, me.Y); }
  if (q.get('at')) { const [x, y] = q.get('at').split(',').map(Number); [me.X, me.Y] = nearestFree(x, y); }
  if (q.get('dir')) me.dir = q.get('dir');
  if (q.has('far')) toggleZoom();
  look = W.lookTarget(); composeRoom(look); snapCam();
  $('#loading').remove(); $('#app').hidden = false; resize(); snapCam();
  addEventListener('resize', () => { resize(); });
  $('#hint').textContent = touch ? 'tap the floor to walk · tap things to open them · pinch to zoom' : 'walk with WASD / arrows · E to open things · pinch or scroll to zoom';
  const spotId = hs || (PANELS[hr] ? hr : null);
  if (spotId && PANELS[spotId]) { const s = S.spots.find(x => x.id === spotId); if (s) teleportNear(s); openPanel(spotId); }
  else if (!q.has('nointro')) showIntro();
  view.focus({ preventScroll: true });
  requestAnimationFrame(frame);
  // warm the other outfits in the background
  setTimeout(() => S.avatar.outfits.forEach(o => loadOutfit(o)), 4000);
  window.__apt = { me, cam, S, openPanel, closePanel, goRoom };
})();
