// World 4. The space behind the art. Nothing to stand on, and somebody holding a pencil.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, focusArt, ss, mix } from './kit.js'

export function world4() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(41); scene.add(cam)
  const lt = new THREE.Vector3(.7, .55, .5), M = o => ink({ light: lt, ...o })
  const planet = (R, x, y, z, c, rings) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(new THREE.Mesh(new THREE.SphereGeometry(R, 56, 40), M({ pat: 6, color: c[0], color2: c[1], color3: c[2] }))); if (rings) { for (const [a, b, k] of [[1.35, 1.62, c[1]], [1.68, 2.05, c[2]]]) { const m = new THREE.Mesh(new THREE.RingGeometry(R * a, R * b, 90), M({ color: k, side: 2 })); m.rotation.set(1.25, .25, 0); g.add(m) } } scene.add(g); return g }
  const p1 = planet(58, -120, 34, -330, ['#ff7a1f', '#ffcf0a', '#e0245e'], true), p2 = planet(16, 62, -26, -150, ['#19b8c9', '#0a5fa8', '#bdf6ff']), p3 = planet(140, 250, -170, -620, ['#8a2be0', '#ff2f8e', '#3b1a9a'])
  // machinery: gates you drift through
  const gates = [[-46, 0, 0, 9], [-108, 5, 3, 12]].map(([z, x, y, R], i) => {
    const g = new THREE.Group(); g.position.set(x, y, z); const a = M({ pat: 5, color: i ? '#18a9c4' : '#ff8a1f', color2: '#1a0b38', color3: '#ffe14a', cell: [1.1, 1.1] }), b = M({ pat: 5, color: '#e0245e', color2: '#1a0b38', color3: '#7af0ff', cell: [.9, .9] })
    g.add(new THREE.Mesh(new THREE.TorusGeometry(R, R * .13, 10, 48), a)); const n = 14; for (let k = 0; k < n; k++) { const t = k / n * Math.PI * 2, m = rbox(R * .3, R * (k % 2 ? .52 : .34), R * .42, R * .04, k % 2 ? b : a, Math.cos(t) * R * 1.13, Math.sin(t) * R * 1.13, 0); m.rotation.z = t - Math.PI / 2; g.add(m); if (k % 2) { const c = cyl(R * .05, R * .05, R * .5, a, Math.cos(t) * R * 1.5, Math.sin(t) * R * 1.5, 0); c.rotation.z = t - Math.PI / 2; g.add(c) } }
    scene.add(g); return g })
  // rocks and loose panels
  const rk = new THREE.IcosahedronGeometry(1, 1); { const p = rk.attributes.position; for (let i = 0; i < p.count; i++) { const k = .78 + .4 * Math.abs(Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.3 + p.getZ(i) * 4.7)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k) } rk.computeVertexNormals() }
  const L1 = []; for (let i = 0; i < 90; i++) { const a = r() * 6.28, z = 8 - r() * 230, d = (z < -110 ? 30 : 7) + r() * 50, s = .4 + r() * r() * 5; L1.push({ p: [Math.cos(a) * d, Math.sin(a) * d * .7, z], s: [s, s * (.7 + r() * .5), s], r: [r() * 6, r() * 6, r() * 6], c: ['#c44bd8', '#ff8a1f', '#5a3ad0', '#e0245e'][(r() * 4) | 0] }) }
  const rocks = instances(rk, M({}), L1); scene.add(rocks)
  const arts = [
    (g, w, h) => { g.fillStyle = '#ff5a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(w * .6, h * .42, 74, 0, 7); g.fill(); g.fillStyle = '#17102e'; for (let i = 0; i < 9; i++) g.fillRect(i * 60 - 8, h - 70 - ((i * 83) % 150), 50, 400) },
    (g, w, h) => { focusArt(g, w, h, { n: 90 }); g.fillStyle = '#0b0912'; g.font = '190px "Reggae One"'; g.textAlign = 'center'; g.fillText('？', w / 2, h * .64) },
    (g, w, h) => { g.fillStyle = '#190b45'; g.fillRect(0, 0, w, h); g.strokeStyle = '#27e0ea'; g.lineWidth = 9; for (let i = -6; i < 7; i++) { g.beginPath(); g.moveTo(w / 2 + i * 12, h * .45); g.lineTo(w / 2 + i * 120, h); g.stroke() } g.fillStyle = '#ff2f7e'; g.beginPath(); g.arc(w / 2, h * .42, 90, Math.PI, 0); g.fill() },
    (g, w, h) => { g.fillStyle = '#ffcf0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0245e'; for (let y = 0; y < h; y += 20) for (let x = 0; x < w; x += 20) { g.beginPath(); g.arc(x, y, 9 * y / h, 0, 7); g.fill() } g.fillStyle = '#17102e'; g.font = '130px "Bangers"'; g.textAlign = 'center'; g.fillText('OOF', w / 2, h * .58) }]
    .map(f => canvasTex(520, 380, (g, w, h) => { f(g, w, h); g.strokeStyle = '#0b0912'; g.lineWidth = 10; g.strokeRect(26, 26, w - 52, h - 52); g.strokeStyle = '#fbf7ec'; g.lineWidth = 42; g.strokeRect(0, 0, w, h) }))
  const pages = []; for (let i = 0; i < 26; i++) { const s = 1.4 + r() * 3.4, m = new THREE.Mesh(new THREE.PlaneGeometry(s * 1.37, s), ink({ pat: 4, map: arts[i % 4], raw: 1, side: 2 })); const a = r() * 6.28, d = 4.5 + r() * 17; m.position.set(Math.cos(a) * d, Math.sin(a) * d * .75, 2 - i * 6.2); m.rotation.set(r() - .5, (r() - .5) * 1.4, r() * 2 - 1); m.sp = r() - .5; scene.add(m); pages.push(m) }
  // the Editor
  const E = new THREE.Group(); scene.add(E); const S = 230
  const em = { glove: M({ color: '#a066ff' }), pad: M({ pat: 5, color: '#19b8c9', color2: '#160a33', color3: '#ffe14a', cell: [2.4, 2.4] }), cuff: M({ pat: 5, color: '#ff8a1f', color2: '#160a33', color3: '#7af0ff', cell: [4, 4] }), sleeve: M({ pat: 5, color: '#e0245e', color2: '#3b0d4a', color3: '#ffcf0a', cell: [6, 6] }), stripe: M({ color: '#ffcf0a' }) }
  const H = hand(1, em); H.scale.setScalar(S); H.pose([.52, .56, .66, .8, .72, .1]); H.position.set(15, 19, -38); H.rotation.set(-.5, Math.PI - .38, -.2); E.add(H)
  const pen = new THREE.Group(); E.add(pen); const hex = (a, b, l, m, z, n = 6) => { const c = cyl(a, b, l, m, 0, 0, z, n); c.rotation.x = Math.PI / 2; pen.add(c); return c }
  hex(3.1, 3.1, 86, M({ color: '#ffcf0a' }), -45); hex(3.35, 3.35, 9, M({ color: '#cfd8ff' }), 2, 24); for (const z of [-1, 1.6, 4.2]) hex(3.6, 3.6, .9, M({ color: '#8ea0e8' }), z, 24); const er = new THREE.Mesh(new THREE.CapsuleGeometry(3.2, 7, 10, 28), M({ color: '#ff8fa8' })); er.rotation.x = Math.PI / 2; er.position.z = 9; pen.add(er)
  const s1 = sticker(sfxTex('SKRRRTCH', { font: 'Bangers', fill: '#ff9db3', fill2: '#ff2f7e', size: 280 }), 9), s2 = sticker(sfxTex('...hush...', { size: 150, fill: '#fff', fill2: '#7af0ff', grow: 0, depth: 10 }), 3); s1.position.set(-9, 9, -196); s2.position.set(5, 4, -72); scene.add(s1, s2)
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const path = track([[0, 0, 1, 14, .1, 0, .5, 82], [.16, .5, 0, -12, .0, .06, .16, 70], [.32, 1.5, .5, -44, -.04, -.1, -.24, 72], [.46, 3.6, 2.4, -86, .04, .08, .2, 74], [.58, 5, 3, -118, .06, -.03, .06, 72], [.72, 3, 2, -146, .07, .0, -.05, 74], [.84, 2, 2, -158, .02, .0, .04, 80], [1, 2, 2, -156, .0, 0, .0, 76]])
  const ed = track([[.48, 60, 90, -340, 1], [.6, 22, 26, -250, 1], [.74, 7, 7, -205, 1], [.84, -1, 2.6, -183, 1], [.9, -1, 2.2, -176, 1], [1, -1, 2.2, -174, 1]])
  const hr = track([[0, .34, .06, -.62, .9, .1, -.2, ...P.open], [.2, .3, -.2, -.6, .45, .2, -.5, ...P.reach], [.45, .33, -.13, -.62, .6, .1, -.3, ...P.open], [.66, .28, -.22, -.55, .5, .25, -.5, ...P.reach], [.8, .15, -.04, -.62, 1.25, .1, .05, ...P.open], [1, .14, -.02, -.6, 1.35, .1, .05, ...P.open]])
  const hl = track([[0, .36, .0, -.62, .8, .1, -.2, ...P.open], [.25, .33, -.13, -.62, .6, .1, -.3, ...P.open], [.5, .3, -.22, -.56, .4, .2, -.5, ...P.reach], [.68, .3, -.2, -.55, .5, .25, -.5, ...P.reach], [.8, .17, -.07, -.6, 1.25, .1, .05, ...P.open], [1, .15, -.04, -.6, 1.35, .1, .05, ...P.open]])
  const w = {
    scene, cam, style: styleMaterial(4), hands: [R, L], fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0 }, hue: '#8a2be0',
    cap: { bg: '#ffe14a' },
    captions: [
      [0.12, 0.3, 'tl', 'More than thirty products. It gets quiet up here.'],
      [0.38, 0.53, 'br', 'Flows, wireframes, prototypes, design systems, front end. Nothing here weighs anything.'],
      [0.59, 0.73, 'tl', 'Oh no. The Editor has feedback.'],
      [0.77, 0.86, 'br', 'Hands up. Here comes the eraser.'],
    ], rig: {},
    update(u, t, tick, rig) {
      const k = path(u); cam.position.set(k[0], k[1], k[2]); cam.rotation.set(k[3] + Math.sin(t * .31) * .025, k[4] + Math.sin(t * .23) * .03, k[5] + Math.sin(t * .19) * .05, 'YXZ'); cam.position.y += Math.sin(t * .4) * .12; cam.fov = k[6]
      rig.step = 0; rig.wind = 0; const a = hr(u).slice(), b = hl(u).slice(); a[1] += Math.sin(t * .6) * .014; b[1] += Math.sin(t * .52 + 1) * .016; a[3] += Math.sin(t * .4) * .07; b[3] += Math.sin(t * .37 + 2) * .07; for (let i = 6; i < 10; i++) { a[i] += Math.sin(t * .8 + i) * .04; b[i] += Math.sin(t * .7 + i * 1.3) * .04 } w.kR = a; w.kL = b
      gates[0].rotation.z = t * .06 + u * 2; gates[1].rotation.z = -t * .05 - u * 3; p1.rotation.y = t * .03; p2.rotation.y = t * .08; p3.rotation.y = t * .01; rocks.rotation.z = Math.sin(t * .05) * .06
      pages.forEach((m, i) => { m.rotation.z += m.sp * .004; m.rotation.y += m.sp * .003 })
      const e = ed(u), sc = ss(.84, 1, u); E.visible = u > .47; const zz = Math.sin(sc * 7 * Math.PI) * 17 * ss(0, .06, sc), yy = mix(7, -11, sc) * ss(0, .08, sc); E.position.set(e[0] + zz, e[1] + yy, e[2] + Math.sin(t * .5) * .5); { const q = ss(.56, .84, u); E.rotation.set(mix(-.34, -.16, q), mix(.8, .22, q) + zz * .006, 0) }
      s1.pop(u, .85, .875, .95, tick, .12); s1.position.z = -190; s2.pop(u, .24, .27, .42, tick, .05)
      w.fx.sketch = ss(.85, .985, u) ? clampS((u - .85) / .14) : 0; w.fx.lines = ss(.7, .84, u) * (1 - ss(.88, .93, u)) * .55; w.fx.focus = [.5, .5]; w.fx.speed = .15; w.fx.split = 0; w.fx.skew = Math.sin(t * .3) * 14
    },
    events: [[.6, .3, 'loom'], [.72, .4, 'loom'], [.86, .55, 'scrub'], [.9, .4, 'scrub'], [.94, .4, 'scrub']],
  }
  return w
}
const clampS = x => Math.min(1, Math.max(0, x))
