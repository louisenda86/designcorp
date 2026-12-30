import * as THREE from '../vendor/three.module.min.js'
import { Film } from './film.js'
import { Stage } from './stage.js'
import { Press } from './press.js'
import { SHEETS } from './sheets/index.js'
import { shared } from './paint.js'
import { clock } from './clock.js'
import { LOOP, BED } from './score.js'
import { Sound } from './audio.js'
import { PAGES, WORLDS } from './words.js'
import { icon, mark, emblem, rail, cursor, stamp, card, thumb, TABS } from './ui.js'

// Set this to the page's public address if it is shown inside a frame, where it cannot see its own.
const LINK = ''
// Twelve sheets, and behind each one a world. Addresses from the first edition still work.
const STOPS = SHEETS.map(sheet => ({ slug: sheet.slug, sheet, load: () => import(`./worlds/${sheet.slug}.js`) })), OLD = { 'proxy-move': 'arm-876', 'terminal-scene': 'terminal-approach' }
const stopAt = hash => { const h = hash.slice(1); return STOPS.findIndex(s => s.slug === (OLD[h] || h)) }
const $ = s => document.querySelector(s), root = document.documentElement, canvas = $('#view')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, narrow = matchMedia('(max-aspect-ratio: 1/1), (max-width: 700px)')

const sound = new Sound(), pointer = new THREE.Vector2(), aim = new THREE.Vector2(), last = new THREE.Vector2(), tilt = new THREE.Vector2(), lean = new THREE.Vector2(), mouse = { x: -999, y: -999 }, rect = { x: 0, y: 0, w: 1, h: 1 }, built = new Map()
let renderer, film, stage, press, picture, atlas, current = -1, stop = null, active = null, playing = !calm, pos = 0, lap = 0, was = 0, busy = false, wind = 0, blow = 0, inside = 0, over = false, poster = false, sheetNotes = true, worldNotes = false, meshOn = false, meshK = 0, since = 9, warming = 0, tab = 'design', frameNo = 0, bare = false

// ---- 1080p, unless the machine or the window asks for less
const STEPS = [[2073600, 4, 1.5], [1440000, 4, 1.25], [921600, 4, 1], [921600, 2, 1], [518400, 2, .8]]
let step = touch ? 1 : 0
function size() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), [area, s, cap] = STEPS[step], k = Math.min(dpr, Math.sqrt(area / (w * h))), fw = Math.round(w * k / 2) * 2, fh = Math.round(h * k / 2) * 2
  stage.size(w, h, Math.round(Math.min(dpr, cap, Math.sqrt(3.2e6 / (w * h))) * 100) / 100); film.resize(fw, fh, s); shared.aspect.value = w / h
  if (picture?.width !== fw || picture?.height !== fh) { picture?.dispose(); picture = new THREE.WebGLRenderTarget(fw, fh, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }) }
  if (active) lens(active); layout(true)
}
function lens(w) { w.camera.aspect = innerWidth / innerHeight; w.camera.updateProjectionMatrix() }
// Where the picture sits. A world is the whole window; the sheet hangs in its cell.
const goal = { x: 0, y: 0, w: 1, h: 1 }
function layout(now) {
  if (!stop) return; const W = innerWidth, H = innerHeight
  if (poster) { const c = $('#cell').getBoundingClientRect(), a = 927 / 1200, w = Math.min(c.width * (narrow.matches ? .94 : .96), c.height * .975 * a); goal.w = w; goal.h = w / a; goal.x = c.x + (c.width - w) / 2; goal.y = c.y + (c.height - goal.h) / 2 }
  else Object.assign(goal, { x: 0, y: 0, w: W, h: H })
  if (now) Object.assign(rect, goal)
}

// ---- moving between pages
async function raise(s) {
  if (built.has(s.slug)) return built.get(s.slug); const m = await s.load(); if (built.has(s.slug)) return built.get(s.slug)
  const w = m.build({ atlas }); built.set(s.slug, w); lens(w); if (w !== active) { const T = [shared.time.value, shared.sun.value.clone()]; w.enter(); w.update(0, { kick: 0, hat: 0, beat: 0 }, new THREE.Vector2(), 0, .016, 0); shared.time.value = T[0]; shared.sun.value.copy(T[1]); active?.apply() }
  await Promise.all([w.scene, ...w.glass, w.sparks].map(g => renderer.compileAsync(g, w.camera))); return w
}
async function open(index) {
  index = (index + STOPS.length) % STOPS.length; if (busy || index === current) return; busy = true
  const s = STOPS[index], first = current < 0; if (!first) sound.hit('breeze', .30, 1.25); const patient = setTimeout(() => { if (!first) say('Opening') }, 500)
  try {
    const next = await raise(s); if (poster) { press.size(rect.w / 927 * stage.ratio * 1.05 || 1); await press.warm(s.sheet) }
    stage.change(); active?.cancel(); active?.apply(); current = index; stop = s; active = next; lens(active); active.shift = active.shiftY = 0; active.enter(); if (calm) { Object.assign(active.rig, { yaw: 0, pitch: 0, zoom: 1 }) } since = first || calm ? 9 : 0
    const p = PAGES[s.slug]; press.hot = inside = 0; over = false; $('h1').textContent = p.title; canvas.removeAttribute('aria-busy'); document.querySelectorAll('.pick').forEach(b => b.setAttribute('aria-current', +b.dataset.i === index))
    dress(); layout(true); $('#status').hidden = true
    if (location.hash.slice(1) !== s.slug) try { history.replaceState(null, '', '#' + s.slug) } catch {}
    // Raise the neighbour while this one plays, so the arrow key answers at once.
    clearTimeout(ahead); ahead = setTimeout(async () => { warming++; try { await raise(STOPS[(index + 1) % STOPS.length]) } catch (e) { console.error(e) } setTimeout(() => warming--, 400) }, 2200)
  } catch (e) { console.error(e); if (first) fail('This page could not load.'); else say('That page could not load') }
  clearTimeout(patient); busy = false; wake()
}
// Everything around the picture that depends on which page it is, and on whether you see the world or the sheet.
function dress() {
  const p = PAGES[stop.slug]; root.dataset.tone = poster ? p.tone : WORLDS[stop.slug].tone; root.classList.toggle('scene', !poster); canvas.setAttribute('aria-label', `${p.title}. ${poster ? p.text : WORLDS[stop.slug].text} Interactive picture.`)
  $('#line').innerHTML = rail; $('#sheet').setAttribute('aria-pressed', poster); label($('#sheet'), poster ? 'Back into the world (P)' : 'Show the original sheet (P)'); $('#mesh').setAttribute('aria-pressed', meshOn); label($('#mesh'), meshOn ? 'Hide the mesh (X)' : 'Show the mesh (X)'); for (const id of ['mesh', 'cam']) $('#' + id).disabled = poster
  fill(); sound.enter(active.bed, poster); if (poster) sound.wind(0, 400)
}
async function setPoster(on) { if (busy || !stop || on === poster) return; busy = true; try { if (on) { press.size(innerHeight * .8 / 1200 * stage.ratio); await press.warm(stop.sheet) } stage.change(); active.cancel(); poster = on; press.hot = inside = 0; over = false; dress(); layout(true); if (!on) active.apply(); sound.hit('key', .4, on ? .8 : 1.1) } catch (e) { console.error(e); say('The sheet could not load') } busy = false; wake() }
const heart = new THREE.Vector3(0, 1.4, 0)
function setMesh(on) { if (poster || !stop) return; meshOn = on; heart.copy(active.over?.point ?? active.poke ?? heart.set(0, 1.4, 0)); $('#mesh').setAttribute('aria-pressed', on); label($('#mesh'), on ? 'Hide the mesh (X)' : 'Show the mesh (X)'); sound.hit('breeze', .3, on ? 1.6 : 1.1) }
let ahead
function fail(text) { const s = $('#status'); s.hidden = false; delete s.dataset.loading; s.querySelector('p').textContent = text; $('#retry').hidden = false; root.classList.add('plain'); $('#card').hidden = $('#tray').hidden = true }
const shown = () => stop && (poster ? sheetNotes : worldNotes)
function fill() {
  const open = shown(); $('#desk').classList.toggle('solo', !open); $('#card').hidden = !open; $('#info').setAttribute('aria-expanded', open); label($('#info'), open ? 'Hide the notes (I)' : 'Show the notes (I)')
  $('#notes').innerHTML = card(stop.slug, tab); $('#notes').scrollTop = 0; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab)); layout()
}
const turn = d => { tab = TABS[(TABS.indexOf(tab) + d + TABS.length) % TABS.length]; fill() }

// ---- every frame
const glass = [...document.querySelectorAll('[data-glass]')].map(el => ({ el, k: 0, x: 0, y: 0, w: 0, h: 0, r: 0, tint: .5, blur: 4 }))
function panes(dt) {
  const dark = root.dataset.tone === 'dark', idle = root.classList.contains('idle'), tray = !$('#tray').hidden
  for (const p of glass) {
    const id = p.el.id, on = !!stop && !p.el.hidden && !bare && !(idle && !p.el.matches(':focus-within')) && !(id === 'card' && (!shown() || tray)); p.k += ((on ? 1 : 0) - p.k) * (1 - Math.exp(-dt * (on ? 7 : 12))); if (p.k < .004) p.k = 0; if (p.k > .996) p.k = 1
    p.el.style.opacity = p.k; p.el.style.visibility = p.k > 0 ? 'visible' : 'hidden'; if (!p.k) continue
    const b = p.el.getBoundingClientRect(), big = p.el.dataset.glass === 'card'; p.x = b.x; p.y = b.y; p.w = b.width; p.h = b.height; p.r = p.radius ??= parseFloat(getComputedStyle(p.el).borderTopLeftRadius); p.tint = big ? (dark ? .70 : .66) : (dark ? .56 : .54); p.blur = big ? 4 : 3
  }
  return glass
}
let prev = 0, slow = 0, count = 0, stalls = 0, still = 0
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ms - prev) / 1000 || 0); prev = ms; if (!stop || document.hidden) return; const clockNow = ms / 1000
  if (playing && !drag) { pos = (pos + dt) % BED; const heard = sound.time(); if (heard !== null) { let d = heard - pos; if (d > BED / 2) d -= BED; if (d < -BED / 2) d += BED; pos = Math.abs(d) > .08 ? heard : (pos + d * .08 + BED) % BED } }
  // Watch the first seconds and settle on a size the machine can hold.
  if (!busy && !warming && ms > 4000) { if (dt && dt < .1) { slow += dt; if (++count === 50) { if (slow / count > .0235 && step < STEPS.length - 1) { step++; size() } slow = count = 0 } } else if (dt >= .1 && ++stalls % 12 === 0 && step < STEPS.length - 1) { step++; size() } }
  const t = pos % LOOP, live = playing || !calm, k = clock(t, pos, active.bed, dt), ease = r => 1 - Math.exp(-dt * r); if (t < was - LOOP / 2) lap++; else if (t > was + LOOP / 2) lap = Math.max(0, lap - 1)
  for (const n of ['x', 'y', 'w', 'h']) rect[n] += (goal[n] - rect[n]) * (Math.abs(goal[n] - rect[n]) < .3 ? 1 : ease(9))
  wind += (blow - wind) * ease(5); blow *= Math.exp(-dt * 2.2); shared.wind.value = wind * .8 + .10 * Math.sin(t * Math.PI * 2 / LOOP * 3)
  let pic, mode = 0; since += dt
  if (!poster) {
    pointer.lerp(aim, ease(9)); pointer.live = here; const open = shown() && !$('#card').hidden, box = open ? $('#card').getBoundingClientRect() : null; active.shift += ((open && !narrow.matches ? box.width / innerWidth : 0) - active.shift) * ease(5); active.shiftY += ((open && narrow.matches ? box.height / innerHeight * .92 : 0) - active.shiftY) * ease(5)
    active.update(t, k, pointer, wind, dt, lap); if (playing && !drag && t > was && t - was < .5) for (const [at, name, gain, rate] of active.cues) if (was < at && t >= at) sound.hit(name, gain, rate, .2)
    for (const [name, gain, rate, wait] of active.sounds.splice(0).slice(0, 5)) sound.hit(name, gain, rate, pointer.x * .6, wait || 0); if (active.go !== undefined) { const to = active.go; active.go = undefined; open2(to) }
    if (++still % 20 === 0) { const run = active.streak ? Math.max(0, (active.streak.reach - .03) / .058) : 0; sound.wind(active.streak ? .05 + .20 * run : .018, active.streak ? 260 + 900 * run : 220) }
    meshK = Math.max(0, Math.min(1, meshK + (meshOn ? dt : -dt) / 1.5)); shared.mesh.value.set(heart.x, heart.y, heart.z, meshK >= 1 ? 1000 : meshK ** 2.2 * 46); if (calm) active.burst.w = 0
    film.render(active.scene, active.sparks, active.camera, { ...active, rush: Math.max(0, 1 - since / .75), frame: Math.floor(t * 24), fade: 1, output: picture }); pic = picture.texture
  } else {
    mode = 1; inside += ((over ? 1 : 0) - inside) * ease(5); press.hot = inside; lean.set(over || !touch ? Math.max(-1, Math.min(1, (mouse.x - rect.x - rect.w / 2) / (rect.w * .9))) : 0, Math.max(-1, Math.min(1, (mouse.y - rect.y - rect.h / 2) / (rect.h * .7)))); if (mouse.x < -900 || !live) lean.set(0, 0)
    const W = Math.PI * 2 / LOOP, drift = live ? 1 : 0; tilt.x += (lean.x + .16 * drift * Math.sin(t * W * 2) - tilt.x) * ease(3.2); tilt.y += (lean.y + .12 * drift * Math.cos(t * W * 3) - tilt.y) * ease(3.2); stage.lean(tilt.x, tilt.y)
    if (over) { const [u, v] = stage.uv(mouse.x, mouse.y, rect); press.ptr.lerp(new THREE.Vector2(u * 927, v * 1200), ease(12)) } if (Math.abs(rect.w - goal.w) < 1) press.size(rect.w / 927 * stage.ratio * 1.05); pic = press.render(stop.sheet, t, clockNow, tilt, k.kick * .6)
  }
  was = t; stage.render({ pic, mode, rect, tilt, dark: root.dataset.tone === 'dark' ? 1 : 0, time: t, frame: Math.floor((playing ? clockNow : 0) * 12) % 997, ptr: mouse, panes: panes(dt), dt })
  const bead = $('#line .bead'); if (bead) bead.style.left = t / LOOP * 100 + '%'; if (++frameNo % 6 === 0) { $('time').textContent = `00:${String(Math.floor(t)).padStart(2, '0')}`; $('#line').setAttribute('aria-valuenow', Math.floor(t)); $('#line').querySelectorAll('span').forEach((s, i) => s.classList.toggle('on', i === Math.floor(t / 10))) }
}

// ---- pointer: drag the air to look round, drag a thing to carry it, press it to hit it
const CURSORS = [cursor(false), cursor(true)]; document.body.style.cursor = CURSORS[0]; const css = document.createElement('style'); css.textContent = `button, a, #line, .pick { cursor: ${CURSORS[1]} }`; document.head.append(css)
const at = (e, out) => out.set((e.clientX - rect.x) / rect.w * 2 - 1, 1 - (e.clientY - rect.y) / rect.h * 2), open2 = i => setTimeout(() => open(i), 60)
function leave(e) { if (calm) return; const d = document.createElement('div'); d.className = 'stamp'; d.innerHTML = stamp; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px'; canvas.after(d); d.onanimationend = () => d.remove() }
const fingers = new Map(), ndc = new THREE.Vector2(); let looked = 0, here = false, pinch = 0
function follow(e) {
  mouse.x = e.clientX; mouse.y = e.clientY; if (!stop) return
  if (!poster) {
    const on = e.target === canvas || fingers.has(e.pointerId); here = on; if (!on) return; at(e, ndc); aim.copy(ndc); if (Math.abs(ndc.x - last.x) < .5) blow = Math.max(-1, Math.min(1, blow + (ndc.x - last.x) * 1.8)); last.copy(ndc)
    if (!fingers.size && performance.now() - looked > 45) { looked = performance.now(); canvas.style.cursor = CURSORS[active.hover(ndc) ? 1 : 0] }
  } else { const [u, v] = stage.uv(e.clientX, e.clientY, rect); over = e.target === canvas && u > 0 && u < 1 && v > 0 && v < 1; if (over && inside < .02) press.ptr.set(u * 927, v * 1200); canvas.style.cursor = CURSORS[over ? 1 : 0] }
}
addEventListener('pointermove', e => {
  follow(e); wake(); const f = fingers.get(e.pointerId); if (!f || poster) return; const dx = (e.clientX - f.x) / innerHeight, dy = (e.clientY - f.y) / innerHeight; f.x = e.clientX; f.y = e.clientY
  if (fingers.size === 2) { const [a, b] = fingers.values(), d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) active.wheel(Math.log(pinch / d) * 1.3); pinch = d } else if (fingers.size === 1 && !pinch) active.drag(at(e, ndc), dx, dy)
})
const NOTES = [0, 3, 5, 7, 10, 12]
canvas.addEventListener('pointerdown', e => {
  if (e.button > 0) return; follow(e); wake(); if (closeTray() || !stop) return
  if (!poster) { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId) } catch {} if (fingers.size > 1) { active.cancel(); pinch = 0; return } pointer.copy(at(e, ndc)); if (active.down(ndc) === 'grab') sound.hit('key', .16, 1.7, ndc.x * .6) }
  else if (over) { leave(e); const [u, v] = stage.uv(e.clientX, e.clientY, rect); press.ptr.set(u * 927, v * 1200); press.tap(u * 927, v * 1200, 1); sound.hit(v > .66 ? 'drop' : 'bell', .32, 2 ** (NOTES[Math.floor(u * 5.99)] / 12) * (v > .33 ? .75 : 1), u * 1.4 - .7) }
})
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const f = fingers.delete(e.pointerId); if (f && !poster && !pinch && active) n === 'pointerup' ? active.up(at(e, ndc)) : active.cancel(); if (!fingers.size) pinch = 0; if (e.pointerType !== 'mouse') { over = here = false; aim.set(0, 0); if (active) { active.hot = -1; active.over = null } } })
document.addEventListener('pointerleave', () => { if (fingers.size) return; mouse.x = mouse.y = -999; over = here = false; aim.set(0, 0) })
canvas.addEventListener('wheel', e => { e.preventDefault(); if (!poster && active) { active.wheel(Math.max(-.16, Math.min(.16, e.deltaY * (e.ctrlKey ? .009 : .0014)))); wake() } }, { passive: false })

// ---- the 30 second line
let drag = false; const line = $('#line')
function seek(t) { pos = Math.floor(pos / LOOP) * LOOP + Math.max(0, Math.min(LOOP - .01, t)); was = pos % LOOP; if (sound.sources && !drag) sound.cue(pos) }
const slide = e => { const r = line.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * LOOP) }
line.addEventListener('pointerdown', e => { drag = true; line.setPointerCapture(e.pointerId); slide(e) }); line.addEventListener('pointermove', e => { if (drag) slide(e) }); for (const n of ['pointerup', 'pointercancel']) line.addEventListener(n, () => { if (drag) { drag = false; seek(pos % LOOP) } })

// ---- controls
function label(b, text) { b.setAttribute('aria-label', text); b.title = text }
let chosen = false
async function setSound(on) {
  chosen = true; const b = $('#sound'); b.setAttribute('aria-pressed', on); label(b, on ? 'Turn sound off (M)' : 'Turn sound on (M)'); $('#hint').hidden = true; if (!on) return sound.mute()
  try { await sound.enable(() => pos); if (!playing) sound.ctx.suspend() } catch (e) { console.error(e); b.setAttribute('aria-pressed', false); sound.on = false; say('Sound could not start') }
}
const firstSound = () => { if (!chosen) setSound(true); else if (sound.on && playing && sound.ctx?.state === 'suspended') sound.ctx.resume() }
// A finished click, not a press, is what lets a phone make sound.
addEventListener('click', e => { if (!e.target.closest?.('#sound, #play')) firstSound() }, true)
function setPlaying(on) { playing = on; const b = $('#play'); b.dataset.on = on; label(b, on ? 'Pause (Space)' : 'Play (Space)'); if (sound.ctx) { if (on) sound.ctx.resume().then(() => { if (sound.sources) sound.cue(pos) }); else sound.ctx.suspend() } }
let quiet; function say(text) { const f = $('#feedback'); f.textContent = text; clearTimeout(quiet); quiet = setTimeout(() => { f.textContent = '' }, 1800) }
// In a scene the controls leave after a while, never from under the pointer, and later than that on the first visit.
let idle, seen = 0; function wake(wait = seen++ < 4 ? 7000 : 3600) { root.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (poster || shown() || !$('#tray').hidden) return; if (fingers.size) return wake(1500); if (document.querySelector('#tools:hover, #bar:hover, #top :focus-visible, #bar :focus-visible')) return wake(1500); root.classList.add('idle') }, wait) }
function hideUI(hide) { bare = hide; root.classList.toggle('bare', hide); $('#show').hidden = !hide; if (hide) $('#desk').classList.add('solo'); else fill(); layout(); (hide ? $('#show') : $('#hide')).focus({ preventScroll: true }) }
function closeTray() { const t = $('#tray'), was = !t.hidden; t.hidden = true; $('#browse').setAttribute('aria-expanded', false); return was }
async function copy(text, done) { try { await navigator.clipboard.writeText(text); say(done); sound.hit('key', .5) } catch { say('Copying is blocked here') } }
$('#brand').innerHTML = mark; $('#status span').innerHTML = emblem
for (const [id, text, ...names] of [['sound', 'Turn sound on (M)', ['speaker'], ['mute', 'off'], ['waves', 'on']], ['play', 'Pause (Space)', ['pause', 'on'], ['play', 'off']], ['cam', 'Camera home (R)', ['home']], ['mesh', 'Show the mesh (X)', ['mesh']], ['sheet', 'Show the original sheet (P)', ['sheet']], ['share', 'Copy a link to this page', ['link']], ['full', 'Enter fullscreen', ['full']], ['hide', 'Hide controls (H)', ['hide']], ['prev', 'Previous (←)', ['prev']], ['next', 'Next (→)', ['next']], ['info', 'Show the notes (I)', ['info']]]) { $('#' + id).innerHTML = icon(...names); label($('#' + id), text) }
$('#browse').insertAdjacentHTML('afterbegin', icon(['scenes'])); label($('#browse'), 'All twelve worlds')
$('#sound').onclick = () => setSound(!sound.on); $('#play').onclick = () => setPlaying(!playing)
$('#cam').onclick = () => { active?.home(); sound.hit('key', .3, .9) }; $('#mesh').onclick = () => setMesh(!meshOn); $('#sheet').onclick = () => setPoster(!poster)
$('#share').onclick = () => copy((LINK || location.href.split('#')[0]) + '#' + (stop?.slug || ''), 'Link copied')
$('#full').onclick = async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await root.requestFullscreen() } catch { say('Fullscreen is not available here') } }
document.addEventListener('fullscreenchange', () => label($('#full'), document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'))
$('#hide').onclick = () => hideUI(true); $('#show').onclick = () => hideUI(false); $('#prev').onclick = () => { closeTray(); open(current - 1) }; $('#next').onclick = () => { closeTray(); open(current + 1) }
$('#browse').onclick = () => { if (!closeTray()) { $('#tray').hidden = false; $('#browse').setAttribute('aria-expanded', true); $('.pick[aria-current=true]')?.scrollIntoView({ block: 'nearest' }) } }
const info = () => { closeTray(); if (poster) sheetNotes = !sheetNotes; else worldNotes = !worldNotes; fill() }; $('#info').onclick = info
$('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; fill(); sound.hit('key', .3, 1.2) } }
$('#notes').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.copy) copy(b.dataset.copy, `${b.dataset.copy} copied`); else if (b.dataset.from) copy($('#' + b.dataset.from).textContent, 'Prompt copied') }
$('#tray').innerHTML = STOPS.map((s, i) => `<button class="pick" data-i="${i}">${thumb(i)}${PAGES[s.slug].title}</button>`).join('')
$('#tray').onclick = e => { const b = e.target.closest('.pick'); if (b) { closeTray(); open(+b.dataset.i) } }
if (touch) $('#hint').textContent = 'Drag to look, pinch to zoom, tap for sound'; $('#retry').onclick = () => location.reload()
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, up = k === 'ArrowUp', down = k === 'ArrowDown'; wake()
  if (e.target === line && (k === 'ArrowLeft' || k === 'ArrowRight')) seek(pos % LOOP + (k === 'ArrowRight' ? 1 : -1))
  else if (k === 'ArrowRight') { closeTray(); open(current + 1) } else if (k === 'ArrowLeft') { closeTray(); open(current - 1) }
  else if (up || down) { if ($('#notes').contains(e.target)) return; if (!poster) active?.steer(up ? 1 : -1); else if (shown()) turn(down ? 1 : -1) }
  else if (k === ' ' && !e.target.closest?.('button, a')) setPlaying(!playing); else if (k === 'm' || k === 'M') return setSound(!sound.on); else if (k === 'h' || k === 'H') hideUI(!bare); else if (k === 'x' || k === 'X') setMesh(!meshOn); else if (k === 'p' || k === 'P') setPoster(!poster); else if (k === 'r' || k === 'R') active?.home(); else if (k === 'i' || k === 'I') info()
  else if (k === 'Escape') { if (closeTray()) return $('#browse').focus(); if (bare) return hideUI(false); if (shown()) { info(); return } if (poster) return setPoster(false); active?.home(); return } else return
  e.preventDefault(); firstSound()
})
addEventListener('pointerdown', () => wake()); addEventListener('focusin', () => wake()); addEventListener('resize', () => { if (!stage) return; for (const p of glass) p.radius = undefined; size(); if (stop) fill(); layout(true) })
addEventListener('hashchange', () => { const i = stopAt(location.hash); if (i >= 0) open(i) })
document.addEventListener('visibilitychange', () => { if (!sound.ctx) return; if (document.hidden) sound.ctx.suspend(); else if (playing) sound.ctx.resume().then(() => { if (sound.sources) sound.cue(pos) }) })

try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; film = new Film(renderer); stage = new Stage(renderer); press = new Press(renderer); size(); setPlaying(playing); wake(); sound.preload()
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics context was lost.') })
  // The posters are set in these faces, so they have to be here before anything is printed.
  const image = new Image(); image.src = 'img/atlas.jpg'; await Promise.all([...['"Inter Tight"', '"Geist Mono"', '"Kode Mono"'].map(f => document.fonts.load(`500 20px ${f}`)), document.fonts.load('500 20px "Zen Kaku"', '株式'), image.decode().catch(() => {})])
  atlas = new THREE.Texture(image); atlas.colorSpace = THREE.NoColorSpace; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.needsUpdate = image.width > 0
  requestAnimationFrame(frame); const i = stopAt(location.hash); await open(i < 0 ? 0 : i)
} catch (e) { console.error(e); fail(renderer ? 'This page could not start.' : 'This page needs WebGL 2, which is off or missing in this browser.') }
window.mejalism = { get pos() { return pos }, set pos(v) { pos = v; was = v % LOOP; if (sound.sources) sound.cue(v) }, get current() { return current }, get busy() { return busy }, get step() { return step }, set step(v) { step = v; size() }, get active() { return active }, get rect() { return rect }, get playing() { return playing }, get poster() { return poster }, get here() { return here }, set lap(v) { lap = v }, built, sound, press, open, raise, shared }
