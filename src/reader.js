// The comic in your hands. It opens the story and it closes it.
import * as THREE from 'three'
import { ink, styleMaterial, portal } from './print.js'
import { box, add, hand, P, canvasTex, mix, ss, clamp, focusArt } from './kit.js'

function quad(pts, mat, grow = 0) { // four corners, clockwise from top left; uv follows the bounding box
  const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cy = pts.reduce((a, p) => a + p[1], 0) / 4
  const q = pts.map(p => [p[0] + Math.sign(p[0] - cx) * grow, p[1] + Math.sign(p[1] - cy) * grow])
  const x0 = Math.min(...q.map(p => p[0])), x1 = Math.max(...q.map(p => p[0])), y0 = Math.min(...q.map(p => p[1])), y1 = Math.max(...q.map(p => p[1]))
  const g = new THREE.BufferGeometry(), o = [0, 3, 2, 0, 2, 1]
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.flatMap(i => [q[i][0], q[i][1], 0]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.flatMap(i => [(q[i][0] - x0) / (x1 - x0), (q[i][1] - y0) / (y1 - y0)]), 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.flatMap(() => [0, 0, 1]), 3))
  const m = new THREE.Mesh(g, mat); m.asp = (x1 - x0) / (y1 - y0); m.box = [x0, y0, x1, y1]; if (mat.uniforms?.uAsp) mat.uniforms.uAsp.value = m.asp; return m
}
const title = (g, s, x, y, size, o) => { g.save(); g.translate(x, y); g.transform(1, -.07, -.13, 1, 0, 0); g.font = `${size}px "Dela Gothic One"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#110b1f'; g.lineWidth = size * .17; for (let k = 0; k <= size * .13; k += 3) { g.strokeText(s, k * .8, k) } g.strokeStyle = '#fff'; g.lineWidth = size * .07; g.strokeText(s, 0, 0); g.fillStyle = o; g.fillText(s, 0, 0); g.restore() }

export function reader(N = 12) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1.6, .01, 50); scene.add(cam)
  // ---- cover
  const cover = new THREE.Group(); scene.add(cover); const cw = .68, ch = 1.02, pMat = portal(null); pMat.uniforms.uOff.value.set(0, 0); pMat.uniforms.uZoom.value = 1.0
  const art = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), pMat); pMat.uniforms.uAsp.value = cw / ch; cover.add(box(cw + .004, ch + .004, .014, ink({ color: '#fff6e0' }), 0, 0, -.009), art)
  const W = 1360, H = 2040
  const layer = (z, draw) => { const t = canvasTex(W, H, draw), m = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), ink({ pat: 4, map: t, raw: 1 })); m.position.z = z; cover.add(m); return m }
  layer(.001, (g) => { // border, corner box, strapline
    g.strokeStyle = '#110b1f'; g.lineWidth = 34; g.strokeRect(0, 0, W, H); g.strokeStyle = '#fff6e0'; g.lineWidth = 22; g.strokeRect(0, 0, W, H)
    g.fillStyle = '#ff2f7e'; g.fillRect(11, 11, W - 22, 92); g.fillStyle = '#110b1f'; g.fillRect(11, 103, W - 22, 9); g.fillStyle = '#fff6e0'; g.font = '54px "Bangers"'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.letterSpacing = '4px'; g.fillText('A COMIC YOU READ FROM THE INSIDE', 250, 60)
    g.fillStyle = '#ffcf0a'; g.fillRect(36, 34, 186, 210); g.strokeStyle = '#110b1f'; g.lineWidth = 9; g.strokeRect(36, 34, 186, 210); g.fillStyle = '#110b1f'; g.textAlign = 'center'; g.font = '40px "Bangers"'; g.fillText('NUMBER', 129, 72); g.font = '150px "Dela Gothic One"'; g.fillText('1', 126, 168)
    // barcode
    g.fillStyle = '#fff6e0'; g.fillRect(W - 290, H - 210, 250, 170); g.fillStyle = '#110b1f'; let x = W - 270; for (let i = 0; x < W - 62; i++) { const w = 3 + ((i * 7) % 5) * 2; g.fillRect(x, H - 192, w, 112); x += w + 4 + ((i * 5) % 3) * 3 } g.font = '30px "Bangers"'; g.fillText('SCROLL TO OPEN', W - 165, H - 58)
  })
  layer(.03, (g) => { title(g, 'GUTTER', W * .49, 440, 214, '#ffcf0a'); title(g, 'RUN', W * .64, 690, 300, '#fff6e0'); g.save(); g.translate(W * .6, 905); g.rotate(-.07); g.fillStyle = '#110b1f'; g.fillRect(-400, -46, 800, 92); g.fillStyle = '#ffcf0a'; g.font = '66px "Bangers"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '3px'; g.fillText('STARRING HUZAIFA IMRAN', 0, 4); g.restore() })
  layer(.045, (g) => { // burst
    g.save(); g.translate(285, H - 330); g.rotate(-.12); g.beginPath(); for (let i = 0; i < 36; i++) { const r = i % 2 ? 178 : 236 + ((i * 37) % 30), a = i / 36 * 6.283; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * .86) } g.closePath(); g.fillStyle = '#ff2f7e'; g.strokeStyle = '#110b1f'; g.lineWidth = 16; g.lineJoin = 'round'; g.stroke(); g.fill(); g.fillStyle = '#fff6e0'; g.font = '92px "Bangers"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(N + ' WORLDS', 0, -40); g.fillStyle = '#ffcf0a'; g.fillText('2 HANDS', 0, 48); g.restore() })
  // ---- spread
  const spread = new THREE.Group(); scene.add(spread); const paper = ink({ color: '#fdf8ea', raw: 1 }), blk = ink({ color: '#110b1f', raw: 1 })
  const pg = canvasTex(2048, 1440, (g, w, h) => { g.fillStyle = '#fdf8ea'; g.fillRect(0, 0, w, h); const l = g.createLinearGradient(w * .42, 0, w * .58, 0); l.addColorStop(0, 'rgba(120,80,60,0)'); l.addColorStop(.49, 'rgba(90,50,60,.32)'); l.addColorStop(.51, 'rgba(90,50,60,.4)'); l.addColorStop(1, 'rgba(120,80,60,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#110b1f'; g.font = '26px "Bangers"'; g.textAlign = 'center'; g.fillText('22', 60, h - 22); g.fillText('23', w - 60, h - 22) })
  spread.add(box(1.48, 1.03, .02, ink({ color: '#ff2f7e' }), 0, 0, -.02), new THREE.Mesh(new THREE.PlaneGeometry(1.46, 1.02), ink({ pat: 4, map: pg, raw: 1 })))
  // left page: every chapter but the last, in slanted rows. Right page: the Editor, then the blank panel.
  const shapes = [], n = N - 1, rows = n > 8 ? 4 : n > 3 ? 3 : 1, G = .013; let made = 0
  for (let r = 0; r < rows; r++) { const c = Math.ceil((n - made) / (rows - r)), H = .94 / rows, y1 = .47 - r * H, y0 = y1 - H + G, w = .66 / c; for (let k = 0; k < c; k++) { const s = i => i === 0 || i === c ? 0 : ((r + i) % 2 ? .018 : -.018), a = -.69 + k * w + (k ? G / 2 : 0), b = -.69 + (k + 1) * w - (k < c - 1 ? G / 2 : 0); shapes.push([[a + s(k), y1], [b + s(k + 1), y1], [b - s(k + 1), y0], [a - s(k), y0]]) } made += c }
  shapes.push([[.03, .47], [.69, .47], [.69, .19], [.03, .25]], [[.03, .235], [.69, .175], [.69, -.47], [.03, -.47]])
  const panels = shapes.map((s, i) => { const b = quad(s, blk, .0045); b.position.z = .002; const m = quad(s, portal(null)); m.position.z = .004; spread.add(b, m); return m })
  const dc = document.createElement('canvas'); dc.width = 1320; dc.height = 1300; const dg = dc.getContext('2d'), dt = new THREE.CanvasTexture(dc); dt.generateMipmaps = false; dt.minFilter = THREE.LinearFilter
  const blank = () => { dg.fillStyle = '#fffdf6'; dg.fillRect(0, 0, dc.width, dc.height); dt.needsUpdate = true }; blank()
  const dm = panels[panels.length - 1].material; dm.uniforms.uTex2 = { value: dt }; dm.uniforms.uM = { value: 0 }; dm.fragmentShader = dm.fragmentShader.replace('uniform sampler2D uTex;', 'uniform sampler2D uTex,uTex2; uniform float uM;').replace('vec4(texture(uTex,p).rgb,3.)', 'vec4(mix(texture(uTex,p).rgb,texture(uTex2,u).rgb,uM),3.)')
  const R = hand(1), L = hand(-1); scene.add(R, L)
  const w = {
    scene, cam, style: styleMaterial(0), fx: { speed: 0, lines: 0, focus: [.5, .5] }, cover: pMat, panels, draw: { mesh: panels[panels.length - 1], ctx: dg, tex: dt, blank, canvas: dc },
    open(d, t, asp, tick) { // d 0..1, the dive into the cover
      cover.visible = true; spread.visible = false; const k = ss(.38, 1, d), fit = Math.min(1, asp / .8), z0 = -1.4 / fit
      cover.position.set(0, mix(.03, -.05, k) + Math.sin(t * .9) * .004, mix(z0, -.2, k * k * (.4 + .6 * k))); cover.rotation.set(mix(-.1, 0, k) + Math.sin(t * .7) * .012 * (1 - k), mix(-.2, 0, k) + Math.sin(t * .5) * .02 * (1 - k), mix(-.075, 0, k))
      pMat.uniforms.uK.value = ss(.55, .96, d); hold(cover, cw / 2, -.2, k, tick, .0)
      cover.children.slice(3).forEach((m, i) => { m.position.z = [.03, .045][i] + k * [.08, .13][i] })
    },
    close(d, t, asp, tick) { // the pull back out to the full spread
      cover.visible = false; spread.visible = true; const k = ss(.0, .62, d), hv = 2 * Math.tan(25 * Math.PI / 180), z0 = -Math.min(.52 / hv, .6 / (hv * asp)), tall = asp < 1, z1 = tall ? -.74 * 1.12 / (hv * asp) : -Math.max(1.02 * 1.25 / hv, 1.46 * 1.14 / (hv * asp))
      const e = k * k * (3 - 2 * k); spread.position.set(mix(-.36, tall ? -.365 : 0, e), mix(.1475, tall ? .06 : .015, e), mix(z0, z1, e)); spread.rotation.set(-.06 * e, .05 * Math.sin(t * .35) * e, mix(0, -.018, e))
      dm.uniforms.uK.value = 1 - ss(.1, .4, d) * 0; dm.uniforms.uM.value = ss(.06, .3, d); hold(spread, .735, -.24, 0, tick, .02)
    },
  }
  function hold(g, hw, y, out, tick, sp) {
    g.updateMatrixWorld(); const v = new THREE.Vector3(); for (const h of [R, L]) {
      v.set(h.side * (hw + .062 + out * .35), y - out * .2, -.02).applyMatrix4(g.matrixWorld); h.position.copy(v); h.rotation.set(.62 + g.rotation.x, (1.02) * h.side + g.rotation.y, (-1.05) * h.side + g.rotation.z); h.scale.setScalar(1.28); h.pose([.1, .1, .12, .16, .05, .15])
    }
  }
  return w
}
