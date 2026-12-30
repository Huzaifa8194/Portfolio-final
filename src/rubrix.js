// RubrixCode. A cube city that keeps turning: 1990s ink, airbrushed colour, chrome and a foil cover.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, ss, mix, clamp } from './kit.js'

const C = 26, H = 65, Y2 = -30, HALF = Math.PI / 2
const back = x => { x = clamp(x); return 1 + 2.1 * Math.pow(x - 1, 3) + 1.1 * Math.pow(x - 1, 2) } // a layer runs past its stop, then drops into it
const turn = (a, b, u) => { const x = clamp((u - a) / (b - a)); return x < .62 ? .94 * ss(0, 1, x / .62) + .1 * ss(.3, .62, x) : mix(1.04, 1, back((x - .62) / .38)) }
const HUE = ['#ff2d87', '#ff8a12', '#1f6bff', '#12c9c0', '#8a3cff', '#ffc800']

// ---------------------------------------------------------------- surfaces
const CHROME = `vec3 chrome(vec3 N,vec3 w,vec3 l){ vec3 R=reflect(normalize(w-cameraPosition),N); float h=R.y*.5+.5+.05*sin(l.x*2.1+l.y*1.3+l.z*1.7);
  vec3 lo=mix(vec3(.13,.05,.25),vec3(1.,.52,.2),smoothstep(.0,.48,h)), hi=mix(vec3(1.,1.,.96),vec3(.09,.33,.95),smoothstep(.53,.95,h)); return h<.5?lo:hi; }`
const BLD = `
  vec3 a=abs(vNl); float sd=h11(vId*913.7);
  if(a.y<.5){
    vec2 p=vec2(a.x>.5?vL.z:vL.x,vL.y); int ty=int(sd*4.); vec2 cs=ty==0?vec2(1.7,2.5):(ty==1?vec2(3.5,1.9):(ty==2?vec2(6.9,1.35):vec2(3.5,3.5)));
    vec2 c=p/cs+vec2(.5,0.),k=floor(c),f=fract(c); float r=h21(k+sd*57.),r2=h21(k*1.7+sd*91.); float fw=max(fwidth(c.x),fwidth(c.y)),fade=smoothstep(.24,.09,fw); float m=0.,in2=0.,mu=0.,sl=0.;
    if(ty==0){ m=step(.2,f.x)*step(f.x,.8)*step(.18,f.y)*step(f.y,.84); mu=step(abs(f.x-.5),.025)+step(abs(f.y-.6),.02); sl=step(.15,f.x)*step(f.x,.85)*step(.09,f.y)*step(f.y,.18); }
    else if(ty==1){ vec2 q=(f-.5)*cs; float q2=length(vec2(max(abs(q.x)-.85,0.),q.y)); m=step(q2,.56); mu=step(.4,q2)*step(q2,.46); sl=step(q2,.68)*(1.-m); }                    // buttons
    else if(ty==2) m=step(.07,f.x)*step(f.x,.34+.58*r)*step(.3,f.y)*step(f.y,.72);                             // menu lines
    else { m=step(.1,f.x)*step(f.x,.9)*step(.1,f.y)*step(f.y,.9); in2=step(.17,f.x)*step(f.x,.83)*step(.45,f.y)*step(f.y,.83)+step(.17,f.x)*step(f.x,.4+.4*r)*step(.24,f.y)*step(f.y,.33); } // cards
    float lit=step(.6,r2); col*=mix(vec3(.5,.3,.78),vec3(1.12,1.08,.95),smoothstep(0.,1.,vUv2.y));
    vec3 g=mix(vec3(.05,.10,.42),vec3(.35,.85,1.),f.y*.75+r*.25); vec3 wc=mix(g,mix(uColor3,vec3(1.,.55,.15),(1.-f.y)*.6),lit); wc=mix(wc,mix(vec3(1.),col,.5),in2*.85); wc=mix(wc,vec3(1.),step(.86,fract(f.x*.7+f.y*.5+r))*.55*(1.-lit)); wc=mix(wc,col*.45,min(mu,1.)*fade);
    col=mix(col,mix(col*.5,vec3(1.,.93,.78),step(.5,r)),sl*fade*.8); col=mix(mix(col,wc,.3),mix(col,wc,m),fade); id=vId+fade*(m*(.01+.02*r)+in2*.004);
    L=max(L,.4)+(vUv2.y-.6)*.6*(1.-m*lit*.7);
  } else { col=mix(col,vec3(1.,.95,.85),.35); L=.86; }`
const ROAD = `
  vec2 p=vL.xz; float ax=abs(p.x),az=abs(p.y); float road=step(min(ax,az),4.); vec3 base=uColor*vTint;
  if(vNl.y>.5){
    col=mix(base,vec3(.17,.12,.36),road); id+=road*.02; float o=max(ax,az);
    float lane=max(step(ax,.16)*step(.5,fract(p.y/3.2)),step(az,.16)*step(.5,fract(p.x/3.2)))*step(5.8,o);
    float zeb=step(4.4,o)*step(o,5.6)*step(.5,fract((ax<az?p.x:p.y)/1.15))*road;
    col=mix(col,vec3(1.,.96,.8),max(lane,zeb)); id+=max(lane,zeb)*.02;
    float kerb=(1.-road)*step(min(ax,az),4.4); col=mix(col,vec3(1.,.9,.6),kerb); id+=kerb*.03;
    float jn=step(12.35,o); col=mix(col,mix(vec3(1.,.82,.05),vec3(.07,.04,.13),step(.5,fract((p.x+p.y)/1.4))),jn); id+=jn*.04;
    L=mix(.82,.5,road*(.5+.5*vn(p*.25))); L-=smoothstep(7.,4.,min(ax,az))*(1.-road)*.25;
  }`
const SIGN = `
  vec3 a=abs(vNl); float k=h11(vId*517.3); if(a.y<.5&&a.z<.5){ vec2 p=vec2(vL.z,vL.y); col=k<.33?vec3(1.,.96,.86):(k<.66?vec3(1.,.78,0.):vec3(1.,.17,.53)); vec3 i=vec3(.09,.05,.2); float d=min(1.75-abs(p.x),.62-abs(p.y)); float m=step(d,.1)*step(.04,d);
    m=max(m,step(length(p-vec2(-1.2,0.)),.3)); m=max(m,step(abs(p.y-.17),.09)*step(-.65,p.x)*step(p.x,1.35)); m=max(m,step(abs(p.y+.2),.07)*step(-.65,p.x)*step(p.x,.2+k)); col=mix(col,i,m); id+=m*.02; L=max(L,.62); } else { col=vec3(.2,.12,.5); L=max(L,.4); }`
const CORE = `
  vec3 a=abs(vNl); vec2 p=a.z>.5?vL.xy:(a.x>.5?vL.zy:vL.xz); float r=length(p)/6.5; float k=floor(r),f=fract(r); float an=atan(p.y,p.x); float n=max(8.,floor(k*8.)); float t=fract(an/6.2832*n);
  float ridge=step(f,.28); col=mix(uColor,uColor2,ridge); float blk=step(.42,f)*step(f,.86)*step(.12,t)*step(t,.88)*step(1.,k); vec3 ch=chrome(N,vW,vL); col=mix(col,mix(ch,uColor3,step(.7,h21(vec2(k,floor(an/6.2832*n))))),blk);
  float hz=step(.5,fract((p.x+p.y)/1.6)); col=mix(col,vec3(1.,.78,0.),ridge*hz*step(k,1.)*.9); vec2 bq=vec2((f-.64)*6.5,(t-.5)*6.2832*r*6.5/n); float fr2=step(.42*.38*6.5,abs(bq.x)+.22)+step(.38*6.2832*r*6.5/n,abs(bq.y)+.22); col=mix(col,vec3(.08,.04,.22),blk*min(fr2,1.)); vec2 gr=abs(fract(p/1.05)-.5); float ln=step(.455,max(gr.x,gr.y))*(1.-blk)*step(max(fwidth(p.x),fwidth(p.y)),.12); col=mix(col,col*1.9+.08,ln*.7); float rv=step(length(fract(p/2.1)-.5),.09)*ridge; col=mix(col,vec3(1.,.9,.6),rv); id+=ridge*.02+blk*.05+blk*min(fr2,1.)*.02; L=.3+.45*f+blk*.25;`

// ---------------------------------------------------------------- the city, as five slabs across `axis`
const FACES = [[0, 0], [Math.PI, 0], [0, -HALF], [0, HALF], [HALF, 0], [-HALF, 0]].map(([x, z]) => new THREE.Euler(x, 0, z))
function city(axis, seed, mats, { solved = 0, skip = () => false, low = () => false, tall = 34 } = {}) {
  const r = rng(seed), S = Array.from({ length: 5 }, () => ({ b: [], t: [], p: [], c: [], s: [] })), v = new THREE.Vector3(), g = new THREE.Group()
  FACES.forEach((e, f) => {
    const rot = [e.x, e.y, e.z], at = (x, y, z) => { v.set(x, y, z).applyEuler(e); return [v.x, v.y, v.z] }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const u = (i - 2) * C, w = (j - 2) * C, m = at(u, H - C / 2, w), k = Math.round((axis === 'x' ? m[0] : m[2]) / C) + 2, q = S[k]
      const hue = solved || r() < .45 ? f : (r() * 6) | 0, col = HUE[hue]; q.p.push({ p: at(u, H - .3, w), s: [C - .5, .6, C - .5], r: rot, c: col })
      if (skip(f, i, j)) continue
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const lw = low(f, i, j), W = 6.6 + r() * 1.2, D = 6.6 + r() * 1.2, h = lw ? 2.4 + r() * 3.4 : 7 + r() * r() * tall, x = u + a * 8.35, z = w + b * 8.35, c = [col, col, '#2c2f8f', '#fff0d8', HUE[(hue + 1) % 6], '#5b2bb8'][(r() * 6) | 0]
        q.b.push({ p: at(x, H + h / 2, z), s: [W, h, D], r: rot, c }); q.t.push({ p: at(x, H + h + .3, z), s: [W + .9, .7, D + .9], r: rot, c: r() > .5 ? '#fff3d0' : col })
        if (!lw && r() > .45) { const h2 = 2 + r() * 8; q.b.push({ p: at(x, H + h + h2 / 2, z), s: [W * .62, h2, D * .62], r: rot, c }); q.t.push({ p: at(x, H + h + h2 + .2, z), s: [W * .7, .5, D * .7], r: rot, c: '#fff3d0' }) }
        else q.c.push({ p: at(x + 1, H + h + 4, z), s: [.35, 8, .35], r: rot }, { p: at(x - 1.4, H + h + 1.2, z + 1), s: [2.6, 1.8, 2.2], r: rot })
        if (r() > .35) q.s.push({ p: at(u + a * 4.5, H + 2.9 + r() * 2.4, z + (r() - .5) * 3), s: [.35, 1.24, 3.5], r: rot }) // shop signs over the kerb
      }
    }
  })
  g.slabs = S.map((q, k) => {
    const s = new THREE.Group(), d = (k - 2) * C, core = box(axis === 'x' ? C - .7 : H * 2 - 1, H * 2 - 1, axis === 'z' ? C - .7 : H * 2 - 1, mats.core, axis === 'x' ? d : 0, 0, axis === 'z' ? d : 0)
    add(s, core, instances(BOX, mats.road, q.p), instances(BOX, mats.trim, q.t), instances(BOX, mats.chrome, q.c), instances(BOX, mats.sign, q.s)); if (q.b.length) s.add(instances(BOX, mats.bld, q.b)); g.add(s); return s
  })
  return g
}

// ---------------------------------------------------------------- drawn things
const rr = (g, x, y, w, h, r, f, s, lw = 5) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill() } if (s) { g.strokeStyle = s; g.lineWidth = lw; g.stroke() } }
const IK = '#140d26'
function screenArt(g, w, h) { // one finished checkout, made to cross every seam
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#f7f9ff'); bg.addColorStop(1, '#dfe7ff'); g.fillStyle = bg; g.fillRect(0, 0, w, h)
  g.fillStyle = '#1b2fd0'; g.fillRect(0, 0, w, 118); g.fillStyle = '#ffc800'; g.beginPath(); g.arc(70, 59, 28, 0, 7); g.fill(); g.font = '46px Bangers'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText('SHOP', 116, 62); g.font = '700 32px "Comic Neue"';['Home', 'New', 'Orders'].forEach((t, i) => g.fillText(t, 330 + i * 140, 61)); rr(g, w - 230, 28, 190, 62, 31, '#ff2d87'); g.fillStyle = '#fff'; g.fillText('Cart', w - 170, 61)
  rr(g, 44, 158, 548, 690, 30, '#fff', IK, 6); const pg = g.createLinearGradient(0, 190, 0, 640); pg.addColorStop(0, '#ff8a12'); pg.addColorStop(1, '#ff2d87'); rr(g, 74, 188, 488, 440, 22, pg, IK, 5)
  g.strokeStyle = IK; g.lineCap = 'round'; g.lineWidth = 62; g.beginPath(); g.arc(318, 430, 138, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 42; g.stroke(); for (const x of [180, 456]) { rr(g, x - 42, 400, 84, 172, 36, '#1f6bff', IK, 9); rr(g, x - 20, 420, 14, 100, 7, '#bfe4ff') }
  g.fillStyle = IK; g.font = '56px Bangers'; g.fillText('Headphones', 78, 678); rr(g, 78, 722, 340, 18, 9, '#c3cbe8'); rr(g, 78, 754, 250, 18, 9, '#c3cbe8');['#ff2d87', '#1f6bff', '#12c9c0'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(104 + i * 62, 808, 22, 0, 7); g.fill(); g.strokeStyle = IK; g.lineWidth = i ? 3 : 8; g.stroke() })
  rr(g, 628, 158, 408, 690, 30, '#fff', IK, 6); g.fillStyle = IK; g.font = '56px Bangers'; g.fillText('Checkout', 660, 212)
  for (let i = 0; i < 3; i++) { const y = 262 + i * 104; rr(g, 660, y, 344, 84, 16, '#eef1ff', '#8c97c9', 4); g.fillStyle = ['#ff8a12', '#12c9c0', '#8a3cff'][i]; g.beginPath(); g.arc(704, y + 42, 22, 0, 7); g.fill(); rr(g, 744, y + 24, 190, 14, 7, '#7c86b8'); rr(g, 744, y + 48, 130, 12, 6, '#c3cbe8') }
  g.fillStyle = IK; g.font = '700 34px "Comic Neue"'; g.fillText('Delivery', 662, 612); rr(g, 902, 588, 102, 50, 25, '#12b886', IK, 4); g.fillStyle = '#fff'; g.beginPath(); g.arc(978, 613, 19, 0, 7); g.fill(); g.fillStyle = IK; g.fillText('Total', 662, 676); rr(g, 900, 664, 104, 24, 12, IK)
  rr(g, 660, 728, 344, 92, 46, '#ffc800', IK, 7); g.fillStyle = IK; g.font = '56px Bangers'; g.textAlign = 'center'; g.fillText('Pay now', 832, 778)
}
function iconArt(g, w, h) { // 24 little products
  const s = w / 6, bgs = ['#ff2d87', '#1f6bff', '#ffc800', '#12c9c0', '#8a3cff', '#ff8a12'], l = (...p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke() }, ci = (x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); f ? g.fill() : g.stroke() }, bx = (x, y, a, b, r = 10) => { rr(g, x, y, a, b, r, '#fff', IK, 9); g.fillStyle = IK }
  const D = [
    () => [70, 110, 90, 140].forEach((k, i) => bx(52 + i * 40, 200 - k, 30, k, 4)), () => { l([48, 70], [80, 70], [104, 160], [190, 160], [206, 92], [88, 92]); ci(116, 192, 13, 1); ci(180, 192, 13, 1) }, () => { bx(52, 64, 152, 140); g.fillRect(52, 64, 152, 34); for (let i = 0; i < 9; i++) g.fillRect(74 + (i % 3) * 42, 116 + (i / 3 | 0) * 28, 22, 14) },
    () => { bx(46, 62, 164, 104, 26); g.fillRect(74, 92, 106, 12); g.fillRect(74, 120, 70, 12); l([86, 166], [78, 204], [122, 168]) }, () => { g.beginPath(); g.moveTo(128, 212); g.bezierCurveTo(50, 130, 70, 50, 128, 50); g.bezierCurveTo(186, 50, 206, 130, 128, 212); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.fillStyle = IK; ci(128, 108, 22, 1) }, () => { bx(44, 66, 168, 124, 20); g.beginPath(); g.moveTo(108, 98); g.lineTo(108, 160); g.lineTo(162, 129); g.fill() },
    () => { bx(48, 90, 160, 78, 39); ci(168, 129, 28, 1) }, () => { for (let i = 0; i < 3; i++) bx(56, 54 + i * 56, 144, 38, 8) }, () => { bx(48, 58, 160, 144, 6); l([48, 104], [208, 104]); l([48, 152], [208, 152]); l([108, 58], [108, 202]) }, () => { g.fillStyle = '#fff'; ci(128, 94, 40, 1); ci(128, 94, 40); g.beginPath(); g.arc(128, 216, 74, Math.PI, 0); g.closePath(); g.fill(); g.stroke() },
    () => { g.fillStyle = '#fff'; ci(114, 112, 54, 1); ci(114, 112, 54); g.lineWidth = 22; l([156, 154], [202, 202]) }, () => { g.beginPath(); g.moveTo(66, 178); g.quadraticCurveTo(82, 160, 82, 116); g.arc(128, 112, 46, Math.PI, 0); g.quadraticCurveTo(174, 160, 190, 178); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke(); g.fillStyle = IK; ci(128, 200, 14, 1) },
    () => { g.lineWidth = 14; g.beginPath(); g.arc(128, 104, 38, Math.PI, 0); g.stroke(); bx(70, 104, 116, 98, 12); g.fillRect(120, 134, 16, 36) }, () => { bx(44, 74, 168, 112, 8); l([48, 80], [128, 140], [208, 80]) }, () => { bx(46, 62, 164, 134, 8); g.beginPath(); g.moveTo(58, 184); g.lineTo(108, 118); g.lineTo(140, 154); g.lineTo(162, 132); g.lineTo(198, 184); g.fill(); ci(170, 96, 14, 1) }, () => { g.lineWidth = 16; l([100, 182], [100, 76], [186, 60], [186, 166]); ci(82, 184, 22, 1); ci(168, 168, 22, 1) },
    () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -HALF + i * Math.PI / 5, r = i % 2 ? 36 : 84; g[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 132 + Math.sin(a) * r) } g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke() }, () => { g.fillStyle = '#fff'; ci(128, 128, 76, 1); ci(128, 128, 76); g.lineWidth = 14; l([128, 80], [128, 130], [164, 148]) }, () => { bx(44, 60, 168, 140, 8); g.lineWidth = 14; l([62, 172], [100, 130], [136, 150], [192, 86]) }, () => { g.lineWidth = 34; g.strokeStyle = '#fff'; ci(128, 128, 62); g.strokeStyle = IK; g.beginPath(); g.arc(128, 128, 62, -HALF, 1.2); g.stroke() },
    () => { g.lineWidth = 20; l([92, 82], [48, 128], [92, 174]); l([164, 82], [208, 128], [164, 174]); l([146, 70], [110, 186]) }, () => { bx(44, 88, 168, 108, 8); bx(44, 64, 76, 34, 8); g.fillStyle = '#fff'; g.fillRect(50, 92, 150, 20) }, () => { g.beginPath(); g.moveTo(128, 204); g.bezierCurveTo(10, 118, 66, 40, 128, 92); g.bezierCurveTo(190, 40, 246, 118, 128, 204); g.fillStyle = '#fff'; g.fill(); g.stroke() }, () => [88, 128, 168].forEach((y, i) => { g.lineWidth = 12; l([50, y], [206, y]); g.fillStyle = '#fff'; ci(86 + i * 40, y, 17, 1); g.lineWidth = 8; ci(86 + i * 40, y, 17) })]
  D.forEach((f, i) => { const x = i % 6, y = i / 6 | 0; g.save(); g.scale(s / 256, s / 256); g.translate(x * 256, y * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); const b = bgs[(i * 5 + y * 2) % 6], G = g.createLinearGradient(0, 0, 60, 256); G.addColorStop(0, '#fff'); G.addColorStop(.3, b); G.addColorStop(1, b); g.fillStyle = G; g.fillRect(0, 0, 256, 256); g.strokeStyle = IK; g.lineWidth = 16; g.strokeRect(8, 8, 240, 240); g.fillStyle = g.strokeStyle = IK; g.lineWidth = 11; g.lineJoin = g.lineCap = 'round'; f(); g.restore() })
}
function splashArt(g, w, h) { // the cover. anything in a plain grey is foil
  const cx = w * .5, cy = h * .47, r = rng(8), R = w; g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.2832, d = .05 + r() * .02, k = 90 + (i % 2) * 90 + r() * 40 | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - d) * R, cy + Math.sin(a - d) * R); g.lineTo(cx + Math.cos(a + d) * R, cy + Math.sin(a + d) * R); g.fill() }
  g.fillStyle = IK; for (let i = 0; i < 90; i++) { const a = r() * 6.2832, d = .002 + r() * .007, q = h * (.42 + r() * .25); g.beginPath(); g.moveTo(cx + Math.cos(a) * q * 1.25, cy + Math.sin(a) * q); g.lineTo(cx + Math.cos(a - d) * R, cy + Math.sin(a - d) * R); g.lineTo(cx + Math.cos(a + d) * R, cy + Math.sin(a + d) * R); g.fill() }
  // the burst, then the exploding cube
  const star = (n, a, b, f, s) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const t = i / n / 2 * 6.2832, q = i % 2 ? a : b * (.86 + ((i * 37) % 11) / 38); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * q * 1.3, cy + Math.sin(t) * q) } g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = IK; g.lineWidth = s; g.stroke() } }
  star(19, 330, 505, '#ff2d87', 14); star(19, 270, 420, '#ffc800', 10); star(19, 200, 330, '#fff8d8')
  const U = 78, iso = (x, y, z) => [cx + (x - z) * U * .9, cy - 30 + (x + z) * U * .48 - y * U], quad = (p, f, lw = 7) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fillStyle = f; g.fill(); g.strokeStyle = IK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke() }
  const cols = ['#ff2d87', '#1f6bff', '#ffc800', '#12c9c0', '#8a3cff', '#ff8a12'], li = c => { const q = new THREE.Color(c).lerp(new THREE.Color('#fff'), .5); return '#' + q.getHexString() }, dk = c => '#' + new THREE.Color(c).lerp(new THREE.Color('#1a0b52'), .5).getHexString(), n = 1.13
  for (let y = -1; y <= 1; y++) for (let s = -2; s <= 2; s++) for (let x = -1; x <= 1; x++) { const z = s - x; if (z < -1 || z > 1) continue; const k = .5, X = x * n, Y = y * n, Z = z * n, c = cols[Math.abs(x * 7 + y * 5 + z * 11 + 20) % 6], c2 = cols[Math.abs(x * 3 + y * 8 + z * 5 + 22) % 6], c3 = cols[Math.abs(x * 5 + y * 3 + z * 7 + 24) % 6], v = (a, b, d) => iso(X + a * k, Y + b * k, Z + d * k)
    const f1 = g.createLinearGradient(...v(-1, 1, 1), ...v(1, -1, 1)); f1.addColorStop(0, '#fff'); f1.addColorStop(.35, c); f1.addColorStop(1, dk(c)); const f2 = g.createLinearGradient(...v(1, 1, 1), ...v(1, -1, -1)); f2.addColorStop(0, c2); f2.addColorStop(1, dk(dk(c2)))
    quad([v(-1, 1, 1), v(1, 1, 1), v(1, -1, 1), v(-1, -1, 1)], f1); quad([v(1, 1, 1), v(1, 1, -1), v(1, -1, -1), v(1, -1, 1)], f2); quad([v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1)], li(c3))
    const q = (a, b, a2, b2) => quad([v(a, b, 1), v(a2, b, 1), v(a2, b2, 1), v(a, b2, 1)], '#fff', 3); if ((x + y + 3) % 3 === 0) { q(-.6, .5, .6, .1); q(-.6, -.2, .2, -.45) } else if ((x + y + 3) % 3 === 1) q(-.6, .2, .6, -.3); else { q(-.6, .6, -.1, -.5); q(.1, .6, .6, -.5) }
    g.strokeStyle = IK; g.lineWidth = 2.5; for (let t = 0; t < 9; t++) { const m = t / 9, A = v(1, 1 - 2 * m, .9), B = v(1, .4 - 1.4 * m, .9 - 1.7 * (1 - m * .5)); g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.stroke() } }
  // lettering: arched, block shadow, chrome face, foil edge
  const T = (s, y, size, arc, seq) => { g.font = `${size}px Bangers`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const W = [...s].map(c => g.measureText(c).width * 1.03), tot = W.reduce((a, b) => a + b, 0); for (const fn of seq) { let x = -tot / 2; [...s].forEach((c, i) => { const m = x + W[i] / 2, t = m / tot * 2; g.save(); g.translate(cx + m, y + t * t * arc); g.rotate(t * arc / 330); g.scale(1, 1 + t * t * .28); fn(c, size); g.restore(); x += W[i] }) } }
  const chr = (c, z) => { const f = g.createLinearGradient(0, -z * .42, 0, z * .42); f.addColorStop(0, '#0f3fd8'); f.addColorStop(.42, '#d6f4ff'); f.addColorStop(.5, '#ffffff'); f.addColorStop(.52, '#5a1470'); f.addColorStop(.72, '#ff5a1e'); f.addColorStop(1, '#ffe84a'); g.fillStyle = f; g.fillText(c, 0, 0) }
  T('RUBRIXCODE', 172, 300, 46, [c => { g.strokeStyle = IK; g.lineWidth = 64; for (let k = 0; k < 30; k += 5) g.strokeText(c, k * .6, k) }, c => { g.strokeStyle = '#ff2d87'; g.lineWidth = 40; for (let k = 0; k < 24; k += 4) g.strokeText(c, k * .5, k) }, c => { g.strokeStyle = '#c9c9c9'; g.lineWidth = 34; g.strokeText(c, 0, 0) }, c => { g.strokeStyle = IK; g.lineWidth = 13; g.strokeText(c, 0, 0) }, chr])
  g.save(); g.translate(cx, h - 150); g.rotate(-.025); g.beginPath(); g.moveTo(-w * .47, -58); g.lineTo(w * .47, -76); g.lineTo(w * .45, 0); g.lineTo(w * .475, 70); g.lineTo(-w * .475, 62); g.lineTo(-w * .45, 4); g.closePath(); g.fillStyle = '#ffc800'; g.fill(); g.strokeStyle = IK; g.lineWidth = 13; g.stroke(); g.font = '124px Bangers'; g.textAlign = 'center'; g.fillStyle = IK; g.fillText('FRONTEND ENGINEER', 0, 4); g.restore()
  const tag = (x, y, a, b, f, rot) => { g.save(); g.translate(x, y); g.rotate(rot); rr(g, -150, -74, 300, 148, 12, f, IK, 11); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '86px Bangers'; g.fillText(a, 0, -20); g.font = '42px Bangers'; g.fillText(b, 0, 44); g.restore() }
  tag(202, h - 390, '20+', 'client products', '#1f3be0', -.09); tag(w - 202, h - 390, '2024', 'to now', '#d3125f', .08)
  g.strokeStyle = '#fff'; g.lineWidth = 34; g.strokeRect(0, 0, w, h); g.strokeStyle = IK; g.lineWidth = 10; g.strokeRect(20, 20, w - 40, h - 40)
}
const sign = (text, w, h, { bg, size = 300, fill = '#fff6d8', st = IK } = {}) => canvasTex(w, h, g => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h) } g.font = `${size}px Bangers`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = st; g.lineWidth = size * .13; g.strokeText(text, w / 2, h * .54); g.fillStyle = fill; g.fillText(text, w / 2, h * .54) })

const STYLE = {
  lineW: 1.12, plates: .7, glow: false, focus: [1, 1, 1], uniforms: { uSky: { value: new THREE.Matrix3() } },
  defs: `uniform mat3 uSky;
    vec3 ramp(float h){ vec3 c=mix(vec3(1.,.95,.5),vec3(1.,.52,.1),smoothstep(0.,.10,h)); c=mix(c,vec3(.98,.12,.5),smoothstep(.08,.27,h)); c=mix(c,vec3(.42,.08,.82),smoothstep(.24,.5,h)); return mix(c,vec3(.05,.10,.55),smoothstep(.45,.95,h)); }`,
  sky: `vec3 sky(vec3 d0,vec2 p){ vec3 d=normalize(uSky*d0); float h=d.y; float az=atan(d.x,-d.z); vec3 c;
    if(h>0.){ c=ramp(h); vec2 q=vec2(az*2.2,h*6.); float n=fbm(q+vec2(uT*.01,3.)+vec2(0.,az)); float m=smoothstep(.5,.62,n)*smoothstep(.02,.12,h); vec3 cl=mix(ramp(h*.35)+.12,vec3(.32,.05,.55),smoothstep(.72,.5,n));
      c=mix(c,cl,m*.85); c=mix(c,vec3(.10,.03,.25),hatch(p,.5+az*.6,8.*S,smoothstep(.5,.56,n)*smoothstep(.66,.56,n)*.75)*step(.03,h)); }
    else { float g=-h; c=mix(vec3(.98,.35,.42),vec3(.35,.07,.62),smoothstep(0.,.16,g)); c=mix(c,vec3(.04,.08,.42),smoothstep(.12,.5,g)); float n=vn(vec2(az*7.,g*30./(g+.15)))*.6+vn(vec2(az*15.,g*60./(g+.15)))*.4; c=mix(c,vec3(1.,.6,.45),step(.62,n)*smoothstep(.5,.02,g)*.8); c=mix(c,vec3(.05,.02,.2),hatch(p,0.,7.*S,smoothstep(.42,.3,n)*.6*smoothstep(.75,.2,g)));
      float an=atan(d.z,d.x); float sp=an*11.; float sk=h11(floor(sp)+.5); c=mix(c,mix(vec3(.45,.1,.8),vec3(.1,.6,1.),step(.6,sk)),step(.45,sk)*smoothstep(.5,.3,abs(fract(sp)-.5)+.1)*smoothstep(.45,.8,g)*.75); float ray=step(.5,fract(an*3.5)); c=mix(c,mix(vec3(1.,.25,.55),vec3(1.,.8,.2),ray),smoothstep(.72,.88,g)); c=mix(c,vec3(1.,.99,.93),smoothstep(.945,.97,g+ray*.012)); }
    // the low star everything runs towards: airbrushed flare, hard rays
    vec2 s=vec2(az,h-.055); float r=length(s); float an=atan(s.y,s.x); float ry=smoothstep(.55,.95,abs(sin(an*9.+.3)))*smoothstep(.62,.08,r); c=mix(c,vec3(1.,.93,.55),ry*.5*step(0.,h)); c=mix(c,vec3(1.,.98,.82),smoothstep(.17,.05,r)); c+=vec3(1.,.8,.5)*.05/(abs(h)*14.+.05+abs(az)*.25)*.6;
    return c; }`,
  world: `vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){ if(L>1.5) return b; float l=clamp(L,0.,1.);
    float at=smoothstep(70.,430.,d); vec3 c=mix(b*vec3(.4,.2,.66)+vec3(.05,.0,.12),b,smoothstep(.16,.62,l)); c=mix(c,min(b*1.12+vec3(.26,.2,.08),1.),smoothstep(.7,1.,l)); c=mix(vec3(lum(c)),c,1.22);
    c=mix(c,vec3(.15,.72,1.),smoothstep(.5,.9,-n.x)*.32*(1.-at));                      // the cold kicker light
    vec3 k=vec3(.06,.02,.16); float ha=smoothstep(.62,.2,l),hb=smoothstep(.4,.1,l); c=mix(c,k,hatch(p,.95,6.5*S,ha*.72)*(1.-at)); c=mix(c,k,hatch(p,-.55,6.5*S,hb*.66)*(1.-at)); c=mix(c,k,smoothstep(.1,.06,l)*(1.-at));
    c=mix(c,vec3(1.),hatch(p,.95,9.*S,smoothstep(.86,.97,l)*step(l,.995)*.3)*(1.-at)*.8);
    vec3 air=mix(vec3(.95,.25,.5),vec3(.45,.12,.75),smoothstep(100.,400.,d)); c=mix(c,air+b*.22,at*.62); return clamp(c,0.,1.); }`,
  line: `vec3 lineCol(float d){ return mix(vec3(.045,.02,.10),vec3(.42,.05,.5),smoothstep(70.,380.,d)); }`,
  post: `vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){ if(he>.5||raw>.5) return c; vec2 u=p/uRes; c*=mix(vec3(.84,.78,1.),vec3(1.),smoothstep(0.,.3,min(min(u.x,1.-u.x)*1.6,min(u.y,1.-u.y)*1.3))); return c; }`,
}

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(97); scene.add(cam)
  const lt = new THREE.Vector3(.42, .85, .55), M = o => ink({ light: lt, ...o }), D = CHROME
  const mats = {
    bld: M({ color3: '#ffe45a', glsl: BLD }), road: M({ glsl: ROAD, side: 0 }), trim: M({}),
    sign: M({ glsl: SIGN }), chrome: M({ defs: D, glsl: `col=chrome(N,vW,vL); L=max(L,.66);` }), core: M({ color: '#2a1b7a', color2: '#140b3d', color3: '#ff2d87', defs: D, glsl: CORE }),
  }
  const chrome = mats.chrome, dark = M({ color: '#1b1145' }), yel = M({ color: '#ffc800' }), pink = M({ color: '#ff2d87' })

  // ---- one: the face you start on. The middle slab holds still under your feet; the world turns round it.
  const piv = new THREE.Group(), one = new THREE.Group(); piv.position.z = -52; one.position.z = 52; piv.add(one); scene.add(piv)
  const c1 = city('x', 23, mats, { skip: (f, i, j) => f === 0 && i === 2 && j === 0, low: (f, i) => f === 0 && i === 2 }); c1.position.y = -H; one.add(c1)
  // the tower at the end of the street
  const TH = 64, tw = new THREE.Group(); tw.position.set(0, 0, -52); one.add(tw)
  const facade = M({ color: '#5a22d6', color2: '#ff2d87', color3: '#ffe45a', defs: D, glsl: `
    if(vNl.z>.5){ vec2 p=vL.xy; vec2 cs=vec2(3.,4.); vec2 c=p/cs+vec2(.5,0.),k=floor(c),f=fract(c); float r=h21(k+3.); float m=step(.14,f.x)*step(f.x,.86)*step(.14,f.y)*step(f.y,.88); float lit=step(.62,r);
      col=mix(uColor,uColor2,vUv2.y); vec3 g=mix(vec3(.04,.12,.5),vec3(.45,.95,1.),fract(f.y*.9+f.x*.35+r*.3)); g=mix(g,mix(vec3(1.,.5,.1),uColor3,f.y),lit); float gl=step(.9,fract(f.x*.8+f.y*.5+r)); g=mix(g,vec3(1.),gl*.8); float mull=step(abs(f.x-.5),.03)+step(abs(f.y-.62),.025);
      g=mix(g,uColor*.5,min(mull,1.)); col=mix(col,g,m); id+=m*(.02+.03*r)+m*mull*.01; float sl=step(.88,f.y)+step(f.y,.1); col=mix(col,vec3(1.,.85,.6),sl*.7); L=mix(.62,.9,m)-.25*(1.-vUv2.y)*(1.-m); }
    else L+=(vUv2.y-.6)*.6;` })
  add(tw, box(24, TH, 8, facade, 0, TH / 2, -4), box(1.2, TH + 2, 1.4, chrome, -12, TH / 2, .1), box(1.2, TH + 2, 1.4, chrome, 12, TH / 2, .1), box(26, 1.4, 9.4, yel, 0, TH + .6, -4)); for (let i = 0; i < 4; i++) tw.add(box(5, .5, 1, pink, i % 2 ? 9 : -9, 15 + i * 13, .5))
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), M({ pat: 4, map: sign('RUBRIXCODE', 1024, 256, { size: 215, bg: '#160d3f', fill: '#ffe45a', st: '#ff2d87' }), flat: 1 })); nm.position.set(0, 25, .5); tw.add(nm, box(23, 6.5, .4, chrome, 0, 25, .2))
  const decal = (t, z, w, h, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M({ pat: 4, map: sign(t, 512, 512 * h / w | 0, o), flat: 1 })); m.rotation.x = -HALF; m.position.set(0, .04, z); one.add(m) }
  decal('2024', 37, 6.4, 5.4, { size: 260 }); decal('TO', 6, 6, 4.6, { size: 260 }); const ride = new THREE.Group(); ride.position.set(0, 0, -17); one.add(ride); { const now = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.2), M({ pat: 4, map: sign('NOW', 768, 556, { size: 400, bg: '#ff2d87', fill: '#ffe45a' }), flat: 1 })); now.position.set(0, 2.7, 11.04); add(ride, now, box(6.4, 5.2, 22, M({ color: '#1f6bff', color3: '#ffe45a', glsl: BLD }), 0, 2.6, 0), box(7, .5, 22.8, M({ color: '#ffc800', color2: '#ff7a12', color3: '#fff3c4', glsl: `if(vNl.y>.5){ vec2 p=vL.xz; float ch=fract((abs(p.x)*.9-p.y)/5.2); float a=step(ch,.36)*step(abs(p.x),2.3); col=mix(uColor,uColor2,smoothstep(-11.,11.,p.y)*.75); col=mix(col,uColor3,a); id+=a*.03; float rim=step(3.,abs(p.x)); col=mix(col,mix(vec3(.08,.04,.16),vec3(1.,.8,.05),step(.5,fract((p.x+p.y)/1.3))),rim); id+=rim*.05; float fade=step(fwidth(p.x),.12); vec2 g=abs(fract(p/.42)-.5); float st=step(g.x+g.y,.16)*(1.-a)*(1.-rim)*fade; col=mix(col,col*.62,st); float pl=step(abs(fract(p.y/3.8)-.5),.012); col=mix(col,vec3(.1,.04,.2),pl); L=.78-.3*smoothstep(1.2,3.,abs(p.x))*(1.-a); }` }), 0, 5.3, 0)); for (const x of [-3.3, 3.3]) ride.add(box(.18, .18, 22.8, chrome, x, 6.2, 0)); for (let i = 0; i < 14; i++) ride.add(box(.14, .8, .14, chrome, i % 2 ? 3.3 : -3.3, 5.9, -10.8 + (i >> 1) * 3.6)) }
  // a switch lying across the road, to vault and to flip
  const sw = new THREE.Group(); sw.position.set(0, .75, 21); one.add(sw); const cap = (rad, l, m) => { const q = new THREE.Mesh(new THREE.CapsuleGeometry(rad, l, 8, 20), m); q.rotation.z = HALF; return q }, swM = M({ color: '#7a86c8', color2: '#19d39a', uniforms: { uOn: { value: 0 } }, defs: 'uniform float uOn;', glsl: 'col=mix(uColor,uColor2,uOn);' }), knob = new THREE.Mesh(new THREE.SphereGeometry(.92, 24, 16), chrome); add(sw, cap(.75, 5, swM), knob)

  // ---- two: the whole cube, five slabs turning like a lock
  const piv2 = new THREE.Group(), two = new THREE.Group(); piv2.position.z = -52; two.position.z = 52; piv2.add(two); scene.add(piv2)
  const c2 = city('z', 51, mats, { tall: 17, skip: (f, i, j) => f === 0 && i === 2 && j < 2, low: (f, i) => f === 0 && i === 2 }); c2.position.set(0, Y2 - H, -251); two.add(c2)
  // the screen that will not line up: three rows round one post
  const scr = canvasTex(1080, 900, screenArt), pull = new THREE.Group(); scene.add(pull); const uDone = { value: 0 }, rows = [0, 1, 2].map(i => {
    const m = box(18, 4.94, 18, M({ map: scr, color: '#ffffff', uniforms: { uRow: { value: i }, uDone }, defs: 'uniform float uRow,uDone;', glsl: `
      vec2 q=vUv2; float side=vNl.z>.5?0.:(vNl.x>.5?1.:(vNl.z<-.5?2.:3.)); if(abs(vNl.y)>.5){ col=vec3(.12,.07,.32); vec2 g=abs(fract(vL.xz/3.)-.5); if(max(g.x,g.y)>.45) col=vec3(1.,.17,.53); L=.6; } else {
      float rw=mod(uRow+side,3.); q.y=(2.-rw+q.y)/3.; if(side>.5) q.x=fract(q.x+.5*side); col=texture(uMap,q).rgb; col=side<.5?col:col*mix(vec3(1.),vec3(.7,.8,1.),.6); L=side<.5?1.:.75; if(side<.5&&uDone>.5) raw=1.; }` }), 0, Y2 + 14 - i * 5, -305); pull.add(m)
    const lug = new THREE.Group(); lug.position.set(i === 2 ? 11 : -11, 0, 7); lug.add(box(5, .7, .7, chrome), new THREE.Mesh(new THREE.TorusGeometry(1, .28, 10, 24), chrome)); lug.children[1].position.x = i === 2 ? 3 : -3; m.add(lug); m.lug = lug.children[1]; return m })
  add(pull, box(21, 1.6, 21, chrome, 0, Y2 + .6, -305), box(21, 1.4, 21, pink, 0, Y2 + 17.4, -305), box(1.6, 16, 1.6, yel, 0, Y2 + 9, -305)); for (const x of [-8.5, 8.5]) pull.add(cyl(.12, .12, 9, chrome, x, Y2 + 22, -297))
  scene.add(box(3.4, 3.1, 3.4, yel, 0, Y2 + 1.55, -279)); const plinth = scene.children.at(-1), pl2 = box(4, .4, 4, chrome, 0, Y2 + 3, -279); scene.add(pl2)
  // your handle
  const bar = new THREE.Group(); cam.add(bar); { const b = cyl(.017, .017, .62, M({ id: 2.6, color: '#d7e6ff', defs: D, glsl: 'col=chrome(N,vW,vL*20.); L=.7;' })); b.rotation.z = HALF; bar.add(b); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.031, 16, 12), M({ id: 2.7, color: '#ff2d87' })); e.position.x = s * .31; bar.add(e) } bar.add(box(.06, .05, .05, M({ id: 2.7, color: '#ff2d87' }), 0, 0, -.03)) }
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(10, 1, 1, 8, 1), M({ color: '#ff2d87', id: 2.5 })); rope.frustumCulled = false; scene.add(rope)

  // ---- twenty four small products
  const N = 24, stair = k => [2.6 * Math.sin(k * .5), Y2 + 2.2 + 3.4 * Math.sin(Math.PI * clamp(k / 23)), -299 - 5.2 * k], art = canvasTex(1536, 1024, splashArt), icons = canvasTex(1536, 1024, iconArt), uFoil = { value: 0 }, uTk = { value: 0 }
  const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M({ map: icons, uniforms: { uArt: { value: art }, uFoil, uTk }, defs: D + 'uniform sampler2D uArt; uniform float uFoil,uTk;', glsl: `
    vec2 cell=vec2(floor(vTint.x*6.),floor(vTint.y*4.)); float lit=vTint.z; vec2 a=(cell+vec2(vUv2.x,1.-vUv2.y))/vec2(6.,4.); a.y=1.-a.y; vec3 ch=chrome(N,vW,vL);
    if(vNl.x>.5&&uFoil>.01){ vec4 t=texture(uArt,a); col=t.rgb; float mx=max(t.r,max(t.g,t.b)),mn=min(t.r,min(t.g,t.b)); float f=step(mx-mn,.035)*step(.2,mx)*step(mx,.93); vec2 q=a*vec2(6.,4.);
      if(f>.5){ vec3 V=normalize(vW-cameraPosition); vec2 g=q*vec2(4.,4.); g.x+=g.y*.5; vec2 i=floor(g),fr=fract(g); float tr=step(fr.x,fr.y); float rr=h21(i+tr*31.); float hu=mx*1.3+V.x*1.9+V.y*1.5+rr*.22+uTk*.035; vec3 rb=.55+.5*cos(6.2832*(hu+vec3(0.,.33,.67))); float sh=pow(.5+.5*sin(hu*7.+rr*2.),4.),dk=pow(.5+.5*sin(hu*5.+2.),3.); col=mix(rb,vec3(1.),sh*.85); col=mix(col,vec3(.10,.04,.36),dk*.72); col=mix(col,vec3(1.,.97,.86),smoothstep(.93,1.,sin((q.x+q.y*.7)*1.3+V.x*5.+uTk*.05))*.8); }
      vec2 se=min(vUv2,1.-vUv2); float sw=step(min(se.x,se.y),.0055); col=mix(col,vec3(.06,.02,.16),sw*.85); L=1.6; id=.5; }
    else { vec3 t=texture(uMap,a).rgb; float e=step(.46,max(abs(vUv2.x-.5),abs(vUv2.y-.5))); vec3 off=mix(vec3(.16,.10,.42)*(.6+vUv2.y*.6),ch,.22+e*.6); off=mix(off,vec3(.5,.42,.85),(1.-smoothstep(.1,.3,lum3(t)))*.5*(1.-e)); col=mix(off,min(t*1.06+.04,1.),lit); L=mix(L,1.6,step(.5,lit)); if(abs(vNl.y)>.5||vNl.z>.5){} else if(lit>.5) col*=vec3(.78,.62,.9); }` .replace('lum3(t)', 'dot(t,vec3(.33))') }), N)
  { const c = new THREE.Color(); for (let i = 0; i < N; i++) cubes.setColorAt(i, c.setRGB((i % 6 + .5) / 6, ((i / 6 | 0) + .5) / 4, 0)) } cubes.frustumCulled = false; scene.add(cubes)
  const o3 = new THREE.Object3D(), wall = new THREE.Matrix4(), wm = new THREE.Matrix4(), hinge = new THREE.Vector3(0, Y2 + .2, -450), pA = new THREE.Vector3(), pB = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), eu = new THREE.Euler()

  // ---- three: the same cube, solved. One colour to a face.
  const c3 = city('z', 77, mats, { solved: 1, skip: (f, i, j) => f === 0 && i === 2, low: () => false }); c3.position.set(0, Y2 - H, -395); scene.add(c3)
  // the key: a cube small enough to hold
  const key = new THREE.Group(), kt = new THREE.Group(), kb = new THREE.Group(); cam.add(key); key.add(kt, kb); { const s = .046, km = M({ id: 2.6, defs: D, glsl: `vec3 a=abs(vNl); col=vTint*mix(vec3(.5,.32,.8),vec3(1.1),vUv2.y); vec2 q=vUv2-.5; float m; if(a.y>.5) m=step(max(abs(q.x),abs(q.y)),.24); else { m=step(length(vec2(max(abs(q.x)-.16,0.),q.y)),.2); } col=mix(col,mix(vec3(1.,.95,.6),vec3(.35,.85,1.),step(.5,fract(vTint.r*7.+0.))),m); if(max(abs(q.x),abs(q.y))>.45) col=chrome(N,vW,vL*30.);` }), li = ys => { const l = []; for (const y of ys) for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) l.push({ p: [x * s, y * s, z * s], s: [s * .95, s * (.95 + (y === 1 ? r() * .9 : 0)), s * .95], c: HUE[(r() * 6) | 0] }); return l }
    kt.add(instances(BOX, km, li([1])), box(s * 2.9, s * .9, s * 2.9, M({ id: 2.8, color: '#4b1fb0' }), 0, s, 0)); kb.add(instances(BOX, km, li([0, -1])), box(s * 2.9, s * 1.9, s * 2.9, M({ id: 2.8, color: '#4b1fb0' }), 0, -s / 2, 0)) }

  // loose cubies in the air, for depth
  const deb = []; for (let i = 0; i < 70; i++) { const z = 60 - i * 9, a = r() * 6.28, d = 85 + r() * 130, s = 3 + r() * 11; deb.push({ p: [Math.cos(a) * d, Math.sin(a) * d * .8, z], s: [s, s, s], r: [r() * 3, r() * 3, r() * 3], c: HUE[(r() * 6) | 0] }) } scene.add(instances(BOX, mats.bld, deb))

  const st = (t, h, o) => { const s = sticker(sfxTex(t, o), h); scene.add(s); return s }
  const s1 = st('KRRRUNNNCH', 6.8, { fill: '#ffe45a', fill2: '#ff5a1e', seed: 6 }), s2 = st('THOOM', 9, { fill: '#fff', fill2: '#ff2d87', seed: 4 }), s3 = st('KLAK!', 3.2, { fill: '#7af0ff', fill2: '#1f6bff', seed: 8 }), s4 = st('KLAK!!', 3.6, { fill: '#ffe45a', fill2: '#ff2d87', seed: 3 }), s5 = st('CLICK!', 5, { fill: '#fff', fill2: '#ffc800', seed: 12 }), s6 = st('SLAMMM', 5, { fill: '#7af0ff', fill2: '#8a3cff', seed: 5 })
  s1.position.set(1.2, 12.5, -36); s2.position.set(-7, 9, -86); s3.position.set(2.6, Y2 + 5.6, -222); s4.position.set(-2.6, Y2 + 5.6, -250); s5.position.set(-11, Y2 + 4, -293); s6.position.set(7.5, Y2 + 6.6, -463)
  const R = hand(1), L = hand(-1); cam.add(R, L)

  // ---- your head. [u, x, y, z, pitch, yaw, roll, fov]
  const E = Y2 + 1.75, path = track([
    [0, 0, 1.75, 52, .17, 0, .02, 74], [.055, 0, 1.75, 27, .15, 0, 0, 76], [.07, .3, 2.9, 21, .06, 0, -.1, 78], [.085, 0, 1.65, 15, .14, 0, .03, 76], [.108, 0, 1.6, 6, .2, 0, 0, 78], [.124, 0, 8.6, -4.5, .02, 0, -.03, 84], [.134, 0, 7.1, -8, .06, 0, .02, 86], [.165, 0, 7.05, -12.5, .12, .05, .1, 96], [.2, 0, 7.1, -20, .12, -.04, -.08, 94], [.212, 0, 7.6, -27, .1, 0, 0, 86], [.228, 0, 1.55, -37, .26, 0, 0, 80],
    [.25, 0, 1.9, -47.5, .42, 0, 0, 82], [.268, 0, 2.7, -51, .3, 0, .04, 94], [.29, 0, 2.1, -58, -.12, 0, -.04, 92], [.305, 0, 1.75, -66, -.1, 0, 0, 86], [.345, 0, 1.75, -110, -.12, 0, 0, 88], [.355, 0, 1.6, -115.5, -.1, 0, 0, 84],
    [.372, -12, 48, -116, -.5, -.05, .06, 84], [.388, -26, 84, -112, -.76, -.13, .04, 84], [.402, -24, 76, -124, -.84, -.12, .02, 84], [.427, -3, 6, -184, -.62, 0, -.06, 98], [.44, 0, E - .5, -197, -.12, 0, 0, 90], [.452, 0, E, -204, .06, 0, 0, 82], [.462, 0, E + 1.8, -210, .02, .02, .06, 88], [.472, 0, E - .3, -217, .0, 0, 0, 86],
    [.488, 0, E, -231, .05, 0, 0, 82], [.496, 0, E + 2, -237, .02, -.02, -.07, 88], [.506, 0, E - .3, -244, .02, 0, 0, 86], [.522, 0, E, -262, .12, 0, 0, 78], [.534, 0, E + 3.6, -274, .12, 0, 0, 74], [.545, 0, E + 3.2, -279, .2, 0, 0, 66], [.655, 0, E + 3.2, -279, .2, 0, 0, 66],
    [.67, 0, E + 3.6, -290, .1, 0, 0, 78], [.682, 0, Y2 + 5, -299, -.1, 0, 0, 82]])
  const path2 = track([[.785, 2.6 * Math.sin(11.5), Y2 + 4.8, -418.6, -.05, 0, 0, 84], [.797, 0, E + 1.2, -428, .1, 0, 0, 80], [.806, 0, E - .5, -432, .16, 0, 0, 76], [.82, 0, E, -434, .36, 0, 0, 72], [.85, 0, E, -434, .34, 0, 0, 70], [.876, 0, E, -434.6, .36, 0, 0, 76], [.886, 0, E, -436, .39, 0, 0, 71], [.912, 0, E, -436.4, .39, 0, 0, 70], [.922, 0, E - .1, -435, .16, 0, 0, 78], [.935, 0, E + .45, -443, -.16, 0, 0, 84],
    [.952, 0, E + 4.2, -459, -.3, 0, .05, 92], [.963, 0, E + 5.4, -471, -.85, .02, .1, 100], [.975, 0, E - 8, -480, -1.42, .04, .16, 106], [1, 0, E - 105, -487, -1.62, .05, .3, 112]])
  const hr = track([[0, .25, -.27, -.5, .5, .25, -1.1, ...P.fist], [.058, .25, -.27, -.5, .5, .25, -1.1, ...P.fist], [.067, .17, -.3, -.5, .25, .1, -.1, ...P.open], [.074, .2, -.36, -.42, .4, .1, -.1, ...P.open], [.09, .25, -.27, -.5, .5, .25, -1.1, ...P.fist], [.12, .25, -.25, -.5, .5, .2, -.9, ...P.fist], [.14, .4, -.1, -.6, .25, -.3, .15, ...P.open], [.2, .42, -.14, -.6, .3, -.3, .1, ...P.open], [.225, .25, -.25, -.5, .5, .25, -1, ...P.fist],
    [.243, .2, -.1, -.6, .9, .1, -.1, ...P.reach], [.253, .17, -.06, -.6, 1.3, .05, 0, ...P.open], [.268, .2, -.22, -.55, .7, .1, -.1, ...P.open], [.29, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.352, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.37, .34, .1, -.6, .95, -.1, -.2, ...P.open], [.4, .38, -.06, -.62, .5, -.2, .1, ...P.open], [.425, .28, -.1, -.62, .15, .1, 0, ...P.reach], [.44, .19, -.32, -.5, .1, .1, .05, ...P.open], [.455, .25, -.25, -.5, .5, .25, -1.1, ...P.fist],
    [.52, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.538, .16, -.1, -.66, .6, 0, 0, ...P.reach], [.546, .17, -.03, -.6, .12, 0, 0, ...P.grip], [.632, .17, -.24, -.47, .44, 0, 0, ...P.grip], [.64, .24, -.33, -.5, .4, .05, -.2, 0, .9, 1, 1, .9, .1], [.647, .215, -.27, -.68, .3, 0, -.15, 0, .9, 1, 1, .9, .1], [.655, .24, -.33, -.5, .4, .05, -.3, 0, .9, 1, 1, .9, .1], [.668, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.785, .27, -.24, -.5, .5, .25, -1.1, ...P.relax],
    [.803, .24, -.32, -.48, .2, .1, 0, ...P.open], [.822, .125, -.17, -.5, .25, .25, -1.45, .42, .46, .5, .52, .5, .15], [.874, .125, -.17, -.5, .25, .25, -1.45, .42, .46, .5, .52, .5, .15], [.884, .38, -.27, -.56, .95, -.3, -.1, ...P.open], [.912, .39, -.28, -.56, .95, -.3, -.1, ...P.open], [.928, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.948, .25, -.2, -.5, .5, .25, -.9, ...P.fist], [.965, .37, .02, -.6, .8, -.1, -.1, ...P.open], [1, .34, -.04, -.62, .65, -.1, -.1, ...P.open]])
  const hl = track([[0, .25, -.27, -.5, .5, .25, -1.1, ...P.fist], [.12, .25, -.25, -.5, .5, .2, -.9, ...P.fist], [.14, .4, .0, -.6, .5, -.3, .25, ...P.open], [.2, .42, -.02, -.6, .45, -.3, .2, ...P.open], [.225, .25, -.25, -.5, .5, .25, -1, ...P.fist],
    [.247, .2, -.08, -.6, .9, .1, -.1, ...P.reach], [.258, .16, .0, -.6, 1.3, .05, 0, ...P.open], [.272, .2, -.22, -.55, .7, .1, -.1, ...P.open], [.292, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.352, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.37, .36, .04, -.6, .8, -.1, -.2, ...P.open], [.4, .39, .02, -.62, .6, -.2, .15, ...P.open], [.425, .28, -.16, -.6, .2, .1, 0, ...P.reach], [.44, .3, -.18, -.52, .4, .1, -.3, ...P.open], [.455, .25, -.25, -.5, .5, .25, -1.1, ...P.fist],
    [.52, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.538, .16, -.12, -.66, .6, 0, 0, ...P.reach], [.546, .17, -.03, -.6, .12, 0, 0, ...P.grip], [.632, .17, -.24, -.47, .44, 0, 0, ...P.grip], [.645, .27, -.4, -.5, .5, .2, -.6, ...P.relax], [.668, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.785, .27, -.24, -.5, .5, .25, -1.1, ...P.relax],
    [.803, .26, -.2, -.5, .4, .1, -.3, ...P.open], [.822, .125, -.23, -.5, .25, .25, -1.45, .42, .46, .5, .52, .5, .15], [.874, .125, -.23, -.5, .25, .25, -1.45, .42, .46, .5, .52, .5, .15], [.884, .38, -.25, -.56, .95, -.3, -.1, ...P.open], [.912, .39, -.26, -.56, .95, -.3, -.1, ...P.open], [.928, .25, -.25, -.5, .5, .25, -1.1, ...P.fist], [.948, .25, -.2, -.5, .5, .25, -.9, ...P.fist], [.965, .37, -.06, -.6, .7, -.1, -.1, ...P.open], [1, .36, .04, -.6, .85, -.1, -.1, ...P.open]])
  // two hauls: anticipate, throw your weight back, let it land. [u, bar y, bar z, lean]
  const haul = track([[.546, -.16, -.7, 0], [.556, -.13, -.76, -.4], [.572, -.2, -.52, 1], [.584, -.22, -.49, 1.15], [.594, -.16, -.7, 0], [.602, -.13, -.76, -.4], [.618, -.2, -.52, 1], [.628, -.22, -.49, 1.15], [.634, -.2, -.56, .3]])
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4()

  const w = {
    scene, cam, style: styleMaterial(STYLE), hands: [R, L], fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 }, rig: {},
    cap: { bg: '#f4fbff', fg: '#140d26', line: '#140d26', drop: '#ff2d87' },
    captions: [
      [.015, .1, 'tl', 'RubrixCode, 2024 to now. I am a frontend engineer here, part time.'],
      [.13, .22, 'bl', 'Every project starts the same way. The ground moves.'],
      [.275, .35, 'tl', 'So I learned to use the walls.'],
      [.415, .515, 'tr', 'New client, new layer. Land, read the street, keep running.'],
      [.548, .626, 'tl', 'A design arrives in pieces. I pull until they line up.'],
      [.634, .668, 'tl', 'There. One finished screen.'],
      [.69, .785, 'tl', 'TypeScript, React, Next.js, Tailwind. More than twenty client products so far.'],
      [.822, .87, 'tl', 'One more turn.'],
      [.955, .995, 'tl', 'I should have looked where the cube ends.'],
    ],
    events: [[.066, .25, 'pass'], [.11, .3, 'jump'], [.134, .5, 'land'], [.15, .3, 'tunnel'], [.215, .5, 'snap'], [.256, .5, 'land'], [.29, .3, 'dash'], [.358, .35, 'jump'], [.44, .6, 'land'], [.47, .45, 'land'], [.504, .5, 'land'], [.538, .2, 'line'], [.582, .5, 'snap'], [.627, .6, 'snap'], [.648, .2, 'whiff'], [.67, .25, 'jump'], [.804, .4, 'land'], [.872, .9, 'smash'], [.925, .6, 'land'], [.957, .4, 'jump']],
    update(u, t, tick, rig) {
      const narrow = cam.aspect < 1
      // the turning world
      const f1 = turn(.128, .206, u), f2 = turn(.138, .216, u); c1.slabs.forEach((s, i) => { s.rotation.x = i === 2 ? 0 : HALF * (i > 2 ? -1 : 1) * (i === 1 || i === 3 ? f1 : f2) })
      const g = -HALF * ss(.252, .292, u); piv.rotation.x = g; piv2.rotation.x = g + HALF; piv.visible = u < .43; two.visible = u < .72
      const sk = Math.sin(Math.PI * ss(.12, .225, u)) * .2 + Math.sin(Math.PI * ss(.25, .31, u)) * -.26, roll = Math.sin(Math.PI * 2 * ss(.12, .22, u)) * .1
      m4.makeRotationFromEuler(eu.set(sk, 0, roll)); w.style.uniforms.uSky.value.setFromMatrix4(m4)
      const A2 = [-HALF * 2.5 * (1 - turn(.3, .437, u)) - HALF * turn(.474, .54, u), Math.PI * (1 - .3 * turn(.35, .41, u) - .7 * turn(.43, .463, u)) + HALF * turn(.51, .57, u), -Math.PI * (1 - .3 * turn(.36, .42, u) - .7 * turn(.459, .493, u)), HALF * 1.5 * (1 - turn(.3, .43, u)), -HALF * (1 - turn(.33, .42, u))]; c2.slabs.forEach((s, i) => { s.rotation.z = A2[4 - i] })
      c3.visible = u > .53; c3.slabs.forEach((s, i) => { s.rotation.z = i === 0 ? 0 : Math.sin(u * 60 + i * 1.7) * .03 * ss(.66, .7, u) * (1 - ss(.75, .8, u)) })
      swM.uniforms.uOn.value = u > .068 ? 1 : 0; knob.position.x = mix(-2.5, 2.5, ss(.062, .072, u))

      // you
      const stairs = u > .682 && u < .785, kk = clamp((u - .682) / .103) * 23; let k
      if (stairs) { const s = stair(kk), hop = Math.abs(Math.sin(Math.PI * kk)); k = [s[0] * .8, s[1] + 3.7 + hop * .6, s[2] + .3, -.2 - .12 * ss(12, 23, kk) + .17 * ss(18, 23, kk), -Math.cos(kk * .5) * .06, -Math.cos(kk * .5) * .05, 82] }
      else k = (u >= .785 ? path2 : path)(u).slice()
      const hv = haul(u).slice(), hauling = u > .545 && u < .66
      if (hauling) { k[2] += hv[2] * .35; k[1] -= hv[2] * .14; k[3] += hv[2] * .045 }
      if (narrow) { k[3] -= .07 * ss(.538, .55, u) * (1 - ss(.655, .672, u)) + .2 * ss(.81, .825, u) * (1 - ss(.912, .925, u)) }
      if (narrow) k[2] += 13 * ss(.538, .55, u) * (1 - ss(.655, .672, u)) + 15 * ss(.81, .825, u) * (1 - ss(.915, .94, u))
      cam.position.set(k[0], k[1], k[2]); cam.rotation.set(k[3], k[4], k[5], 'YXZ'); cam.fov = k[6]
      const runA = 1 - ss(.106, .114, u), runB = ss(.226, .234, u) * (1 - ss(.35, .358, u)) * (1 - ss(.25, .256, u) * (1 - ss(.28, .288, u))), runC = ss(.443, .45, u) * (1 - ss(.522, .53, u)), runD = ss(.658, .665, u) * (1 - ss(.785, .792, u)), runE = ss(.918, .926, u) * (1 - ss(.952, .958, u)), run = Math.max(runA, runB, runC, runD, runE)
      const vault = ss(.057, .064, u) * (1 - ss(.076, .084, u)), pump = run * (1 - vault); rig.step = pump * (stairs ? .55 : 1); rig.stride = stairs ? kk : (52 - k[2]) / 2.5; const air = Math.max(ss(.36, .375, u) * (1 - ss(.43, .44, u)), ss(.958, .97, u)); rig.wind = Math.max(air, .35 * ss(.12, .14, u) * (1 - ss(.2, .22, u)))
      const a = hr(u).slice(), b = hl(u).slice(), s = Math.sin(rig.stride * Math.PI)
      a[1] += pump * (s * .1 + .05); a[2] -= pump * s * .13; a[3] += pump * s * .45; a[0] -= pump * Math.max(0, s) * .06; b[1] += pump * (-s * .1 + .05); b[2] += pump * s * .13; b[3] -= pump * s * .45; b[0] -= pump * Math.max(0, -s) * .06
      const fl = rig.wind * .02; a[1] += Math.sin(tick * 2.1) * fl; b[1] += Math.sin(tick * 1.7 + 2) * fl; a[5] += Math.sin(tick * 1.3) * fl * 3; b[5] += Math.sin(tick * 1.9) * fl * 3

      // the bar, the line, the rows
      const near = ss(.52, .545, u), drop = ss(.632, .645, u); bar.visible = u > .5 && u < .646; const by = u < .546 ? mix(.9, -.16, near) : hv[0] - drop * 1.2, bz = u < .546 ? mix(-9, -.7, near) : hv[1]
      bar.position.set(0, by, bz); if (u > .54 && u < .634) { const q = ss(.54, .546, u); for (const h of [a, b]) { h[1] = mix(h[1], by - .02, q); h[2] = mix(h[2], bz + .096, q); h[3] = mix(h[3], .44 + hv[2] * .06, q) } }
      const p1 = back((u - .558) / .028), p2 = back((u - .604) / .028); rows[0].rotation.y = -.42 * (1 - p2); rows[1].rotation.y = -.8 * (1 - p1); rows[2].rotation.y = 1.1 * (1 - p2); uDone.value = u > .628 ? 1 : 0
      const press = ss(.643, .647, u) * (1 - ss(.648, .652, u)), lift = ss(.652, .672, u); pull.visible = u > .44 && u < .675; pull.position.y = lift * lift * 90; pull.scale.setScalar(1); pull.position.z = -press * .5; plinth.visible = pl2.visible = u > .42 && u < .8
      rope.visible = bar.visible; w.rope = () => { if (!rope.visible) return; bar.getWorldPosition(va); rows[u < .59 ? 1 : 2].lug.getWorldPosition(vb); rope.position.copy(va).lerp(vb, .5); rope.scale.set(.012, va.distanceTo(vb), .012); rope.quaternion.setFromUnitVectors(up, vb.sub(va).normalize()) }

      // the products light up under your feet, then follow you
      cubes.visible = u > .645; if (cubes.visible) {
        uTk.value = tick; uFoil.value = ss(.842, .846, u); const tw = clamp((u - .846) / .026), fall = ss(0, 1, clamp((u - .914) / .012)), bn = u > .926 ? Math.abs(Math.sin((u - .926) * 420)) * .07 * (1 - ss(.926, .938, u)) : 0
        wall.makeTranslation(hinge.x, hinge.y - 1.75 * fall, hinge.z).multiply(wm.makeRotationX(-HALF * Math.pow(fall, 1.6) + bn))
        for (let i = 0; i < N; i++) {
          const c = i % 6, y = i / 6 | 0, on = clamp((u < .682 ? (u - .668) / .014 * 3 : stairs ? kk + 3 : 99) - i), rise = back((u - .648 - i * .0007) / .02), g2 = clamp((u - .766 - i * .0009) / .034), e = g2 * g2 * (3 - 2 * g2), q = stair(i)
          const S = mix(4.3, 4, ss(.85, .87, u)), side = i % 2 ? 1 : -1; pA.set(q[0], q[1] - (1 - rise) * 26 + Math.sin(on * Math.PI) * .7 - (stairs ? .25 * Math.max(0, 1 - Math.abs(kk - i)) : 0), q[2]); pB.set((c - 2.5) * S, (3.5 - y) * S, 0)
          const tc = clamp(tw * 2.1 - c * .16 - y * .06), f = -HALF * turn(0, 1, tc); qB.setFromEuler(eu.set(0, f, (1 - ss(.85, .87, u)) * (((i * 5) % 7) - 3) * .035)); const sc = mix(3, mix(3.97, 4, ss(.864, .872, u)), e)
          if (e < 1) { vb.copy(pB).applyMatrix4(wall); o3.position.copy(pA).lerp(vb, e); o3.position.x += side * 30 * Math.sin(Math.PI * e); o3.position.y += 13 * Math.sin(Math.PI * e); o3.quaternion.setFromEuler(eu.set(e * 6.2832, side * e * 6.2832, 0)).slerp(qB, ss(.7, 1, e)); o3.scale.setScalar(sc); o3.updateMatrix() }
          else { o3.position.copy(pB); o3.position.z = 1.6 * Math.sin(Math.PI * tc); o3.quaternion.copy(qB); o3.scale.setScalar(sc); o3.updateMatrix(); o3.matrix.premultiply(wall) }
          cubes.setMatrixAt(i, o3.matrix); cubes.instanceColor.array[i * 3 + 2] = on
        } cubes.instanceMatrix.needsUpdate = cubes.instanceColor.needsUpdate = true
      }
      // the key in your hands
      const kin = ss(.808, .822, u), kout = ss(.874, .884, u), kr = clamp((u - .842) / .028), kq = turn(0, 1, kr); key.visible = u > .808 && u < .884
      key.position.set(0, mix(.7, -.19, kin) + kout * 1.2, mix(-9, -.56, kin) - kout * 12); key.rotation.set(.42 + (1 - kin) * 5, .3 + (1 - kin) * 4, 0); key.scale.setScalar(mix(3, 1, kin)); kt.rotation.y = -HALF * kq
      if (key.visible) { const h = Math.sin(Math.PI * kr); a[4] += h * .5; a[2] += h * .05; b[4] -= h * .25; b[2] -= h * .03 }
      w.kR = a; w.kL = b

      s1.pop(u, .142, .155, .204, tick, .12); s2.pop(u, .256, .268, .315, tick, -.1); s3.pop(u, .438, .444, .466, tick, -.12); s4.pop(u, .474, .48, .503, tick, .1); s5.pop(u, .627, .634, .656, tick, -.08); s6.pop(u, .924, .93, .952, tick, .1)
      const fx = w.fx; fx.speed = Math.max(.25 * run, air, .5 * (ss(.25, .265, u) - ss(.28, .3, u))); fx.focus = [.5, .5]
      fx.lines = Math.max(.42 * runA, .5 * runB, .4 * runC, .4 * runD, .75 * air * (u > .9 ? 1 : .55), .7 * (ss(.558, .565, u) - ss(.58, .59, u)), .7 * (ss(.604, .611, u) - ss(.626, .632, u)), .8 * (ss(.85, .865, u) - ss(.876, .886, u)))
      fx.split = ss(.372, .384, u) * (1 - ss(.402, .413, u)); fx.ang = .42; fx.sz = [1.7, 1.03, 1.5]; fx.so = [.08, .1, 0, 0, -.1, -.12]; fx.skew = Math.sin(u * 23) * 30
    },
  }
  return w
}
