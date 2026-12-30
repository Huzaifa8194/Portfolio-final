// The dive. DarkIntel360: seven depths of a black market, one lamp, one very large switch.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, tube, instances, rng, hand, P, sfxTex, sticker, canvasTex, board, ss, mix, clamp } from './kit.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, UP = V(0, 1, 0)
const LIME = '#c6f36d', LILAC = '#d9b8ff', PINK = '#ff4f8f', CARD = '#fcf9ff', DEEP = '#2a1145', PURP = '#6d2d93', TEAL = '#2f9c8a'
const F = -98                                      // the sea floor

// ---------------------------------------------------------------- pattern fills
const DEFS = /* glsl */`
uniform float uPt,uUv,uDy,uHasD; uniform vec3 uD1,uD2; float vn(vec2 p); float h11(float p); float h21(vec2 p);
float pf(vec2 q,float k){
  if(k<1.5){ q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-vec2(.5,.0); return step(abs(length(f*vec2(1.,.92))-.52),.085); }
  if(k<2.5) return step(.5,fract(q.y+sin(q.x*6.2832)*.22));
  if(k<3.5) return step(.5,fract(q.y+abs(fract(q.x)-.5)));
  if(k<4.5){ vec2 i=floor(q); return step(length(fract(q)-.5-.16*(vec2(h21(i),h21(i+9.))-.5)),.17+.17*h21(i+3.)); }
  if(k<5.5) return mod(floor(q.x)+floor(q.y),2.);
  if(k<6.5) return step(.52,vn(q)*.7+vn(q*2.3+7.)*.3);
  if(k<7.5) return step(.55,fract(q.y+vn(q*vec2(.35,1.1))*2.6));
  if(k<8.5) return step(.5,fract(q.x));
  return step(.5,fract(length(fract(q)-.5)*2.6));
}`
const BASE = /* glsl */`
  float pk=floor((vUv2.x+.5)/10.); if(id<2.) id=.02+mod(id-.02+.9*h11(pk+.37),.92);
  if(uPt>.5){ vec3 a=abs(vNl); vec2 q=uUv>.5?vec2(vUv2.x-pk*10.,vUv2.y)*uCell:(a.x>a.y&&a.x>a.z?vL.zy:(a.y>a.z?vL.xz:vL.xy))/uCell;
    float fw=length(fwidth(q)); float s=pf(q,uPt)*smoothstep(.5,.2,fw); col=mix(col,uColor2,s); if(fw<.15&&id<2.&&vZ<mix(46.,15.,uDy)) id+=s*.03; if(uDy*uHasD>.5) col=mix(uD1,uD2,s)*vTint; } else if(uDy*uHasD>.5) col=uD1;`
const DY = { value: 0 }, dayc = (a, b) => ({ day: [a, b] })
const LT = V(.35, .85, .5)
const M = (color, color2 = DEEP, pt = 0, cell = .5, o = {}) => ink({ color, color2, light: LT, cell: Array.isArray(cell) ? cell : [cell, cell], ...o, defs: DEFS + (o.defs || ''), uniforms: { uPt: { value: pt }, uUv: { value: o.uv || 0 }, uDy: DY, uHasD: { value: o.day ? 1 : 0 }, uD1: { value: new THREE.Color(o.day?.[0] || '#fff') }, uD2: { value: new THREE.Color(o.day?.[1] || '#fff') }, ...(o.uniforms || {}) }, glsl: BASE + (o.glsl || '') })
const lit = c => M(c, c, 0, 1, { glsl: 'L=1.6;' })

// Merge everything that shares a material. Each part keeps its own ink line through uv.x.
function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), out = new THREE.Group(), live = []; let n = 1
  const walk = o => { if (o.userData.live) return live.push(o); if (o.isMesh) { if (o.material.defines.PAT === 4 || o.isInstancedMesh) return live.push(o); let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); const u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) + 10 * n); n++; const m = inv.clone().multiply(o.matrixWorld); q.applyMatrix4(m); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(q) } [...o.children].forEach(walk) }
  walk(g); live.forEach(o => { const m = inv.clone().multiply(o.matrixWorld); m.decompose(o.position, o.quaternion, o.scale); out.add(o) })
  for (const [m, l] of by) out.add(new THREE.Mesh(mergeGeometries(l), m)); out.userData = g.userData; return out
}
const sph = (r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, a = 26, b = 18) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, a, b), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o }
const cone = (r, h, m, x, y, z, rx = 0, ry = 0, rz = 0, n = 7) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, n), m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const taper = (pts, r0, r1, m, seg = 26, rad = 9) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), o = new THREE.Mesh(new THREE.TubeGeometry(c, seg, 1, rad), m), p = o.geometry.attributes.position, q = V(); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const r = mix(r0, r1, i / seg); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r) } } return o }

// eyes shine by themselves: in the dark they are all you see
const eyeMat = (iris, lid, open, skin, pup = .36) => M(CARD, skin, 0, 1, { color3: iris, glsl: `float a=acos(clamp(vNl.z,-1.,1.)); L=1.6; if(a<.72){col=uColor3;id+=.02;} if(a<${pup.toFixed(2)}){col=vec3(.07,.02,.13);id+=.02;} if(length(vNl.xy-vec2(-.2,.24))<.1)col=vec3(1.); if(vNl.y>${open.toFixed(2)}){col=uColor2;L=dot(N,normalize(uLight))*.5+.5;id+=.05;}` })
const eye = (r, m, x, y, z) => { const e = sph(r, m, x, y, z, 1, 1, 1, 22, 16); e.userData.live = e.userData.eye = 1; return e }

// ---------------------------------------------------------------- the traders. All of them face +z.
const dark = M('#1a0730'), tongue = M(PINK, '#c02a68', 2, [.3, .3]), tooth = M('#fff6d8')
function teeth(g, n, w, y, z, h, dir, bow = .3, r = .1) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) * 2 - 1 : 0, H = h * (.7 + .5 * Math.abs(Math.sin(i * 4.7 + dir))); g.add(cone(r, H, tooth, k * w, y - dir * (H / 2 - .02) + dir * k * k * bow, z - k * k * w * .35, dir > 0 ? PI : 0, 0, k * .12 * dir)) } }
const T = [
  () => { // live map: a jellyfish that swallowed a globe
    const g = new THREE.Group(), a = M(TEAL, '#8a5be0', 6, [5, 4], { uv: 1 }), b = M('#8a5be0'), c = M(LILAC, PINK, 8, [6, 1], { uv: 1 })
    const bell = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 18, 0, 7, 0, 1.75), a); g.add(bell); for (let i = 0; i < 14; i++) { const t = i / 14 * PI * 2; g.add(sph(.3, b, Math.sin(t) * 1.3, -.28, Math.cos(t) * 1.3, 1, .8, 1, 12, 8)) }
    for (let i = 0; i < 9; i++) { const t = i / 9 * PI * 2, x = Math.sin(t) * .85, z = Math.cos(t) * .85, l = 1.7 + (i * 7 % 4) * .35; g.add(taper([[x, -.3, z], [x * 1.35, -.3 - l * .35, z * 1.2], [x * .9, -.3 - l * .7, z], [x * 1.5, -.3 - l, z * 1.3]], .13, .05, c, 18, 7)) }
    g.add(sph(.2, dark, 0, -.12, 1.32, 1, 1.1, .4)); const e = eyeMat(LIME, 0, .72, '#8a5be0'); g.add(eye(.36, e, -.5, .35, 1.1), eye(.36, e, .5, .35, 1.1)); g.userData = { cheek: [.85, -.05, 1.16], low: -1.2, h: 3.4 }; return g },
  () => { // forums: three gossips, all neck and mouth
    const g = new THREE.Group(), sk = [[M('#7c5cff', DEEP, 8, [1, 14], { uv: 1 }), '#7c5cff'], [M(PINK, DEEP, 3, [2, 14], { uv: 1 }), PINK], [M('#4aa3d8', DEEP, 4, [3, 16], { uv: 1 }), '#4aa3d8']], heads = [M('#7c5cff'), M(PINK), M('#4aa3d8')]
    ;[[-1.05, .55, .2, .25], [.15, 1.15, -.2, -.1], [1.15, .2, .4, -.35]].forEach(([x, y, z, rz], i) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.z = rz; g.add(taper([[x * .5, -3, z], [x * 1.5 - .3, -1.9, z + .3], [x * .8 + .3, -.9, z - .2], [x, y, z - .15]], .3, .24, sk[i][0], 26, 10)); h.add(sph(.55, heads[i], 0, .16, 0, 1.15, .72, 1.05), sph(.5, heads[i], 0, -.52, .12, 1.2, .32, 1.15), sph(.44, dark, 0, -.24, .16, 1.15, .75, 1), sph(.3, tongue, 0, -.4, .38, 1.1, .3, .9)); teeth(h, 6, .4, .0, .62, .2, 1, .06, .05); const e = eyeMat(LIME, 0, [.5, .9, .3][i], [ '#7c5cff', PINK, '#4aa3d8' ][i]); h.add(eye(.24, e, -.27, .55, .34), eye(.24, e, .27, .55, .34)); g.add(h) }); g.userData = { cheek: [.62, .95, .3], low: -1.6, h: 3.4 }; return g },
  () => { // data leaks: too full, dripping
    const g = new THREE.Group(), a = M('#e8743a', '#a63a5e', 4, [9, 7], { uv: 1 }), b = M('#ffb36a'), f = M('#a63a5e', '#e8743a', 8, [5, 1], { uv: 1 })
    g.add(sph(1.5, a, 0, 0, 0, 1.08, .95, .85), sph(1.1, b, 0, -.62, .42, 1.1, .7, .8)); const lip = new THREE.Mesh(new THREE.TorusGeometry(.62, .16, 10, 26), M(PINK)); lip.position.set(0, -.3, 1.24); lip.scale.set(1.25, .52, .7); g.add(lip, sph(.55, dark, 0, -.3, 1.16, 1.25, .5, .4)); teeth(g, 4, .4, -.12, 1.32, .16, 1, .03, .07)
    for (const s of [-1, 1]) { const w = sph(.62, f, s * 1.62, -.25, .1, .9, .55, .22); w.rotation.z = s * .5; g.add(w) } for (let i = 0; i < 5; i++) g.add(cone(.2, .7, f, (i - 2) * .32, 1.5 - Math.abs(i - 2) * .12, -.1, 0, 0, -(i - 2) * .28))
    for (let i = 0; i < 6; i++) g.add(cone(.09, .3, lit(LIME), -.9 + i * .36, -1.35 - (i % 3) * .22, .85), sph(.09, lit(LIME), -.9 + i * .36, -1.5 - (i % 3) * .22, .85, 1, 1, 1, 10, 8))
    const e = eyeMat('#ffb36a', 0, .25, '#a63a5e'); g.add(eye(.36, e, -.55, .55, .98), eye(.36, e, .55, .55, .98)); g.userData = { cheek: [1.0, .02, 1.02], low: -1.5, h: 3 }; return g },
  () => { // credentials: eight arms, eight jars
    const g = new THREE.Group(), a = M('#9a4fe0', '#6d2d93', 4, [10, 8], { uv: 1 }), b = M('#9a4fe0', LILAC, 4, [4, 16], { uv: 1 })
    g.add(sph(1.05, a, 0, .75, -.1, 1, 1.15, .95), sph(.85, a, 0, -.2, .1, 1.05, .8, .9)); for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1, k = i % 4; g.add(taper([[s * .5, -.4, .3], [s * (1 + k * .22), -.95 + k * .1, .6], [s * (1.35 + k * .2), -.7 + k * .42, .8 - k * .1], [s * (1.2 + k * .22), -.2 + k * .5, .9]], .24, .07, b, 24, 9)) }
    g.add(sph(.2, dark, 0, -.28, .86, 1.5, .5, .4)); const e = eyeMat(LIME, 0, .62, '#6d2d93'); g.add(eye(.34, e, -.36, .3, .78), eye(.34, e, .36, .3, .78)); const mo = new THREE.Mesh(new THREE.TorusGeometry(.4, .045, 8, 28), M(LIME)); mo.position.set(.36, .3, .95); g.add(mo, tube([[.76, .3, .95], [.9, -.1, 1], [.8, -.6, .95]], .025, M(LIME), 12, 6)); g.userData = { cheek: [.72, -.12, .72], low: -1.1, h: 3 }; return g },
  () => { // botnet: a puffer who pulls the strings
    const g = new THREE.Group(), a = M('#4fb07a', '#c6f36d', 4, [9, 7], { uv: 1 }), sp = M('#e9ffd0'); g.add(sph(1.15, a, 0, .3, 0, 1.05, 1, .95)); const r = rng(9); for (let i = 0; i < 60; i++) { const y = 1 - 2 * (i + .5) / 60, t = i * 2.4, q = Math.sqrt(1 - y * y), d = V(Math.cos(t) * q, y, Math.sin(t) * q); if (d.z > .55 && Math.abs(d.y) < .75) continue; const c = cone(.09, .42, sp, d.x * 1.35, .3 + d.y * 1.3, d.z * 1.2, 0, 0, 0, 5); c.quaternion.setFromUnitVectors(UP, d); g.add(c) }
    g.add(sph(.34, dark, 0, -.12, 1.0, 1.3, .55, .35)); teeth(g, 3, .22, .04, 1.12, .2, 1, .02, .1); for (const s of [-1, 1]) g.add(taper([[s * 1, .1, .2], [s * 1.5, .5, .6], [s * 1.75, .75, .9]], .16, .1, a, 10, 7), rbox(.9, .09, .09, .03, M('#b06a3a'), s * 1.75, .8, .95))
    const e = eyeMat(PINK, 0, .42, '#256048'); g.add(eye(.34, e, -.42, .55, .88), eye(.34, e, .42, .55, .88)); g.userData = { cheek: [.78, .08, .9], low: -.95, h: 2.6 }; return g },
  () => { // phishing: the bait and what is behind it
    const g = new THREE.Group(), a = M('#7a2f6e', '#3d1240', 1, [16, 11], { uv: 1 }), f = M('#c04a8a', DEEP, 8, [6, 1], { uv: 1 }); g.add(sph(1.6, a, 0, .15, -.2, 1.05, .95, .9), sph(1.25, dark, 0, -.32, .55, 1.08, .8, .72), sph(1.35, a, 0, -1.05, .1, 1.1, .5, 1.02), sph(.6, tongue, 0, -.85, 1.0, 1.1, .35, .9))
    teeth(g, 9, 1.12, .12, 1.4, .75, 1, .28, .1); teeth(g, 8, 1.1, -.72, 1.4, .7, -1, .22, .1); for (const s of [-1, 1]) { const w = sph(.6, f, s * 1.75, -.2, -.1, .9, .6, .2); w.rotation.z = s * .4; g.add(w) } for (let i = 0; i < 4; i++) g.add(cone(.22, .8, f, (i - 1.5) * .4, 1.6 - Math.abs(i - 1.5) * .1, -.5, -.3, 0, -(i - 1.5) * .3))
    const e = eyeMat(LIME, 0, .3, '#3d1240', .22); g.add(eye(.32, e, -.78, .82, .85), eye(.32, e, .78, .82, .85)); g.userData = { cheek: [1.2, .3, .95], low: -1.6, h: 3.2 }; return g },
  () => { // websites hacked: a squid with a spray can
    const g = new THREE.Group(), a = M('#5a6cff', '#2a1a80', 3, [6, 5], { uv: 1 }), b = M('#5a6cff', LILAC, 8, [1, 12], { uv: 1 }); const m = new THREE.Mesh(new THREE.LatheGeometry([[0, 2.3], [.3, 1.9], [.62, 1.2], [.78, .5], [.74, 0], [.5, -.4]].reverse().map(p => new THREE.Vector2(...p)), 26), a); g.add(m, sph(.62, a, 0, -.35, .08, 1, .8, .95)); for (const s of [-1, 1]) { const f = sph(.62, a, s * .62, 1.65, -.05, .85, .5, .16); f.rotation.z = s * -.7; g.add(f) }
    for (let i = 0; i < 7; i++) { const t = (i - 3) / 3; g.add(taper([[t * .4, -.6, .2], [t * .8, -1.3, .5], [t * .6, -1.9, .3], [t * 1.2, -2.4, .6]], .15, .05, b, 16, 7)) } g.add(taper([[.45, -.5, .3], [1.1, -.7, .7], [1.35, .1, .9], [1.2, .55, 1]], .16, .1, b, 18, 8), cyl(.15, .15, .5, M(LIME, DEEP, 8, [4, 1], { uv: 1 }), 1.2, .75, 1.02, 14), cyl(.07, .1, .1, M(CARD), 1.2, 1.05, 1.02, 10))
    const band = cyl(.66, .7, .34, M(PINK, CARD, 5, .16), 0, -.38, .06, 26); g.add(band); const e = eyeMat(PINK, 0, .5, '#2a1a80'); g.add(eye(.28, e, -.3, .12, .66), eye(.28, e, .3, .12, .66)); g.userData = { cheek: [.52, -.1, .7], low: -1.5, h: 4 }; return g },
]

// ---------------------------------------------------------------- things on the page that are drawn
const INKC = '#170626'
const wob = (g, x, y, w, h, r = rng(4)) => { g.beginPath(); const j = () => (r() - .5) * 14; g.moveTo(x + j(), y + j()); g.lineTo(x + w / 2, y + j()); g.lineTo(x + w + j(), y + j()); g.lineTo(x + w + j(), y + h / 2); g.lineTo(x + w + j(), y + h + j()); g.lineTo(x + w / 2, y + h + j()); g.lineTo(x + j(), y + h + j()); g.lineTo(x + j(), y + h / 2); g.closePath() }
const signTex = (n, s, c) => canvasTex(1100, 250, (g, w, h) => { g.lineJoin = 'round'; wob(g, 22, 24, w - 44, h - 48, rng(n + 3)); g.fillStyle = '#1b0733'; g.fill(); g.lineWidth = 16; g.strokeStyle = c; g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(135, h / 2, 72, 0, 7); g.fill(); g.fillStyle = '#1b0733'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '118px "Dela Gothic One"'; g.fillText(n, 135, h / 2 + 4); g.fillStyle = CARD; let z = 132; do { g.font = `${z}px "Bangers"`; z -= 4 } while (g.measureText(s).width > 800); g.fillText(s, 645, h / 2 + 8) })
const things = [['j***@***.com', 0], ['********', 1], ['**** **** ****', 2], ['+** *** ***', 3], ['a*** ****', 4]]
const icon = (g, k, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 14; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INKC; const S = (c, f) => { g.beginPath(); f(); g.fillStyle = c; g.fill(); g.stroke() }
  if (k === 0) { S(CARD, () => g.rect(-60, -40, 120, 80)); g.beginPath(); g.moveTo(-60, -40); g.lineTo(0, 14); g.lineTo(60, -40); g.stroke() } if (k === 1) { S(LIME, () => g.arc(-30, 0, 34, 0, 7)); g.lineWidth = 34; g.beginPath(); g.moveTo(4, 0); g.lineTo(66, 0); g.moveTo(52, 0); g.lineTo(52, 28); g.stroke(); g.strokeStyle = LIME; g.lineWidth = 12; g.beginPath(); g.moveTo(6, 0); g.lineTo(66, 0); g.moveTo(52, 0); g.lineTo(52, 28); g.stroke() }
  if (k === 2) { S(PINK, () => g.roundRect(-64, -42, 128, 84, 12)); g.fillStyle = INKC; g.fillRect(-64, -20, 128, 20) } if (k === 3) { S('#7c5cff', () => g.roundRect(-34, -58, 68, 116, 12)); S(CARD, () => g.rect(-22, -44, 44, 70)) } if (k === 4) { S('#ffb36a', () => g.arc(0, -24, 30, 0, 7)); S('#ffb36a', () => g.ellipse(0, 50, 54, 40, 0, PI, 0)) } g.restore() }
const jarTex = (s, k) => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = ['#b7f0e0', '#d9b8ff', '#ffc2dc', '#c9d4ff', '#ffe0b0'][k]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 2; i++) g.fillRect(i * 512 + 44, 30, 34, 400); for (let i = 0; i < 2; i++) { icon(g, k, 256 + i * 512, 140, 1.35); g.fillStyle = CARD; g.strokeStyle = INKC; g.lineWidth = 12; g.beginPath(); g.rect(i * 512 + 86, 262, 340, 150); g.fill(); g.stroke(); g.fillStyle = INKC; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 88; do { g.font = `700 ${z}px "Comic Neue"`; z -= 4 } while (g.measureText(s).width > 310); g.fillText(s, 256 + i * 512, 344) } })
const tagTex = s => canvasTex(420, 260, (g, w, h) => { g.clearRect(0, 0, w, h); g.lineJoin = 'round'; g.beginPath(); g.moveTo(90, 24); g.lineTo(396, 24); g.lineTo(396, 236); g.lineTo(90, 236); g.lineTo(22, 130); g.closePath(); g.fillStyle = CARD; g.fill(); g.lineWidth = 18; g.strokeStyle = INKC; g.stroke(); g.beginPath(); g.arc(84, 130, 18, 0, 7); g.stroke(); g.fillStyle = PINK; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 118; do { g.font = `${z}px "Bangers"`; z -= 4 } while (g.measureText(s).width > 260); g.fillText(s, 250, 136) })
const real = (path, h, o) => { const b = board(path, h, { raw: 0, ...o }); b.face.material.uniforms.uFlat.value = 1; return b }
const flat = (tex, h, o = {}) => new THREE.Mesh(new THREE.PlaneGeometry(h * tex.image.width / tex.image.height, h), ink({ pat: 4, map: tex, flat: 1, side: 2, ...o }))

// ---------------------------------------------------------------- the big one
function giant() {
  const g = new THREE.Group(), skin = M('#5b2a90', '#1c0833', 1, [30, 17], { uv: 1, ...dayc('#c79bff', PURP) }), lidm = M('#6d35a8', '#1c0833', 1, [22, 7], { uv: 1, ...dayc('#ffb3d0', '#e06a9c') }), fang = lit('#f0ffd2'), up = { uPu: { value: .3 } }
  const body = sph(9, skin, 0, -2.6, -8.2, 1.15, .95, .92, 40, 28); body.rotation.y = PI / 2; const ball = sph(3.1, M('#f6ffd9', PINK, 0, 1, { color3: LIME, defs: 'uniform float uPu;', uniforms: up, glsl: `float a=acos(clamp(vNl.z,-1.,1.)); float an=atan(vNl.y,vNl.x); L=1.6;
    float ve=step(.8,vn(vec2(an*5.+sin(a*9.)*.6,a*2.)))*step(.95,a); col=mix(col,uColor2,ve); id+=ve*.02;
    if(a<.9){ float ry=step(.5,fract(an*7.+vn(vec2(an*4.,a*7.))*1.2)); col=mix(uColor3,vec3(.36,.62,.16),ry*step(.42,a)); col=mix(col,vec3(1.,.95,.45),step(a,.42)); id+=.03; }
    float pu=length(vNl.xy*vec2(1.,.42+uPu*.5))/(1.+.16*sin(an*7.+uTime)); if(pu<uPu){ col=vec3(.05,.01,.1); id+=.06; } if(length(vNl.xy-vec2(-.26,.34))<.09) col=vec3(1.);` }), 0, 0, 0, 1, 1, 1, 44, 32); ball.name = 'ball'
  const lid = (n, s) => { const l = new THREE.Mesh(new THREE.SphereGeometry(3.3, 40, 16, 0, PI * 2, 0, PI / 2), lidm), h = new THREE.Group(); l.rotation.x = s > 0 ? 0 : PI; h.name = n; h.add(l); const rim = new THREE.Mesh(new THREE.TorusGeometry(3.3, .2, 8, 44), M('#1c0833')); rim.rotation.x = PI / 2; h.add(rim); for (let i = 0; i < 9; i++) { if (s < 0) break; const t = (i / 8 - .5) * 2, c = cone(.12, 1, M('#1c0833'), Math.sin(t) * 3.5, .1, Math.cos(t) * 3.5, PI / 2 - .5, 0, 0, 5); c.rotation.order = 'YXZ'; c.rotation.y = t; h.add(c) } const b = bake(h); b.name = n; return b }
  // the mouth: a pit with a fence of teeth
  const mo = new THREE.Group(); mo.name = 'mouth'; mo.position.set(0, -6, .3); const pit = sph(4.6, dark, 0, 0, -2.2, 1.25, .8, .75, 36, 20), tg = sph(2.2, tongue, 0, -2, -.2, 1.2, .35, 1.1); mo.add(pit, tg)
  const hw = 5.2; for (const d of [1, -1]) { const n = d > 0 ? 13 : 11; for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, H = 2.3 * (.6 + .6 * Math.abs(Math.sin(i * 2.7 + d))), c = cone(.42, H, fang, k * hw, d * (3.3 * Math.sqrt(1 - k * k * .9)) - d * H * .42, 1.2 - k * k * 2, d > 0 ? PI : 0, 0, -k * .25 * d, 6); mo.add(c) } }
  const mB = bake(mo); mB.name = 'mouth'; mB.position.copy(mo.position)
  const brow = M('#5b2a90', '#1c0833', 7, [3, 5], { uv: 1, ...dayc('#b07af0', PURP) }), h2 = new THREE.Group(); for (const s of [-1, 1]) h2.add(taper([[s * 5, -1, -2], [s * 3.6, 3.2, -.4], [s * 1.2, 4.3, .3], [0, 4, .2]], 1.3, .7, brow, 20, 10)); for (let i = 0; i < 7; i++) h2.add(cone(.7, 3.2, brow, (i - 3) * 2.2, 6.6 - Math.abs(i - 3) * .7, -5, -.5, 0, -(i - 3) * .2, 7)); h2.add(body)
  g.add(bake(h2), ball, lid('up', 1), lid('lo', -1), mB); g.userData.pu = up.uPu
  g.pose = (o, m) => { g.getObjectByName('up').rotation.x = mix(.0, -1.15, o); g.getObjectByName('lo').rotation.x = mix(.0, .95, o); g.getObjectByName('mouth').scale.set(1, Math.max(.06, m), 1) }; g.pose(0, 0); return g
}

// ---------------------------------------------------------------- the press for this chapter
const style = u => styleMaterial({
  lineW: 1.75, plates: 0, focus: [.78, .95, .43], uniforms: u,
  defs: /* glsl */`
uniform vec3 uZa,uZb,uZc; uniform vec4 uBeam,uBr,uDay; uniform float uZk;
const vec3 LIME=vec3(.776,.953,.427), LIL=vec3(.851,.722,1.), CRD=vec3(.988,.976,1.), PUR=vec3(.427,.176,.576), DP=vec3(.165,.067,.27);
vec2 qq(vec2 p){return (p-.5*uRes)/uRes.y;}
float wb2(vec2 p){return (vn(p/(38.*S)+uTick*2.3)-.5)*.022;}
float cone2(vec2 p,vec2 a,vec2 b,float ra,float rb){ p-=a;b-=a; float h=dot(b,b); if(h<(ra-rb)*(ra-rb)*1.08) return length(p-b)-rb; vec2 q=vec2(dot(p,vec2(b.y,-b.x)),dot(p,b))/h; q.x=abs(q.x); float k=ra-rb; vec2 c=vec2(sqrt(h-k*k),k); float kk=c.x*q.y-c.y*q.x; float n=dot(q,q); if(kk<0.) return sqrt(h*n)-ra; if(kk>c.x) return sqrt(h*max(0.,n+1.-2.*q.y))-rb; return dot(c,q)-ra; }
float disc(vec2 p){ return uBr.z*step(length(qq(p)-uBeam.zw)+wb2(p),uBr.y); }
float dayk(vec2 p){ return step(length(qq(p)-uDay.xy)+wb2(p)*3.*step(uDay.z,2.),uDay.z); }`,
  sky: /* glsl */`vec3 sky(vec3 d,vec2 p){
  vec2 q=vec2(dot(d,vec3(1.6,.9,.4)),dot(d,vec3(-.5,1.4,1.5))); float n=fbm(q*(1.5+uZk*.12)+vec2(uZk*3.1,uT*.012)); float h=d.y+(n-.5)*.35;
  if(dayk(p)>.5){ vec3 c=mix(LIL,vec3(.93,.86,1.),step(.02,h)); c=mix(c,CRD,step(.34,h)); float up=acos(clamp(d.y,-1.,1.)); float an=atan(d.z,d.x);
    float ray=step(.55,fract(an*11./6.2832+vn(vec2(an*3.,2.))*.4)); c=mix(c,vec3(.93,1.,.76),ray*step(.18,h)); float rp=up*(1.+.12*sin(an*5.+uT*.7)+.07*sin(an*9.-uT)); if(rp<.62){ c=mix(LIME,CRD,step(.5,fract(rp*7.-uT*.12))); if(rp<.2)c=CRD; }
    float l=abs(fract(n*8.)-.5); c=mix(c,LIL*.92,smoothstep(.06,.03,l)*step(h,.34)*.8); return c; }
  vec3 c=mix(uZa,uZb,step(.16,h)*.45+step(.5,h)*.4); float w=fwidth(n)*8.; float l=abs(fract(n*8.)-.5)*2.; float ln=smoothstep(.16+w,.16-w*.3,1.-l)*step(w,.6);
  float k=disc(p); c=mix(c,mix(uZb,uZc,.28),k); return mix(c,mix(uZb,uZc,k*.55+.12),ln*(.5+.5*k)); }`,
  world: /* glsl */`vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
  if(L>1.5) return b;
  float dy=dayk(p), k=max(disc(p),dy);
  if(k>.5){ if(dy<.5&&L<.999) L=.5+.5*dot(vec3(n.xy,sqrt(max(0.,1.-dot(n.xy,n.xy)))),vec3(-.42,.62,.4)); float sh=step(L,.47); vec3 c=mix(b,b*vec3(.66,.46,.82)+vec3(.05,.0,.09),sh); c=mix(c,mix(b,vec3(1.),.45),step(.93,L)*step(L,.999));
    if(dy>.5){ float f=step(16.,d)*.34+step(30.,d)*.3+step(52.,d)*.2; return mix(c,LIL,f); }
    float f=step(20.,d)*.4+step(34.,d)*.35; c=mix(c,uZb,f); return c*vec3(1.03,1.03,.93); }
  float v=lum(b); vec3 c=mix(uZa*1.25,uZb,.14+.4*step(.33,v)+.3*step(.62,v)); c=mix(c,uZa,step(L,.47)*.55); return mix(c,uZa,step(14.,d)*.45+step(26.,d)*.35); }`,
  line: /* glsl */`vec3 lineCol(float d){ vec2 p=gl_FragCoord.xy; if(dayk(p)>.5) return mix(DP,PUR,step(24.,d)*.6); if(disc(p)>.5||d<1.7) return vec3(.075,.02,.13); return mix(uZc,mix(uZa,uZb,.6),smoothstep(5.,30.,d)); }`,
  post: /* glsl */`vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){ if(raw>.5||he>.5||uBr.z<.5||dayk(p)>.5) return c;
  float dd=cone2(qq(p),uBeam.xy,uBeam.zw,uBr.x,uBr.y)+wb2(p); float dk=length(qq(p)-uBeam.zw)+wb2(p)-uBr.y;
  if(dk>0.&&dd<0.&&d>.9){ c=mix(c,uZc,.3+.16*step(dd,-.045)); c=mix(c,LIME,step(-.006,dd)*.55); } 
  c=mix(c,vec3(.93,1.,.72),step(abs(dk+.004),.0045)*.9); return c; }`,
})
// night colours by depth: [deep, mid, line]
const Z = [['#12042a', '#3a1766', '#a06cf0'], ['#04172a', '#114a58', '#4fd6b8'], ['#140a3c', '#33249a', '#9d8bff'], ['#260a2c', '#7a2350', '#ff8a5a'], ['#17062e', '#4d1c80', '#c78bff'], ['#04201e', '#15553f', '#9fe860'], ['#28042a', '#7a1660', '#ff5a9c'], ['#0a0c38', '#2a2c98', '#7f93ff'], ['#0b0218', '#2c0f52', '#8a4fd0'], ['#0b0218', '#2c0f52', '#8a4fd0']].map(z => z.map(c => new THREE.Color(c)))
const NAMES = ['LIVE MAP', 'FORUMS', 'DATA LEAKS', 'CREDENTIALS', 'BOTNET DATA', 'PHISHING', 'WEBSITES HACKED']
const SCR = ['st-08', 'ui-04_forum_drawer', 'ui-08_leak_filled', 'ui-09_cred', 'ui-11_bot', 'ui-15_phish_cards', null]
const SGN = [LIME, '#9d8bff', '#ffb36a', LILAC, LIME, PINK, '#7f93ff'], AWN = [TEAL, '#7c5cff', '#e8743a', PURP, '#3f8f6a', '#c04a8a', '#5a6cff']
const ST = [.135, .201, .267, .333, .399, .465, .531], ANG = i => i * 1.15, SY = i => -17 - i * 10.6
const at = (i, x, y, z) => V(x, y, z).applyAxisAngle(UP, ANG(i)).add(V(0, 0, -7).applyAxisAngle(UP, ANG(i))).add(V(0, SY(i), 0))
const FLIP = .83, SW = V(2.2, F, 24)               // the switch

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 3000), r = rng(77); scene.add(cam)
  const u0 = { uZa: { value: Z[0][0].clone() }, uZb: { value: Z[0][1].clone() }, uZc: { value: Z[0][2].clone() }, uZk: { value: 0 }, uBeam: { value: new THREE.Vector4() }, uBr: { value: new THREE.Vector4(.02, .3, 0, 0) }, uDay: { value: new THREE.Vector4() } }
  // surface, pit walls, floor
  const surf = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M('#1b0838', LILAC, 0, 1, { side: 2, glsl: 'float d=length(vW.xz-vec2(0.,-.6)); float a=atan(vW.z,vW.x); float k=step(.72,fract(d*.42+.16*sin(a*5.)+.1*sin(a*11.)-uTime*.25)); k*=step(d,13.); col=mix(col,uColor2,k); id+=k*.03; if(k>.5&&d<13.)L=1.6;' })); surf.rotation.x = -PI / 2; scene.add(surf)
  const rk = new THREE.IcosahedronGeometry(1, 2); { const p = rk.attributes.position; for (let i = 0; i < p.count; i++) { const k = .8 + .3 * Math.abs(Math.sin(p.getX(i) * 4.1 + p.getY(i) * 3.3 + p.getZ(i) * 3.7)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k) } rk.computeVertexNormals() }
  const wall = []; for (let i = 0; i < 230; i++) { const t = r() * PI * 2, y = -4 - i / 230 * 94, R = 13.5 + r() * 5, s = 2 + r() * 2.4, z = Math.cos(t) * R; if (y < F + 17 && (z > 4 || z < -4)) continue; wall.push({ p: [Math.sin(t) * R, y, z], s: [s, s * (.7 + r()), s], r: [r() * .6, r() * 6, r() * .6], c: ['#ffffff', '#dcc6ff', '#f0d8ff'][r() * 3 | 0] }) }
  for (let z = 4; z < 60; z += 2.6) for (const s of [-1, 1]) { const q = 1.6 + r() * 2.2; wall.push({ p: [s * (8 + r() * 4), F + .4 + r() * 2, z], s: [q, q * (.8 + r() * 1.4), q], r: [r(), r() * 6, r()], c: '#e6d2ff' }) }
  scene.add(instances(rk, M('#8f5bd0', '#6d2d93', 2, 1.5, dayc(CARD, '#dcc0ff')), wall))
  const fl = new THREE.PlaneGeometry(90, 120, 45, 60); fl.rotateX(-PI / 2); { const p = fl.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, (Math.sin(x * .7) * Math.cos(z * .5) * .22 + Math.max(0, Math.abs(x) - 5) * .12)) } fl.computeVertexNormals() } const floor = new THREE.Mesh(fl, M('#b98cf0', '#9a63dc', 7, [2.6, 1.1], dayc('#eafccb', LIME))); floor.position.set(0, F, 20); scene.add(floor)
  // bones to swim through, weed to swim over
  const ribG = new THREE.TorusGeometry(4.6, .27, 9, 26, PI * 1.16); ribG.rotateZ(-PI * .08); const ribs = [[6, 10, 14, 18], [29.5, 33, 36.5, 40, 43.5]].map(l => { const m = instances(ribG, M('#fff6e0', '#c9a6f0', 8, [16, 1], { uv: 1 }), l.map((z, i) => ({ p: [0, F + .4, z], r: [(i % 2 - .5) * .16, (i % 3 - 1) * .1, (i % 2 - .5) * .1], s: [1, 1.05 + (i % 3) * .1, 1.2] }))); scene.add(m); return m })
  const rb = [[6, 10, 14, 18], [29.5, 33, 36.5, 40, 43.5]].map(l => { const m = instances(new THREE.SphereGeometry(1, 10, 8), lit('#ffffff'), l.flatMap((z, i) => Array.from({ length: 9 }, (_, k) => { const a = (k + .5) / 9 * PI; return { p: [Math.cos(a) * 4.15, F + .4 + Math.sin(a) * 4.35 - (k % 2) * .16, z + .1], s: [.11, .15, .11], c: [LIME, '#fff3b0', PINK, LILAC][(k + i) % 4] } }))); scene.add(m); return m })
  const weedG = taper([[0, 0, 0], [.25, .8, .1], [-.2, 1.6, 0], [.15, 2.5, -.1]], .2, .03, dark, 14, 6).geometry, wl = []; for (let i = 0; i < 130; i++) { const s = r() < .5 ? -1 : 1, q = .5 + r() * 1.1; wl.push({ p: [s * (3.3 + r() * 6), F, 1 + r() * 50], s: [q, q, q], r: [0, r() * 6, 0], c: [LIME, '#2f9c8a', PINK, '#7c5cff'][r() * 4 | 0] }) } for (let i = 0; i < 7; i++) for (let k = 0; k < 9; k++) { const q = .4 + r() * .6, p = at(i, (r() - .5) * 9, -2.4, -.5 - r() * 2.5); wl.push({ p: p.toArray(), s: [q, q, q], r: [0, r() * 6, 0], c: [LIME, '#2f9c8a', PINK][r() * 3 | 0] }) }
  scene.add(instances(weedG, M('#ffffff', '#d8c8ff', 8, [1, 9], { uv: 1 }), wl))

  // seven stalls
  const jarM = things.map((t, k) => ink({ pat: 4, map: jarTex(...t), side: 2, flat: 1 })), jars = things.map(() => []), lids = [], wood = M('#a8602f', '#6e3420', 7, [1.5, .24]), post = M('#6e3420', '#a8602f', 8, [1, 9], { uv: 1 }), rock = M('#8f5bd0', '#6d2d93', 2, 1.5), wire = M('#1a0730'), bulbs = []
  const jar = (p, s, k, ry) => { jars[k].push({ p: p.toArray(), s: [s, s, s], r: [0, ry, 0] }); lids.push({ p: [p.x, p.y + s * .56, p.z], s: [s, s, s], c: [LIME, PINK, '#ffb36a'][k % 3] }) }
  const traders = T.map(f => { const g = f(), b = bake(g); return b }), stalls = [], lurePos = V(), bots = []
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(), sd = i % 2 ? 1 : -1, awn = M(AWN[i], CARD, 8, [9, 1], { uv: 1 }); g.position.copy(at(i, 0, 0, 0)); g.rotation.y = ANG(i)
    const s = new THREE.Group(); s.add(rbox(8.4, .3, 1.5, .1, wood, 0, -1.55, 1.1), rbox(8, .9, .3, .08, wood, 0, -2.1, 1.5)); { const k = sph(1, rock, 0, -3.6, -.4, 5.6, 1.5, 3); s.add(k) } for (const x of [-4.1, 4.1]) s.add(cyl(.13, .17, 5.6, post, x, .4, .6, 10)); s.add(cyl(.1, .1, 8.8, post, 0, 3.15, .6, 10)); s.children.at(-1).rotation.z = PI / 2
    for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .1, 16, 1, false, 0, PI), awn); c.rotation.set(PI / 2, PI / 2, 0); c.rotation.set(PI / 2, 0, 0); c.rotation.z = 0; c.position.set((k - 4) * .96, 3.08, .82); c.rotateY(PI / 2 + PI); s.add(c) }
    // the thing each depth is about
    if (i === 0) for (let k = 0; k < 6; k++) { const x = -3.9 + k * .5 + (k > 2 ? 4.4 : 0), h = .5 + (k % 3) * .22; s.add(cone(.17, .5, M(k % 2 ? PINK : LIME), x, -1.1 + h * .1, 1.3, PI), sph(.24, M(k % 2 ? PINK : LIME), x, -.76 + h * .1, 1.3, 1, 1, 1, 14, 10)) }
    if (i === 2) for (const x of [-4.4, 3.4]) { s.add(cyl(.55, .55, 1.3, M('#7a2350', '#ffb36a', 8, [10, 1], { uv: 1 }), x, -.75, .4, 18), taper([[x, -.5, .9], [x + .1, -.5, 1.3], [x + .1, -1.3, 1.95], [x + .3, -2.6, 1.95]], .2, .3, lit(LIME), 14, 8)) }
    if (i === 6) { const c = M(CARD); for (let k = 0; k < 7; k++) s.add(cone(.16, .5 + (k % 3) * .2, c, -3.6 + k * .42, -1.2, 1.35, (k - 3) * .1, 0, (k % 2 - .5) * .9, 3)) }
    const b = bake(s); g.add(b)
    const tr = traders[i]; tr.position.set(sd * -2.35, [.5, .25, .1, .25, .75, .15, .1][i], .1); tr.y0 = tr.position.y; tr.scale.setScalar([.95, 1.08, .95, 1.0, .95, .95, .82][i]); g.add(tr)
    // a real screen on the wall
    let bd; if (SCR[i]) bd = real(`darkintel360/${SCR[i]}.webp`, 2.75, { frame: SGN[i], pad: .05 }); else { bd = new THREE.Group(); const t = canvasTex(1280, 800, (c, w, h) => { c.fillStyle = CARD; c.fillRect(0, 0, w, h); c.fillStyle = '#1b0733'; c.fillRect(0, 0, w, 90); for (let k = 0; k < 3; k++) { c.fillStyle = [PINK, '#ffb36a', LIME][k]; c.beginPath(); c.arc(60 + k * 52, 45, 17, 0, 7); c.fill() } c.fillStyle = LILAC; c.fillRect(70, 150, 520, 300); c.fillRect(680, 160, 500, 44); c.fillRect(680, 240, 430, 28); c.fillRect(680, 300, 470, 28); c.fillRect(70, 520, 340, 200); c.fillRect(470, 520, 340, 200); c.fillRect(870, 520, 340, 200); c.save(); c.translate(w / 2, h / 2 + 30); c.rotate(-.13); c.font = '250px "Bangers"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 44; c.strokeStyle = '#1b0733'; c.strokeText('INKED BY ME', 0, 0, 1100); c.fillStyle = PINK; c.fillText('INKED BY ME', 0, 0, 1100); c.restore(); c.fillStyle = PINK; for (let k = 0; k < 9; k++) c.fillRect(190 + k * 108, 500, 15, 70 + (k * 67) % 190); c.strokeStyle = '#1b0733'; c.lineWidth = 9; for (let k = 0; k < 11; k++) { const a = k * .571; c.beginPath(); c.moveTo(1040, 230); c.lineTo(1040 + Math.cos(a) * 120, 230 + Math.sin(a) * 100); c.lineTo(1040 + Math.cos(a + .2) * 330, 230 + Math.sin(a + .2) * 280); c.stroke() } }); bd.add(flat(t, 2.75), box(4.65, 3, .1, M(SGN[6]), 0, 0, -.08)) }
    bd.position.set(sd * 1.95, .55, .35); bd.rotation.set(0, sd * -.12, sd * .03); g.add(bd); g.bd = bd
    const sg = flat(signTex(i + 1, NAMES[i], SGN[i]), 1.0, { glow: 1, flat: 0 }); sg.position.set(sd * -1.9, 2.5, 1.05); sg.rotation.z = sd * .035; g.add(sg)
    // jars on every counter
    const nj = i === 3 ? 12 : 5; for (let k = 0; k < nj; k++) jar(at(i, i === 3 ? -4 + k * .74 : sd * (.3 + k * .78), -1.4 + .42 * (i === 3 ? 1 : .9), 1.35 + (k % 2) * .16), i === 3 ? .82 : .7, (k + i) % 5, ANG(i) - PI / 2 + (r() - .5) * .3)
    if (i === 3) for (let k = 0; k < 5; k++) jar(at(i, 4.6 - k * .02, -.55 + k * .9, .3), .7, k, ANG(i) - PI / 2)
    if (i === 4) { const face = canvasTex(256, 176, (c, w, h) => { c.fillStyle = '#0c2a22'; c.fillRect(0, 0, w, h); c.strokeStyle = PINK; c.lineWidth = 20; c.lineCap = 'round'; for (const x of [70, 186]) { c.beginPath(); c.moveTo(x - 26, 50); c.lineTo(x + 26, 102); c.moveTo(x + 26, 50); c.lineTo(x - 26, 102); c.stroke() } c.beginPath(); c.moveTo(86, 140); c.lineTo(170, 140); c.stroke() }), q = new THREE.Group(), sh = M('#cfd8e6'); q.add(rbox(.72, .5, .06, .03, sh, 0, .5, 0), rbox(.72, .07, .5, .03, sh, 0, .2, .26)); for (const s2 of [-1, 1]) for (let k = 0; k < 3; k++) q.add(taper([[s2 * .3, .2, .1 + k * .16], [s2 * .58, .34, .1 + k * .18], [s2 * .7, -.04, .1 + k * .2]], .05, .03, M(PINK), 8, 6)); const cq = bake(q), fm = ink({ pat: 4, map: face, glow: 1 }), fg = new THREE.PlaneGeometry(.62, .42); fg.translate(0, .5, .04)
      const L = []; for (let k = 0; k < 6; k++) L.push({ p: [sd * -1 * (3.9 - k * .78), -1.36, 1.5 + (k % 2) * .16], r: [0, (k % 3 - 1) * .15, 0] }); for (const m of cq.children) { const im = instances(m.geometry, m.material, L); g.add(im); bots.push(im) } const fi = instances(fg, fm, L); g.add(fi); bots.push(fi); const st = new THREE.Group(); L.forEach((l, k) => st.add(tube([[l.p[0], -.7, 1.5], [l.p[0] * .98, .2, 1.3], [tr.position.x + (k < 3 ? -1.65 : 1.65), 1.5, 1]], .032, lit(LIME), 8, 6))); g.add(bake(st)) }
    if (i === 5) { const c = canvasTex(520, 640, (c, w, h) => { c.fillStyle = '#fffbe0'; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 44); c.fill(); c.lineWidth = 24; c.strokeStyle = INKC; c.stroke(); c.fillStyle = INKC; c.textAlign = 'center'; c.font = '116px "Bangers"'; c.fillText('LOG IN', w / 2, 160); c.lineWidth = 12; c.strokeRect(66, 214, 388, 84); c.strokeRect(66, 330, 388, 84); c.font = '700 56px "Comic Neue"'; c.fillText('j***@***.com', w / 2, 274); c.fillText('********', w / 2, 402); c.fillStyle = PINK; c.beginPath(); c.roundRect(66, 460, 388, 120, 30); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '86px "Bangers"'; c.fillText('TRUST ME', w / 2, 552) }), lu = new THREE.Group(), cd = flat(c, .56, { glow: 1, flat: 0 }), hk = tube([[0, .62, 0], [0, .38, 0], [.0, .33, .0]], .02, M(LIME), 8, 6), hh = tube([[0, -.3, .0], [0, -.42, .0], [.12, -.5, 0], [.22, -.4, 0], [.2, -.28, 0]], .025, M(LIME), 16, 6); lu.add(cd, hk, hh); lu.position.set(sd * -.36, .42, 4.2); g.lure = lu; g.add(lu); const x = tr.position.x; g.add(bakeOne(taper([[x, 1.6, -.2], [x * .95, 2.6, 1.2], [mix(x, lu.position.x, .55), 2.1, 3], [lu.position.x, 1.0, 4.2]], .12, .025, M('#c04a8a', DEEP, 8, [1, 12], { uv: 1 }), 34, 8))); lurePos.copy(at(5, lu.position.x - .16, .34, 4.3)) }
    // strings of lights
    for (const [a, b2] of [[[-4.1, 3.1, .6], [4.1, 3.1, .6]], [[-4.1, 3, .7], [-8.5, 5, -2]], [[4.1, 3, .7], [8.5, 5.4, -2]]]) { const pts = []; for (let k = 0; k <= 10; k++) { const q = k / 10, p = [mix(a[0], b2[0], q), mix(a[1], b2[1], q) - Math.sin(q * PI) * .55, mix(a[2], b2[2], q) + .25]; pts.push(p); if (k % 2) bulbs.push({ p: at(i, p[0], p[1] - .13, p[2]).toArray(), s: [.1, .13, .1], c: [LIME, '#fff3b0', PINK, LILAC][(k + i) % 4] }) } g.add(tube(pts, .02, wire, 20, 4)) }
    scene.add(g); stalls.push(g)
  }
  function bakeOne(m) { return m }
  const jg = new THREE.CylinderGeometry(.42, .42, 1, 22, 1, true), lg = new THREE.CylinderGeometry(.45, .45, .16, 18); jars.forEach((l, k) => scene.add(instances(jg, jarM[k], l))); scene.add(instances(lg, M('#ffffff'), lids), instances(new THREE.SphereGeometry(1, 10, 8), lit('#ffffff'), bulbs))
  // the first thing the lamp finds
  const bill = new THREE.Group(), BA = -1.0; { const b = real('darkintel360/cover.webp', 3.9, { frame: '#6e3420', pad: .04 }); bill.add(b); const p = V(0, -7.4, -6.6).applyAxisAngle(UP, BA); bill.position.set(p.x, -7.4, p.z); bill.rotation.set(.04, BA, .07); for (const s of [-1, 1]) bill.add(tube([[s * 2.6, 1.9, 0], [s * 2.8, 5, 0], [s * 3.4, 10, 0]], .06, post, 10, 6)) } scene.add(bill)
  // small fry
  const fish = (() => { const g = new THREE.Group(), a = M('#ffffff'); g.add(sph(.3, a, 0, 0, 0, .45, .7, 1.2, 14, 10), cone(.2, .36, a, 0, 0, -.45, PI / 2, 0, 0, 4)); return bake(g).children[0] })(), school = new THREE.Group(), fl1 = [], fl2 = []; for (let i = 0; i < 70; i++) { const t = r() * PI * 2, R = 7.5 + r() * 5, y = -6 - r() * 84, s = .6 + r() * 1.1, c = Math.cos(t), n = Math.sin(t); fl1.push({ p: [n * R, y, c * R], s: [s, s, s], r: [0, t + PI / 2, 0], c: ['#7c5cff', PINK, TEAL, '#ffb36a'][i % 4] }); for (const q of [-1, 1]) fl2.push({ p: [n * (R + q * .13 * s) + c * .2 * s, y + .06 * s, c * (R + q * .13 * s) - n * .2 * s], s: [.07 * s, .07 * s, .07 * s] }) } school.add(instances(fish.geometry, fish.material, fl1), instances(new THREE.SphereGeometry(1, 8, 6), lit(LIME), fl2)); scene.add(school)
  // bubbles: drawn rings that always face you
  const bubT = canvasTex(256, 256, g => { g.lineWidth = 20; g.strokeStyle = '#efe2ff'; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke(); g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.arc(128, 128, 72, 3.5, 4.5); g.stroke() }), NB = 120, bub = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), ink({ pat: 4, map: bubT, glow: 1 }), NB), bb = Array.from({ length: NB }, () => [r(), r(), r(), r(), r()]); bub.frustumCulled = false; scene.add(bub)

  // the big one, its arms, and the switch
  const G = giant(); scene.add(G)
  const armM = M('#7a3fc0', LIME, 4, [3, 30], { uv: 1, ...dayc('#c79bff', PINK), glsl: 'if(col.g>.8&&uDy<.5) L=1.6;' }), armG = taper([[0, 0, 0], [.5, .3, .2], [-.4, .2, .45], [.3, -.1, .75], [0, 0, 1]].map(p => [p[0], p[1], -p[2] * 1]), .02, .02, armM, 60, 10).geometry
  const lunge = [0, 1, 2, 3].map(i => { const s = i % 2 ? 1 : -1, m = taper([[s * 1.4, 0, -16], [s * 2.2, .7, -10], [s * 1.0, -.4, -5], [s * 1.7, .4, -1.8], [s * (i < 2 ? .7 : 1.2), .9, 0]], .85, .1, armM, 50, 12); scene.add(m); return m })
  const pull = (() => { const n = 40, m = taper(Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [Math.sin(k * 9) * .55 * k, Math.sin(k * 7) * .3 * k - k * .2, -k * 12] }), .055, 1.0, armM, 60, 12); scene.add(m); return m })()
  const coil = (() => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(.056 + i * .004, .02, 9, 24), M('#9a5fe0', LIME, 4, [14, 2], { uv: 1, id: 2.9 })); c.position.z = .02 + i * .036; c.rotation.set(.2, .12, i); g.add(c) } return g })()
  const sw = new THREE.Group(), lever = new THREE.Group(); { const slab = M('#4a2280', '#6530a4', 5, .32, dayc(CARD, LILAC)), cop = M('#e8743a', '#a63a5e', 8, .12), s = new THREE.Group(); s.add(rbox(2.5, 3.5, .34, .1, slab, 0, 1.75, 0), rbox(2.8, .4, .9, .1, M(PURP), 0, .2, 0)); for (const x of [-.62, .62]) { for (const y of [2.95, 1.05]) s.add(rbox(.12, .5, .34, .03, cop, x - .11, y, .3), rbox(.12, .5, .34, .03, cop, x + .11, y, .3)); s.add(rbox(.42, .3, .4, .05, cop, x, 2, .3)) } for (const x of [-1.05, 1.05]) for (const y of [.65, 3.25]) s.add(sph(.09, cop, x, y, .2, 1, 1, .6, 12, 8)); s.add(tube([[-.62, .8, .2], [-1.1, .5, .5], [-2, .1, .6], [-3.4, .1, .2]], .09, dark, 20, 8), tube([[.62, .8, .2], [1.2, .5, .6], [2, .1, .5], [3.5, .12, -.4]], .09, dark, 20, 8)); sw.add(bake(s)); sw.position.copy(SW)
    const pl = canvasTex(700, 170, (g, w, h) => { g.fillStyle = LIME; g.fillRect(0, 0, w, h); g.lineWidth = 14; g.strokeStyle = INKC; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = INKC; g.font = '112px "Bangers"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('THE LIGHT', w / 2, h / 2 + 8) }), pm = flat(pl, .36, { glow: 1, flat: 0 }); pm.position.set(0, 3.72, .1); sw.add(pm)
    const l = new THREE.Group(); for (const x of [-.62, .62]) l.add(rbox(.09, 1.02, .13, .03, cop, x, .5, 0)); const bar = cyl(.034, .034, 1.75, M('#c2255e'), 0, 1.0, 0, 14); bar.rotation.z = PI / 2; l.add(bar); for (const x of [-.9, .9]) l.add(sph(.075, M(LIME), x, 1.0, 0, 1, 1, 1, 14, 10)); const lb = bake(l); lever.add(lb); lever.position.set(0, 2, .32); sw.add(lever); scene.add(sw) }
  const BAR = th => V(SW.x, SW.y + 2 + Math.cos(th), SW.z + .32 + Math.sin(th))

  // with the light on
  const shy = new THREE.Group(); scene.add(shy); const blushT = canvasTex(200, 110, g => { g.fillStyle = PINK; g.beginPath(); g.ellipse(100, 55, 88, 42, 0, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 9; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(66 + i * 34, 36); g.lineTo(52 + i * 34, 76); g.stroke() } }), blush = ink({ pat: 4, map: blushT, flat: 1, side: 2 })
  const TAGS = ['SALE', 'SORRY', 'FREE', 'OOPS', 'REDUCED', 'AS IS', 'LAST ONE'], SP = [[-4.0, 19.6], [-2.6, 17.4], [-5.6, 21.6], [.6, 18.2], [-6.6, 18], [2.9, 19.4], [-3.6, 22.6]]
  const minis = traders.map((tr, i) => { const g = new THREE.Group(), c = tr.clone(true), d = tr.userData, s = 1.75 / d.h; c.position.set(0, 0, 0); c.scale.setScalar(1); g.add(c); for (const q of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(.55, .3), blush); b.position.set(q * d.cheek[0], d.cheek[1], d.cheek[2] + .14); g.add(b) } const t = flat(tagTex(TAGS[i]), 1.15); t.position.set(.35, d.low + .25, 1.75); t.rotation.z = -.12; g.add(t); g.scale.setScalar(s); g.position.set(SP[i][0], F - d.low * s + .55, SP[i][1]); g.y0 = g.position.y; g.lookAt(-.7, g.position.y, 28); shy.add(g); return g })
  const lil = new THREE.Group(), g2 = G.clone(true); { g2.position.set(0, 0, 0); g2.getObjectByName('up').rotation.x = -.62; g2.getObjectByName('lo').rotation.x = .5; g2.getObjectByName('mouth').scale.set(.42, .13, 1); { const f = (c) => M(c, c, 0, 1, dayc(c)), A1 = f('#c79bff'), A2 = f('#ffb3d0'), A3 = f('#9a5fe0'); const sw2 = n => o => { if (o.isMesh && o.material.uniforms.uColor2 && o.material.uniforms.uPt?.value) o.material = n; else if (o.isMesh && o.material.uniforms.uColor.value.getHexString() === '1c0833') o.material = A3 }; g2.children.forEach(o => { if (o.name === 'ball' || o.name === 'mouth') return; o.traverse(sw2(o.name ? A2 : A1)) }) } lil.add(g2); for (const q of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.4), blush); b.position.set(q * 4.3, -3.2, 2.2); lil.add(b) } const t = flat(tagTex('NOT SCARY'), 5.4); t.position.set(6.0, -5.8, 5.7); t.rotation.z = -.1; lil.add(t, taper([[5, -7, -3], [8.6, -8.4, 0], [9.2, -5.4, 3.0], [3.9, -5.4, 3.9]], .9, .45, armM, 24, 9), taper([[-5, -7, -3], [-8.4, -8.6, 0], [-7, -7, 3.4], [-4.4, -4.6, 3.2]], .9, .3, armM, 24, 9)); lil.scale.setScalar(.062); shy.add(lil) }
  const LP = V(-.85, F + 1.6, 24); lil.position.copy(LP)
  const fin = real('darkintel360/st-14.webp', 5.2, { frame: LIME, pad: .03 }); fin.position.set(-1.9, F + 5.5, 12.5); fin.rotation.set(-.05, .06, -.03); shy.add(fin)

  // the lamp: grip in the fist, head above it. One in the hand, one that gets away.
  const lampG = () => { const g = new THREE.Group(), y = M('#e8743a', '#a63a5e', 0, 1, { id: 2.55 }), k = M('#2a1145', '#2a1145', 0, 1, { id: 2.6 }), l = M('#f6ffd0', LIME, 0, 1, { id: 2.7, glsl: 'L=1.6;' }), s = new THREE.Group(), c = (a, b, h, m, z) => { const o = cyl(a, b, h, m, -.115, -.035, z, 24); o.rotation.x = -PI / 2; s.add(o) }
    s.add(rbox(.13, .042, .05, .016, k, 0, -.035, -.088)); c(.05, .046, .13, y, -.09); c(.072, .05, .05, k, -.175); c(.076, .076, .022, y, -.208); c(.062, .062, .012, l, -.222); c(.036, .046, .03, k, -.012); for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2, o = rbox(.012, .012, .1, .004, k, -.115 + Math.cos(t) * .05, -.035 + Math.sin(t) * .05, -.09); s.add(o) } return bake(s) }
  const R = hand(1), L = hand(-1); cam.add(R, L); const lamp = lampG(), lost = lampG(); R.add(lamp); scene.add(lost); L.add(coil); coil.visible = false
  const held = new THREE.Group(); { const j = new THREE.Mesh(new THREE.CylinderGeometry(.058, .058, .15, 26, 1, true), ink({ pat: 4, map: jarM[0].uniforms.uMap.value, side: 2, raw: 1 })), l = cyl(.062, .062, .025, M(LIME, LIME, 0, 1, { id: 2.85 }), 0, .085, 0, 24), b = cyl(.061, .061, .016, M('#2a1145', '#fff', 0, 1, { id: 2.82 }), 0, -.08, 0, 24); held.add(j, l, b); held.j = j } scene.add(held)
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, 60, 8, 60), M('#ffb36a', '#7a2350', 0, 1, { id: 2.5, glsl: 'float s=step(.5,fract(vW.y*9.+atan(vNl.z,vNl.x)*.32)); col=mix(col,uColor2,s*.75); id=2.5+s*.02;' })); scene.add(rope)

  // lettering
  const stk = (t, h, o, p, ry = 0) => { const s = sticker(sfxTex(t, o), h); s.position.copy(p); s.ry = ry; s.rotation.y = ry; scene.add(s); return s }
  const s0 = sticker(sfxTex('BLOOOP', { fill: LIME, fill2: '#4fd6b8' }), .34); s0.position.set(.1, .2, -1.1); cam.add(s0)
  const s1 = stk('psst!', .8, { fill: '#fff', fill2: '#9d8bff', grow: 0, size: 220 }, at(1, -.6, 1.75, 1.6), ANG(1)), s2 = stk('drip drip', .75, { fill: LIME, fill2: '#ffb36a', grow: 0, size: 200 }, at(2, 3.0, 1.35, 1.6), ANG(2))
  const s4 = sticker(sfxTex('GLOMP!', { fill: '#fff', fill2: PINK }), .3), s5 = sticker(sfxTex('HNNNGH', { fill: '#fff', fill2: LIME, grow: .5 }), .2), s6 = sticker(sfxTex('CLUNK!', { fill: LIME, fill2: '#fff', size: 320 }), .42); s4.position.set(.22, .24, -1); s5.position.set(-.5, .02, -1); s6.position.set(.1, .26, -1); cam.add(s4, s5, s6)
  const s7 = stk('boop', .27, { fill: '#fff', fill2: LILAC, grow: .1, size: 200 }, V(-.36, F + 2.08, 24.35), 0)

  // ---------------------------------------------------------------- the ride
  const dir = i => V(0, 0, -1).applyAxisAngle(UP, ANG(i)), K = [[0, 0, 5, .6, -1.3, -1.0, 0, 84], [.022, 0, 1, .3, -1.35, -1.0, .1, 92], [.045, 0, -4.5, 0, -.9, -1.0, -.12, 84], [.07, 0, -6.8, 0, -.1, -1.0, .04, 72], [.1, 0, -7.6, 0, .02, -1.0, .0, 68]]
  ST.forEach((s, i) => { const d = dir(i), y = SY(i), q = i % 2 ? 1 : -1, back = 1.35; K.push([s - .037, d.x * -.6, y + 6.4, d.z * -.6, -.82, ANG(i) - .62, q * .17, 82]); K.push([s - .016, d.x * back, y + .75, d.z * back, -.05, ANG(i) + q * .05, q * -.03, 70]); K.push([s + .016, d.x * (back + .35), y + .35, d.z * (back + .35), .0, ANG(i) - q * .1, q * .02, 66]) })
  const Y = PI * 2; K.push([.558, 0, F + 13, 0, -.85, Y + .2, .12, 80], [.588, 0, F + 6.2, .8, -.12, Y, 0, 70], [.606, 0, F + 6, .4, .0, Y, .03, 64], [.614, 0, F + 6, .9, .04, Y, -.04, 80], [.65, 0, F + 5.9, 1.5, .0, Y, .05, 72],
    [.664, .4, F + 4.4, 3.5, -.25, PI + .5, -.45, 92], [.68, .9, F + 2.4, 13, -.05, PI, .22, 96], [.698, -.9, F + 2.1, 24, .02, PI + .08, -.22, 98], [.716, .3, F + 2.3, 34, .05, PI - .05, .1, 92], [.7225, .2, F + 2.2, 34.4, .2, PI + 1.1, -.2, 98],
    [.729, 0, F + 1.9, 34.2, .1, Y - .1, .25, 92], [.75, .4, F + 1.2, 30.5, .16, Y + .04, -.2, 96], [.766, 1.5, F + 1.7, 26.7, .12, Y - .1, .12, 86])
  const TH = track([[.76, .5], [.8, .5], [.808, .62], [.818, .95], [.826, 1.75], [FLIP, 2.45], [1, 2.45]])
  for (const [u, th, dy, dz, p, ro, fv] of [[.785, .5, .16, .78, .12, .0, 80], [.8, .5, .16, .76, .1, .04, 78], [.812, .72, .22, .72, -.04, -.1, 70], [.82, 1.12, .3, .72, -.22, .08, 72], [FLIP, 2.45, .72, .72, -.3, .0, 80]]) { const b = BAR(th); K.push([u, b.x, b.y + dy, b.z + dz, p, Y, ro, fv]) }
  K.push([.846, .3, F + 2.5, 28.6, .06, Y + .1, .0, 86], [.874, -.7, F + 2.35, 28.2, .02, Y + .02, .03, 76], [.892, -.85, F + 1.8, 25.5, -.08, Y - .02, -.03, 64], [.915, -.85, F + 1.8, 25.35, -.08, Y - .02, .02, 62], [.934, -.8, F + 2.2, 26.6, .55, Y + .5, .06, 78], [.955, -.6, F + 8, 27.5, 1.02, Y + 1.7, -.1, 88], [1, .8, F + 40, 30, 1.2, Y + 2.7, .08, 84])
  const path = track(K)
  // where the lamp looks: x, y, z in the world, then the size of the pool of light
  const A = [[0, 0, -12, 0, .16], [.05, 0, -14, -2, .2]], bp = bill.position; A.push([.068, bp.x, -9, bp.z, .24], [.082, bp.x, -7.2, bp.z, .42], [.102, bp.x, -7.6, bp.z, .44])
  ST.forEach((s, i) => { const q = i % 2 ? 1 : -1, a = at(i, q * -2.2, .5, 1), b = at(i, q * 1.7, .5, .5), c = at(i, 0, -3, 1); A.push([s - .032, c.x, c.y, c.z, .2], [s - .016, a.x, a.y, a.z, .33], [s - .005, a.x, a.y, a.z, .34], [s + .007, b.x, b.y, b.z, .43], [s + .018, b.x, b.y, b.z, .44]) })
  A.push([.562, 0, F, -4, .2], [.59, 2.6, F + 4, -4, .22], [.604, 0, F + 6.4, -3.6, .24], [.65, .2, F + 6, -3.6, .27], [.664, 0, F + 2, 14, .28], [.7, 0, F + 2, 34, .32], [.716, 0, F + 2, 44, .32], [.728, -2.2, F + 4.6, 21, .4], [.738, -2.2, F + 4.6, 20, .42])
  const aim = track(A), gz = track([[.6, -6.8], [.655, -6.6], [.7, 8], [.728, 21.5], [.75, 17], [.766, 14.2], [.8, 12.8], [FLIP, 13.6]])
  const lp = track([[.738, 0, 0, 0, 0], [.748, .5, 1, 5, 1], [.766, 1, 0, 11, 1]]), lampA = V(), lampB = V(), LREST = V(3.62, F + .5, 25.15)
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = V(), v2 = V(), v3 = V(), mm = new THREE.Matrix4(), sc = V(), GRIP = V(0, -.035, -.088)
  let sq = 1
  const lerpK = (a, b, k) => a.map((x, i) => mix(x, b[i], k))
  // the key that puts a fist round a point in the world
  function hold(side, p, qw, pose) { q1.copy(cam.quaternion).invert(); v.copy(p).sub(cam.position).applyQuaternion(q1); q2.copy(q1).multiply(qw); v2.copy(GRIP).applyQuaternion(q2); v.sub(v2); e.setFromQuaternion(q2, 'YXZ'); return [v.x * side / sq, v.y, v.z, e.x, e.y * side, e.z * side, ...pose] }
  // a finger on a thing: the arm always comes in from its own side
  const poke = (p, reach) => { v.copy(p).applyMatrix4(mm.copy(cam.matrixWorldInverse)); if (v.length() > reach) v.setLength(reach); return [-(v.x - .115) / sq, v.y - .07, v.z + .15, .38, .62, -.5, ...P.point] }
  const FR = { up: [.3, .02, -.55, 1.1, .1, -.3, ...P.open], dive: [.16, -.13, -.62, .3, .2, -.2, ...P.reach], low: [.36, -.3, -.5, .3, .2, -.6, ...P.relax], palm: [.25, -.02, -.5, 1.25, .1, .1, ...P.open], reach: [.12, .02, -.72, .25, -.05, -.4, ...P.reach] }
  const fl8 = track([[0, ...FR.dive], [.03, ...FR.dive], [.045, .3, .1, -.5, 1.2, .2, .2, ...P.open], [.06, ...FR.low], [.57, ...FR.low], [.595, .3, -.22, -.55, .7, .3, -.2, ...P.relax], [.612, .24, .0, -.42, 1.3, .1, .15, ...P.open], [.648, .27, -.04, -.45, 1.25, .2, .1, ...P.open], [.662, ...FR.low], [.716, ...FR.low], [.723, .32, .0, -.56, .9, .15, -.3, ...P.open], [.74, .27, .1, -.6, .85, .2, -.15, ...P.open], [.775, .3, .06, -.6, .8, .2, -.3, ...P.open], [.84, .3, -.12, -.55, 1.0, .2, -.2, ...P.open], [.872, .3, -.26, -.55, .6, .2, -.4, ...P.relax], [.915, .3, -.26, -.55, .6, .2, -.4, ...P.relax], [.935, ...FR.palm], [1, ...FR.palm]])
  const fr8 = track([[.735, .2, -.12, -.6, .5, .2, -.8, ...P.open], [.752, .34, .04, -.55, .95, .1, -.3, ...P.open], [.768, .28, -.06, -.62, .7, .1, -.2, ...P.reach], [.785, .28, -.06, -.62, .7, .1, -.2, ...P.reach], [.845, .36, -.1, -.55, 1.0, .1, -.1, ...P.open], [.872, .34, -.26, -.55, .6, .2, -.4, ...P.relax], [.89, .46, -.36, -.5, .6, .2, -.4, ...P.relax], [.918, .46, -.36, -.5, .6, .2, -.4, ...P.relax], [.935, ...FR.palm], [1, ...FR.palm]])
  const yq = new THREE.Quaternion(), VERT = s => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -PI / 2 * s, 'YXZ')), VL = VERT(-1), OVER = new THREE.Quaternion().setFromEuler(new THREE.Euler(.25, 0, 0, 'YXZ'))
  const on = (a, b, c, d, u) => ss(a, b, u) * (1 - ss(c, d, u)), zc = [new THREE.Color(), new THREE.Color(), new THREE.Color()]

  const w = {
    scene, cam, hands: [R, L], style: style(u0), hue: PURP, fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0, ang: .35, sz: [1.5, 1.05, 1.9], so: [0, 0, 0, 0, 0, 0] }, rig: {},
    cap: { bg: LIME, fg: '#1b0733', line: '#1b0733', drop: PURP },
    captions: [
      [.06, .112, 'tl', 'DarkIntel360. My job: make the dark web something you can look at.'],
      [.116, .178, 'tl', 'Seven modules, so seven depths. First stop, the live map.'],
      [.182, .25, 'tr', 'Everybody down here has a rumour. The product scores every claim.'],
      [.315, .39, 'tr', 'Stolen logins, by the jar. Every value stays masked.'],
      [.448, .512, 'tr', 'Nice lamp. Nice login page. Nice try.'],
      [.575, .612, 'tl', 'Funny. That rock was not on the map.'],
      [.735, .775, 'tr', 'I dropped the lamp. I found a switch.'],
      [.845, .885, 'tr', 'Night to day in one move. The site does exactly this.'],
      [.888, .935, 'tl', 'With the light on, they are all quite small.'],
    ],
    update(u, t, tick, rig, vel) {
      sq = clamp(cam.aspect / 1.45, .52, 1.06); const k = path(u), ph = cam.aspect < 1 ? 1 : 0; if (ph) ST.forEach((s, i) => { const q = i % 2 ? 1 : -1; k[4] += q * on(s - .03, s - .014, s + .018, s + .03, u) * mix(.2, -.17, ss(s - .006, s + .006, u)) }); const bob = Math.sin(t * .9)
      cam.position.set(k[0], k[1] + bob * .06, k[2]); cam.rotation.set(k[3] + Math.sin(t * .7) * .012, k[4] + Math.sin(t * .43) * .014, k[5] + Math.sin(t * .51) * .02, 'YXZ'); cam.fov = k[6]
      let near = 0; ST.forEach((s, i) => { const n = on(s - .03, s - .014, s + .016, s + .026, u); near = Math.max(near, n) }); near = Math.max(near, on(.055, .075, .1, .11, u))
      if (ph) { v.set(0, 0, 1).applyQuaternion(cam.quaternion); cam.position.addScaledVector(v, near * 2.6 + on(.84, .86, .885, .9, u) * 1.2) }
      cam.updateMatrixWorld(true)
      rig.step = 0; rig.wind = .25 + .5 * (1 - ss(.02, .07, u)) + .6 * on(.655, .67, .76, .78, u); rig.engine = 0
      // colours of this depth
      const zi = u < .1 ? 0 : clamp((u - .102) / .066 + .5, 0, 9), z0 = Math.min(8, Math.floor(zi)), zf = ss(.25, .75, zi - z0); ['uZa', 'uZb', 'uZc'].forEach((n, i) => u0[n].value.lerpColors(Z[z0][i], Z[z0 + 1][i], zf)); u0.uZk.value = z0
      const day = u >= FLIP; DY.value = day ? 1 : 0
      // who is awake
      stalls.forEach((s, i) => { s.visible = !day && Math.abs(cam.position.y - SY(i)) < 15 && u < .6; const tr = traders[i]; if (s.visible) { tr.position.y = tr.y0 + Math.sin(t * 1.1 + i) * .09; tr.rotation.z = Math.sin(t * .8 + i * 2) * .05; tr.rotation.y = Math.sin(t * .5 + i) * .12; tr.updateMatrixWorld(true); tr.children.forEach(o => { if (o.userData.eye) o.lookAt(cam.position) }) } })
      if (stalls[5].lure) stalls[5].lure.rotation.set(Math.sin(t * 1.3) * .12, Math.sin(t) * .2, Math.sin(t * 1.7) * .1); bots.forEach(b => { b.position.y = Math.abs(Math.sin(tick * .9)) * .07 })
      bill.visible = u < .14; surf.visible = u < .16; school.visible = u < .62 || u > .93; school.position.set(day ? .5 : 0, 0, day ? 30 : 0); school.rotation.y = t * .06; rope.visible = u > .05 && u < .592
      // the big one
      G.visible = u > .545 && !day; if (G.visible) { const o = ss(.606, .616, u) * (1 - .35 * on(.62, .624, .626, .631, u)); G.pose(o, u < .66 ? 0 : mix(.35, 1, ss(.715, .735, u)) * (.9 + .1 * Math.sin(t * 5))); const c = gz(u); G.position.set(mix(0, -2.6, ss(.68, .72, u)) + 4 * ss(.752, .785, u) + Math.sin(t * .6) * .12, F + 6 + ss(.66, .7, u) * 1.6 + 2.3 * on(.7, .72, .757, .785, u) + Math.sin(t * .8) * .12, c[0]); G.rotation.set(mix(0, .16, ss(.72, .78, u)), Math.sin(t * .5) * .03, 0); G.userData.pu.value = mix(.62, .2, ss(.614, .632, u)) + .025 * Math.sin(t * 3) }
      ribs[0].visible = u > .6 && u < .725; ribs[1].visible = u > .6; rb[0].visible = ribs[0].visible; rb[1].visible = u > .6
      lunge.forEach((m, i) => { const a = .672 + i * .011, k2 = ss(a, a + .016, u) - ss(a + .02, a + .034, u); m.visible = u > .66 && u < .735 && k2 > .01; m.rotation.y = PI; m.position.set(cam.position.x * .6 + (i % 2 ? -.9 : .9), F + 1.7 + (i % 3) * .5, cam.position.z - 5 + k2 * 11); m.rotation.z = Math.sin(t * 2 + i) * .1 })
      // the switch
      const th = TH(u)[0], gr = ss(.766, .776, u) * (1 - ss(FLIP + .002, FLIP + .012, u)); lever.rotation.x = th; sw.visible = u > .6; const sh = on(.79, .815, .826, .831, u) * Math.sin(t * 38) * .006
      // left hand
      let l = fl8(u).slice(); const sway = Math.sin(t * .8) * .012; l[1] += sway
      if (rope.visible) { yq.setFromAxisAngle(UP, k[4]); v3.set(ph ? -.2 : -.5 * sq, 0, -.6).applyQuaternion(yq).add(cam.position); rope.position.set(v3.x, cam.position.y, v3.z); const p = V(v3.x, cam.position.y - .1 + .14 * Math.sin(cam.position.y * 1.5) - .25 * clamp(-k[3]), v3.z), g = ss(.055, .068, u) * (1 - ss(.575, .588, u)); let hk = hold(-1, p, yq.clone().multiply(VL), P.fist)
        const jr = on(ST[3] - .012, ST[3] - .002, ST[3] + .016, ST[3] + .024, u); if (jr > 0) { const p2 = V(-.2 * sq, -.1 - (1 - jr) * .3, -.46).applyQuaternion(cam.quaternion).add(cam.position); hk = lerpK(hk, hold(-1, p2, yq.clone().multiply(VL), [.42, .44, .46, .5, .3, .3]), jr) }
        const po = on(ST[5] - .012, ST[5], ST[5] + .008, ST[5] + .018, u); if (po > 0) { const j = poke(lurePos, .85); j[2] += .025 * Math.sin(t * 5); hk = lerpK(hk, j, po) }
        l = lerpK(l, hk, g) }
      { const st = on(.664, .672, .712, .718, u), s = Math.sin(cam.position.z * .85), c = Math.cos(cam.position.z * .85); if (st) { l = lerpK(l, [.2 + .22 * (s * .5 + .5), -.06 - .12 * s, -.62 + .2 * s, .3 + .5 * c * .5, .1 - .5 * s, -.4 - .7 * s, ...P.reach], st) } }
      const drag = on(.716, .722, .778, .785, u); if (drag) { l[0] += Math.sin(t * 23) * .008; l[1] += Math.sin(t * 31) * .008 }
      if (gr > 0) { const b = BAR(th); b.x -= .27 * sq; b.y += sh; l = lerpK(l, hold(-1, b, OVER, P.fist), ss(.79, .8, u) * (1 - ss(FLIP + .002, FLIP + .012, u))) }
      { const bo = on(.886, .897, .908, .918, u); if (bo) { const j = poke(v3.copy(LP).add(v2.set(-.16, -.02, .28)), .85); j[2] += .02 * Math.sin(t * 4); l = lerpK(l, j, bo) } }
      const rs = ss(.935, .95, u); if (rs) { const s = Math.sin(cam.position.y * .55), c = Math.cos(cam.position.y * .55); l = lerpK(l, [(ph ? .32 : .2) + .14 * s, .02 + .1 * c, -.58 - .06 * c, 1.0 - .35 * c, .1 - .3 * s, -.1 - .5 * s, ...P.reach], rs) }
      // right hand: the lamp points where you look, a moment early
      const a = aim(u); lampB.set(a[0], a[1], a[2]); if (u > .604 && u < .655) lampB.x += Math.sin(t * 17) * .12; const inHand = u < .738, dive = 1 - ss(.03, .05, u); v.copy(lampB).applyMatrix4(cam.matrixWorldInverse); if (v.z > -.8) v.z = -.8; const X = mix(.33, .2, dive) + .26 * clamp(v.x / -v.z, 0, .5), YY = mix(-.27, -.17, dive) + sway + (near ? 0 : Math.sin(cam.position.y * .7) * .03), ZZ = -.52, dx = v.x - X * sq, dy = v.y - YY, dz = v.z - ZZ, sy = clamp(Math.atan2(-dx, -dz), -.7, .7), sx = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -.7, .7)
      let rh = [X, YY, ZZ, sx, sy, -1.45, .82, .86, .9, .92, .85, 0]; if (!inHand) { rh = fr8(u).slice(); if (u < .775) { rh[0] += Math.sin(t * 9) * .02; rh[1] += Math.cos(t * 11) * .02 } const cl = ss(.735, .742, u); rh = lerpK([X, YY, ZZ, sx, sy, -1.45, .82, .86, .9, .92, .85, 0], rh, cl); if (gr > 0) { const b = BAR(th); b.x += .27 * sq; b.y += sh; rh = lerpK(rh, hold(1, b, OVER, P.fist), gr) } if (rs) { const s = Math.sin(cam.position.y * .55 + .3), c = Math.cos(cam.position.y * .55 + .3); rh = lerpK(rh, [(ph ? .32 : .2) + .14 * s, .02 + .1 * c, -.58 - .06 * c, 1.0 - .35 * c, .1 - .3 * s, -.1 - .5 * s, ...P.reach], rs) } }
      w.kL = l; w.kR = rh; lamp.visible = inHand; lost.visible = !inHand
      if (lost.visible) { const q = lp(u); v.set(.2 * sq, -.1, -.6).applyMatrix4(cam.matrixWorld); lost.position.lerpVectors(v, LREST, q[0]); lost.position.y += q[1] * .7; const m = 1 - ss(.75, .768, u); lost.scale.setScalar(mix(1, 2, q[0])); lost.lookAt(v3.copy(lost.position).multiplyScalar(2).sub(v2.set(SW.x, F + 2.35, SW.z))); lost.rotateX(q[2] * m); lost.rotateZ(-1.2) }
      coil.visible = u > .72 && u < .792; pull.visible = coil.visible
      held.visible = u > ST[3] - .008 && u < ST[3] + .03
      // bubbles
      const roar = 1 - ss(.03, .1, u), up = ss(.93, .96, u), dash = on(.66, .67, .77, .78, u), S = 5; for (let i = 0; i < NB; i++) { const b = bb[i], wr = (x, c) => ((x * S * 2 - c) % (S * 2) + S * 2) % (S * 2) - S, s = (.03 + b[3] * b[3] * .16) * (i < 34 + 86 * Math.max(roar, up, dash * .6) ? 1 + roar * 2 + up * 1.4 : 0); v.set(wr(b[0], cam.position.x) + Math.sin(t * 2 + i) * .06, wr(b[1] + t * (.05 + b[4] * .08), cam.position.y), wr(b[2], cam.position.z)).add(cam.position); const d = v.distanceTo(cam.position); sc.setScalar(d < .9 ? 0 : s); mm.compose(v, cam.quaternion, sc); bub.setMatrixAt(i, mm) } bub.instanceMatrix.needsUpdate = true; bub.visible = u > .02
      // with the light on
      shy.visible = day && u < .96; if (day) { const boop = on(.892, .9, .908, .918, u); minis.forEach((m, i) => { m.position.y = m.y0 + Math.abs(Math.sin(t * 1.7 + i)) * .05; m.rotation.z = Math.sin(t * 1.1 + i * 2) * .06; m.updateMatrixWorld(true); m.children[0].children.forEach(o => { if (o.userData.eye) o.lookAt(m.position.x + (i % 2 ? 4 : -4), m.position.y - 1.6, 27) }) }); const g = .062; lil.scale.set(g * (1 + boop * .16), g * (1 - boop * .16), g); lil.position.y = LP.y + Math.sin(t * 1.4) * .03; lil.lookAt(cam.position.x, lil.position.y, cam.position.z); g2.getObjectByName('ball').rotation.set(.25, Math.sin(t * .9) * .5 + .3, 0) }
      s0.pop(u, .024, .034, .06, tick, .1); s1.pop(u, .185, .19, .216, tick, .08); s2.pop(u, .25, .256, .284, tick, -.06); s4.pop(u, .72, .725, .742, tick, .1); s5.pop(u, .803, .809, .829, tick, .08); s6.pop(u, FLIP, FLIP + .005, FLIP + .024, tick, -.06); s7.pop(u, .897, .902, .922, tick, .1)
      const fx = w.fx; fx.lines = Math.max((1 - ss(.02, .06, u)) * .7, on(.606, .615, .625, .633, u) * .8, on(.664, .672, .71, .72, u) * .75, on(.802, .815, .828, .83, u) * .9, on(FLIP, FLIP + .002, .845, .86, u) * .8, ss(.945, .97, u) * .35); fx.focus = [.5, .5]; fx.speed = 0
      fx.split = on(.626, .634, .646, .654, u); fx.skew = 22 * Math.sin(u * 26)
    },
    // after the hands are placed: find the lens and the place it lights, on the page
    rope() {
      const day = w._u >= FLIP, tn = 2 * Math.tan(cam.fov * PI / 360), pr = p => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = Math.max(.12, -v.z); return [v.x / z / tn, v.y / z / tn] }, src = lamp.visible ? lamp : lost
      lampA.set(-.115, -.035, -.23); src.localToWorld(lampA); const [ax, ay] = pr(lampA), lim = cam.aspect * .5; let [bx, by] = pr(lampB); let rad = aim(w._u)[3]
      if (!lamp.visible) { const m = ss(.75, .768, w._u); v3.copy(BAR(TH(w._u)[0])); v3.y = mix(v3.y, F + 2.2, .45); const c = pr(v3), th = w._u * 260; bx = mix(Math.cos(th) * .4, c[0], m); by = mix(Math.sin(th) * .3, c[1], m); rad = mix(.2, .4, m) } if (cam.aspect < 1) rad *= .8
      u0.uBeam.value.set(ax, ay, clamp(bx, -lim * .8, lim * .8), clamp(by, -.36, .36)); u0.uBr.value.set(.03, rad, w._u > .058 && !day ? 1 : 0, 0)
      const s = pr(v3.set(SW.x, F + 1.4, SW.z + .4)), f = clamp((w._u - FLIP) / .009); u0.uDay.value.set(s[0], s[1], day ? .1 + f * f * 2.6 + (f >= 1 ? 50 : 0) : -1, 0)
      if (pull.visible) { v3.set(0, 0, .06); L.localToWorld(v3); pull.position.copy(v3); const m = G.position; v2.set(m.x - .5, m.y - 6.4, m.z - .5); pull.up.set(0, 1, 0); pull.lookAt(v.copy(v3).multiplyScalar(2).sub(v2)); pull.scale.set(1, 1, v3.distanceTo(v2) / 12); pull.updateMatrixWorld(true) }
      if (held.visible) { v3.copy(GRIP); v3.y -= .02; L.localToWorld(v3); held.position.copy(v3); L.getWorldQuaternion(q1); held.quaternion.copy(q1).multiply(q2.setFromEuler(e.set(0, 0, -PI / 2, 'XYZ'))); held.rotateY(-1.0); held.updateMatrixWorld(true) }
    },
    events: [[.022, .85, 'land'], [.058, .25, 'snap'], [.13, .2, 'pass'], [.196, .2, 'pass'], [.262, .2, 'pass'], [.328, .2, 'snap'], [.394, .2, 'pass'], [.46, .25, 'pass'], [.526, .2, 'pass'], [.608, .8, 'loom'], [.66, .4, 'dash'], [.684, .3, 'whiff'], [.72, .8, 'snap'], [.75, .35, 'dash'], [.772, .5, 'snap'], [.802, .4, 'loom'], [FLIP, 1, 'smash'], [.9, .1, 'pass'], [.94, .3, 'jump']],
  }
  return w
}
