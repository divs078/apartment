/* the dachshund. trots after the visitor, sits next to people, naps, and likes being petted.
   the pictures come from blender/build_dog.py: one sheet (a row per direction, a column per frame) plus a matching depth sheet. */
export async function makeDog(D, w) {
  const [sheet, deep] = await Promise.all([w.load('dog.webp'), w.load('dog.z.png')]);
  const { ctx, me, divya, reduce } = w, [SW, SH] = D.size, [FX, FY] = D.foot, k = w.scale;
  const zc = document.createElement('canvas'); zc.width = SW; zc.height = SH; const zx = zc.getContext('2d', { willReadFrequently: true });
  const cells = {};   // each picture is cut from the sheets the first time it's shown
  const cell = (name, d) => cells[name + d] ||= (() => {
    const at = [D.frames.indexOf(name) * SW, d * SH, SW, SH, 0, 0, SW, SH], c = document.createElement('canvas'); c.width = SW; c.height = SH; c.getContext('2d').drawImage(sheet, ...at);
    zx.globalCompositeOperation = 'copy'; zx.drawImage(deep, ...at); return { c, z: zx.getImageData(0, 0, SW, SH).data };
  })();
  const gap = (a, b) => Math.hypot(a.X - b.X, a.Y - b.Y);
  const dog = w.actor({ role: 'dog', speed: 2.3, mood: 'stand', since: 0, next: 0, turn: 0, hearts: [], waiting: 0 });
  dog.occ.width = SW; dog.occ.height = SH;
  let lx, ly;
  const look = a => { dog.turn = (Math.round(Math.atan2(a.Y - dog.Y, a.X - dog.X) / (Math.PI / 4)) + 8) % 8; };
  const settle = mood => { dog.mood = mood; dog.since = w.now(); };
  // can visitors see a dog here? counts how much of it furniture would hide, plus a lot if someone (p) would be standing in front of it
  const hidden = (X, Y, p) => [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28]].filter(([x, y]) => w.sceneDepth(...w.proj(X + x, Y + y, .18)) < w.depthW(X + x, Y + y, .18) - .12).length
    + [p, me, divya].filter(o => Math.abs((Y - X) - (o.Y - o.X)) < .8 && X + Y < o.X + o.Y + .1).length * 2;
  // a free spot around someone: near the dog's side of them, not on top of anybody, and with room for a long dog
  const around = (p, r) => {
    let best = null, bd = 1e9;
    for (let i = 0; i < 16; i++) {
      const X = p.X + Math.cos(i / 8 * Math.PI) * r, Y = p.Y + Math.sin(i / 8 * Math.PI) * r;
      if (w.blocked(X, Y) || !w.lineFree([X, Y], [p.X, p.Y])) continue;
      const tight = [[.25, 0], [-.25, 0], [0, .25], [0, -.25]].filter(([x, y]) => w.blocked(X + x, Y + y)).length, crowd = [me, divya].some(o => Math.hypot(o.X - X, o.Y - Y) < .6) ? 3 : 0;
      const d = Math.hypot(X - dog.X, Y - dog.Y) + tight * .5 + crowd + hidden(X, Y, p) * 1.5; if (d < bd) { bd = d; best = [X, Y]; }
    }
    return best || w.nearestFree(p.X + r, p.Y);
  };
  const go = (p, r, then) => { settle('stand'); w.walkTo(dog, ...around(p, r), () => { look(p); settle('sit'); then?.(); }); };
  Object.assign(dog, {
    near: () => gap(me, dog) < 1.05 && !dog.moving,
    beside: () => { const cost = a => Math.hypot(a[0] - me.X, a[1] - me.Y) + (Math.abs((dog.Y - dog.X) - (a[1] - a[0])) < .8 && dog.X + dog.Y < a[0] + a[1] ? 3 : 0), p = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [dog.X + Math.cos(i / 4 * Math.PI) * .75, dog.Y + Math.sin(i / 4 * Math.PI) * .75]).filter(p => !w.blocked(...p)); return p.sort((a, b) => cost(a) - cost(b))[0] || w.nearestFree(dog.X, dog.Y); },
    stay() { dog.path = null; dog.arrive = null; settle('sit'); dog.waiting = w.now() + 9; },
    pet() {
      dog.path = null; dog.arrive = null; look(me); settle('happy'); dog.waiting = 0; dog.next = w.now() + 9;
      dog.hearts = [0, 1, 2, 3, 4].map(i => ({ t: w.now() + (reduce ? 0 : i * .22), x: (i * 37 % 50 - 25) }));
    },
    live() {
      const t = w.now();
      if (dog.moving && lx !== undefined) { const dx = dog.X - lx, dy = dog.Y - ly; if (Math.hypot(dx, dy) > .004) dog.turn = (Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8; }
      lx = dog.X; ly = dog.Y;
      if (dog.path || t < dog.waiting) return;
      const far = gap(me, dog), age = t - dog.since;
      dog.speed = far > 4 ? 3.1 : 2.3;
      if (dog.mood === 'happy') { if (age > 3.5) settle('sit'); return; }
      if (far > 2.4 && !me.moving && t > dog.next && !(dog.mood === 'nap' && age < 12)) { go(me, 1.25); dog.next = t + 3; return; }   // here i come
      if (far > 3.4 && me.moving && t > dog.next && dog.mood !== 'nap') { go(me, 1.25); dog.next = t + 1.2; return; }
      if (reduce || w.busy()) return;
      if (dog.mood === 'stand' && age > 2) settle('sit');
      else if (dog.mood === 'sit' && age > 14 && t > dog.next) { if (Math.random() < .55) settle('nap'); else { go(Math.random() < .5 && gap(divya, me) < 3.5 ? divya : me, 1.25); dog.next = t + 10; } }
      else if (dog.mood === 'nap' && age > 25) settle('sit');
    },
    frame(t) {
      if (dog.moving) return 'walk' + Math.floor(dog.anim * 1.35) % 6;
      if (dog.mood === 'nap') return 'nap0';
      const wag = reduce ? 0 : dog.mood === 'happy' ? Math.floor(t * 9) % 2 : t % 6 < 2 ? Math.floor(t * 5) % 2 : 0;
      return (dog.mood === 'stand' ? 'stand' : 'sit') + wag;
    },
    draw(t) {
      const name = dog.frame(t), { c, z } = cell(name, dog.turn), [fx, fy] = w.proj(dog.X, dog.Y, 0), base = w.depthW(dog.X, dog.Y, 0);
      const a = dog.turn * Math.PI / 4;   // a long, soft shadow under a long dog
      for (const s of [-.17, 0, .17]) {
        const X = dog.X + Math.cos(a) * s, Y = dog.Y + Math.sin(a) * s, [x, y] = w.proj(X, Y, 0); if (w.sceneDepth(x, y) < w.depthW(X, Y, 0) - .15) continue;
        const r = Math.abs(w.lift) * .2, g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(30,18,24,.26)'); g.addColorStop(1, 'rgba(30,18,24,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * .55, 0, 0, 7); ctx.fill();
      }
      const key = [name, dog.turn, dog.X.toFixed(3), dog.Y.toFixed(3), w.light()].join();
      if (key !== dog.key) {
        dog.key = key; const id = w.lit(c, SW, SH), px = id.data;
        for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {   // hide what's behind furniture
          const o = (j * SW + i) * 4; if (!px[o + 3]) continue;
          if (w.sceneDepth(fx + (i - FX) / k, fy + (j - FY) / k) < base - (z[o] / 255 * 2 - 1) * D.range - .06) px[o + 3] = 0;
        }
        dog.occ.getContext('2d').putImageData(id, 0, 0);
      }
      const breathe = dog.moving || reduce ? 0 : Math.sin(t * (dog.mood === 'nap' ? 1.5 : 2.6)) * (dog.mood === 'nap' ? .03 : .01);
      ctx.save(); ctx.translate(fx, fy); ctx.scale(1, 1 + breathe); ctx.drawImage(dog.occ, -FX / k, -FY / k, SW / k, SH / k); ctx.restore();
    },
    drawHearts(t) {
      const [x, y] = w.proj(dog.X, dog.Y, .5), u = Math.abs(w.lift) / 139.5; ctx.save(); ctx.textAlign = 'center';
      dog.hearts = dog.hearts.filter(h => t - h.t < 1.7);
      for (const h of dog.hearts) { const p = (t - h.t) / 1.7; if (p < 0) continue; ctx.globalAlpha = Math.min(1, (1 - p) * 2); ctx.fillStyle = '#e8587a'; ctx.font = `${(17 + (h.x % 7)) * u}px sans-serif`; ctx.fillText('♥', x + (h.x + (reduce ? 0 : Math.sin(t * 4 + h.x) * 4)) * u, y - (reduce ? 14 : p * 52) * u); }
      if (dog.mood === 'nap' && !reduce && !dog.moving) { ctx.fillStyle = '#fff6e6'; ctx.font = `italic ${14 * u}px serif`; for (const i of [0, 1]) { const p = (t * .35 + i * .5) % 1; ctx.globalAlpha = Math.sin(p * Math.PI) * .8; ctx.fillText('z', x + (10 + p * 14) * u, y + (34 - p * 38) * u); } }
      ctx.restore();
    },
    hit: (ix, iy) => { const [x, y] = w.proj(dog.X, dog.Y, 0), i = Math.round((ix - x) * k + FX), j = Math.round((iy - y) * k + FY); if (i < 0 || j < 0 || i >= SW || j >= SH) return false; const d = dog.occ.getContext('2d').getImageData(Math.max(0, i - 6), Math.max(0, j - 6), 13, 13).data; for (let o = 3; o < d.length; o += 4) if (d[o] > 100) return true; return false; },
  });
  [dog.X, dog.Y] = w.nearestFree(...around(me, 1.3)); dog.next = w.now() + 3; look(me); settle('sit');
  return dog;
}
