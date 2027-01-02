/* What opens when you interact with each object. Words come from content.js. */
import * as C from './content.js';
import { outlines, project } from './map.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const ym = s => { if (!s) return 'now'; const [y, m] = s.split('-'); return `${MONTHS[+m - 1]} ${y}`; };
const ph = text => `<div class="ph"><span>coming soon</span>${esc(text)}</div>`;
const list = (items, f) => items.length ? `<ul class="cards">${items.map(f).join('')}</ul>` : '';
const card = (title, meta = '', text = '', extra = '') => `<li class="card"><div class="card-h"><b>${esc(title)}</b>${meta ? `<i>${esc(meta)}</i>` : ''}</div>${text ? `<p>${esc(text)}</p>` : ''}${extra}</li>`;
const chips = arr => `<div class="chips">${arr.map(t => `<span>${esc(t)}</span>`).join('')}</div>`;
const meta = x => [x.org, x.date].filter(Boolean).join(' · ');
const links = p => [['github', p.repo], ['try the demo', p.demo], [p.site?.replace(/^https?:\/\/(www\.)?|\/$/g, ''), p.site]].filter(l => l[1]).map(([t, u]) => `<a class="plink" href="${esc(u)}" target="_blank" rel="noopener">${t} →</a>`).join('');
const h = t => `<h3>${esc(t)}</h3>`;

// a project card, with its longer story one click away
const project_ = p => card(p.title, p.date, p.text, (p.story ? `<button class="plink storybtn" data-story="${esc(p.title)}">read the story →</button>` : '') + links(p));
const storyPage = p => `<button class="back" data-back>‹ back</button><h3 class="post-title" tabindex="-1">${esc(p.title)}</h3><p class="fine">${esc(p.date)}</p>`
  + p.story.map(x => h(x.h) + `<p>${esc(x.text)}</p>` + (x.img ? `<img class="pic" src="${esc(x.img)}" alt="${esc(x.alt)}" loading="lazy">` : '')).join('') + `<p>${links(p)}</p>`;
function mountStories(root, projects) {
  const body = root.querySelector('.p-body'), home = body.innerHTML;
  const wire = () => body.querySelectorAll('[data-story]').forEach(b => b.addEventListener('click', () => {
    const from = body.scrollTop, name = b.dataset.story; body.innerHTML = storyPage(projects.find(p => p.title === name)); body.scrollTop = 0; body.querySelector('.post-title').focus();
    body.querySelector('[data-back]').addEventListener('click', () => { body.innerHTML = home; wire(); body.scrollTop = from; body.querySelector('[data-story]').focus({ preventScroll: true }); });
  }));
  wire();
}

function work() {
  const typeLabel = { fulltime: 'full-time', internship: 'internship', research: 'research', leadership: 'leadership', role: 'role' };
  return `<ol class="timeline">${C.work.map(w => `<li class="${w.end ? '' : 'now'}">
    <div class="when">${ym(w.start)} – ${w.end ? ym(w.end) : 'present'}</div>
    <div class="what"><b>${esc(w.role)}</b><span class="org">${esc(w.org)}${w.team ? ` · ${esc(w.team)}` : ''}</span>
    <span class="badge">${typeLabel[w.type] || w.type}</span>
    ${w.text ? `<p>${esc(w.text)}</p>` : ''}${w.tags?.length ? chips(w.tags) : ''}</div></li>`).join('')}</ol>`;
}

const MAP_VIEWS = { world: [0, 14, 360, 135], usa: [52, 38, 72, 27], europe: [150, 34, 72, 27], asia: [228, 53.5, 128, 48] };
function travelMap() {
  const P = C.places, seen = P.countries.filter(n => !P.tiny[n]);
  const dots = Object.entries(P.tiny).map(([n, [lat, lon]]) => { const [x, y] = project(lon, lat); return `<circle class="pin country" cx="${x}" cy="${y}" fill="#c0563f"/>`; }).join('');
  const [hx, hy] = project(-74, 40.7);
  return `<div class="map-tabs" role="group" aria-label="zoom the map">${Object.keys(MAP_VIEWS).map((v, i) => `<button data-view="${v}" aria-pressed="${!i}">${v}</button>`).join('')}</div>
  <svg class="worldmap" data-view="world" viewBox="${MAP_VIEWS.world.join(' ')}" role="img" aria-label="${esc(`map with the places i've been coloured in. countries: ${P.countries.join(', ')}. coming up: ${P.soon.join(', ')}. states: ${P.states.join(', ')}.`)}">
    <rect x="0" y="0" width="360" height="180" fill="#9dbbcf"/>
    ${outlines('country', seen, P.soon)}${outlines('state', P.states)}${dots}
    <circle class="pin homepin" cx="${hx}" cy="${hy}" fill="#7a4e6b"><title>home</title></circle>
  </svg>
  <p class="legend"><span class="dot red"></span> been there <span class="dot amber"></span> coming up <span class="dot plum"></span> home</p>`;
}
const tripMeta = t => [t.status === 'upcoming' ? 'coming up' : '', t.dates].filter(Boolean).join(' · ');
const tripList = trips => `<div class="trips">${trips.map(t => !t.post ? `<div class="trip"><b>${esc(t.title)}${t.where ? `<small>${esc(t.where.join(' · '))}</small>` : ''}</b><i>${esc(tripMeta(t))}</i></div>` : `<button class="trip" data-trip="${C.trips.indexOf(t)}"><b>${esc(t.title)}${t.where ? `<small>${esc(t.where.join(' · '))}</small>` : ''}</b><i>${esc(tripMeta(t))}</i><span aria-hidden="true">→</span></button>`).join('')}</div>`;
function travel() {
  return travelMap() + h('trip stories') + tripList(C.trips);
}
function tripPost(t, backLabel) {
  return `<button class="back" data-back>‹ ${backLabel}</button><h3 class="post-title" tabindex="-1">${esc(t.title)}</h3>${tripMeta(t) ? `<p class="fine">${esc(tripMeta(t))}</p>` : ''}${t.where ? chips(t.where) : ''}`
    + (t.post ? t.post.trim().split(/\n\s*\n/).map(x => `<p>${esc(x)}</p>`).join('') : ph(t.status === 'upcoming' ? 'story coming after the trip.' : 'the story + photos from this trip are on their way.'))
    + t.photos.map(src => `<img class="pic" src="${esc(src)}" alt="${esc(t.title)}" loading="lazy">`).join('');
}
const outdoorsPanel = () => C.outdoors.about.map(l => `<p>${esc(l)}</p>`).join('') + h('next goal') + list([C.outdoors.nextGoal], g => card(`🏔️ ${g}`)) + h('hikes') + tripList(C.trips.filter(t => t.hiking))
  + (C.outdoors.hikes.length ? list(C.outdoors.hikes, x => card(x.name, [x.where, x.date].filter(Boolean).join(' · '), x.note)) : ph(C.outdoors.placeholder));
// clicking a trip opens its post in the same panel; back returns to where you were
function mountTrips(root, home, backLabel, wireHome = () => {}) {
  const body = root.querySelector('.p-body');
  const wire = () => {
    wireHome(body);
    body.querySelectorAll('[data-trip]').forEach(b => b.addEventListener('click', () => {
      const from = body.scrollTop; body.innerHTML = tripPost(C.trips[b.dataset.trip], backLabel); body.scrollTop = 0; body.querySelector('.post-title').focus();
      body.querySelector('[data-back]').addEventListener('click', () => { body.innerHTML = home(); wire(); body.scrollTop = from; body.querySelector(`[data-trip="${b.dataset.trip}"]`).focus({ preventScroll: true }); });
    }));
  };
  wire();
}
function wireMap(body) {
  const svg = body.querySelector('.worldmap');
  body.querySelectorAll('.map-tabs button').forEach(b => b.addEventListener('click', () => {
    svg.setAttribute('viewBox', MAP_VIEWS[b.dataset.view].join(' ')); svg.dataset.view = b.dataset.view;
    body.querySelectorAll('.map-tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
  }));
}

function breathing() {
  return `<div class="breathe" data-breathe>
    <div class="circle"><span>ready?</span></div>
    <p class="breathe-hint">box breathing: in 4 · hold 4 · out 4 · hold 4</p>
    <button class="pbtn" data-breathe-toggle>start breathing</button>
  </div>`;
}
function mountBreathing(root) {
  const box = root.querySelector('[data-breathe]'); if (!box) return () => {};
  const circle = box.querySelector('.circle'), label = circle.querySelector('span'), btn = box.querySelector('[data-breathe-toggle]');
  const steps = [['breathe in', 1.35], ['hold', 1.35], ['breathe out', 0.85], ['hold', 0.85]];
  let timer = null, i = 0, n = 4;
  const tick = () => {
    const [word, sc] = steps[i % 4];
    label.textContent = `${word} · ${n}`; circle.style.transform = `scale(${sc})`;
    n--; if (n === 0) { n = 4; i++; }
  };
  btn.addEventListener('click', () => {
    if (timer) { clearInterval(timer); timer = null; btn.textContent = 'start breathing'; label.textContent = 'ready?'; circle.style.transform = 'scale(1)'; return; }
    i = 0; n = 4; tick(); timer = setInterval(tick, 1000); btn.textContent = 'stop';
  });
  return () => clearInterval(timer);
}

function instrumentsPanel() {
  return `<p class="lead">${esc(C.music.about)}</p>` + list(C.instruments, i => `<li class="card ${i.placeholder ? 'is-ph' : ''}"><div class="card-h"><b>${i.icon} ${esc(i.name)}</b>${i.status ? `<i>${esc(i.status)}</i>` : ''}</div>
    ${i.text ? `<p>${esc(i.text)}</p>` : ''}${i.videos?.length ? `<div class="vids">${i.videos.map((v, k) => `<video controls playsinline preload="none" poster="${esc(v.poster)}" src="${esc(v.src)}" aria-label="${esc(i.name)} video ${k + 1}"></video>`).join('')}</div>` : ''}${i.placeholder ? ph(`what i’m learning on the ${i.name} + recordings.`) : ''}</li>`);
}
const ytId = url => url.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/)?.[1];
const danceVideo = v => { const id = ytId(v.url); return card(v.title, v.style, v.text || '', (id ? `<iframe class="yt" src="https://www.youtube-nocookie.com/embed/${id}" title="${esc(v.title)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : '') + `<a href="${esc(v.url)}" target="_blank" rel="noopener">watch on youtube →</a>`); };

const reading = () => {
  const R = C.reading, any = R.now.length + R.finished.length + R.wishlist.length;
  const book = b => card(b.title, b.author || '', b.note || '', (b.stars ? `<span class="stars">${'★'.repeat(b.stars)}${'☆'.repeat(5 - b.stars)}</span>` : '') + (b.url ? `<a class="plink" href="${esc(b.url)}" target="_blank" rel="noopener">read →</a>` : ''));
  return (R.now.length ? h('reading now') + list(R.now, book) : '') + (R.finished.length ? h('finished') + list(R.finished, book) : '')
    + (R.wishlist.length ? h('up next') + list(R.wishlist, book) : '') + (R.policy.length ? h('tech policy: books') + list(R.policy, book) : '') + (R.articles.length ? h('tech policy: articles') + list(R.articles, book) : '') + (any ? '' : ph('what i’m reading now, what i finished, and what’s next on the pile.'));
};

const thoughts = () => C.thoughts.length
  ? `<div class="posts">${C.thoughts.map((p, k) => `<details class="post" ${k === 0 ? 'open' : ''}><summary><b>${esc(p.title)}</b><i>${esc(p.date || '')}</i></summary>${String(p.text || '').split(/\n\s*\n/).map(x => `<p>${esc(x)}</p>`).join('')}${p.tags?.length ? chips(p.tags) : ''}</details>`).join('')}</div>`
  : `<p class="lead">the things i think about before i fall asleep.</p>` + ph('little late-night thoughts + blog posts: life after college, nyc, AI, whatever keeps me up.');

function outfitPicker(ctx) {
  return `<p class="lead">pick an outfit ✦</p>
  <div class="outfits">${C.wardrobe.map(o => `<button class="outfit ${ctx.outfit === o.id ? 'on' : ''}" data-outfit="${o.id}" aria-pressed="${ctx.outfit === o.id}">
    <img src="assets/apartment/avatar/${o.id}/front0.webp" alt="" loading="lazy"><b>${esc(o.name)}</b><i>${esc(o.note)}</i></button>`).join('')}</div>`;
}

function nycPanel(ctx) {
  const w = ctx.weather();
  return `<div class="wx">${w.ok ? `<b>${w.temp}°F</b><span>${esc(w.word)} in new york right now</span>` : `<span>the window shows new york's sky right now.</span>`}</div>`
    + h('favorite nyc spots') + (C.nyc.places.length ? `<ul class="spots">${C.nyc.places.map(p => `<li><span aria-hidden="true">${p.icon || '📍'}</span><div><b>${esc(p.name)}</b>${p.where ? ` <i>${esc(p.where)}</i>` : ''}${p.note ? `<small>${esc(p.note)}</small>` : ''}</div></li>`).join('')}</ul>` : ph('cafés, walks, studios.'))
    + (C.nyc.beli ? `<p class="beli">i've been really into beli lately. follow me: <b>@${esc(C.nyc.beli)}</b></p>` : '')
    + h('new york bucket list') + (C.nyc.bucketList.length ? `<ul class="plain checks">${C.nyc.bucketList.map(b => `<li>${b.done ? '✓' : '☐'} ${esc(b.text)}</li>`).join('')}</ul>` : ph('everything i still want to do in the city.'));
}

function financePanel() {
  const lessons = C.finance.learning.map((lesson, i) => `
    <details class="learn-lesson" ${i === 0 ? 'open' : ''}>
      <summary><b>${esc(lesson.title)}</b><span aria-hidden="true">＋</span></summary>
      <p>${esc(lesson.text)}</p>
      <p class="learn-takeaway"><b>remember:</b> ${esc(lesson.takeaway)}</p>
    </details>`).join('');

  const learningPreview = `
    <button class="learn-preview" type="button" data-learning-open>
      <span class="learn-preview-label">personal finance project</span>
      <b>learning about trading models &amp; algorithms</b>
      <p>${esc(C.finance.learningIntro)}</p>
      <span class="learn-preview-action">open the learning lab →</span>
    </button>`;

  return `${h('personal finance')}
    ${learningPreview}
    ${h('fintech projects')}${list(C.finance.projects.filter(p => p.title !== 'learning about trading models & algorithms'), p => card(p.title, p.date, p.text, links(p)))}
    ${h('venture')}${list(C.finance.venture, v => card(v.title, meta(v), v.text))}`;
}

function financeLearningLab() {
  const lessons = C.finance.learning.map((lesson, i) => `
    <details class="learn-lesson" ${i === 0 ? 'open' : ''}>
      <summary><b>${esc(lesson.title)}</b><span aria-hidden="true">＋</span></summary>
      <p>${esc(lesson.text)}</p>
      <p class="learn-takeaway"><b>remember:</b> ${esc(lesson.takeaway)}</p>
    </details>`).join('');

  return `<button class="back" type="button" data-learning-back>‹ back to personal finance</button>
    <p class="lead">${esc(C.finance.learningIntro)}</p>
    <div class="learn-progress" aria-label="learning progress">
      <span class="learn-progress-dot on">1</span><i></i><span class="learn-progress-dot">2</span><i></i><span class="learn-progress-dot">3</span>
    </div>
    ${h('mini lesson')}
    <div class="learn-lessons">${lessons}</div>

    ${h('try a momentum signal')}
    <div class="learn-demo">
      <p>Set the conditions below. The demo looks for a bullish setup.</p>
      <label><input type="checkbox" data-signal="fast" checked> fast average is above the slow average</label>
      <label><input type="checkbox" data-signal="price" checked> price is above the fast average</label>
      <label><input type="checkbox" data-signal="momentum" checked> momentum is positive</label>
      <label><input type="checkbox" data-signal="rsi" checked> RSI is above 55</label>
      <button class="pbtn" type="button" data-signal-run>check the signal</button>
      <output class="learn-output" data-signal-output aria-live="polite">bullish — all four conditions are met.</output>
    </div>

    ${h('risk calculator')}
    <div class="learn-demo risk-demo">
      <label>account size <input type="number" min="1" value="10000" data-risk="account"></label>
      <label>maximum risk (%) <input type="number" min="0.1" step="0.1" value="1" data-risk="percent"></label>
      <label>loss per share ($) <input type="number" min="0.01" step="0.01" value="2" data-risk="distance"></label>
      <button class="pbtn" type="button" data-risk-run>calculate shares</button>
      <output class="learn-output" data-risk-output aria-live="polite">risk = $100 · estimated shares = 50</output>
    </div>

    ${h('quick check')}
    <div class="learn-quiz">
      <p><b>Which happens first in a risk-based approach?</b></p>
      <button type="button" data-answer="wrong">choose the biggest possible position</button>
      <button type="button" data-answer="right">decide how much of the account may be lost</button>
      <button type="button" data-answer="wrong">follow a promising social-media tip</button>
      <output class="learn-output" data-quiz-output aria-live="polite"></output>
    </div>`;
}

function mountFinance(root) {
  const body = root.querySelector('.p-body');
  const home = body.innerHTML;
  let scrollPosition = 0;

  body.querySelectorAll('[data-learning-open]').forEach(button => button.addEventListener('click', () => {
    scrollPosition = body.scrollTop;
    body.innerHTML = financeLearningLab();
    body.scrollTop = 0;
    mountFinance(root);
  }));

  body.querySelectorAll('[data-learning-back]').forEach(button => button.addEventListener('click', () => {
    body.innerHTML = home;
    body.scrollTop = scrollPosition;
    mountFinance(root);
  }));

  body.querySelectorAll('[data-signal-run]').forEach(button => button.addEventListener('click', () => {
    const conditions = [...body.querySelectorAll('[data-signal]')];
    const all = conditions.every(input => input.checked);
    const output = body.querySelector('[data-signal-output]');
    output.textContent = all
      ? 'bullish — all four conditions are met.'
      : `wait — ${conditions.filter(input => !input.checked).length} condition(s) are not met.`;
    output.className = `learn-output ${all ? 'good' : 'wait'}`;
  }));

  body.querySelectorAll('[data-risk-run]').forEach(button => button.addEventListener('click', () => {
    const account = Number(body.querySelector('[data-risk="account"]').value);
    const percent = Number(body.querySelector('[data-risk="percent"]').value);
    const distance = Number(body.querySelector('[data-risk="distance"]').value);
    const output = body.querySelector('[data-risk-output]');
    if (!(account > 0 && percent > 0 && distance > 0)) {
      output.textContent = 'enter positive values for every field.';
      output.className = 'learn-output wait';
      return;
    }
    const risk = account * percent / 100;
    const shares = Math.floor(risk / distance);
    output.textContent = `risk = $${risk.toLocaleString(undefined, { maximumFractionDigits: 2 })} · estimated shares = ${shares}`;
    output.className = 'learn-output good';
  }));

  body.querySelectorAll('[data-answer]').forEach(button => button.addEventListener('click', () => {
    const right = button.dataset.answer === 'right';
    const output = body.querySelector('[data-quiz-output]');
    body.querySelectorAll('[data-answer]').forEach(choice => choice.classList.remove('chosen', 'wrong'));
    button.classList.add('chosen', right ? 'right' : 'wrong');
    output.textContent = right
      ? 'correct — size the position around an account-risk limit first.'
      : 'not quite — protect the account before choosing a position size.';
    output.className = `learn-output ${right ? 'good' : 'wait'}`;
  }));
}

/* id → panel. title, icon, body(ctx) → html, mount(el, ctx) → cleanup */
export const PANELS = {
  photo: { icon: '🖼️', title: "hi, i'm divya", body: () => C.about.map(l => `<p>${esc(l)}</p>`).join('') },
  laptop: { icon: '💻', title: "the work i've done", body: work },
  product: { icon: '🗂️', title: 'product', body: () => (C.product.projects.length ? h('projects') + list(C.product.projects, project_) : ph(C.product.placeholder))
    + (C.product.leadership.length ? h('leadership') + list(C.product.leadership, p => card(p.title, meta(p), p.text)) : ''), mount: root => mountStories(root, C.product.projects) },
  letters: { icon: '✉️', title: 'say hi', body: () => `<p class="lead">the best way to reach me:</p><div class="links">${C.contact.map(l => !l.href ? `<div class="soon"><span>${esc(l.icon)}</span>${esc(l.text)}<i>coming soon</i></div>` : `<a href="${esc(l.href)}" target="_blank" rel="noopener"><span>${esc(l.icon)}</span>${esc(l.text)}</a>`).join('')}</div>` },
  gt: { icon: '🐝', title: 'georgia tech', body: () => { const G = C.georgiaTech; return `<p class="lead">${esc(G.title)} · ${esc(G.date)}</p>`
    + G.sections.map(x => h(x.name) + `<ul class="plain points">${x.points.map(([b, t]) => `<li><b>${esc(b)}</b>${t ? `: ${esc(t)}` : ''}</li>`).join('')}</ul>`).join('') + `<p class="fine">${esc(G.more)}</p>`; } },
  coffee: { icon: '☕', title: 'the coffee bar', body: () => C.barista.about.map(l => `<p>${esc(l)}</p>`).join('') + h('my order right now') + list([C.barista.order], o => card(o.name, o.where)) + (C.barista.spots.length ? h('favorite coffee spot' + (C.barista.spots.length > 1 ? 's' : '')) + list(C.barista.spots, s => card(s.name, s.where)) : '') + (C.barista.drinks.length ? h('drinks i make') + list(C.barista.drinks, d => card(d.name, '', d.how)) : '') },
  wedding: { icon: '💐', title: 'wedding planning work', body: () => C.wedding.about.map(l => `<p>${esc(l)}</p>`).join('') + h('what it’s taught me') + list(C.wedding.lessons, l => card(l.title, '', l.text)) + h('who i’ve worked with') + chips(C.wedding.companies)
    + (C.wedding.boards.length ? h('mood boards') + list(C.wedding.boards, b => card(b.title, '', b.note, `<div class="swatches">${(b.colors || []).map(c => `<span style="background:${esc(c)}"></span>`).join('')}</div>`)) : '') },
  finance: { icon: '🪙', title: 'finance', body: financePanel, mount: mountFinance },
  map: { icon: '🗺️', title: 'travel', body: travel, mount: root => mountTrips(root, travel, 'all trips', wireMap) },
  climb: { icon: '🧗‍♀️', title: 'climbing + hiking', body: outdoorsPanel, mount: root => mountTrips(root, outdoorsPanel, 'climbing + hiking') },
  dance: { icon: '💃', title: 'dance', body: () => C.dance.about.map(l => `<p>${esc(l)}</p>`).join('') + (C.dance.videos.length ? list(C.dance.videos, danceVideo) : ph(C.dance.placeholder)) },
  yoga: { icon: '🧘‍♀️', title: 'yoga + a little breathing', body: () => `<p class="lead">${esc(C.yoga.status)}</p>` + h('2027 goal') + list([C.yoga.goal], g => card(`🤸‍♀️ ${g}`)) + h('retreats') + list(C.yoga.retreats, r => card(r.name, r.soon ? 'someday' : r.where)) + h('take a breath') + breathing() + (C.yoga.flows.length ? h('flows') + list(C.yoga.flows, f => card(f.name, '', (f.steps || []).join(' → '))) : ''), mount: mountBreathing },
  running: { icon: '👟', title: 'running', body: () => `<p class="lead">${esc(C.running.status)}</p>` + h('next race') + list([C.running.next], r => card(r.name, r.date, r.note)) + h('favorite route') + list([C.running.route], r => card(r.name, '', r.note)) + (C.running.races.length ? h('races') + list(C.running.races, r => card(r.name, r.date, r.note)) : '') + (C.running.log.length ? h('log') + list(C.running.log, l => card(l.date, '', l.note)) : '') },
  music: { icon: '🎸', title: 'instruments', body: instrumentsPanel },
  cork: { icon: '📌', title: 'tech and society work', body: () => `<p><a class="plink" href="${esc(C.contact.find(c => c.label === 'substack').href)}" target="_blank" rel="noopener">${esc(C.policy.substack)} →</a></p>` + (C.policy.projects.length ? h('projects') + list(C.policy.projects, p => card(p.title, p.date, p.text, links(p))) : '') + h('policy work') + list(C.policy.work, w => card(w.title, meta(w), w.text, links(w))) + h('hackathons + community') + list(C.policy.community, w => card(w.title, meta(w), w.text))
    + (C.policy.writeups.length ? h('write-ups') + list(C.policy.writeups, w => card(w.title, w.date, w.text, w.url ? `<a href="${esc(w.url)}" target="_blank" rel="noopener">read →</a>` : '')) : '') },
  books: { icon: '📚', title: "what i'm reading", body: reading },
  bed: { icon: '🌙', title: 'before i fall asleep', body: thoughts },
  rack: { icon: '👗', title: 'pick my outfit', body: ctx => outfitPicker(ctx) + (C.fashion.outfits.length ? h('outfit ideas') + list(C.fashion.outfits, o => card(o.title, '', o.note)) : ''), mount: (el, ctx) => { el.querySelectorAll('[data-outfit]').forEach(b => b.addEventListener('click', () => { ctx.setOutfit(b.dataset.outfit); el.querySelectorAll('[data-outfit]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); })); } },
  sewing: { icon: '🧵', title: 'fashion tech', body: () => `<p>${esc(C.fashion.about)}</p>` + list(C.fashion.moments, m => card(m.title, m.date)) + h('what i’m curious about') + chips(C.fashion.interests)
    + (C.fashion.projects.length ? h('projects') + list(C.fashion.projects, project_) : ph('fashion tech projects + experiments.'))
    + (C.fashion.designs.length ? h('designs') + list(C.fashion.designs, d => card(d.title, '', d.note, d.image ? `<img class="pic" src="${esc(d.image)}" alt="${esc(d.title)}">` : '')) : ''), mount: root => mountStories(root, C.fashion.projects) },
  win_office: { icon: '🌆', title: 'new york, right now', body: nycPanel },
  win_studio: { icon: '🌆', title: 'new york, right now', body: nycPanel },
  win_nook: { icon: '🌆', title: 'new york, right now', body: nycPanel },
  win_bedroom: { icon: '🌆', title: 'new york, right now', body: nycPanel },
};
export const SPOT_ICON = Object.fromEntries(Object.entries(PANELS).map(([k, v]) => [k, v.icon]));
// nothing written in these yet: they say "coming soon" if you click the object, and stay out of the menus until there's something to read
export const EMPTY = new Set([!(C.reading.now.length + C.reading.finished.length + C.reading.wishlist.length) && 'books', !C.thoughts.length && 'bed']);
/* the key for each room (the menus along the bottom): [object id, what it opens] */
export const ROOM_MENU = Object.fromEntries(Object.entries({
  office: [['laptop', 'work'], ['product', 'product'], ['photo', 'about me'], ['letters', 'contact me'], ['gt', 'georgia tech'], ['finance', 'finance'], ['wedding', 'wedding planning'], ['coffee', 'barista'], ['map', 'travel'], ['win_office', 'nyc right now']],
  nook: [['cork', 'tech and society work'], ['books', 'reading'], ['win_nook', 'nyc right now']],
  closet: [['sewing', 'fashion tech'], ['rack', 'outfits']],
  'creative studio': [['climb', 'climbing + hiking'], ['dance', 'dance'], ['yoga', 'yoga'], ['running', 'running'], ['music', 'instruments'], ['win_studio', 'nyc right now']],
  bedroom: [['bed', 'late-night thoughts'], ['win_bedroom', 'nyc right now']],
}).map(([room, items]) => [room, items.filter(([id]) => !EMPTY.has(id))]));
// objects that open the same panel as another one
export const SAME = { win_studio: 'win_office', win_nook: 'win_office', win_bedroom: 'win_office' };
// the order of the prev / next buttons inside panels: room by room, no repeats, contact last
export const TOUR = [...Object.values(ROOM_MENU).flat().filter(([id]) => !SAME[id] && id !== 'letters'), ['letters', 'contact me']];
