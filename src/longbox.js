// The archive. A shaft lined with comic collector's long boxes, printed like sixties pop art.
// Angles: phi 0 is the -z wall and grows to the right; at(phi, r, y) is a point in the shaft.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, ss, mix, clamp } from './kit.js'

const RED = '#ec1c24', YEL = '#ffde00', BLU = '#0a4fd6', SKY = '#23b4f0', BLK = '#0c0a14', WHT = '#ffffff', PNK = '#ff8fb4'
const NB = 16, DA = Math.PI * 2 / NB, TH = 3.6, RW = 8, FLOOR = -150.9

// ---------------------------------------------------------------- the twenty eight covers
// n logo lines, k kind, i screenshot, f font, c [ground, dots, logo, logo shadow], l layout or drawing
const C = [
  { n: ['LAW AND', 'BAR'], t: 'Law And Bar', k: 'Legal education', i: 'law-and-bar.jpg', f: 'Dela Gothic One', c: [YEL, RED, RED, BLK], l: 'tilt' },
  { n: ['SQE', 'PORTAL'], t: 'SQE Portal', k: 'Exam preparation', i: 'sqe-portal.jpg', f: 'Bangers', c: [RED, BLK, YEL, BLK], l: 'spot' },
  { n: ['ONCUE', 'LOGISTICS'], t: 'OnCue Logistics', k: 'Marketing website', i: 'oncue-logistics.jpg', f: 'Bangers', c: [SKY, WHT, WHT, BLU], l: 'burst' },
  { n: ['iWRITY'], t: 'iWrity', k: 'Author SaaS', i: 'iwrity.jpg', f: 'Reggae One', c: [WHT, SKY, RED, BLK], l: 'tilt' },
  { n: ['BEST CAR', 'EVENTS'], t: 'BestCarEvents', k: 'Automotive platform', i: 'bestcarevents.jpg', f: 'Bangers', c: [YEL, WHT, BLU, BLK], l: 'strip' },
  { n: ['Si3 &', 'SI HER'], t: 'Si3 & Si Her', k: 'Web3 ecosystem', i: 'si3-and-si-her.jpg', f: 'Dela Gothic One', c: [PNK, RED, WHT, RED], l: 'heart' },
  { n: ['TRUEVIN'], t: 'TrueVin', k: 'Vehicle lookup', f: 'Bangers', c: [SKY, WHT, YEL, BLK], l: 'car' },
  { n: ['MAYVN'], t: 'Mayvn', k: 'AI marketing SaaS', i: 'mayvn.jpg', f: 'Reggae One', c: [BLU, SKY, YEL, RED], l: 'spot' },
  { n: ['NORDIC', 'RELOCATORS'], t: 'Nordic Relocators', k: 'Immigration platform', f: 'Bangers', c: [WHT, SKY, BLU, YEL], l: 'nordic' },
  { n: ['TAD', 'TOKEN'], t: 'TAD Token', k: 'Vault on Polygon', i: 'tad-token.jpg', f: 'Dela Gothic One', c: [YEL, '#ff8a00', RED, BLK], l: 'burst' },
  { n: ['ORACLE', 'GRUPO'], t: 'Oracle Grupo', k: 'Business dashboard', f: 'Bangers', c: [RED, BLK, WHT, BLK], l: 'dash' },
  { n: ['MILLION', 'DOLLAR CRYPTO', 'HOMEPAGE'], t: 'Million Dollar Crypto Homepage', k: 'Web3 platform', i: 'milliondollar.webp', f: 'Bangers', c: [SKY, BLU, YEL, BLK], l: 'strip' },
  { n: ['THE MENU', 'PORTAL'], t: 'The Menu Portal', k: 'Membership platform', f: 'Dela Gothic One', c: [WHT, RED, RED, YEL], l: 'menu' },
  { n: ['EAT APP'], t: 'EAT APP', k: 'Restaurant platform', f: 'Reggae One', c: [YEL, RED, RED, WHT], l: 'burger' },
  { n: ['BRANDIT', 'LABS'], t: 'Brandit Labs', k: 'Agency platform', i: 'brandit-labs.jpg', f: 'Bangers', c: [RED, WHT, WHT, BLK], l: 'heart' },
  { n: ['PLHH'], t: 'PLHH', k: 'DAO and metaverse', i: 'plhh.jpg', f: 'Dela Gothic One', c: [SKY, WHT, YEL, BLU], l: 'spot' },
  { n: ['DECIMALS', 'REBUILT'], t: 'DecimalsRebuilt', k: 'NFT platform', f: 'Bangers', c: [WHT, PNK, RED, BLK], l: 'digits' },
  { n: ['TOOLVIO'], t: 'Toolvio', k: 'Enterprise management', f: 'Bangers', c: [BLU, SKY, WHT, RED], l: 'tools' },
  { n: ['DEPEND', 'AI'], t: 'Depend AI', k: 'AI consultancy', i: 'depend-ai.jpg', f: 'Dela Gothic One', c: [YEL, WHT, BLU, BLK], l: 'burst' },
  { n: ['AEGEAN', 'TAXI'], t: 'Aegean Taxi', k: 'Transport booking', f: 'Bangers', c: [SKY, WHT, YEL, RED], l: 'taxi' },
  { n: ['CROSS ROAD', 'ADVENTURES'], t: 'Cross Road Adventures', k: 'Tourism platform', f: 'Bangers', c: [YEL, '#ff8a00', RED, WHT], l: 'road' },
  { n: ['SWEDEN', 'RELOCATORS'], t: 'Sweden Relocators', k: 'Relocation platform', i: 'sweden-relocators.jpg', f: 'Dela Gothic One', c: [BLU, SKY, YEL, BLK], l: 'tilt' },
  { n: ['CONTIAMO'], t: 'Contiamo', k: 'Analytics platform', f: 'Bangers', c: [WHT, YEL, RED, BLK], l: 'chart' },
  { n: ['STETH'], t: 'Steth', k: 'E-commerce', i: 'steth.jpg', f: 'Dela Gothic One', c: [RED, PNK, WHT, BLU], l: 'strip' },
  { n: ['WiSCRIBBLES'], t: 'WiScribbles', k: 'Online notary', i: 'wiscribbles.jpg', f: 'Reggae One', c: [WHT, SKY, BLU, YEL], l: 'spot' },
  { n: ['TALENT', 'JOB SEEKER'], t: 'Talent Job Seeker', k: 'Blockchain talent', i: 'talent-job-seeker.jpg', f: 'Bangers', c: [RED, YEL, YEL, BLK], l: 'tilt' },
  { n: ['KEYS WITH', 'KIMOLYN'], t: 'Keys With Kimolyn', k: 'Real estate', i: 'keys-with-kimolyn.jpg', f: 'Bangers', c: [PNK, WHT, RED, WHT], l: 'heart' },
  { n: ['THE WILD', 'GUARDIANS'], t: 'The Wild Guardians', k: 'Web3 gaming', i: 'the-wild-guardians.jpg', f: 'Dela Gothic One', c: [YEL, RED, WHT, RED], l: 'burst' },
]
const CW = 512, CH = 768

const dots = (g, x0, y0, x1, y1, st, col, f) => { g.fillStyle = col; for (let y = y0, j = 0; y <= y1; y += st / 2, j++) for (let x = x0 + (j % 2) * st / 2; x <= x1; x += st) { const k = f(x, y); if (k > .04) { g.beginPath(); g.arc(x, y, st * .5 * Math.min(1.45, k), 0, 7); g.fill() } } }
const shape = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath() }
const inked = (g, fill, lw = 9) => { g.fillStyle = fill; g.fill(); g.strokeStyle = BLK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke() }
const rr = (g, x, y, w, h, r = 10) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7) }
const star = (x, y, r1, r2, n, a0 = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i / n * Math.PI, r = (i % 2 ? r2 : r1) * (1 + .13 * Math.sin(i * 7.3)); return [x + Math.cos(a) * r, y + Math.sin(a) * r] })
const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * .95); g.bezierCurveTo(x - s * 1.55, y + s * .05, x - s * 1.02, y - s * 1.05, x, y - s * .38); g.bezierCurveTo(x + s * 1.02, y - s * 1.05, x + s * 1.55, y + s * .05, x, y + s * .95); g.closePath() }
function pic(g, im, x, y, w, h) { // cover-fit a screenshot, from its top
  if (!im) { g.fillStyle = '#dfe9f5'; g.fillRect(x, y, w, h); return }
  const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k; g.drawImage(im, (im.width - sw) / 2, 0, sw, sh, x, y, w, h)
}
const ART = { // the ones with no screenshot are drawn
  car(g) { road(g, '#fff'); body(g, 256, 520, 1, RED); disc(g, 335, 430, 104); inked(g, 'rgba(255,255,255,.5)', 16); g.lineWidth = 34; g.strokeStyle = BLK; g.beginPath(); g.moveTo(408, 508); g.lineTo(468, 580); g.stroke(); g.fillStyle = BLK; for (let i = 0, x = 268; x < 402; i++) { const w = 4 + (i * 7 % 3) * 4; g.fillRect(x, 396, w, 68); x += w + 6 } },
  taxi(g) { g.fillStyle = BLU; g.fillRect(0, 480, CW, 300); disc(g, 256, 440, 120); inked(g, YEL); g.fillStyle = BLU; g.fillRect(0, 480, CW, 300); g.strokeStyle = WHT; g.lineWidth = 9; for (let j = 0; j < 5; j++) { g.beginPath(); for (let x = -20; x < 540; x += 40) g.quadraticCurveTo(x + 10, 606 + j * 34 - 16, x + 40, 606 + j * 34); g.stroke() } body(g, 256, 540, 1.05, YEL); rr(g, 214, 366, 84, 36, 6); inked(g, WHT); g.fillStyle = BLK; g.font = '32px Bangers'; g.textAlign = 'center'; g.fillText('TAXI', 256, 395) },
  nordic(g) { for (const [x, h, w] of [[120, 250, 190], [390, 220, 200], [256, 330, 230]]) { shape(g, [[x - w, 650], [x, 650 - h], [x + w, 650]]); inked(g, SKY); shape(g, [[x - w * .3, 650 - h * .7], [x, 650 - h], [x + w * .3, 650 - h * .7], [x + w * .1, 650 - h * .78], [x - w * .08, 650 - h * .66]]); inked(g, WHT) } rr(g, 130, 520, 252, 170, 16); inked(g, RED, 12); rr(g, 210, 486, 92, 40, 12); g.stroke(); g.fillStyle = YEL; g.fillRect(172, 526, 26, 158); g.fillRect(314, 526, 26, 158); disc(g, 256, 604, 34); inked(g, WHT) },
  dash(g) { rr(g, 46, 330, 420, 350, 16); inked(g, WHT, 12); [90, 150, 120, 210, 180].forEach((h, i) => { g.beginPath(); g.rect(78 + i * 50, 650 - h, 38, h); inked(g, [YEL, BLU, RED][i % 3], 7) }); g.beginPath(); g.arc(388, 440, 58, Math.PI, 0); g.closePath(); inked(g, YEL); g.beginPath(); g.moveTo(388, 440); g.lineTo(420, 396); g.lineWidth = 11; g.stroke(); for (let i = 0; i < 4; i++) { g.fillStyle = BLK; g.fillRect(346, 490 + i * 38, 90 - i * 13, 14) } },
  menu(g) { rr(g, 146, 330, 220, 380, 8); inked(g, BLU, 13); shape(g, [[146, 330], [290, 370], [290, 740], [146, 710]]); inked(g, YEL, 12); disc(g, 268, 550, 11); inked(g, BLK); g.lineWidth = 20; g.strokeStyle = BLK; for (const x of [40, 66, 92]) { g.beginPath(); g.moveTo(x, 370); g.lineTo(x, 460); g.stroke() } g.beginPath(); g.moveTo(32, 460); g.lineTo(100, 460); g.moveTo(66, 460); g.lineTo(66, 690); g.stroke(); shape(g, [[420, 370], [468, 420], [462, 540], [420, 540]]); inked(g, WHT); g.lineWidth = 22; g.beginPath(); g.moveTo(434, 540); g.lineTo(434, 690); g.stroke(); g.fillStyle = BLK; g.font = '46px Bangers'; g.textAlign = 'center'; g.fillText('MENU', 218, 480) },
  burger(g) { g.beginPath(); g.moveTo(70, 480); g.bezierCurveTo(70, 300, 442, 300, 442, 480); g.closePath(); inked(g, '#ff9a1f', 12); g.fillStyle = WHT; for (const p of [[170, 400], [240, 372], [310, 398], [360, 440], [215, 430], [285, 440]]) { g.beginPath(); g.ellipse(p[0], p[1], 12, 7, .5, 0, 7); g.fill() } shape(g, [[60, 486], [452, 486], [452, 510], [400, 540], [350, 510], [290, 546], [230, 510], [170, 540], [110, 510], [60, 520]]); inked(g, '#1fae4b'); rr(g, 66, 536, 380, 48, 20); inked(g, '#7a2417'); rr(g, 66, 588, 380, 76, 30); inked(g, '#ff9a1f', 12); g.fillStyle = WHT; g.fillRect(338, 584, 130, 130); g.strokeRect(338, 584, 130, 130); g.fillStyle = BLK; const r = rng(9); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (r() > .5) g.fillRect(347 + x * 14, 593 + y * 14, 14, 14); for (const [x, y] of [[347, 593], [417, 593], [347, 663]]) { g.fillStyle = BLK; g.fillRect(x, y, 42, 42); g.fillStyle = WHT; g.fillRect(x + 8, y + 8, 26, 26); g.fillStyle = BLK; g.fillRect(x + 14, y + 14, 14, 14) } },
  digits(g) { ['0', '.', '1', '4', '7', '2'].forEach((c, i) => { const x = 60 + (i % 3) * 138, y = 380 + (i / 3 | 0) * 164; g.save(); g.translate(x + 60, y + 66); g.rotate([-.12, .1, -.05, .14, -.1, .07][i]); shape(g, [[-60, -66], [-40, -84], [80, -84], [60, -66]]); inked(g, WHT); shape(g, [[60, -66], [80, -84], [80, 48], [60, 66]]); inked(g, BLK); g.beginPath(); g.rect(-60, -66, 120, 132); inked(g, [RED, YEL, SKY][i % 3], 10); g.fillStyle = BLK; g.font = '116px "Dela Gothic One"'; g.textAlign = 'center'; g.fillText(c, 0, 42); g.restore() }) },
  tools(g) { shape(g, star(256, 520, 178, 138, 10)); inked(g, YEL, 13); disc(g, 256, 520, 74); inked(g, WHT, 13); g.save(); g.translate(256, 520); g.rotate(-.75); rr(g, -26, -200, 52, 380, 12); inked(g, RED, 12); disc(g, 0, -190, 66); inked(g, RED, 12); g.fillStyle = YEL; shape(g, [[-24, -270], [24, -270], [24, -186], [-24, -186]]); inked(g, YEL, 12); g.restore() },
  road(g) { shape(g, [[-10, 620], [130, 420], [230, 540], [350, 380], [530, 600], [530, 780], [-10, 780]]); inked(g, SKY, 11); shape(g, [[190, 780], [246, 560], [276, 560], [350, 780]]); inked(g, BLK); g.fillStyle = WHT; g.fillRect(256, 590, 10, 40); g.fillRect(256, 660, 14, 60); rr(g, 246, 330, 24, 330, 4); inked(g, WHT, 9); shape(g, [[110, 356], [296, 356], [296, 412], [110, 412], [80, 384]]); inked(g, RED, 9); shape(g, [[216, 436], [402, 436], [434, 466], [402, 494], [216, 494]]); inked(g, BLU, 9); g.fillStyle = WHT; g.font = '40px Bangers'; g.textAlign = 'center'; g.fillText('THIS WAY', 200, 398); g.fillText('NO, THIS', 312, 480) },
  chart(g) { rr(g, 40, 340, 432, 330, 8); inked(g, BLU, 12); g.strokeStyle = SKY; g.lineWidth = 4; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(46, 340 + i * 55); g.lineTo(466, 340 + i * 55); g.stroke() } const L = [[60, 630], [140, 560], [210, 590], [290, 470], [350, 500], [430, 360]]; g.lineJoin = 'round'; for (const [c, w] of [[BLK, 34], [YEL, 18]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); L.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke() } L.forEach(p => { disc(g, p[0], p[1], 15); inked(g, WHT, 7) }) },
}
function road(g, c) { g.fillStyle = BLK; g.fillRect(0, 600, CW, 180); g.fillStyle = c; for (let i = 0; i < 5; i++) g.fillRect(20 + i * 110, 676, 64, 14) }
function body(g, x, y, s, c) { g.save(); g.translate(x, y); g.scale(s, s); shape(g, [[-190, 60], [-196, 0], [-130, -20], [-80, -92], [70, -92], [130, -20], [196, 0], [196, 60]]); inked(g, c, 12); shape(g, [[-104, -22], [-66, -74], [-10, -74], [-10, -22]]); inked(g, WHT, 8); shape(g, [[8, -22], [8, -74], [58, -74], [98, -22]]); inked(g, WHT, 8); for (const w of [-116, 116]) { disc(g, w, 62, 42); inked(g, BLK, 6); disc(g, w, 62, 20); inked(g, WHT, 5) } g.restore() }

function logo(g, s, W, y0, maxH) { // hand set, stacked, block shadow
  const L = s.n, hs = maxH / L.length
  L.forEach((tx, i) => {
    g.save(); let z = 200; g.font = `${z}px "${s.f}"`; const w0 = g.measureText(tx).width; const cap = s.f === 'Bangers' ? .74 : .82
    z *= Math.min((W - 60) / w0, 9); const sy = Math.min(1.5, (hs - 18) / (z * cap)); g.translate(W / 2 - 5, y0 + hs * (i + .5)); g.transform(1, s.f === 'Bangers' ? -.055 : 0, s.f === 'Reggae One' ? -.1 : 0, 1, 0, 0); g.scale(1, sy)
    g.font = `${z}px "${s.f}"`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const by = z * cap * .5
    g.strokeStyle = g.fillStyle = s.c[3]; g.lineWidth = 16; for (let k = 13; k >= 0; k -= 2) g.strokeText(tx, k, by + k / sy)
    g.strokeStyle = BLK; g.lineWidth = 15; g.strokeText(tx, 0, by); g.fillStyle = s.c[2]; g.fillText(tx, 0, by); g.restore()
  })
}
function drawCover(g, i, im) {
  const s = C[i], [bg, dt] = s.c; g.save(); g.beginPath(); g.rect(0, 0, CW, CH); g.clip()
  g.fillStyle = bg; g.fillRect(0, 0, CW, CH); const cx = 256, cy = 500
  if (i % 3 === 1) { g.fillStyle = dt; for (let k = 0; k < 14; k++) { const a = k / 7 * Math.PI; shape(g, [[cx, cy], [cx + Math.cos(a) * 800, cy + Math.sin(a) * 800], [cx + Math.cos(a + .22) * 800, cy + Math.sin(a + .22) * 800]]); g.fill() } }
  else dots(g, 0, 0, CW, CH, 30, dt, i % 3 ? (x, y) => clamp((y - 240) / 480) * 1.1 : (x, y) => 1.05 - Math.hypot(x - cx, y - cy) / 430)
  const lines = s.n.length, top = 66, lh = lines === 1 ? 170 : lines === 2 ? 228 : 252
  const art = top + lh + 8
  if (ART[s.l]) { g.save(); const k = (700 - art) / 400; g.translate(256, 712); g.scale(Math.min(1, k + .1), Math.min(1, k + .1)); g.translate(-256, -712); ART[s.l](g); g.restore() }
  else if (s.l === 'tilt') { g.save(); g.translate(cx, 512); g.rotate(i % 2 ? .07 : -.07); g.fillStyle = BLK; g.fillRect(-222, -152, 456, 324); pic(g, im, -228, -160, 456, 306); g.strokeStyle = BLK; g.lineWidth = 12; g.strokeRect(-228, -160, 456, 306); g.restore() }
  else if (s.l === 'spot') { g.save(); disc(g, cx, 512, 214); g.fillStyle = BLK; g.fill(); disc(g, cx - 6, 504, 204); g.clip(); pic(g, im, cx - 330, 300, 660, 412); g.restore(); disc(g, cx - 6, 504, 204); g.strokeStyle = BLK; g.lineWidth = 12; g.stroke() }
  else if (s.l === 'heart') { g.save(); g.translate(9, 10); heart(g, cx, 500, 212); g.fillStyle = BLK; g.fill(); g.restore(); g.save(); heart(g, cx, 500, 212); g.clip(); pic(g, im, cx - 310, 330, 620, 388); g.restore(); heart(g, cx, 500, 212); g.strokeStyle = BLK; g.lineWidth = 13; g.stroke() }
  else if (s.l === 'burst') { const st = star(cx, 512, 262, 206, 11, .1); g.save(); g.translate(10, 12); shape(g, st); g.fillStyle = BLK; g.fill(); g.restore(); g.save(); shape(g, st); g.clip(); pic(g, im, cx - 330, 306, 660, 412); g.restore(); shape(g, st); g.strokeStyle = BLK; g.lineWidth = 13; g.stroke() }
  else { shape(g, [[-10, 372], [530, 326], [530, 650], [-10, 700]]); g.save(); g.clip(); pic(g, im, -6, 322, 560, 384); g.restore(); shape(g, [[-10, 372], [530, 326], [530, 650], [-10, 700]]); g.strokeStyle = BLK; g.lineWidth = 14; g.stroke() }
  logo(g, s, CW, top, lh)
  // trade dress: top strip, number box, what it is
  g.fillStyle = WHT; g.fillRect(0, 0, CW, 60); g.fillStyle = BLK; g.fillRect(0, 56, CW, 9)
  g.fillStyle = [RED, BLU][i % 2]; g.fillRect(0, 0, 112, 56); g.fillStyle = WHT; g.font = '46px Bangers'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('No ' + (i + 1), 62, 48); g.fillStyle = BLK; g.fillRect(112, 0, 9, 60)
  g.font = '34px Bangers'; g.textAlign = 'left'; g.fillText('THE ARCHIVE', 138, 46); g.textAlign = 'right'; g.fillText('BACK ISSUE', 494, 46)
  g.font = '40px Bangers'; const kw = g.measureText(s.k.toUpperCase()).width + 44; g.save(); g.translate(cx, 718); g.fillStyle = BLK; g.fillRect(-kw / 2 + 7, -24, kw, 56); g.beginPath(); g.rect(-kw / 2, -31, kw, 56); inked(g, bg === YEL ? WHT : YEL, 7); g.fillStyle = BLK; g.textAlign = 'center'; g.fillText(s.k.toUpperCase(), 0, 13); g.restore()
  g.strokeStyle = BLK; g.lineWidth = 16; g.strokeRect(0, 0, CW, CH); g.restore()
}
function atlas(cols, rows, w, h, draw) { const t = canvasTex(cols * w, rows * h, g => { for (let i = 0; i < 28; i++) { g.save(); g.translate(i % cols * w, (i / cols | 0) * h); draw(g, i); g.restore() } }); return t }

// ---------------------------------------------------------------- the print
const STYLE = {
  lineW: 1.65, plates: .9, focus: [.05, .04, .08],
  defs: `const vec3 WELL=vec3(.02,.12,.62);
  vec3 dark(vec3 b){ float mx=max(b.r,max(b.g,b.b)),mn=min(b.r,min(b.g,b.b)); if(mx-mn<.2&&mx>.7) return vec3(.05,.56,.96); if(b.r>.8&&b.g>.6&&b.b<.45) return vec3(.94,.12,.13); if(b.b>b.r+.2) return vec3(.02,.03,.2); return b*vec3(.3,.12,.22); }`,
  sky: `vec3 sky(vec3 d,vec2 p){ return mix(vec3(1.),vec3(.93,.11,.14),tone(p,.785,17.*S,.25+.5*abs(d.y))); }`,
  world: `vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
    if(L>1.5) return b; vec3 c=b, k=dark(b);
    c=mix(c,k,tone(p,.785,21.*S,smoothstep(.72,.22,L)*.62));
    c=mix(c,vec3(.03,.02,.07),step(L,.16));
    float f=smoothstep(12.,56.,d); c=mix(c,WELL,tone(p,.785,21.*S,f*1.2)); return c; }`,
  line: `vec3 lineCol(float d){ return mix(vec3(.03,.02,.06),vec3(.02,.10,.52),smoothstep(13.,40.,d)); }`,
}

// a solid speech bubble: outline, extruded, with its words on the front
function balloon(words, w, h, { fill = WHT, burst = 0, tail = [-.5, -1], size = 1, fg = BLK, deep = .5 } = {}) {
  const s = new THREE.Shape(), n = burst ? 32 : 64, pts = [], ta = Math.atan2(tail[1], tail[0])
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; let r = burst ? (i % 2 ? .8 : 1.08 + .12 * Math.sin(i * 5.1)) : 1; const da = Math.atan2(Math.sin(a - ta), Math.cos(a - ta)); const c = Math.cos(a), si = Math.sin(a), q = burst ? 1 : Math.pow(Math.pow(Math.abs(c), 2.5) + Math.pow(Math.abs(si), 2.5), -.4); let x = c * q * r * w / 2, y = si * q * r * h / 2; if (Math.abs(da) < .1) { x = tail[0] * w * .62; y = tail[1] * h * .92 } pts.push(new THREE.Vector2(x, y)) }
  s.setFromPoints(pts); const g = new THREE.Group(), m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 2 }), ink({ color: fill, glsl: 'if(vNl.z<.5&&abs(vNl.z)<.5) { col=vec3(.05,.04,.08); L=1.; }' }))
  const L = words.split('/'), asp = w / h, t = canvasTex(Math.round(400 * asp), 400, (c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg; let z = 300; c.font = `${z}px Bangers`; z *= Math.min(...L.map(l => W * .76 / c.measureText(l).width), 1.05 / L.length) * size; c.font = `${z}px Bangers`; L.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * z * .98 + z * .05)) })
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ink({ pat: 4, map: t, raw: 1 })); f.position.z = deep + .13; g.add(m, f); return g
}
// the springy one: a cushion with a drawn top that can be dented
function cushion(w, d, th, draw) {
  const N = 20, S = 64, pos = [], uv = [], ix = []; const v = (x, y, z, a, b) => { pos.push(x, y, z); uv.push(a, b) }
  for (const side of [1, -1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { const r = Math.pow(i / N, .8), a = j / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(c * c * c * c + s * s * s * s, -.25) * .97; v(c * q * r * w / 2, side * th * Math.pow(Math.max(0, 1 - Math.pow(r, 5)), .5), s * q * r * d / 2, .5 + c * q * r * .5, .5 - s * q * r * .5) }
  const K = S + 1, M = (N + 1) * K; for (let o = 0; o < 2; o++) for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = o * M + i * K + j, b = a + 1, c = a + K, e = c + 1; o ? ix.push(a, c, b, b, c, e) : ix.push(a, b, c, b, e, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals()
  const m = new THREE.Mesh(g, ink({ map: canvasTex(1400, Math.round(1400 * d / w), draw), glsl: 'if(vL.y>.02||vNl.y>.3) col=texture(uMap,vUv2).rgb;' })), base = Float32Array.from(pos); m.frustumCulled = false; let was = 0
  m.dent = (k, x, z) => { if (!k && !was) return; was = k; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = base[i * 3], Z = base[i * 3 + 2], r2 = (X - x) ** 2 + (Z - z) ** 2; p.setY(i, base[i * 3 + 1] - k * Math.exp(-r2 / 3.6) * (i < M ? 1 : .7) + k * .16 * Math.exp(-((Math.sqrt(r2) - 3.4) ** 2))) } p.needsUpdate = true; g.computeVertexNormals() }
  return m
}

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 600), r = rng(77); scene.add(cam)
  const lt = new THREE.Vector3(-.35, .85, .5), M = o => ink({ light: lt, ...o })
  const at = (phi, rad, y) => [Math.sin(phi) * rad, y, -Math.cos(phi) * rad]

  // ---- printed matter
  const covers = atlas(7, 4, CW, CH, (g, i) => drawCover(g, i)), names = atlas(7, 4, 288, 452, (g, i) => {
    const s = C[i], c = [WHT, WHT, YEL, WHT, SKY, WHT, RED][i % 7]; g.fillStyle = c; g.fillRect(0, 0, 288, 452); rr(g, 84, 40, 120, 46, 23); g.fillStyle = BLK; g.fill()
    g.beginPath(); g.rect(20, 124, 248, 214); inked(g, WHT, 9); g.fillStyle = [RED, BLU, RED][i % 3]; g.fillRect(24, 128, 240, 34); g.fillStyle = WHT; g.font = '28px Bangers'; g.textAlign = 'center'; g.fillText('BACK ISSUES', 144, 155)
    g.fillStyle = BLK; const w = s.t.toUpperCase().split(' '), L = []; w.forEach(x => { const l = L[L.length - 1]; if (l && (l + ' ' + x).length < 11) L[L.length - 1] = l + ' ' + x; else L.push(x) }); g.font = '100px Bangers'; const z = 100 * Math.min(196 / Math.max(...L.map(l => g.measureText(l).width)), 1.5 / L.length); g.font = `${z}px Bangers`; L.forEach((l, k) => g.fillText(l, 144, 254 + (k - (L.length - 1) / 2) * z * .92 + z * .36))
    disc(g, 226, 392, 42); inked(g, c === YEL ? RED : YEL, 7); g.fillStyle = c === YEL ? WHT : BLK; g.font = '40px Bangers'; g.fillText(i + 1, 225, 407); g.strokeStyle = BLK; g.lineWidth = 10; g.strokeRect(0, 0, 288, 452)
  })
  const big = canvasTex(1024, 1536, g => { g.scale(2, 2); drawCover(g, 27) })
  const inside = (g, im) => { g.fillStyle = WHT; g.fillRect(0, 0, 1024, 1536); dots(g, 0, 900, 1024, 1536, 54, YEL, (x, y) => clamp((y - 860) / 520) * 1.2); pic(g, im, 48, 170, 928, 660); g.strokeStyle = BLK; g.lineWidth = 16; g.strokeRect(48, 170, 928, 660); g.fillStyle = BLK; g.textAlign = 'left'; g.font = '104px Bangers'; g.fillText('THE WILD GUARDIANS', 48, 130); g.beginPath(); g.rect(48, 890, 640, 250); inked(g, YEL, 14); g.fillStyle = BLK; g.font = '78px Bangers'; g.fillText('WEB3 GAMING.', 84, 990); g.fillText('STAKING, NFTS, TOKENS.', 84, 1090, 570); g.beginPath(); g.ellipse(620, 1330, 340, 130, 0, 0, 7); inked(g, WHT, 14); g.fillStyle = BLK; g.textAlign = 'center'; g.fillText('MINT CONDITION!', 620, 1356); g.strokeRect(0, 0, 1024, 1536) }
  const ad = canvasTex(1024, 1536, g => { g.fillStyle = RED; g.fillRect(0, 0, 1024, 1536); g.fillStyle = YEL; for (let k = 0; k < 16; k++) { const a = k / 8 * Math.PI; shape(g, [[512, 760], [512 + Math.cos(a) * 1500, 760 + Math.sin(a) * 1500], [512 + Math.cos(a + .2) * 1500, 760 + Math.sin(a + .2) * 1500]]); g.fill() } shape(g, star(512, 760, 470, 350, 13)); inked(g, WHT, 24); g.fillStyle = BLK; g.textAlign = 'center'; g.font = '420px Bangers'; g.fillText('28', 500, 840); g.font = '120px Bangers'; g.fillText('TO COLLECT', 505, 980); g.font = '150px Bangers'; g.lineWidth = 34; g.lineJoin = 'round'; g.strokeStyle = BLK; g.strokeText('READ THEM ALL!', 512, 240); g.fillStyle = WHT; g.fillText('READ THEM ALL!', 512, 240); g.lineWidth = 16; g.strokeRect(0, 0, 1024, 1536) })
  const page = canvasTex(1024, 1536, g => inside(g))
  Promise.all(C.map((s, i) => !s.i ? 0 : new Promise(ok => { const im = new Image(); im.onload = () => ok([i, im]); im.onerror = () => ok(0); im.src = './screens/archive/' + s.i }))).then(a => {
    const g = covers.image.getContext('2d'); for (const x of a) if (x) { g.save(); g.translate(x[0] % 7 * CW, (x[0] / 7 | 0) * CH); drawCover(g, x[0], x[1]); g.restore(); if (x[0] === 27) { drawCover(big.image.getContext('2d'), 27, x[1]); inside(page.image.getContext('2d'), x[1]); big.needsUpdate = page.needsUpdate = true } } covers.needsUpdate = true
  })
  // atlas cell travels in the instance colour: r column, g row
  const cell = i => new THREE.Color(i % 7, 3 - (i / 7 | 0), 1)
  const coverMat = M({ map: covers, glsl: `vec2 c=floor(vTint.xy+.5); vec4 tx=texture(uMap,(vUv2+c)/vec2(7.,4.));
    if(vNl.z>.5){ col=tx.rgb; float g=fract((vL.x*.8+vL.y*.6)*.32+vTint.x*.37+.1); if(g<.035||(g>.05&&g<.062)) col=mix(col,vec3(1.),.75); raw=vZ<34.?1.:0.; L=1.; }
    else if(vNl.z<-.5){ col=vec3(1.); } else { col=vec3(1.); if(fwidth(vL.z)<.02&&fract(vL.z*36.)<.3) col=vec3(.1); }` })
  const boxMat = M({ map: names, glsl: `vec2 c=floor(vTint.xy+.5); float i=(3.-c.y)*7.+c.x, m=mod(i,7.); vec3 bc=m==2.?vec3(1.,.87,0.):m==4.?vec3(.14,.7,.94):m==6.?vec3(.93,.11,.14):vec3(1.);
    col=bc; if(vNl.z>.5) col=texture(uMap,(vUv2+c)/vec2(7.,4.)).rgb;
    else if(vNl.y>.5){ float f=vL.z*13.; vec2 e=.5*vec2(.98,2.2)-abs(vL.xz); if(min(e.x,e.y)>.07){ float q=h11(floor(f)+i*31.); col=q<.45?vec3(1.):q<.62?vec3(1.,.87,0.):q<.8?vec3(.93,.11,.14):vec3(.04,.31,.84); if(fwidth(f)<.35&&fract(f)<.16) col=vec3(.05); if(fwidth(f)>.6) col=vec3(1.); L=max(L,.75);} }` })

  // ---- where the covers you can read are: [cover, tier, bay, tilt]
  const LEDGE = 19, RACK = [
    [0, 1, 0, .5], [1, 3, 1, .5], [2, 4, -1, .5], [3, 6, 1, .5], [4, 8, 2, .5],
    [5, 11, 2, .34], [6, 11, 4, .34], [7, 13, 3, .34], [8, 13, 5, .34],
    [9, 14, 6, .12], [10, 15, 5, .12], [11, 14, 4, .12], [12, 15, 7, .12],
    ...[13, 14, 15, 16, 17, 18, 19].map((c, i) => [c, LEDGE, 8 + i, .05]),
    [20, 20, 17, .08], [21, 19, 18, .02], [22, 20, 19, .08], [23, 19, 20, .02], [24, 20, 21, .08],
    [25, 27, 24, .5], [26, 30, 23, .5],
  ]
  const taken = {}; RACK.forEach(q => { taken[q[1] + ',' + ((q[2] % NB) + NB) % NB] = 1 })
  const planks = [], backs = [], boxes = [], tabs = [], cov = [], edge = []
  const place = (c, k, b, tilt, s = 1) => { const phi = b * DA; cov.push({ p: at(phi, RW - .35 - 1.5 * Math.sin(tilt) * s, -k * TH + .16 + 1.6 * s * Math.cos(tilt)), s: [2.13 * s, 3.2 * s, .09], r: [-tilt, -phi, 0], c: cell(c) }) }
  const o3 = (phi, a = 0) => [a, -phi, 0]
  for (let k = -7; k < 43; k++) for (let b = 0; b < NB; b++) {
    const phi = b * DA, y = -k * TH, zone = k < 10 ? RED : k < 18 ? BLU : k < 26 ? YEL : k < 34 ? RED : BLU
    planks.push({ p: at(phi, RW + .55, y - .13), s: [3.5, .26, 2.5], r: o3(phi), c: zone === YEL ? RED : YEL }); backs.push({ p: at(phi, RW + 1.7, y + TH / 2), s: [3.8, TH, .1], r: o3(phi), c: zone })
    edge.push({ p: at(phi + DA / 2, RW - .3, y + TH / 2), s: [.26, TH, .5], r: o3(phi + DA / 2), c: WHT })
    if (taken[k + ',' + b]) continue
    if ((k * 5 + b * 3) % 11 === 0) { place((k * 7 + b * 5 + 73) % 28, k, b, .3, .96); continue }
    for (let j = -1; j < 2; j++) { if (r() < .05) continue; const c = (r() * 28) | 0, out = r() < .16 ? .5 + r() * .9 : r() * .16, h = 1.54, lx = j * 1.02, cr = Math.cos(phi), sr = Math.sin(phi), w = (dx, dy, dz) => { const p = at(phi, RW + .55 - out - dz, y + dy); return [p[0] + cr * dx, p[1], p[2] + sr * dx] }
      boxes.push({ p: w(lx, h / 2, 0), s: [.98, h, 2.2], r: o3(phi), c: cell(c) })
      if (r() < .6) for (let q = 0; q < 2; q++) if (r() < .7) tabs.push({ p: w(lx + (r() - .5) * .3, h + .16, .95 - q * .5 - r() * .3), s: [.62, .42, 1], r: o3(phi), c: cell(c) }) }
  }
  RACK.forEach(q => place(...q))
  scene.add(instances(BOX, M({}), planks), instances(BOX, M({ glsl: 'vec2 q=vL.xy*3.1; q=mat2(.707,-.707,.707,.707)*q; float w=fwidth(q.x)+fwidth(q.y), r=.44*smoothstep(1.7,-1.5,vL.y); vec3 k=col.b>.5?vec3(.14,.7,.94):col.g>.5?vec3(.93,.11,.14):vec3(1.,.87,0.); if(w<.5) col=mix(col,k,smoothstep(r+w*.5,r-w*.5,length(fract(q)-.5))); L=1.;' }), backs), instances(BOX, M({}), edge), instances(BOX, boxMat, boxes))
  scene.add(instances(new THREE.PlaneGeometry(1, 1), M({ map: names, side: 2, glsl: 'vec2 c=floor(vTint.xy+.5); vec2 q=vec2(mix(.1,.9,vUv2.x),mix(.27,.63,vUv2.y)); col=texture(uMap,(q+c)/vec2(7.,4.)).rgb; if(!gl_FrontFacing) col=vec3(1.); L=1.;' }), tabs))
  scene.add(instances(BOX, coverMat, cov))

  // ---- solid things
  const cx = 1.6, cz = -1.2, BY = -62, bub = cushion(9.6, 7.2, 1.0, (g, w, h) => { g.fillStyle = WHT; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.2832, c = Math.cos(a), s = Math.sin(a), q = Math.pow(c ** 4 + s ** 4, -.25) * .93; g.lineTo(c * q * w / 2, s * q * h / 2) } g.strokeStyle = BLK; g.lineWidth = 42; g.stroke(); g.fillStyle = BLK; g.textAlign = 'center'; g.font = '330px Bangers'; g.fillText("DON'T", 0, -80); g.fillText('LOOK DOWN!', 0, 230, w * .78); g.restore() })
  bub.position.set(cx, BY, cz); const tail = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5, 24), M({ color: WHT })); tail.position.set(-2.8, -2.6, 1.8); tail.rotation.set(Math.PI + .3, 0, .5); bub.add(tail); scene.add(bub)
  const talk = (words, w, h, phi, rad, y, o, rx = -.5) => { const g = balloon(words, w, h, o); g.position.set(...at(phi, rad, y)); g.rotation.order = 'YXZ'; g.rotation.set(rx, -phi, o?.rz || 0); scene.add(g); return g }
  talk('HE KEPT/EVERY ISSUE!', 3.6, 2.2, -.95, 6.2, -15, { tail: [-.7, -.8], rz: .08 })
  talk('28/MORE?!', 3, 2.5, 1.55, 6, -21, { burst: 1, fill: YEL, fg: RED, tail: [.8, -.6], rz: -.1 }, -.6)
  talk('SIGH...', 2.5, 1.5, .25, 5.9, -48, { tail: [-.6, -.9] }, -.4)
  talk('IT IS A/SYSTEM!', 2.7, 1.8, 3.1, 6.2, -53.6, { tail: [.7, -.8], rz: .06 }, -.1)
  talk('FREE/TO LOOK', 2.5, 2.3, 7.35, 6.6, -82, { burst: 1, fill: YEL, fg: RED, tail: [.4, -1] }, -.3)
  talk('OH NO.', 2.8, 1.7, 8.3, 5.6, -122, { tail: [-.6, -.9], rz: .1 }, -.7)
  // the ledge you run on
  const LY = -LEDGE * TH, f0 = 7.2 * DA, f1 = 15.3 * DA, ringSeg = (r0, r1, y0, y1, a, b, mat) => new THREE.Mesh(new THREE.LatheGeometry([[r0, y0], [r1, y0], [r1, y1], [r0, y1], [r0, y0]].map(p => new THREE.Vector2(...p)), 60, Math.PI - b, b - a), mat)
  scene.add(ringSeg(5.3, 8.2, -.3, .1, f0, f1, M({ color: WHT, color2: RED, side: 2, glsl: 'float a=atan(vW.x,-vW.z), q=length(vW.xz); if(q<5.72) { col=step(.5,fract(a*9.))>.5?uColor2:vec3(1.); id+=.03*step(.5,fract(a*9.)); } if(abs(q-5.72)<.05) col=vec3(.04); if(q>5.8){ vec2 e=mat2(.707,-.707,.707,.707)*vW.xz*4.2; float rr=.62*smoothstep(5.6,8.1,q); col=mix(col,vec3(.14,.7,.94),smoothstep(rr+.05,rr-.05,length(fract(e)-.5))); }' })).translateY(LY))
  // the ladder
  const RAIL = LY + 3.3, rail = new THREE.Mesh(new THREE.TorusGeometry(6.7, .07, 8, 90), M({ color: SKY })); rail.rotation.x = Math.PI / 2; rail.position.y = RAIL; const rail2 = rail.clone(); rail2.position.y = RAIL - 7.3; scene.add(rail2)
  scene.add(rail)
  const lad = new THREE.Group(), LR = 6.3, lm = M({ color: RED }), lb = M({ color: YEL }); scene.add(lad); lad.rotation.order = 'YXZ'
  for (const x of [-.33, .33]) { lad.add(box(.11, 8.4, .16, lm, x, -3.6, 0)); for (const y of [0, -7.3]) { const c = cyl(.2, .2, .13, M({ color: BLK }), x, y + .02, -.42, 20); c.rotation.x = Math.PI / 2; lad.add(c, box(.09, .09, .5, lb, x, y, -.2)) } }
  for (let i = 0; i < 18; i++) { const c = cyl(.045, .045, .66, lb, 0, .3 - i * .46, 0, 10); c.rotation.z = Math.PI / 2; lad.add(c) }
  const stopPhi = 21.9 * DA; { const im = instances(BOX, boxMat, [{ p: at(stopPhi + .1, 6.6, LY - 1.4), s: [1.3, 1.9, 3.2], r: [0, -stopPhi - .1, 0], c: cell(6) }]); scene.add(im) }
  // the disc at the bottom
  const dsc = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 8.4, .6, 96), M({ color: WHT, defs: 'uniform float uHit; uniform vec2 uAt;', uniforms: { uHit: { value: 0 }, uAt: { value: new THREE.Vector2() } }, glsl: `if(vNl.y>.5){ float q=length(vL.xz), a=atan(vL.x,-vL.z)/6.2832+.5; float w=fwidth(q)*.7; float rg=0.; for(int i=1;i<5;i++) rg=max(rg,smoothstep(.07+w,.07,abs(q-float(i)*1.75)));
      col=mix(vec3(1.),vec3(.14,.7,.94),step(5.25,q)); col=mix(col,vec3(1.,.87,0.),step(q,1.75)); float cr=min(abs(vL.x),abs(vL.z)); rg=max(rg,smoothstep(.05+w,.05,cr)); if(q>7.2&&fract(a*72.)<.22) rg=1.; if(q>6.7&&fract(a*12.+.04)<.08) rg=1.; col=mix(col,vec3(.03,.02,.07),rg); if(q<.32) col=vec3(.93,.11,.14); if(uHit>.001){ vec2 b=vW.xz-uAt; float n=atan(b.y,b.x)/6.2832+.5, l=length(b), ci=floor(n*22.), hh=h11(ci+3.), o=(1.3+2.6*hh)*uHit, wd=(1.-l/o)*.42; float sp=step(abs(fract(n*22.)-.5),wd)*step(l,o); float cd=.95*uHit; col=mix(col,vec3(.03,.02,.07),sp); col=mix(col,vec3(.93,.11,.14),step(l,cd)); col=mix(col,vec3(1.),step(l,cd*.8)*step(length(fract(b*9.)-.5),.36)); if(abs(l-cd)<.03) col=vec3(.03); } } L=1.6;` })); dsc.position.y = FLOOR - .3; scene.add(dsc)

  // ---- loose issues falling with you
  const path = track([ // u, phi, radius, y, pitch, look phi, roll, fov
    [0, 0, .2, 9, -1.36, 0, 0, 84], [.035, 0, .6, 4.5, -1.3, 0, .05, 88], [.08, 0, 2.6, -1, -.86, -.02, .1, 80], [.125, .15, 3.4, -10, -.7, .12, -.08, 76], [.17, .4, 3, -20, -.8, .5, .12, 82],
    [.2, .7, 1.4, -27, -1.25, .9, .1, 94], [.232, .9, 1.6, -34, -1.05, 1.1, 0, 92], [.265, 1.1, 2.4, -38.4, -.55, 1.2, -.05, 78], [.31, 1.4, 2.2, -44, -.72, 1.45, .06, 80],
    [.335, 1.5, 1.4, -51, -1.2, 1.5, 0, 92], [.355, 1.5, .9, -59.4, -1.3, 1.52, 0, 98], [.368, 1.5, .9, -60.7, -1.22, 1.54, .04, 104], [.385, 1.5, 1, -57.4, -.8, 1.6, -.05, 96], [.425, 1.6, 1.4, -51.2, -.12, 2, -.12, 78], [.455, 1.8, 1.4, -50.2, -.06, 2.15, 0, 72],
    [.48, 2, 1.4, -50.6, -.14, 2.2, .02, 70], [.55, 2.3, 1.6, -53, -.18, 2.25, -.02, 70], [.57, 2.5, 3.4, -57, -.85, 2.6, .06, 84], [.592, 7.3 * DA, 6, LY + 1.3, -.5, 4, -.1, 88], [.606, 7.5 * DA, 6, LY + 1.52, -.12, 3.95, .04, 80],
    [.63, 8.7 * DA, 6, LY + 1.8, -.03, 9 * DA + .98, -.05, 78], [.695, 13.7 * DA, 6, LY + 1.8, -.03, 13.9 * DA + 1, -.05, 80], [.712, 15 * DA, 6.1, LY + 1.62, -.08, 15.3 * DA + 1, -.1, 84], [.727, 16 * DA, 5.6, LY + 2, -.1, 16.4 * DA + .7, .1, 88],
    [.742, 16.5 * DA, 5.45, LY + 1.1, -.06, 17 * DA + .6, .16, 86], [.765, 17.4 * DA, 5.35, LY + .6, -.05, 17.9 * DA + .62, -.12, 82], [.82, 20.6 * DA, 5.35, LY + .5, -.04, 21.1 * DA + .62, -.14, 84], [.832, 21.3 * DA, 5.35, LY + .5, -.05, 21.7 * DA + .6, -.1, 86],
    [.845, 21.8 * DA, 4, LY + .9, -.3, 22.4 * DA, .3, 96], [.862, 22.4 * DA, 1.6, LY - 5, -1.2, 23 * DA, .1, 96], [.9, 23 * DA, 1.2, -104, -1.16, 23.4 * DA, -.08, 92], [.93, 23.4 * DA, .8, -128, -1.3, 23.6 * DA, .06, 98], [.95, 23.6 * DA, .6, FLOOR + 2.1, -1.32, 23.8 * DA, 0, 100], [.957, 23.6 * DA, .6, FLOOR + .74, -.68, 23.8 * DA, .05, 92], [.975, 23.6 * DA, .6, FLOOR + .86, -.64, 23.8 * DA, .02, 84], [1, 23.6 * DA, .6, FLOOR + 1.55, -.42, 23.8 * DA, 0, 76]])
  const route = Array.from({ length: 260 }, (_, i) => { const k = path(i / 259); return new THREE.Vector3(...at(k[0], k[1], k[2])) })
  const fly = [], v = new THREE.Vector3(); for (let i = 0; fly.length < 60 && i < 1800; i++) { const y = 0 - r() * 146, a = r() * 6.28, q = 1.4 + r() * 4.2, p = at(a, q, y); v.set(...p); if (route.some(z => Math.abs(z.y - y) < 5 && z.distanceTo(v) < 2.1) || (y > -70 && y < -58) || Math.abs(y - LY) < 6) continue; fly.push({ p, s: [.8, 1.2, .03], r: [-1.1 + r(), r() * 6.28, (r() - .5) * 2], c: cell((r() * 28) | 0), w: r() }) }
  const loose = instances(BOX, coverMat, fly); scene.add(loose); const o = new THREE.Object3D(); o.rotation.order = 'YXZ'

  // ---- the one you catch
  const held = new THREE.Group(), HW = .36, HH = .54; cam.add(held); const heldMat = (map, more = {}) => ink({ pat: 4, map, raw: 1, id: 2.6, ...more })
  const pg = new THREE.Mesh(new THREE.PlaneGeometry(HW, HH), heldMat(page)), bk = box(HW, HH, .012, ink({ color: WHT, id: 2.62 }), 0, 0, -.008), flap = new THREE.Group(); flap.position.set(-HW / 2, 0, .003)
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(HW, HH), heldMat(big)), fb = new THREE.Mesh(new THREE.PlaneGeometry(HW, HH), heldMat(ad, { id: 2.64 })); fb.rotation.y = Math.PI; fr.position.x = fb.position.x = HW / 2; fr.position.z = .001; flap.add(fr, fb); held.add(pg, bk, flap)

  // ---- noises
  const S = (t, h, o) => { const s = sticker(sfxTex(t, o), h); scene.add(s); return s }, face = (s, phi, rad, y, rx = 0) => { s.position.set(...at(phi, rad, y)); s.rotation.order = 'YXZ'; s.rotation.set(rx, -phi, 0) }
  const s1 = S('AAAAAAAH', 3, { fill: YEL, fill2: RED, seed: 5 }), s2 = S('BOINNNG!', 3.4, { fill: SKY, fill2: BLU, seed: 8 }), s3 = S('YOINK', 1.5, { fill: WHT, fill2: YEL, seed: 3 }), s4 = S('KLANG!', 2.6, { fill: YEL, fill2: RED, seed: 4 }), s5 = S('WHUMP', 1.15, { fill: RED, fill2: '#ff8a00', seed: 6 }), s6 = S('RRRRRRRR', 1.2, { fill: SKY, fill2: BLU, seed: 2, grow: .1 })
  face(s1, .75, 4.6, -7, -.9); face(s2, 1.9, 5.4, -58, -.6); face(s3, 2.55, 4.6, -48.8, 0); face(s4, 21.6 * DA, 5.6, LY + 2.6, .1); face(s5, 23.9 * DA, 2.7, FLOOR + .62, -.25); face(s6, 19.6 * DA, 7, LY - .9, 0)

  // ---- hands
  const R = hand(1), L = hand(-1), hLight = new THREE.Vector3(.3, .8, .5); cam.add(R, L); for (const h of [R, L]) for (const m of Object.values(h.M)) m.uniforms.uLight.value = hLight // the lamp stays over your shoulder while you turn
  const PALM = [1.15, .5, -.2], hr = track([
    [0, .36, .0, -.6, 1, .55, -.3, ...P.open], [.08, .37, -.08, -.6, .7, .5, -.35, ...P.open], [.13, .3, -.12, -.6, .5, .1, -.3, ...P.reach], [.17, .36, -.04, -.6, .9, .5, -.4, ...P.open], [.205, .24, .06, -.6, .7, .2, .5, ...P.fist], [.24, .32, .02, -.56, ...PALM, ...P.open], [.3, .33, -.02, -.58, ...PALM, ...P.open], [.335, .36, .0, -.6, 1.1, .3, 0, ...P.open], [.355, .2, .02, -.62, 1.35, .1, .05, ...P.open], [.37, .25, .06, -.46, 1.45, .1, .1, ...P.open], [.39, .36, .1, -.6, .8, .5, -.4, ...P.open],
    [.425, .3, .02, -.62, .8, .1, -.4, ...P.reach], [.448, .18, .06, -.76, .7, .1, -.9, ...P.reach], [.462, .27, -.02, -.66, .6, .9, -1.2, ...P.reach], [.482, .262, -.12, -.634, .65, 1.57, -1.57, -.1, -.12, -.1, -.08, 1, 0], [.55, .262, -.12, -.634, .65, 1.57, -1.57, -.1, -.12, -.1, -.08, 1, 0], [.562, .3, .04, -.62, .6, 0, -.9, ...P.open], [.585, .3, -.1, -.6, .8, 0, -.3, ...P.open], [.605, .28, -.3, -.52, .4, .2, -.9, ...P.relax], [.625, .27, -.26, -.5, .5, .25, -1.1, ...P.fist], [.705, .27, -.26, -.5, .5, .25, -1.1, ...P.fist], [.722, .16, .08, -.7, .8, .1, -.5, ...P.reach], [.76, .4, .03, -.66, .7, .35, -.6, ...P.reach], [.8, .38, .08, -.7, .75, .35, -.5, ...P.point], [.83, .3, .02, -.62, 1.2, .1, -.2, ...P.open],
    [.85, .36, .1, -.58, .9, .5, -.5, ...P.open], [.9, .36, -.04, -.6, .8, .5, -.3, ...P.open], [.935, .24, .0, -.62, 1.2, .1, 0, ...P.open], [.95, .19, -.02, -.6, 1.3, .1, 0, ...P.open], [.985, .22, -.2, -.56, .4, .1, -.3, ...P.open], [1, .28, -.3, -.54, .3, .2, -.6, ...P.relax]])
  const hl = track([
    [0, .36, -.03, -.6, 1, .55, -.3, ...P.open], [.08, .37, -.02, -.6, .8, .5, -.35, ...P.open], [.13, .34, -.14, -.6, .5, .1, -.3, ...P.open], [.17, .34, -.0, -.6, .8, .5, -.4, ...P.open], [.205, .22, -.12, -.56, .7, .2, .5, ...P.fist], [.24, .31, .0, -.56, ...PALM, ...P.open], [.3, .32, .0, -.58, ...PALM, ...P.open], [.335, .36, -.03, -.6, 1.1, .3, 0, ...P.open], [.355, .19, .0, -.62, 1.35, .1, .05, ...P.open], [.37, .24, .04, -.46, 1.45, .1, .1, ...P.open], [.39, .36, .04, -.6, .8, .5, -.4, ...P.open],
    [.425, .32, -.14, -.6, .6, .1, -.4, ...P.reach], [.455, .27, -.12, -.6, .6, .1, -.5, ...P.reach], [.482, .262, -.12, -.634, .65, 1.57, -1.57, -.1, -.12, -.1, -.08, 1, 0], [.5, .262, -.12, -.6, .65, 1.57, -1.57, -.1, -.12, -.1, -.08, 1, 0], [.522, .595, -.12, -.44, .65, 1.57, -1.57, -.1, -.12, -.1, -.08, 1, 0], [.55, .595, -.12, -.44, .65, 1.57, -1.57, -.1, -.12, -.1, -.08, 1, 0], [.562, .35, .0, -.6, .8, 0, -.4, ...P.open], [.585, .3, -.05, -.6, .9, 0, -.3, ...P.open], [.605, .3, -.2, -.55, .6, .2, -.6, ...P.open], [.63, .33, -.03, -.62, .75, -.25, -.2, ...P.open], [.7, .33, -.02, -.62, .75, -.25, -.2, ...P.open], [.722, .2, .06, -.66, .8, .1, -.4, ...P.reach], [.74, .2, .06, -.66, .9, .1, -.2, ...P.grip], [.83, .2, .06, -.66, .9, .1, -.2, ...P.grip],
    [.85, .34, .12, -.6, 1, .5, -.4, ...P.open], [.9, .36, .0, -.6, .8, .5, -.3, ...P.open], [.935, .24, -.02, -.62, 1.2, .1, 0, ...P.open], [.95, .19, -.04, -.6, 1.3, .1, 0, ...P.open], [.985, .22, -.22, -.56, .4, .1, -.3, ...P.open], [1, .28, -.32, -.54, .3, .2, -.6, ...P.relax]])
  const heldK = track([[.42, .5, .9, -2.6, -1.2, .8, 2.4], [.449, .1, .16, -.86, -.3, .5, .5], [.462, .07, .06, -.7, -.05, .3, .2], [.485, 0, -.02, -.6, 0, 0, -.02], [.548, 0, -.03, -.6, 0, .02, .02], [.558, .06, .06, -.7, -.3, -.4, -.3], [.575, 1.2, 1.4, -2.4, -2, -2, -3]]), flip = track([[.497, 0], [.522, 2.75], [.542, 2.75], [.555, .4]])
  const ladK = track([[.7, 16.9 * DA], [.728, 16.75 * DA], [.742, 16.7 * DA], [.765, 17.57 * DA], [.82, 20.77 * DA], [.83, 21.4 * DA], [.836, 21.25 * DA], [.85, 21.37 * DA]])
  const g1 = new THREE.Vector3(), hv = [new THREE.Vector3(), new THREE.Vector3()]
  const w = {
    scene, cam, hands: [R, L], style: styleMaterial(STYLE), fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 }, rig: {},
    cap: { bg: WHT, fg: BLK, line: BLK, drop: RED },
    captions: [
      [.03, .11, 'tl', 'The train ran out of track. The archive did not.'],
      [.135, .215, 'br', 'Twenty eight more products. I kept every issue.'],
      [.245, .325, 'tl', 'Hands out. This is how you brake in a comic.'],
      [.375, .445, 'br', 'Thank you, large bubble.'],
      [.465, .555, 'tl', 'Got one. The Wild Guardians, a Web3 game. That armour!'],
      [.61, .7, 'tr', 'My part was the design, the front end, or both.'],
      [.745, .825, 'tr', 'Trips, moving house, analytics, scrubs, a notary. Same two hands.'],
      [.865, .94, 'tl', 'I should have read the bubble.'],
    ],
    events: [[.2, .25, 'pass'], [.24, .3, 'line'], [.359, .6, 'land'], [.372, .2, 'jump'], [.456, .35, 'snap'], [.51, .12, 'dash'], [.594, .5, 'land'], [.714, .3, 'jump'], [.736, .5, 'snap'], [.833, .75, 'punch'], [.9, .25, 'pass'], [.954, 1, 'smash']],
    update(u, t, tick, rig) {
      const k = path(u), asp = cam.aspect || 1.6, sq = clamp(asp / 1.45, .52, 1.06), wide = clamp((asp - .46) / 1.1)
      cam.position.set(...at(k[0], k[1], k[2])); let roll = k[5]
      roll += Math.PI * 2 * ss(.185, .232, u)                                                          // the tumble
      const fall = Math.max(1 - ss(.24, .27, u), ss(.32, .345, u) * (1 - ss(.36, .39, u)), ss(.85, .87, u) * (1 - ss(.945, .955, u)))
      const ahead = (1 - wide) * .3 * ss(.6, .62, u) * (1 - ss(.7, .72, u)) // a phone is narrow: look further along the ledge
      cam.rotation.set(k[3] + Math.sin(t * .9) * .012, -k[4] - ahead, roll + Math.sin(t * .7) * .02 * (1 + fall), 'YXZ'); cam.fov = k[6]
      rig.wind = clamp(fall + .25 * ss(.74, .76, u) * (1 - ss(.83, .84, u))); rig.step = ss(.605, .622, u) * (1 - ss(.7, .712, u)); rig.stride = (k[0] - 7.5 * DA) * 6.3 / 1.75; rig.engine = ss(.74, .77, u) * (1 - ss(.828, .834, u)) * .7
      const a = hr(u).slice(), b = hl(u).slice(), fl = fall * .016
      a[1] += Math.sin(tick * 2.1) * fl; b[1] += Math.sin(tick * 1.7 + 2) * fl; a[5] += Math.sin(tick * 1.3) * fl * 2
      for (let i = 6; i < 10; i++) { a[i] += Math.sin(t * 3 + i) * .05 * fall; b[i] += Math.sin(t * 2.7 + i * 1.4) * .05 * fall }
      { const run = rig.step, sw = Math.sin(rig.stride * Math.PI); a[1] += run * (sw * .1 + .06); a[2] -= run * sw * .12; a[3] += run * sw * .4; b[1] += run * Math.sin(rig.stride * Math.PI * 2) * .03; for (let i = 6; i < 10; i++) b[i] += run * .22 * Math.max(0, Math.sin(rig.stride * 5 - i)) }
      // things you hold are held where they really are
      const inHand = ss(.462, .485, u) * (1 - ss(.55, .56, u)); if (inHand) { a[0] = mix(a[0], a[0] / sq, inHand); b[0] = mix(b[0], b[0] / sq, inHand) }
      const lp = ladK(u)[0]; lad.position.set(...at(lp, LR, RAIL)); lad.rotation.set(.0, -lp, Math.sin(t * 5) * .012 * rig.engine + .16 * ss(.832, .838, u) * (1 - ss(.838, .86, u)))
      const grab = ss(.722, .738, u) * (1 - ss(.834, .842, u)); cam.updateMatrixWorld(true); hLight.set(-.35, .75, .62).applyQuaternion(cam.quaternion); lad.updateMatrixWorld()
      if (grab) { g1.set(.33, k[2] - RAIL + .12, .03); lad.localToWorld(g1); cam.worldToLocal(g1); b[0] = mix(b[0], -g1.x / sq, grab); b[1] = mix(b[1], g1.y - .02, grab); b[2] = mix(b[2], g1.z + .07, grab) }
      // slap the disc
      const slap = ss(.946, .953, u) * (1 - ss(.968, .985, u)); if (slap) [a, b].forEach((h, i) => { const s = i ? -1 : 1, d = 23.8 * DA, p = at(d, .95, FLOOR + .045), q = hv[i].set(p[0] + Math.cos(d) * .27 * s * mix(.75, 1, wide), p[1], p[2] + Math.sin(d) * .27 * s * mix(.75, 1, wide)); cam.worldToLocal(q); h[0] = mix(h[0], q.x * s / sq, slap); h[1] = mix(h[1], q.y, slap); h[2] = mix(h[2], q.z, slap); h[3] = mix(h[3], -k[3] - .06, slap) })
      w.kR = a; w.kL = b
      held.visible = u > .42 && u < .575; if (held.visible) { const h = heldK(u); held.position.set(h[0], h[1], h[2]); held.rotation.set(h[3], h[4], h[5] + Math.sin(t * 2) * .01); flap.rotation.y = -flip(u)[0] }
      { const q = u < .354 ? 0 : u < .368 ? ss(.354, .368, u) : Math.exp(-(u - .368) * 60) * Math.cos((u - .368) * 330); g1.set(cam.position.x - cx, 0, cam.position.z - cz); bub.dent(u > .35 && u < .45 ? q * 1.45 : 0, g1.x + Math.sin(k[4]) * .5, g1.z - Math.cos(k[4]) * .5); bub.position.y = BY + Math.sin(t * .8) * .05 - Math.max(0, q) * .5; bub.rotation.y = -1.52 }
      if (w.lt !== tick) { w.lt = tick; fly.forEach((f, i) => { o.position.set(f.p[0], f.p[1] + Math.sin(t * .8 + i) * .3, f.p[2]); o.rotation.set(f.r[0] + Math.sin(t * 1.1 + i) * .4, f.r[1] + t * (f.w - .5) * .8, f.r[2] + Math.sin(t * .9 + i * 2) * .4); o.scale.set(...f.s); o.updateMatrix(); loose.setMatrixAt(i, o.matrix) }); loose.instanceMatrix.needsUpdate = true }
      dsc.visible = u > .82; dsc.material.uniforms.uHit.value = ss(.948, .957, u) * (1 - ss(.962, .992, u)); { const q = at(23.8 * DA, .95, 0); dsc.material.uniforms.uAt.value.set(q[0], q[2]) }
      s1.pop(u, .04, .055, .12, tick, .1); s2.pop(u, .362, .372, .44, tick, .1); s3.pop(u, .452, .46, .5, tick, .1); s4.pop(u, .83, .836, .866, tick, -.1); s5.pop(u, .953, .96, .995, tick, .06); s6.pop(u, .76, .775, .826, tick, .04)
      const fx = w.fx; fx.speed = fall * .8; fx.lines = Math.max(ss(.01, .04, u) * (1 - ss(.07, .1, u)) * .4, ss(.34, .354, u) * (1 - ss(.362, .372, u)) * .8, ss(.9, .945, u) * (1 - ss(.95, .956, u)) * .8); fx.focus = [.5, .5]
      fx.split = Math.max(ss(.248, .262, u) * (1 - ss(.292, .305, u)), ss(.722, .73, u) * (1 - ss(.744, .752, u))); fx.ang = u > .5 ? -.3 : .3; fx.sz = [1.45, 1.02, 1.45]; fx.so = [-.1, .0, 0, 0, .1, .02]
      fx.skew = Math.sin(u * 23) * 24
    },
  }
  return w
}
