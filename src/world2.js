// World 2. Black and white. A sprint down a back street into somebody else's fight.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, ss, mix, clamp } from './kit.js'

function rival() {
  const g = new THREE.Group(), blk = ink({ color: '#16161a' }), mid = ink({ color: '#8f8f96' }), wht = ink({ color: '#ffffff', flat: 1 }), skin = ink({ color: '#f4f4f4' }), scarf = ink({ color: '#d8d8d8', side: THREE.DoubleSide })
  const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 18), m)
  // torso and long coat
  const body = new THREE.Group(); g.add(body)
  const chest = rbox(.5, .56, .28, .11, blk, 0, 1.28, 0); body.add(chest, rbox(.38, .3, .24, .09, blk, 0, .98, 0)); body.add(rbox(.1, .5, .02, .008, mid, 0, 1.24, .14))
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(.24, 1, 5, 1, true), ink({ color: '#1b1b20', side: THREE.DoubleSide })); t.position.set(s * .15, .62, -.14); t.rotation.set(.32, .3 * s, s * .14); t.scale.z = .35; body.add(t) }
  body.add(rbox(.42, .06, .27, .02, mid, 0, .9, 0))
  // head
  const head = new THREE.Group(); head.position.set(0, 1.72, .04); body.add(head)
  const f = new THREE.Mesh(new THREE.SphereGeometry(.13, 26, 20), skin); f.scale.set(.88, 1.08, .95); const jaw = new THREE.Mesh(new THREE.ConeGeometry(.093, .15, 18), skin); jaw.rotation.x = Math.PI; jaw.position.set(0, -.11, .028); head.add(f, jaw)
  const hair = ink({ color: '#101014' }), r = rng(8)
  const cap0 = new THREE.Mesh(new THREE.SphereGeometry(.142, 22, 16, 0, 7, 0, 1.45), hair); cap0.position.set(0, .015, -.02); cap0.rotation.x = -.3; head.add(cap0)
  for (let i = 0; i < 34; i++) { const a = r() * Math.PI * 2, e = r() * 1.15, len = .15 + r() * .19, c = new THREE.Mesh(new THREE.ConeGeometry(.036 + r() * .018, len, 5), hair), d = new THREE.Vector3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a) * .9 - .25).normalize(); c.position.copy(d).multiplyScalar(.12 + len * .32); c.position.y += .02; c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.add(new THREE.Vector3(0, .25, -.35)).normalize()); head.add(c) }
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.024, .1, 4), hair); c.position.set(-.085 + i * .034, .09, .108 - Math.abs(i - 2.5) * .012); c.rotation.set(2.85, 0, (i - 2.5) * .1); head.add(c) }
  // the face is drawn, not modelled
  const face = canvasTex(1024, 1024, (g) => { g.clearRect(0, 0, 1024, 1024); g.lineCap = g.lineJoin = 'round'; for (const s of [-1, 1]) { g.save(); g.translate(512 + s * 205, 470); g.scale(s, 1); g.rotate(-.16)
    g.beginPath(); g.moveTo(-120, 34); g.quadraticCurveTo(-30, -44, 150, -58); g.quadraticCurveTo(120, 52, 10, 66); g.quadraticCurveTo(-70, 66, -120, 34); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip(); g.fillStyle = '#0b0912'; g.beginPath(); g.ellipse(22, 4, 44, 58, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(4, -14, 15, 0, 7); g.fill(); g.restore()
    g.strokeStyle = g.fillStyle = '#0b0912'; g.lineWidth = 26; g.beginPath(); g.moveTo(-128, 36); g.quadraticCurveTo(-30, -52, 176, -72); g.stroke(); g.lineWidth = 9; g.beginPath(); g.moveTo(130, -20); g.quadraticCurveTo(110, 58, 10, 70); g.stroke(); g.beginPath(); g.moveTo(-150, -40); g.quadraticCurveTo(0, -140, 200, -170); g.lineTo(196, -136); g.quadraticCurveTo(20, -96, -138, -6); g.fill(); g.restore() }
    g.strokeStyle = g.fillStyle = '#0b0912'; g.lineWidth = 11; g.beginPath(); g.moveTo(520, 610); g.lineTo(486, 676); g.lineTo(516, 684); g.stroke(); g.lineWidth = 15; g.beginPath(); g.moveTo(420, 806); g.quadraticCurveTo(510, 778, 622, 790); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(480, 846); g.lineTo(548, 842); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(730 + i * 26, 640 + i * 3); g.lineTo(700 + i * 26, 700 + i * 3); g.stroke() } })
  const fm = new THREE.Mesh(new THREE.SphereGeometry(.1335, 30, 20, Math.PI * .5 - .95, 1.9, .92, 1.42), ink({ pat: 4, map: face })); fm.scale.copy(f.scale); head.add(fm)
  // scarf that always blows
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.13, .055, 10, 22), scarf); ring.rotation.x = 1.45; ring.position.set(0, 1.55, .02); body.add(ring)
  const tails = [0, 1].map(i => { const t = new THREE.Mesh(new THREE.PlaneGeometry(.19, 1.6, 1, 18), scarf); t.position.set(i ? .1 : -.06, 1.52, -.1); body.add(t); return t })
  // limbs
  const leg = (s, a, b) => { const h = new THREE.Group(); h.position.set(s * .12, .9, 0); h.rotation.x = a; const t = cap(.088, .32, blk); t.position.y = -.2; const k = new THREE.Group(); k.position.y = -.42; k.rotation.x = b; const c = cap(.07, .3, blk); c.position.y = -.2; const f = rbox(.12, .1, .28, .04, mid, 0, -.42, .05); k.add(c, f); h.add(t, k); body.add(h); return [h, k] }
  const legs = [leg(-1, -.7, 1.0), leg(1, .5, .5)]
  const hm = { glove: ink({ color: '#ffffff' }), pad: blk, cuff: mid, sleeve: blk, stripe: wht }
  const fist = hand(1, hm), guard = hand(-1, hm); fist.pose(P.fist); guard.pose(P.fist); g.add(fist, guard)
  return { g, body, head, fist, guard, legs, tails, flap(tick, v) { tails.forEach((t, i) => { const p = t.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const k = (j / 2 | 0) / 18, x = (j % 2 - .5) * .19 * (1 + k * .5); p.setXYZ(j, x + Math.sin(tick * .8 + k * 6 + i) * .15 * k + (i ? .25 : -.2) * k, mix(-.1, .35, v) * k + Math.sin(tick * .9 + k * 7 + i * 2) * .14 * k, -k * 1.5) } p.needsUpdate = true; t.geometry.computeVertexNormals() }) } }
}

const kana = (s, inv, w = 150) => canvasTex(w, 170 * s.length + 40, (g, W, H) => { g.fillStyle = inv ? '#0b0912' : '#fff'; g.fillRect(0, 0, W, H); g.strokeStyle = inv ? '#fff' : '#0b0912'; g.lineWidth = 10; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = inv ? '#fff' : '#0b0912'; g.font = '118px "Reggae One"'; g.textAlign = 'center'; g.textBaseline = 'middle';[...s].forEach((c, i) => g.fillText(c, W / 2, 105 + i * 170)) })

// SEAL Lab: a longer run in front of the fight. U is the chapter's own clock, u the clock the fight was drawn on.
const D = 110, RUN = [.06, .6], warp = (U => U < RUN[0] ? U / RUN[0] * .11 : U < RUN[1] ? .11 + (U - RUN[0]) / (RUN[1] - RUN[0]) * .25 : .36 + (U - RUN[1]) / (1 - RUN[1]) * .64)
const back = u => u < .11 ? u / .11 * RUN[0] : u < .36 ? RUN[0] + (u - .11) / .25 * (RUN[1] - RUN[0]) : RUN[1] + (u - .36) / .64 * (1 - RUN[1])
const slide = U => -D * clamp((U - RUN[0]) / (RUN[1] - RUN[0]))
// a paper banner across the street that comes apart when you run through it
function banner(text, sub, z) {
  const tex = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#0b0912'; g.lineWidth = 20; g.strokeRect(18, 18, w - 36, h - 36); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '300px "Bangers"'; g.fillText(text, w / 2, h * .43); g.font = '78px "Bangers"'; g.letterSpacing = '6px'; g.fillText(sub, w / 2, h * .82) })
  const X = 9, Y = 5, r = rng(z * 7 | 0), P0 = [], uv = [], C = [], W = 8.2, H = 4.1, pts = []
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const e = i % X && j % Y ? .32 : 0; pts.push([(i + (r() - .5) * e * 2) / X, (j + (r() - .5) * e * 2) / Y]) }
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = pts[j * (X + 1) + i], b = pts[j * (X + 1) + i + 1], c = pts[(j + 1) * (X + 1) + i + 1], d = pts[(j + 1) * (X + 1) + i], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], q = [r() - .5, r() - .5, r()]; for (const v of [a, b, c, a, c, d]) { P0.push([(v[0] - m[0]) * W, (v[1] - m[1]) * H]); uv.push(...v); C.push([(m[0] - .5) * W, m[1] * H + .15, ...q]) } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P0.length * 3), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P0.length * 3).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const m = new THREE.Mesh(geo, ink({ pat: 4, map: tex, side: THREE.DoubleSide, flat: 1 })); m.frustumCulled = false; m.position.z = z
  const e = new THREE.Euler(), v = new THREE.Vector3(), p = geo.attributes.position; let was = -1
  m.burst = (z0, tick) => { const k = clamp((z + 1.3 - z0) / 11), near = z0 < z + 60 && k < 1; m.visible = near; if (!near || (k === was && k > 0)) return; was = k; const f = k * 11; for (let i = 0; i < P0.length; i++) { const c = C[i]; e.set(c[2] * f * 1.4, c[3] * f * 1.2, c[2] * f); v.set(P0[i][0], P0[i][1], 0).applyEuler(e); const o = Math.max(.15, 1 - Math.hypot(c[0], c[1] - 1.5) / 5); p.setXYZ(i, c[0] * (1 + f * .16) + v.x + c[2] * f * .3, c[1] + v.y + f * (c[3] * .3 + .05) - f * f * .012, v.z - f * (1.05 + o * .5 + c[4] * .35) + (k ? 0 : Math.sin(tick * .7 + c[0]) * .05)) } p.needsUpdate = true }
  return m
}

export function world2() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 3000), r = rng(23); scene.add(cam)
  scene.add(box(9, .3, 620, ink({ pat: 8, color: '#f4f4f4', color2: '#33333a' }), 0, -.15, -240), box(400, .3, 700, ink({ color: '#cfcfd4' }), 0, -.3, -260))
  const wall = [], rf = [], ac = [], low = []; const signs = ['ラーメン', '本', '酒場', 'カラオケ', '薬', '喫茶', '電気', '銭湯', '漫画']
  const roofG = new THREE.CylinderGeometry(.72, .72, 1, 3); roofG.rotateX(Math.PI / 2); roofG.rotateZ(0)
  for (const s of [-1, 1]) for (let z = 10; z > -330;) {
    const d = 6 + r() * 5, h = 5.5 + r() * 7.5, w = 8 + r() * 4, x = s * (4.7 + w / 2 + r() * .5), g = ['#ffffff', '#b9b9c0', '#e8e8ee', '#77777f', '#3a3a42'][(r() * 5) | 0]
    wall.push({ p: [x, h / 2, z - d / 2], s: [w, h, d], c: g }); if (r() > .4) rf.push({ p: [x, h + 1.0, z - d / 2], s: [w * .82, 2.6, d + .8], c: '#33333a' }); else rf.push({ p: [x, h + .2, z - d / 2], s: [w * .82, .01, d], c: '#fff' })
    const e = s * 4.55; ac.push({ p: [e, 2.9 + r(), z - 1.6], s: [.5, .7, .95], c: '#fff' }, { p: [e - s * .3, 2.75, z - d * .55], s: [1.5, .12, d * .7], c: '#55555d' })
    low.push({ p: [e, .5, z - d * .3], s: [.5, 1, 1.2], c: '#9a9aa2' }); if (r() > .5) low.push({ p: [e - s * .1, .95, z - d * .75], s: [.7, 1.9, 1.05], c: r() > .5 ? '#111' : '#fff' })
    if (r() > .25) { const t = kana(signs[(r() * signs.length) | 0], r() > .5), H = t.image.height / 170 * 1.05, m = new THREE.Mesh(new THREE.BoxGeometry(t.image.width / 170 * 1.05, H, .2), ink({ pat: 4, map: t })); m.position.set(s * 3.75, 3.6 + r() * 1.2 + H / 2, z - d * (.2 + r() * .6)); scene.add(m) }
    z -= d + .25
  }
  scene.add(instances(BOX, ink({ pat: 1, color: '#ffffff', color2: '#26262c', color3: '#ffffff', cell: [1.5, 1.9], lit: .25 }), wall), instances(roofG, ink({}), rf), instances(BOX, ink({}), ac), instances(BOX, ink({}), low))
  // poles and wires: the most drawn thing in manga
  const pole = ink({ color: '#3c3c44' }), wire = ink({ color: '#000000' })
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const z = 4 - i * 22 - (s > 0 ? 9 : 0), x = s * 4.1; scene.add(cyl(.13, .17, 10, pole, x, 5, z), box(2.2, .14, .14, pole, x - s * .3, 9, z), box(1.7, .12, .12, pole, x - s * .2, 8.2, z), cyl(.32, .32, .95, pole, x + .1, 7.3, z + .3)); for (let k = 0; k < 4; k++) { const X = x - s * .3 + (k - 1.5) * .6, pts = []; for (let q = 0; q <= 8; q++) { const f = q / 8; pts.push(new THREE.Vector3(X, 9.1 - (k % 2) * .8 - Math.sin(f * Math.PI) * 1.1, z - f * 22)) } scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .022, 4), wire)) } const c = []; for (let q = 0; q <= 8; q++) { const f = q / 8; c.push(new THREE.Vector3(mix(x, -s * 4.4, f), 8.3 - Math.sin(f * Math.PI) * .9 - f * 1.5, z - f * 5)) } scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 16, .024, 4), wire)) }
  // mountain and tower at the end of the street
  { const m = new THREE.Mesh(new THREE.ConeGeometry(190, 120, 9), ink({ color: '#ffffff' })); m.position.set(-40, 35, -640); const k = new THREE.Mesh(new THREE.ConeGeometry(60, 38, 9), ink({ color: '#dddddd' })); k.position.set(-40, 76, -639); scene.add(m, k) }
  // torn paper in the air
  const bits = []; for (let i = 0; i < 260; i++) bits.push({ p: [(r() - .5) * 9, r() * 6, 4 - r() * 190], s: [.05 + r() * .12, .05 + r() * .12, .008], r: [r() * 6, r() * 6, r() * 6], c: r() > .4 ? '#fff' : '#111' })
  const conf = instances(BOX, ink({}), bits); scene.add(conf)
  // fifteen features, painted on the road, with a flag on the kerb for each
  const Z0 = -13, GAP = 8.4, lay = i => Z0 - i * GAP, flagM = ink({ color: '#16161a' })
  for (let i = 0; i < 15; i++) {
    const n = i === 14 ? '15+' : String(i + 1), t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#0b0912'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '430px "Bangers"'; g.fillText(n, w / 2, h * .5) })
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 5.4), ink({ pat: 4, map: t, flat: 1 })); m.rotation.x = -Math.PI / 2; m.position.set(0, .012, lay(i)); scene.add(m)
    const f = canvasTex(256, 384, (g, w, h) => { g.fillStyle = i % 2 ? '#fff' : '#0b0912'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = i % 2 ? '#0b0912' : '#fff'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '170px "Bangers"'; g.fillText(n, w / 2, h * .42); g.font = '58px "Bangers"'; g.fillText('SHIPPED', w / 2, h * .8) })
    const s = i % 2 ? 1 : -1, F = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.65), ink({ pat: 4, map: f, side: THREE.DoubleSide, flat: 1 })); F.position.set(s * 2.95, 2.3, lay(i) + .05); scene.add(F, box(.07, 3.4, .07, flagM, s * 3.52, 1.7, lay(i)))
  }
  // things in the way
  const hurdles = [['BUG', -32], ['MERGE CONFLICT', -66], ['WORKS ON MY MACHINE', -112]]
  for (const [txt, z] of hurdles) { const t = canvasTex(1024, 200, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#0b0912'; for (let i = -1; i < 14; i++) { for (const y of [0, h - 34]) { g.beginPath(); g.moveTo(i * 80, y); g.lineTo(i * 80 + 40, y); g.lineTo(i * 80 + 74, y + 34); g.lineTo(i * 80 + 34, y + 34); g.fill() } } g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${txt.length > 12 ? 100 : 122}px "Bangers"`; g.letterSpacing = '5px'; g.fillText(txt, w / 2, h / 2 + 4) }), b = new THREE.Mesh(new THREE.BoxGeometry(3.6, .7, .12), ink({ pat: 4, map: t, flat: 1 })); b.position.set(0, .68, z); scene.add(b); for (const x of [-1.5, 1.5]) for (const q of [-.3, .3]) { const l = box(.09, 1.15, .09, flagM, x, .52, z + q * .8); l.rotation.x = -q * .9; scene.add(l) } }
  const banners = [banner('5', 'FEATURES SHIPPED', -51), banner('10', 'FEATURES SHIPPED', -93), banner('15+', 'FEATURES SHIPPED', -135.5)]; scene.add(...banners)
  const V = rival(); scene.add(V.g)
  const jp = { font: 'Reggae One', fill: '#ffffff', fill2: '#0b0912', slant: -.16, depth: 14, size: 260 }
  const s1 = sticker(sfxTex('ダダダダ', { ...jp, fill: '#0b0912', out: '#fff' }), 1.9), s2 = sticker(sfxTex('ゴゴゴゴ', { ...jp, seed: 12 }), 3.4), s3 = sticker(sfxTex('シュッ', { ...jp, fill: '#fff', seed: 6 }), .5), s4 = sticker(sfxTex('ドキッ', { ...jp, seed: 16 }), .32)
  s1.position.set(-1.9, 3.3, -58); s2.position.set(1.9, 4.3, -47 - D); scene.add(s1, s2); s3.position.set(-.36, .27, -1.1); cam.add(s3, s4); s4.position.set(.5, .3, -1.2)
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const path = track([
    [0, 0, 6.5, 4, -.5, 0, .1, 88], [.045, 0, .82, 2, -.62, 0, -.05, 80], [.075, 0, .9, 1.4, -.35, 0, 0, 72], [.11, 0, 1.62, .4, -.02, 0, 0, 74], [.36, 0, 1.66, -37, .0, 0, 0, 90],
    [.42, .05, 1.6, -43, .02, 0, .02, 80], [.475, .1, 1.6, -44.6, .02, 0, .04, 72], [.515, .46, 1.42, -45, .0, .16, -.3, 78], [.56, .5, 1.44, -45.02, .0, .18, -.26, 60], [.68, .47, 1.46, -45.04, .02, .17, -.2, 54], [.75, .22, 1.5, -44.8, .0, .06, .1, 62], [.82, .12, 1.54, -44.7, .03, .0, .12, 66], [.885, .0, 1.62, -46.02, .02, -.02, -.1, 88], [1, .0, 1.62, -46.1, .02, -.02, -.08, 80]])
  const gd = [.2, -.17, -.46, .95, .35, -.75, ...P.fist]
  const hr = track([
    [0, .3, .0, -.55, .8, .1, -.2, ...P.open], [.045, .2, -.2, -.5, -.05, .3, .0, ...P.open], [.075, .2, -.24, -.5, .1, .3, .0, ...P.open], [.11, .27, -.3, -.5, .5, .25, -1.1, ...P.fist], [.4, .24, -.24, -.48, .7, .3, -.9, ...P.fist], [.47, ...gd], [.515, .27, -.2, -.42, 1.0, .5, -.9, ...P.fist],
    [.68, .27, -.2, -.42, 1.0, .5, -.9, ...P.fist], [.78, .34, -.2, -.24, .35, .15, -.9, ...P.fist], [.835, .38, -.24, -.2, .3, .3, -1.1, ...P.fist], [.885, .1, -.03, -.66, .3, .4, -.25, ...P.fist], [1, .09, -.02, -.7, .3, .38, -.22, ...P.fist]])
  const hl = track([
    [0, .3, .04, -.55, .8, .1, -.2, ...P.open], [.045, .22, -.22, -.5, -.05, .3, .0, ...P.open], [.11, .27, -.3, -.5, .5, .25, -1.1, ...P.fist], [.4, .24, -.24, -.48, .7, .3, -.9, ...P.fist], [.47, .19, -.14, -.52, 1.0, .35, -.75, ...P.fist], [.515, .1, -.2, -.5, 1.0, .5, -.6, ...P.fist],
    [.68, .1, -.2, -.5, 1.0, .5, -.6, ...P.fist], [.8, .16, -.12, -.6, .8, .2, -.3, ...P.open], [.885, .28, -.27, -.36, .7, .3, -.9, ...P.fist], [1, .28, -.27, -.36, .7, .3, -.9, ...P.fist]])
  // rival: z, crouch, lean, fist x,y,z (his space, facing you), fist grow
  const rv = track([[0, -62, 0, 0, .3, 1.15, .2, 1.5], [.36, -60, 0, 0, .3, 1.1, .2, 1.5], [.40, -58, .3, .3, .42, 1.1, -.2, 1.6], [.47, -48.2, .2, .55, .4, 1.35, .1, 2.0], [.512, -46.7, .1, .34, .12, 1.27, 1.16, 1.9], [.56, -46.65, .1, .32, .14, 1.27, 1.2, 1.9], [.70, -46.65, .1, .3, .16, 1.26, 1.14, 1.9], [.77, -46.9, .05, .1, .25, 1.4, .5, 1.8], [.84, -47.0, .02, -.02, .3, 1.36, .4, 1.6], [.885, -46.95, 0, -.25, .34, 1.3, .3, 1.6], [1, -47.15, 0, -.5, .4, 1.3, .2, 1.6]])
  const hp = new THREE.Vector3(), at = z => { let a = RUN[0], b = RUN[1]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (path(warp(m))[2] + slide(m) > z) a = m; else b = m } return a }
  const w = {
    scene, cam, style: styleMaterial(2), hands: [R, L], fx: { speed: 0, lines: 0, focus: [.5, .5] }, hue: '#ffffff',
    cap: { bg: '#ffffff' },
    captions: [
      [.065, .155, 'tr', '2024. SEAL Lab. Web development intern.'],
      [.185, .285, 'tl', 'Every number on this road is a feature I shipped.'],
      [.33, .43, 'tr', 'Build it. Test it. Ship it. Keep running.'],
      [.47, .56, 'tl', 'Fifteen. And I am not slowing down.'],
      [.6, .67, 'bl', 'Somebody is standing in my road. His name is Deadline.'],
      [back(.57), back(.7), 'tl', 'He is fast. I have had more than fifteen rounds of practice.'],
      [back(.76), back(.86), 'br', 'My turn.'],
    ], rig: {},
    update(U, t, tick, rig) {
      const u = warp(U), off = slide(U)
      const k = path(u); cam.position.set(k[0], k[1], k[2] + off); cam.rotation.set(k[3], k[4], k[5], 'YXZ'); cam.fov = k[6]
      const z = cam.position.z; let hop = 0, reach = 0; for (const h of hurdles) { const d = (z - h[1] - .4) / 5.2; if (Math.abs(d) < 1) hop = Math.max(hop, 1 - d * d) } for (const b of banners) { b.burst(z, tick); const d = z - b.position.z; reach = Math.max(reach, ss(7, 2.2, d) * ss(-3.5, -.5, d)) }
      cam.position.y += hop * .85; cam.rotation.x -= hop * .16; cam.position.x += Math.sin(z * .09) * .7 * ss(.12, .16, u) * (1 - ss(.32, .36, u)); cam.rotation.z += Math.cos(z * .09) * .05 * ss(.12, .16, u) * (1 - ss(.32, .36, u))
      rig.stride = (.4 - Math.min(.4, z)) / 2.5; rig.step = ss(.11, .15, u) * (1 - ss(.36, .43, u)) * 1.25 * (1 - hop); rig.wind = .35 * ss(.15, .3, u) * (1 - ss(.36, .42, u))
      const run = Math.min(1, rig.step), sw = Math.sin(rig.stride * Math.PI), a = hr(u).slice(), b = hl(u).slice()
      a[1] += run * (sw * .13 + .05); a[2] -= run * sw * .17; a[3] += run * sw * .5; a[0] -= run * Math.max(0, sw) * .09; b[1] += run * (-sw * .13 + .05); b[2] += run * sw * .17; b[3] -= run * sw * .5; b[0] -= run * Math.max(0, -sw) * .09
      a[1] += hop * .16; b[1] += hop * .16; a[0] += hop * .06; b[0] += hop * .06; for (const h of [a, b]) { h[0] = mix(h[0], .1, reach); h[1] = mix(h[1], -.02, reach); h[2] = mix(h[2], -.62, reach); h[3] = mix(h[3], .35, reach) }
      w.kR = a; w.kL = b
      const v = rv(u), hit = ss(.872, .885, u); V.g.position.set(u > .5 ? .06 : 0, 0, v[0] - D); V.body.position.y = -v[1] * .4; V.body.rotation.x = v[2]; V.head.rotation.set(-v[2] * .8 - hit * .45, hit * .5, hit * .25)
      V.fist.position.set(-v[3], v[4], v[5]); V.fist.rotation.set(.04, Math.PI, .3); V.fist.scale.setScalar(v[6]); V.guard.position.set(.2, 1.38 - v[1] * .3, .36); V.guard.rotation.set(1.1, Math.PI - .3, 0); V.guard.scale.setScalar(1.5)
      const dash = ss(.38, .42, u) * (1 - ss(.48, .51, u)); V.legs[0][0].rotation.x = mix(-.35, -1.2, dash); V.legs[0][1].rotation.x = mix(.6, 1.4, dash); V.legs[1][0].rotation.x = mix(.35, .9, dash); V.flap(tick, .5 + .5 * dash)
      conf.position.y = Math.sin(t * .4) * .2; conf.rotation.z = Math.sin(t * .23) * .02
      s1.pop(u, .165, .185, .235, tick, .1); s2.pop(u, .28, .32, .41, tick, -.08); s3.pop(u, .505, .52, .6, tick, .15); s4.pop(u, .6, .62, .74, tick, -.1)
      const slow = ss(.545, .57, u) * (1 - ss(.72, .76, u))
      w.fx.lines = Math.max(ss(.15, .3, u) * (1 - ss(.4, .43, u)) * .8, ss(.44, .5, u) * (1 - ss(.52, .56, u)), ss(.78, .87, u) * 1); w.fx.focus = u > .7 ? [.5, .56] : [.5, .52]; w.fx.speed = 0
      w.fx.split = slow; w.fx.ang = 1.42; w.fx.sz = [1.35, 2.7, 1.35];
      if (slow) { cam.updateMatrixWorld(true); V.g.updateMatrixWorld(true); hp.set(0, .0, .1); V.head.localToWorld(hp).project(cam); w.fx.so = [0, -.05, hp.x / 2, hp.y / 2 - .012, .06, .05] } w.fx.skew = -30 * Math.cos(u * 8)
    },
    events: [[back(.045), .85, 'land'], ...hurdles.flatMap(h => [[at(h[1] + 5.4), .12, 'jump'], [at(h[1] - 4.6), .34, 'land']]), ...banners.map(b => [at(b.position.z + .9), .5, 'pass']), [back(.4), .3, 'dash'], [back(.512), .6, 'whiff'], [back(.883), 1, 'punch']],
  }
  return w
}
