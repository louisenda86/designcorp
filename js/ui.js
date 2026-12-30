// The interface is drawn with one stroke, the thorn; the cards are built from words.js.
import { word, draw, thorn, EMBLEM, ICONS } from './sigil.js'
import { PAGES, WORLDS, NOTE, MUSIC, ask } from './words.js'
export const icon = (...names) => `<svg viewBox="0 0 24 24" aria-hidden="true">${names.map(([n, c = '']) => `<path class="${c}" d="${ICONS[n]}"/>`).join('')}</svg>`
export const mark = (() => { const w = word('MEJALISM CORP', { scale: .2, x: 6, y: 6 }); return `<svg viewBox="0 0 ${Math.ceil(w.width + 14)} 34" role="img" aria-label="MEJALISM CORP"><path d="${w.d}"/></svg>` })()
export const emblem = `<svg viewBox="-160 -170 320 330" aria-hidden="true"><path d="${draw(EMBLEM)}"/></svg>`
export const rail = `<svg class="rail" viewBox="0 -5 800 10" preserveAspectRatio="none" aria-hidden="true"><path d="${thorn([[0, 0], [260, .3], [540, -.3], [800, 0]], 2.2, .5)}"/></svg><svg class="bead" viewBox="0 0 22 30" aria-hidden="true"><path d="${thorn([[11, 0], [11.4, 15], [11, 30]], 4.6, .5)}${thorn([[1, 15], [11, 14.6], [21, 15]], 3, .5)}"/></svg>`
// The arrow you hold: a barbed point with an edge, so it shows on any light.
const barb = [[[[2, 2], [8, 13], [10, 26]], 4.4, .5], [[[2, 2], [13, 8], [26, 10]], 4.4, .5], [[[3, 3], [13, 13], [27, 27]], 3.6, .32], [[[14, 20], [18, 18], [20, 14]], 2.2, .5]]
export function cursor(hot) { const d = draw(barb), svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="${d}" fill="#000" stroke="#000" stroke-width="2.4" stroke-linejoin="round" opacity=".75"/><path d="${d}" fill="${hot ? '#ff6a3a' : '#fffdf4'}"/></svg>`; return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 2, ${hot ? 'pointer' : 'default'}` }
const STAMP = [...Array(6)].flatMap((_, i) => { const a = i * Math.PI / 3 + .52, c = Math.cos(a), s = Math.sin(a), at = (r, k) => [r * c - k * s, r * s + k * c], long = i % 3 === 0 ? 1.35 : 1; return [[[at(10, 0), at(26 * long, 5), at(58 * long, 0)], 5, .35], [[at(24, 3), at(32, 14), at(46, 16)], 3, .4]] })
export const stamp = `<svg viewBox="-80 -80 160 160" aria-hidden="true"><path d="${draw(STAMP)}"/></svg>`

const safe = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), host = u => new URL(u).hostname.replace(/^www\.|^en\./, '')
const VIEW = {
  design: (p, w, slug) => `<p class="lead">${safe(w.text)}</p><p>${safe(w.touch)}</p>
    <ul class="chips" aria-label="Palette">${p.palette.map(c => `<li><button class="chip" data-copy="${c}" title="Copy ${c}"><i style="background:${c}"></i>${c}</button></li>`).join('')}</ul>
    <dl>${w.facts.map(row).join('')}</dl><h2>The sheet it came from</h2><p>${safe(p.text)}</p><dl>${p.facts.slice(0, 2).map(row).join('')}</dl><p class="note">${MUSIC}</p>`,
  history: p => `<ol class="years">${p.history.map(([y, t, u]) => `<li><b>${y}</b><p>${safe(t)} <a href="${u}" target="_blank" rel="noopener">${host(u)}</a></p></li>`).join('')}</ol><p class="note">${NOTE}</p>`,
  prompt: (p, w, slug) => `<p>Paste one of these into an AI agent, with a picture of the page attached if you can. Agents copy proportions better than they imagine them.</p>
    ${[['This 3D world, for a coding agent', ask(slug)], ['The sheet, for an image model', p.short], ['The moving sheet, for a coding agent', p.full]].map(([h, t], i) => `<section class="ask"><header><h2>${h}</h2><button class="copy" data-from="ask${i}">Copy</button></header><pre id="ask${i}" tabindex="0">${safe(t)}</pre></section>`).join('')}`,
}
const row = ([k, v]) => `<div><dt>${k}</dt><dd>${safe(v)}</dd></div>`
export const TABS = ['design', 'history', 'prompt']
export const card = (slug, tab) => VIEW[tab](PAGES[slug], WORLDS[slug], slug)
export const thumb = i => `<i class="cut" style="background-position:${(i % 4) / 3 * 100}% ${Math.floor(i / 4) / 2 * 100}%"></i>`
