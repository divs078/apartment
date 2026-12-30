/* the visitor's character. every hair style, top, shoe... was rendered on its own in blender, in grey, next to a sheet that says how
   near the camera each pixel is (red) and what to tint it with (green). this file stacks the chosen pieces and colours them in.
   to add a piece: add it to WEAR in blender/build_apartment.py, render it (see README), and list it in PARTS below. */
const DIR = 'assets/apartment/wear/';
const list = (names, prefix = '') => names.map(n => [n && prefix + n.replace(/ /g, '_'), n || 'none']);
export const PARTS = {
  skin: { label: 'skin', color: 'skin', swatches: ['#fbe0cb', '#f3cfb0', '#e6b78f', '#d9a074', '#c68a5c', '#a96f45', '#8a5636', '#6d4029', '#54301f', '#3d231a'] },
  face: { label: 'face', options: [['body', 'lashes + blush'], ['body_b', 'plain']] },
  hair: { label: 'hair', color: 'hairC', options: [['hair_long', 'long'], ['hair_curls', 'curls'], ['hair_braids', 'braids'], ['hair_locs', 'locs'], ['hair_afro', 'afro'], ['hair_puff', 'puff'], ['hair_pony', 'ponytail'], ['hair_bun', 'bun'], ['hair_bob', 'bob'], ['hair_curtains', 'curtains'], ['hair_quiff', 'quiff'], ['hair_fade', 'curly fade'], ['hair_twists', 'twists'], ['hair_short', 'short'], ['hair_buzz', 'buzz cut'], ['', 'none']],
    swatches: ['#1c1516', '#3a2419', '#5b3522', '#8a5330', '#b9804a', '#dcb673', '#b2492b', '#8d8a8c', '#e4e0dc', '#d9829b', '#7d6bb0', '#4c84a8'] },
  top: { label: 'top', color: 'topC', options: [...list(['tee', 'tank', 'polo']), ['shirt', 'button-up'], ...list(['sweater', 'hoodie', 'varsity', 'cardigan', 'blazer']), ['suit', 'suit + tie'], ...list(['kurta', 'dress'])] },
  bottom: { label: 'bottom', color: 'bottomC', options: list(['jeans', 'cargos', 'trousers', 'sweats', 'leggings', 'shorts', 'skirt', 'overalls']) },
  shoes: { label: 'shoes', color: 'shoesC', options: [['sneakers', 'sneakers'], ['hightops', 'high tops'], ['boots', 'boots'], ['loafers', 'loafers'], ['sandals', 'sandals'], ['', 'barefoot']] },
  hat: { label: 'on your head', color: 'hatC', options: [['', 'nothing'], ['beanie', 'beanie'], ['cap', 'cap'], ['bucket', 'bucket hat'], ['beret', 'beret'], ['sunhat', 'sun hat'], ['headband', 'headband'], ['hijab', 'hijab']] },
  extras: { label: 'extras', color: 'extraC', many: true, options: [['glasses', 'glasses'], ['shades', 'sunglasses'], ['headphones', 'headphones'], ['chain', 'chain'], ['hoops', 'hoops'], ['mustache', 'mustache'], ['goatee', 'goatee'], ['beard', 'beard'], ['backpack', 'backpack'], ['camera', 'camera']] },
};
export const CLOTH = ['#f3ede2', '#2b282c', '#7f7a80', '#e2b04a', '#e07a55', '#b8434a', '#d98ca0', '#8d79a8', '#5f86a8', '#2f3e5c', '#5f8a78', '#8a9b77', '#6b4a38'];
const any = a => a[Math.floor(Math.random() * a.length)];
export function randomLook() {
  const L = { skin: any(PARTS.skin.swatches), hairC: any(PARTS.hair.swatches.slice(0, 7)), extras: [], extraC: any(CLOTH) };
  for (const k of ['face', 'hair', 'top', 'bottom', 'shoes']) L[k] = any(PARTS[k].options.filter(o => o[0]))[0];
  for (const k of ['topC', 'bottomC', 'shoesC', 'hatC']) L[k] = any(CLOTH);
  while (L.bottomC === L.topC) L.bottomC = any(CLOTH);
  L.hat = Math.random() < .35 ? any(PARTS.hat.options.slice(1))[0] : '';
  for (const e of ['glasses', L.face === 'body' ? 'hoops' : 'chain', 'headphones', 'backpack']) if (Math.random() < .2) L.extras.push(e);
  if (L.face === 'body_b' && Math.random() < .4) L.extras.push(any(['mustache', 'goatee', 'beard']));
  return L;
}
// a saved character might be from an older version: fill in or replace anything that doesn't make sense
export function tidy(L) {
  const base = randomLook(), hex = v => /^#[0-9a-f]{6}$/i.test(v), out = {};
  for (const [k, p] of Object.entries(PARTS)) {
    if (p.color) out[p.color] = hex(L?.[p.color]) ? L[p.color] : base[p.color];
    if (!p.options) continue;
    const ok = v => p.options.some(o => o[0] === v);
    out[k] = p.many ? (Array.isArray(L?.[k]) ? L[k].filter(ok) : base[k]) : ok(L?.[k]) ? L[k] : base[k];
  }
  if (!L?.face && L?.skin) out.face = 'body';   // made before there was a choice of face
  return out;
}

/* which pieces to stack, and the colour of each. over = wins when two surfaces are almost touching */
function layers(L) {
  const out = [{ id: L.face || 'body', over: 0 }], add = (id, color, over) => id && out.push({ id, color, over });
  if (L.hat !== 'hijab') add(L.hair, null, 1);
  if (L.top !== 'dress') add(L.bottom, L.bottomC, L.bottom === 'overalls' ? 5 : 1);
  add(L.top, L.topC, 3.4); add(L.shoes, L.shoesC, 1); add(L.hat, L.hatC, 3);
  for (const e of L.extras) if (!(e === 'hoops' && L.hat === 'hijab')) add(e, L.extraC, e === 'headphones' ? 11 : 3);
  return out;
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
let M = null; const sheets = {};
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const twice = async src => { try { return await img(src); } catch { return img(src); } };
function sheet(id) {
  return sheets[id] ||= Promise.all([twice(`${DIR}${id}.webp`), twice(`${DIR}${id}.z.webp`)]).then(([c, z]) => (sheets[id].ready = { c, z })).catch(e => { delete sheets[id]; throw e; });
}
export async function load(L) {
  M ||= await (await fetch(DIR + 'wear.json', { cache: 'no-cache' })).json();
  await Promise.all(layers(L).map(l => sheet(l.id)));
}
const scratch = document.createElement('canvas'), sx = scratch.getContext('2d', { willReadFrequently: true }); scratch.width = scratch.height = 700;
const read = (im, x, y, w, h) => { sx.globalCompositeOperation = 'copy'; sx.drawImage(im, x, y, w, h, 0, 0, w, h); return sx.getImageData(0, 0, w, h).data; };

/* one picture of the character: name = 'front0', 'left3', 'desk0'... → { img, size, foot } like the other sprites */
export function compose(L, name) {
  if (!M?.frames[name]) return null;
  const [same, up] = M.frames[name], use = [];
  for (const l of layers(L)) {
    const s = sheets[l.id]?.ready, it = M.items[l.id]; if (!s) return null;
    const bent = it.at[name], at = bent || it.at[same]; if (!at) continue;   // things that don't bend reuse one picture per direction
    use.push({ ...l, s, ref: it.ref, sx: at[0], sy: at[1], w: at[2], h: at[3], x: at[4], y: at[5] - (bent ? 0 : up) });
  }
  if (!use.length) return null;
  const x0 = Math.min(...use.map(l => l.x)), y0 = Math.min(...use.map(l => l.y)), W = Math.max(...use.map(l => l.x + l.w)) - x0, H = Math.max(...use.map(l => l.y + l.h)) - y0;
  const skin = rgb(L.skin), hair = rgb(L.hairC), hat = use.find(l => l.id === L.hat), body = use[0], N = use.length;
  for (const l of use) {
    const c = read(l.s.c, l.sx, l.sy, l.w, l.h), z = read(l.s.z, l.sx, l.sy, l.w, l.h), own = l.color ? rgb(l.color) : null, tints = [null, own, hair, skin];
    for (let i = 0; i < c.length; i += 4) {
      if (!c[i + 3]) continue;
      const q = Math.round(z[i + 1] / 50), t = tints[q];
      if (q === 4) { for (let k = 0; k < 3; k++) c[i + k] *= .35 + .65 * Math.min(1, skin[k] / [243, 207, 176][k]); continue; }   // blush + lips follow the skin tone
      if (!t) continue;
      const lum = c[i] * .3 + c[i + 1] * .59 + c[i + 2] * .11, ref = l.ref[q] || 180, shine = lum > ref ? (lum - ref) / (256 - ref) * .4 : 0, f = Math.min(1, lum / ref);
      for (let k = 0; k < 3; k++) c[i + k] = t[k] * f + (255 - t[k]) * shine;
    }
    l.c = c; l.d = z; l.dx = l.x - x0; l.dy = l.y - y0; l.hair = l.id.startsWith('hair_');
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), out = cx.createImageData(W, H), o = out.data, near = new Uint8Array(W * H);
  const tall = hat && ['beanie', 'cap', 'bucket', 'beret', 'sunhat'].includes(hat.id);
  const mid = M.foot[0] - x0, ord = new Array(N), dep = new Float32Array(N), idx = new Int32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = 0, capped = false;
    if (hat) {   // a hat sits over the hair, wherever the hat is in front of the head itself
      const a = x - hat.dx, b = y - hat.dy, i = (b * hat.w + a) * 4;
      if (a >= 0 && b >= 0 && a < hat.w && b < hat.h && hat.c[i + 3] > 200) { const e = x - body.dx, f = y - body.dy, j = (f * body.w + e) * 4; capped = !(e >= 0 && f >= 0 && e < body.w && f < body.h && body.c[j + 3] && body.d[j] > hat.d[i]); }
    }
    for (const l of use) {
      const a = x - l.dx, b = y - l.dy; if (a < 0 || b < 0 || a >= l.w || b >= l.h) continue;
      const i = (b * l.w + a) * 4; if (!l.c[i + 3]) continue;
      if (l.hair && tall && y < hat.dy + 6 + 26 * ((x - mid) / 64) ** 2) continue;   // nothing sticks out of the top of a hat
      const d = l.d[i] + l.over * 2.6 - (l.hair && capped ? 26 : 0);
      let k = n++; while (k > 0 && dep[k - 1] > d) { dep[k] = dep[k - 1]; ord[k] = ord[k - 1]; idx[k] = idx[k - 1]; k--; }
      dep[k] = d; ord[k] = l; idx[k] = i;
    }
    if (!n) continue;
    let r = 0, g = 0, b = 0, a = 0;
    for (let k = 0; k < n; k++) { const c = ord[k].c, i = idx[k], al = c[i + 3] / 255; r = c[i] * al + r * (1 - al); g = c[i + 1] * al + g * (1 - al); b = c[i + 2] * al + b * (1 - al); a = al + a * (1 - al); }
    const p = y * W + x; o[p * 4] = r / a; o[p * 4 + 1] = g / a; o[p * 4 + 2] = b / a; o[p * 4 + 3] = a * 255; near[p] = Math.max(1, Math.min(255, dep[n - 1]));
  }
  // a soft shadow under anything that sits just above something else (hat over face, top over legs)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (!near[p]) continue; let dark = 0;
    for (const [a, b] of [[0, -4], [-3, -8], [3, -8], [0, -12]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W) continue; const q = near[Y * W + X]; if (q > near[p] + 4 && q < near[p] + 45) dark += .055; }
    if (dark) for (let k = 0; k < 3; k++) o[p * 4 + k] *= 1 - dark;
  }
  cx.putImageData(out, 0, 0); cv.src = `${JSON.stringify(L)}${name}`;
  return { img: cv, size: [W, H], foot: [M.foot[0] - x0, M.foot[1] - y0] };
}
