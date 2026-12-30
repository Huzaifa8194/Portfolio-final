// World 1. Four-colour newsprint: a rooftop run, a fall down the avenue, a swing under it.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, ss, mix, clamp } from './kit.js'

export function world1() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .04, 4000), r = rng(11)
  scene.add(cam)
  const TOP = 90
  // the avenue
  const road = box(30, .4, 1400, ink({ pat: 2, color: '#5a4a86', color2: '#e8b9a0', color3: '#fff3d6' }), 0, -.2, -500); scene.add(road)
  scene.add(box(1600, .4, 1600, ink({ color: '#c98f8a' }), 0, -.6, -500))
  // buildings, stepped back like the old skyscrapers
  const pal = ['#2c2a6b', '#d93a4a', '#f0a03c', '#1f8d9c', '#f6dcae', '#3a2f78', '#c4345e', '#e9c46a', '#23215a'], B = [], TW = [], TR = []
  const tower = (x, z, w, d, h, c) => {
    B.push({ p: [x, h / 2, z], s: [w, h, d], c }); let W = w, D = d, Y = h
    const steps = 1 + (r() * 2.4 | 0); for (let i = 0; i < steps; i++) { TR.push({ p: [x, Y + .5, z], s: [W + 1.1, 1, D + 1.1], c: '#fff0cc' }); W *= .72; D *= .72; const H = h * (.1 + r() * .16); B.push({ p: [x, Y + H / 2, z], s: [W, H, D], c }); Y += H }
    if (r() > .45) TW.push([x + (r() - .5) * W * .4, Y, z + (r() - .5) * D * .4]); else TR.push({ p: [x, Y + 9, z], s: [.6, 18, .6], c: '#241a44' })
  }
  for (const side of [-1, 1]) for (let z = -14, i = 0; z > -560; i++) {
    const cross = ((((z + 30) % 70) + 70) % 70); const d = 24 + r() * 8; const w = 24 + r() * 14, h = 46 + r() * 92
    if (Math.abs(cross - 35) < 9) { z -= 9; continue }
    tower(side * (17.5 + w / 2), z - d / 2, w, d, z > -40 ? 58 + r() * 14 : h, pal[(r() * pal.length) | 0]); z -= d + .6
  }
  for (let i = 0; i < 150; i++) { const a = side => side * (70 + r() * 330); tower(a(r() > .5 ? 1 : -1), 60 - r() * 760, 26 + r() * 26, 26 + r() * 26, 40 + r() * 150, pal[(r() * pal.length) | 0]) }
  // the building at the end that carries the billboard
  tower(0, -268, 60, 30, 74, '#23215a')
  scene.add(instances(BOX, ink({ pat: 1, color: '#ffffff', color2: '#160f33', color3: '#ffe9a8', cell: [3.1, 3.9], lit: .16 }), B))
  scene.add(instances(BOX, ink({ color: '#ffffff' }), TR))
  const wood = ink({ color: '#b5563c' }), dark = ink({ color: '#2b1e46' })
  scene.add(instances(new THREE.CylinderGeometry(2.6, 2.6, 5, 14), wood, TW.map(t => ({ p: [t[0], t[1] + 6, t[2]] }))), instances(new THREE.ConeGeometry(3, 2.4, 14), dark, TW.map(t => ({ p: [t[0], t[1] + 9.7, t[2]] }))), instances(BOX, dark, TW.flatMap(t => [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].map(q => ({ p: [t[0] + q[0], t[1] + 1.8, t[2] + q[1]], s: [.35, 3.6, .35] })))))
  // your roof
  const roof = new THREE.Group(); scene.add(roof)
  const brick = ink({ color: '#d2503f', color2: '#a83248' }), cream = ink({ color: '#ffe3b0' }), teal = ink({ color: '#2aa0a4' })
  add(roof, box(26, TOP, 46, ink({ pat: 1, color: '#c4345e', color2: '#1a1238', color3: '#ffe9a8', cell: [3.1, 3.9] }), 0, TOP / 2 - .3, 23.6), box(26, .3, 46, ink({ pat: 3, color: '#e9a36e', color2: '#d4826a', cell: [2.4, 2.4] }), 0, TOP - .15, 23.6))
  add(roof, box(9.4, 1, .8, cream, -8.3, TOP + .5, .9), box(9.4, 1, .8, cream, 8.3, TOP + .5, .9), box(.8, 1, 46, cream, -12.6, TOP + .5, 23.6), box(.8, 1, 46, cream, 12.6, TOP + .5, 23.6), box(9.8, .4, 1.1, brick, -8.3, TOP + 1.1, .9), box(9.8, .4, 1.1, brick, 8.3, TOP + 1.1, .9))
  // vents, a water tank and a washing line
  add(roof, box(3.4, 2.2, 3, teal, -7.6, TOP + 1.1, 8), box(3.8, .3, 3.4, dark, -7.6, TOP + 2.3, 8), box(2.6, 3.4, 4, brick, 8.6, TOP + 1.7, 13), box(1.2, 2.3, .1, dark, 7.9, TOP + 1.2, 10.97))
  for (let i = 0; i < 4; i++) { const v = cyl(.28, .28, 1.5, dark, 4.6 + i * .9, TOP + .7, 5.2); const c = cyl(.5, .5, .25, cream, 4.6 + i * .9, TOP + 1.55, 5.2); add(roof, v, c) }
  add(roof, cyl(2.4, 2.4, 4, wood, 8.6, TOP + 6.4, 5.5), (() => { const m = new THREE.Mesh(new THREE.ConeGeometry(2.9, 2, 18), dark); m.position.set(8.6, TOP + 9.4, 5.5); return m })())
  for (const q of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) roof.add(box(.28, 4.6, .28, dark, 8.6 + q[0], TOP + 2.2, 5.5 + q[1]))
  add(roof, box(.18, 3.6, .18, dark, -11, TOP + 1.8, 4), box(.18, 3.6, .18, dark, -3.6, TOP + 1.8, 13))
  const line = new THREE.Vector3(-11, TOP + 3.4, 4), l2 = new THREE.Vector3(-3.6, TOP + 3.4, 13)
  const wire = cyl(.03, .03, line.distanceTo(l2), dark); wire.position.copy(line).lerp(l2, .5); wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), l2.clone().sub(line).normalize()); roof.add(wire)
  const cloth = []; ['#fff6e4', '#ff2f7e', '#1f8d9c', '#ffcf0a', '#fff6e4'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5, 6, 6), ink({ color: c, side: THREE.DoubleSide })); m.position.copy(line).lerp(l2, .16 + i * .17); m.position.y -= .78; m.rotation.y = -Math.atan2(9, 7.4); roof.add(m); cloth.push(m) })
  // traffic
  const cars = [], cab = [], wh = []; const cc = ['#ffcf0a', '#ffcf0a', '#ffcf0a', '#d93a4a', '#2aa0a4', '#fff6e4']
  for (let i = 0; i < 70; i++) { const lane = [-8, -2.8, 2.8, 8][i % 4], z = -18 - (i / 4 | 0) * 19 - r() * 8, c = cc[(r() * cc.length) | 0]; cars.push({ p: [lane, .85, z], s: [2, .9, 4.8], c }); cab.push({ p: [lane, 1.62, z + .2], s: [1.75, .75, 2.5], c: c === '#ffcf0a' ? '#fff0b0' : '#241a44' }); if (c === '#ffcf0a') cab.push({ p: [lane, 2.15, z + .1], s: [.8, .3, .3], c: '#fff' }); for (const q of [[-1, 1.5], [1, 1.5], [-1, -1.5], [1, -1.5]]) wh.push({ p: [lane + q[0], .42, z + q[1]], s: [.3, .84, .84], c: '#1a1430' }) }
  const traffic = add(new THREE.Group(), instances(BOX, ink({}), cars), instances(BOX, ink({}), cab), instances(BOX, ink({}), wh)); scene.add(traffic)
  // the billboard is a page from the next comic
  const art = canvasTex(1536, 864, (g, w, h) => {
    g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, h); g.lineWidth = 3; g.strokeStyle = '#9fc4ea'; for (let y = 90; y < h; y += 54) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() } g.strokeStyle = '#f0607a'; g.lineWidth = 5; g.beginPath(); g.moveTo(190, 0); g.lineTo(190, h); g.stroke()
    const q = rng(12), pen = (pts, lw) => { g.strokeStyle = '#1b3fae'; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] + (q() - .5) * 9, p[1] + (q() - .5) * 9)); g.stroke() } }
    g.save(); g.translate(w * .55, h * .42); g.rotate(-.05); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '262px "Bangers"'; g.strokeStyle = '#1b3fae'; g.lineWidth = 9; g.strokeText('CLASS OF', 0, -90); g.fillStyle = '#1b3fae'; g.fillText('2026', 0, 210); g.restore()
    pen([[250, 760], [520, 790], [980, 770], [1290, 700]], 9); pen([[1190, 660], [1300, 698], [1230, 790]], 9); g.lineWidth = 26; g.strokeStyle = '#0b0912'; g.strokeRect(13, 13, w - 26, h - 26) })
  const bb = new THREE.Group(); bb.position.set(0, 52, -250); scene.add(bb)
  bb.add(new THREE.Mesh(new THREE.PlaneGeometry(48, 27), ink({ pat: 4, map: art, raw: 1 })), box(50, 29, 1, dark, 0, 0, -.7), box(50, .8, 3, cream, 0, -14.6, 1)); for (const x of [-18, -6, 6, 18]) bb.add(box(.7, 60, .7, dark, x, -40, -2))
  // the ink line
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(22, 1, 1, 8, 1), ink({ color: '#ff2f7e', id: 2.5 })); rope.frustumCulled = false; scene.add(rope); const anchor = new THREE.Vector3(9, 128, -118)
  const s1 = sticker(sfxTex('FWOOOOOM', { seed: 9 }), 13), s2 = sticker(sfxTex('THWAAANG', { fill: '#7af0ff', fill2: '#2a62ff', seed: 4 }), 9), s3 = sticker(sfxTex('HONK!', { size: 220, fill: '#fff', fill2: '#ffcf0a' }), 6)
  s1.position.set(-6, 40, -52); s2.position.set(5, 40, -118); s3.position.set(-7, 6, -150); scene.add(s1, s2, s3)

  const R = hand(1), L = hand(-1); cam.add(R, L)
  // [u, x, y, z, pitch, yaw, roll, fov]
  const path = track([
    [0, 0, 91.72, 17.5, -.02, 0, 0, 66], [.04, 0, 91.72, 17, -.03, 0, 0, 66], [.22, 0, 91.7, 1.6, -.12, 0, 0, 78], [.245, 0, 92.4, -.8, -.2, 0, 0, 82], [.30, 0, 92.8, -9, -.62, .03, .05, 90],
    [.40, 0, 74, -30, -1.18, -.02, -.16, 104], [.50, .5, 42, -58, -.95, -.05, .08, 108], [.56, 1, 26, -78, -.42, -.04, .22, 100], [.66, 1.5, 9.5, -122, -.05, 0, .12, 104], [.76, 0, 13, -160, .22, .03, -.26, 98],
    [.86, -1.5, 36, -194, .34, .02, -.3, 88], [.93, -.5, 50, -218, .08, 0, -.08, 80], [1, 0, 52, -241, 0, 0, 0, 74]])
  const hr = track([
    [0, .27, -.34, -.5, .35, .25, -1.1, ...P.relax], [.235, .27, -.3, -.5, .5, .25, -1.1, ...P.fist], [.27, .36, -.06, -.62, .7, .1, -.3, ...P.open], [.4, .37, -.12, -.62, .35, .0, -.2, ...P.open], [.485, .3, -.16, -.55, .25, .15, -.4, ...P.reach],
    [.53, .13, .0, -.74, .46, .16, -1.2, ...P.point], [.58, .15, .15, -.6, .95, .12, -1.5, ...P.fist], [.84, .14, .16, -.56, .95, .12, -1.5, ...P.fist], [.9, .26, -.1, -.58, .5, .2, -.6, ...P.open], [1, .2, -.05, -.62, .9, .15, -.1, ...P.open]])
  const hl = track([
    [0, .27, -.34, -.5, .35, .25, -1.1, ...P.relax], [.235, .27, -.3, -.5, .5, .25, -1.1, ...P.fist], [.27, .38, -.02, -.62, .75, .1, -.3, ...P.open], [.4, .37, -.16, -.6, .3, .0, -.2, ...P.open], [.53, .34, -.26, -.52, .2, .2, -.5, ...P.reach],
    [.66, .36, -.2, -.6, .35, -.1, -.1, ...P.open], [.8, .38, -.12, -.6, .6, -.1, -.1, ...P.open], [.9, .28, -.12, -.58, .5, .2, -.6, ...P.open], [1, .2, -.07, -.6, .9, .15, -.1, ...P.open]])
  const kR = [], kL = [], a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const w = {
    scene, cam, style: styleMaterial(1), hands: [R, L], fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0 }, hue: '#ff6b52',
    captions: [
      [0.012, 0.16, 'tl', 'These are my hands. One designs. The other one builds.'],
      [0.17, 0.25, 'br', 'I am Huzaifa Imran. Mind the edge.'],
      [0.28, 0.385, 'tl', 'UI/UX designer and frontend engineer. Islamabad, Pakistan.'],
      [0.405, 0.505, 'bl', 'I take technical products and make them easy to read.'],
      [0.53, 0.665, 'tr', 'More than thirty of them in two years. It feels a lot like falling.'],
      [0.7, 0.83, 'tl', 'So I draw a line, and I hold on.'],
      [0.88, 0.97, 'br', 'That billboard is not a billboard.'],
    ],
    // stride is measured in footfalls, so the bob belongs to the ground covered and not to the clock
    rig: { stride: 0, step: 0, sway: 0, wind: 0 },
    update(u, t, tick, rig) {
      const k = path(u); cam.position.set(k[0], k[1], k[2]); cam.rotation.set(k[3], k[4], k[5], 'YXZ'); cam.fov = k[6]
      rig.stride = (17 - Math.min(17, Math.max(1.4, k[2]))) / 2.25; rig.step = ss(.03, .07, u) * (1 - ss(.215, .235, u)); rig.wind = ss(.27, .4, u) * (1 - ss(.88, .98, u))
      const run = rig.step, ph = rig.stride * Math.PI
      const R_ = hr(u).slice(), L_ = hl(u).slice()
      const sw = Math.sin(ph); R_[1] += run * (sw * .1 + .06); R_[2] += run * (-sw * .13); R_[3] += run * sw * .45; R_[0] -= run * Math.max(0, sw) * .07; L_[1] += run * (-sw * .1 + .06); L_[2] += run * (sw * .13); L_[3] -= run * sw * .45; L_[0] -= run * Math.max(0, -sw) * .07
      if (run) for (let i = 6; i < 11; i++) { R_[i] = mix(R_[i], .9, run); L_[i] = mix(L_[i], .9, run) }
      const fl = rig.wind * .02; R_[1] += Math.sin(tick * 2.1) * fl; L_[1] += Math.sin(tick * 1.7 + 2) * fl
      w.kR = R_; w.kL = L_
      const on = u > .515 && u < .885; rope.visible = on
      w.rope = () => { if (!on) return; const shoot = clamp((u - .515) / .03); cam.updateMatrixWorld(true); a.set(-.0, -.02, -.09); R.localToWorld(a); b.copy(a).lerp(anchor, shoot); b.x += Math.sin(tick * 3) * .3 * (1 - shoot); rope.position.copy(a).lerp(b, .5); rope.scale.set(.011, a.distanceTo(b), .011); const far = a.distanceTo(b); rope.scale.x = rope.scale.z = .0065; rope.quaternion.setFromUnitVectors(up, b.sub(a).normalize()) }
      traffic.position.z = -((t * 5) % 2) * 0 + Math.sin(t * .2) * 3
      cloth.forEach((m, i) => { const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const y = p.getY(j); p.setZ(j, Math.sin(tick * .55 + i + p.getX(j) * 2.2) * .16 * (.75 - y)) } p.needsUpdate = true })
      s1.pop(u, .33, .37, .5, tick, .16); s1.rotation.x = -1.0; s2.pop(u, .53, .56, .69, tick, -.12); s3.pop(u, .62, .65, .76, tick, .1)
      w.fx.speed = ss(.26, .42, u) * (1 - .4 * ss(.8, 1, u)); w.fx.lines = Math.max(ss(.3, .44, u) * (1 - ss(.55, .62, u)) * .8, ss(.86, .99, u) * .9); w.fx.focus = [.5, .5]
      const sp = ss(.395, .43, u) * (1 - ss(.485, .51, u)); w.fx.split = sp; w.fx.ang = .34; w.fx.sz = [1.9, 1.02, 1.6]; w.fx.so = [.1, .06, 0, 0, -.12, -.1]
      w.fx.skew = Math.sin(u * 9) * 26
    },
    events: [[.262, .35, 'jump'], [.515, .4, 'line'], [.56, .55, 'snap'], [.70, .25, 'pass'], [.992, 1, 'smash']],
  }
  return w
}
