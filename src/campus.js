// University. The whole world is a doodle in a student's notebook: blue ballpoint, red pen, yellow highlighter.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, cyl, add, instances, BOX, rng, hand, P, sticker, canvasTex, ss, mix, clamp } from './kit.js'

const BL = '#1b2b9e', RD = '#d0202e', YL = '#ffe838', PP = '#fbf9ef'
const V = (x, y, z) => new THREE.Vector3(x, y, z)

// ---------------------------------------------------------------- a ballpoint for 2D canvases
function pen(g, seed = 5) {
  const r = rng(seed), J = j => (r() - .5) * 2 * j
  const o = {
    r,
    ln(pts, w = 4, c = BL, j = 1.6, n = 2) {
      g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c
      for (let k = 0; k < n; k++) {
        g.globalAlpha = k ? .5 : .95; g.lineWidth = w * (.75 + r() * .4); const q = pts.map(p => [p[0] + J(j * (k + 1)), p[1] + J(j * (k + 1))]); g.beginPath(); g.moveTo(...q[0])
        if (q.length === 2) { const m = [(q[0][0] + q[1][0]) / 2 + J(j * 1.6), (q[0][1] + q[1][1]) / 2 + J(j * 1.6)]; g.quadraticCurveTo(...m, ...q[1]) } else { for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...q[q.length - 1]) }
        g.stroke()
      } g.globalAlpha = 1; return o
    },
    box(x, y, w, h, lw = 4, c = BL, fill) { if (fill) { g.fillStyle = fill; g.fillRect(x, y, w, h) } const e = lw * 1.6; o.ln([[x - e * r(), y], [x + w + e * r(), y]], lw, c); o.ln([[x + w, y - e * r()], [x + w, y + h + e * r()]], lw, c); o.ln([[x + w + e * r(), y + h], [x - e * r(), y + h]], lw, c); o.ln([[x, y + h + e * r()], [x, y - e * r()]], lw, c); return o },
    dia(x, y, w, h, lw = 4, c = BL, fill) { const p = [[x, y - h], [x + w, y], [x, y + h], [x - w, y]]; if (fill) { g.fillStyle = fill; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill() } for (let i = 0; i < 4; i++) o.ln([p[i], p[(i + 1) % 4]], lw, c); return o },
    el(x, y, a, b, lw = 4, c = BL, fill, n = 2) { if (fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill() } const s = r() * 6, p = []; for (let i = 0; i <= 26; i++) { const t = s + i / 24 * 6.283; p.push([x + Math.cos(t) * a * (1 + J(.02)), y + Math.sin(t) * b * (1 + J(.02))]) } o.ln(p, lw, c, 1, n); return o },
    // one continuous back and forth scribble inside a box
    sc(x, y, w, h, st = 9, c = BL, al = .7, lw = 2.6, sl = .5) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); let k = 0; for (let t = -h * sl; t < w + h * sl; t += st * (.7 + r() * .6), k++) { const a = [t + h * sl + J(3), y - x + x - 2 + J(4)], b = [t - h * sl * .2 + J(3), y + h + 2 + J(4)]; k ? g.lineTo(x + a[0], a[1]) : g.moveTo(x + a[0], a[1]); g.lineTo(x + b[0], b[1]) } g.stroke(); g.restore(); return o },
    tx(s, x, y, size, c = BL, al = 'center', font = '700 {}px "Comic Neue"') { g.fillStyle = c; g.strokeStyle = c; g.lineWidth = size * .035; g.lineJoin = 'round'; g.font = font.replace('{}', size); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const W = g.measureText(s).width; let X = al === 'center' ? x - W / 2 : al === 'right' ? x - W : x; for (const ch of s) { g.save(); g.translate(X, y + J(size * .03)); g.rotate(J(.045)); g.fillText(ch, 0, 0); g.strokeText(ch, J(1), J(1)); g.restore(); X += g.measureText(ch).width } return o },
    arr(x0, y0, x1, y1, lw = 4, c = BL, b = 0) { const mx = (x0 + x1) / 2 - (y1 - y0) * b, my = (y0 + y1) / 2 + (x1 - x0) * b, a = Math.atan2(y1 - my, x1 - mx), h = lw * 5; o.ln([[x0, y0], [mx, my], [x1, y1]], lw, c); o.ln([[x1 - Math.cos(a - .5) * h, y1 - Math.sin(a - .5) * h], [x1, y1], [x1 - Math.cos(a + .5) * h, y1 - Math.sin(a + .5) * h]], lw, c, 1, 1); return o },
    hl(x, y, w, h, c = YL) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .9; g.fillStyle = c; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(x + J(8), y + J(5)); g.lineTo(x + w + J(12), y + J(5)); g.lineTo(x + w + J(12), y + h + J(5)); g.lineTo(x + J(8), y + h + J(5)); g.fill(); g.globalAlpha = .3 } g.restore(); return o },
    paper(w, h, step = 44, mar = 0, bg = PP) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,140,225,.5)'; for (let y = step * 1.6; y < h; y += step) g.fillRect(0, y, w, 2.4); if (mar) { g.fillStyle = 'rgba(226,60,80,.65)'; g.fillRect(mar, 0, 3, h) } return o },
  }
  return o
}
// a word drawn as big hollow letters, half scribbled in
function word(text, { size = 260, c = BL, fill = PP, font = 'Bangers', seed = 7, hl = 0 } = {}) {
  const pr = document.createElement('canvas').getContext('2d'); pr.font = `${size}px "${font}"`; const W = Math.ceil(pr.measureText(text).width + size * .7), H = Math.ceil(size * 1.5)
  const t = canvasTex(W, H, g => {
    const f = document.createElement('canvas'); f.width = W; f.height = H; const q = f.getContext('2d'), set = k => { k.font = `${size}px "${font}"`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineJoin = 'round' }; set(g); set(q)
    g.strokeStyle = PP; g.lineWidth = size * .2; g.strokeText(text, W / 2, H * .53); if (hl) { g.fillStyle = YL; g.fillRect(size * .12, H * .5, W - size * .24, H * .33) }
    q.fillStyle = fill; q.fillText(text, W / 2, H * .53); q.globalCompositeOperation = 'source-atop'; const p = pen(q, seed); p.sc(0, H * .36, W, H * .5, size * .05, c, .8, size * .017, .7); p.sc(0, H * .56, W, H * .3, size * .042, c, .8, size * .017, -.5)
    g.drawImage(f, 0, 0); g.strokeStyle = c; g.lineWidth = size * .036; g.strokeText(text, W / 2, H * .53); g.globalAlpha = .6; g.lineWidth = size * .014; g.strokeText(text, W / 2 + size * .02, H * .53 - size * .018); g.globalAlpha = 1
  }); t.asp = W / H; return t
}
const DR = 'L = 1.6;' // already drawn: the press leaves it alone
const pic = (tex, w, h, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ink({ pat: 4, map: tex, side: 2, glsl: DR, ...o })); m.position.set(x, y, z); return m }
const shout = (t, h, o) => sticker(word(t, o), h, { raw: 0, glsl: DR })

// ---------------------------------------------------------------- the other students, as flipbook drawings
const CW = 256, CH = 384, COLS = 8, ROWS = 4
function people() {
  return canvasTex(CW * COLS, CH * ROWS, g => {
    const at = (b, a, l) => [b[0] + Math.sin(a) * l, b[1] + Math.cos(a) * l]
    const cell = (c, r, fn) => { g.save(); g.translate(c * CW, r * CH); g.beginPath(); g.rect(4, 4, CW - 8, CH - 8); g.clip(); fn(pen(g, 11 + c * 31 + r * 7)); g.restore() }
    const limb = (p, pts, w, dark) => { p.ln(pts, w + 9, BL, .6, 1); p.ln(pts, w, dark ? '#5a69c4' : PP, .3, 1) }
    const head = (p, x, y, o) => {
      p.el(x, y, 31, 35, 5, BL, PP)
      if (o.hair === 'scarf') { g.fillStyle = '#c9d2f4'; g.beginPath(); g.ellipse(x, y - 1, 38, 44, 0, 0, 7); g.fill(); p.el(x, y, 38, 44, 5); p.ln([[x - 34, y + 18], [x - 42, y + 66], [x + 6, y + 70], [x + 40, y + 58], [x + 34, y + 16]], 5); p.sc(x - 34, y + 40, 72, 24, 9, BL, .6); if (!o.back) p.el(x + 3, y + 4, 24, 28, 4, BL, PP); else p.sc(x - 28, y - 32, 56, 66, 10, BL, .5) }
      else if (o.hair === 'curly') { for (let i = 0; i < 13; i++) { const a = -3.5 + i * .3; p.el(x + Math.cos(a) * 30, y - 8 + Math.sin(a) * 30, 13, 12, 4, BL, '#8d99dc', 1) } if (o.back) for (let i = 0; i < 9; i++) p.el(x - 20 + p.r() * 40, y - 20 + p.r() * 36, 12, 12, 4, BL, '#8d99dc', 1) }
      else { g.fillStyle = '#4a58b8'; g.beginPath(); if (o.back) g.ellipse(x, y - 5, 33, 34, 0, 0, 7); else g.ellipse(x, y - 13, 34, 26, 0, Math.PI, 0); g.fill(); p.sc(x - 34, y - 42, 68, o.back ? 64 : 28, 6, BL, .9, 3, .3); p.ln([[x - 33, y - 6], [x - 28, y - 36], [x, y - 47], [x + 28, y - 37], [x + 33, y - 6]], 5) }
      if (!o.back) { const e = o.eye || 'dot', dx = o.look || 4; if (e === 'dot') { p.el(x - 10 + dx, y + 1, 3, 4, 5, BL, BL, 1); p.el(x + 12 + dx, y + 1, 3, 4, 5, BL, BL, 1) } else if (e === 'big') { p.el(x - 11 + dx, y, 9, 11, 3.5, BL, PP); p.el(x + 13 + dx, y, 9, 11, 3.5, BL, PP); p.el(x - 10 + dx, y + 1, 2.5, 3, 4, BL, BL, 1); p.el(x + 13 + dx, y + 1, 2.5, 3, 4, BL, BL, 1) } else { p.ln([[x - 16, y + 2], [x - 4, y + 5]], 4); p.ln([[x + 8, y + 5], [x + 20, y + 2]], 4) } if (o.mouth === 'o') p.el(x + dx, y + 20, 6, 8, 4, BL, BL, 1); else if (o.mouth === 'grin') { p.ln([[x - 12 + dx, y + 14], [x + dx, y + 25], [x + 14 + dx, y + 13]], 4) } else p.ln([[x - 6 + dx, y + 18], [x + 8 + dx, y + 18]], 4); if (o.specs) { p.el(x - 11 + dx, y + 1, 11, 10, 3.5); p.el(x + 13 + dx, y + 1, 11, 10, 3.5) } }
    }
    const torso = (p, a, b, w, top) => { const pts = [[a[0] - w, a[1] + 6], [a[0] + w, a[1] + 6], [b[0] + w * .8, b[1] + 8], [b[0] - w * .8, b[1] + 8]]; g.fillStyle = top === 'yl' ? YL : top === 'rd' ? '#f3b9bd' : PP; g.beginPath(); pts.forEach(q => g.lineTo(...q)); g.fill(); g.save(); g.beginPath(); pts.forEach(q => g.lineTo(...q)); g.clip(); const y = a[1], h = b[1] - a[1] + 14, x = Math.min(a[0], b[0]) - w; if (top === 'dk') { p.sc(x, y, w * 2.6, h, 6, BL, .85, 3); p.sc(x, y, w * 2.6, h, 9, BL, .6, 3, -.4) } else if (top === 'st') for (let i = 0; i < 7; i++) p.ln([[x, y + 14 + i * 16], [x + w * 2.6, y + 14 + i * 16]], 6, BL, 1, 1); else p.sc(x + w, y, w * 1.4, h, 9, top === 'rd' ? RD : BL, .6); g.restore(); p.ln([...pts, pts[0]], 5) }
    // full figure from joint angles
    const fig = (p, o) => {
      const hip = [o.x ?? 128, o.y ?? 232], nk = at(hip, Math.PI + (o.lean || 0), 104), hd = at(nk, Math.PI + (o.lean || 0) * 1.4, 44), w = o.w || 28
      const arm = (s, [a, b]) => { const sh = [nk[0] + s * (w - 6), nk[1] + 16], el = at(sh, a, 50), hn = at(el, b, 46); limb(p, [sh, el, hn], 15, o.top === 'dk'); p.el(hn[0], hn[1], 9, 9, 4, BL, PP, 1); return hn }
      const leg = (s, [a, b]) => { const h = [hip[0] + s * 11, hip[1]], k = at(h, a, 68), f = at(k, b, 66); limb(p, [h, k, f], 19, true); p.ln([[f[0] - 8, f[1] + 4], [f[0] + 20 * (o.face2 || 1), f[1] + 5]], 13) }
      const hn = []; if (o.armsBack) { hn[0] = arm(-1, o.aL) } leg(-1, o.lL); leg(1, o.lR); torso(p, nk, hip, w, o.top); if (o.bag) { g.fillStyle = o.bag; const bx = nk[0] - 24, by = nk[1] + 18; g.fillRect(bx, by, 48, 66); p.box(bx, by, 48, 66, 5); p.sc(bx, by + 34, 48, 30, 7, BL, .7); p.box(bx + 8, by + 34, 32, 20, 3.5) } if (!o.armsBack) hn[0] = arm(-1, o.aL); hn[1] = arm(1, o.aR); head(p, hd[0], hd[1], o); if (o.gown) { g.fillStyle = '#4a58b8'; g.beginPath(); g.moveTo(hd[0] - 46, hd[1] - 36); g.lineTo(hd[0], hd[1] - 56); g.lineTo(hd[0] + 46, hd[1] - 36); g.lineTo(hd[0], hd[1] - 20); g.fill(); p.ln([[hd[0] - 46, hd[1] - 36], [hd[0], hd[1] - 56], [hd[0] + 46, hd[1] - 36], [hd[0], hd[1] - 20], [hd[0] - 46, hd[1] - 36]], 5) } return hn
    }
    const HAIR = ['short', 'scarf', 'curly', 'short']
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); cell(i, 0, p => fig(p, { y: 226 - Math.abs(c) * 10, lean: -.22, top: 'st', hair: 'curly', face2: 1, eye: 'big', mouth: 'o', look: 9, aL: [-s * .9, -s * .9 + 1.4], aR: [s * .9, s * .9 + 1.4], lL: [s * .8, s * .8 - .3 - Math.max(0, c) * .9], lR: [-s * .8, -s * .8 - .3 - Math.max(0, -c) * .9] })) }
    for (let i = 0; i < 2; i++) { // standing and waving; standing with a phone, from the back with a bag
      cell(4 + i, 0, p => fig(p, { top: 'yl', hair: 'short', eye: 'dot', mouth: 'grin', specs: 1, aL: [-.2, .15], aR: [2.5 + i * .25, 2.9 - i * .8], lL: [-.08, -.05], lR: [.1, .08] }))
      cell(6 + i, 0, p => fig(p, { top: 'dk', hair: 'short', back: 1, bag: '#ffd0d4', aL: [-.25, -.1 - i * .05], aR: [.25, .1], lL: [-.1, -.06], lR: [.12, .08], lean: i * .03 }))
      cell(i, 1, p => { fig(p, { y: 300, top: 'st', hair: 'curly', back: 1, aL: [-.5, .5 + i * .2], aR: [.5, -.5 + i * .2], lL: [-.1, 0], lR: [.1, 0], lean: i * .03 }) }) // typing, from behind
      cell(2 + i, 1, p => { fig(p, { y: 300, top: 'yl', hair: i ? 'short' : 'short', eye: 'big', mouth: 'o', look: i * 4 - 2, aL: [-1.9, -2.9 + i * .2], aR: [1.9, 2.9 - i * .2], lL: [-.1, 0], lR: [.1, 0] }) }) // turned round: somebody is coming over the desks
      cell(4 + i, 1, p => { fig(p, { y: 300, top: 'dk', hair: 'scarf', back: 1, aL: [-.4, .4], aR: [.45, -.4 + i * .25], lL: [-.1, 0], lR: [.1, 0], lean: -.04 }) })
      cell(6 + i, 1, p => { fig(p, { y: 312, top: 'st', hair: 'short', eye: 'shut', aL: [-.7, 1.2], aR: [.7, -1.2], lL: [-.1, 0], lR: [.1, 0], lean: .5 }); p.tx('Z', 172 + i * 8, 90 - i * 10, 50); p.tx('z', 208 + i * 5, 54 - i * 8, 36) })
      cell(i, 2, p => fig(p, { top: 'rd', hair: 'short', eye: 'big', mouth: 'o', aL: [2.2, 2.7], aR: [2.4, 2.9], lL: [-.25, .1 + i * .1], lR: [.3, .1 - i * .1], lean: -.06 })) // carrying
      cell(2 + i, 2, p => { const h = fig(p, { top: 'dk', hair: 'short', specs: 1, mouth: 'o', look: -6, aL: [-1.9 - i * .15, -2.2 - i * .15], aR: [.5, -.7], lL: [-.08, -.04], lR: [.1, .06] }); p.ln([h[0], [h[0][0] - 34, h[0][1] - 40]], 5) }) // at the board
      cell(4 + i, 2, p => fig(p, { top: 'dk', gown: 1, hair: HAIR[i + 1], eye: 'shut', mouth: 'grin', aL: [-2.6 + i * .3, -2.8], aR: [2.4 + i * .3, 2.9], lL: [-.15, -.05], lR: [.15, .05], w: 34 }))
      cell(6 + i, 2, p => fig(p, { top: 'st', hair: 'short', back: 1, bag: '#ffe838', aL: i ? [-2.6, -3] : [-1.4, -2.8], aR: i ? [1.4, 2.8] : [2.6, 3], lL: i ? [-.7, .5] : [-.1, 0], lR: i ? [.1, 0] : [.7, -.5] })) // climbing
      cell(i, 3, p => { fig(p, { y: 306, top: i ? 'st' : 'st', hair: 'scarf', eye: 'shut', aL: [-.4, .8], aR: [.35, -.6 - i * .35], lL: [-.1, 0], lR: [.1, 0], lean: 0 }) }) // writing, face to us
      cell(2 + i, 3, p => { fig(p, { y: 306, top: 'yl', hair: 'curly', eye: 'big', specs: 0, mouth: '', aL: [-.9, -2.6], aR: [.4, -.6 - i * .35], lL: [-.1, 0], lR: [.1, 0], lean: .08 }) }) // writing, worried
    }
  })
}
// base column, row, number of frames
const WHO = { run: [0, 0, 4], wave: [4, 0, 2], back: [6, 0, 2], type: [0, 1, 2], gasp: [2, 1, 2], type2: [4, 1, 2], sleep: [6, 1, 2], carry: [0, 2, 2], teach: [2, 2, 2], grad: [4, 2, 2], climb: [6, 2, 2], write: [0, 3, 2], worry: [2, 3, 2] }

const STYLE = {
  lineW: .8, plates: 0, focus: [.13, .19, .62],
  defs: /* glsl */`
  uniform float uNight,uPage;
  const vec3 PAPER=vec3(.985,.976,.94), PEN=vec3(.085,.14,.585), DEEP=vec3(.05,.075,.37), REDP=vec3(.84,.10,.16);
  // one layer of ballpoint strokes: each line has its own pressure and lifts off the page at its ends
  float pn(vec2 p,float a,float c,float v,float wb){ float s=sin(a),k=cos(a); vec2 q=mat2(k,-s,s,k)*p; float x=q.x/c+wb, i=floor(x), f=abs(fract(x)-.5)*2.;
    float y=q.y/(c*15.)+h11(i+a*31.)*9., sg=h11(floor(y)+i*3.17), fy=fract(y); float w=mix(.15,.72,v)*(.6+.75*sg); w*=mix(smoothstep(0.,.1,fy)*smoothstep(1.,.84,fy),1.,v*v); float aa=1.5*S/c; return smoothstep(w+aa,w-aa,f); }
  float wob(vec2 p){ return (vn(p*.011/S)-.5)*2.2+h11(floor(uTick/3.))*.3; }`,
  sky: /* glsl */`
  float rdg(float az,float k){ return .035+.05*k+(.05+.05*k)*vn(vec2(az*(2.6+k)+k*19.,3.))+.022*vn(vec2(az*13.+k*7.,9.)); }
  vec3 sky(vec3 d,vec2 p){
    float h=d.y, az=atan(d.x,-d.z), w=wob(p); vec3 c=PAPER; float px=fwidth(h)+1e-5;
    // clouds: a loop of pen and a few strokes underneath
    vec2 cu=vec2(az*2.6+uT*.004,h*5.5); float n=fbm(cu*1.3+5.)-abs(h-.42)*.9; float cl=step(.44,n); float lw=fwidth(n)*1.5+.0003;
    if(h>.12){ c=mix(c,PEN,.55*pn(p,.35,8.*S,.18,w)*smoothstep(.36,.44,n)*(1.-cl)); c=mix(c,PEN,.9*smoothstep(lw*1.5,lw*.6,abs(n-.44))*step(lw,.06)); }
    // a sun drawn the way everybody draws it
    { vec2 q=vec2(az-.42,h-.40)*vec2(.93,1.); float r=length(q), an=atan(q.y,q.x); c=mix(c,vec3(1.,.90,.18),smoothstep(.105,.1,r)); float sp=abs(fract(r*46.-an/6.2832)-.5)*2.; c=mix(c,PEN,smoothstep(.32,.16,sp)*step(r,.095)*.9);
      float ry=abs(fract(an*18./6.2832)-.5)*2.; c=mix(c,PEN,smoothstep(.2,.1,ry*r*8.)*step(.128,r)*step(r,.17+.03*h11(floor(an*18./6.2832)))*.95); }
    // the hills north of the city, ridge behind ridge
    float r2=rdg(az,1.), r1=rdg(az+4.,0.);
    if(h<r2){ c=PAPER; c=mix(c,PEN,.55*pn(p,.95,9.*S,.12+.4*smoothstep(r2-.09,r2,h),w)); }
    c=mix(c,PEN,.85*smoothstep(px*1.6,px*.5,abs(h-r2)));
    if(h<r1){ c=PAPER; c=mix(c,PEN,.7*pn(p,-.8,7.*S,.35,w)); c=mix(c,PEN,.6*pn(p,.5,8.*S,.4,w)*smoothstep(r1-.05,r1,h)); }
    c=mix(c,PEN,smoothstep(px*2.,px*.7,abs(h-r1)));
    if(h<-.02) c=mix(PAPER,PEN,.35*pn(p,.2,10.*S,.15,w));
    if(uNight>.01){ float st=h21(floor(vec2(az,h)*46.)), sd=length(fract(vec2(az,h)*46.)-.5); vec2 q=vec2(az+.36,h-.36); float mo=max(smoothstep(.10,.096,length(q)),0.)*smoothstep(.094,.098,length(q-vec2(.045,.03)));
      vec3 k=mix(PAPER,PEN,.5+.2*uNight); k=mix(k,DEEP,.8*pn(p,.7,7.*S,.75,w)); k=mix(k,DEEP,.8*pn(p,-.5,8.*S,.7,w)); k=mix(k,PAPER,step(.955,st)*smoothstep(.24,.16,sd)*step(.1,h)); k=mix(k,vec3(1.,.93,.45),mo); k=mix(k,DEEP,step(h,r1)*.55);
      c=mix(c,k,smoothstep(0.,1.,smoothstep(-.06,.06,uNight*1.3-.1-vn(p*.02/S)))); }
    return c;
  }`,
  world: /* glsl */`
  vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
    float w=wob(p); vec3 c;
    if(L>1.5) c=b; else {
      float mx=max(b.r,max(b.g,b.b)), mn=min(b.r,min(b.g,b.b)); float warm=smoothstep(.2,.36,mx-mn)*step(b.b,max(b.r,b.g)); float red=warm*step(b.g,.36)*step(.5,b.r); vec3 pc=mix(PEN,REDP,red);
      float sh=smoothstep(.68,.2,L), v=mix(1.-lum(b),.06+red*.55,warm); v=1.-(1.-v)*(1.-.52*sh); v*=mix(1.,.42,smoothstep(45.,230.,d));
      float a=.72+.5*floor(n.x*1.7+.5)-.35*floor(n.y*1.7+.5);
      c=mix(PAPER,vec3(.79,.84,.98),v*.42); float str=step(.86,fract(p.y/(23.*S)+w*.1)); c=mix(c,b*(1.-.1*str),warm*(1.-.72*red)*.92);
      if(v>.09) c=mix(c,pc,.78*pn(p,a,7.5*S,smoothstep(.05,.75,v),w));
      if(v>.4) c=mix(c,pc,.85*pn(p,a+1.15,6.5*S,smoothstep(.35,1.,v),w));
      if(v>.68){ c=mix(c,pc,smoothstep(.68,.95,v)*.62); c=mix(c,mix(DEEP,pc,red),.8*pn(p,a+.5,5.*S,.55,w)); }
    }
    if(uNight>.01) { c=mix(c,c*vec3(.62,.68,.95),uNight*.75); c=mix(c,DEEP,uNight*.5*pn(p,.4,8.*S,.5,w)*(L>1.5?.35:1.)); }
    return c;
  }`,
  line: 'vec3 lineCol(float d){return mix(mix(DEEP,PEN,.55),mix(PEN,PAPER,.42),smoothstep(30.,300.,d));}',
  post: /* glsl */`
  vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){
    vec2 o=(vec2(vn(p/(120.*S)+uPage*3.),vn(p/(110.*S)+50.))-.5)*13.*S/uRes; float dm, e2=edge(vUv+o,dm);
    if(he>.5||raw>.5) return c;
    // the searching line: a second, lighter pass of the pen that missed
    c=mix(c,PEN,e2*.42*step(d,120.));
    // the page it is all drawn on
    vec2 q=vec2(p.x,uRes.y-p.y)/S; vec3 k=vec3(1.);
    float ry=mod(q.y-61.,31.); k=mix(k,vec3(.60,.77,.98),.72*smoothstep(1.5,.6,abs(ry-15.)));
    float mg=uRes.x/S*.075+26.; k=mix(k,vec3(.98,.45,.52),.85*max(smoothstep(1.6,.6,abs(q.x-mg)),smoothstep(1.4,.5,abs(q.x-mg-5.))));
    // where the mug stood
    vec2 cc=(.2+.6*h22(vec2(uPage*3.1,7.)))*uRes/S; float r=length(q-cc), an=atan(q.y-cc.y,q.x-cc.x); float cr=smoothstep(7.,2.,abs(r-104.-3.*sin(an*2.)))*(.35+.65*vn(vec2(an*2.+uPage,2.)))+.16*smoothstep(104.,99.,r)*vn(q*.03); k*=mix(vec3(1.),vec3(.80,.62,.42),cr*.55*step(.5,h11(uPage+3.)));
    c*=k; c-=.028*vn(q*.55);
    // punched holes
    for(int i=0;i<3;i++){ vec2 hc=vec2(mg*.5+7.,uRes.y/S*(.2+.3*float(i))); float hr=length(q-hc); c=mix(c,c*.72,smoothstep(17.,12.,length(q-hc-vec2(2.,3.)))); c=mix(c,vec3(.13,.10,.17),smoothstep(12.4,11.,hr)); c=mix(c,vec3(.62,.62,.72),smoothstep(1.4,.4,abs(hr-12.))*.8); }
    return c;
  }`,
}

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(23); scene.add(cam)
  const T = { value: 0 }, M = (color, o = {}) => ink({ color, ...o })
  const white = M('#fbfaf2'), pale = M('#d5dcf4'), mid = M('#7f8edb'), dark = M('#26369a'), yel = M(YL), red = M(RD), wood = M('#c3cbee'), pink = M('#ff9cc2')
  const G = {}; for (const k of ['fall', 'front', 'stair', 'room', 'hallway', 'quad', 'exam', 'tower', 'top']) scene.add(G[k] = new THREE.Group())
  // people
  const crowdM = ink({ side: 2, map: people(), uniforms: { uK: T }, defs: 'uniform float uK;', glsl: `float f=mod(floor(uK+vId*37.),vTint.z); vec2 q=vec2((vTint.x+f+vUv2.x)/${COLS}.,1.-(vTint.y+1.-vUv2.y)/${ROWS}.); vec4 t=texture(uMap,q); if(t.a<.5) discard; col=t.rgb; L=1.6;` })
  const crowd = (g, list) => { const m = instances(new THREE.PlaneGeometry(1, 1), crowdM, list.map(([who, x, y, z, h = 1.85, flip = 1, ry = 0]) => ({ p: [x, y + h / 2, z], s: [h * CW / CH * flip, h, 1], r: [0, ry, 0], c: new THREE.Color(...WHO[who]) }))); g.add(m); return m }
  const boxes = (g, mat, list) => { const m = instances(BOX, mat, list.map(([x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0]) => ({ p: [x, y, z], s: [w, h, d], c, r: [rx, ry, rz] }))); g.add(m); return m }
  const any = M('#ffffff')
  // white blocks, small square windows, tall glass
  const facade = ink({ color: '#fbfaf2', color2: '#33449f', glsl: `vec3 a=abs(vNl); if(a.y<.5){ vec2 p=vec2(a.x>.5?vL.z:vL.x,vW.y); float bay=floor(p.x/11.); float gl=step(.62,h11(bay+vId*50.)); vec2 cs=mix(vec2(2.2,3.4),vec2(1.1,1.7),gl); vec2 c=p/cs,f=fract(c),k=floor(c); float fd=smoothstep(.45,.2,max(fwidth(c.x),fwidth(c.y)));
    float hr=h21(k+vId*40.); float w=gl>.5?step(.1,f.x)*step(.1,f.y)*step(4.,p.y)*step(1.5,fract(p.x/11.)*11.)*step(fract(p.x/11.)*11.,9.5):step(.28,f.x)*step(f.x,.72)*step(.3,f.y)*step(f.y,.74); w*=step(.9,p.y);
    float shine=step(.55,fract(f.x*.7+f.y*.6+hr))*step(gl,.5); col=mix(col,mix(uColor2,vec3(.72,.77,.95),max(shine,step(.7,hr))),w*fd); col=mix(col,vec3(.62,.68,.9),(1.-fd)*.35); id=fd>.5?vId+w*.03:vId; float led=step(abs(p.y-3.9),.12)+step(abs(p.y-10.7),.12); if(led>.5){ col=vec3(.75,.8,.95); id=vId+.05; } } L=max(L,.42);` })
  const leafM = ink({ color: '#ffffff', glsl: 'float k=vn(vL.xy*1.9+vId*30.)+.6*vn(vL.zy*4.1); L=clamp(L*.75+.62*(k-.62),0.,1.); id=vId+step(.95,k)*.012;' })
  const ico = new THREE.SphereGeometry(1, 18, 12); { const p = ico.attributes.position; for (let i = 0; i < p.count; i++) { const a = V(p.getX(i), p.getY(i), p.getZ(i)), k = 1 + .16 * Math.sin(a.x * 6.1 + 1) * Math.cos(a.y * 5.3) + .07 * Math.sin(a.z * 9.7 + a.y * 4); p.setXYZ(i, a.x * k, a.y * k, a.z * k) } ico.computeVertexNormals() }
  const trees = (g, list) => { const lf = [], tr = []; for (const [x, z, s] of list) { tr.push([x, s * 1.1, z, .28 * s, s * 2.2, .28 * s, '#8c99da']); for (let i = 0; i < 4; i++) lf.push({ p: [x + (r() - .5) * s * 1.7, s * (2.5 + r() * 1.5), z + (r() - .5) * s * 1.5], s: [s * (.85 + r() * .5), s * (.7 + r() * .4), s * (.85 + r() * .5)], r: [r(), r() * 6, 0], c: ['#a9b5ec', '#bcc6f0', '#8f9ce2'][i % 3] }) } boxes(g, any, tr); g.add(instances(ico, leafM, lf)) }
  // ground: grass is a page of little ticks
  const ground = ink({ color: '#f8f6ec', glsl: `float x=abs(vW.x), z=vW.z; float road=step(x,3.4)*step(-30.,z)+step(z,-104.)*step(-231.,z)*max(step(x,2.6),max(step(abs(z+150.),2.6),step(abs(z+190.),2.6))*step(x,30.)); road=min(road,1.);
    if(road>.5){ vec2 g=vec2(vW.x/1.7,z/2.3); g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g); float fw=max(fwidth(g.x),fwidth(g.y)); if(fw<.3){ id=vId+.02+.012*h21(floor(g)); if(h21(floor(g)+4.)>.8) col=vec3(.84,.87,.96); } else id=vId+.02; }
    else { vec2 c=vW.xz*vec2(1.5,1.1); vec2 k=floor(c),f=fract(c)-.5; float h=h21(k); vec2 q=f-vec2(h-.5,h21(k+9.)-.5)*.5; float t=step(abs(abs(q.x)*2.2+q.y*.9),.09)*step(abs(q.y),.2)*step(.35,h); float fw=max(fwidth(c.x),fwidth(c.y)); col=mix(vec3(.93,.94,.95),vec3(.2,.27,.66),t*smoothstep(.4,.12,fw)); if(vn(vW.xz*.12)>.55) col*=vec3(.86,.89,.97); } L=.9;` })
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), ground); gnd.rotation.x = -Math.PI / 2; gnd.position.set(0, 0, -140); scene.add(gnd)

  // ---- the fall: a whole notebook page, and a tear in it
  const page0 = canvasTex(1536, 1024, (g, w, h) => {
    const p = pen(g, 3); p.paper(w, h, 40, 210); p.tx('2022', 520, 330, 250, BL, 'center'); p.sc(290, 170, 480, 170, 11, BL, .35, 3); p.hl(270, 350, 520, 44)
    p.tx('first page', 520, 440, 74, RD); p.arr(690, 470, 760, 560, 9, RD, .2); p.el(768, 640, 150, 110, 9, RD, null, 3); p.tx('fall in here', 768, 860, 66, RD)
    p.box(1040, 150, 170, 80, 5).tx('start', 1125, 205, 46); p.arr(1125, 236, 1125, 300, 5); p.dia(1125, 372, 120, 66, 5).tx('late?', 1125, 386, 40); p.arr(1250, 372, 1350, 372, 5).tx('run', 1420, 386, 50, RD); p.arr(1125, 444, 1125, 520, 5).tx('also run', 1125, 570, 50, RD)
    for (let i = 0; i < 4; i++) p.box(300 + i * 26, 640 + i * 34, 200, 26, 4); p.el(1330, 760, 80, 80, 5); for (let i = 0; i < 6; i++) p.el(1330, 760, 70 - i * 12, 70 - i * 12, 4, BL, null, 1); p.tx('{ }', 1190, 900, 110); p.sc(240, 880, 300, 80, 12, BL, .7, 4)
  })
  const holeU = { value: 0 }
  G.fall.add(pic(page0, 108, 72, 0, 6, 26, { uniforms: { uH: holeU }, defs: 'uniform float uH;', glsl: `vec2 q=vL.xy-vec2(0.,-1.5); float an=atan(q.y,q.x); float rr=length(q*vec2(.8,1.))+(vn(vec2(an*5.,3.))-.5)*uH*.55+(vn(q*1.6)-.5)*.9; if(rr<uH) discard; if(rr<uH+.35+uH*.05&&uH>.01){ col=vec3(1.); id=.77; } L=1.6;` }))
  const rings = []; for (let i = 0; i < 16; i++) rings.push({ p: [-54, -28 + i * 4.6, 26], r: [0, Math.PI / 2, 0], c: '#5262c0' }); G.fall.add(instances(new THREE.TorusGeometry(2.2, .32, 8, 20), any, rings))
  const flap = new THREE.PlaneGeometry(1, 1, 2, 2); { const p = flap.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + (r() - .5) * .5, p.getY(i) + (r() - .5) * .5, (r() - .5) * .3) } flap.computeVertexNormals()
  const news = ink({ side: 2, glsl: 'vec2 q=vUv2*13.; float d=length(fract(q)-.5); vec2 e=abs(vUv2-.5); col=mix(vec3(1.,.95,.82),vTint,step(d,.40)); if(max(e.x,e.y)>.45) col=vec3(1.); L=1.6;' }), SH = []
  for (let i = 0; i < 64; i++) { const a = r() * 6.28, d = 3.2 + r() * 15; SH.push({ a, d, z: 68 - r() * 40, s: .7 + r() * 2.4, w: r() * 6, k: r() - .5 }) }
  const shreds = instances(flap, news, SH.map((s, i) => ({ p: [Math.cos(s.a) * s.d, 7 + Math.sin(s.a) * s.d * .7, s.z], s: [s.s, s.s * .8, 1], r: [s.w, s.w * 2, s.w * 3], c: ['#ff6b52', '#ffcf0a', '#1f8d9c', '#ff2f7e'][i % 4] }))); G.fall.add(shreds)

  // ---- the gate and the front of the building
  {
    const g = G.front, sign = canvasTex(1536, 300, (c, w, h) => { const p = pen(c, 8); p.paper(w, h, 50); p.box(16, 16, w - 32, h - 32, 9); p.hl(90, 60, 900, 120); p.tx('FAST NUCES', 540, 172, 150, BL); p.tx('ISLAMABAD', 1240, 156, 84, RD); p.ln([[1010, 190], [1230, 184], [1470, 192]], 8, RD); p.tx('BS Software Engineering', 540, 254, 62, BL) })
    for (const s of [-1, 1]) add(g, box(1.7, 5.4, 1.7, pale, s * 5.2, 2.7, 0), box(2.1, .35, 2.1, white, s * 5.2, 5.5, 0), box(20, 1.9, .5, white, s * 16, .95, 0), box(20, .2, .8, mid, s * 16, 2, 0))
    add(g, box(12.6, 2.6, .5, white, 0, 6.7, 0), pic(sign, 12.2, 2.38, 0, 6.7, .28)); const bars = []; for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) bars.push([s * (4.4 + i * .06), 1.7, -1.2 - i * .42, .07, 3.1, .07, '#33449f']); for (const y of [.4, 1.8, 3.1]) bars.push([s * 4.65, y, -2.9, .09, .09, 3.7, '#33449f', s * .14]) } boxes(g, any, bars)
    boxes(g, facade, [[-21, 8.5, -61, 28, 17, 78, '#ffffff'], [21, 8.5, -61, 28, 17, 78, '#ffffff'], [-30, 6.5, -9, 18, 13, 27, '#ffffff'], [30, 6.5, -9, 18, 13, 27, '#ffffff']])
    boxes(g, any, [[-4.6, 1.9, -22.4, 5, 3.8, .8, '#fbfaf2'], [4.6, 1.9, -22.4, 5, 3.8, .8, '#fbfaf2'], [0, 4.1, -21, 7, .4, 3.4, '#cdd5f2'], [-3.1, 2, -19.6, .3, 4, .3, '#7f8edb'], [3.1, 2, -19.6, .3, 4, .3, '#7f8edb'], [0, .1, -20.6, 7, .2, 2.4, '#e6eafa']])
    g.add(box(14, 13.4, .8, ink({ color: '#5263c4', glsl: 'vec2 c=vL.xy/vec2(1.4,1.35),f=fract(c); float m=step(f.x,.09)+step(f.y,.09); float h=h21(floor(c)); if(vNl.z>.5){ if(m>.5){ col=vec3(.96); id+=.02; } else col=mix(col,vec3(.8,.84,.97),step(.5,fract(f.x*.5+f.y*.5+h))*.8+.1);} ' }), 0, 10.5, -22.4))
    const clock = canvasTex(512, 512, (c, w) => { const p = pen(c, 4); p.el(256, 256, 236, 236, 12, BL, PP, 3); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.ln([[256 + Math.cos(a) * 196, 256 + Math.sin(a) * 196], [256 + Math.cos(a) * 224, 256 + Math.sin(a) * 224]], 10) } p.ln([[256, 256], [150, 210]], 18); p.ln([[256, 256], [262, 80]], 12); p.ln([[230, 300], [256, 256], [330, 150]], 6, RD); p.el(256, 256, 14, 14, 8, BL, BL); p.el(200, 150, 0, 0) }); g.add(pic(clock, 4.4, 4.4, 0, 9.2, -21.85))
    trees(g, [[-7.5, -5, 1.5], [7.8, -4, 1.4], [-8.5, -13, 1.7], [8.8, -13.5, 1.8], [-12, 5, 1.6], [12, 6, 1.5], [-15, -8, 1.9], [15, -9, 1.7]])
    const hedge = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) hedge.push({ p: [s * 4.7, .45, -3 - i * 1.7], s: [.75, .6, 1], r: [0, i, 0], c: '#9fabe8' }); g.add(instances(ico, leafM, hedge))
    crowd(g, [['wave', -3.1, 0, -2.6, 1.9], ['back', 2.3, 0, -9.5, 1.85], ['back', 3.2, 0, -10, 1.75, -1], ['run', -1.9, 0, -13.5, 1.85, 1], ['run', 1.9, 0, -17.5, 1.8, -1], ['wave', 6.2, 0, -7, 1.8, -1], ['back', -6, 0, -10, 1.8], ['wave', -9, 0, -15, 1.8]])
    for (const [x, z, t, c, ry] of [[-4.9, 1.05, '2022', '#ffee5a', 0], [5.2, 1.05, 'day 1', '#ffa9cb', 0]]) { const m = pic(canvasTex(256, 256, (k, w) => { const p = pen(k, 6); k.fillStyle = c; k.fillRect(0, 0, w, w); k.fillStyle = 'rgba(0,0,0,.08)'; k.fillRect(0, 0, w, 34); p.tx(t, 128, 158, t.length > 4 ? 84 : 100) }), 1.35, 1.35, x, 3.2, z - .16); m.rotation.z = .08 * Math.sign(x); g.add(m) }
  }
  const late = shout('LATE!', 3.4, { c: RD, seed: 5 }), bell = shout('BRRRING', 2.1, { seed: 9 }); late.position.set(3.9, 5.6, -13); bell.position.set(-5, 10.6, -19); scene.add(late, bell)

  // ---- the stairwell
  {
    const g = G.stair, st = []; for (let i = 0; i < 14; i++) for (const [z0, y0] of [[-27, 0], [-37, 4.2]]) st.push([0, y0 + (i + 1) * .15, z0 - (i + .5) * .571, 5, (i + 1) * .3, .571, i % 2 ? '#f6f5ee' : '#dfe5f7'])
    st.push([0, 2.1, -36, 5, 4.2, 2, '#eef0f8'], [0, -.1, -24.5, 10, .2, 5, '#eef0f8'])
    boxes(g, any, st); const wl = ink({ color: '#f7f5ea', glsl: 'if(abs(vNl.x)>.5){ float hy=vW.y-clamp((-vW.z-27.)*.525,0.,4.2)-clamp((-vW.z-37.)*.525,0.,4.2); if(hy<1.25){ col=vec3(.60,.67,.93); id+=.02; } if(hy>1.25&&hy<1.36){ col=vec3(.99,.91,.22); id+=.04; } vec2 w=vec2(mod(-vW.z,5.)-2.5,hy-3.6); if(max(abs(w.x)-1.,abs(w.y)-1.1)<0.){ col=vec3(.99); id+=.06; if(min(abs(w.x),abs(w.y))<.06){ col=vec3(.3,.38,.75);} } } L=max(L,.5);' })
    add(g, box(.4, 17, 24, wl, -3.6, 8.4, -34), box(.4, 17, 24, wl, 3.6, 8.4, -34), box(8, .3, 24, pale, 0, 14.4, -34))
    const rl = []; for (const x of [-2.45, 2.45]) { for (const [z0, y0] of [[-27, 0], [-37, 4.2]]) { rl.push([x, y0 + 2.1 + .95, z0 - 4, .09, .09, 9.05, '#33449f', 0, 0, .4836]); for (let i = 0; i < 14; i++) rl.push([x, y0 + i * .3 + .75, z0 - i * .571 - .3, .045, .95, .045, '#5262c0']) } rl.push([x, 5.15, -36, .09, .09, 2.1, '#33449f']) } boxes(g, any, rl)
    // flights that go nowhere, crossing overhead
    const ov = []; for (const [y, z, d] of [[7.4, -33, 1], [9.6, -38.5, -1], [12, -42, 1]]) for (let i = 0; i < 12; i++) ov.push([(i - 5.5) * .6, y + d * (i - 5.5) * .27, z, .62, .32, 1.5, i % 2 ? '#c9d1f1' : '#aab5e8']); boxes(g, any, ov)
    crowd(g, [['run', -1.5, 1.8, -31, 1.8, -1], ['wave', -1.6, 4.2, -36, 1.75], ['back', -1.5, 6.3, -41.5, 1.75], ['run', 0, 7.7, -33.6, 1.5], ['back', 1.2, 9.5, -39.1, 1.5]])
    const up = canvasTex(512, 256, (c, w, h) => { const p = pen(c, 9); p.paper(w, h, 40); p.box(10, 10, w - 20, h - 20, 7); p.tx('up', 170, 165, 130, RD); p.arr(300, 200, 420, 60, 14, RD) }); g.add(pic(up, 1.7, .85, 0, 3.9, -26.9))
  }
  const Y1 = 8.4
  const ceil = ink({ color: '#fbfaf2', glsl: 'vec2 g=vW.xz/1.4,f=fract(g); if(max(fwidth(g.x),fwidth(g.y))<.4) id=vId+.012*mod(floor(g.x)+floor(g.y),2.); if(mod(floor(g.x),4.)<1.&&mod(floor(g.y),3.)<1.) { col=vec3(1.,.95,.55); id=vId+.04; } L=.58;' })
  const floorM = ink({ color: '#f7f5ea', glsl: 'if(vNl.y>.5){ vec2 g=vW.xz/1.15,f=floor(g); float k=mod(f.x+f.y,2.); float fw=max(fwidth(g.x),fwidth(g.y)); col=mix(col,mix(vec3(.96),vec3(.70,.76,.95),k),smoothstep(.6,.2,fw)); if(fw<.35) id=vId+.02*k; L=.9; }' })
  // ---- the classroom
  {
    const g = G.room; add(g, box(14, .3, 19.4, floorM, 0, Y1 - .15, -54.6), box(14, .3, 19, ceil, 0, Y1 + 4.15, -54.5))
    const wd = ink({ color: '#fbfaf2', glsl: 'if(vNl.x>.5||vNl.x<-.5){ vec2 w=vec2(mod(-vW.z+1.,4.5)-2.25,vW.y-10.6); if(max(abs(w.x)-1.6,abs(w.y)-1.05)<0.){ float f=min(min(abs(w.x),abs(w.y)),9.); id+=.03; col=vec3(.985); float hz=.25*sin(vW.z*.9)-.25; if(w.y<hz) col=vec3(.70,.76,.94); if(f<.05){ col=vec3(.25,.33,.7); id+=.02; } } if(vW.y<9.2) { col=vec3(.80,.85,.97); id+=.05; } } L=max(L,.52);' })
    add(g, box(.3, 4.4, 19.4, wd, -7, Y1 + 2.1, -54.6), box(.3, 4.4, 19.4, wd, 7, Y1 + 2.1, -54.6))
    boxes(g, any, [[-2.4, Y1 + 2.1, -64, 9.2, 4.2, .3, '#fbfaf2'], [5.7, Y1 + 2.1, -64, 2.6, 4.2, .3, '#fbfaf2'], [3.3, Y1 + 3.45, -64, 2.3, 1.5, .3, '#fbfaf2'], [2.15, Y1 + 1.35, -63.8, .14, 2.7, .3, '#33449f'], [4.45, Y1 + 1.35, -63.8, .14, 2.7, .3, '#33449f'], [3.3, Y1 + 2.72, -63.8, 2.4, .14, .3, '#33449f'], [-3, Y1 + .55, -62, 2.2, 1.1, .7, '#c3cbee']])
    const wb = canvasTex(1600, 640, (c, w, h) => { const p = pen(c, 12); c.fillStyle = '#fffefa'; c.fillRect(0, 0, w, h); p.box(12, 12, w - 24, h - 24, 12); p.hl(560, 40, 480, 66); p.tx('think in boxes', 800, 96, 66)
      p.box(90, 150, 230, 100, 7).tx('user', 205, 218, 60); p.arr(330, 200, 480, 200, 7); p.dia(610, 205, 125, 82, 7).tx('ok?', 610, 224, 56); p.arr(740, 205, 900, 205, 7).tx('yes', 815, 186, 44, RD); p.box(910, 150, 250, 104, 7).tx('build', 1035, 220, 60); p.arr(1165, 205, 1290, 205, 7); p.el(1420, 205, 118, 66, 7).tx('ship', 1420, 224, 58)
      p.arr(610, 292, 610, 400, 7).tx('no', 660, 356, 46, RD); p.box(480, 410, 270, 100, 7).tx('try again', 615, 478, 54); p.arr(475, 462, 206, 262, 7, BL, -.18); p.arr(1035, 262, 760, 462, 7, RD, .14).tx('bug!', 950, 420, 70, RD); for (let i = 0; i < 4; i++) p.ln([[1200, 370 + i * 44], [1300 + p.r() * 210, 370 + i * 44]], 6); p.el(1370, 432, 210, 112, 8, RD, null, 2); p.sc(90, 440, 210, 130, 13, BL, .5, 4) })
    g.add(pic(wb, 8.3, 3.05, -2.6, Y1 + 2.35, -63.8))
    const code = canvasTex(512, 340, (c, w, h) => { const p = pen(c, 2); c.fillStyle = '#26369a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = 30 + [0, 1, 2, 2, 1, 2, 2, 1, 0][i] * 44; p.ln([[x, 34 + i * 34], [x + 60 + p.r() * 90, 34 + i * 34]], 11, i === 4 ? '#ff8a92' : '#fbf9ef', 1, 1); if (i % 3) p.ln([[x + 190, 34 + i * 34], [x + 230 + p.r() * 70, 34 + i * 34]], 11, YL, 1, 1) } })
    const dk = [], legs = [], lap = [], ppl = [], scr = []; let i = 0
    for (const [z, xs] of [[-49.5, [-4.6, -1.5, 1.5, 4.6]], [-53.5, [-4.6, -1.5, 1.5, 4.6]], [-58, [-4.6, -1.7, 5.6]]]) for (const x of xs) {
      dk.push([x, Y1 + .78, z, 2.75, .09, 1.05, '#e4e9f9']); for (const a of [-1.2, 1.2]) legs.push([x + a, Y1 + .38, z, .08, .76, .85, '#5262c0'])
      for (const o of (Math.abs(x) < 2 && z > -55 ? [-.9 * Math.sign(x) * -1] : [-.65, .65])) { lap.push([x + o, Y1 + .84, z + .1, .56, .04, .4, '#7f8edb']); scr.push([x + o, Y1 + 1.03, z - .13]); ppl.push([['type', 'type2', 'gasp', 'sleep', 'type2', 'gasp', 'type'][i++ % 7], x + o, Y1 - .02, z + .85 - (z < -57 ? 1.4 : 0), 1.95, i % 2 ? 1 : -1]) }
    }
    const stuff = []; for (const [x, , z] of dk) for (let j = 0; j < 4; j++) { const a = x - 1.05 + j * .66 + (r() - .5) * .2, k = (r() * 4) | 0; stuff.push([a, Y1 + .845, z + .28 + r() * .12, k === 3 ? .1 : .3, k === 3 ? .16 : .035 + r() * .05, k === 3 ? .1 : .4, ['#fdfcf6', '#ffee5a', '#ffb7d3', '#d0202e'][k], (r() - .5) * .8]) } boxes(g, any, stuff)
    boxes(g, any, dk); boxes(g, any, legs); boxes(g, any, lap); g.add(instances(new THREE.PlaneGeometry(.56, .37), ink({ pat: 4, map: code, side: 2, glsl: DR }), scr.map(p => ({ p, r: [-.2, 0, 0] })))); crowd(g, [...ppl.filter(p => Math.abs(p[1]) > 1.2 || p[3] < -57), ['teach', .5, Y1, -63, 1.95]])
    const fly = []; for (let k = 0; k < 26; k++) fly.push({ p: [(r() - .5) * 11, Y1 + 1.1 + r() * 2.5, -48 - r() * 12], s: [.32, .42, 1], r: [r() * 3, r() * 3, r() * 3], c: k % 6 ? '#fdfcf6' : ['#ffee5a', '#ffa9cb'][k % 2] }); g.add(instances(flap, ink({ side: 2, glsl: 'if(fract(vUv2.y*8.)<.16) col*=vec3(.6,.75,.98);' }), fly))
  }
  // ---- the corridor
  const plank = new THREE.Group()
  {
    const g = G.hallway, X = 3.3; const cw = ink({ color: '#fbfaf2', glsl: 'if(abs(vNl.x)>.5){ float z=mod(-vW.z,6.), y=vW.y-8.4; if(z<1.5&&y<2.35){ id+=.03; col=vec3(.62,.69,.94); if(abs(z-.75)<.28&&y>1.35&&y<2.) { col=vec3(.99); id+=.01; } if(length(vec2(z-1.3,y-1.05))<.07) { col=vec3(.1); id+=.02; } } else { if(y<1.) { col=vec3(.86,.89,.98); id+=.05; } if(y>1.&&y<1.12){ col=vec3(.99,.91,.22); id+=.06; } } } L=max(L,.52);' })
    add(g, box(4.4, .3, 36, floorM, X, Y1 - .15, -82), box(.3, 3.6, 36, cw, X - 2.2, Y1 + 1.7, -82), box(.3, 3.6, 36, cw, X + 2.2, Y1 + 1.7, -82), box(4.4, .3, 36, ceil, X, Y1 + 3.55, -82))
    const l = []; boxes(g, ink({ glsl: 'L=1.;' }), Array.from({ length: 6 }, (_, i) => [X, Y1 + 3.37, -67 - i * 6, 1.5, .08, 2.2, '#fff27a'])); l.push([X, Y1 + .4, -100, 4.4, .9, .35, '#fbfaf2'], [X, Y1 + 3.3, -100, 4.4, .6, .35, '#fbfaf2'], [X - 1.9, Y1 + 1.8, -100, .6, 2.8, .35, '#fbfaf2'], [X + 1.9, Y1 + 1.8, -100, .6, 2.8, .35, '#fbfaf2'], [X, Y1 + .88, -99.8, 3.4, .1, .5, '#33449f'], [X, Y1 + 3, -99.8, 3.4, .1, .4, '#33449f'], [X - 1.62, Y1 + 1.9, -99.8, .1, 2.1, .4, '#33449f'], [X + 1.62, Y1 + 1.9, -99.8, .1, 2.1, .4, '#33449f']); boxes(g, any, l)
    const note = (t, c, s) => canvasTex(300, 380, (k, w, h) => { const p = pen(k, s); p.paper(w, h, 34, 40, c); p.tx(t[0], 160, 130, 70, RD); p.tx(t[1], 160, 210, 50); p.sc(60, 250, 190, 90, 12, BL, .6, 4) })
    ;[[note(['quiz', 'today?'], '#fbf9ef', 3), -68, -1], [note(['lost', 'my sleep'], '#ffee5a', 4), -71.4, 1], [note(['tea', 'at five'], '#ffb7d3', 5), -76.2, -1], [note(['group', 'work'], '#fbf9ef', 6), -83.6, 1], [note(['do not', 'run'], '#ffee5a', 7), -88.2, -1]].forEach(([t, z, s]) => { const m = pic(t, .95, 1.2, X + s * 2.03, Y1 + 1.95, z); m.rotation.y = -s * Math.PI / 2; g.add(m) })
    const slip = canvasTex(256, 360, (k, w, h) => { const p = pen(k, 5); k.fillStyle = YL; k.beginPath(); k.moveTo(60, 10); k.lineTo(196, 10); k.lineTo(246, 350); k.lineTo(10, 350); k.fill(); p.ln([[60, 10], [196, 10], [246, 350], [10, 350], [60, 10]], 9); p.el(150, 96, 20, 20, 8); p.ln([[140, 118], [110, 190], [190, 210]], 14); p.ln([[110, 190], [60, 250]], 14); p.ln([[132, 140], [190, 120]], 11); p.ln([[60, 290], [110, 276], [150, 296], [210, 280]], 9) }); const sl = pic(slip, .62, .88, X - 1.2, Y1 + .44, -73.5); sl.rotation.x = -.12; g.add(sl)
    const hb = canvasTex(1024, 256, (k, w, h) => { const p = pen(k, 5); k.fillStyle = '#fffefa'; k.fillRect(0, 0, w, h); p.box(10, 10, w - 20, h - 20, 12); p.tx('GET DOWN', 512, 172, 150, RD); p.hl(170, 180, 690, 30) })
    add(plank, box(3.5, .92, .12, white, 0, 0, 0), pic(hb, 3.4, .85, 0, 0, .07)); plank.position.set(X, Y1 + 1.66, -81); g.add(plank); crowd(g, [['carry', X - 1.5, Y1, -81.3, 1.9], ['carry', X + 1.5, Y1, -81.3, 1.9, -1], ['back', X + 1.3, Y1, -92, 1.8], ['wave', X - 1.4, Y1, -95, 1.8]])
    const dust = []; for (let i = 0; i < 14; i++) dust.push([X + (r() - .5) * 2.4, Y1 + .02, -76 - i * 1.4, .05 + r() * .05, .01, 1.2 + r() * 2, i % 5 ? '#33449f' : RD]); boxes(g, any, dust)
  }
  const skid = shout('SKRRRRT', 1.0, { seed: 4 }); skid.position.set(3.6, Y1 + 2.45, -88); scene.add(skid)

  // ---- the quad, from a paper plane
  const plane = new THREE.Group(); {
    const g = G.quad; boxes(g, facade, [[-36, 9, -165, 24, 18, 110, '#ffffff'], [36, 9, -165, 24, 18, 110, '#ffffff'], [-30, 6, -112, 20, 12, 16, '#ffffff'], [31, 7, -114, 20, 14, 14, '#ffffff'], [-26, 11.5, -146, 6, 23, 16, '#ffffff'], [27, 12.5, -178, 6, 25, 18, '#ffffff']])
    const tl = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; tl.push([s * (6 + r() * 13), -114 - i * 4.3 + r() * 2, 1 + r() * .8]) } trees(g, tl)
    const ppl = []; for (let i = 0; i < 26; i++) ppl.push([['back', 'run', 'wave'][i % 3], (r() - .5) * 20, 0, -118 - i * 4, 1.9, i % 2 ? 1 : -1]); const q = crowd(g, ppl); q.rotation.x = 0
    boxes(g, any, Array.from({ length: 12 }, (_, i) => [(i % 2 ? 1 : -1) * 4.2, .45, -120 - i * 8.6, .6, .12, 2.2, '#aab5e8']))
    // the plane itself: a sheet of ruled paper with folds
    const L = 5.4, N = [0, 0, -L * .62], T0 = [0, 0, L * .38], K = [0, -.85, L * .38], tri = [], uv = []; const f = (...p) => p.forEach(q => { tri.push(...q); uv.push(q[0], q[2]) })
    for (const s of [-1, 1]) { const a = [s * .16, .02, L * .38], w = [s * 2.15, .3, L * .38], m = [s * 1.0, .17, L * .38 - .02]; f(N, a, m); f(N, m, w); f(N, K, a) } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pg.computeVertexNormals()
    plane.add(new THREE.Mesh(pg, ink({ color: '#fdfcf4', side: 2, glsl: 'float l=fract(vL.x*4.5); L=mix(.62,.95,step(abs(vL.x),1.02)); if(vL.y<-.02&&abs(vL.x)<.17) L=.3; if(l<.07) col=vec3(.62,.76,.98); if(abs(vL.x-.62)<.012) col=vec3(.95,.5,.55); if(abs(abs(vL.x)-.16-.0)<.012) { col=vec3(.3,.4,.8);} ' })))
    const scr = pic(canvasTex(512, 256, (k, w, h) => { const p = pen(k, 5); p.tx('one way', 256, 100, 84); p.tx('ticket', 256, 190, 84, RD) }), .6, .3, -.42, .13, -1.05); scr.rotation.x = -Math.PI / 2; scr.rotation.z = .0; plane.add(scr); scene.add(plane)
  }
  // years go by as pages. Each one bends as it turns.
  const YR = [['2023', -134, (p, g) => {
    p.box(1040, 170, 200, 90, 7).tx('idea', 1140, 232, 60); p.arr(1140, 268, 1140, 340, 7); p.box(1040, 350, 200, 90, 7).tx('code', 1140, 412, 60); p.arr(1140, 448, 1140, 520, 7); p.dia(1140, 610, 140, 82, 7).tx('works?', 1140, 626, 52); p.arr(1000, 610, 900, 400, 7, BL, .2).tx('no', 880, 530, 56, RD); p.arr(1280, 610, 1390, 610, 7).tx('hm', 1440, 632, 60, RD)
    p.tx('learning to think slowly', 540, 610, 62); p.hl(220, 566, 640, 58); for (let i = 0; i < 3; i++) p.box(300 + i * 150, 690 - i * 44, 130, 200 + i * 44, 6); p.sc(300, 700, 130, 180, 10); p.sc(600, 610, 130, 280, 12) }],
  ['2024', -162, (p, g) => {
    for (const [x, c, s] of [[1000, '#ffee5a', 'mine'], [1210, '#ffb7d3', 'yours'], [1105, '#bdeecb', 'ours?']]) { const y = s === 'ours?' ? 480 : 230; g.fillStyle = c; g.fillRect(x, y, 200, 200); p.ln([[x, y + 200], [x + 200, y + 200], [x + 200, y]], 5); p.tx(s, x + 100, y + 122, 64) }
    p.tx('group work. so many opinions.', 560, 610, 58); p.hl(180, 566, 760, 58, '#ffb7d3'); for (let i = 0; i < 4; i++) { p.el(300 + i * 150, 730, 44, 48, 7); p.ln([[250 + i * 150, 860], [300 + i * 150, 782], [350 + i * 150, 860]], 7); p.box(262 + i * 150, 830, 90, 56, 6, BL, PP) } p.arr(850, 740, 1080, 600, 7, RD, .15) }],
  ['2025', -190, (p, g) => {
    p.sc(960, 130, 470, 640, 9, BL, .9, 5); p.sc(960, 130, 470, 640, 11, BL, .8, 5, -.4); g.fillStyle = '#fff27a'; g.beginPath(); g.arc(1300, 260, 60, 0, 7); g.fill(); g.fillRect(1060, 470, 130, 150); p.box(1060, 470, 130, 150, 7); p.ln([[1125, 470], [1125, 620]], 6); p.ln([[1060, 545], [1190, 545]], 6); g.fillStyle = PP; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(980 + p.r() * 430, 150 + p.r() * 260, 5, 0, 7); g.fill() } p.box(960, 130, 470, 640, 8)
    p.tx('one light still on', 540, 610, 66); p.hl(230, 566, 620, 58); p.box(330, 730, 150, 120, 7); p.el(495, 790, 36, 34, 7); for (let i = 0; i < 3; i++) p.ln([[360 + i * 42, 710], [350 + i * 42, 686], [368 + i * 42, 660]], 6); p.tx('cup no. 3', 690, 810, 58, RD) }]]
  const pages = YR.map(([y, z, fn], i) => {
    const tex = canvasTex(1536, 1024, (g, w, h) => { const p = pen(g, 21 + i); p.paper(w, h, 44, 170); p.tx(y, 545, 470, 330, BL); p.sc(230, 230, 640, 250, 12, BL, .42, 4); p.sc(230, 350, 640, 140, 14, BL, .4, 4, -.5); p.ln([[230, 512], [540, 500], [880, 516]], 12, RD); fn(p, g); g.fillStyle = '#3a3550'; for (const k of [.2, .5, .8]) { g.beginPath(); g.arc(80, h * k, 26, 0, 7); g.fill() } p.box(6, 6, w - 12, h - 12, 7) })
    const m = pic(tex, 30, 20, -15, 16, z); m.geometry.dispose(); m.geometry = new THREE.PlaneGeometry(30, 20, 18, 1); m.frustumCulled = false; G.quad.add(m); return m
  })
  const turnPage = (m, th, bend) => { const p = m.geometry.attributes.position, n = 18, d = 30 / n; let x = 0, z = 0; for (let i = 0; i <= n; i++) { for (const k of [i, i + n + 1]) { p.setX(k, x); p.setZ(k, z) } const a = th - bend * (i / n); x += Math.cos(a) * d; z -= Math.sin(a) * d } p.needsUpdate = true }
  const fwip = [['FWIP', -124], ['FWAP', -152], ['FWOOP', -181]].map(([t, z], i) => { const s = shout(t, 3.2, { seed: 5 + i, c: i === 1 ? RD : BL }); s.position.set(i % 2 ? -8.5 : 8.5, 21, z); scene.add(s); return s })

  // ---- the exam hall
  const PC = [[1.35, -246, .679], [-1.35, -253, .694], [1.35, -260, .709], [-1.35, -267, .723]], pencils = []
  {
    const g = G.exam; const paperT = canvasTex(1024, 2048, (k, w, h) => { const p = pen(k, 8); p.paper(w, h, 52, 110); p.tx('EXAM', 512, 210, 170, BL); p.hl(300, 220, 430, 34); p.tx('no talking. no tumbling.', 512, 300, 50, RD); let y = 400; for (let q = 1; q < 13; q++) { p.tx(q + '.', 190, y + 22, 62); for (let i = 0; i < 4; i++) p.el(330 + i * 150, y, 40, 40, 6); p.sc(330 + (q * 7 % 4) * 150 - 32, y - 32, 64, 64, 6, BL, .95, 6); y += 130 } })
    const fl = pic(paperT, 27, 54, 0, .04, -259); fl.rotation.x = -Math.PI / 2; g.add(fl)
    const ew = ink({ color: '#fbfaf2', glsl: 'if(abs(vNl.x)>.5||abs(vNl.z)>.5){ float t=abs(vNl.x)>.5?vW.z:vW.x; float z=mod(t,5.)-2.5; float y=vW.y; if(abs(z)<.9&&y>2.2&&y<10.+sqrt(max(0.,.81-z*z))){ id+=.03; col=vec3(.985); if(abs(z)<.05||fract(y/1.3)<.06) col=vec3(.25,.33,.7); } if(abs(z)>2.2) { col=vec3(.80,.85,.97); id+=.05; } if(y<1.3){ col=vec3(.66,.72,.93); id+=.07; } } L=max(L,.5);' })
    add(g, box(.5, 13, 54, ew, -13.5, 6.5, -259), box(.5, 13, 54, ew, 13.5, 6.5, -259)); boxes(g, any, [[0, 12.2, -233, 27.5, 1.6, .7, '#fbfaf2'], [-12.8, 6, -233, 1.4, 12, .9, '#d5dcf4'], [12.8, 6, -233, 1.4, 12, .9, '#d5dcf4'], ...[-242, -252, -262, -272].map(z => [0, 12.7, z, 27, .5, .5, '#8f9ce2'])])
    const dk = [], ppl = [], sh = []; let i = 0; for (let z = -240; z > -276; z -= 4.4) for (const x of [-10.4, -7.4, -4.5, 4.5, 7.4, 10.4]) { dk.push([x, .78, z, 1.5, .08, .8, '#e4e9f9'], [x - .65, .38, z, .07, .76, .7, '#5262c0'], [x + .65, .38, z, .07, .76, .7, '#5262c0']); sh.push([x, .84, z + .05, .4, .02, .5, '#fdfcf6']); ppl.push([['write', 'worry', 'write', 'sleep', 'worry'][(i++ * 3) % 5], x, .02, z - .55, 1.98, i % 2 ? 1 : -1]) } boxes(g, any, dk); boxes(g, any, sh); crowd(g, ppl)
    const hex = (a, b, l, m, y, n = 6) => cyl(a, b, l, m, 0, y, 0, n), pw = ink({ color: YL, glsl: 'L=mix(.35,1.,step(.0,vNl.x*.6+vNl.z)); ' }), nib = M('#1b2a86'), wd = M('#ffe0ae')
    for (const [x, z] of PC) { const p = new THREE.Group(); add(p, hex(.24, .02, .55, nib, .27, 12), hex(.95, .24, 1.7, wd, 1.4, 12), hex(.95, .95, 12, pw, 8.2), hex(1, 1, .9, mid, 14.6, 16), hex(.92, .92, 1.1, pink, 15.6, 16)); p.position.set(x, 0, z); p.scale.set(.72, .9, .72); g.add(p); pencils.push(p) }
    // the shadow each pencil throws before it lands
    pencils.shade = instances(new THREE.CylinderGeometry(1, 1, .02, 20), dark, PC.map(([x, z]) => ({ p: [x, .07, z] }))); g.add(pencils.shade)
    // the desk with my name on it
    boxes(g, any, [[0, .86, -279, 1.9, .08, 1.15, '#9fabe8'], [-.85, .43, -279, .08, .86, 1, '#5262c0'], [.85, .43, -279, .08, .86, 1, '#5262c0']])
  }
  const wr = { value: 0 }, tk = { value: 0 }, rows = ['Name: Huzaifa Imran', 'BS Software Engineering', 'FAST NUCES, Islamabad']
  const sheetT = canvasTex(1024, 1024, (g, w, h) => { const p = pen(g, 14); p.paper(w, h, 60, 90); p.tx('answer sheet', 540, 120, 74, RD); rows.forEach((s, i) => p.tx(s, 130, 300 + i * 150, i ? 72 : 84, BL, 'left')); p.box(8, 8, w - 16, h - 16, 6) })
  const tickT = canvasTex(256, 256, g => { const p = pen(g, 3); p.ln([[40, 140], [100, 210], [220, 40]], 26, RD, 3, 3) })
  const sheet = pic(sheetT, .86, .86, 0, .915, -278.98, { uniforms: { uW: wr }, defs: 'uniform float uW;', glsl: `float rw=floor((1.-vUv2.y-.19)/.1465); float x=(vUv2.x-.12)/.86; if(rw>=0.&&rw<3.&&vUv2.x>.1&&rw+x>uW) { col=vec3(.984,.976,.937); if(abs(fract((1.-vUv2.y-.0938)/.0586)-.02)<.025) col=vec3(.63,.76,.95); } L=1.6;` }); sheet.rotation.x = -Math.PI / 2; G.exam.add(sheet)
  const tickM = pic(tickT, .3, .3, .24, .925, -278.72); tickM.rotation.x = -Math.PI / 2; G.exam.add(tickM)
  const toks = PC.map(([x, z], i) => { const s = shout(['TOK!', 'TOK!', 'TOK!', 'TOKKK!'][i], 1.9, { c: i % 2 ? BL : RD, seed: 3 + i }); s.position.set(x * 2.5, 3.6, z - .8); scene.add(s); return s })

  // ---- the tower of books
  const TOP = 30, FACE = -288, ledge = []
  {
    const g = G.tower, bk = [], pgs = [], spine = ['LOOPS', 'BUGS', 'MORE BUGS', 'TEA', 'WHY?', 'BOXES', 'ARROWS', 'SLEEP (blank)', 'TRY AGAIN', 'AND AGAIN', 'LISTS', 'LISTS OF LISTS']
    const atlas = canvasTex(1024, 1536, (k, w, h) => spine.forEach((s, i) => { const p = pen(k, 30 + i), y = i * 128, c = [PP, YL, PP, '#ffb7d3', PP, '#c9d2f4'][i % 6]; k.fillStyle = c; k.fillRect(0, y, w, 128); if (i % 6 === 5 || i % 6 === 2) p.sc(0, y, w, 128, 16, BL, .45, 4); p.box(24, y + 12, w - 48, 104, 6); k.fillStyle = c; k.fillRect(230, y + 20, w - 460, 88); p.tx(s, w / 2, y + 98, 92, i % 3 === 1 ? RD : BL); p.ln([[90, y + 10], [90, y + 118]], 9); p.ln([[w - 90, y + 10], [w - 90, y + 118]], 9) }))
    let y = 0, i = 0; while (y < TOP - .1) { const h = Math.min(1 + ((i * 7) % 4) * .16, TOP - y), w = 7 + ((i * 5) % 7) * .42, d = 5 + ((i * 3) % 4) * .35; const z = FACE - d / 2 + ((i * 11) % 5) * .09, ry = ((i * 13) % 7 - 3) * .022; bk.push({ p: [((i * 9) % 5 - 2) * .16, y + h / 2, z], s: [w, h - .03, d], r: [0, ry, 0], c: new THREE.Color(i % 12, 0, 0) }); ledge.push(y + h); y += h; i++ }
    g.add(instances(BOX, ink({ map: atlas, glsl: `float k=floor(vTint.x+.5); if(vNl.z>.5){ col=texture(uMap,vec2(vUv2.x,1.-(k+1.-vUv2.y)/12.)).rgb; L=1.6; } else if(abs(vNl.x)>.5){ col=vec3(.97); float v=fract(vL.y*9.); if(v<.18) col=vec3(.55,.62,.9); L=.45; } else { col=vec3(.86,.89,.98); }` }), bk))
    // other towers, other people climbing
    const o = [], cl = [], gr = []; for (const [x, z, n] of [[-15, -300, 22], [16, -304, 25], [-26, -322, 30], [27, -326, 24], [-11, -338, 20], [13, -342, 27], [-38, -300, 17], [38, -302, 19]]) { let yy = 0; for (let k = 0; k < n; k++) { const h = .9 + r() * .5; o.push([x + (r() - .5) * .8, yy + h / 2, z, 5 + r() * 2.4, h, 4.5, ['#fbfaf2', '#c9d2f4', '#fff08a', '#fbfaf2', '#8f9ce2', '#ffc2d8'][(r() * 6) | 0], (r() - .5) * .2]); yy += h } gr.push(['grad', x - .9, yy, z + 1.4, 2.1], ['grad', x + 1, yy, z + 1.2, 2, -1]); cl.push(['climb', x + .6, yy * .55, z + 2.6, 1.9], ['climb', x - 1.4, yy * .3, z + 2.6, 1.9, -1]) } boxes(g, any, o); crowd(g, [...cl, ...gr])
    const fc = [['start', 3.2, 0, 0], ['stuck?', 7, -1.75, 1], ['more tea', 10.6, 1.7, 0], ['works?', 14.2, -1.6, 1], ['no', 17.6, 1.9, 0], ['now?', 21, -1.7, 1], ['nearly', 24.4, 1.6, 0], ['yes!', 27.6, 0, 1]]; let pv = null; const ar = []
    for (const [t, yy, x, d] of fc) { const m = box(d ? 1.25 : 2, d ? 1.25 : .85, .35, d ? yel : white, x, yy, FACE + .35); if (d) m.rotation.z = Math.PI / 4; g.add(m); const q = pic(canvasTex(384, 160, k => { const p = pen(k, 9); p.tx(t, 192, 112, t.length > 6 ? 80 : 96, d ? RD : BL) }), 2.1, .88, x, yy, FACE + .56); g.add(q); if (pv) { const a = V(pv[0], pv[1] + .7, 0), b = V(x, yy - .75, 0), l = a.distanceTo(b); ar.push([(a.x + b.x) / 2, (a.y + b.y) / 2, FACE + .4, .11, l, .11, RD, 0, -Math.atan2(b.x - a.x, b.y - a.y)]); for (const s of [-1, 1]) ar.push([b.x - s * .16, b.y - .16, FACE + .4, .11, .5, .11, RD, 0, -Math.atan2(b.x - a.x, b.y - a.y) - s * .65]) } pv = [x, yy] } boxes(g, any, ar)
  }
  // ---- the top, the caps, the last page
  const lastC = [], NP = 40, lp = new THREE.PlaneGeometry(26, 1, 1, NP)
  { let y = 0, z = -293.2, a = 0; const p = lp.attributes.position, d = 58 / NP, uv = lp.attributes.uv; for (let i = 0; i <= NP; i++) { for (const k of [0, 1]) { p.setXYZ(i * 2 + k, (k - .5) * 26, y, z); uv.setXY(i * 2 + k, k * 26, i * d) } if (i > 19) a = Math.min(1.75, a + .125); y += Math.sin(a) * d; z -= Math.cos(a) * d } lp.computeVertexNormals() }
  const lpm = new THREE.Mesh(lp, ink({ color: '#fbfaf0', side: 2, glsl: 'float l=mod(vUv2.y,1.5); L=max(L,.8); if(l<.07) { col=vec3(.5,.68,.97); } if(abs(vUv2.x-5.)<.06) col=vec3(.95,.35,.42); for(int i=0;i<5;i++){ if(length(vUv2-vec2(2.4,4.+float(i)*10.))<.8){ col=vec3(.16,.2,.5); id+=.03; } } if(vUv2.x<.25||vUv2.x>25.75) col=vec3(.75,.8,.95);' })); lpm.position.y = TOP + .06; G.top.add(lpm)
  const lpT = canvasTex(1024, 760, (g, w, h) => { const p = pen(g, 6); p.hl(110, 250, 800, 110); p.tx('2026', 512, 370, 400, BL); p.sc(130, 90, 770, 290, 15, BL, .4, 5); p.ln([[120, 420], [500, 404], [900, 426]], 16, RD); p.tx('last page', 512, 560, 130, BL); p.tx('turn over', 470, 690, 104, RD); p.arr(720, 670, 880, 700, 12, RD, -.3) }); const lpW = pic(lpT, 19, 14.1, .7, TOP + 11.5, -329.1, { raw: 1 }); lpW.rotation.x = .16; G.top.add(lpW)
  { const g = G.top, p = []; for (const [x, z, k] of [[-5.4, -297, 1], [5.6, -298.5, -1], [-6.4, -302, 1], [6.8, -304, -1], [-7.4, -308, 1], [8, -310, -1]]) p.push(['grad', x, TOP + .06, z, 2, k]); crowd(g, p) }
  const capG = new THREE.BoxGeometry(1, .07, 1), capB = new THREE.CylinderGeometry(.32, .36, .3, 12), CP = []; for (let i = 0; i < 46; i++) CP.push({ x: (r() - .5) * 30, z: -298 - r() * 30, v: 9 + r() * 11, t: r() * .25, a: r() * 6, w: (r() - .5) * 9, s: .8 + r() * .5 })
  const cA = instances(capG, dark, CP.map(() => ({ p: [0, 0, 0] }))), cB = instances(capB, mid, CP.map(() => ({ p: [0, 0, 0] }))); G.top.add(cA, cB)
  const O = new THREE.Object3D(), M4 = new THREE.Matrix4(), DWN = new THREE.Matrix4().makeTranslation(0, -.17, 0)

  // ---- things in the hands
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const mine = (c, id) => ink({ color: c, id })
  const bag = new THREE.Group(); { const b = mine('#e0343f', 2.5), s = mine('#26369a', 2.6), y = mine('#ffe838', 2.7); add(bag, box(.25, .17, .08, b, 0, -.235, 0), box(.255, .08, .09, s, 0, -.185, 0), box(.04, .05, .1, y, 0, -.225, 0)); for (const x of [-.09, .09]) { const m = box(.02, .17, .012, s, x * .62, -.075, 0); m.rotation.z = x * 3.6; bag.add(m) } } scene.add(bag)
  const biro = new THREE.Group(); { const c = cyl(.0085, .0085, .16, mine('#2f49d8', 2.6), 0, 0, 0, 8), n = cyl(.0085, .002, .024, mine('#ffcf6a', 2.7), 0, -.092, 0, 8), k = cyl(.011, .011, .05, mine('#1b2a86', 2.8), 0, .09, 0, 10); add(biro, c, n, k); biro.position.set(-.012, -.045, -.105); biro.rotation.set(.62, 0, .3); R.add(biro) }
  const TIP = V(0, -.104, 0).applyEuler(biro.rotation).add(biro.position)
  const cap = new THREE.Group(); { const b = mine('#26369a', 2.5), d = mine('#1b2a86', 2.6), y = mine('#ffe838', 2.7); add(cap, box(.3, .014, .3, b), cyl(.09, .1, .08, d, 0, -.045, 0, 18), box(.012, .012, .15, y, .075, .012, .02), box(.02, .1, .02, y, .15, -.04, .09)) } scene.add(cap)
  const degT = canvasTex(1024, 720, (g, w, h) => { const p = pen(g, 17); p.paper(w, h, 52, 0); p.box(22, 22, w - 44, h - 44, 9); p.box(42, 42, w - 84, h - 84, 4); p.hl(150, 206, 724, 84); p.tx('Huzaifa Imran', 512, 160, 84); p.tx('BS Software Engineering', 512, 276, 82); p.tx('FAST NUCES, Islamabad', 512, 398, 76); p.tx('2022 to 2026', 512, 512, 86, RD); p.ln([[120, 610], [230, 590], [330, 620], [420, 596]], 6); p.el(850, 590, 62, 62, 7, RD, '#f7b6bb'); p.sc(806, 546, 88, 88, 9, RD, .7, 4) })
  const deg = new THREE.Mesh(new THREE.PlaneGeometry(.5, .352), ink({ pat: 4, map: degT, raw: 1, id: 2.5, side: 2 })); cam.add(deg)
  const roll = cyl(.024, .024, .3, mine('#fff8df', 2.5), 0, -.03, -.075, 14); roll.rotation.z = Math.PI / 2; roll.add(cyl(.0265, .0265, .035, mine(RD, 2.6))); L.add(roll)

  // ---------------------------------------------------------------- the run
  const fY = z => clamp((-z - 27) * .525, 0, 4.2) + clamp((-z - 37) * .525, 0, 4.2), a = y => y - Y1
  const path = track([
    [0, 1.5, 11, 68, -.1, .1, 2.5, 84], [.03, -1, 8.5, 47, .04, -.06, .9, 92], [.05, 0, 5.6, 28, -.04, 0, .1, 98], [.066, 0, 1.15, 19.6, -.24, 0, -.03, 86], [.078, 0, 1.6, 17, .14, 0, 0, 68], [.092, .2, 1.65, 9.5, .22, 0, 0, 72],
    [.115, .5, 1.65, -4, .1, .03, .02, 76], [.15, -.3, 1.65, -15.5, .1, -.02, -.02, 80], [.168, .4, 1.65, -23.6, .2, 0, 0, 82], [.18, 1.2, 1.65, -28, .28, .05, .02, 80], [.21, 1.4, 1.65, -36.2, .24, .08, .03, 78], [.236, 1.1, 1.65, -44.4, .04, .02, 0, 78],
    [.256, 0, 1.6, -47.1, -.1, 0, 0, 76], [.266, 0, 1.38, -47.8, -.16, 0, .0, 74], [.28, 0, 2.5, -49.9, -.2, .02, .1, 84], [.292, .1, 1.32, -51.5, -.05, 0, 0, 76], [.299, .1, 1.38, -51.95, -.12, 0, 0, 74], [.313, .3, 2.55, -54, -.18, .04, -.1, 84], [.326, .9, 1.32, -56, 0, -.1, 0, 76], [.342, 2.7, 1.65, -60, .02, -.12, -.04, 78], [.356, 3.3, 1.65, -64.4, 0, 0, 0, 78],
    [.37, 3.3, 1.65, -70, -.02, 0, 0, 80], [.383, 3.3, .72, -74.6, .1, .03, -.14, 90], [.4, 3.25, .55, -80.6, .16, .02, -.2, 94], [.418, 3.3, .62, -87.6, .1, -.02, -.12, 90], [.43, 3.3, 1.6, -92.6, 0, 0, 0, 80], [.443, 3.3, 1.75, -98, -.05, 0, 0, 80],
    [.453, 3.2, 2.7, -101.6, -.32, .02, .05, 94], [.468, 2.4, a(8.6), -108.5, -.3, .05, .0, 92], [.49, .6, a(12.4), -114, .06, .03, .12, 86], [.515, 0, a(15.6), -122, .0, -.02, .16, 82], [.543, -1.2, a(16.6), -141, -.03, -.03, -.18, 82], [.572, 1.2, a(15.6), -166, .0, .04, .2, 82], [.602, 0, a(16.6), -188, -.02, 0, -.12, 82], [.622, 0, a(14), -206, -.16, 0, .05, 88], [.644, 0, a(5.4), -226, -.2, 0, -.08, 96], [.657, -.3, a(1.35), -236, -.12, 0, .05, 84],
    [.668, -1.3, a(1.65), -240.6, .12, -.05, .06, 80], [.682, -1.5, a(1.6), -246.4, .08, -.06, .1, 82], [.697, 1.5, a(1.6), -253.4, .08, .06, -.1, 82], [.712, -1.5, a(1.6), -260.4, .08, -.05, .1, 82], [.726, 1.3, a(1.6), -267.4, .06, .05, -.08, 82], [.738, .2, a(1.65), -274, -.2, 0, 0, 74], [.747, 0, a(1.46), -278.42, -.74, 0, 0, 64], [.779, 0, a(1.44), -278.46, -.72, 0, .02, 62],
    [.788, 0, a(2.6), -280.6, .1, 0, 0, 76], [.797, 0, a(1.9), -284.6, .5, 0, 0, 80], [.803, 0, a(2.6), -285.3, .62, 0, 0, 80], [.872, .1, a(29.2), -285.3, .56, 0, 0, 80], [.884, 0, a(32.4), -287.4, -.12, 0, 0, 80], [.893, 0, a(31.6), -290.4, .08, 0, 0, 76],
    [.908, 0, a(31.45), -291.2, .12, 0, .02, 74], [.918, 0, a(31.8), -291.5, .5, 0, -.02, 82], [.932, 0, a(31.65), -291.9, .3, 0, 0, 76], [.955, 0, a(31.65), -292.6, .02, 0, 0, 74], [1, 0, a(31.65), -314, .1, 0, 0, 88]])
  const F = P.fist, OP = P.open, GR = P.grip, RE = P.reach, base = [.27, -.31, -.5, .4, .25, -1.1, ...F], edge = [.31, -.27, -.58, .3, .2, -.35, ...GR], push = [.17, .0, -.6, 1.28, .1, -.05, ...OP]
  const HR = [[0, .34, .05, -.62, .9, .1, -.3, ...OP], [.03, .3, -.1, -.6, .6, .1, -.4, ...RE], [.045, ...push], [.056, .36, .02, -.58, 1, .1, -.5, ...OP], [.067, .26, -.27, -.52, .25, .15, -.2, ...OP], [.08, ...base], [.155, ...base], [.165, ...push], [.176, .36, -.3, -.6, .35, .2, -.3, ...GR], [.236, .36, -.3, -.6, .35, .2, -.3, ...GR], [.25, ...base], [.262, .22, -.2, -.6, .5, .1, -.1, ...OP], [.27, .22, -.3, -.56, .12, .1, -.1, ...OP], [.284, .36, -.06, -.6, .7, .1, -.5, ...OP], [.296, .22, -.2, -.6, .5, .1, -.1, ...OP], [.303, .22, -.3, -.56, .12, .1, -.1, ...OP], [.318, .36, -.06, -.6, .7, .1, -.5, ...OP], [.335, ...base], [.368, ...base],
    [.384, .3, .1, -.6, 1.2, .1, -.3, ...OP], [.4, .26, .12, -.58, 1.4, .1, -.25, ...OP], [.42, .34, -.12, -.6, .8, .1, -.4, ...OP], [.436, .33, -.02, -.62, .9, .15, -.3, ...GR], [.445, .36, -.1, -.5, .7, .15, -.3, ...GR], [.455, .22, -.06, -.66, .55, .1, -.2, ...RE], [.47, ...edge], [.505, ...edge], [.52, .2, .05, -.62, 1.25, .1, -.1, ...OP], [.533, .36, .06, -.58, 1.0, .1, -.6, ...OP], [.545, ...edge], [.578, ...edge], [.592, .2, .05, -.62, 1.25, .1, -.1, ...OP], [.604, .36, .06, -.58, 1, .1, -.6, ...OP], [.615, ...edge], [.645, ...edge], [.66, .28, -.24, -.55, .3, .1, -.3, ...OP], [.67, ...base], [.677, .33, .1, -.58, 1.2, .1, -.3, ...OP], [.69, ...base], [.705, .33, .1, -.58, 1.2, .1, -.3, ...OP], [.72, ...base], [.735, .22, -.2, -.55, .1, .3, -.3, .62, .66, .85, .9, .75, .1], [.8, .22, -.2, -.55, .1, .3, -.3, .62, .66, .85, .9, .75, .1], [.803, ...edge], [.874, ...edge],
    [.884, .22, -.26, -.56, .2, .1, -.2, ...OP], [.893, .17, -.17, -.56, .75, .1, -.15, ...GR], [.908, .19, -.29, -.5, .55, .1, -.2, ...GR], [.914, .14, .14, -.62, 1.3, .1, -.1, ...RE], [.922, .2, .12, -.62, 1.3, .1, -.2, ...OP], [.934, .265, -.07, -.585, 1.0, .25, -.35, ...GR], [.952, .265, -.09, -.585, 1.0, .25, -.35, ...GR], [.962, ...base], [1, ...base]]
  const HL = [[0, .36, .1, -.62, 1.0, .1, -.2, ...OP], [.03, .34, .02, -.6, .8, .1, -.3, ...RE], [.045, ...push], [.056, .36, .04, -.58, 1, .1, -.5, ...OP], [.067, .28, -.12, -.54, .5, .15, -.4, ...GR], [.08, .3, -.12, -.56, .45, .2, -.5, ...GR], [.235, .3, -.12, -.56, .45, .2, -.5, ...GR], [.246, .3, -.02, -.5, .9, .2, -.5, ...GR], [.254, .2, -.02, -.66, .6, .1, -.2, ...OP], [.262, .24, -.2, -.6, .5, .1, -.1, ...OP], [.27, .24, -.3, -.56, .12, .1, -.1, ...OP], [.284, .38, -.1, -.6, .7, .1, -.5, ...OP], [.296, .24, -.2, -.6, .5, .1, -.1, ...OP], [.303, .24, -.3, -.56, .12, .1, -.1, ...OP], [.318, .38, -.1, -.6, .7, .1, -.5, ...OP], [.335, ...base], [.368, ...base],
    [.384, .34, -.28, -.55, .2, .1, .1, ...OP], [.418, .34, -.28, -.55, .2, .1, .1, ...OP], [.436, .33, -.02, -.62, .9, .15, -.3, ...GR], [.445, .36, -.1, -.5, .7, .15, -.3, ...GR], [.455, .24, -.1, -.66, .5, .1, -.2, ...RE], [.47, ...edge], [.54, ...edge], [.555, .2, .04, -.62, 1.25, .1, -.1, ...OP], [.567, .36, .06, -.58, 1, .1, -.6, ...OP], [.58, ...edge], [.645, ...edge], [.66, .28, -.24, -.55, .3, .1, -.3, ...OP], [.672, ...base], [.683, ...base], [.692, .33, .1, -.58, 1.2, .1, -.3, ...OP], [.705, ...base], [.72, .33, .1, -.58, 1.2, .1, -.3, ...OP], [.735, .24, -.24, -.55, .05, .3, .4, ...OP], [.8, .24, -.24, -.55, .05, .3, .4, ...OP], [.803, ...edge], [.874, ...edge],
    [.884, .24, -.26, -.56, .2, .1, -.2, ...OP], [.893, .3, -.24, -.54, .4, .2, -.6, ...P.relax], [.914, .3, -.06, -.58, 1, .1, -.5, ...OP], [.923, .24, .12, -.6, 1.2, .1, -.2, ...RE], [.934, .265, -.07, -.585, 1.0, .25, -.35, ...GR], [.952, .265, -.09, -.585, 1.0, .25, -.35, ...GR], [.962, ...base], [1, ...base]]
  const hr = track(HR), hl = track(HL), dg = track([[.92, .1, .62, -.9, -.6, 1.4], [.927, .04, .3, -.72, .5, -.5], [.934, 0, .02, -.6, -.06, 0], [.95, 0, .0, -.6, -.06, 0], [.958, -.1, -.5, -.55, -.7, .5]])
  const v = V(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = V(), bagP = V(), win = (u, a0, a1, b0, b1) => ss(a0, a1, u) * (1 - ss(b0, b1, u))
  // put a hand where a world point is, at arm's length along the line of sight
  const pin = (x, y, z, reach) => { v.set(x, y, z); cam.worldToLocal(v); const s = reach / Math.max(.2, -v.z); return v.multiplyScalar(s) }
  const w = {
    scene, cam, hands: [R, L], style: styleMaterial({ ...STYLE, uniforms: { uNight: { value: 0 }, uPage: { value: 0 } } }), hue: '#2b45d0',
    fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 }, rig: { stride: 0, step: 0, wind: 0, engine: 0 },
    cap: { bg: '#fff06a', fg: '#15206f', line: '#15206f', drop: '#d0202e' },
    captions: [
      [.012, .075, 'tl', '2022. I fall into a notebook. It has a university in it.'],
      [.088, .162, 'br', 'FAST NUCES, Islamabad. BS Software Engineering. I am already late.'],
      [.176, .238, 'tl', 'Four years. It starts with stairs.'],
      [.26, .345, 'br', 'They teach you to think in boxes and arrows. I jump over most of them.'],
      [.36, .432, 'tl', 'Some days I run. Some days I just slide through.'],
      [.475, .555, 'br', '2023. 2024. A year is one page, and it turns before I finish reading.'],
      [.572, .64, 'tl', '2025. Late nights. Group work. One more try before sunrise.'],
      [.664, .732, 'br', 'Exams land like this.'],
      [.8, .872, 'tl', 'So I climb. Every box points to another box.'],
      [.912, .985, 'br', '2026. Degree done. On to the next page.'],
    ],
    events: [[.05, .45, 'snap'], [.068, .55, 'land'], [.165, .3, 'snap'], [.272, .25, 'jump'], [.291, .35, 'land'], [.305, .25, 'jump'], [.325, .35, 'land'], [.38, .3, 'dash'], [.4, .3, 'whiff'], [.447, .35, 'jump'], [.469, .4, 'land'], [.524, .3, 'pass'], [.558, .3, 'pass'], [.594, .3, 'pass'], [.655, .4, 'land'], ...PC.map((p, i) => [p[2] - .018, .5, i === 2 ? 'smash' : 'land']), [.783, .25, 'jump'], [.887, .35, 'land'], [.913, .3, 'whiff'], [.934, .3, 'snap']],
    update(u, t, tick, rig) {
      const k = path(u); cam.position.set(k[0], k[1] + fY(k[2]), k[2]); cam.rotation.set(k[3], k[4], k[5], 'YXZ'); cam.fov = k[6]
      const fl = win(u, .47, .49, .64, .655), cb = win(u, .8, .806, .868, .876), climb = clamp((u - .803) / .069)
      if (fl) { cam.position.y += Math.sin(t * 1.1) * .16 * fl; cam.rotation.z += Math.sin(t * .8) * .03 * fl }
      if (cb) { cam.rotation.z += Math.sin(climb * 27) * .05 * cb; cam.position.x += Math.sin(climb * 27) * .14 * cb; cam.rotation.x += Math.cos(climb * 54) * .025 * cb }
      if (cam.aspect < 1) { const q = win(u, .738, .75, .776, .786); cam.fov += 7 + 24 * q; cam.position.y += .34 * q; cam.position.z += .3 * q }
      cam.updateMatrixWorld(true); T.value = Math.floor(tick / 2)
      const run = Math.max(win(u, .074, .082, .157, .166), win(u, .172, .18, .232, .244), win(u, .332, .34, .366, .374), win(u, .425, .432, .436, .442), win(u, .66, .668, .73, .738) * .8, win(u, .955, .965, 2, 3))
      rig.stride = (70 - k[2]) / 2.3; rig.step = run; rig.wind = Math.max(1 - ss(.04, .06, u), fl * .8, ss(.45, .46, u) * (1 - ss(.47, .48, u)), cb * .3, ss(.9, .92, u) * .3); rig.engine = 0
      // ---- hands
      const A = hr(u).slice(), B = hl(u).slice(), sw = Math.sin(rig.stride * Math.PI), sq = clamp(cam.aspect / 1.45, .52, 1.06)
      const stair = win(u, .172, .18, .23, .24), hold = win(u, .075, .08, .236, .243), rf = run * (1 - stair), lf = run * (1 - hold * .55)
      A[1] += rf * (sw * .1 + .06); A[2] -= rf * sw * .12; A[3] += rf * sw * .45; A[0] -= rf * Math.max(0, sw) * .06; B[1] += lf * (-sw * .1 + .05 * (1 - hold)); B[2] += lf * sw * .12; B[3] -= lf * sw * .45 * (1 - hold)
      if (stair > .01) { const z = k[2] - 1.75 + .28 * (((rig.stride * .5) % 1 + 1) % 1 > .75 ? 1 : 0); const p = pin(2.45, fY(z) + 1.03, z, .62); A[0] = mix(A[0], p.x / sq, stair); A[1] = mix(A[1], p.y + .02, stair); A[2] = mix(A[2], p.z, stair); A[3] = mix(A[3], .5, stair) }
      if (u < .062) { const s = 1 - ss(.035, .05, u); A[1] += Math.sin(t * 2.1) * .03 * s; B[1] += Math.sin(t * 1.8 + 2) * .03 * s; A[5] += Math.sin(t * 1.4) * .2 * s; B[5] += Math.sin(t * 1.6) * .2 * s }
      // writing my name
      const wq = ss(.742, .748, u) * (1 - ss(.779, .784, u)); wr.value = clamp((u - .749) / .0235) * 3; tk.value = u > .7745; tickM.visible = tk.value; biro.visible = u > .735 && u < .789
      if (wq > .001) { const row = Math.min(2, Math.floor(wr.value)), x = clamp(wr.value - row), len = [.76, .87, .85][row], X = -.43 + .1 + .86 * .86 * Math.min(x, len), Z = -278.98 - .43 + .86 * ([.293, .439, .586][row] - .02) + Math.sin(x * 60) * .012; v.set(X, .925, Z); cam.worldToLocal(v); e.set(.72, .42, -.25); q.copy(TIP).applyEuler(e); A[0] = mix(A[0], (v.x - q.x) / sq, wq); A[1] = mix(A[1], v.y - q.y, wq); A[2] = mix(A[2], v.z - q.z, wq); A[3] = mix(A[3], .72, wq); A[4] = mix(A[4], .42, wq); A[5] = mix(A[5], -.25, wq)
        const p = pin(-.36, .95, -278.8, .6); B[0] = mix(B[0], -p.x / sq, wq); B[1] = mix(B[1], p.y, wq); B[2] = mix(B[2], p.z, wq) }
      // climbing: each hand takes a real ledge, keeps it while the body rises, then reaches for the next but one
      if (cb > .001) for (const [H, s, o] of [[A, 1, 0], [B, -1, 1]]) { const y = cam.position.y + 1.5; let i = 0; while (i < ledge.length - 1 && ledge[i] < y - .25) i++; if (i % 2 !== o) i++; const y1 = ledge[Math.min(i, ledge.length - 1)], y0 = ledge[Math.max(0, i - 2)]; const f = ss(0, .35, (y - .25 - (ledge[Math.max(0, i - 2)])) / .9), yy = mix(y0, y1, f), p = pin(s * 1.35 + cam.position.x * .5, yy + .02, FACE + .12, .62); H[0] = mix(H[0], s * p.x / sq, cb); H[1] = mix(H[1], clamp(p.y, -.42, .36) + Math.sin(f * Math.PI) * .05, cb); H[2] = mix(H[2], p.z + Math.sin(f * Math.PI) * .1, cb); H[3] = mix(H[3], .95, cb); H[5] = mix(H[5], -.12, cb); const g = Math.sin(f * Math.PI) * .6; for (let j = 6; j < 10; j++) H[j] = mix(H[j], .62 - g * .5, cb) }
      if (fl) { const s = Math.sin(t * 5) * .004 * fl; A[1] += s; B[1] -= s }
      const dh = win(u, .927, .934, .95, .956); if (dh) for (const H of [A, B]) H[0] = mix(H[0], (.25 * Math.max(.72, sq) + .012) / sq, dh)
      w.kR = A; w.kL = B
      // ---- what can be seen
      G.fall.visible = u < .072; G.front.visible = u < .178; G.stair.visible = u > .14 && u < .262; G.room.visible = u > .165 && u < .362; G.hallway.visible = u > .315 && u < .47; G.quad.visible = u > .39 && u < .665; plane.visible = u > .43 && u < .668; G.exam.visible = u > .585 && u < .8; G.tower.visible = u > .655; G.top.visible = u > .85; gnd.visible = u < .178 || u > .43
      // ---- the fall
      holeU.value = 15 * Math.pow(ss(.012, .052, u), 1.5); if (G.fall.visible) { SH.forEach((s, i) => { O.position.set(Math.cos(s.a + u * 9 * s.k) * s.d, 7 + Math.sin(s.a + u * 9 * s.k) * s.d * .7, s.z - u * 130 * s.k); O.rotation.set(s.w + t * s.k * 1.6, s.w * 2 + u * 40 * s.k, s.w * 3); O.scale.set(s.s, s.s * .8, 1); O.updateMatrix(); shreds.setMatrixAt(i, O.matrix) }); shreds.instanceMatrix.needsUpdate = true }
      late.pop(u, .098, .108, .15, tick, .12); bell.pop(u, .082, .09, .128, tick, -.08); skid.pop(u, .384, .392, .424, tick, .08); plank.position.y = Y1 + 1.66 + (tick % 4 < 2 ? .03 : 0)
      // ---- the paper plane: it comes up under you, then goes where you go
      { const on = ss(.45, .468, u), off = ss(.65, .664, u); v.set(0, -.66, -.95).applyEuler(e.set(k[3] * .55, k[4], k[5])).add(cam.position); O.position.set(mix(1.6, 2.4, on), mix(5.2, 8, on), mix(-112, -109, on)); plane.position.lerpVectors(O.position, v, on); plane.rotation.set(mix(.15, k[3] * .55 + .08, on) - off * .9, k[4], k[5] * 1.25 + off * .5, 'YXZ'); plane.position.y -= off * .5; plane.position.z -= off * 3 }
      pages.forEach((m, i) => { const at = [.512, .546, .581][i], th = ss(at, at + .026, u); turnPage(m, th * 2.05 + .02 * Math.sin(t * 1.4 + i), Math.sin(th * Math.PI) * 1.15 + .05 * Math.sin(t * 2 + i)); m.visible = u > .4 && u < at + .05; fwip[i].pop(u, at + .002, at + .01, at + .036, tick, i % 2 ? .1 : -.1) })
      // ---- pencils
      PC.forEach(([x, z, at], i) => { const up = 7.5 + i, h = u < at - .018 ? up * (1 - Math.pow(clamp((u - (at - .029)) / .011), 2.4)) : up * ss(at + .012, at + .026, u); const p = pencils[i]; p.position.set(x, h + .05, z); p.rotation.set(.1 * h / up, i, -.12 * Math.sign(x) * h / up); O.position.set(x, .075, z); O.rotation.set(0, 0, 0); O.scale.setScalar(mix(1.15, .3, h / up)); O.updateMatrix(); pencils.shade.setMatrixAt(i, O.matrix); toks[i].pop(u, at - .018, at - .014, at + .003, tick, i % 2 ? -.12 : .12) }); pencils.shade.instanceMatrix.needsUpdate = true
      // ---- caps in the air
      if (G.top.visible) { const s = clamp((u - .905) / .095) * 1.9; CP.forEach((c, i) => { const q = Math.max(0, s - c.t), y = s < c.t ? -99 : c.v * q * 1.15 - 4.2 * q * q; O.position.set(c.x, TOP + 1.5 + y, c.z); O.rotation.set(c.a + q * c.w, c.a * 2, q * c.w * .6); O.scale.setScalar(c.s); O.updateMatrix(); cA.setMatrixAt(i, O.matrix); M4.multiplyMatrices(O.matrix, DWN); cB.setMatrixAt(i, M4) }); cA.instanceMatrix.needsUpdate = cB.instanceMatrix.needsUpdate = true }
      const d = dg(u); deg.visible = u > .92 && u < .958; deg.position.set(d[0], d[1], d[2]); deg.rotation.set(d[3], 0, d[4]); deg.scale.setScalar(Math.max(.72, sq)); roll.visible = u > .955
      bag.visible = u > .067 && u < .335; cap.visible = u > .884 && u < .95
      // ---- after the hands are placed: the bag and the cap
      w.rope = () => {
        if (bag.visible) { const th = clamp((u - .249) / .02); bagP.set(0, -.02, -.07); L.localToWorld(bagP); bag.position.copy(bagP); bag.quaternion.copy(cam.quaternion); bag.rotateZ(sw * .22 * run); bag.rotateX(-.2 + sw * .2 * run); if (th > 0) { bag.position.lerp(v.set(-1.9, Y1 + 1.14, -49.4), th); bag.position.y += Math.sin(th * Math.PI) * .8; bag.rotateX(th * 6.1); bag.scale.setScalar(mix(1, 1.9, th)) } else bag.scale.setScalar(1) }
        if (cap.visible) { bagP.set(-.03, .035, -.13); R.localToWorld(bagP); cap.position.copy(bagP); cap.quaternion.copy(cam.quaternion); cap.rotateX(.62); cap.rotateY(.5); const f = clamp((u - .9125) / .035); if (f > 0) { cap.position.addScaledVector(v.set(0, 7.5, -7), f).add(v.set(0, -6 * f * f, 0)); cap.rotateX(f * 9); cap.rotateY(f * 14) } cap.scale.setScalar(1 + f * 1.4) }
      }
      // ---- the page
      const S = w.style.uniforms; S.uNight.value = Math.max(1 - ss(.03, .05, u), win(u, .578, .594, .618, .642)); S.uPage.value = Math.floor(u * 12.5)
      const f = w.fx; f.speed = Math.max(1 - ss(.045, .065, u), win(u, .375, .39, .415, .43), win(u, .47, .5, .64, .66) * .7, .15); f.lines = Math.max(win(u, .02, .035, .05, .064) * .8, win(u, .38, .39, .412, .426) * .75, win(u, .448, .455, .462, .475) * .6, win(u, .625, .638, .65, .66) * .8, ss(.97, 1, u) * .7); f.focus = [.5, .5]
      const s1 = win(u, .272, .277, .286, .291), s2 = win(u, .806, .811, .828, .834); f.split = Math.max(s1, s2); f.ang = s2 ? -.3 : .32; f.sz = s2 ? [1.5, 1.05, 1.7] : [1.7, 1.02, 1.5]; f.so = s2 ? [.06, .05, 0, 0, -.1, -.08] : [.14, -.02, 0, 0, -.1, .08]
      f.skew = Math.sin(u * 23) * 24
    },
  }
  return w
}
