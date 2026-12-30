// The Plan. Everything was erased, so he draws a grid and builds it all again.
// Truck art and Mughal miniature: gouache, gold leaf, flowers in every margin. It starts as pencil on paper.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, rng, hand, P, sfxTex, sticker, canvasTex, ss, mix, clamp, shot } from './kit.js'

const V3 = THREE.Vector3, TAU = Math.PI * 2
const PT = [.02, .95, 1, 1, .85, .1]
const ROWA = [['DigiInn360', 'digiinn360/cover.webp'], ['ShadowAD', 'shadowad/cover.webp'], ['SysBastion', 'sysbastion/cover.webp'], ['Aegis Shield', 'aegis-shield/cover.webp'], ['AeroNexus', 'aeronexus/cover.webp'], ['DarkIntel360', 'darkintel360/cover.webp'], ['AppSiege', 'appsiege/cover.webp']]
const ROWB = [['Rivera Travels', 'rivera/live-00.webp'], ['Mayvn', 'mayvn/live-00.webp'], ['iWrity', 'iwrity/live-00.webp'], ['BestCarEvents', 'bestcarevents/live-00.webp'], ['Law And Bar Academy', 'lawandbar/live-00.webp'], ['Oracle Grupo', 'oracle/live-00.webp'], ['Sweden Relocators', 'nordic/live-00.webp']]
const ARCHIVE = ['Law And Bar', 'SQE Portal', 'OnCue Logistics', 'iWrity', 'BestCarEvents', 'Si3 & Si Her', 'TrueVin', 'Mayvn', 'Nordic Relocators', 'TAD Token', 'Oracle Grupo', 'Million Dollar Crypto', 'The Menu Portal', 'EAT APP', 'Brandit Labs', 'PLHH', 'DecimalsRebuilt', 'Toolvio', 'Depend AI', 'Aegean Taxi', 'Cross Road Adventures', 'Sweden Relocators', 'Contiamo', 'Steth', 'WiScribbles', 'Talent Job Seeker', 'Keys With Kimolyn', 'The Wild Guardians']
const RECORD = [['FAST NUCES', '2022 to 2026'], ['FIVERR + UPWORK', 'freelance'], ['SEAL LAB', '2024'], ['RUBRIXCODE', '2024 to now'], ['DIGIINN360', '2026']]
const ZC = i => -30 - 54 * i, X0 = 30                                  // sector centres
const C = { red: '#e4342a', saf: '#ff9a1c', gold: '#f7c331', em: '#0fa05e', tq: '#14b8b0', lap: '#2440b4', pink: '#f7639f', cream: '#fff3d4', maroon: '#7c1435', plum: '#5b2389', dk: '#2a0c1c', sand: '#f6b981' }

// ---------------------------------------------------------------- عمران, written with a flat reed nib: [x, y, nib width, nib angle]
const WORD = [
  [[10.35, -3, .35, 40], [9.75, -3.75, .85, 40], [8.8, -3.85, 1.05, 45], [7.95, -3, 1.1, 50], [8, -2.05, 1.1, 55], [8.9, -1.45, 1, 60], [10.2, -1.2, .8, 62]],
  [[10.2, -1.2, .8, 62], [9.6, -.65, 1, 64], [8.6, -.2, 1.15, 68], [7.4, 0, 1.2, 70], [6.2, -.05, 1.15, 70], [5.6, -.3, 1, 66]],
  [[5.75, -.15, .9, 60], [5.2, -1.25, .8, 50], [4.4, -1.5, .85, 45], [3.95, -.75, 1, 50], [4.5, .1, 1.05, 60], [5.3, .2, 1, 66], [5.8, -.1, .8, 66]],
  [[4.6, .05, 1.1, 66], [3.6, 0, 1.15, 64], [2.95, .1, 1.1, 52], [2.75, 1, 1.1, 40], [2.2, 2.15, 1.05, 45], [1.1, 3.05, .85, 55], [-.35, 3.3, .45, 60], [-1, 3.2, .08, 60]],
  [[3.2, -1.5, .2, 40], [2.98, -.9, .9, 38], [2.9, .3, 1.1, 42], [2.75, 1, 1.1, 40]],
  [[1.95, -7.5, .25, 40], [1.55, -7.2, 1.1, 35], [1.42, -5.6, 1.12, 28], [1.3, -3.2, 1.05, 24], [1.2, -1.2, .95, 22], [1.05, .15, .5, 30], [.95, .5, .08, 40]],
  [[-.55, -2.75, .2, 40], [-.85, -2.2, 1, 35], [-.8, -.9, 1.12, 34], [-1.2, .55, 1.15, 45], [-2.4, 1.5, 1.2, 62], [-3.9, 1.45, 1.15, 70], [-5.15, .5, 1, 48], [-5.6, -.9, .75, 34], [-5.45, -2, .12, 30]]]
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
function umran(g, grow = 0) { // about 17 wide, 12 high, x -6..11, y -8..4, baseline 0
  g.lineJoin = g.lineCap = 'round'; g.lineWidth = .12 + grow * 2
  for (const s of WORD) {
    const Q = []; for (let i = 0; i < s.length - 1; i++) { const q = [s[Math.max(0, i - 1)], s[i], s[i + 1], s[Math.min(s.length - 1, i + 2)]]; for (let k = 0; k < 14; k++) Q.push([0, 1, 2, 3].map(j => cr(q[0][j], q[1][j], q[2][j], q[3][j], k / 14))) } Q.push(s[s.length - 1])
    const N = Q.map(p => { const a = p[3] * Math.PI / 180, w = Math.max(.02, p[2]) / 2; return [p[0] - Math.cos(a) * w, p[1] - Math.sin(a) * w, p[0] + Math.cos(a) * w, p[1] + Math.sin(a) * w] })
    for (let i = 0; i < N.length - 1; i++) { const a = N[i], b = N[i + 1]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.lineTo(b[2], b[3]); g.lineTo(b[0], b[1]); g.closePath(); g.fill(); g.stroke() }
  }
  g.save(); g.translate(-3.1, -2.35); g.rotate(.72); g.fillRect(-.55, -.55, 1.1, 1.1); g.strokeRect(-.55, -.55, 1.1, 1.1); g.restore()
}
const word = (g, x, y, s, col, grow = 0) => { g.save(); g.translate(x - 2.4 * s, y + 2 * s); g.scale(s, s); g.fillStyle = g.strokeStyle = col; umran(g, grow); g.restore() }

// ---------------------------------------------------------------- truck painter's brush
const disc = (g, x, y, r, c, o) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); if (o) { g.strokeStyle = C.dk; g.lineWidth = o; g.stroke() } }
function rose(g, x, y, r, c1 = C.red, c2 = C.pink, c3 = C.cream, n = 8, a0 = 0) {
  g.save(); g.translate(x, y); g.rotate(a0)
  for (const [k, c, rr] of [[1, c1, .34], [.66, c2, .27], [.36, c3, .19]]) for (let i = 0; i < n; i++) { const a = (i + (k < .7 ? .5 : 0)) / n * TAU; disc(g, Math.cos(a) * r * k * .7, Math.sin(a) * r * k * .7, r * rr, c, Math.max(1, r * .035)); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1, r * .04); g.beginPath(); g.arc(Math.cos(a) * r * k * .7, Math.sin(a) * r * k * .7, r * rr * .66, a - .6, a + .6); g.stroke() }
  disc(g, 0, 0, r * .17, C.gold, Math.max(1, r * .04)); g.restore()
}
function leaf(g, x, y, a, l, c = C.em, c2 = '#8ee06a') {
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -l * .34, l, 0); g.quadraticCurveTo(l * .45, l * .34, 0, 0); g.fillStyle = c; g.fill(); g.strokeStyle = C.dk; g.lineWidth = Math.max(1, l * .035); g.stroke()
  g.beginPath(); g.moveTo(l * .1, -l * .03); g.quadraticCurveTo(l * .5, -l * .2, l * .86, -l * .03); g.lineTo(l * .1, 0); g.fillStyle = c2; g.fill(); g.restore()
}
const spray = (g, x, y, r, n = 6, c1, c2, c3, a0 = 0) => { for (let i = 0; i < n; i++) leaf(g, x + Math.cos(a0 + i / n * TAU) * r * .6, y + Math.sin(a0 + i / n * TAU) * r * .6, a0 + i / n * TAU, r * .95); rose(g, x, y, r, c1, c2, c3) }
const beads = (g, x0, y0, x1, y1, r, cs) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / (r * 2.25))); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = mix(x0, x1, t), y = mix(y0, y1, t); disc(g, x, y, r, cs[i % cs.length], Math.max(1, r * .16)); disc(g, x, y, r * .52, '#e9fbff'); disc(g, x - r * .16, y - r * .18, r * .2, '#fff') } }
const scal = (g, x0, y, x1, r, cs, up) => { const n = Math.round((x1 - x0) / (r * 2)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w; for (const [k, c] of [[1, cs[i % cs.length]], [.66, C.cream], [.36, cs[(i + 1) % cs.length]]]) { g.beginPath(); g.arc(x, y, w / 2 * k, up ? Math.PI : 0, up ? 0 : Math.PI); g.fillStyle = c; g.fill(); if (k === 1) { g.strokeStyle = C.dk; g.lineWidth = Math.max(1, r * .09); g.stroke() } } } }
const chev = (g, x, y, w, h, n, cs) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); const s = w / n; for (let i = -1; i <= n; i++) { g.beginPath(); g.moveTo(x + i * s, y); g.lineTo(x + (i + 1) * s, y); g.lineTo(x + (i + 1.6) * s, y + h / 2); g.lineTo(x + (i + 1) * s, y + h); g.lineTo(x + i * s, y + h); g.lineTo(x + (i + .6) * s, y + h / 2); g.closePath(); g.fillStyle = cs[(i + 8) % cs.length]; g.fill(); g.strokeStyle = C.dk; g.lineWidth = 2; g.stroke() } g.restore() }
const frame = (g, x, y, w, h, t, c, o = 3) => { g.fillStyle = c; g.fillRect(x, y, w, t); g.fillRect(x, y + h - t, w, t); g.fillRect(x, y, t, h); g.fillRect(x + w - t, y, t, h); g.strokeStyle = C.dk; g.lineWidth = o; g.strokeRect(x, y, w, h); g.strokeRect(x + t, y + t, w - 2 * t, h - 2 * t) }
function peacock(g, x, y, s, f = 1) { // original: one S of a body, tail falling in eyes
  g.save(); g.translate(x, y); g.scale(s * f, s); g.lineJoin = 'round'
  const eye = (a, l, r) => { const X = 34 - Math.cos(a) * l, Y = 60 + Math.sin(a) * l; g.strokeStyle = '#0b6b45'; g.lineWidth = 5; g.beginPath(); g.moveTo(20, 50); g.quadraticCurveTo(10 - Math.cos(a) * l * .4, 40 + Math.sin(a) * l * .4, X, Y); g.stroke(); for (const [k, c] of [[1, C.em], [.74, C.gold], [.52, C.tq], [.3, C.lap]]) disc(g, X, Y, r * k, c, k === 1 ? 2.5 : 0) }
  for (let i = 0; i < 6; i++) eye(.35 + i * .2, 205 - i * 7, 23); for (let i = 0; i < 5; i++) eye(.4 + i * .22, 145, 20); for (let i = 0; i < 4; i++) eye(.45 + i * .26, 92, 17)
  g.beginPath(); g.moveTo(92, -78); g.bezierCurveTo(70, -92, 56, -66, 66, -46); g.bezierCurveTo(82, -14, 78, 4, 40, 18); g.bezierCurveTo(6, 32, -4, 60, 26, 78); g.bezierCurveTo(74, 96, 112, 62, 108, 18); g.bezierCurveTo(104, -14, 88, -30, 92, -50); g.bezierCurveTo(96, -58, 102, -68, 92, -78); g.closePath(); g.fillStyle = C.lap; g.fill(); g.strokeStyle = C.dk; g.lineWidth = 4; g.stroke()
  g.beginPath(); g.moveTo(94, -74); g.lineTo(116, -64); g.lineTo(94, -60); g.closePath(); g.fillStyle = C.gold; g.fill(); g.stroke(); disc(g, 80, -68, 6, '#fff', 2); disc(g, 81, -68, 2.6, C.dk)
  for (const a of [-.35, 0, .35]) { g.beginPath(); g.moveTo(74, -80); g.lineTo(74 + Math.sin(a) * 30, -80 - Math.cos(a) * 28); g.stroke(); disc(g, 74 + Math.sin(a) * 32, -82 - Math.cos(a) * 30, 5.5, C.tq, 2) }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(34 + i * 17 + (j % 2) * 8, 34 + j * 12, 9, 0, Math.PI); g.fillStyle = j % 2 ? C.tq : '#5b8bff'; g.fill(); g.lineWidth = 2; g.stroke() }
  g.lineWidth = 5; g.beginPath(); g.moveTo(56, 86); g.lineTo(54, 112); g.lineTo(68, 114); g.moveTo(76, 84); g.lineTo(78, 112); g.lineTo(92, 114); g.stroke(); g.restore()
}
const cusp = (g, x, y, w, h, n = 5) => { // cusped arch path standing on y+h
  const r = w / 2; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + r * .95); const cx = x + r, cy = y + r * .95; for (let i = 0; i < n * 2; i++) { const a = Math.PI + (i + 1) / (n * 2) * Math.PI, b = Math.PI + (i + .5) / (n * 2) * Math.PI, k = i === n - 1 || i === n ? 1.0 : 1; g.quadraticCurveTo(cx + Math.cos(b) * r * 1.13, cy + Math.sin(b) * r * 1.13, cx + Math.cos(a) * r * k * .95, cy + Math.sin(a) * r * .95 * (i === n - 1 ? 1.12 : 1)) } g.lineTo(x + w, y + h); g.closePath() }
function lake(g, x, y, w, h) { // the view every truck carries: hills, a lake, a little house
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#1d7fd6'); gr.addColorStop(.5, '#ffd9a0'); g.fillStyle = gr; g.fillRect(x, y, w, h); disc(g, x + w * .5, y + h * .34, w * .11, '#fff2b0', 3)
  for (const [k, c, s] of [[.46, '#7a5fc0', 1], [.54, '#1f8f8a', 1.7], [.62, C.em, 2.6]]) { g.beginPath(); g.moveTo(x, y + h); for (let i = 0; i <= 24; i++) g.lineTo(x + w * i / 24, y + h * k - Math.abs(Math.sin(i * .31 * s + s)) * h * .16); g.lineTo(x + w, y + h); g.fillStyle = c; g.fill(); g.strokeStyle = C.dk; g.lineWidth = 3; g.stroke() }
  g.fillStyle = '#27a9e0'; g.fillRect(x, y + h * .68, w, h * .32); g.strokeStyle = '#fff'; g.lineWidth = 4; for (let i = 0; i < 11; i++) { const X = x + w * ((i * .37) % 1), Y = y + h * (.73 + (i % 5) * .055); g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + w * .06, Y - 7, X + w * .12, Y); g.stroke() }
}
const tailArt = () => canvasTex(1024, 1344, (g, w, h) => {
  g.fillStyle = C.red; g.fillRect(0, 0, w, h); frame(g, 0, 0, w, h, 26, C.gold); beads(g, 26, 58, w - 26, 58, 22, [C.tq, C.pink, C.em]); beads(g, 58, 90, 58, h - 60, 22, [C.tq, C.pink, C.em]); beads(g, w - 58, 90, w - 58, h - 60, 22, [C.tq, C.pink, C.em])
  // the name
  g.fillStyle = C.lap; g.fillRect(96, 96, w - 192, 292); frame(g, 96, 96, w - 192, 292, 16, C.gold); for (const s of [0, 1]) { const X = s ? w - 210 : 210; spray(g, X, 242, 62, 6, C.red, C.pink, C.cream, s) }
  word(g, w / 2, 246, 20, C.dk, .42); word(g, w / 2, 246, 20, C.gold, .2); word(g, w / 2, 246, 20, C.cream)
  chev(g, 96, 400, w - 192, 40, 17, [C.gold, C.dk])
  // the arch and its birds
  g.fillStyle = C.em; g.fillRect(96, 452, w - 192, 560); for (let i = 0; i < 44; i++) { const X = 110 + (i * 197) % (w - 220), Y = 470 + (i * 131) % 520; leaf(g, X, Y, i * 1.7, 34, '#0b7a47', '#4fd07c') }
  g.save(); cusp(g, 262, 476, 500, 520); g.clip(); lake(g, 262, 440, 500, 560); g.restore(); cusp(g, 262, 476, 500, 520); g.strokeStyle = C.dk; g.lineWidth = 34; g.stroke(); g.strokeStyle = C.gold; g.lineWidth = 24; g.stroke(); g.strokeStyle = C.red; g.lineWidth = 8; g.stroke()
  peacock(g, 372, 790, 1.02, 1); peacock(g, w - 372, 790, 1.02, -1); for (const [X, Y] of [[168, 530], [w - 168, 530]]) spray(g, X, Y, 60, 7, C.saf, C.gold, C.red); spray(g, w / 2, 930, 62, 8, C.red, C.pink, C.cream)
  frame(g, 96, 452, w - 192, 560, 12, C.gold)
  // the words on the tailboard
  g.fillStyle = C.gold; g.fillRect(96, 1026, w - 192, 126); g.strokeStyle = C.dk; g.lineWidth = 4; g.strokeRect(96, 1026, w - 192, 126); g.font = '112px "Bangers"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = C.dk; g.lineWidth = 18; g.strokeText('HORN PLEASE', w / 2 + 4, 1096); g.fillStyle = C.red; g.fillText('HORN PLEASE', w / 2, 1092); for (const X of [150, w - 150]) rose(g, X, 1090, 44, C.lap, C.tq, C.cream)
  chev(g, 96, 1164, w - 192, 46, 15, [C.tq, C.cream, C.pink]); scal(g, 96, 1222, w - 96, 34, [C.saf, C.lap, C.em]); beads(g, 90, 1300, w - 90, 1300, 20, [C.red, C.gold])
})
const sideArt = (c1, c2) => canvasTex(2048, 720, (g, w, h) => {
  g.fillStyle = c1; g.fillRect(0, 0, w, h); frame(g, 0, 0, w, h, 16, C.gold); g.fillStyle = c2; g.fillRect(16, 16, w - 32, 96); g.font = '82px "Bangers"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const s = 'HUZAIFA IMRAN     ISLAMABAD     DRAW IT     BUILD IT'; g.strokeStyle = C.dk; g.lineWidth = 14; g.strokeText(s, w / 2 + 3, 70); g.fillStyle = C.gold; g.fillText(s, w / 2, 66)
  beads(g, 16, 132, w - 16, 132, 16, [C.gold, C.tq, C.pink]); scal(g, 16, 152, w - 16, 30, [C.saf, C.em, C.pink])
  for (let i = 0; i < 4; i++) { const x = 40 + i * 496, W = 480, y = 200, H = 420; g.fillStyle = [C.lap, C.em, C.maroon, C.tq][i]; g.fillRect(x, y, W, H); g.save(); cusp(g, x + 50, y + 26, W - 100, H - 30); g.clip(); if (i % 2) { lake(g, x + 50, y, W - 100, H) } else { g.fillStyle = C.cream; g.fillRect(x, y, W, H) } g.restore(); cusp(g, x + 50, y + 26, W - 100, H - 30); g.strokeStyle = C.dk; g.lineWidth = 22; g.stroke(); g.strokeStyle = C.gold; g.lineWidth = 13; g.stroke()
    if (i % 2) peacock(g, x + W / 2 + (i > 2 ? -40 : 40), y + 250, 1, i > 2 ? -1 : 1); else { g.beginPath(); g.moveTo(x + 196, y + H - 20); g.quadraticCurveTo(x + 150, y + H - 120, x + 214, y + H - 130); g.lineTo(x + 266, y + H - 130); g.quadraticCurveTo(x + 330, y + H - 120, x + 284, y + H - 20); g.closePath(); g.fillStyle = C.lap; g.fill(); g.strokeStyle = C.dk; g.lineWidth = 5; g.stroke(); for (let k = 0; k < 7; k++) leaf(g, x + 240, y + H - 140, -2.9 + k * .44, 130); for (const [a, b, r] of [[240, 130, 62], [160, 190, 46], [320, 190, 46], [196, 96, 36], [286, 96, 36]]) rose(g, x + a, y + b, r, a === 240 ? C.red : C.saf, a === 240 ? C.pink : C.gold, C.cream) }
    for (const X of [x + 26, x + W - 26]) for (const Y of [y + 30, y + H - 30]) rose(g, X, Y, 30, C.red, C.pink, C.cream); frame(g, x, y, W, H, 8, C.gold) }
  chev(g, 16, 640, w - 32, 60, 46, [C.gold, C.red, C.cream, C.lap])
})
const crownArt = () => canvasTex(1024, 560, (g, w, h) => {
  const path = k => { g.beginPath(); const n = 9; g.moveTo(20, h); g.lineTo(20 + k, h * .62); for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI + t * Math.PI, X = w / 2 + Math.cos(a) * (w * .47 - k), Y = h * .62 + Math.sin(a) * (h * .52 - k); if (i) { const b = Math.PI + (t - .5 / n) * Math.PI; g.quadraticCurveTo(w / 2 + Math.cos(b) * (w * .52 - k), h * .62 + Math.sin(b) * (h * .62 - k), X, Y) } else g.lineTo(X, Y) } g.lineTo(w - 20 - k, h); g.closePath() }
  for (const [k, c] of [[0, C.dk], [8, C.gold], [30, C.red], [70, C.lap], [84, C.tq]]) { path(k); g.fillStyle = c; g.fill() }
  for (let i = 0; i < 15; i++) { const a = Math.PI + (i + .5) / 15 * Math.PI; disc(g, w / 2 + Math.cos(a) * w * .42, h * .62 + Math.sin(a) * h * .44, 17, C.gold, 3); disc(g, w / 2 + Math.cos(a) * w * .42, h * .62 + Math.sin(a) * h * .44, 9, '#e9fbff') }
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i + .5) / 9 * Math.PI; leaf(g, w / 2 + Math.cos(a) * 110, h * .66 + Math.sin(a) * 90, a, 190, i % 2 ? C.em : C.saf, C.gold) } spray(g, w / 2, h * .62, 108, 8, C.red, C.pink, C.cream); spray(g, 170, h * .8, 56); spray(g, w - 170, h * .8, 56)
  g.fillStyle = C.gold; g.fillRect(28, h - 62, w - 56, 62); beads(g, 34, h - 31, w - 34, h - 31, 20, [C.red, C.em, C.lap])
})
const gateArt = (a, b, c) => canvasTex(1536, 384, (g, w, h) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h); frame(g, 0, 0, w, h, 14, C.gold); beads(g, 16, 38, w - 16, 38, 16, [C.tq, C.pink, C.gold]); chev(g, 16, h - 52, w - 32, 36, 40, [C.gold, C.dk, C.cream, C.red])
  for (const s of [0, 1]) { const X = s ? w - 150 : 150; spray(g, X, 190, 74, 7, C.saf, C.gold, C.red, s) } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let z = 178; g.font = `${z}px "Bangers"`; z = Math.min(z, z * 1060 / g.measureText(a).width); g.font = `${z}px "Bangers"`; g.strokeStyle = C.dk; g.lineWidth = 26; g.strokeText(a, w / 2 + 6, 152); g.fillStyle = C.gold; g.fillText(a, w / 2, 145); g.font = '92px "Bangers"'; g.lineWidth = 16; g.strokeText(b, w / 2 + 4, 280); g.fillStyle = C.cream; g.fillText(b, w / 2, 276)
})

// ---------------------------------------------------------------- shared shader pieces
const DEFS = /* glsl */`
uniform float uFz,uR,uEnd; uniform vec2 uA; float vn(vec2 p); float h21(vec2 p); float h11(float p);
const vec3 PAPER=vec3(.982,.972,.942), GOLD=vec3(.97,.765,.19), DK=vec3(.165,.047,.11);
vec3 pal(float h){ h=fract(h)*7.; return h<1.?vec3(.894,.204,.165):h<2.?vec3(1.,.604,.11):h<3.?vec3(.06,.63,.37):h<4.?vec3(.08,.72,.69):h<5.?vec3(.14,.25,.71):h<6.?vec3(.97,.39,.62):vec3(.486,.08,.21); }
float wet(vec3 w){ float n=(vn(w.xz*.10+w.y*.06)-.5)*15.+(vn(w.xz*.8+w.y*.5)-.5)*2.2; return max(w.z-uFz,uR-length(w.xz-uA))-w.y*.45+n; }
float petal(vec2 f,float n,float r){ return r*(.6+.4*abs(cos(atan(f.y,f.x)*n*.5)))-length(f); }
#define DRY { float wf=wet(vW); if(wf<0.){ float sd=smoothstep(.62,.3,L); col=PAPER*(1.-.3*sd); L=1.9; raw=0.; } else { col=mix(col*.66,col,smoothstep(.0,1.6,wf)*.5+.5); } }
#define SIDE bool top=abs(vNl.y)>.5; vec2 uu=vUv2; vec2 sz=vec2(length(vec2(length(dFdx(vL.xz)),length(dFdy(vL.xz))))/max(1e-5,length(vec2(dFdx(uu.x),dFdy(uu.x)))), length(vec2(dFdx(vL.y),dFdy(vL.y)))/max(1e-5,length(vec2(dFdx(uu.y),dFdy(uu.y))))); vec2 m=uu*sz; float hs=h11(vId*517.);
`
const WALL = /* glsl */`SIDE
if(!top){ float nf=max(1.,floor(sz.y/3.3+.5)),fh=sz.y/nf,nb=max(1.,floor(sz.x/2.7+.5)),bw=sz.x/nb; vec2 k=floor(vec2(m.x/bw,m.y/fh)); vec2 f=vec2((fract(m.x/bw)-.5)*bw,fract(m.y/fh)*fh);
  float w=max(fwidth(m.x)/bw,fwidth(m.y)/fh); float fd=smoothstep(.34,.12,w); vec3 base=col, c2=pal(hs);
  float sp=.44*fh, ap=.32*fh; float a1=f.y<sp?1.:1.-pow(max(0.,f.y-sp)/ap,1.8), a2=f.y<sp?1.:1.-pow(max(0.,f.y-sp)/(ap*1.18),1.8);
  float in1=step(.1*fh,f.y)*step(abs(f.x),.29*bw*a1), in2=step(.05*fh,f.y)*step(abs(f.x),.36*bw*a2); float r=h21(k+vId*77.);
  vec3 c=mix(base,GOLD,in2); vec3 ni=r<.55?vec3(1.,.96,.86):(r<.8?vec3(.12,.16,.42):c2); 
  // lattice in some niches
  float lt=step(.72,fract((f.x+f.y)*2.4))+step(.72,fract((f.x-f.y)*2.4)); if(r<.3) ni=mix(ni,c2,min(1.,lt)); c=mix(c,ni,in1);
  float fr=step(.86*fh,f.y); vec2 q=vec2(fract(m.x/(bw/3.))-.5,(f.y/fh-.93)*fh/(bw/3.)); c=mix(c,mix(c2,GOLD,step(abs(q.x)+abs(q.y),.32)),fr); c=mix(c,DK,step(abs(f.y-.86*fh),.03)*.8);
  col=mix(mix(base,mix(vec3(1.,.96,.86),c2,.4),.28),c,fd); id+=fd*(in1*.03+in1*r*.02+in2*.01+fr*.045);
} else { vec2 e=min(uu,1.-uu)*vec2(sz.x,sz.y); col=mix(col,vec3(1.,.95,.84),.45); }
DRY`
const TILE = /* glsl */`SIDE
{ vec3 c2=pal(hs),c3=pal(hs+.37); vec2 p=top?vL.xz:m; float ce=clamp(min(sz.x,sz.y)*.33,.35,1.5); if(top) ce=1.4; vec2 g=p/ce, f=fract(g)-.5; float w=max(fwidth(g.x),fwidth(g.y)), fd=smoothstep(.42,.14,w); float dm=abs(f.x)+abs(f.y);
  vec3 c=mix(col,c2,step(dm,.47)); c=mix(c,GOLD,step(dm,.33)); float pt=step(0.,petal(f,8.,.21)); c=mix(c,c3,pt); c=mix(c,vec3(1.,.96,.86),step(length(f),.07)); vec2 g2=fract(g+.5)-.5; c=mix(c,vec3(1.,.96,.86),step(length(g2),.09));
  col=mix(mix(col,c2,.35),c,fd); id+=fd*(step(dm,.47)*.02+pt*.03);
  if(!top){ vec2 e=min(uu,1.-uu)*sz; float b=.1*min(sz.x,sz.y); if(min(e.x,e.y)<min(b,.35)){ col=GOLD; id=vId+.06; } } }
DRY`
const DOMEG = /* glsl */`{ float hs=h11(vId*517.); vec3 c2=pal(hs+.2); float a=fract(vUv2.x*12.)-.5, w=fwidth(vUv2.x*12.); float fd=smoothstep(.5,.2,w); float rb=step(.40,abs(a)); vec3 c=mix(col,GOLD,rb); float y=vUv2.y; float lp=step(y,.30-.16*abs(a)*2.); c=mix(c,c2,lp); c=mix(c,vec3(1.,.96,.86),lp*step(y,.17-.12*abs(a)*2.)); c=mix(c,GOLD,step(y,.05)+step(.9,y)); col=mix(mix(col,GOLD,.2),c,fd); id+=fd*(rb*.02+lp*.04); }
DRY`
const PLAIN = /* glsl */`DRY`
const LEAF = /* glsl */`{ vec2 p=abs(vNl.y)>.8?vL.xz:vec2(atan(vNl.z,vNl.x)*2.,vL.y); vec2 g=p*vec2(2.1,2.3); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-vec2(.5,.75); float w=max(fwidth(g.x),fwidth(g.y)),fd=smoothstep(.5,.2,w); float s=step(length(f),.46); vec3 c=mix(col*.62,col,s); c=mix(c,min(col*1.25+vec3(.05,.08,0.),1.),step(length(f-vec2(0.,-.2)),.24)); float r=h21(floor(g)+vId*31.); c=mix(c,r>.93?vec3(1.,.35,.3):GOLD,step(.88,r)*step(length(f+vec2(0.,.12)),.2)); col=mix(col,c,fd); }
DRY`
const HILL = /* glsl */`{ float y=vW.y; float n=vn(vW.xz*.045+y*.03); vec3 c=mix(vec3(.07,.55,.40),vec3(.10,.68,.62),smoothstep(6.,22.,y+n*14.)); c=mix(c,vec3(.62,.44,.80),step(26.,y+n*18.)); c=mix(c,vec3(.98,.62,.68),step(38.,y+n*18.));
  vec2 g=vec2((vW.x+vW.z)*.16,y*.24+vn(vW.xz*.1)*1.2); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-vec2(.5,.8); float w=max(fwidth(g.x),fwidth(g.y)),fd=smoothstep(.6,.25,w); float e=abs(length(f)-.48); c=mix(c,c*.6,fd*step(e,.05)); c=mix(c,min(c*1.25,1.),fd*step(length(f),.25)); 
  vec2 t=fract(vW.xz*.13)-.5; float r=h21(floor(vW.xz*.13)); float tr=step(length(t+(r-.5)*.4),.2*step(.45,r))*step(y,24.)*smoothstep(.5,.2,fwidth(vW.x*.13)+fwidth(vW.z*.13)); c=mix(c,vec3(.03,.33,.24),tr); id+=tr*.02; col=c; }
DRY`
const SCREEN = /* glsl */`DRY if(L>1.8) col=mix(PAPER,vec3(.55,.56,.6),.55*step(dot(t4(vUv2),vec3(.33)),.42));`.replace('t4(vUv2)', 'texture(uMap,vUv2).rgb')
const GROUND = /* glsl */`
vec2 p2=vW.xz; float x=p2.x,z=p2.y,ax=abs(x),fx=fwidth(x),fz=fwidth(z),fm=max(fx,fz); float t=-z-3., si=floor(t/54.), lz=t-si*54.; vec2 q=vec2(ax-30.,lz-27.); float sec=step(0.,si)*step(si,6.); float side=step(0.,x);
#define FD(c) smoothstep(.45,.14,fm/(c))
#define ON(v,w) (1.-smoothstep((w),(w)+fm,abs(v)))
vec2 uvw=vec2((-z-125.)/170.,(-x-56.)/90.); bool pan=uvw.x>0.&&uvw.x<1.&&uvw.y>0.&&uvw.y<1.;
float bd=min(min(x+195.,100.-x),min(25.-z,z+500.));   // metres in from the edge of the page
float wf=wet(vW);
if(wf<0.){ // pencil
  float wx=(vn(vec2(z*.21,1.))-.5)*.05, wz=(vn(vec2(x*.21,5.))-.5)*.05, gr=.6+.4*vn(p2*9.); float k=0.;
  #define PL(v,fv,w) (1.-smoothstep((w),(w)+(fv)*1.1,abs(v)))*clamp((w)*4./(fv),.62,1.)
  k=max(k,PL(x-uPen.x+wx*.3,fx,.0035+.003*vn(vec2(z*30.,3.)))*step(uPen.z,z)*step(z,uPen.y));
  float rz=-z; for(int i=0;i<6;i++){ float c=i==0?6.5:i==1?9.:i==2?10.:i==3?30.:i==4?50.:56.; k=max(k,PL(ax-c+wx,fx,.03)*step(rz,uG*620.-float(i)*24.)*step(-3.,rz)*step(rz,385.)*(i==3?.45:.9)); }
  float reach=(uG*620.-30.+z)*1.1; if(sec>.5&&ax>9.&&ax<56.) for(int i=0;i<3;i++){ float c=i==0?7.:i==1?27.:47.; k=max(k,PL(lz-c+wz,fz,.03)*step(ax-9.,reach)*(i==1?.45:.9)); }
  if(sec>.5&&ax>9.&&ax<51.){ k=max(k,PL(length(q)-20.,fm,.012)*.4*step(30.,reach)); k=max(k,PL(max(abs(q.x),abs(q.y))-9.,fm,.014)*.8*step(40.,reach)); }
  col=mix(PAPER-.02*vn(p2*3.),vec3(.20,.21,.30),k*gr); L=1.9;
} else {
  vec3 c; float idk=0.; 
  float h=h21(vec2(si,side)*7.3+1.); vec2 qn=vec2(step(0.,q.x),step(0.,q.y)); float qh=h21(vec2(si*2.+qn.x,side*2.+qn.y)*3.1+4.);
  // the belts: a green meadow of flowers
  c=vec3(.13,.62,.36); { vec2 g=p2/2.2; g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; float r=h21(floor(g)); f+=(vec2(r,fract(r*7.))-.5)*.4; float fd=FD(2.2); c=mix(c,vec3(.08,.5,.29),fd*step(0.,petal(f+vec2(.0,-.12),2.,.3))); c=mix(c,r<.4?vec3(.97,.39,.62):r<.7?vec3(1.,.95,.85):vec3(1.,.75,.2),fd*step(0.,petal(f,5.,.21))); c=mix(c,vec3(.89,.2,.16),fd*step(length(f),.055)); }
  if(sec>.5&&abs(q.x)<21.&&abs(q.y)<21.){ float mq=max(abs(q.x),abs(q.y)); idk=.05;
    if(mq>20.){ c=vec3(1.,.95,.84); idk=.08; }
    else if(mq<10.){ c=vec3(1.,.90,.70); vec2 g=p2/2.; vec2 f=fract(g)-.5; float fd=FD(2.); float s=max(max(abs(f.x),abs(f.y)),(abs(f.x)+abs(f.y))*.72); c=mix(c,vec3(.14,.25,.71),fd*step(s,.36)); c=mix(c,GOLD,fd*step(s,.24)); c=mix(c,vec3(.89,.2,.16),step(9.3,mq)); idk=.12; }
    else if(min(abs(q.x),abs(q.y))<1.5){ c=vec3(.98,.80,.56); c=mix(c,vec3(.89,.2,.16),step(1.2,min(abs(q.x),abs(q.y)))); idk=.1; }
    else { vec3 b=qh<.25?vec3(.10,.60,.56):qh<.5?vec3(.15,.55,.28):qh<.75?vec3(.93,.42,.55):vec3(.98,.68,.2); vec2 qq=abs(q); qq=qq-vec2(qq.x>10.?15.:5.5,qq.y>10.?15.:5.5); vec2 g=(abs(q)-1.5)/3.7; vec2 f=fract(g)-.5; float r=mod(floor(g.x)+floor(g.y),2.); float fd=FD(3.7);
      c=mix(b,b*.78,r*.8*fd+.4*(1.-fd)); c=mix(c,GOLD,fd*step(0.,petal(f,8.,.40))); c=mix(c,r<.5?vec3(.89,.2,.16):vec3(.14,.25,.71),fd*step(0.,petal(f,8.,.34))); c=mix(c,vec3(1.,.93,.82),fd*step(0.,petal(f,8.,.17))); idk=.14+qh*.05; }
  }
  // the avenue
  if(ax<9.&&z>-392.&&z<6.){ if(ax<6.5){ c=vec3(.97,.735,.52); vec2 g=vec2(x/1.3+.5*mod(floor(z/.65),2.),z/.65); vec2 f=abs(fract(g)-.5); c=mix(c,vec3(.93,.64,.42),FD(.8)*.8*step(.44,max(f.x,f.y))); 
      float dz=abs(fract(z/6.)-.5)*6., dq=ax*1.9+dz*.72; c=mix(c,vec3(1.,.97,.88),step(dq,2.1)); c=mix(c,vec3(.14,.25,.71),step(dq,1.9)); c=mix(c,GOLD,step(dq,1.25)); c=mix(c,vec3(.89,.2,.16),step(0.,petal(vec2(x*1.9,dz*.72),8.,.75))); c=mix(c,vec3(1.,.97,.88),ON(ax-6.1,.12)); idk=.2+.02*step(dq,2.1); }
    else { float cv=fract((z+abs(ax-7.75)*1.1)/3.); c=cv<.34?vec3(.89,.2,.16):cv<.67?vec3(1.,.95,.84):vec3(.08,.66,.62); c=mix(vec3(.93,.6,.5),c,FD(1.6)); if(abs(ax-7.75)>1.05) c=GOLD; idk=.23; } }
  // the panel that carries the name
  if(pan){ vec2 wm=vec2(uvw.x*170.,uvw.y*90.); float e=min(min(wm.x,170.-wm.x),min(wm.y,90.-wm.y)); c=GOLD; vec3 w3=texture(uWord,uvw).rgb; c=mix(c,vec3(.89,.2,.16),step(.5,w3.b)*step(w3.b,.72)); c=mix(c,vec3(.06,.55,.35),step(.72,w3.b)); c=mix(c,vec3(1.,.97,.88),step(.5,w3.g));
    vec2 g=wm/3.; float wv=step(abs(fract(g.y+.22*sin(g.x*2.1))-.5),.07)*FD(3.); vec3 wa=mix(vec3(.10,.22,.72),vec3(.35,.72,.95),wv*.7); c=mix(c,wa,step(.5,w3.r)); idk=.3+.03*step(.5,w3.g)+.03*step(.5,w3.r); 
    if(e<5.){ c=e<1.?GOLD:vec3(.14,.25,.71); vec2 f=vec2(fract((wm.x+wm.y)/5.)-.5,(e-3.)/5.); if(e>1.) c=mix(c,vec3(.97,.39,.62),step(0.,petal(f,6.,.36))); if(e>1.) c=mix(c,vec3(1.,.95,.84),step(length(f),.1)); if(e>4.4)c=DK; idk=.38; } }
  { float gz=z+(z>-200.?68.:342.), gx=x+101.; vec2 a=abs(vec2(gx,gz)); float mg=max(a.x,a.y*(z>-200.?.98:1.12)); if(x<-56.&&mg<43.){ float ml=min(a.x,a.y); idk=.46; vec2 g=vec2(gx,gz)/8.6; vec2 f=fract(g)-.5; float od=mod(floor(g.x)+floor(g.y),2.);
    c=od<.5?vec3(.16,.60,.34):vec3(.95,.55,.62); c=mix(c,GOLD,step(0.,petal(f,8.,.42))); c=mix(c,od<.5?vec3(.89,.2,.16):vec3(.14,.25,.71),step(0.,petal(f,8.,.34))); c=mix(c,vec3(1.,.95,.84),step(0.,petal(f,8.,.16)));
    if(ml<6.){ c=vec3(1.,.90,.72); idk=.47; } if(ml<3.2){ c=mix(vec3(.10,.42,.82),vec3(.45,.83,.95),step(abs(fract((gx+gz)/2.4)-.5),.08)); idk=.48; } float st=max(max(a.x,a.y),(a.x+a.y)*.72); if(st<17.){ c=vec3(1.,.95,.84); idk=.485; } if(st<15.){ c=vec3(.10,.42,.82); idk=.49; } if(st<8.){ c=GOLD; idk=.495; } if(petal(vec2(gx,gz),8.,7.)>0.){ c=vec3(.89,.2,.16); } if(mg>39.5){ c=mg>42.2?DK:GOLD; idk=.498; } } }
  // the river
  if(x>56.&&x<82.&&bd>14.){ float bk=x-69.+sin(z*.045)*3.+sin(z*.11); if(abs(bk)<9.5){ c=vec3(.10,.42,.82); vec2 g=vec2(z/3.,x/1.8); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-vec2(.5,0.); float r=length(f); c=mix(c,vec3(.45,.83,.95),FD(1.8)*(step(abs(r-.47),.06)+step(abs(r-.25),.05))); c=mix(c,vec3(1.,.97,.88),step(8.9,abs(bk))); idk=.42; } }
  // the forecourt at the top of the avenue
  if(z<-392.&&z>-468.&&ax<62.){ vec2 g=vec2(x,z+439.)/6.; vec2 f=fract(g)-.5; float s=max(max(abs(f.x),abs(f.y)),(abs(f.x)+abs(f.y))*.72); c=vec3(1.,.95,.86); c=mix(c,vec3(.55,.85,.80),FD(6.)*step(s,.4)); c=mix(c,vec3(1.,.95,.86),FD(6.)*step(s,.31)); c=mix(c,GOLD,FD(6.)*step(0.,petal(f,8.,.2))); if(ax>60.) c=GOLD; idk=.45; }
  // the margin of the page
  if(bd<16.){ float al=(x<-179.||x>84.)?z:x; c=vec3(.50,.07,.20); idk=.5; float b=bd-8.; float cel=11.; vec2 f=vec2(fract(al/cel)-.5,b/cel); float vine=abs(b-sin(al/cel*6.2832)*3.2); c=mix(c,vec3(.12,.62,.40),step(vine,.55)); float od=mod(floor(al/cel),2.); c=mix(c,GOLD,step(0.,petal(f,8.,.44))); c=mix(c,od<.5?vec3(.97,.39,.62):vec3(.10,.66,.66),step(0.,petal(f,8.,.38))); c=mix(c,vec3(1.,.95,.84),step(0.,petal(f,8.,.2))); vec2 f2=vec2(fract(al/cel+.5)-.5,b/cel); c=mix(c,vec3(1.,.6,.11),step(0.,petal(f2,5.,.2)));
    if(bd<1.6||bd>14.6) c=GOLD; else if(bd<2.4||bd>13.8) c=DK; }
  if(bd<0.){ c=PAPER-.02*vn(p2*.5); idk=.6; float en=uEnd-(-bd)-(vn(p2*.06)-.5)*30.; if(en>0.){ c=vec3(.085,.10,.34); c=mix(c,vec3(.13,.17,.47),step(.55,vn(p2*.035))); float s=h21(floor(p2/2.6)); vec2 f=fract(p2/2.6)-.5; c=mix(c,GOLD,step(.80,s)*step(length(f),.1+.3*fract(s*37.))); c=mix(c,vec3(1.,.72,.22),exp(bd/16.)*.75); idk=.61; } else L=1.9; }
  col=c; id+=idk; if(L<1.8) L=.9;
}`

const STYLE = {
  lineW: .92, plates: .15, focus: [1, .93, .6], uniforms: {},
  defs: /* glsl */`uniform float uSkyIn,uBor; float gP=0.; const vec3 PAPER=vec3(.982,.972,.942), GOLD=vec3(.97,.765,.19);
  float petal(vec2 f,float n,float r){ return r*(.6+.4*abs(cos(atan(f.y,f.x)*n*.5)))-length(f); }`,
  sky: /* glsl */`vec3 sky(vec3 d,vec2 p){
    float h=d.y; vec3 pc=PAPER-.02*vn(p*.8/S); float wv=vn(d.xy*5.+d.z*3.)*.35+vn(d.xz*11.)*.1; float in1=uSkyIn*1.9-h*.9-wv-.02; if(in1<0.){ gP=1.; return pc; }
    float hh=h+(vn(vec2(atan(d.x,-d.z)*3.,h*9.))-.5)*.05; vec3 c=mix(vec3(1.,.80,.36),vec3(.99,.60,.50),smoothstep(.02,.16,hh)); c=mix(c,vec3(.16,.70,.72),smoothstep(.13,.34,hh)); c=mix(c,vec3(.09,.25,.66),smoothstep(.38,.85,hh));
    vec3 sd=normalize(vec3(0.,.205,-1.)); vec2 q=vec2(d.x-sd.x,d.y-sd.y)*step(d.z,0.)+vec2(9.)*step(0.,d.z); float r=length(q),a=atan(q.y,q.x);
    if(r<.36){ float f=abs(fract(a*16./6.2832)-.5)*2.; float ry=.215+.10*f; c=mix(c,vec3(1.,.88,.45),step(r,ry+.035)); c=mix(c,vec3(.89,.2,.16),step(r,ry)); c=mix(c,GOLD,step(r,ry-.014)); 
      float f2=abs(fract(a*16./6.2832+.5)-.5)*2.; c=mix(c,vec3(.10,.22,.66),step(r,.165+.03*f2)); c=mix(c,vec3(.97,.39,.62),step(abs(r-.152),.012)*step(.35,f2)); c=mix(c,GOLD,step(r,.135)); c=mix(c,vec3(1.,.95,.78),step(r,.122)); }
    // ribbon clouds, painted in bands
    vec2 cu=vec2(abs(mod(atan(d.x,-d.z)-1.25+3.14159,6.28318)-3.14159)*2.2,h*6.5); float n=fbm(cu*vec2(1.,1.35)+vec2(uT*.004,11.)); n-=abs(h-.36)*.9+.3*smoothstep(.62,.34,r); float m=(n-.44)*15.; if(m>0.&&h>.03){ float b=fract(m); vec3 k=mod(floor(m),3.)<.5?vec3(1.,.97,.9):mod(floor(m),3.)<1.5?vec3(1.,.72,.70):vec3(1.,.90,.62); c=mix(k,vec3(.62,.2,.36),smoothstep(.13,.05,b)*step(fwidth(m),.6)); }
    c=mix(c*.8,c,smoothstep(0.,.03,in1)*.6+.4); return c; }`,
  world: /* glsl */`vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
    if(L>1.75){ gP=1.; float s=max(0.,1.-lum(b)/.965-.05)*1.15; return b.r>.6&&s<.35?mix(PAPER-.02*vn(p*.8/S),vec3(.42,.43,.52),hatch(p,.85,7.*S,s*1.5)*.6):b; }
    vec3 c=b; float sh=smoothstep(.56,.40,L); c=mix(c,b*vec3(.70,.50,.62)+vec3(.02,.0,.05),sh*.72);
    c=mix(c,b*vec3(.80,.62,.66),hatch(p,.95,4.5*S,smoothstep(.80,.50,L)*.55)*(1.-sh)*.75); c=mix(c,mix(b,vec3(1.,.97,.86),.4),smoothstep(.86,1.,L)*step(L,1.5)*.5);
    c*=.965+.07*vn(p*.05/S);
    float g=smoothstep(.13,.05,distance(b/max(b.r,.01),GOLD/GOLD.r))*step(.8,b.r); float sn=sin(p.x*.012/S+p.y*.021/S+uT*.7+n.x*4.); c=mix(c,vec3(1.,.95,.66),g*smoothstep(.35,1.,sn)*.75); c=mix(c,vec3(.86,.56,.08),g*smoothstep(.35,1.,-sn)*.5);
    c=mix(c,vec3(.97,.80,.60),smoothstep(200.,900.,d)*.3); return c; }`,
  line: `vec3 lineCol(float d){ return gP>.5?vec3(.33,.34,.42):mix(vec3(.15,.035,.10),vec3(.50,.20,.34),smoothstep(35.,330.,d)); }`,
  post: /* glsl */`vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){
    if(he>.5) return c; if(gP>.5) c=mix(c,PAPER,e*.45*step(.5,vn(p*.75/S)));
    // the painted margin, as on an album page
    float m=min(min(p.x,uRes.x-p.x),min(p.y,uRes.y-p.y))/S-20.; float W=34.; if(m<W&&uBor>0.){ bool ve=min(p.x,uRes.x-p.x)<min(p.y,uRes.y-p.y); float al=((ve?p.y:p.x)-(ve?uRes.y:uRes.x)*.5)/S; float n=vn(p*.02/S)*.4+abs(al)/1400.; if(n<uBor*1.6){
      float cel=38.; float k=floor(al/cel); vec2 f=vec2(fract(al/cel)-.5,(m-W*.5)/cel); vec3 b=vec3(.10,.19,.60); float vi=abs((m-W*.5)-sin(al/cel*3.1416)*7.); b=mix(b,vec3(.15,.68,.45),step(vi,1.5)); b=mix(b,GOLD,step(0.,petal(f,8.,.36))); b=mix(b,mod(k,2.)<.5?vec3(.90,.2,.17):vec3(.97,.42,.64),step(0.,petal(f,8.,.30))); b=mix(b,vec3(1.,.95,.84),step(0.,petal(f,8.,.15))); 
      vec2 f2=vec2(fract(al/cel+.5)-.5,f.y); b=mix(b,vec3(1.,.62,.13),step(0.,petal(f2,4.,.15)));
      if(m>W-5.) b=GOLD; if(m>W-1.6||abs(m-W+6.)<1.) b=vec3(.15,.035,.10); if(m<4.) b=GOLD; if(abs(m-5.)<.8) b=vec3(.15,.035,.10); c=b; } }
    return c; }`,
}

// ---------------------------------------------------------------- the city
export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(19), lt = new V3(.55, .8, .5); scene.add(cam); cam.rotation.order = 'YXZ'
  const U = { uFz: { value: 99 }, uR: { value: 0 }, uA: { value: new THREE.Vector2(-26, -30) }, uEnd: { value: 0 }, uPen: { value: new V3(0, 0, 0) }, uG: { value: 0 }, uWord: { value: null } }
  const paint = (glsl, o = {}) => ink({ light: lt, defs: DEFS, glsl, uniforms: U, ...o })
  // ---- instanced pieces, each one rises out of the paper with its sector
  const cusped = new THREE.Shape(); cusped.moveTo(-.5, 0); cusped.lineTo(-.5, .35); cusped.quadraticCurveTo(-.42, .7, 0, 1); cusped.quadraticCurveTo(.42, .7, .5, .35); cusped.lineTo(.5, 0); const crestG = new THREE.ExtrudeGeometry(cusped, { depth: .3, bevelEnabled: false, curveSegments: 2 }); crestG.translate(0, 0, -.15)
  const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), bx = new THREE.BoxGeometry(1, 1, 1), cy = new THREE.CylinderGeometry(1, 1, 1, 22), wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .1, -1, .35, .15, 0, 0, -.35, 0, 0, .1, 0, 0, -.35, 1, .35, .15, 0, 0, -.6, -.12, 0, .1, .12, 0, .1], 3)); wing.computeVertexNormals(); wing.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(18), 2))
  const K = {
    wall: [bx, paint(WALL)], tile: [bx, paint(TILE)], box: [bx, paint(PLAIN)], drum: [cy, paint(WALL)], cyt: [cy, paint(TILE)], cyl: [new THREE.CylinderGeometry(1, 1, 1, 9), paint(PLAIN)],
    dome: [lathe([[1, 0], [1.1, .22], [1.13, .45], [1.02, .75], [.7, 1.07], [.2, 1.38], [0, 1.6]], 18), paint(DOMEG)], cone: [new THREE.ConeGeometry(1, 1, 12), paint(PLAIN)], roof: [new THREE.ConeGeometry(.7072, 1, 4), paint(PLAIN)], sph: [new THREE.SphereGeometry(1, 10, 7), paint(PLAIN)],
    crest: [crestG, paint(PLAIN)], tor: [new THREE.TorusGeometry(1, .09, 8, 36), paint(PLAIN)], tree: [new THREE.SphereGeometry(1, 10, 6), paint(LEAF)], cyp: [lathe([[.12, 0], [.8, .1], [1, .28], [.8, .55], [.4, .82], [0, 1]], 7), paint(LEAF)],
  }
  const L = {}; for (const k in K) L[k] = []
  let F = new THREE.Matrix4(), sec = 0; const o = new THREE.Object3D(), tmp = new THREE.Matrix4()
  const put = (k, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(w, h, d); o.updateMatrix(); const m = new THREE.Matrix4().multiplyMatrices(F, o.matrix); L[k].push({ m, y: Math.max(0, m.elements[13] - h * (k === 'dome' || k === 'crest' || k === 'cyp' ? 0 : .5)), sec, c, j: r() }) }
  const B = (k, x, y, z, w, h, d, c, ...a) => put(k, x, y + h / 2, z, w, h, d, c, ...a), R_ = (k, x, y, z, rad, h, c, ...a) => put(k, x, y + h / 2, z, rad, h, rad, c, ...a)
  const dome = (x, y, z, rad, c, h = 1) => { put('dome', x, y, z, rad, rad * h, rad, c); put('sph', x, y + rad * h * 1.68, z, rad * .09, rad * .09, rad * .09, C.gold); put('cone', x, y + rad * h * 1.85, z, rad * .05, rad * .36, rad * .05, C.gold) }
  const slab = (x, y, z, w, d, c = C.gold, h = .5) => B('box', x, y, z, w, h, d, c)
  const crests = (x, y, z, w, d, s, c) => { for (const [n, f] of [[w, i => [x - w / 2 + i, z + d / 2, 0]], [w, i => [x - w / 2 + i, z - d / 2, 0]], [d, i => [x + w / 2, z - d / 2 + i, 1.5708]], [d, i => [x - w / 2, z - d / 2 + i, 1.5708]]]) { const m = Math.max(2, Math.round(n / s)), q = n / m; for (let i = 0; i < m; i++) { const p = f((i + .5) * q); put('crest', p[0], y, p[1], q * .86, s * 1.05, .6, c, 0, p[2]) } } }
  const chhatri = (x, y, z, s, c) => { slab(x, y, z, s * 2, s * 2, C.cream, s * .16); for (const a of [-1, 1]) for (const b of [-1, 1]) B('box', x + a * s * .78, y + s * .16, z + b * s * .78, s * .16, s * 1.1, s * .16, C.red); slab(x, y + s * 1.26, z, s * 2.2, s * 2.2, C.gold, s * .16); dome(x, y + s * 1.42, z, s * .86, c) }
  const block = (x, y, z, w, h, d, c, cc = C.cream) => { B('wall', x, y, z, w, h, d, c); slab(x, y + h, z, w + .8, d + .8, cc, .45) }
  const flag = (x, y, z, h, c) => { B('cyl', x, y, z, .1, h, .1, C.dk); put('box', x + .9, y + h - .6, z, 1.8, 1, .08, c) }
  // screens and lettered signs
  const boards = [], signQ = Array.from({ length: 14 }, () => []), quad = new THREE.PlaneGeometry(1, 1)
  const screen = (path, x, y, z, h, ry = 0, tw) => { const w = h * 1.6, e = Math.min(1, h / 6); B('box', x, y - .35 * e, z, w + .9 * e, h + .7 * e, .5, C.gold, 0, ry); B('box', x, y - .7 * e, z - .05, w + 1.6 * e, h + 1.4 * e, .4, C.red, 0, ry); const m = new THREE.Mesh(quad, paint(SCREEN, { pat: 4, raw: 1, map: shot(path) })); o.position.set(x + Math.sin(ry) * .32, y + h / 2, z + Math.cos(ry) * .32); o.rotation.set(0, ry, 0); o.scale.set(w, h, 1); o.updateMatrix(); m.matrixAutoUpdate = false; m.base = new THREE.Matrix4().multiplyMatrices(F, o.matrix); m.sec = tw ?? sec; m.y0 = tw ? 0 : y; scene.add(m); boards.push(m); return m }
  const cell = {}; const atlas = canvasTex(2048, 2048, (g, W) => {
    const sign = (x, y, w, h, t, c, a) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.fillStyle = c; g.fillRect(0, 0, w, h); frame(g, 3, 3, w - 6, h - 6, h * .07, C.gold); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; let z = h * .68, x0 = a ? h * 1.25 : 0; g.font = `${z}px "Bangers"`; const mw = w - x0 - h * (a ? .75 : .5), tw = g.measureText(t).width; if (tw > mw) z *= mw / tw; g.font = `${z}px "Bangers"`; const X = x0 + (w - x0 - (a ? h * .35 : 0)) / 2; g.strokeStyle = C.dk; g.lineWidth = z * .16; g.strokeText(t, X + z * .03, h * .55); g.fillStyle = a ? C.gold : C.cream; g.fillText(t, X, h * .53); if (a) { disc(g, h * .72, h / 2, h * .4, C.gold, 4); disc(g, h * .72, h / 2, h * .33, C.cream, 3); g.font = `${h * .44}px "Bangers"`; g.fillStyle = C.red; g.fillText(a, h * .72, h * .53) } g.restore() }
    const cs = [C.red, C.lap, C.maroon, C.em, C.plum, '#b3260f', '#0b6d78'];[...ROWA, ...ROWB].forEach(([n], i) => { const x = (i % 2) * 1024, y = (i >> 1) * 146; sign(x, y, 1024, 146, n, cs[i % 7], (i < 7 ? 'A' : 'B') + (i % 7 + 1)); cell['s' + i] = [x, y, 1024, 146] })
    ARCHIVE.forEach((n, i) => { const x = (i % 4) * 512, y = 1030 + (i >> 2) * 128; sign(x, y, 512, 128, n, cs[(i * 3 + 1) % 7]); cell['h' + i] = [x, y, 512, 128] })
  }); const atlasM = paint(DRY_ONLY, { pat: 4, map: atlas })
  const sign = (id, x, y, z, w, ry = 0, back = 1) => { const [cx, cy_, cw, ch] = cell[id], h = w * ch / cw; if (back) B('box', x, y - .1, z, w + .3, h + .2, .22, C.dk, 0, ry); o.position.set(x + Math.sin(ry) * .16, y + h / 2, z + Math.cos(ry) * .16); o.rotation.set(0, ry, 0); o.scale.set(w, h, 1); o.updateMatrix(); signQ[sec].push([new THREE.Matrix4().multiplyMatrices(F, o.matrix), [cx / 2048, 1 - (cy_ + ch) / 2048, (cx + cw) / 2048, 1 - cy_ / 2048]]) }
  const landmark = [
    () => { // DigiInn360: a turning watchtower, one full circle
      block(0, 0, 0, 17, 9, 15, C.pink); crests(0, 9.4, 0, 17, 15, 1.7, C.cream); R_('drum', 0, 9, 0, 6, 7, C.red); R_('cyl', 0, 16, 0, 6.6, .6, C.gold); R_('drum', 0, 16.6, 0, 4.4, 4, C.cream); R_('cyl', 0, 20.6, 0, 5, .5, C.gold); put('sph', 0, 25, 0, 4.4, 4.4, 4.4, C.red); put('tor', 0, 25, 0, 6.6, 6.6, 6.6, C.gold, 1.3); put('tor', 0, 25, 0, 5.6, 5.6, 5.6, C.tq, .3, .5); put('cone', 0, 30.4, 0, .35, 2.4, .35, C.gold); for (const a of [-7, 7]) for (const b of [-6, 6]) chhatri(a, 9.4, b, 1.3, C.tq)
      screen(ROWA[0][1], 0, 1.6, 8, 6); sign('s0', 0, 9.6, 8.2, 13) },
    () => { // ShadowAD: a heap of dark blocks with a lamp inside
      const cs = ['#2b2a63', '#3a3c86', '#23204f']; for (let i = 0; i < 34; i++) { const l = i < 14 ? 0 : i < 24 ? 1 : i < 30 ? 2 : 3, R = [7.4, 5.4, 3.4, 1.3][l], a = i * 2.4 + l; B('tile', Math.cos(a) * R * (.6 + r() * .45), l * 4, Math.sin(a) * R * (.6 + r() * .45) - 1, 4.4, 4.2, 4.4, cs[i % 3], (r() - .5) * .3, r() * 2, (r() - .5) * .3) } for (let i = 0; i < 9; i++) put('sph', Math.cos(i * .7) * 6.6, 3 + (i % 4) * 3.5, Math.sin(i * .7) * 6.4, 1, 1, 1, C.gold)
      R_('cyl', 0, 16, -1, 2.6, .5, C.gold); R_('cyt', 0, 16.5, -1, 1.9, 4, C.saf); dome(0, 20.5, -1, 2.2, C.lap); screen(ROWA[1][1], 0, 2.2, 8.4, 6.4); sign('s1', 0, 10.4, 8.6, 13) },
    () => { // SysBastion: a fort that says no
      block(0, 0, -1, 14, 9, 13, C.saf); crests(0, 9.4, -1, 15, 14, 1.8, C.red); for (const a of [-1, 1]) for (const b of [-1, 1]) { R_('drum', a * 7.6, 0, -1 + b * 6.6, 2.7, 13, C.red); R_('cyl', a * 7.6, 13, -1 + b * 6.6, 3.1, .6, C.gold); for (let i = 0; i < 8; i++) put('crest', a * 7.6 + Math.cos(i / 8 * TAU) * 2.8, 13.6, -1 + b * 6.6 + Math.sin(i / 8 * TAU) * 2.8, 1.5, 1.6, .7, C.cream, 0, -i / 8 * TAU + 1.57) } block(0, 9.4, -2, 7, 6, 6, C.maroon); dome(0, 15.8, -2, 3.2, C.gold); flag(5.8, 14, 5.6, 5, C.em); flag(-9.4, 14, 5.6, 5, C.em); screen(ROWA[2][1], 0, 1.4, 7, 5.8); sign('s2', 0, 9.4, 7, 10.5) },
    () => { // Aegis Shield: the box, open, with the shield standing up out of it
      B('tile', 0, 0, 0, 17, 8, 13, C.lap); slab(0, 8, 0, 17.6, 13.6, C.gold, .7); B('box', 0, 8.6, -7.2, 17, 1, 11, C.tq, -1.25); const sh = (s, z, c) => { B('box', 0, 9 + (1 - s) * 5, z, 9.4 * s, 9 * s, .7, c); for (const a of [-1, 1]) B('box', a * 2.35 * s, 9 + (1 - s) * 5 + 6.6 * s, z, 4.7 * s, 5.2 * s, .7, c); put('box', 0, 9.3 + (1 - s) * 5, z, 6.6 * s, 6.6 * s, .7, c, 0, 0, .7854) }; sh(1, -1, C.gold); sh(.84, -.7, C.red); sh(.62, -.4, C.cream); put('sph', 0, 16.6, .3, 1.7, 1.7, .6, C.gold); for (const a of [-7.4, 7.4]) { R_('cyt', a, 8.6, 4.8, .8, 5, C.pink); put('sph', a, 14.4, 4.8, 1.1, 1.1, 1.1, C.gold) } screen(ROWA[3][1], 0, 1, 6.8, 6); sign('s3', 0, 8, 7.1, 13) },
    () => { // AeroNexus: a phone the size of a control tower, a plane going round it
      block(0, 0, 0, 16, 6, 13, C.tq); crests(0, 6.4, 0, 16, 13, 1.7, C.cream); B('box', 0, 6, -1, 9.6, 19, 1.8, C.dk); B('box', 0, 6.7, 0, 8.6, 17.4, .3, C.gold); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) B('tile', -3 + i * 2, 8 + j * 1.9, .2, 1.5, 1.5, .3, [C.red, C.em, C.pink, C.saf, C.lap][(i + j * 3) % 5]); B('box', 0, 6.9, .2, 3, .4, .3, C.cream); put('cyl', 5, 26.6, 0, .5, 7, .5, C.cream, 0, 0, 1.45); put('box', 5, 26.6, 0, 1.4, .25, 8.4, C.red, 0, .2, 0); put('box', 1.7, 27.4, 0, 1.1, 1.8, .25, C.red); B('cyl', 5, 24.8, 0, .1, 2, .1, C.dk); for (const a of [-6.6, 6.6]) chhatri(a, 6.4, 5, 1.3, C.red); screen(ROWA[4][1], 0, 17.4, .5, 4.9); sign('s4', 0, 5.2, 6.7, 12) },
    () => { // DarkIntel360: a lighthouse under a purple planet
      block(0, 0, 0, 16, 7, 14, C.plum); crests(0, 7.4, 0, 16, 14, 1.7, C.pink); for (let i = 0; i < 4; i++) R_('cyt', 0, 7 + i * 4, -1, 4.4 - i * .55, 4, i % 2 ? C.cream : C.pink); R_('cyl', 0, 23, -1, 3.7, .6, C.gold); R_('cyl', 0, 23.6, -1, 1.9, 2.6, '#ffe98a'); put('sph', 0, 29, -1, 3.9, 3.9, 3.9, '#8d4fd0'); put('tor', 0, 29, -1, 6, 6, 6, C.gold, 1.25, .25); for (const a of [-6.4, 6.4]) dome(a, 7.4, 5, 1.8, C.lap); screen(ROWA[5][1], 0, 1, 7.4, 5.4); sign('s5', 0, 7.4, 7.6, 12.5) },
    () => {}, // AppSiege is the tower you climb, below
    () => { // Rivera Travels: a suitcase with the Alps behind it and a balloon over it
      for (const [x, h, w] of [[-5, 17, 7], [4, 22, 9], [9, 13, 5], [-9, 11, 5]]) { put('roof', x, h / 2, -6, w * 1.5, h, w * 1.2, C.tq, 0, .5); put('roof', x, h * .84, -6, w * .5, h * .34, w * .4, C.cream, 0, .5) } B('tile', 0, 1, 2, 16, 10, 8, C.saf); for (const a of [-5, 5]) B('box', a, .9, 2, 1.2, 10.3, 8.3, C.maroon); for (const a of [-1.8, 1.8]) B('box', a, 11, 2, .5, 1.7, .5, C.dk); B('box', 0, 12.5, 2, 4.2, .6, .7, C.dk); for (const a of [-6, 6]) put('cyl', a, .5, 2, .6, 8, .6, C.dk, 1.57); put('sph', -4, 25, 2, 4.2, 4.6, 4.2, C.red); put('tor', -4, 25, 2, 4.2, 4.2, 4.2, C.gold, 1.57); B('tile', -4, 17, 2, 2, 1.7, 2, C.cream); for (const a of [-1, 1]) B('cyl', -4 + a, 18.6, 2, .07, 3.4, .07, C.dk); screen(ROWB[0][1], 0, 2.4, 6.4, 6); sign('s7', 0, 9.2, 6.6, 13.5) },
    () => { // Mayvn: a megaphone and a wall of dates
      block(0, 0, -1, 16, 8, 12, C.tq); B('box', 0, 8.4, -3, 13, 9.5, 1, C.cream); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) B('tile', -4.8 + i * 2.4, 9.3 + j * 2.6, -2.5, 1.9, 2, .5, [C.red, C.saf, C.em, C.pink, C.lap][(i * 2 + j) % 5]); B('box', 0, 17.9, -3, 13.6, 1.7, 1.4, C.red); put('cone', 0, 22.6, 1, 3.4, 8, 3.4, C.saf, -1.25, 0, 0); put('tor', 0, 23.6, 4.6, 3.3, 3.3, 3.3, C.gold, .3); B('cyl', 0, 18.6, -1, .5, 3.4, .5, C.dk); for (const a of [-6.8, 6.8]) chhatri(a, 8.4, 3.4, 1.3, C.pink); screen(ROWB[1][1], 0, 1, 5.4, 5.6); sign('s8', 0, 7.6, 5.7, 10) },
    () => { // iWrity: a stack of books and a quill
      [[C.red, 17, 13], [C.em, 15, 12], [C.saf, 16, 11], [C.lap, 13, 10.5], [C.pink, 14, 9.5]].forEach(([c, w, d], i) => { B('box', 0, i * 3.4, 0, w, 3.2, d, c, 0, (i % 2 - .5) * .14); B('box', .4, i * 3.4 + .4, .4, w - .3, 2.4, d, C.cream, 0, (i % 2 - .5) * .14); B('box', -w / 2 + 1.4, i * 3.4 - .04, 0, .8, 3.3, d + .4, C.gold, 0, (i % 2 - .5) * .14) }); put('cyl', 4, 23, 0, .25, 13, .25, C.cream, 0, 0, -.35); put('sph', 5.4, 26.6, 0, 1.6, 6, .35, C.cream, 0, 0, -.35); put('sph', 5.6, 27, .1, .9, 4.6, .4, C.tq, 0, 0, -.35); R_('cyt', -3, 17, 0, 2, 2.6, C.maroon); R_('cyl', -3, 19.6, 0, 1.2, .8, C.gold); screen(ROWB[2][1], 0, 2, 7, 6.6); sign('s9', 0, 10.4, 7, 11) },
    () => { // BestCarEvents: the grandstand and the red car on the roof
      for (let i = 0; i < 5; i++) B('tile', 0, 0, -6 + i * 2.4, 17, 11 - i * 2, 2.4, [C.lap, C.cream][i % 2]); for (const a of [-7.8, 7.8]) B('box', a, 0, -5, .7, 17, .7, C.gold); B('box', 0, 16.4, -2.6, 18, .6, 9, C.red, .12); for (let i = 0; i < 7; i++) flag(-8 + i * 2.6, 17.4, -4, 3.4, [C.gold, C.em, C.pink][i % 3]); block(0, 0, 5.6, 17, 8.6, 4, C.cream); const cz = 5.6, y = 9.6; B('box', 0, y + .3, cz, 9.6, 1.6, 3.6, C.red); put('sph', 3.6, y + 1.4, cz, 2.6, 1, 1.7, C.red); put('sph', -.8, y + 2.1, cz, 2.3, 1.3, 1.5, C.dk); put('sph', -3.8, y + 1.5, cz, 1.8, 1.1, 1.7, C.red); for (const a of [-3, 3]) { put('cyl', a, y + .5, cz, 1.05, 4.2, 1.05, C.dk, 1.57); put('cyl', a, y + .5, cz, .55, 4.4, .55, C.gold, 1.57) } screen(ROWB[3][1], 0, 1, 7.8, 5.4); sign('s10', 0, 7.4, 7.9, 12) },
    () => { // Law And Bar Academy: the portico and the scales
      slab(0, 0, 0, 18, 16, C.cream, .8); slab(0, .8, 0, 17, 15, C.sand, .8); block(0, 1.6, -2, 15, 10, 9, C.em); for (let i = 0; i < 6; i++) { const x = -7 + i * 2.8; R_('cyl', x, 1.6, 6, .72, 9.6, C.cream); B('box', x, 11.2, 6, 1.9, .5, 1.9, C.gold) } B('tile', 0, 11.7, 1.4, 17, 1.8, 12, C.lap); put('roof', 0, 16, 1.4, 17.4, 5, 12.4, C.red, 0, .7854); B('cyl', 0, 18, 1, .3, 8, .3, C.gold); B('box', 0, 24.6, 1, 9, .4, .4, C.gold); for (const a of [-4.2, 4.2]) { B('cyl', a, 21.4, 1, .07, 3.2, .07, C.dk); put('sph', a, 21.2, 1, 1.7, .7, 1.7, C.gold) } put('sph', 0, 26.2, 1, .8, .8, .8, C.gold); screen(ROWB[4][1], 0, 2.4, 7, 5.6); sign('s11', 0, 11.6, 7.7, 15.5) },
    () => { // Oracle Grupo: the wheel over the mine, and the coin
      block(0, 0, 0, 16, 7, 13, C.maroon); for (let i = 0; i < 6; i++) { B('tile', -6.2 + i * 2.5, 7.4, 3, 2.1, 5, 4, C.dk); put('tor', -6.2 + i * 2.5, 10.4, 5.1, .75, .75, .75, C.tq); put('tor', -6.2 + i * 2.5, 8.7, 5.1, .75, .75, .75, C.gold) } for (const a of [-1, 1]) for (const b of [-1, 1]) put('box', a * 3, 15, -3 + b * 2, .7, 17, .7, C.saf, -b * .1, 0, a * .14); for (const y of [11, 15, 19]) B('box', 0, y, -3, 7.6 - (y - 11) * .28, .5, 5, C.saf); put('tor', 0, 24.6, -3, 4, 4, 4, C.red); for (let i = 0; i < 3; i++) put('box', 0, 24.6, -3, .3, 7.8, .3, C.red, 0, 0, i * 1.05); put('cyl', 0, 24.6, -3, 1.9, .9, 1.9, C.gold, 1.57); screen(ROWB[5][1], 0, 1, 6.8, 5.4); sign('s12', 0, 7, 7, 12.5) },
    () => { // Sweden Relocators: the red house, the open door, the key
      B('box', 0, 0, 0, 15, 9, 12, '#c8281e'); for (const a of [-7.4, 7.4]) for (const b of [-6, 6]) B('box', a, 0, b, .7, 9.1, .7, C.cream); put('roof', 0, 12, 0, 17, 6.4, 14, C.lap, 0, .7854); B('box', 4, 11, -2, 1.7, 5.4, 1.7, C.cream); slab(4, 16.4, -2, 2.3, 2.3, C.red); put('tor', -1, 23.4, 0, 2.6, 2.6, 2.6, C.gold); put('tor', -1, 23.4, .3, 1.7, 1.7, 1.7, C.gold); B('box', -1, 15, 0, .9, 6, .8, C.gold); for (const y of [15.2, 16.9]) B('box', .2, y, 0, 2, .8, .8, C.gold); for (const [a, c] of [[-7.6, C.saf], [-5.6, C.em], [6.8, C.pink]]) { B('tile', a, 0, 8, 2, 2, 1.6, c); B('box', a, 2, 8, .8, .4, .3, C.dk) } B('box', -6, 9, 7, .2, 6, .2, C.dk); B('box', -4.4, 12.4, 7, 3.2, 2.1, .1, C.lap); B('box', -4.4, 13.2, 7.02, 3.22, .45, .12, C.gold); B('box', -5, 12.4, 7.02, .45, 2.12, .12, C.gold); screen(ROWB[6][1], 0, 1, 6.3, 5.6); sign('s13', 0, 7.8, 6.6, 13) },
  ]
  const cols = [C.red, C.pink, C.saf, C.cream, C.tq, C.em, C.sand, '#8d4fd0', C.lap], pick = a => a[(r() * a.length) | 0]
  const person = (x, z, s = 1) => { const c = pick([C.red, C.saf, C.em, C.lap, C.pink, C.cream, C.plum]); const a = r() * 6, up = r() < .55; B('cone', x, 0, z, .44 * s, 1.75 * s, .36 * s, c); B('cyl', x, .72 * s, z, .31 * s, .12 * s, .26 * s, C.gold); for (const q of [-1, 1]) put('box', x - Math.sign(x) * .175 * s, 1.52 * s, z + q * .075 * s, .05 * s, .07 * s, .045 * s, C.dk); for (const q of [-1, 1]) put('cyl', x + Math.cos(a) * q * .3 * s, (up ? 1.4 : 1.02) * s, z + Math.sin(a) * q * .3 * s, .07 * s, .62 * s, .07 * s, c, 0, -a, up ? -q * .7 : q * .6); put('sph', x, 1.5 * s, z, .19 * s, .24 * s, .19 * s, '#b8703f'); put('sph', x, 1.74 * s, z, .27 * s, .13 * s, .27 * s, pick([C.cream, C.red, C.gold])); if (r() < .4) B('box', x, 1.88 * s, z, .5 * s, .2 * s, .4 * s, C.saf) }
  const treeAt = (x, z, s) => { B('cyl', x, 0, z, .16 * s, 1.5 * s, .16 * s, '#7a3b22'); put('tree', x, 2.5 * s, z, 1.35 * s, 1.5 * s, 1.35 * s, pick(['#13874a', '#1fa25a', '#0c7463', '#5fae2e'])) }, cypress = (x, z, h) => put('cyp', x, 0, z, h * .15, h, h * .15, '#0c6b49')
  for (let i = 0; i < 14; i++) {
    const side = i < 7 ? -1 : 1, n = i % 7, z = ZC(n); sec = i; const S = new THREE.Matrix4().makeRotationY(-side * Math.PI / 2); S.setPosition(side * X0, 0, z); F = S
    landmark[i]()
    // four quarters of shops around the market
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const back = b < 0; for (let k = 0; k < (back ? 4 : 2); k++) { const x = a * (back ? 5 + (k % 2) * 7 : 14.6), y = b * (back ? 16.2 - (k > 1 ? 3.6 : 0) : 5.5 + k * 9), w = 4.4 + r() * 1.6, h = 3.3 * (1 + (r() * 2.4 | 0)), c = pick(cols); if (back && k > 1 && k % 2 === 0) continue; B('wall', x, 0, y, w, h, 4.2 + r(), c); slab(x, h, y, w + .5, 5, C.gold, .35); const q = r(); if (q < .3) dome(x, h + .35, y, 1.5, pick([C.tq, C.lap, C.red, C.pink])); else if (q < .55) chhatri(x, h + .3, y, 1, pick([C.em, C.saf])); else if (q < .8) for (let e = 0; e < 3; e++) put('crest', x - w / 3 + e * w / 3, h + .3, y + 2.2, w / 3.4, 1.1, .4, C.red) }
      for (let k = 0; k < 2; k++) cypress(a * 11.6, b * (12.4 + k * 5), 5 + r() * 2); treeAt(a * 18, b * 2.6, 1.1); treeAt(a * (17 + r()), b * 18, 1.2) }
    F = new THREE.Matrix4()
    // the green belt after it, with two small houses from the archive
    const bz = z - 27; for (let k = 0; k < 2; k++) { const idx = i * 2 + k, X = side * (14.5 + k * 11.5), c = pick([C.red, C.pink, C.saf, C.tq, '#8d4fd0', C.em]); F = new THREE.Matrix4().makeRotationY(k ? 0 : -side * .9); F.setPosition(X, 0, bz - (k ? 0 : .5)); B('wall', 0, 0, 0, 6, 3.4, 5, c); if (idx % 3) { put('roof', 0, 4.7, 0, 7, 2.8, 6, pick([C.red, C.lap, C.maroon]), 0, .7854) } else { slab(0, 3.4, 0, 6.6, 5.6, C.gold, .3); dome(0, 3.7, 0, 1.7, C.tq) } sign('h' + idx, 0, 3.3, 2.75, 6.2) } F = new THREE.Matrix4()
    for (let k = 0; k < 7; k++) treeAt(side * (20 + k * 5 + r() * 2), bz + (k % 2 ? 5 : -5) + r(), .8 + r() * .7)
    for (let k = 0; k < 5; k++) person(side * (7 + r() * 1.6), z + 22 - k * 9 - r() * 6, 1.05); for (let k = 0; k < 3; k++) { const Z = z + 20 - k * 20; R_('cyt', side * 9.7, 0, Z, .32, 1, C.red); B('cyl', side * 9.7, 1, Z, .1, 4, .1, C.lap); put('sph', side * 9.7, 5.4, Z, .5, .6, .5, C.gold) }
    // beyond the sectors
    for (let k = 0; k < 5; k++) treeAt(side < 0 ? -(53 + r() * 3) : 85 + r() * 0 - r() * 3, z + 24 - k * 11 + r() * 4, 1 + r() * .7); if (side < 0) { cypress(-151 - r() * 4, z + 10, 9); cypress(-153, z - 14, 11); treeAt(-150 - r() * 3, z - 2, 1.6) } else { treeAt(54 + r() * 2, z + 12, 1.3); treeAt(54.5, z - 12, 1.2); for (let k = 0; k < 1; k++) { const X = 69 - Math.sin((z + 6) * .045) * 3, Z = z + 6; put('box', X, .5, Z, 2, .9, 5.4, pick([C.red, C.saf, C.pink])); put('roof', X, 3.4, Z, 3.4, 4.4, .5, C.cream, 0, .7854); B('cyl', X, .9, Z, .1, 4.6, .1, C.dk) } }
  }
  sec = 5; F = new THREE.Matrix4(); for (const gz of [-68, -342]) for (let k = 0; k < 6; k++) for (const s of [-1, 1]) for (const q of [-1, 1]) { const d = 19 + k * 3.6; cypress(-101 + s * d, gz + q * 7.2, 6); if (k < 5) cypress(-101 + q * 7.2, gz + s * d, 6) }
  for (let k = 0; k < 74; k++) { const c = k % 8, w = (k / 8) | 0, far = k > 23; treeAt(-62 - c * 11 - (w % 2) * 5 + r() * 2, far ? -394 - (w - 3) * 11 : -1 - w * 9 + 6, 1.5 + r() * .6) }
  // A7, AppSiege: a siege tower that builds itself while you climb it
  const T0 = new V3(-30, 0, ZC(6)), FL = 11, FH = 6; F = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(T0.x, 0, T0.z); const cap = f => 9.4 - f * .12
  for (let f = 0; f < FL; f++) { sec = 100 + f; const y = f * FH + (f ? 0 : 1.2), w = cap(f) * 2, h = FH - (f ? 0 : 1.2); B('wall', 0, y, -3, w - 5, h - .6, w - 8, [C.pink, C.tq, C.saf, C.cream][f % 4]); B('tile', 0, f * FH + FH - .5, -1, w, .5, w - 2, [C.lap, C.red, C.em, C.maroon][f % 4]); for (const a of [-1, 1]) { B('tile', a * (w / 2 - .7), y, 7, 1.2, h, 1.2, C.red); B('tile', a * (w / 2 - .7), y, -8.5, 1.2, h, 1.2, C.lap); put('box', a * (w / 2 - .7), y + h / 2, -.8, .5, .5, 16, C.gold, .36 * (f % 2 ? 1 : -1)) } for (let k = 0; k < 7; k++) put('crest', a_(k, w), f * FH + FH - .04, w / 2 - 2.3, 1.0, .75, .3, f % 2 ? C.em : C.lap)
    // the ladder, up the middle of the front
    for (const a of [-1, 1]) B('box', a * .62, f * FH, 9.3, .16, FH, .16, C.maroon); for (let k = 0; k < 8; k++) put('cyl', 0, f * FH + .4 + k * .75, 9.3, .07, 1.3, .07, k % 2 ? C.gold : C.cream, 0, 0, 1.5708); B('tile', 0, f * FH, 8.4, 1.5, FH, .3, f % 2 ? C.lap : C.maroon) }
  function a_(k, w) { return (k - 3) * w / 7.4 }
  sec = 100; for (const a of [-1, 1]) for (const b of [-6, 5]) { put('cyl', a * 9.6, 2, b, 2, 1, 2, C.dk, 0, 0, 1.57); put('cyl', a * 9.6, 2, b, 1.3, 1.2, 1.3, C.gold, 0, 0, 1.57) }
  ['cover', 'st-00', 'st-07', 'st-05', 'st-10', 'st-08', 'st-09', 'st-12', 'st-15', 'st-11', 'st-13', 'st-17', 'st-21', 'film-1-2', 'st-07', 'cover'].forEach((n, i) => { const f = 1 + (i >> 1); sec = 100 + f; screen(`appsiege/${n}.webp`, i % 2 ? 2.5 : -2.5, f * FH + (i % 2 ? 1.2 : 2.9), 8.9, 1.85, 0, sec) }); sec = 6; sign('s6', 0, .4, 10.4, 11)
  sec = 110; for (const b of [-8, 6]) flag(7.4, 66, b, 6, C.red)
  // the gates over the avenue, one for each line of the record
  const gates = RECORD.map(([a, b], i) => { F = new THREE.Matrix4(); sec = i; const z = ZC(i) - 27; for (const s of [-1, 1]) { B('tile', s * 8.6, 0, z, 1.7, 9, 1.7, [C.lap, C.red, C.em, C.maroon, C.lap][i]); chhatri(s * 8.6, 13.2, z, 1.1, C.tq) } B('box', 0, 8.6, z, 19, .5, 1.3, C.gold); B('box', 0, 13.1, z, 19.4, .5, 1.5, C.gold); for (let k = 0; k < 9; k++) put('crest', (k - 4) * 1.75, 13.6, z, 1.6, 1.7, .4, k % 2 ? C.red : C.gold); const m = new THREE.Mesh(quad, paint(DRY_ONLY, { pat: 4, map: gateArt(a, b, [C.red, C.lap, C.maroon, C.em, '#b3260f'][i]), side: 2 })); m.matrixAutoUpdate = false; m.base = new THREE.Matrix4().compose(new V3(0, 11, z), new THREE.Quaternion(), new V3(16.8, 4.2, 1)); m.sec = i; m.y0 = 9; scene.add(m); boards.push(m); return m })
  // Faisal Mosque at the head of the avenue: a plain drawing, eight folds of white and four pencils
  const MZ = -433; sec = 90; F = new THREE.Matrix4(); B('box', 0, 0, MZ, 96, 1.6, 66, C.cream); for (const a of [-1, 1]) for (const b of [-1, 1]) { B('box', a * 42, 1.6, MZ + b * 29, 3, 64, 3, '#fffaf0'); put('roof', a * 42, 71.6, MZ + b * 29, 3, 12, 3, '#fffaf0', 0, .7854); B('box', a * 42, 58, MZ + b * 29, 3.5, 1, 3.5, C.gold); put('cone', a * 42, 79, MZ + b * 29, .3, 4, .3, C.gold) }
  { const v = [], A = [0, 40, 0], cn = [[-27, -24], [27, -24], [27, 24], [-27, 24]].map(p => [p[0], 0, p[1]]), md = cn.map((p, i) => { const q = cn[(i + 1) % 4]; return [(p[0] + q[0]) / 2 * .62, 13, (p[2] + q[2]) / 2 * .62] }); cn.forEach((p, i) => { const q = cn[(i + 1) % 4], m = md[i]; v.push(...A, ...m, ...p, ...A, ...q, ...m, ...p, ...m, ...[(p[0] + q[0]) / 2 * .74, 0, (p[2] + q[2]) / 2 * .74], ...m, ...q, ...[(p[0] + q[0]) / 2 * .74, 0, (p[2] + q[2]) / 2 * .74]) }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(v.length / 3 * 2), 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, paint(PLAIN, { color: '#fffaf0', side: 2 })); m.matrixAutoUpdate = false; m.base = new THREE.Matrix4().makeTranslation(0, 1.6, MZ); m.sec = 90; m.y0 = 0; scene.add(m); boards.push(m) }
  for (let k = 0; k < 16; k++) for (const s of [-1, 1]) cypress(s * (52 + (k % 2) * 6), -398 - k * 4.3, 7 + r() * 4)
  // the Margalla Hills, two ridges along the top and the far edge of the page
  const ridge = (at, n, H, wd, sd) => { const p = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, [x, z, nx, nz] = at(t), e = Math.min(1, t * 9, (1 - t) * 9), h = H * e * (.55 + .28 * Math.sin(t * 23 + sd) + .17 * Math.sin(t * 51 + sd * 2) + .1 * Math.sin(t * 97)); [[0, 0], [.22, .42], [.36, .5], [.5, 1], [.66, .72], [1, 0]].forEach(([a, b]) => { const j = Math.sin(i * 2.1 + a * 9) * wd * .06; p.push(x + nx * (a * wd + j), h * b, z + nz * (a * wd + j)) }); if (i < n) for (let k = 0; k < 5; k++) { const a = i * 6 + k; ix.push(a, a + 6, a + 1, a + 1, a + 6, a + 7) } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, paint(HILL, { side: 2 })); m.matrixAutoUpdate = false; m.base = new THREE.Matrix4(); m.sec = 91; m.y0 = 0; scene.add(m); boards.push(m) }
  ridge(t => [mix(-180, 84, t), -472 - 3 * Math.sin(t * 9), 0, -1], 60, 46, 13, 1); ridge(t => [-154, mix(8, -482, t), -1, 0], 90, 34, 25, 4); ridge(t => [mix(-560, 560, t), -640 - 60 * Math.sin(t * 3), 0, -1], 70, 120, 90, 2.4)
  // ---- pieces become meshes
  const parts = []; let tris = 0
  for (const k in K) { const l = L[k], m = new THREE.InstancedMesh(K[k][0], K[k][1], l.length), c = new THREE.Color(); l.forEach((p, i) => { m.setColorAt(i, c.set(p.c)); m.setMatrixAt(i, p.m); p.i = i }); m.frustumCulled = false; scene.add(m); const by = new Map(); l.forEach(p => { if (!by.has(p.sec)) by.set(p.sec, []); by.get(p.sec).push(p) }); parts.push([m, by]); tris += l.length * (K[k][0].index ? K[k][0].index.count : K[k][0].attributes.position.count) / 3 }
  signQ.forEach((q, i) => { if (!q.length) return; const p = [], uv = [], n = [], ix = [], v = new V3(); q.forEach(([m, u], j) => { [[-.5, -.5, u[0], u[1]], [.5, -.5, u[2], u[1]], [.5, .5, u[2], u[3]], [-.5, .5, u[0], u[3]]].forEach(c => { v.set(c[0], c[1], 0).applyMatrix4(m); p.push(v.x, v.y, v.z); uv.push(c[2], c[3]); v.set(0, 0, 1).transformDirection(m); n.push(v.x, v.y, v.z) }); ix.push(j * 4, j * 4 + 1, j * 4 + 2, j * 4, j * 4 + 2, j * 4 + 3) }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, atlasM); m.matrixAutoUpdate = false; m.base = new THREE.Matrix4(); m.sec = i; m.y0 = 3; m.sign = 1; scene.add(m); boards.push(m) })
  // the page itself
  U.uWord.value = canvasTex(1536, 813, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'
    const blu = (v) => `rgb(0,0,${v})`; g.strokeStyle = blu(150); g.lineWidth = 11; const vine = (x, y, s, f) => { for (let k = 0; k < 3; k++) { g.beginPath(); for (let t = 0; t < 34; t++) { const a = t * .32, q = s * Math.exp(-t * .075); g.lineTo(x + f * Math.cos(a + k * 2.1) * q, y + Math.sin(a + k * 2.1) * q) } g.stroke() } }
    for (const [x, y, s, f] of [[170, 170, 120, 1], [180, 640, 120, -1], [1366, 170, 120, -1], [1356, 640, 120, 1], [440, 130, 80, -1], [1100, 690, 90, 1], [470, 700, 70, 1], [1090, 130, 90, -1]]) vine(x, y, s, f)
    g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 90; i++) { const x = 60 + r() * 1410, y = 60 + r() * 690; g.fillStyle = blu(i % 3 ? 255 : 150); g.beginPath(); for (let k = 0; k < 6; k++) g.arc(x + Math.cos(k * 1.047) * 13, y + Math.sin(k * 1.047) * 13, 9, 0, 7); g.fill() }
    word(g, w / 2, h / 2, 57, '#000', .7); word(g, w / 2, h / 2, 57, '#0f0', .38); word(g, w / 2, h / 2, 57, '#ff0', .02) })
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 1, 1), ink({ light: lt, defs: DEFS + 'uniform vec3 uPen; uniform float uG; uniform sampler2D uWord;', glsl: GROUND, uniforms: U })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -300); scene.add(ground)
  // the row letters, pencilled on the plots
  const letT = canvasTex(1024, 512, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '150px "Bangers"'; g.lineJoin = 'round'; for (let i = 0; i < 14; i++) { const x = (i % 7 + .5) * w / 7, y = ((i / 7 | 0) + .5) * h / 2; g.strokeStyle = '#3b3d4c'; g.lineWidth = 9; g.strokeText((i < 7 ? 'A' : 'B') + (i % 7 + 1), x, y) } })
  const letG = new THREE.BufferGeometry(), lp = [], lu = [], ln = [], li = []; for (let i = 0; i < 14; i++) { const x = (i < 7 ? -1 : 1) * 18.5, z = ZC(i % 7) + 2, a = (i % 7) / 7, b = i < 7 ? .5 : 0, n = i * 4; lp.push(x - 7, .06, z + 12, x + 7, .06, z + 12, x + 7, .06, z - 12, x - 7, .06, z - 12); lu.push(a, b, a + 1 / 7, b, a + 1 / 7, b + .5, a, b + .5); for (let k = 0; k < 4; k++) ln.push(0, 1, 0); li.push(n, n + 1, n + 2, n, n + 2, n + 3) }
  letG.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); letG.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2)); letG.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3)); letG.setIndex(li); const letters = new THREE.Mesh(letG, ink({ pat: 4, map: letT, light: lt, defs: DEFS, uniforms: U, id: .5, glsl: 'if(wet(vW)>0.) discard; L=1.9;' })); scene.add(letters)
  // crumbs from the eraser
  { const n = 46, m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.0075, .02, 4, 8), ink({ color: '#ff9db3', light: lt }), n); for (let i = 0; i < n; i++) { const a = r() * TAU, d = .2 + r() * 1.7; o.position.set(Math.cos(a) * d, .004, -.75 + Math.sin(a) * d * .8); o.rotation.set(1.57, 0, r() * 6); o.scale.setScalar(.6 + r()); o.updateMatrix(); m.setMatrixAt(i, o.matrix) } m.frustumCulled = false; scene.add(m); w_crumbs = m }

  // ---------------------------------------------------------------- the trucks
  const tail = tailArt(), crown = crownArt(), flat = c => ink({ color: c, light: lt }), pt = (map, side = 0) => ink({ pat: 4, map, light: lt, side }), tile = c => ink({ color: c, light: lt, defs: DEFS, glsl: TILE.replace('DRY', ''), uniforms: U })
  const TW = 2.7, TH = 3.5, TL = 6.6
  const truck = (c1, c2, tint) => { const G = new THREE.Group(), side = sideArt(c1, c2), Q = []; const A = (m, x, y, z, ry = 0, rx = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, 0); G.add(m); return m }, pl = (w, h) => new THREE.PlaneGeometry(w, h)
    A(new THREE.Mesh(pl(TW, TH), pt(tail)), 0, .95 + TH / 2, .02); for (const s of [-1, 1]) A(new THREE.Mesh(pl(TL, TH * .74), pt(side)), s * (TW / 2 + .02), .95 + TH * .37 + .5, -TL / 2, s * Math.PI / 2)
    A(new THREE.Mesh(new THREE.BoxGeometry(TW, TH, TL), tile(c1)), 0, .95 + TH / 2, -TL / 2 - .01); A(new THREE.Mesh(new THREE.BoxGeometry(TW - .3, .12, TL - .3), tile(C.pink)), 0, .95 + TH, -TL / 2)
    A(new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.1, 1.9), tile(c2)), 0, 2.5, -TL - 1.05); A(new THREE.Mesh(new THREE.BoxGeometry(2.1, 1, 1), tile(C.saf)), 0, 1.45, -TL - 2.4); A(new THREE.Mesh(new THREE.BoxGeometry(2.1, .75, .1), flat('#9fe8f2')), 0, 2.4, -TL - 2.02)
    const cg = new THREE.PlaneGeometry(3.7, 1.9), cm = pt(crown, 2); A(new THREE.Mesh(cg, cm), 0,   .95 + TH + .45, -TL - 1.0, 0, .16)
    // rails, posts, bumper
    const gold = [], add1 = (x, y, z, w, h, d, c) => gold.push([x, y, z, w, h, d, c]); for (const s of [-1, 1]) { add1(s * TW / 2, .95 + TH / 2, .04, .13, TH + .2, .13, C.gold); add1(s * TW / 2, .95 + TH + .12, -TL / 2, .13, .13, TL, C.gold); for (let i = 1; i < 5; i++) add1(s * TW / 2, .95 + TH / 2, -i * TL / 4.5, .09, TH, .14, C.gold) } add1(0, .95 + TH + .12, .05, TW + .26, .16, .16, C.gold); add1(0, .88, .16, TW + .3, .2, .34, C.dk); add1(0, .74, .2, TW + .4, .14, .1, C.gold); add1(0, .8, -TL / 2 - .8, 1.6, .4, TL + 3, C.dk); add1(0, 1, -TL - 2.95, 2.5, .3, .2, C.gold); for (let i = 0; i < 5; i++) add1(-1 + i * .5, 1.05, .3, .1, .14, .06, C.red)
    const gm = new THREE.InstancedMesh(bx, flat('#ffffff'), gold.length), c = new THREE.Color(); gold.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, 0, 0); o.scale.set(q[3], q[4], q[5]); o.updateMatrix(); gm.setMatrixAt(i, o.matrix); gm.setColorAt(i, c.set(q[6])) }); gm.frustumCulled = false; G.add(gm)
    const wh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 18), flat('#fff'), 18); [-.95, -2.1, -TL - 1.9].forEach((z, i) => [-1, 1].forEach((s, j) => [[.52, .34, C.dk, 0], [.3, .38, C.red, 0], [.14, .42, C.gold, 0]].forEach((w, k) => { o.position.set(s * 1.16, .52, z); o.rotation.set(0, 0, 1.5708); o.scale.set(w[0], w[1], w[0]); o.updateMatrix(); const n = i * 6 + j * 3 + k; wh.setMatrixAt(n, o.matrix); wh.setColorAt(n, c.set(w[2])) }))); wh.frustumCulled = false; G.add(wh)
    // chains and hearts under the tailboard, tassels along the crown
    const nS = 19, nL = 5, ch = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), flat('#fff'), nS * (nL + 1)); for (let i = 0; i < nS * (nL + 1); i++) ch.setColorAt(i, c.set(i % (nL + 1) === nL ? [C.red, C.tq, C.pink, C.gold][((i / (nL + 1)) | 0) % 4] : i % 2 ? C.gold : '#fff6da')); ch.frustumCulled = false; G.add(ch)
    G.swing = (tick, k) => { for (let s = 0; s < nS; s++) { const a = Math.sin(tick * 1.3 + s * .9) * .35 * k, b = Math.cos(tick * 1.1 + s * 1.7) * .25 * k; for (let i = 0; i <= nL; i++) { const l = .06 + i * .085, e = i === nL; o.position.set(-TW / 2 + .06 + s * (TW - .12) / (nS - 1) + Math.sin(a * (1 + i * .15)) * l, .7 - Math.cos(a) * l, .24 + Math.sin(b * (1 + i * .15)) * l); o.rotation.set(0, 0, a); o.scale.set(e ? .06 : .026, e ? .07 : .046, e ? .02 : .026); o.updateMatrix(); ch.setMatrixAt(s * (nL + 1) + i, o.matrix) } } ch.instanceMatrix.needsUpdate = true }
    G.swing(0, 1); scene.add(G); return G }
  const t1 = truck(C.red, C.lap), t2 = truck(C.em, C.maroon)
  // birds let go at the top
  const nb = 30, birds = new THREE.InstancedMesh(wing, ink({ color: '#ffffff', side: 2, light: lt }), nb), bd = Array.from({ length: nb }, () => [r(), r(), r(), r()]); birds.frustumCulled = false; { const c = new THREE.Color(); for (let i = 0; i < nb; i++) birds.setColorAt(i, c.set(i % 5 ? '#fffdf5' : C.pink)) } scene.add(birds)

  const s1 = sticker(sfxTex('FWIP!', { fill: '#fff3d4', fill2: C.gold, line: C.dk, seed: 5 }), 5), s2 = sticker(sfxTex('POP! POP!', { fill: C.gold, fill2: C.pink, line: C.dk, seed: 8 }), 6), s3 = sticker(sfxTex('PEEP PEEEP', { fill: C.gold, fill2: C.red, line: C.dk, seed: 2 }), 1.7), s4 = sticker(sfxTex('CHHAN CHHAN', { fill: '#fff3d4', fill2: C.tq, line: C.dk, seed: 6 }), 1.1), s5 = sticker(sfxTex('CLACK', { fill: C.gold, fill2: C.saf, line: C.dk, seed: 4 }), 2.6); scene.add(s1, s2, s3, s4, s5)
  const R = hand(1), Lh = hand(-1); cam.add(R, Lh); const rail = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12), ink({ color: C.gold, id: 2.62, light: lt })); rail.frustumCulled = false; scene.add(rail); const p1 = new V3(), p2 = new V3(), up = new V3(0, 1, 0)

  // ---------------------------------------------------------------- the ride: u, x, y, z, pitch, yaw, roll, fov
  const path = track([
    [0, 0, .64, 0, -.84, 0, 0, 64], [.05, 0, .62, 0, -.82, 0, .02, 60], [.085, 0, .66, -.35, -.6, 0, -.02, 64], [.105, 0, .95, -.7, -.2, 0, 0, 74], [.12, .05, 1.3, -1, -.12, 0, .02, 78], [.15, .3, 13, -3, -.52, .03, .04, 88], [.172, .8, 10.5, -6.5, -.5, .4, -.05, 86], [.194, 1.5, 1.25, -10, -.1, .9, .03, 70], [.203, 1.5, 1.05, -10, -.05, .93, .0, 64],
    [.225, 1.5, 1.1, -10, .0, .94, .03, 62], [.26, 1.6, 1.35, -10, .14, .94, -.03, 64], [.29, 1.8, 1.7, -9.6, .27, .93, 0, 72], [.315, 1.6, 1.72, -10.5, .16, .72, .02, 74], [.345, .4, 1.72, -15, .06, .05, -.04, 78], [.4, -1, 1.72, -50, .05, .02, .02, 84], [.455, -1.8, 1.72, -92, .06, -.12, .03, 80],
    [.485, 1.2, 1.7, -119, .1, -.12, -.06, 82], [.498, 2.5, 1.75, -129, .16, 0, -.04, 80], [.512, 3, 3.1, -139, -.05, 0, .06, 86], [.525, 3, 2.75, -147, -.14, 0, .03, 74], [.55, 3, 3.1, -169, .06, .0, -.05, 72], [.566, 3, 5.0, -183, -.42, .02, .05, 78], [.585, 3, 6.15, -200, -.16, .04, -.02, 82], [.61, 2.9, 6.25, -228, -.12, .28, .05, 82], [.632, 2.8, 6.25, -255, -.1, .3, .03, 82], [.65, 2.4, 6.1, -280, -.04, .12, -.03, 84],
    [.668, 1.4, 5.6, -309, .02, .16, 0, 86], [.682, -4, 9.6, -331, .06, .55, .16, 96], [.697, -17.6, 8.6, -353, .16, 1.45, .05, 84], [.71, -19.2, 10, -354, .3, 1.5708, 0, 78], [.75, -19.2, 27, -354, .34, 1.62, .03, 78], [.79, -19.2, 47, -354, .3, 1.52, -.03, 78], [.822, -19.4, 64.6, -354, .16, 1.57, 0, 76], [.836, -21.5, 68.2, -354, -.2, 1.75, .02, 78], [.862, -28, 70, -346.6, -.34, 2.66, -.02, 82], [.888, -28, 71, -345, -.42, 2.7, .0, 84],
    [.92, 10, 112, -334, -.62, 2.35, .06, 84], [.955, 96, 225, -272, -.96, 1.8, .03, 70], [.985, 116, 304, -243, -1.16, 1.5708, 0, 57], [1, 116, 311, -243, -1.17, 1.5708, 0, 56]])
  const tz = track([[.4, -18], [.425, -58], [.445, -90], [.465, -113], [.485, -125.5], [.498, -132], [.512, -140.6], [.525, -148.25], [.55, -170.25], [.566, -182.6], [.585, -196.6], [.61, -223], [.632, -250], [.668, -302], [.72, -372], [.76, -420]]), t2z = track([[.52, -205], [.6, -236], [.66, -262], [.72, -286], [.8, -318], [1, -330]]), z0 = track([[0, 0], [.3, -10], [.345, -15], [.4, -50], [.498, -129], [.65, -280], [.7, -354], [1, -354]])
  // [u, x, y, z, rx, ry, rz, index, middle, ring, little, thumb, spread]
  const hr = track([
    [0, .13, -.12, -.58, .34, .22, -.1, ...PT], [.05, .13, -.09, -.62, .34, .2, -.1, ...PT], [.088, .12, -.05, -.68, .42, .14, -.1, ...PT], [.105, .13, .06, -.7, .95, .0, -.1, ...PT], [.145, .37, -.02, -.6, .85, .0, -.35, ...P.open], [.188, .3, -.16, -.58, .4, .2, -.4, ...P.reach], [.208, .16, -.12, -.6, .35, .1, -.2, ...P.grip], [.29, .16, .1, -.6, .8, .1, -.2, ...P.grip], [.305, .3, .1, -.6, 1.1, .1, -.3, ...P.open], [.34, .28, -.26, -.5, .5, .25, -1.1, ...P.fist],
    [.49, .27, -.24, -.5, .5, .25, -1.1, ...P.fist], [.505, .26, .08, -.62, 1.0, .1, -.2, ...P.reach], [.517, .24, .2, -.55, .9, .1, -.1, ...P.grip], [.55, .24, .14, -.52, .9, .1, -.1, ...P.grip], [.566, .26, -.2, -.5, .2, .1, -.2, ...P.grip], [.585, .34, -.16, -.58, .5, .1, -.3, ...P.open], [.61, .34, -.1, -.58, .6, .1, -.3, ...P.open], [.65, .3, -.2, -.54, .4, .2, -.6, ...P.reach], [.68, .3, .06, -.62, .95, .1, -.2, ...P.open], [.7, .17, .05, -.56, 1.05, .05, -.05, ...P.grip],
    [.82, .17, .04, -.56, 1.05, .05, -.05, ...P.grip], [.838, .28, -.2, -.5, .3, .1, -.2, ...P.grip], [.86, .36, -.15, -.58, .7, .0, -.3, ...P.open], [.89, .36, -.12, -.58, .7, .0, -.3, ...P.open], [.94, .4, .0, -.6, .8, -.1, -.4, ...P.open], [1, .36, -.23, -.6, .55, .1, -.1, ...P.open]])
  const hl = track([
    [0, .27, -.16, -.56, .5, -.05, -.1, ...P.open], [.07, .27, -.17, -.56, .5, -.05, -.1, ...P.open], [.1, .3, -.22, -.52, .4, .2, -.6, ...P.reach], [.145, .38, -.05, -.6, .85, .0, -.35, ...P.open], [.188, .3, -.16, -.58, .4, .2, -.4, ...P.reach], [.208, .16, -.12, -.6, .35, .1, -.2, ...P.grip], [.29, .16, .1, -.6, .8, .1, -.2, ...P.grip], [.305, .3, .08, -.6, 1.1, .1, -.3, ...P.open], [.34, .28, -.26, -.5, .5, .25, -1.1, ...P.fist],
    [.49, .27, -.24, -.5, .5, .25, -1.1, ...P.fist], [.505, .26, .04, -.62, 1.0, .1, -.2, ...P.reach], [.519, .24, .19, -.55, .9, .1, -.1, ...P.grip], [.55, .24, .15, -.52, .9, .1, -.1, ...P.grip], [.566, .26, -.2, -.5, .2, .1, -.2, ...P.grip], [.585, .34, -.14, -.58, .5, .1, -.3, ...P.open], [.612, .22, .04, -.62, .9, .0, -.2, ...P.open], [.636, .22, .02, -.62, .9, .0, -.2, ...P.open], [.655, .3, -.2, -.54, .4, .2, -.6, ...P.reach], [.68, .3, .1, -.62, .95, .1, -.2, ...P.open], [.7, .17, -.02, -.56, 1.05, .05, -.05, ...P.grip],
    [.82, .17, .02, -.56, 1.05, .05, -.05, ...P.grip], [.838, .28, -.2, -.5, .3, .1, -.2, ...P.grip], [.86, .36, -.1, -.58, .7, .0, -.3, ...P.open], [.89, .36, -.1, -.58, .7, .0, -.3, ...P.open], [.94, .4, .02, -.6, .8, -.1, -.4, ...P.open], [1, .36, -.21, -.6, .55, .1, -.1, ...P.open]])
  const heave = track([[.208, .02], [.222, .10], [.23, .085], [.245, .36], [.254, .33], [.272, .72], [.279, .69], [.296, 1.06], [.306, 1]])
  const back = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2), pr = {}, seen = {}, M = new THREE.Matrix4(), v = new V3(), e0 = new THREE.Euler()
  const pieceAt = (p, y0, base, out, s) => { // paper pop-up: the piece stands up from the fold, lower storeys first
    const tw = s >= 100, q = tw ? clamp(p) : clamp((p - Math.min(.5, y0 * .019)) / .5), k = back(q), a = base.elements, e = out.copy(base).elements; if (tw) { const d = (1 - q) * (1 - q), j = Math.sin(a[12] * 7 + a[13] * 3 + a[14] * 5); for (let i = 0; i < 12; i++) e[i] = a[i] * Math.max(.001, k); e[12] = a[12] + d * (9 + j * 7); e[13] = a[13] + d * (5 + j * 8); e[14] = a[14] + d * j * 16; return q > .01 }
    for (const i of [1, 5, 9, 13]) { e[i] = a[i] * k; e[i + 1] = a[i + 1] - a[i] * (1 - k) * .55 } return q > .01 }
  const none = new THREE.Matrix4().makeScale(0, 0, 0)
  const wv = {
    scene, cam, hands: [R, Lh], hue: C.red, tris, style: null, rope: null,
    cap: { bg: C.cream, fg: '#4a0b24', line: C.dk, drop: C.gold }, rig: { stride: 0, step: 0, wind: 0, engine: 0 }, fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 },
    captions: [
      [.015, .1, 'tl', 'He erased everything. Fine. I still have a finger.'],
      [.115, .195, 'tr', 'Islamabad, my city, was a grid on paper before it was a place.'],
      [.215, .3, 'br', 'So. A line, a grid, and one good pull.'],
      [.35, .44, 'tl', 'Row A, on the left: seven security sites, 2026. Row B, on the right: seven client sites.'],
      [.455, .5, 'br', 'That truck is going my way.'],
      [.585, .655, 'tl', 'Small houses, green belts: 28 more products. The gates are my record.'],
      [.71, .8, 'tr', 'It builds. I climb. It builds.'],
      [.845, .92, 'tr', 'Imran comes from the Arabic word umran. It means building, and making a place where people live.'],
      [.94, 1, 'tl', 'I am Huzaifa Imran. This is what I make.'],
    ],
    events: [[.095, .3, 'line'], [.122, .35, 'jump'], [.195, .45, 'land'], [.222, .25, 'loom'], [.245, .3, 'loom'], [.272, .35, 'loom'], [.298, .8, 'punch'], [.37, .2, 'snap'], [.405, .2, 'snap'], [.44, .3, 'pass'], [.5, .35, 'jump'], [.516, .55, 'snap'], [.583, .35, 'land'], [.62, .35, 'pass'], [.672, .4, 'jump'], [.7, .6, 'snap'], [.74, .15, 'snap'], [.775, .15, 'snap'], [.84, .4, 'land'], [.895, .35, 'dash']],
    update(u, t, tick, rig) {
      const k = path(u); cam.position.set(k[0], k[1], k[2]); cam.rotation.set(k[3], k[4], k[5], 'YXZ'); cam.fov = k[6]; const tall = cam.aspect < 1
      if (tall && u > .9) { const e = ss(.9, .985, u); cam.position.y += e * 62; cam.position.x += e * 20; cam.position.z += e * 30 }
      if (u > .96) { cam.position.y += Math.sin(t * .35) * 2; cam.position.z += Math.sin(t * .22) * 3 }
      const run = ss(.325, .355, u) * (1 - ss(.494, .502, u)); rig.step = run; rig.stride = (15 - k[2]) / 2.4; const ride = ss(.515, .53, u) * (1 - ss(.668, .68, u)); rig.wind = Math.max(ride, ss(.9, .95, u) * (1 - ss(.97, 1, u)) * .7, ss(.67, .68, u) * (1 - ss(.695, .705, u))); rig.engine = Math.max(ss(.42, .45, u) * .5 * (1 - ss(.5, .52, u)), ride * .55) * (1 - ss(.67, .72, u))
      // colour
      U.uR.value = ss(.297, .325, u) * 98 - 40; U.uFz.value = u < .3 ? 99 : mix(60, z0(u)[0] - 62, ss(.3, .36, u)) - ss(.62, .82, u) * 150 - ss(.8, .9, u) * 900; U.uEnd.value = ss(.9, .96, u) * 1500; style.uniforms.uSkyIn.value = ss(.3, .39, u); style.uniforms.uBor.value = ss(.302, .37, u)
      U.uG.value = ss(.098, .158, u); const A1 = heave(u)[0]
      // rise
      const zc = z0(u)[0], gate = ss(.305, .325, u); pr[0] = u < .208 ? 0 : A1; for (let i = 1; i < 14; i++) { const d = zc - ZC(i % 7) - (i > 6 ? 9 : 0); pr[i] = clamp((120 - d) / 62) * (i === 7 ? ss(.305, .33, u) : gate) }
      const cl = k[1]; for (let f = 0; f < FL; f++) pr[100 + f] = f < 2 ? clamp((zc + 260) / -50 - f * .15) : u < .69 ? 0 : clamp((cl + 9.5 - f * FH) / 7); pr[90] = ss(.33, .43, u); pr[91] = ss(.31, .4, u)
      for (const s in pr) if (seen[s] !== pr[s]) { const was = seen[s]; seen[s] = pr[s]; const S = +s; for (const [m, by] of parts) { const l = by.get(S); if (!l) continue; for (const p of l) m.setMatrixAt(p.i, pieceAt(pr[s], p.y, p.m, M, S) ? M : none); m.instanceMatrix.needsUpdate = true } for (const b of boards) if (b.sec === S) { b.on = pieceAt(pr[s], b.sign ? 6 : b.y0, b.base, b.matrix, S); b.matrixWorldNeedsUpdate = true } }
      for (const b of boards) b.visible = b.on && !(u < .66 && b.sec < 14 && ZC(b.sec % 7) - 34 > k[2])
      w_crumbs.visible = u < .2; letters.visible = u > .118 && u < .34
      // trucks
      const a = tz(u)[0], b = t2z(u)[0], jg = Math.sin(tick * 2.3) * .012 + Math.sin(tick * 3.9) * .008; t1.visible = u > .405 && u < .8; t1.position.set(3, jg, a + .72 * 0); t1.rotation.z = Math.sin(t * 5) * .008; t2.visible = u > .56 && u < .92; t2.position.set(-3.9, jg * .7, b); if (t1.visible) t1.swing(tick, 1); if (t2.visible) t2.swing(tick + 5, .7)
      // hands
      const h = hr(u).slice(), g = hl(u).slice(), ph = rig.stride * Math.PI, sw = Math.sin(ph); h[1] += run * (sw * .1 + .06); h[2] -= run * sw * .13; h[3] += run * sw * .45; h[0] -= run * Math.max(0, sw) * .07; g[1] += run * (-sw * .1 + .06); g[2] += run * sw * .13; g[3] -= run * sw * .45; g[0] -= run * Math.max(0, -sw) * .07
      const pull = ss(.2, .21, u) * (1 - ss(.297, .304, u)); if (pull > 0) { cam.updateMatrixWorld(true); for (const [q, s] of [[h, 1], [g, -1]]) { v.set(-21, .2 + 9.6 * A1, -30 - s * 6.6).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); const f = -.6 / v.z, jt = Math.sin(tick * 5 + s) * .004; q[0] = mix(q[0], clamp(v.x * f * s, tall ? .19 : .1, .3), pull); q[1] = mix(q[1], v.y * f - .015 + jt, pull); q[2] = mix(q[2], -.6, pull) } }
      const cb = ss(.7, .71, u) * (1 - ss(.818, .828, u)); if (cb > 0) { const c = k[1] / 1.5, s = Math.sin(c * Math.PI * 2 / 1.5); for (const [q, d] of [[h, s], [g, -s]]) { q[1] += cb * d * .15; q[2] += cb * Math.max(0, -Math.abs(d) + .5) * .1; q[3] += cb * d * .1; const op = cb * ss(.75, 0, Math.abs(d)) * .6; for (let i = 6; i < 10; i++) q[i] = mix(q[i], .2, op) } if (tall) cam.position.x += 1.5 * cb; cam.rotation.z += s * .03 * cb; cam.position.z += s * .1 * cb }
      const fl = rig.wind * .014; h[1] += Math.sin(tick * 2.1) * fl; g[1] += Math.sin(tick * 1.7 + 2) * fl; if (u > .9) { h[1] += Math.sin(t * .7) * .01; g[1] += Math.sin(t * .6 + 1) * .01 }
      wv.kR = h; wv.kL = g
      wv.rope = () => { cam.updateMatrixWorld(true); rail.visible = u > .515 && u < .562; if (rail.visible) { R.localToWorld(p1.set(0, -.028, -.1)); Lh.localToWorld(p2.set(0, -.028, -.1)); rail.position.copy(p1).lerp(p2, .5); p1.sub(p2); rail.scale.set(.013, p1.length() * 2.4, .013); rail.quaternion.setFromUnitVectors(up, p1.normalize()) } v.set(-.0115, .0, -.205); const tip = R.localToWorld(v); const go = ss(.09, .112, u); U.uPen.value.set(.075, -.35, u < .09 ? Math.min(-.35, tip.z - .01) : mix(Math.min(-.35, tip.z), -700, go * go)); if (u < .01) U.uPen.value.z = mix(-.5, U.uPen.value.z, 1) }
      // birds
      birds.visible = u > .82; if (birds.visible) { for (let i = 0; i < nb; i++) { const q = bd[i], a = q[0] * TAU + t * (.12 + q[1] * .1), d = 14 + q[2] * 60, y = 70 + (q[3] - .3) * 40 + ss(.83, 1, u) * 90 * q[1] + ss(.88, 1, u) * 60; o.position.set(-10 + Math.cos(a) * d + ss(.88, 1, u) * 60, y, -330 + Math.sin(a) * d + ss(.9, 1, u) * 70); o.rotation.set(0, -a + Math.PI, 0); const f = Math.sin(tick * (1.6 + q[1]) + q[0] * 9), s = (1.9 + q[2]) * ss(24, 46, o.position.distanceTo(cam.position)); o.scale.set(s, s * (.2 + f * 1.6), s); o.updateMatrix(); birds.setMatrixAt(i, o.matrix) } birds.instanceMatrix.needsUpdate = true }
      // sounds you can read
      s1.position.set(-16, 13, -26); s1.rotation.y = .94; s1.pop(u, .298, .306, .335, tick, .1); s2.position.set(4, 13, -72); s2.pop(u, .37, .38, .42, tick, -.1); s3.position.set(.3, 5.6, a + 1); s3.pop(u, .428, .437, .475, tick, .08); s4.position.set(3, 1.9, a + .6); s4.pop(u, .53, .535, .555, tick, -.06); s5.position.set(-20, k[1] + 5.5, -349); s5.rotation.y = 1.57; s5.pop(u, .735, .742, .775, tick, .12)
      wv.fx.speed = Math.max(ride * .5, run * .25, ss(.9, .93, u) * (1 - ss(.95, .98, u)) * .5); wv.fx.lines = Math.max(ss(.092, .105, u) * (1 - ss(.13, .16, u)) * .0, ss(.5, .508, u) * (1 - ss(.516, .524, u)) * .8, ss(.67, .68, u) * (1 - ss(.69, .7, u)) * .8, run * .3); wv.fx.focus = [.5, .5]
      wv.fx.split = ss(.37, .385, u) * (1 - ss(.415, .43, u)); wv.fx.ang = -.32; wv.fx.sz = [1.35, 1.02, 1.35]; wv.fx.so = [-.06, .06, 0, 0, .06, .05]; wv.fx.skew = Math.sin(u * 11) * 9
    },
  }
  const style = wv.style = styleMaterial({ ...STYLE, uniforms: { uSkyIn: { value: 0 }, uBor: { value: 0 } } })
  return wv
}
const DRY_ONLY = 'DRY'; let w_crumbs
