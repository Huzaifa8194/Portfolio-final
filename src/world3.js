// World 3. Neon ink. You are already on the bike, and it is already going too fast.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, ss, mix, clamp } from './kit.js'

const LEN = 980
const X = s => 52 * Math.sin(s / 150) + 20 * Math.sin(s / 63) * ss(60, 200, s), Y = s => 34 + 7 * Math.sin(s / 110) + (s > LEN - 80 ? 9 * Math.pow((s - LEN + 80) / 80, 2) : 0)
const at = (s, side = 0, up = 0, o = new THREE.Vector3()) => { const e = 1, dx = X(s + e) - X(s - e), dz = -2 * e, l = Math.hypot(dx, dz); return o.set(X(s) - dz / l * side, Y(s) + up, -s + dx / l * side) }
const head = s => Math.atan2(-(X(s + 2) - X(s - 2)), 4)
const curv = s => (head(s + 9) - head(s - 9)) / 18
function ribbon(a, b, pts, mat, n = 420) { // pts: [side, up] profile
  const pos = [], uv = [], idx = [], v = new THREE.Vector3(), m = pts.length
  for (let i = 0; i <= n; i++) { const s = mix(a, b, i / n); pts.forEach(q => { at(s, q[0], q[1], v); pos.push(v.x, v.y, v.z); uv.push(q[0], s) }) }
  for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const p = i * m + k; idx.push(p, p + 1, p + m, p + 1, p + m + 1, p + m) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.frustumCulled = false; return o
}
const neon = (txt, c, vert, bg = '#0a0620') => { const a = [...txt], S = 150; return canvasTex(vert ? S + 40 : S * a.length * .98 + 60, vert ? S * a.length + 50 : S + 50, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = c; g.lineWidth = 9; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = c; g.font = `${S * .78}px "Reggae One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; vert ? a.forEach((k, i) => g.fillText(k, w / 2, 25 + S * (i + .5))) : g.fillText(txt, w / 2, h / 2 + 6) }) }

export function world3() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(75, 1.6, .03, 4000), r = rng(5); scene.add(cam)
  const lt = new THREE.Vector3(-.5, .75, .55), M = o => ink({ light: lt, ...o })
  scene.add(ribbon(-30, LEN, [[-7.4, 0], [7.4, 0]], M({ pat: 7, color: '#2a1c5c', color2: '#ff2f7e', color3: '#27e0ea', side: 2 })))
  scene.add(ribbon(-30, LEN, [[-7.4, -2.4], [-7.4, .95], [-7.0, .95], [-7.0, 0]], M({ color: '#5a3aa8', side: 2 })), ribbon(-30, LEN, [[7.0, 0], [7.0, .95], [7.4, .95], [7.4, -2.4]], M({ color: '#5a3aa8', side: 2 })))
  scene.add(ribbon(-30, LEN, [[-6.98, .55], [-6.98, .75]], M({ color: '#ff2f7e', glow: 1, side: 2 })), ribbon(-30, LEN, [[6.98, .55], [6.98, .75]], M({ color: '#27e0ea', glow: 1, side: 2 })))
  // the city
  const T = [], pal = ['#3b2a9a', '#5a2f9c', '#26367f', '#7a2a86', '#204a86'], v = new THREE.Vector3()
  for (let s = -20; s < 1500; s += 13) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const w = 13 + r() * 13, d = 13 + r() * 10, h = 60 + r() * (70 + k * 65); const S = Math.min(s, LEN + 40); at(S, sd * (20 + w / 2 + k * 30 + r() * 12), 0, v); if (s > LEN - 30) { v.z = -s; if (Math.abs(v.x - X(LEN)) < 70) continue } T.push({ p: [v.x, h / 2 - 40, v.z], s: [w, h, d], r: [0, head(S), 0], c: pal[(r() * 5) | 0] }) }
  scene.add(instances(BOX, M({ pat: 1, color: '#ffffff', color2: '#0d0830', color3: '#ffd98a', cell: [2.1, 3], lit: .34, glow: .55 }), T))
  const words = [['電光', '#27e0ea'], ['ラーメン', '#ff2f7e'], ['深夜', '#ffd23a'], ['スピード', '#27e0ea'], ['次号', '#ff5a3a'], ['夢', '#ff2f7e'], ['インク', '#ffd23a'], ['続く', '#8dff6a']]
  for (let i = 0; i < 44; i++) { const [t, c] = words[i % words.length], s = 30 + i * 21, vert = i % 3 !== 2, x = neon(t, c, vert), H = vert ? 13 : 5, m = new THREE.Mesh(new THREE.PlaneGeometry(H * x.image.width / x.image.height, H), M({ pat: 4, map: x, glow: .5, side: 2 })); const sd = i % 2 ? 1 : -1; at(s, sd * (12.5 + (i % 4)), 6 + r() * 12, m.position); m.rotation.y = head(s) + sd * -.35; scene.add(m) }
  // gantries you duck under
  for (const [s, t, c] of [[120, 'UPLOAD THE APP', '#27e0ea'], [330, 'ASKS YOU FIRST', '#ff2f7e'], [420, 'CAUGHT IN THE ACT', '#ff5a3a'], [700, 'THE EXACT FIX', '#8dff6a'], [810, 'この先 ページ無し', '#ffd23a']]) { const x = neon(t, c, false), g = new THREE.Group(); at(s, 0, 0, g.position); g.rotation.y = head(s); const m = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5 * x.image.height / x.image.width), M({ pat: 4, map: x, glow: .5 })); m.position.set(0, 6.6, .3); add(g, m, box(15.6, .5, .5, M({ color: '#6a4ac8' }), 0, 7.7, 0), box(.5, 8, .5, M({ color: '#6a4ac8' }), -7.7, 4, 0), box(.5, 8, .5, M({ color: '#6a4ac8' }), 7.7, 4, 0)); scene.add(g) }
  // tunnel
  const TA = 455, TB = 640; scene.add(ribbon(TA, TB, [[-7.6, 0], [-7.6, 5.2], [-5, 7.4], [5, 7.4], [7.6, 5.2], [7.6, 0]], M({ color: '#4a2a90', side: 2 }), 120))
  const ribs = [], tubes = []; for (let s = TA; s <= TB; s += 9) { const h = head(s), q = (sd, up, sx, sy, c, l) => { at(s, sd, up, v); (l ? tubes : ribs).push({ p: [v.x, v.y, v.z], s: [sx, sy, l ? .5 : .9], r: [0, h, 0], c }) }; q(-7.3, 2.6, .5, 5.2, '#8a5ae0'); q(7.3, 2.6, .5, 5.2, '#8a5ae0'); q(0, 7.1, 10, .5, '#8a5ae0'); const c = (s / 9 | 0) % 2 ? '#27e0ea' : '#ff2f7e'; q(-6.9, 3.2, .14, 3.6, c, 1); q(6.9, 3.2, .14, 3.6, c, 1); q(0, 6.75, 7, .16, c, 1) }
  scene.add(instances(BOX, M({}), ribs), instances(BOX, M({ glow: 1 }), tubes))
  const dist = track([[0, 0], [.08, 45], [.5, 520], [.8, LEN - 60], [.875, LEN], [1, LEN + 95]]), lane = track([[0, 0], [.1, 0], [.17, 2.4], [.25, -2.4], [.33, 2.2], [.42, 0], [.5, -2.2], [.6, 2.2], [.69, -1.2], [.78, 0], [1, 0]]), fov = track([[0, 70], [.2, 88], [.42, 92], [.55, 104], [.68, 90], [.84, 100], [.92, 82], [1, 76]])
  // traffic, slower than you
  const cars = []; for (let i = 0; i < 30; i++) { const g = new THREE.Group(), c = ['#ff5a3a', '#27a0ea', '#ffd23a', '#e8e0ff'][i % 4], b = M({ color: c }), k = M({ color: '#1a1040' }), tl = M({ color: '#ff2338', glow: 1.1 }); const tall = i % 5 === 3; add(g, rbox(2, tall ? 2.6 : .75, tall ? 7 : 4.5, .22, b, 0, tall ? 1.7 : .72, 0), tall ? box(1.8, .2, 7.05, k, 0, .5, 0) : rbox(1.6, .62, 2.3, .2, k, 0, 1.25, -.1), box(tall ? .2 : 1.7, .16, .1, tl, tall ? -.8 : 0, .82, tall ? 3.52 : 2.27)); if (tall) g.add(box(.2, .16, .1, tl, .8, .82, 3.52)); for (const x of [-.95, .95]) for (const z of [-1.4, 1.4]) { const w = cyl(.36, .36, .26, k, x, .36, z); w.rotation.z = Math.PI / 2; g.add(w) } scene.add(g); const s0 = 70 + i * 27, sp = .24; let u = 0; while (u < 1 && dist(u)[0] < s0 / (1 - sp)) u += .004; const me = lane(u)[0], free = [-4.7, 0, 4.7].filter(l => Math.abs(l - me) > 3.1); cars.push({ g, s0, lane: free[i % free.length], sp }) }
  // the bike
  const bike = new THREE.Group(); scene.add(bike)
  const red = M({ color: '#ff3527', id: 2.6 }), dk = M({ color: '#241a4a', id: 2.7 }), mt = M({ color: '#cfd2ff', id: 2.8 }), gl = ink({ pat: 4, raw: 1, map: canvasTex(256, 128, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#1a0c4a'); l.addColorStop(1, '#ff2f7e'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#110b2f'; for (let i = 0; i < 9; i++) g.fillRect(i * 30, h - 30 - (i * 47) % 60, 24, 128); g.fillStyle = '#ffcf0a'; g.fillRect(84, 84, 12, 8); g.fillRect(120, 84, 12, 8) }) })
  const gauge = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#0a0620'; g.fillRect(0, 0, w, h); g.strokeStyle = '#27e0ea'; g.lineWidth = 16; g.beginPath(); g.arc(150, 150, 96, 2.5, 6.6); g.stroke(); g.strokeStyle = '#ff2f7e'; g.beginPath(); g.arc(150, 150, 96, 5.6, 6.6); g.stroke(); g.fillStyle = '#fff'; g.font = '110px "Reggae One"'; g.textAlign = 'center'; g.fillText('24', 150, 188); g.font = '34px "Reggae One"'; g.fillStyle = '#ffd23a'; g.fillText('コマ/秒', 385, 90); g.fillStyle = '#27e0ea'; for (let i = 0; i < 9; i++) g.fillRect(290 + i * 22, 200 - i * 9, 14, 16 + i * 9) })
  const tank = rbox(.34, .26, .62, .12, red, 0, -.62, -.36); tank.rotation.x = .1; const nose = rbox(.46, .2, .4, .09, red, 0, -.36, -1.12); nose.rotation.x = -.34
  const dash = new THREE.Mesh(new THREE.PlaneGeometry(.26, .13), ink({ pat: 4, map: gauge, raw: 1 })); dash.position.z = .037
  const pod = rbox(.29, .15, .07, .025, dk, 0, -.278, -.945); pod.rotation.x = -.62; pod.add(dash)
  add(bike, tank, rbox(.1, .03, .5, .012, mt, 0, -.485, -.36), nose, pod, rbox(.2, .055, .07, .02, dk, 0, -.392, -.745), cyl(.045, .045, .05, mt, 0, -.47, -.18), rbox(.2, .07, .1, .02, dk, 0, -.4, -.78))
  for (const s of [-1, 1]) { const bar = cyl(.0145, .0145, .48, mt, s * .23, -.385, -.72); bar.rotation.set(0, s * .22, Math.PI / 2 + s * .1); const grip = cyl(.024, .024, .16, dk, s * .4, -.37, -.67); grip.rotation.copy(bar.rotation); const end = cyl(.03, .03, .03, red, s * .49, -.362, -.65); end.rotation.copy(bar.rotation); const lev = cyl(.007, .007, .2, mt, s * .39, -.36, -.745); lev.rotation.copy(bar.rotation); const st = cyl(.01, .01, .17, dk, s * .34, -.29, -.79); st.rotation.z = -s * .5; const mir = rbox(.15, .085, .03, .02, red, s * .4, -.2, -.8); mir.rotation.y = s * -.2; const mg = box(.125, .06, .005, gl, s * .4, -.2, -.783); mg.rotation.y = s * -.2; const fl = rbox(.05, .14, .4, .02, red, s * .24, -.42, -1.0); fl.rotation.set(-.2, s * -.2, 0); add(bike, bar, grip, end, lev, st, mir, mg, fl) }
  const jp = { font: 'Reggae One', size: 260, fill: '#27e0ea', fill2: '#ff2f7e', out: '#fff' }
  const s1 = sticker(sfxTex('ブオオオオ', jp), 6), s2 = sticker(sfxTex('ギャアアン', { ...jp, fill: '#ffd23a', fill2: '#ff3527', seed: 8 }), 4.4); at(150, -5.5, 6, s1.position); at(705, 3.8, 5.6, s2.position); s1.rotation.y = head(150) + .4; s2.rotation.y = head(705) - .35; scene.add(s1, s2)
  const R = hand(1), L = hand(-1); bike.add(R, L)
  const g0 = [.4, -.334, -.605, .34, .16, .08, ...P.grip], jump = track([[.85, 0, 0], [.9, .28, .1], [1, .55, .5]]), e = new THREE.Vector3()
  const w = {
    scene, cam, style: styleMaterial(3), hands: [R, L], fx: { speed: 0, lines: 0, focus: [.5, .5] }, hue: '#ff2f7e',
    cap: { bg: '#130a35', fg: '#ffffff', line: '#27e0ea', drop: '#ff2f7e' },
    captions: [
      [0.13, 0.27, 'tl', 'AppSiege. Three agents test a mobile app, so I made up a delivery app to test: HotBite.'],
      [0.33, 0.47, 'br', 'Now I am the delivery rider.'],
      [0.54, 0.67, 'tl', 'Eight steps, from upload to the exact fix. And it asks a human before the risky one.'],
      [0.75, 0.85, 'br', 'The sign says: no pages ahead.'],
    ], rig: {}, handsFree: true,
    update(u, t, tick, rig, vel) {
      const s = dist(u)[0], ln = lane(u)[0], dl = (lane(Math.min(1, u + .004))[0] - lane(Math.max(0, u - .004))[0]) / .008, S = Math.min(s, LEN), air = Math.max(0, s - LEN)
      at(S, ln, 0, e); const h0 = head(S); if (air) { e.x += -Math.sin(h0) * air; e.z -= Math.cos(h0) * air; e.y += air * .34 - air * air * .0016 }
      const lean = clamp(curv(S) * 26 - dl * .012, -.62, .62) * (air ? Math.max(0, 1 - air / 30) : 1), j = jump(u)
      const pitch = air ? .3 - air * .0022 : Math.atan2(Y(S + 3) - Y(S - 3), 6)
      bike.position.set(e.x, e.y + 1.28, e.z); bike.rotation.set(pitch * .9 + j[1] * -.25, h0, lean, 'YXZ'); bike.translateX(-Math.sin(lean) * .0)
      const buzz = (rig.still ? 0 : 1) * (.0016 + .003 * Math.min(1, vel)); bike.position.y += Math.sin(t * 61) * buzz; bike.translateY(-j[0] * .5); bike.translateZ(-j[0] * .3)
      cam.position.set(e.x, e.y + 1.28, e.z); cam.rotation.set(pitch - .07, h0 - curv(S) * 5, lean * .62, 'YXZ'); cam.translateY(.02); cam.fov = fov(u)[0]
      rig.step = 0; rig.engine = u > 0 && u < .875 ? 1 : 0; rig.wind = .55 + .5 * ss(.4, .55, u) * (1 - ss(.65, .7, u)); if (air) rig.wind = .15
      const a = g0.slice(), b = g0.slice(); if (j[0] > .01) { for (let i = 6; i < 10; i++) { a[i] = mix(a[i], .15, j[0] * 1.7); b[i] = mix(b[i], .15, j[0] * 1.7) } a[1] += j[0] * .4; b[1] += j[0] * .34; a[3] += j[0] * 1.2; b[3] += j[0] * 1.2 }
      a[3] += Math.sin(tick * .7) * .01; w.kR = a; w.kL = b; tank.position.y = -.62
      cars.forEach(c => { const p = c.s0 + s * c.sp + t * 3 % 1 * 0; const q = p; c.g.visible = q < LEN - 6; if (c.g.visible) { at(q, c.lane, 0, c.g.position); c.g.rotation.y = head(q) } })
      s1.pop(u, .1, .13, .2, tick, .08); s2.pop(u, .615, .64, .72, tick, -.06)
      const tun = ss(TA, TA + 25, s) * (1 - ss(TB - 20, TB + 10, s)); w.fx.speed = .45 + .5 * tun; w.fx.lines = Math.max(.35 * ss(.05, .15, u) * (1 - ss(.83, .88, u)), tun * .75, 0); w.fx.focus = [.5 + clamp(curv(S) * -9, -.18, .18), .56]
      w.fx.split = 0; w.fx.skew = lean * 90
    },
    events: [[.17, .2, 'pass'], [.33, .2, 'pass'], [.45, .5, 'tunnel'], [.64, .5, 'tunnel'], [.875, .85, 'jump']],
  }
  return w
}
