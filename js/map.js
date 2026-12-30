/* Where things are on the travel map (plain lon/lat grid). The outlines are in shapes.js. */
import { COUNTRIES, STATES } from './shapes.js';

export const project = (lon, lat) => [lon + 180, 90 - lat];
// everyday names -> the names the outlines use
const ALIAS = { usa: 'united states of america', england: 'united kingdom', 'czech republic': 'czechia', 'vatican city': 'vatican' };
const key = name => { const n = name.toLowerCase(); return ALIAS[n] || n; };
export const hasOutline = (name, kind) => key(name) in (kind === 'state' ? STATES : COUNTRIES);

/* one <path> per place. seen + soon are lists of names from content.js; only those are coloured in */
export function outlines(kind, seen, soon = []) {
  const been = new Set(seen.map(key)), next = new Set(soon.map(key));
  return `<g class="${kind}" transform="scale(.02)">` + Object.entries(kind === 'state' ? STATES : COUNTRIES).map(([k, d]) => {
    const cls = been.has(k) ? 'been' : next.has(k) ? 'soon' : '';
    return `<path d="${d}"${cls ? ` class="${cls}"` : ''}${k === ALIAS.usa ? ' data-usa' : ''}/>`;
  }).join('') + '</g>';
}
