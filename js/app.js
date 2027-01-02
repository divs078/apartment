/* divya's apartment — the walkable apartment.
   The apartment itself is modelled + rendered in Blender (blender/build_apartment.py) and comes
   in as images + scene.json (where every object, window, lamp and wall is). This file walks the
   visitor and divya around it, and lets them talk and do things together (js/actions.js). All words live in content.js. */
import * as W from './weather.js';
import { startMusic } from './music.js';
import { PANELS, SPOT_ICON, ROOM_MENU, SAME, TOUR, EMPTY } from './panels.js?v=202701012134';
import * as C from './content.js?v=202701012134';
import * as AV from './avatar.js';
import { ACTIONS, SPOT_ACTION, DAILY } from './actions.js';
import { makeDog } from './dog.js';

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
// two people live in here: the visitor (me, the one you control) and divya
const actor = o => ({ X: 3.4, Y: 3.2, dir: 'front', moving: false, anim: 0, path: null, arrive: null, act: null, occ: document.createElement('canvas'), key: '', speed: 2.9, ...o });
const me = actor({ role: 'guest', look: AV.tidy(null), name: '' });   // nothing is saved: every visit starts from the beginning
const divya = actor({ role: 'divya', look: 'cozy', speed: 2.6, next: 0 });
const dist = () => Math.hypot(me.X - divya.X, me.Y - divya.Y);
const cam = { x: 0, y: 0, k: 1, z: 0 };   // z = zoom relative to the whole-apartment view (0 = not set yet)
const keys = new Set();
let dog = null;   // the dachshund (js/dog.js)
let panelOpen = null, near = null, nearDivya = false, talk = null, tour = null, job = null, clock = 0, music = null, look = null, lookKey = '', hoverSpot = null;

/* ---------------- canvas ---------------- */
const view = $('#view'), ctx = view.getContext('2d');
const roomC = document.createElement('canvas'), rc = roomC.getContext('2d');
const avC = document.createElement('canvas'), ac = avC.getContext('2d', { willReadFrequently: true });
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

// '{name}' in anything divya says: the visitor's name, or nothing if they didn't give one
const named = line => me.name ? line.replace('{name}', me.name) : line.replace(/,? \{name\}/, '');
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// how high the top of someone's head is, for labels and speech bubbles
const headZ = a => ({ desk: 1.5, read: 1.35, yoga: 1.15, sleep: 1.25 }[a.act?.pose] || 1.68);
const DANCE = [0, 1, 2, 1, 0, 1, 2, 7, 3, 4, 5, 6];
let drawn = {};   // the visitor's pictures, made the first time each one is needed
const guestSprite = name => drawn[name] ||= AV.compose(me.look, name);
const poseFrame = (a, pose, len, t) => { const n = reduce ? 0 : Math.max(0, Math.floor((t - a.act.t0) * 3.2)); return pose === 'dance' ? DANCE[n % DANCE.length] : n % len; };
function spriteOf(a, t) {
  if (a === me) {
    const walk = a.dir + (a.moving ? 1 + (Math.floor(a.anim) % 6) : 0);
    return (a.act && guestSprite(a.act.pose + poseFrame(a, a.act.pose, S.poses.frames[a.act.pose], t))) || guestSprite(walk);
  }
  if (a.act) {
    const fr = poseFrames(a, a.act.pose);
    if (fr) {
      return { img: fr[poseFrame(a, a.act.pose, fr.length, t)], size: S.poses.size, foot: S.poses.foot };
    }
  }
  const img = FR[a.role + a.look]?.[a.dir]?.[a.moving ? 1 + (Math.floor(a.anim) % 6) : 0];
  return img && { img, size: S.avatar.size, foot: S.avatar.foot };
}
function drawPerson(a, t) {
  const sp = spriteOf(a, t); if (!sp) return;
  const AV = S.avatar.scale, { img, size: [sw, sh], foot } = sp, A = a.act ? ACTIONS[a.act.id] || {} : {};
  const [fx, fy] = proj(a.X, a.Y, 0), lift = (A.z || 0) * P.z[1];
  if (!A.flat && a.act?.pose !== 'desk' && sceneDepth(fx, fy) > depthW(a.X, a.Y, 0) - .3) {   // contact shadow (unless the floor there is hidden behind something)
    const sr = 0.3 * Math.hypot(P.x[0], P.x[1]);
    const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, sr); g.addColorStop(0, 'rgba(30,18,24,.42)'); g.addColorStop(1, 'rgba(30,18,24,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(fx, fy, sr, sr * .5, 0, 0, 7); ctx.fill();
  }
  const key = [img.src, a.X.toFixed(3), a.Y.toFixed(3), lookKey].join();
  if (key !== a.key) {   // only redo the light + depth work when something changed
    a.key = key;
    // match the room light
    const id = lit(img, sw, sh), px = id.data;
    if (!A.flat) {
      // hide the parts that are behind furniture (per-pixel depth test against the Blender depth map)
      const dBase = depthW(a.X, a.Y, 0) - 0.07 - (A.bias || 0), ppz = -P.z[1];
      const floor = (P.x[0] * D.dy - P.y[0] * D.dx) / DET;   // how the floor's depth changes per pixel down, so it never covers the toes of their shoes
      for (let j = 0; j < sh; j++) {
        const iy = fy + (j - foot[1]) / AV, hgt = Math.max(0, (fy - iy) / ppz), dA = dBase + hgt * D.dz + Math.max(0, iy - fy) * floor;
        for (let i = 0; i < sw; i++) {
          const o = (j * sw + i) * 4; if (px[o + 3] === 0) continue;
          if (sceneDepth(fx + (i - foot[0]) / AV, iy) < dA - 0.08) px[o + 3] = 0;
        }
      }
    }
    a.occ.getContext('2d').putImageData(id, 0, 0);
  }
  const breathe = (!a.moving && !reduce) ? Math.sin(t * 2.2 + (a === me ? 0 : 1.3)) * .01 : 0;
  ctx.save(); ctx.translate(fx, fy + lift); ctx.scale(1, 1 + breathe);
  ctx.drawImage(a.occ, 0, 0, sw, sh, -foot[0] / AV, -foot[1] / AV, sw / AV, sh / AV);
  ctx.restore();
}

// how the room's light falls on someone: draws their picture on the scratch canvas (ac), tinted to match
function lit(img, w, h) {
  ac.globalCompositeOperation = 'copy'; ac.drawImage(img, 0, 0);
  // only ever multiply: laying a colour over them greys out the darks and makes them look see-through
  const { n, dim: d } = look;
  if (n + d > 0) { ac.globalCompositeOperation = 'multiply'; ac.fillStyle = `rgb(${255 * (1 - .07 * n) * (1 - .3 * d)},${255 * (1 - .2 * n) * (1 - .3 * d)},${255 * (1 - .34 * n) * (1 - .22 * d)})`; ac.fillRect(0, 0, w, h); }
  ac.globalCompositeOperation = 'destination-in'; ac.drawImage(img, 0, 0); ac.globalCompositeOperation = 'source-over';
  return ac.getImageData(0, 0, w, h);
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
const faceScreen = (a, sx, sy) => { a.dir = Math.abs(sy) > Math.abs(sx) * .8 ? (sy < 0 ? 'back' : 'front') : (sx > 0 ? 'right' : 'left'); };
const faceTo = (a, X, Y) => { const dx = X - a.X, dy = Y - a.Y; faceScreen(a, dx * P.x[0] + dy * P.y[0], dx * P.x[1] + dy * P.y[1]); };
function step(a, dt) {
  let vx = 0, vy = 0;
  const on = k => a === me && keys.has(k) ? 1 : 0, kx = on('right') - on('left'), ky = on('down') - on('up');
  if (kx || ky) {
    if (a.act) endAct(a);
    a.path = null; a.arrive = null;
    const [wx_, wy_] = unprojDir(kx, ky), l = Math.hypot(wx_, wy_); vx = wx_ / l * a.speed; vy = wy_ / l * a.speed; faceScreen(a, kx, ky);
  } else if (a.path?.length) {
    const [tx, ty] = a.path[0], dx = tx - a.X, dy = ty - a.Y, l = Math.hypot(dx, dy);
    if (l < 0.06) { a.path.shift(); if (!a.path.length) { a.path = null; const f = a.arrive; a.arrive = null; f?.(); } }
    else { const v = Math.min(a.speed, l / dt); vx = dx / l * v; vy = dy / l * v; faceTo(a, tx, ty); }
  }
  a.moving = !!(vx || vy);
  if (a.moving) {
    // try the straight move; if something is in the way, slip around it (up to 70 degrees off), so
    // doorways and corners don't snag; last resort is sliding along one axis
    let moved = false;
    for (const r of [0, .35, -.35, .7, -.7, 1.05, -1.05]) {
      const c = Math.cos(r), sn = Math.sin(r), k = r ? c : 1;
      const nx = a.X + (vx * c - vy * sn) * dt * k, ny = a.Y + (vx * sn + vy * c) * dt * k;
      if (!blocked(nx, ny)) { a.X = nx; a.Y = ny; moved = true; break; }
    }
    if (!moved) { const nx = a.X + vx * dt, ny = a.Y + vy * dt; if (!blocked(nx, a.Y)) a.X = nx; else if (!blocked(a.X, ny)) a.Y = ny; }
    a.anim += dt * 9;
  } else a.anim = 0;
}
function walkTo(a, X, Y, arrive) {
  endAct(a); a.path = null; a.arrive = null;
  const goal = blocked(X, Y) ? nearestFree(X, Y) : [X, Y];
  if (Math.hypot(goal[0] - a.X, goal[1] - a.Y) < .08) { arrive?.(); return; }
  const p = findPath([a.X, a.Y], goal);
  if (!p) { arrive?.(); return; }
  a.path = p; a.arrive = arrive;
}

/* ---------------- mini actions ---------------- */
function setAct(a, id, pos) {
  const A = ACTIONS[id], other = a === me ? divya : me;
  if (A?.one && other.act?.id === id) { endAct(other); if (a === me) toast(`divya: “${C.chat.swap[id]}”`); }
  a.act = { id, pose: A?.pose || id, t0: performance.now() / 1000, back: [a.X, a.Y] };
  if (pos) [a.X, a.Y] = pos;
  a.dir = 'front';
}
function endAct(a) { if (!a.act) return; [a.X, a.Y] = a.act.back; a.act = null; }
// walk over to where the action happens, then do it
function goAct(a, id) {
  const A = ACTIONS[id], pos = A[a.role]; if (A.pose) poseFrames(a, A.pose);
  walkTo(a, ...(A.from || pos), () => { if (A.pose) setAct(a, id, pos); else a.dir = 'front'; });
}
function doAct(id) {   // the visitor's action button
  if (me.act) { endAct(me); return; }
  if (id === 'coffee') askCoffee(); else goAct(me, id);
}
// once divya and the visitor have both got where they're going, carry on
function whenThere(then) { job = { then }; }
function askCoffee() {
  hush(); tour = null; const A = ACTIONS.coffee; toast(C.chat.makingCoffee); poseFrames(divya, 'mug');
  walkTo(divya, ...A.make); walkTo(me, ...A.guest);
  whenThere(() => brew(() => say({ lines: C.chat.coffee, last: 'thank you!' })));
}
function brew(then) {
  divya.dir = 'back'; faceTo(me, divya.X, divya.Y);
  job = { at: clock + (reduce ? .2 : 1.8), then: () => { setAct(divya, 'coffee'); if (!me.moving) setAct(me, 'coffee'); then(); } };
}
// what divya does when nobody needs her
function liveHerLife() {
  if (clock < divya.next || divya.path || talk || tour || job || reduce || $('#picker').open) return;
  if (dist() < 1.4) { divya.next = clock + 3; return; }   // someone's next to her: stay a moment
  const pick = DAILY.filter(id => id !== divya.act?.id && !(ACTIONS[id].one && me.act?.id === id));
  goAct(divya, pick[Math.floor(Math.random() * pick.length)]); divya.next = clock + 16 + Math.random() * 10;
}

/* ---------------- talking to divya ---------------- */
// say({ lines, choices: [[label, fn]], more: fn, next: 'button text', last: 'button text on the last line', done: fn, stop: 'button text', onStop: fn })
function say(o) { talk = { i: 0, ...o }; keys.clear(); closeKey(); $('#bubble').classList.add('show'); showLine(); }
function hush() { clearInterval(showLine.timer); const had = $('#bubble').contains(document.activeElement); talk = null; job = null; divya.next = clock + 7; $('#bubble').classList.remove('show'); if (had) view.focus({ preventScroll: true }); }
function showLine() {
  const el = $('#bubble .b-text'), line = named(talk.lines[talk.i]), lastOne = talk.i >= talk.lines.length - 1, pick = lastOne && talk.choices;
  clearInterval(showLine.timer); talk.typing = !reduce;
  if (reduce) el.textContent = line;
  else { let n = 0; el.textContent = ''; showLine.timer = setInterval(() => { el.textContent = line.slice(0, ++n); if (n >= line.length) { clearInterval(showLine.timer); if (talk) talk.typing = false; } }, 18); }
  const ch = $('#bubble .b-choices'); ch.replaceChildren(...(pick || []).map(([label, fn]) => { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', fn); return b; }));
  $('#bubble .b-row').hidden = !!pick;
  $('#bubble .b-skip').textContent = talk.stop || 'skip'; $('#bubble .b-skip').style.visibility = talk.stop || !lastOne ? '' : 'hidden';
  const more = $('#bubble .b-more'); more.hidden = !talk.more; if (talk.more) more.focus({ preventScroll: true });   // the main thing to press
  $('#bubble .b-count').textContent = talk.count || ''; const hop = $('#bubble .b-hop'); hop.hidden = !talk.hop; hop.textContent = talk.hop?.[0] || '';
  $('#bubble .b-next').textContent = lastOne ? talk.last || 'okay ✦' : 'next ▸';
  if (pick) ch.firstChild.focus({ preventScroll: true });
}
function nextLine() {
  if (!talk) return;
  if (talk.typing) { clearInterval(showLine.timer); talk.typing = false; $('#bubble .b-text').textContent = named(talk.lines[talk.i]); return; }
  if (talk.i < talk.lines.length - 1) { talk.i++; showLine(); return; }
  if (talk.choices) return;
  const done = talk.done; hush(); done?.();
}
function skipTalk() {   // straight to the question, or stop
  if (!talk) return;
  if (talk.choices && talk.i < talk.lines.length - 1) { talk.i = talk.lines.length - 1; showLine(); return; }
  leaveTalk();
}
function leaveTalk() { const f = talk?.onStop; hush(); if (tour) { tour = null; endAct(divya); } f?.(); }
$('#bubble .b-next').addEventListener('click', nextLine);
$('#bubble .b-skip').addEventListener('click', skipTalk);
$('#bubble .b-more').addEventListener('click', () => talk?.more?.());
$('#bubble .b-hop').addEventListener('click', () => { const f = talk?.hop?.[1]; if (f) { hush(); f(); } });

function goTalk() {   // walk over to divya, then talk
  if (talk || tour) return;
  job = null; divya.path = null; divya.arrive = null; divya.next = clock + 12;
  if (dist() < 1.5) { startTalk(); return; }
  let best = ACTIONS[divya.act?.id]?.watch;
  if (!best) { let bd = 1e9; for (let k = 0; k < 16; k++) {
    const p = [divya.X + Math.cos(k / 8 * Math.PI) * .95, divya.Y + Math.sin(k / 8 * Math.PI) * .95], d = Math.hypot(p[0] - me.X, p[1] - me.Y);
    if (d < bd && !blocked(...p) && lineFree(p, [divya.X, divya.Y])) { bd = d; best = p; }
  } }
  walkTo(me, ...(best || [divya.X, divya.Y]), startTalk);
}
function startTalk() {
  divya.path = null; divya.arrive = null; me.path = null; me.arrive = null; job = null;
  if (['wave', 'sleep'].includes(divya.act?.pose)) endAct(divya);
  if (!me.act) faceTo(me, divya.X, divya.Y);
  if (!divya.act) divya.dir = 'front';
  const met = me.met, c = C.chat; me.met = true;
  say({ lines: [...(met ? c.again : C.intro), c.askTour], choices: [[c.quickTour, () => startTour(true)], [c.fullTour, () => startTour()], [c.askCoffee, askCoffee], [c.noTour, () => say({ lines: c.no })]] });
}

/* ---------------- the tour: divya walks you around, room by room ---------------- */
function startTour(quick) { hush(); endAct(divya); endAct(me); tour = { i: 0, quick, stops: quick ? C.chat.quick.map(id => C.chat.tour.find(s => s.at === id)) : C.chat.tour }; tourStop(); }
const inRoom = st => S.spots.find(s => s.id === st.at)?.room;
// where to stand to show an object: divya right next to it, the visitor beside her (not in front), both where you can see them
function standBy(s) {
  const seen = (X, Y) => [.2, .6, 1.2].every(z => sceneDepth(...proj(X, Y, z)) > depthW(X, Y, z) - .25), all = [];
  const cx = (s.foot[0] + s.foot[2]) / 2, cy = (s.foot[1] + s.foot[3]) / 2;
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { if (GRID[j * GX + i]) continue; const X = (i + .5) * CELL, Y = (j + .5) * CELL; if (rectDist(s.foot, X, Y) < 2.4 && roomAt(X, Y) === roomAt(clamp(cx, .1, 99), clamp(cy, .1, 99)) && seen(X, Y)) all.push([X, Y]); }
  const best = (list, score) => list.reduce((b, p) => { const v = score(p); return v < b[1] ? [p, v] : b; }, [null, 1e9])[0];
  const her = best(all, ([X, Y]) => Math.abs(rectDist(s.foot, X, Y) - .4) * 3 + Math.hypot(X - cx, Y - cy) * .6 + Math.max(0, X + Y - cx - cy) * .3) || nearestFree(cx, cy);
  const you = best(all, p => { const d = Math.hypot(p[0] - her[0], p[1] - her[1]), side = Math.abs((p[0] - p[1]) - (her[0] - her[1])); return Math.abs(d - .95) * 2 + Math.max(0, 1.15 - side) * 3 + rectDist(s.foot, ...p) * .3 + (lineFree(her, p) ? 0 : 2); }) || her;
  return [her, you];
}
function tourStop() {
  const stops = tour.stops, st = stops[tour.i];
  if (!st) { const lines = tour.quick ? C.chat.quickEnd : C.chat.tourEnd; tour = null; endAct(divya); endAct(me); divya.dir = 'front'; say({ lines, last: me.name ? 'thanks, divya!' : 'thank you!' }); return; }
  const A = ACTIONS[st.act], s = S.spots.find(x => x.id === st.at), rest = stops.slice(tour.i + 1), nextRoom = rest.find(x => inRoom(x) !== inRoom(st));
  tour.spot = null;
  const go = i => { tour.i = i; tourStop(); };
  const talkNow = () => {
    tour.spot = s;
    if (!me.act) faceTo(me, divya.X, divya.Y); if (!divya.act) divya.dir = 'front';
    if (st.act === 'dance') setAct(me, 'dance');
    say({ lines: [st.text], count: `${tour.i + 1} of ${stops.length}`, last: rest.length ? 'next ▸' : 'finish ✦', stop: 'end tour', more: !EMPTY.has(st.at) && (() => openPanel(st.at)),
      hop: nextRoom && ['skip to the ' + inRoom(nextRoom).replace('creative ', ''), () => go(stops.indexOf(nextRoom))], done: () => go(tour.i + 1) });
  };
  if (st.act && divya.act?.id === st.act) { whenThere(talkNow); return; }   // already there (two things on one desk)
  if (st.act === 'coffee') { walkTo(divya, ...A.make); poseFrames(divya, 'mug'); walkTo(me, ...A.watch); whenThere(() => brew(talkNow)); return; }
  const [her, you] = A ? [null, A.watch] : standBy(s);
  if (A) goAct(divya, st.act); else walkTo(divya, ...her);
  walkTo(me, ...you); whenThere(talkNow);
}
// a warm glow on the thing divya is talking about
function drawTourGlow(t) {
  if (!tour?.spot || !talk) return;
  const [x0, y0, x1, y1] = tour.spot.rect, x = (x0 + x1) / 2, y = (y0 + y1) / 2, r = clamp(Math.max(x1 - x0, y1 - y0) * .62, 60, 260), k = reduce ? .3 : .26 + Math.sin(t * 3) * .1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,205,120,${k})`); g.addColorStop(.6, `rgba(255,190,100,${k * .5})`); g.addColorStop(1, 'rgba(255,180,90,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
$('#tourBtn').addEventListener('click', () => { closeKey(); view.focus({ preventScroll: true }); if (talk || tour) leaveTalk();
  me.path = null; me.arrive = null; endAct(me); const c = C.chat; say({ lines: c.whichTour, choices: [[c.quickTour, () => startTour(true)], [c.fullTour, () => startTour()]] }); });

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
  walkTo(me, gx, gy, () => interact(s));
}
function findNear() {
  let best = null, bd = 0.75;
  for (const s of S.spots) { const d = rectDist(s.foot, me.X, me.Y); if (d < bd) { bd = d; best = s; } }
  return best;
}

/* ---------------- interact / panels ---------------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 2200); }
function musicLabel() {
  const b = $('#sound'); b.setAttribute('aria-pressed', !!music); b.innerHTML = `<span aria-hidden="true">♪</span> ${music ? music.name : 'music off'}`;
  const p = $('#pickSound'); p.setAttribute('aria-pressed', !!music); p.textContent = music ? '♪ music on' : '♪ turn the music on (every room has its own)';
}
function toggleMusic() {
  if (music) { music.stop(); music = null; } else { music = startMusic(musicSpot()); musicRoom = [musicSpot(), clock]; }
  musicLabel();
}
// the music follows you from room to room (after a moment, so doorways don't flicker between songs)
let musicRoom = [];
const musicSpot = () => { const r = roomAt(me.X, me.Y); return me.act?.id === 'keys' || (divya.act?.id === 'keys' && dist() < 2.5) ? 'keys' : r !== 'creative studio' ? r : me.X > 4.6 ? 'instruments' : 'dance'; };   // names in js/music.js
function followMusic() {
  if (!music) return;
  const r = musicSpot(); if (r !== musicRoom[0]) musicRoom = [r, clock];
  if (clock - musicRoom[1] > .6 && music.setRoom(r)) musicLabel();
}
function interact(s) {
  if (s.id === 'speaker') { toggleMusic(); toast(music ? `♪ ${music.name}` : 'music off'); return; }
  openPanel(s.id);
}
const panelCtx = {
  get outfit() { return divya.look; },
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
  endAct(me); me.path = null; me.arrive = null; teleportNear(s); openPanel(id);
}
const tourStep = (id, d) => { const i = TOUR.findIndex(t => t[0] === (EMPTY.has(id) ? 'letters' : SAME[id] || id)); return TOUR[(i + d + TOUR.length) % TOUR.length]; };
function tourButtons(el, id) {
  const [, prev] = tourStep(id, -1), [cur] = tourStep(id, 0), [, next] = tourStep(id, 1);
  el.querySelector('.p-prev').textContent = '‹ ' + prev; el.querySelector('.p-next').textContent = next + ' ›';
  el.querySelector('.p-count').textContent = EMPTY.has(id) ? '' : `${TOUR.findIndex(t => t[0] === cur) + 1} / ${TOUR.length}`;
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

/* ---------------- characters, outfits, poses ---------------- */
const folder = id => ASSET + 'avatar/' + id + '/';
async function loadLook(role, id) {
  const k = role + id; if (FR[k]) return FR[k];
  const A = S.avatar, set = {};
  await Promise.all(A.dirs.map(async d => { set[d] = await Promise.all([...Array(A.frames)].map((_, f) => loadImg(`${folder(id)}${d}${f}.webp`))); }));
  return (FR[k] = set);
}
const PO = {};   // action poses, loaded the first time they're needed
function poseFrames(a, pose) {
  if (a === me) return null;
  const look = a === divya && pose === 'sleep' ? 'cozy' : a.look;   // she naps in her cozy clothes, whatever she's wearing
  const k = a.role + look + pose; if (k in PO) return PO[k];
  PO[k] = null;
  Promise.all([...Array(S.poses.frames[pose])].map((_, f) => loadImg(`${folder(look)}${pose}${f}.webp`))).then(v => PO[k] = v).catch(e => console.warn('pose missing', k, e));
  return null;
}
async function setOutfit(id) {
  if (!S.avatar.outfits.includes(id)) return;
  await loadLook('divya', id); divya.look = id;
  toast('outfit changed ✦');
}

/* ---------------- who's visiting? your name, then your character ---------------- */
const picker = $('#picker'), P_ = s => picker.querySelector(s); let onPicked = null, draft = null, part = 'skin', turn = 0;
const TURNS = ['front', 'right', 'back', 'left'];
function openPicker(then) {
  closeKey(); if (talk || tour) leaveTalk(); keys.clear(); onPicked = then || null; draft = { ...me.look, extras: [...me.look.extras] }; turn = 0;
  P_('#yourName').value = me.name;
  musicLabel(); picker.showModal(); pickStep(then ? 'name' : 'look', 'your character');
}
function pickStep(step, hello = 'nice to meet you') {
  P_('.pk-name').hidden = step !== 'name';   P_('.pk-look').hidden = step !== 'look';
  if (step === 'name') { P_('.pk-hi').hidden = !onPicked; P_('.pk-ask').hidden = !!onPicked; P_('#yourName').focus(); return; }
  P_('#pickTitle').textContent = hello === 'your character' ? hello : me.name ? `${hello}, ${me.name}!` : `${hello}!`;
  drawParts(); preview();
}
P_('.pk-hi h2').textContent = C.welcome.title; P_('.pk-hi p').textContent = C.welcome.text;
P_('.pk-name').addEventListener('submit', e => { e.preventDefault(); me.name = P_('#yourName').value.trim().slice(0, 24); pickStep('look'); P_('[role=tab][aria-selected=true]').focus(); });
P_('#rename').addEventListener('click', () => pickStep('name'));
function drawParts() {
  P_('.pk-tabs').innerHTML = Object.entries(AV.PARTS).map(([k, p]) => `<button type="button" role="tab" data-part="${k}" aria-selected="${k === part}" ${k === part ? '' : 'tabindex="-1"'}>${p.label}</button>`).join('');
  const p = AV.PARTS[part], on = v => p.many ? draft[part].includes(v) : draft[part] === v, sw = p.swatches || AV.CLOTH, now = draft[p.color];
  const colour = p.color && (part === 'skin' || (part === 'hair' && draft.hair) || (p.many ? draft.extras.some(x => ['glasses', 'headphones', 'backpack'].includes(x)) : part === 'bottom' ? draft.top !== 'dress' : draft[part]));
  P_('.pk-opts').innerHTML = (p.options ? `<div class="pk-chips">${p.options.map(([v, n]) => `<button type="button" data-v="${v}" aria-pressed="${on(v)}">${n}</button>`).join('')}</div>` : '')
    + (part === 'bottom' && draft.top === 'dress' ? '<p class="fine">you’re wearing a dress, so this won’t show.</p>' : '') + (part === 'hair' && draft.hat === 'hijab' ? '<p class="fine">your hijab covers your hair.</p>' : '')
    + (colour ? `<div class="pk-colors">${sw.map(c => `<button type="button" data-c="${c}" style="--c:${c}" aria-label="colour ${c}" aria-pressed="${c === now}"></button>`).join('')}<label class="pk-any" style="--c:${now}" title="any colour"><input type="color" value="${now}" aria-label="any other colour"></label></div>` : '');
}
let previewing = 0;
async function preview() {
  const n = ++previewing, L = { ...draft }, box = P_('.pk-view'); box.classList.add('busy');
  try { await AV.load(L); } catch { if (n === previewing) { box.classList.remove('busy'); P_('#pickMsg').textContent = 'that one didn’t load, try again?'; } return; }
  if (n !== previewing) return; P_('#pickMsg').textContent = '';
  const sp = AV.compose(L, TURNS[turn] + '0'), cv = P_('canvas'), g = cv.getContext('2d'); box.classList.remove('busy');
  g.clearRect(0, 0, cv.width, cv.height); g.drawImage(sp.img, cv.width / 2 - sp.foot[0], cv.height - 32 - sp.foot[1]);
}
P_('.pk-tabs').addEventListener('click', e => { const b = e.target.closest('[data-part]'); if (b) { part = b.dataset.part; drawParts(); P_('[aria-selected=true]').focus(); } });
P_('.pk-tabs').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = Object.keys(AV.PARTS); part = k[(k.indexOf(part) + d + k.length) % k.length]; drawParts(); P_('[aria-selected=true]').focus(); });
P_('.pk-opts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const p = AV.PARTS[part], { v, c } = b.dataset;
  if (c) draft[p.color] = c; else if (p.many) draft.extras = draft.extras.includes(v) ? draft.extras.filter(x => x !== v) : [...draft.extras, v]; else draft[part] = v;
  drawParts(); P_(c ? `[data-c="${c}"]` : `[data-v="${v}"]`)?.focus(); preview();
});
P_('.pk-opts').addEventListener('input', e => { draft[AV.PARTS[part].color] = e.target.value; e.target.parentNode.style.setProperty('--c', e.target.value); preview(); });
P_('.pk-turns').addEventListener('click', e => { const d = +e.target.closest('button')?.dataset.turn; if (d) { turn = (turn + d + 4) % 4; preview(); } });
P_('#surprise').addEventListener('click', () => { draft = AV.randomLook(); drawParts(); preview(); });
P_('#comeIn').addEventListener('click', async e => {
  const b = e.currentTarget, was = b.textContent; b.textContent = 'coming in…';
  try { await AV.load(draft); wearLook(draft); picker.close(); } catch { P_('#pickMsg').textContent = 'something didn’t load, try again?'; }
  b.textContent = was;
});
function wearLook(L) {
  me.look = L; drawn = {}; me.key = '';
  // make the walking pictures ahead of time, one per moment, so the first steps are smooth
  const todo = TURNS.flatMap(d => [0, 1, 2, 3, 4, 5, 6].map(k => d + k)); (function next() { if (me.look !== L || !todo.length) return; guestSprite(todo.shift()); setTimeout(next, 25); })();
}
picker.addEventListener('close', () => { const f = onPicked; onPicked = null; view.focus({ preventScroll: true }); f?.(); });
$('#pickSound').addEventListener('click', toggleMusic);
$('#whoBtn').addEventListener('click', () => openPicker());
function meetDivya() {   // she's waiting by the door, waving
  const spots = [[-.75, .75], [.75, -.75], [1.05, 0], [0, 1.05], [-1.05, 0], [0, -1.05]].map(([x, y]) => [me.X + x, me.Y + y]);
  [divya.X, divya.Y] = spots.find(p => !blocked(...p) && lineFree([me.X, me.Y], p)) || nearestFree(me.X + .8, me.Y);
  divya.path = null; setAct(divya, 'wave'); faceTo(me, divya.X, divya.Y); divya.next = clock + 10;
}

/* ---------------- HUD: labels, prompt, tooltip, bottom menu ---------------- */
const labelEls = [];
const hudBottom = () => { const bar = document.querySelector('.bar'); return bar ? bar.getBoundingClientRect().bottom : 0; };
function buildHud() {
  const ov = $('#labels');
  for (const r of S.rooms) {
    const b = document.createElement('button'); b.className = 'rlabel'; b.textContent = r.name; b.style.setProperty('--c', ROOMC[r.name]);
    b.addEventListener('click', () => { if (talk || tour) leaveTalk(); goRoom(r.name); }); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true');
    ov.appendChild(b); labelEls.push([b, r]);
  }
  // along the bottom: a button per room that opens the key to what's in it (also the keyboard-friendly way to open every object)
  $('#dockRooms').innerHTML = Object.keys(ROOM_MENU).map(n => `<button data-room="${n}" style="--c:${ROOMC[n]}" aria-expanded="false" aria-controls="key">${n} <span aria-hidden="true">▴</span></button>`).join('');
  $('#dockRooms').addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) b.dataset.room === keyRoom ? closeKey() : openKey(b); });
  $('#key').addEventListener('click', e => {
    const r = e.target.closest('[data-go]'), s = e.target.closest('[data-spot]'); if (!r && !s) return;
    closeKey(); if (talk || tour) leaveTalk(); if (r) goRoom(r.dataset.go); else visit(s.dataset.spot);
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
function showRoom(name) {   // mark the room you're in
  if (name === shownRoom) return; shownRoom = name;
  for (const b of $('#dockRooms').children) b.toggleAttribute('aria-current', b.dataset.room === name);
}
function goRoom(name, snap = false) {
  const r = S.rooms.find(x => x.name === name); if (!r) return;
  endAct(me); me.path = null; me.arrive = null; [me.X, me.Y] = blocked(...r.entry) ? nearestFree(...r.entry) : r.entry; me.dir = 'front';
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
  const free = !panelOpen && !me.path && !talk && !tour && !job && !picker.open;
  const pr = $('#prompt'), ac_ = $('#act'), action = me.act ? me.act.id : actHere();
  const put = (el, html) => { el.hidden = !html; if (html && el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; } };
  put(pr, free && nearDivya ? `<span aria-hidden="true">💬</span> talk to divya <kbd>${touch ? 'tap' : 'E'}</kbd>` : free && near ? `<span aria-hidden="true">${SPOT_ICON[near.id] || '✦'}</span> ${near.name} <kbd>${touch ? 'tap' : 'E'}</kbd>` : '');
  put(ac_, free && action ? `${me.act ? { dance: 'stop dancing', coffee: 'finish the coffee', keys: 'stop playing' }[action] || 'get up' : ACTIONS[action].label} <kbd>${touch ? 'tap' : 'F'}</kbd>` : '');
  put($('#petBtn'), free && dog?.near() ? `<span aria-hidden="true">🐾</span> pet the dog <kbd>${touch ? 'tap' : 'P'}</kbd>` : '');
  const [px, py] = toScreen(...proj(me.X, me.Y, headZ(me))); $('#prompts').style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
  const [dx, dy] = toScreen(...proj(divya.X, divya.Y, headZ(divya))), tag = $('#dtag');
  tag.style.transform = `translate(${dx}px, ${dy}px) translate(-50%, -100%)`; tag.style.visibility = talk || (free && nearDivya) || dy < hudBottom() + 14 ? 'hidden' : '';
  const says = divya.act?.id === 'wave' ? C.chat.wave : tour && !divya.act ? 'this way!' : '';
  put(tag, `<b>divya${says ? ':' : ''}</b>${says ? ` “${says}”` : divya.act ? ` · ${ACTIONS[divya.act.id].doing}` : ''}`);
  const mine = $('#mtag'); put(mine, me.name ? esc(me.name) : ''); mine.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`; mine.style.visibility = picker.open || !pr.hidden || !ac_.hidden || !$('#petBtn').hidden || py < hudBottom() + 14 ? 'hidden' : '';
  const bu = $('#bubble');
  if (talk) { const w = bu.offsetWidth / 2 + 8; bu.style.transform = `translate(${clamp(dx, w, CW - w)}px, ${clamp(dy - 12, bu.offsetHeight + hudBottom() + 8, Math.max(CH - 40, bu.offsetHeight + hudBottom() + 8))}px) translate(-50%, -100%)`; }
  showRoom(roomAt(me.X, me.Y));
}
const useNear = () => { if (nearDivya) startTalk(); else if (near) interact(near); };
const actHere = () => SPOT_ACTION[near?.id] || Object.keys(ACTIONS).find(k => Math.hypot(ACTIONS[k].guest[0] - me.X, ACTIONS[k].guest[1] - me.Y) < 1.05);
const useAct = () => { const id = me.act?.id || actHere(); if (id) doAct(id); };
$('#prompt').addEventListener('click', useNear); $('#act').addEventListener('click', useAct);
$('#dtag').addEventListener('click', goTalk);
function petDog() {   // walk over if the dog's across the room
  if (!dog || talk || tour || job) return;
  const pet = () => { if (!me.act) faceTo(me, dog.X, dog.Y); dog.pet(); toast('good dog! ♥'); };
  if (dog.near()) { pet(); return; }
  dog.stay(); walkTo(me, ...dog.beside(), pet);
}
$('#petBtn').addEventListener('click', petDog);

/* ---------------- input ---------------- */
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => {
  if (picker.open) return;
  if (e.key === 'Escape') { if (panelOpen) closePanel(); else if (keyRoom) closeKey(); else if (talk || tour) leaveTalk(); return; }
  if (panelOpen || keyRoom) return;
  const tag = document.activeElement?.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (talk) {
    const inBubble = $('#bubble').contains(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key], ch = [...$('#bubble .b-choices').children];
    if (d && ch.length) { e.preventDefault(); ch[(ch.indexOf(document.activeElement) + d + ch.length) % ch.length].focus(); }
    else if (e.code === 'KeyE' || ((e.key === 'Enter' || e.key === ' ') && !inBubble)) { e.preventDefault(); nextLine(); }
    return;
  }
  if (KEYMAP[e.code]) { keys.add(KEYMAP[e.code]); e.preventDefault(); return; }
  if (tour || job) return;
  if ((near || nearDivya) && (e.code === 'KeyE' || ((e.key === 'Enter' || e.key === ' ') && document.activeElement === view))) { e.preventDefault(); useNear(); }
  if (e.code === 'KeyF' && !e.metaKey && !e.ctrlKey) useAct();
  if (e.code === 'KeyP' && !e.metaKey && !e.ctrlKey && dog?.near()) petDog();
  if (e.code === 'KeyZ') toggleZoom();
});
addEventListener('keyup', e => { if (KEYMAP[e.code]) keys.delete(KEYMAP[e.code]); });
addEventListener('blur', () => keys.clear());

function onDivya(ix, iy) {
  const flat = divya.act?.pose === 'sleep', [x, y] = proj(divya.X, divya.Y, flat ? .55 : 0);
  return flat ? Math.abs(ix - x) < 95 * u && Math.abs(iy - y) < 60 * u : Math.abs(ix - x) < 40 * u && iy < y + 8 * u && iy > proj(divya.X, divya.Y, headZ(divya) - .15)[1];
}
function spotAt(sx, sy) {
  const [ix, iy] = toImage(sx, sy);
  if (onDivya(ix, iy)) return { divya: true };
  if (dog?.hit(ix, iy)) return { dog: true };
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
  view.style.cursor = h.spot || h.divya || h.dog ? 'pointer' : h.floor ? 'crosshair' : 'default';
  if (!h.spot && !h.divya && !h.dog) { tip.hidden = true; return; }
  tip.innerHTML = h.divya ? '<b>💬 talk to divya</b>' : h.dog ? '<b>🐾 pet the dog</b>' : `<b>${SPOT_ICON[h.spot.id] || ''} ${h.spot.name}</b>`; tip.hidden = false;
  tip.style.left = Math.min(innerWidth - 280, e.clientX + 14) + 'px'; tip.style.top = (e.clientY + 16) + 'px';
});
view.addEventListener('pointerleave', () => { $('#tip').hidden = true; });
view.addEventListener('click', e => {
  if (performance.now() - lastPinch < 350) return;
  if (talk) { nextLine(); return; }
  if (tour || job) return;
  const r = view.getBoundingClientRect(), h = spotAt(e.clientX - r.left, e.clientY - r.top);
  view.focus({ preventScroll: true });
  if (h.divya) goTalk();
  else if (h.dog) petDog();
  else if (h.spot) { if (h.spot.id === 'speaker') { interact(h.spot); return; } walkToSpot(h.spot); }
  else if (h.floor) { const [X, Y] = h.floor; if (inside(X, Y)) walkTo(me, X, Y); ripple(e.clientX, e.clientY); }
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
  const both = talk && dist() < 4 ? .5 : 0;   // while talking, frame both people
  const k = BASE * cam.z, [ax, ay] = proj(me.X + (divya.X - me.X) * both, me.Y + (divya.Y - me.Y) * both, talk ? 1.3 : 0.8);
  if (cam.z <= 1.3) return [S.size[0] / 2, S.size[1] / 2, k];   // zoomed out: keep the whole apartment centred
  const hw = CW / 2 / k, hh = CH / 2 / k;  // follow the visitor, but keep the view on the apartment (centred when zoomed out)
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
  clock = t; step(me, dt); step(divya, dt); if (dog) { step(dog, dt); dog.live(dt); }
  if (job && !me.path && !divya.path && !(job.at > clock)) { const f = job.then; job = null; f(); }
  liveHerLife(); followMusic();
  near = findNear(); nearDivya = dist() < (near ? 1.1 : 1.5);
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
  drawTourGlow(t);
  for (const a of [me, divya, dog].filter(Boolean).sort((a, b) => depthW(b.X, b.Y, 0) - depthW(a.X, a.Y, 0))) a === dog ? dog.draw(t) : drawPerson(a, t);
  dog?.drawHearts(t);
  drawSteam(t); drawGlow(t); drawMotes(t);
  updateHud();
  if (!reduce && now - lastGrain > 90) { grain(); lastGrain = now; }
}
let noise = null;   // one square of noise, tiled at its real size (stretching it turns the grain into blotches)
function grain() {
  const gr = $('#grain'), gc = gr.getContext('2d');
  if (!noise) { noise = document.createElement('canvas'); noise.width = noise.height = 256; const nc = noise.getContext('2d'), im = nc.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } nc.putImageData(im, 0, 0); }
  if (gr.width !== CW || gr.height !== CH) { gr.width = CW; gr.height = CH; }
  const ox = Math.random() * 256 | 0, oy = Math.random() * 256 | 0;
  for (let y = -oy; y < CH; y += 256) for (let x = -ox; x < CW; x += 256) gc.drawImage(noise, x, y);
}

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
    if (!S.avatar.outfits.includes(divya.look)) divya.look = S.avatar.outfits[0];
    await Promise.all([depthP, loadLook('divya', divya.look)]);
    AV.load(me.look).then(() => { if (!picker.open) wearLook(me.look); }).catch(e => console.warn('character didn’t load', e)); bar.style.width = '100%';
  } catch (err) { $('#loading p').textContent = 'hmm, the door is stuck. try refreshing?'; console.error(err); return; }
  roomC.width = S.size[0]; roomC.height = S.size[1];
  for (const c of [avC, me.occ, divya.occ]) [0, 1].forEach(i => c[i ? 'height' : 'width'] = Math.max(S.avatar.size[i], S.poses.size[i]));
  buildGrid(); resize(); buildHud();
  makeDog(S.dog, { actor, me, divya, ctx, proj, depthW, sceneDepth, lit, walkTo, faceTo, lineFree, nearestFree, blocked, reduce, scale: S.avatar.scale, lift: P.z[1], light: () => lookKey, now: () => clock, busy: () => talk || tour || job || panelOpen || picker.open,
    load: f => retry(async () => (await fresh(ASSET + f)).blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })) })
    .then(d => { dog = d; window.__apt.dog = d; }).catch(e => console.warn('the dog is hiding', e));   // the apartment still works without the dog
  // preview flags (not shown in the UI): ?wx=snow&time=dusk
  if (q.get('wx')) W.wx.override = q.get('wx'); if (q.get('time')) W.wx.timeOverride = q.get('time');
  refreshWx(); W.fetchWeather(refreshWx);
  setInterval(() => W.fetchWeather(refreshWx), 15 * 60 * 1000); setInterval(refreshWx, 60 * 1000);
  // where to start: #room or #room/object
  const [hr, hs] = decodeURIComponent(location.hash.slice(1)).split('/');
  const room = Object.keys(SLUG).find(k => SLUG[k] === hr);
  if (room) goRoom(room); else { [me.X, me.Y] = nearestFree(me.X, me.Y); }
  [divya.X, divya.Y] = nearestFree(2.6, 4.0); divya.next = performance.now() / 1000 + 5;
  if (q.get('at')) { const [x, y] = q.get('at').split(',').map(Number); [me.X, me.Y] = nearestFree(x, y); }
  if (q.get('dir')) me.dir = q.get('dir');
  if (q.has('far')) toggleZoom();
  look = W.lookTarget(); composeRoom(look); snapCam();
  $('#loading').remove(); $('#app').hidden = false; resize(); snapCam();
  addEventListener('resize', () => { resize(); });
  $('#hint').textContent = touch ? 'tap the floor to walk · tap things (or divya) · pinch to zoom' : 'walk with WASD / arrows · E to open things or talk · F to do things · pinch or scroll to zoom';
  const spotId = hs || (PANELS[hr] ? hr : null);
  if (spotId && PANELS[spotId]) { const s = S.spots.find(x => x.id === spotId); if (s) teleportNear(s); openPanel(spotId); }
  else if (!q.has('nointro')) { meetDivya(); openPicker(meetDivya); }
  musicLabel(); if (!picker.open) view.focus({ preventScroll: true });
  requestAnimationFrame(frame);
  // warm the other outfits in the background
  setTimeout(() => { Object.keys(S.poses.frames).forEach(p => poseFrames(divya, p)); S.avatar.outfits.forEach(o => loadLook('divya', o)); }, 4000);
  window.__apt = { me, divya, goAct, setAct, endAct, blocked, get talk() { return talk; }, get tour() { return tour; }, get music() { return music; }, cam, S, openPanel, closePanel, goRoom };
})();
