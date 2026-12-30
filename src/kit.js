import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ink } from './print.js'

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

// Keyed track. Monotone cubic, so a value never swings past the pose it was drawn at.
export function track(keys) {
  const n = keys.length, dim = keys[0].length - 1, U = keys.map(k => k[0]), M = []
  for (let i = 0; i < n; i++) {
    M[i] = []
    for (let d = 1; d <= dim; d++) {
      const s0 = i ? (keys[i][d] - keys[i - 1][d]) / (U[i] - U[i - 1]) : null, s1 = i < n - 1 ? (keys[i + 1][d] - keys[i][d]) / (U[i + 1] - U[i]) : null
      M[i][d - 1] = s0 === null || s1 === null ? 0 : s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1)
    }
  }
  const out = new Array(dim)
  return u => {
    if (u <= U[0]) { for (let d = 0; d < dim; d++) out[d] = keys[0][d + 1]; return out }
    if (u >= U[n - 1]) { for (let d = 0; d < dim; d++) out[d] = keys[n - 1][d + 1]; return out }
    let i = 0; while (u > U[i + 1]) i++
    const h = U[i + 1] - U[i], t = (u - U[i]) / h, t2 = t * t, t3 = t2 * t
    for (let d = 0; d < dim; d++) out[d] = (2 * t3 - 3 * t2 + 1) * keys[i][d + 1] + (t3 - 2 * t2 + t) * h * M[i][d] + (-2 * t3 + 3 * t2) * keys[i + 1][d + 1] + (t3 - t2) * h * M[i + 1][d]
    return out
  }
}

export const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m }
export const rbox = (w, h, d, r, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat); m.position.set(x, y, z); return m }
export const cyl = (a, b, h, mat, x = 0, y = 0, z = 0, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, seg), mat); m.position.set(x, y, z); return m }
export const add = (g, ...m) => { m.forEach(x => g.add(x)); return g }

export function instances(geo, mat, list) { // {p,s,r,c}
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color()
  list.forEach((l, i) => { o.position.set(...l.p); o.scale.set(...(l.s || [1, 1, 1])); o.rotation.set(...(l.r || [0, 0, 0])); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (l.c) m.setColorAt(i, c.set(l.c)) })
  m.frustumCulled = false; return m
}
export const BOX = new THREE.BoxGeometry(1, 1, 1)

export function tube(pts, r, mat, seg = 40, rad = 8) { return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rad), mat) }

// ---------------------------------------------------------------- your hands
const GLOVE = { color: '#ffcf0a' }, PINK = { color: '#ff2f7e' }, SLV = { color: '#2a2f9e' }, WHT = { color: '#fff6e4' }, BLK = { color: '#1a1430' }
export function hand(side = 1, mats) {
  const M = mats || { glove: ink({ ...GLOVE, id: 2.0 }), pad: ink({ ...BLK, id: 2.1 }), cuff: ink({ ...PINK, id: 2.2 }), sleeve: ink({ ...SLV, id: 2.3 }), stripe: ink({ ...WHT, id: 2.4 }) }
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g); g.scale.x = side
  const seg = (len, r, mat = M.glove) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 18), mat); m.rotation.x = Math.PI / 2; m.position.z = -len / 2; return m }
  const ball = (r, x, y, z, mat = M.glove, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m }
  // palm: a tapered block with a heel, a thumb root and knuckles
  const palm = rbox(.092, .038, .092, .018, M.glove, 0, 0, -.052)
  { const p = palm.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const k = mix(1.04, .78, (z + .046) / .092); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) + (z < 0 ? .002 : 0)) } palm.geometry.computeVertexNormals() }
  add(g, palm, ball(.021, -.03, -.008, -.04, M.glove, 1, .9, 1.5), ball(.032, 0, 0, -.006, M.glove, 1, .72, 1))
  add(g, rbox(.05, .012, .044, .005, M.pad, .002, .0185, -.05))
  const fx = [-.034, -.0115, .0115, .033], fl = [1, 1.1, 1.02, .82], F = []
  fx.forEach((x, i) => {
    const r = .0128 * (i === 3 ? .88 : 1), a = new THREE.Group(), b = new THREE.Group(), c = new THREE.Group()
    a.position.set(x, .003, -.096 + Math.abs(i - 1.2) * .0035); a.rotation.order = 'YXZ'
    const L = [.044 * fl[i], .029 * fl[i], .02 * fl[i]]
    b.position.z = -L[0]; c.position.z = -L[1]
    add(a, seg(L[0], r * 1.06), b, ball(r * 1.28, 0, .004, 0)); add(b, seg(L[1], r), c); add(c, seg(L[2], r * .95)); g.add(a); F.push([a, b, c])
  })
  const ta = new THREE.Group(), tb = new THREE.Group(); ta.position.set(-.037, -.008, -.026); ta.rotation.order = 'YXZ'; tb.position.z = -.043
  add(ta, seg(.043, .0155), tb); add(tb, seg(.028, .0138)); g.add(ta)
  // cuff, sleeve
  const cf = (r1, r2, h, m, z) => { const c = cyl(r1, r2, h, m, 0, 0, z, 28); c.rotation.x = Math.PI / 2; c.scale.set(1, 1, .86); return c }
  add(g, cf(.0425, .038, .036, M.cuff, .034), cf(.046, .0445, .014, M.stripe, .056), cf(.064, .046, .17, M.sleeve, .147), cf(.068, .0645, .022, M.stripe, .243), cf(.071, .068, .016, M.sleeve, .262), cf(.0725, .0705, .022, M.stripe, .281), cf(.19, .073, .9, M.sleeve, .742))
  // folds where the jacket bunches
  for (const [z, r, s, t] of [[.082, .052, .011, .22], [.108, .056, .009, -.2], [.142, .06, .008, .3], [.33, .083, .014, -.25], [.38, .092, .013, .3], [.45, .107, .015, -.2]]) { const f = new THREE.Mesh(new THREE.TorusGeometry(r, s * .62, 8, 26, 3), M.sleeve); f.position.z = z; f.rotation.set(t * .6, t, z * 23); f.scale.set(1, .87, 1); g.add(f) }
  root.rotation.order = 'YXZ'
  root.pose = p => { // [index, middle, ring, little, thumb, spread]
    for (let i = 0; i < 4; i++) { const c = p[i]; F[i][0].rotation.set(-c * 1.5, (1.4 - i) * .15 * p[5], 0); F[i][1].rotation.x = -c * 1.75 - .06; F[i][2].rotation.x = -c * 1.05 - .05 }
    ta.rotation.set(-p[4] * .55, mix(.95, -.35, p[4]) + p[5] * .12, 0); tb.rotation.set(-p[4] * .25, -p[4] * .75, 0)
  }
  root.side = side; root.M = M
  // k = [x,y,z, rx,ry,rz, i,m,r,l, thumb, spread], written for the right hand and mirrored for the left
  root.set = (k, squeeze = 1) => { root.position.set(k[0] * side * squeeze, k[1], k[2]); root.rotation.set(k[3], k[4] * side, k[5] * side); root.pose([k[6], k[7], k[8], k[9], k[10], k[11]]) }
  return root
}
export const P = { fist: [1, 1, 1, 1, 1, 0], open: [.08, .05, .08, .14, .05, 1.1], relax: [.3, .36, .42, .5, .35, .3], point: [0, 0, 1, 1, .9, .2], grip: [.74, .78, .8, .82, .8, .1], reach: [.2, .14, .18, .26, .1, .9] }

// ---------------------------------------------------------------- lettering
export function canvasTex(w, h, draw, mip = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = mip; if (!mip) t.minFilter = THREE.LinearFilter; return t
}
// A sound effect: each letter set by hand, with a block shadow and a dotted fade
export function sfxTex(text, o = {}) {
  o = { font: 'Bangers', fill: '#ffd60a', fill2: '#ff3b6b', line: '#110b1f', out: '#fff', depth: 26, size: 300, slant: -.12, arc: .12, seed: 3, grow: .35, ...o }
  const r = rng(o.seed), pad = 110, probe = document.createElement('canvas').getContext('2d'); probe.font = `${o.size}px "${o.font}"`
  const ch = [...text], ws = ch.map(c => probe.measureText(c).width), n = ch.length
  const sc = ch.map((_, i) => 1 + o.grow * (i / Math.max(1, n - 1)) + (r() - .5) * .12), W = ws.reduce((a, w, i) => a + w * sc[i] * .97, 0)
  const cw = Math.ceil(W + pad * 2), chh = Math.ceil(o.size * (1 + o.grow) * 1.35 + pad * 2)
  const tex = canvasTex(cw, chh, (g) => {
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round'
    const L = []; let x = pad; ch.forEach((c, i) => { const w = ws[i] * sc[i] * .97; const t = (i + .5) / n - .5; L.push({ c, x: x + w / 2, y: chh / 2 - Math.cos(t * Math.PI) * o.size * o.arc + (r() - .5) * o.size * .08, s: sc[i], a: (r() - .5) * .14 + t * o.arc }); x += w })
    const each = fn => L.forEach(l => { g.save(); g.translate(l.x, l.y); g.rotate(l.a); g.transform(1, 0, o.slant, 1, 0, 0); g.scale(l.s, l.s); g.font = `${o.size}px "${o.font}"`; fn(l); g.restore() })
    each(l => { g.strokeStyle = o.out; g.lineWidth = 58; g.strokeText(l.c, 0, 0); g.translate(o.depth * .7, o.depth); g.strokeText(l.c, 0, 0) })
    each(l => { g.strokeStyle = g.fillStyle = o.line; g.lineWidth = 30; for (let k = 0; k <= o.depth; k += 3) { g.save(); g.translate(k * .7, k); g.strokeText(l.c, 0, 0); g.restore() } })
    const dots = document.createElement('canvas'); dots.width = cw; dots.height = chh; const d = dots.getContext('2d')
    d.fillStyle = o.fill; d.fillRect(0, 0, cw, chh); d.fillStyle = o.fill2; const st = 17
    for (let yy = 0, j = 0; yy < chh; yy += st, j++) for (let xx = (j % 2) * st / 2; xx < cw; xx += st) { const k = clamp((yy - chh * .42) / (chh * .3)); d.beginPath(); d.arc(xx, yy, k * st * .74, 0, 7); d.fill() }
    const pat = g.createPattern(dots, 'no-repeat')
    each(l => { g.fillStyle = pat; const m = g.getTransform(); pat.setTransform(m.inverse()); g.fillText(l.c, 0, 0) })
  })
  tex.asp = cw / chh; return tex
}
export function sticker(tex, h, opts = {}) { // a flat piece of print standing in the world
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * tex.asp, h), ink({ pat: 4, map: tex, raw: 1, side: THREE.DoubleSide, ...opts })); m.base = 1
  // pop in over [a,b], hold, tear away by c
  m.pop = (u, a, b, c, tick = 0, turn = 0) => { const k = u < a || u > c ? 0 : u < b ? (x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2))((u - a) / (b - a)) : 1 - ss(c - (c - b) * .25, c, u); m.visible = k > .01; m.scale.setScalar(Math.max(.001, k * m.base)); m.rotation.z = turn + ((tick * 7919) % 5 - 2) * .008 }
  m.visible = false; return m
}
// A real project screen. The texture is a paper-coloured blank until the image arrives.
export function shot(path, onload) {
  const t = canvasTex(8, 5, (g, w, h) => { g.fillStyle = '#efe7d3'; g.fillRect(0, 0, w, h) }); t.asp = 1.6
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), k = Math.min(1, (innerWidth < 800 ? 512 : 1024) / im.width); c.width = im.width * k | 0; c.height = im.height * k | 0; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.dispose(); t.image = c; t.asp = c.width / c.height; t.needsUpdate = true; onload?.(t) }; im.src = `./screens/${path}`; return t
}
// The screen on a printed board, `h` metres tall, with an ink border. raw 1 keeps the true colours, raw 0 lets the world print it.
export function board(path, h, { raw = 1, frame = '#110b1f', back = 1, pad = .035 } = {}) {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * h, h), ink({ pat: 4, raw })), b = box(1, 1, h * .03, ink({ color: frame }))
  const fit = a => { m.scale.x = a / 1.6; b.scale.set(h * (a + pad * 2), h * (1 + pad * 2), 1) }; fit(1.6); m.material.uniforms.uMap.value = shot(path, t => fit(t.asp)); b.position.z = -h * .02; g.add(m); if (back) g.add(b); g.face = m; return g
}
export function focusArt(g, w, h, { bg = '#fff', fg = '#0b0912', cx = .5, cy = .5, n = 150, inner = .22, seed = 5 } = {}) {
  const r = rng(seed); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; const X = w * cx, Y = h * cy, R = Math.hypot(w, h)
  for (let i = 0; i < n; i++) { const a = (i + r()) / n * Math.PI * 2, d = R * (inner + r() * .16), t = .003 + r() * .016; g.beginPath(); g.moveTo(X + Math.cos(a) * d, Y + Math.sin(a) * d * .8); g.lineTo(X + Math.cos(a - t) * R * 1.2, Y + Math.sin(a - t) * R * 1.2); g.lineTo(X + Math.cos(a + t) * R * 1.2, Y + Math.sin(a + t) * R * 1.2); g.fill() }
}
