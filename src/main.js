import * as THREE from 'three'
import { Press, compMaterial, shardMesh } from './print.js'
import { ss, mix, clamp, canvasTex } from './kit.js'
import { CHAPTERS } from './story.js'
import { TR } from './transitions.js'
import { reader } from './reader.js'
import * as sound from './sound.js'

const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches
const Q = new URLSearchParams(location.search), solo = Q.get('solo'), tryTr = Q.get('tr'), CH = solo ? solo.split(',').map(s => CHAPTERS.find(c => c.id === s)) : CHAPTERS, N = CH.length, UNIT = 1.7
// lay the chapters end to end; a handover overlaps the end of one and the start of the next
const SEG = [], TRS = [], TYPES = { none: 0, smash: 1, letters: 2, krackle: 3 }; Object.keys(TR).forEach((n, i) => { TYPES[n] = 10 + i })
{ let s = 1; if (tryTr) CH[0] = { ...CH[0], out: { type: tryTr, dur: .6, lead: .15, next: .25 } }; CH.forEach((c, i) => { SEG.push([s, s + c.len]); const o = i < N - 1 ? c.out : { type: 'none', dur: 0, lead: 0, next: 0 }, a = s + c.len - o.lead; TRS.push({ type: TYPES[o.type] ?? 0, a, b: a + o.dur }); s = a + o.next }) }
const LAST = SEG[N - 1][1], END = LAST + 1.3, JUMPS = [0, ...SEG.map((g, i) => Math.max(g[0] + .02, i ? TRS[i - 1].b + .02 : 0)), END]

const canvas = $('#c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false })
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false
const press = new Press(renderer), comp = compMaterial(), cu = comp.uniforms, joins = {}
let W, H, asp, px, q = 1, rts = [], stills = [], shards, shScene = new THREE.Scene(), worlds = Array(N).fill(null), book, letters, capsOn = true
let target = 0, T = 0, vel = 0, tick = -1, trauma = 0, dip = 0, dipV = 0, inv = 0, stepN = 0, look = [0, 0], ptr = [0, 0], lag = [0, 0], lastRot = [0, 0], split = 0, skew = 0, save = false
let filled = [], turn = 0
// each transition is compiled in the background; until one is ready its handover is a plain cut
function join(type) {
  if (type < 10 || joins[type]) return joins[type]?.wait
  const j = joins[type] = { mat: compMaterial(Object.keys(TR)[type - 10], cu), ready: false }, sc = new THREE.Scene(), m = new THREE.Mesh(press.quad.geometry, j.mat); m.frustumCulled = false; sc.add(m)
  renderer.setRenderTarget(null); return j.wait = renderer.compileAsync(sc, press.cam).then(async () => { await breathe(); const v = press.target(8, 8); press.blit(j.mat, v); v.dispose(); j.ready = true }).catch(e => console.error(e))
}
const noise = (t, s) => Math.sin(t * 13.1 + s * 7) * .5 + Math.sin(t * 21.7 + s * 3.1) * .3 + Math.sin(t * 34.3 + s * 11) * .2

function resize() {
  W = innerWidth; H = innerHeight; asp = W / H; const d = Math.min(devicePixelRatio || 1, W < 800 ? 1.75 : 1.5) * q
  renderer.setPixelRatio(d); renderer.setSize(W, H, false); const w = Math.round(W * d), h = Math.round(H * d); px = Math.max(.62, Math.min(W, H * 1.4) / 1150) * d
  press.size(w, h, px); rts.forEach(r => r.dispose()); rts = [0, 1, 2].map(() => press.target(w, h)); if (!stills.length || Math.abs(asp / stills.asp - 1) > .04) { stills.forEach(r => r.dispose()); stills = CH.map(() => press.target(Math.ceil(w / q / 2.6), Math.ceil(h / q / 2.6))); stills.asp = asp; renderer.setClearColor('#efe7d3', 1); stills.forEach(r => { renderer.setRenderTarget(r); renderer.clear() }); renderer.setRenderTarget(null); filled = CH.map(() => false) }
  cu.uRes.value.set(w, h); cu.uPx.value = px
  for (const m of [book.cover, ...book.panels.map(p => p.material)]) { m.uniforms.uRes.value.set(w, h); m.uniforms.uTexAsp.value = asp }
  book.cover.uniforms.uTex.value = rts[0].texture; book.panels.forEach((p, i) => { p.material.uniforms.uTex.value = i === book.panels.length - 1 ? rts[(N - 1) % 2].texture : stills[Math.min(i, N - 1)].texture })
  document.body.style.setProperty('--m', 18 * px / d + 'px')
}
function readScroll() { target = clamp(scrollY / (H * UNIT), 0, END) }
const go = (t, snap) => { scrollTo({ top: t * H * UNIT, behavior: 'instant' }); readScroll(); if (snap) { T = target; seedEvents() } }

function kick(p, kind) { if (kind !== 'foot') trauma = Math.min(1, trauma + p); if (kind === 'land') dipV -= 3.4; if (kind === 'punch') dipV -= .8; if (!still && (kind === 'punch' || kind === 'smash')) inv = 2; sound.hit(kind) }
let prevU = CH.map(() => 0); const seedEvents = () => { prevU = SEG.map(s => clamp((T - s[0]) / (s[1] - s[0]))) }

function rig(w, i, t, dt, live) {
  const u = clamp((T - SEG[i][0]) / (SEG[i][1] - SEG[i][0])); const r = w.rig; r.still = still
  return pose(w, u, t, live, i)
}
function pose(w, u, t, live, i) {
  const r = w.rig, cam = w.cam, amp = still ? 0 : 1; cam.aspect = asp; w.update(u, t, tick, r, vel)
  if (asp < 1) cam.fov = Math.min(118, cam.fov * 1.14)
  if (live) {
    // footfalls, from distance covered
    const n = Math.floor(r.stride || 0); if (r.step > .35 && n !== stepN) { trauma = Math.min(1, trauma + .1); dipV -= .55 * r.step; sound.hit('foot') } stepN = n
    const ph = (r.stride || 0) * Math.PI, st = (r.step || 0) * amp, ab = Math.abs(Math.sin(ph))
    cam.translateY(st * (Math.pow(ab, .7) * .13 - .07) + dip * .22 * amp + Math.sin(t * 1.3) * .006 * amp); cam.translateX(Math.sin(ph) * .055 * st)
    const s = trauma * trauma * amp, wi = (r.wind || 0) * (.35 + vel * .65) * amp
    cam.rotateZ(Math.sin(ph) * .022 * st + noise(t, 1) * .085 * s + noise(t * .8, 4) * .011 * wi)
    cam.rotateX(-(1 - ab) * .02 * st + dip * .24 * amp + noise(t, 2) * .06 * s + noise(t * .9, 5) * .009 * wi + look[1] * .1 - vel * .012 * amp)
    cam.rotateY(noise(t, 3) * .06 * s + noise(t * .85, 6) * .009 * wi - look[0] * .14 + Math.cos(ph) * .008 * st)
    cam.translateX(noise(t, 7) * .05 * s); cam.fov = Math.min(122, cam.fov + (vel * 9 + s * 5) * amp)
  }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
  // the hands are drawn on twos and trail the head a little
  const sq = clamp(asp / 1.45, .52, 1.06), H2 = w.handsFree ? 1 : sq
  if (w._tick !== tick || w._u === undefined || Math.abs(u - w._u) > .012) { w._tick = tick; w._u = u; w.hands[0].set(w.kR, H2); w.hands[1].set(w.kL, H2); if (!w.handsFree && live) for (const h of w.hands) { h.position.x += lag[0]; h.position.y += lag[1] } }
  w.scene.updateMatrixWorld(); w.rope?.(); return u
}

let last = 0, slow = .016, frames = 0, calm = 0, top = 1, dropped = 0, jam = 0
function frame(now) {
  requestAnimationFrame(frame); const t = now / 1000, dt = Math.min(.05, t - last || .016); last = t
  // keep it smooth: drop print resolution before dropping frames, and take it back when there is room. Loading hiccups don't count.
  jam = dt > .045 ? jam + 1 : 0; if (jam && jam < 12) frames -= frames > 20 ? 4 : 0
  else if (++frames > 60 && document.visibilityState === 'visible') {
    slow = slow * .96 + dt * .04
    if (slow > .025 && q > .6) { top = q -= .12; slow = .016; frames = 0; resize() } else if (slow < .0185 && q < Math.min(1, top + (now - dropped > 45000 ? .12 : 0)) - .01) { if (++calm > 150) { q = Math.min(1, q + .12); calm = 0; slow = .016; frames = 0; resize() } } else calm = 0
    if (!frames && q === top) dropped = now
  }
  step(t, dt) // after any resize, which clears the canvas
}
function step(t, dt) {
  let p0 = T, nT = T + (target - T) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(target - nT) < 1e-4) nT = target
  // a chapter that isn't there yet: a reader who is close waits at the edge of it, a reader who jumped is taken straight to where they asked to go
  let miss = needs(nT).find(i => !worlds[i]) ?? needs(T).find(i => !worlds[i])
  if (miss !== undefined) { const far = Math.abs(target - T) > 1.6 || T === 0, goal = needs(target).find(i => !worlds[i]); if (far && goal === undefined) { nT = T = p0 = target; seedEvents(); miss = undefined } else { want = far ? goal : miss; nT = needs(T).every(i => worlds[i]) ? T : 0 } }
  document.body.classList.toggle('wait', miss !== undefined); T = nT
  vel += (clamp(Math.abs(T - p0) / dt / 1.1) - vel) * (1 - Math.exp(-dt * 8)); trauma = Math.max(0, trauma - dt * 1.55)
  dipV += (-dip * 130 - dipV * 13) * dt; dip += dipV * dt * 3; look[0] += (ptr[0] - look[0]) * dt * 5; look[1] += (ptr[1] - look[1]) * dt * 5
  const nt = Math.floor(t * 12), newTick = nt !== tick; tick = nt; if (newTick && inv > 0) inv--
  press.t = t; press.tick = tick % 64
  const us = SEG.map(s => clamp((T - s[0]) / (s[1] - s[0])))
  us.forEach((u, i) => { if (worlds[i]) for (const [e, p, k] of worlds[i].events) if ((prevU[i] < e) !== (u < e)) kick(u >= e ? p : p * .5, k) }); prevU = us
  // who is on the page
  let A = -1, B = -1, type = 0, P = 0
  if (T < 1 || T >= LAST) A = -2
  else { let i = 0; while (i < N - 1 && T >= TRS[i].b) i++; const x = TRS[i]; if (i < N - 1 && T >= x.a && x.type) { type = x.type; P = (T - x.a) / (x.b - x.a); A = i; B = i + 1 } else A = i < N - 1 && T >= x.a ? i + 1 : i }
  if (type >= 10 && !joins[type]?.ready) { join(type); if (P > .5) A = B; B = -1; type = 0; P = 0 }
  const main = type && P > .45 ? B : A, bk = A === -2
  const wk = bk ? (T < 1 ? 'cover' : 'end') : CH[main].id; if (document.body.dataset.w !== wk) { document.body.dataset.w = wk; const c = bk ? null : worlds[main].cap; for (const [k, d] of [['bg', '#ffcf0a'], ['fg', '#110b1f'], ['line', '#110b1f'], ['drop', '#110b1f']]) document.body.style.setProperty('--cap-' + k, c?.[k] || d) }
  const pr = (i, u) => { if (u === undefined) rig(worlds[i], i, t, dt, i === main); else pose(worlds[i], u, t, false, i); press.print(worlds[i], u === undefined ? rts[i % 2] : stills[i]) }
  if (bk) {
    book.cam.aspect = asp; book.cam.updateProjectionMatrix(); book.cam.rotation.set(look[1] * .03, -look[0] * .04, 0)
    if (T < 1) { const d = T; pose(worlds[0], mix(.375 + Math.sin(t * .5) * .012, 0, ss(.5, .93, d)), t, false, 0); press.print(worlds[0], rts[0]); book.open(d, t, asp, tick) } else {
      const d = (T - LAST) / (END - LAST); if (d < .32) pr(N - 1); else { const n = filled.findIndex((f, i) => !f && worlds[i]), k = n >= 0 ? n : (turn = (turn + 1) % N); if ((newTick || n >= 0) && worlds[k]) { pr(k, (CH[k].still ?? .5) + Math.sin(t * .35 + k) * .02); filled[k] = true } } book.close(d, t, asp, tick) }
    press.print(book, rts[2])
  } else { pr(A); if (type) pr(B) }
  const fxw = bk ? book : worlds[main]; const fx = fxw.fx
  split = bk || type ? 0 : fx.split || 0; skew += ((fx.skew || 0) - skew) * .15
  cu.uFrame.value = 18 * (bk ? 0 : Math.min(ss(1, 1.12, T), 1 - ss(LAST - .05, LAST, T))); cu.uSkew.value = bk ? 0 : skew
  cu.uSplit.value = split; if (split) { cu.uSplitAng.value = asp < 1 ? 1.5 : fx.ang; cu.uSZ.value.set(...fx.sz, 1); const o = fx.so.map((v, i) => { const m = .5 - .5 / fx.sz[i >> 1]; return clamp(v, -m, m) }); cu.uSO1.value.set(o[0], o[1], o[2], o[3]); cu.uSO2.value.set(o[4], o[5], 0, 0) }
  // the smash draws the outgoing page as torn pieces over the incoming one
  const a = bk ? 2 : type === 1 ? B % 2 : A % 2; cu.tA.value = rts[a].texture; cu.tB.value = type > 1 ? rts[B % 2].texture : null; cu.uType.value = type === 1 ? 0 : type; cu.uP.value = P; cu.uC.value.set(.5, type === 2 ? .52 : .5); cu.uInvert.value = inv > 0 ? 1 : 0; cu.uTick.value = tick
  press.blit(type >= 10 ? joins[type].mat : comp, null)
  if (type === 1) { const s = shards.material.uniforms; s.tA.value = rts[A % 2].texture; s.uP.value = P; s.uAsp.value = asp; s.uPx.value = px; renderer.clearDepth(); renderer.render(shScene, press.cam) }
  if (save) { save = false; canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'gutter-run-my-page.png'; a.click() }) }
  const r = bk ? {} : worlds[main].rig; sound.update(r.wind || 0, r.engine || 0, vel)
  ui()
}

// ---------------------------------------------------------------- page furniture
const caps = []; let navs = []
const capped = {}
function addCaps(i) { if (capped[i]) return; capped[i] = 1; const [a, b] = SEG[i]; for (const [u0, u1, c, h] of worlds[i].captions || []) { const p = document.createElement('p'); p.className = 'cap ' + c; p.innerHTML = `<span>${h}</span>`; $('#caps').append(p); caps.push([mix(a, b, u0), mix(a, b, u1), p]) } }
function buildUI() {
  caps.push([0, .42, $('#intro')]); const strip = $('#strip'), list = $('#toc ol'), names = ['Cover', ...CH.map(c => c.name), 'Your page']
  names.forEach((n, i) => { const b = document.createElement('button'); b.innerHTML = `<i>${i}</i><span>${n}</span>`; b.setAttribute('aria-label', n); b.onclick = () => go(JUMPS[i], true); strip.append(b); navs.push(b); const l = document.createElement('li'), k = document.createElement('button'); k.innerHTML = `<b>${n}</b>${CH[i - 1]?.about ? `<span>${CH[i - 1].about}</span>` : ''}`; k.onclick = () => { $('#toc').close(); go(JUMPS[i], true) }; l.append(k); list.append(l) })
  $('#menu').onclick = () => $('#toc').showModal(); $('#toc').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close() }
  $('#snd').onclick = e => { const o = sound.toggle(); e.currentTarget.setAttribute('aria-pressed', o); e.currentTarget.querySelector('b').textContent = o ? 'on' : 'off' }
  $('#again').onclick = () => go(0, true); $('#clear').onclick = () => { book.draw.blank(); inked = false }; $('#save').onclick = () => { save = true }
  document.querySelectorAll('#inks button').forEach(b => b.onclick = () => { col = b.dataset.c; document.querySelectorAll('#inks button').forEach(x => x.setAttribute('aria-pressed', x === b)) })
  // the last panel is a real drawing surface
  const d = $('#draw'), ray = new THREE.Raycaster(), v = new THREE.Vector2(); let lastP = null
  const at = e => { v.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(v, book.cam); const h = ray.intersectObject(book.draw.mesh)[0]; return h ? [h.uv.x * book.draw.canvas.width, (1 - h.uv.y) * book.draw.canvas.height] : null }
  const dab = e => { const p = at(e), g = book.draw.ctx; if (p && lastP) { const l = Math.hypot(p[0] - lastP[0], p[1] - lastP[1]), w = mix(26, 9, clamp(l / 90)); lastP.w = mix(lastP.w ?? w, w, .3); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = lastP.w; g.beginPath(); g.moveTo(...lastP); g.lineTo(...p); g.stroke(); p.w = lastP.w; book.draw.tex.needsUpdate = true; inked = true } lastP = p }
  d.onpointerdown = e => { d.setPointerCapture(e.pointerId); lastP = null; dab(e); if (lastP) { lastP[0] += .1; dab(e) } }; d.onpointermove = e => { if (e.buttons) dab(e) }; d.onpointerup = () => { lastP = null }
}
let col = '#110b1f', inked = false; const pv = new THREE.Vector3()
function ui() {
  for (const c of caps) { const on = T >= c[0] && T < c[1]; if (c[3] !== on) { c[3] = on; c[2].classList.toggle('on', on) } }
  let k = 0; JUMPS.forEach((j, i) => { if (T >= j - .2) k = i }); if (ui.k !== k) { ui.k = k; navs.forEach((b, i) => i === k ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')) }
  { const c = CH[k - 1], o = c?.plate && T > SEG[k - 1][0] + .3 && T < SEG[k - 1][1] - .15 ? c : null; if (ui.p !== o) { ui.p = o; const a = $('#plate'); a.classList.toggle('on', !!o); if (o) { a.href = o.plate[1]; a.querySelector('b').textContent = o.plate[0]; a.querySelector('span').textContent = o.plate[2] } } }
  const end = T > END - .35; if (ui.e !== end) { ui.e = end; document.body.classList.toggle('end', end) } 
  if (end) { const b = book.draw.mesh.box; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) { pv.set(c[0], c[1], 0).applyMatrix4(book.draw.mesh.matrixWorld).project(book.cam); const x = (pv.x + 1) / 2 * W, y = (1 - pv.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } const d = $('#draw'); d.style.cssText = `left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px`; d.classList.toggle('inked', inked) }
}

// which chapters are on screen at T
function needs(t) { if (t < 1) return [0]; if (t >= LAST) return [N - 1]; const o = []; for (let i = 0; i < N; i++) { const a = i ? TRS[i - 1].a : 1, b = i < N - 1 ? TRS[i].b : LAST; if (t >= a && t < b) o.push(i) } return o }
// a gap for the page to move in; while the reader is scrolling, work waits, unless they are waiting for it
const breathe = async () => { const t = performance.now(); do await new Promise(r => setTimeout(r, 16)); while (vel > .03 && worlds[want] && performance.now() - t < 700) }
// build a chapter and pull one proof of it, so nothing compiles mid-fall
let want = 0; const busy = {}, times = []
function ink1(i) { return busy[i] ||= (async () => { const t0 = performance.now(), make = await CH[i].load(); await breathe(); const t1 = performance.now(), w = make(), t2 = performance.now(); w.fx ||= {}; w.fx = { speed: 0, lines: 0, focus: [.5, .5], ...w.fx }; w.rig ||= {}; w.events ||= []; w.captions ||= CH[i].captions; w.cam.aspect = asp; pose(w, CH[i].still ?? .5, 0, false, i); await press.compile(w, stills[i]).catch(() => {}); await press.warm(w, breathe); const t3 = performance.now(); press.print(w, stills[i]); times.push([CH[i].id, t1 - t0, t2 - t1, t3 - t2, performance.now() - t3].map(v => v.toFixed ? Math.round(v) : v)); filled[i] = true; worlds[i] = w; if (i) join(TRS[i - 1].type); join(TRS[i].type); prevU[i] = clamp((T - SEG[i][0]) / (SEG[i][1] - SEG[i][0])); addCaps(i) })() }
// Only the pages around the reader are kept: three ahead (two on a phone), two behind, and the first for the cover. The rest are put away
// and inked again when they come near. Two are inked at a time, the ones met next first. Close to the end, every page is pulled once for the last spread.
const chapterAt = t => Math.max(0, SEG.findLastIndex(g => t >= g[0])), AHEAD = innerWidth < 800 ? 2 : 3
function nearest() {
  if (!worlds[want] && !busy[want]) return want
  const k = chapterAt(target); for (const i of [k, k + 1, k + 2, k + 3, k - 1]) if (i >= 0 && i < N && i <= k + AHEAD && !worlds[i] && !busy[i]) return i
  return k >= N - 2 && !Object.keys(busy).some(i => busy[i] && !worlds[i]) ? filled.findIndex((f, i) => !f && !worlds[i] && !busy[i]) : -1
}
function putAway() {
  const k = chapterAt(target), now = needs(T)
  worlds.forEach((w, i) => {
    if (!w || !i || i === want || now.includes(i) || (i >= k - 2 && i <= k + AHEAD)) return
    const drop = m => { for (const u of Object.values(m.uniforms || {})) for (const v of [u.value].flat()) if (v?.isTexture && !v.isRenderTargetTexture) { v.dispose(); if (v.image?.getContext) v.image.width = v.image.height = 0 } m.dispose() }
    w.scene.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) [o.material].flat().forEach(drop) }); drop(w.style); worlds[i] = null; busy[i] = null
  })
}
async function fill() { for (;;) { let i = -1; try { putAway(); i = nearest() } catch (e) { console.error(e) } if (i >= 0) await ink1(i).catch(e => { console.error('chapter ' + CH[i].id, e); return new Promise(r => setTimeout(r, 4000)).then(() => { busy[i] = null }) }); await new Promise(r => setTimeout(r, i < 0 ? 250 : 60)) } }
const fillRest = () => { fill(); fill() }

async function start() {
  const kana = 'ドダゴシュッキラーメン本酒場カオケ薬喫茶電気銭湯漫画光深夜スピ次号夢インク続くブギャア最終回まで左車線漏れこの先ページ無しコマ秒？'
  await Promise.race([Promise.all([document.fonts.load('40px "Bangers"', 'ABC'), document.fonts.load('40px "Dela Gothic One"', 'GUTTER RUN1'), document.fonts.load('40px "Reggae One"', kana), document.fonts.load('700 20px "Comic Neue"')]), new Promise(r => setTimeout(r, 6000))]).catch(() => {})
  book = reader(N); shards = shardMesh(); shScene.add(shards)
  // the doorway: r = way through, g = white edge, b = ink
  letters = canvasTex(2048, 1024, (g, w, h) => {
    const pass = (c, lw) => { g.globalCompositeOperation = 'lighter'; g.save(); g.translate(w / 2, h / 2 + 10); g.transform(1, -.05, -.14, 1, 0, 0); g.font = '680px "Reggae One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = c; if (lw) { g.lineWidth = lw; g.strokeText('ドン', 0, 0) } g.fillText('ドン', 0, 0); g.restore() }
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); pass('#00f', 120); pass('#0f0', 62); pass('#f00', 0)
    // aim at the thickest stroke
    const d = g.getImageData(0, 0, w, h).data; let best = 0, bx = w / 2, by = h / 2; for (let y = 200; y < h - 200; y += 8) for (let x = 400; x < w - 400; x += 8) { let r = 0; while (r < 140) { const s = r + 8; if ([[s, 0], [-s, 0], [0, s], [0, -s], [s * .7, s * .7], [-s * .7, s * .7], [s * .7, -s * .7], [-s * .7, -s * .7]].every(o => d[((y + (o[1] | 0)) * w + x + (o[0] | 0)) * 4] > 200)) r = s; else break } if (r > best) { best = r; bx = x; by = y } } cu.uLC.value.set(bx / w, 1 - by / h)
  }); cu.tL.value = letters
  buildUI(); document.body.style.height = `calc(${END * UNIT * 100}vh + 100vh)`; resize(); readScroll()
  const startT = tryTr ? TRS[0].a + .01 : Q.get('u') ? mix(...SEG[0], +Q.get('u')) : Q.get('t') ? +Q.get('t') : target
  for (const i of needs(startT)) await ink1(i)
  if (tryTr) await join(TRS[0].type)
  T = target; seedEvents()
  await ink1(0); if (Q.get('t') || Q.get('u')) for (const i of needs(startT)) await ink1(i)
  addEventListener('resize', () => { const k = T; resize(); go(k, true) }); addEventListener('scroll', readScroll, { passive: true })
  if (!still) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr = [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2] } }, { passive: true })
  if (startT !== target) go(startT, true)
  window.__run = { go, step, SEG, CH, JUMPS, END, TRS, sheet: u => go(tryTr ? mix(TRS[0].a, TRS[0].b, u) : mix(...SEG[0], u), true), get ready() { return nearest() < 0 && CH.every((c, i) => !busy[i] || worlds[i]) }, get settled() { return needs(target).every(i => worlds[i]) && Math.abs(T - target) < .01 }, get T() { return T }, get q() { return q }, times, info: renderer.info, worlds, press }
  step(performance.now() / 1000, .016); document.body.classList.add('ready'); requestAnimationFrame(frame); fillRest()
}
start().catch(e => { console.error(e); document.body.classList.add('failed') })
