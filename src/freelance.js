// Freelance. The night shift, as a 1930s rubber hose cartoon: everything has a face, and all of it bounces on one beat.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ink, styleMaterial } from './print.js'
import { track, instances, rng, hand, P, sfxTex, sticker, canvasTex, ss, mix, clamp } from './kit.js'

const K = '#1a1714', D = '#4a4640', M = '#8d877b', G = '#bdb6a6', CR = '#f3ecda', RD = '#b9402f', TAU = Math.PI * 2
const UB = { value: 0 }, ULAMP = { value: 0 }, UDAWN = { value: 0 }, UIRIS = { value: 0 }, USUN = { value: -.4 }

// ---------------------------------------------------------------- one mesh per character, coloured by part
// part: [geometry, [x,y,z], { c colour, r rotation, s scale, i ink id, f face code, fc face centre, fs face size }]
function parts(list) {
  const o = new THREE.Object3D(), c = new THREE.Color(), out = []
  list.forEach(([geo, p, q = {}], k) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); o.position.set(...p); o.rotation.set(...(q.r || [0, 0, 0])); typeof q.s === 'number' ? o.scale.setScalar(q.s) : o.scale.set(...(q.s || [1, 1, 1])); o.updateMatrix(); g.applyMatrix4(o.matrix)
    const n = g.attributes.position.count, C = new Float32Array(n * 3), I = new Float32Array(n), F = new Float32Array(n); c.set(q.c || CR)
    for (let i = 0; i < n; i++) { C.set([c.r, c.g, c.b], i * 3); I[i] = q.i ?? k; F[i] = q.f || 0 }
    if (q.fs) { const a = g.attributes.position, uv = g.attributes.uv, [fx, fy] = q.fc || p; for (let i = 0; i < n; i++) uv.setXY(i, (a.getX(i) - fx) / q.fs, (a.getY(i) - fy) / q.fs) }
    if (q.cell !== undefined) { const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, (q.cell % 4 + uv.getX(i)) / 4, 1 - (Math.floor(q.cell / 4) + 1 - uv.getY(i)) / 4) }
    g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aI', new THREE.BufferAttribute(I, 1)); g.setAttribute('aF', new THREE.BufferAttribute(F, 1))
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aC', 'aI', 'aF'].includes(a)) g.deleteAttribute(a)
    out.push(g)
  })
  return mergeGeometries(out)
}
// A pie-cut face. p: eyes at y .16, mouth at y -.3. mood 0 smile, 1 sing, 2 grump, 3 asleep. a: 1 white, 2 black, 3 red, 4 lid
const FACE = /* glsl */`
in float vF; uniform float uB;
vec4 face(vec2 p,float mood,float bt,float sd){
  const vec3 W=vec3(.97,.94,.86), B=vec3(.09,.08,.07), R=vec3(.73,.25,.19); vec4 o=vec4(0.);
  float s=p.x<0.?-1.:1., beat=.5-.5*cos(6.2832*bt), bl=step(.94,fract(floor(bt*3.)*.0613+sd)); if(mood>2.5) bl=1.;
  vec2 q=(p-vec2(s*.19,.17))/vec2(.16,.27*(.88+.12*beat)); float r=length(q);
  if(r<1.13) o=vec4(B,2.);
  if(r<.98) o=vec4(W,1.);
  if(bl<.5){ vec2 k=(q-vec2(.12*sin(bt*1.5708),-.12))/vec2(.6,.66); if(length(k)<1.&&!(abs(atan(k.y,k.x)-.8)<.46)) o=vec4(B,2.); }
  else if(r<.98){ o=vec4(.74,.70,.62,4.); if(abs(q.y+.25-.35*q.x*q.x)<.13) o=vec4(B,2.); }
  if(mood>1.5&&mood<2.5&&r<1.2){ float br=q.y-.12-.75*(s*q.x); if(br>0.) o=vec4(.74,.70,.62,4.); if(abs(br)<.2) o=vec4(B,2.); if(r>1.13) o=vec4(0.); }
  vec2 m=p-vec2(0.,-.26);
  if(mood<.5||mood>2.5){ vec2 u=m-vec2(0.,.17); float d=abs(length(u)-.3); if(d<.026&&u.y<-.09) o=vec4(B,2.); if(length(vec2(abs(m.x)-.285,m.y-.085)*vec2(1.,1.8))<.055) o=vec4(B,2.); }
  else if(mood<1.5){ vec2 u=m/vec2(.23,.07+.17*beat); u.y+=.15; if(length(u)<1.&&u.y<.55){ o=vec4(B,2.); if(length(m-vec2(0.,-.13*beat-.06))<.12) o=vec4(R,3.); } }
  else { vec2 u=m-vec2(0.,-.24); if(abs(length(u)-.25)<.028&&u.y>.12) o=vec4(B,2.); }
  return o;
}
#define PUT(X) { vec4 f_=X; if(f_.a>.5){ col=f_.rgb; id=vId+f_.a*.0131*step(fw,.03); L=max(L,.72); } }
`
const FRONT = /* glsl */`
float fw=max(fwidth(vUv2.x),fwidth(vUv2.y));
if(vF>.5&&vF<20.&&vNl.z>.3){ float md=vF-1.;
  if(md>9.){ md-=10.; float fl=abs(vUv2.y+.02-.62*abs(vUv2.x)); if(fl<.022){col=vec3(.09,.08,.07);} }
  PUT(face(vUv2,md,uB,vId)) }
`
// how things move: always from the feet up, always on the beat
const DANCE = {
  none: '',
  building: `float c_=.5-.5*cos(6.2832*uB), d_=mod(inst,2.)<.5?1.:-1.; pos.y*=.95+.08*c_; pos.xz*=1.04-.06*c_; pos.x+=d_*sin(3.1416*uB)*.0021*pos.y*pos.y;`,
  dancer: `float c_=.5-.5*cos(6.2832*uB), sw=sin(3.1416*uB)*(mod(inst,2.)<.5?1.:-1.); float k_=clamp(pos.y/.62,0.,1.);
    if(aF<-.5&&aF>-1.5) pos.x+=sign(pos.x)*(1.-c_)*.26*sin(3.1416*k_);
    if(aF<-1.5){ float e_=max(0.,abs(pos.x)-.42); pos.y+=e_*e_*(sign(pos.x)*sw*1.5+c_*.8); }
    if(aF>-.5) pos.x*=1.1-.13*c_; pos.y-=(1.-c_)*.26*k_; pos.x+=sw*.17*k_*pos.y;`,
  flyer: `float c_=.5-.5*cos(6.2832*uB+inst); float e_=max(0.,abs(pos.x)-.5); pos.y+=e_*(sin(6.2832*uB+inst)*1.1+.25)+c_*.3;`,
  bob: `float c_=.5-.5*cos(6.2832*uB+aI*1.3); pos.y+=c_*.14; pos.x+=sin(3.1416*uB+aI)*.05;`,
}
function toon(o = {}) {
  const m = ink({ color: '#ffffff', ...o, defs: FACE + (o.defs || ''), glsl: `${FRONT} ${o.glsl || ''}`, uniforms: { uB: UB, ...(o.uniforms || {}) } })
  m.vertexShader = m.vertexShader.replace('uniform float uId;', `uniform float uId,uB; in vec3 aC; in float aI,aF; out float vF; ${o.vdefs || ''}`)
    .replace('vTint = vec3(1.);', 'vTint = aC; vF = aF;').replace('vTint = instanceColor;', 'vTint *= instanceColor;')
    .replace('vec3 sc = vec3(', `vec3 pos=position, nor=normal; ${DANCE[o.dance || 'none'] + (o.deform || '')} vec3 sc = vec3(`)
    .replace('normalize(mat3(m) * (normal /', 'normalize(mat3(m) * (nor /').replace('m * vec4(position, 1.)', 'm * vec4(pos, 1.)').replace('vNl = normal', 'vNl = nor')
    .replace('uId >= 2. ? uId :', 'uId >= 2. ? uId + aI*.012 :').replace('inst*3.17)', 'inst*3.17 + aI*1.37)')
  return m
}
const mesh = (list, o) => { const m = new THREE.Mesh(parts(list), toon(o)); m.frustumCulled = false; return m }
const troupe = (list, o, at) => instances(parts(list), toon(o), at)
// noodle limbs: n bent hoses in one draw, each with a round end. set(i, a, b, c, end size)
const HOSE = new THREE.CylinderGeometry(1, 1, 1, 9, 16, true).translate(0, .5, 0), BALL = new THREE.SphereGeometry(1, 14, 10)
function noodles(n, r, c = K, endC = K, id) {
  const L = Array.from({ length: n * 3 }, () => new THREE.Vector3()), E = Array.from({ length: n }, () => new THREE.Vector3(r * 2, r * 2, r * 2)), list = []
  for (let i = 0; i < n; i++) list.push([HOSE, [0, 0, 0], { c, i }], [BALL, [0, 0, 0], { c: endC, i, f: -9 }])
  const m = mesh(list, { ...(id ? { id } : {}), uniforms: { uL: { value: L }, uE: { value: E }, uR: { value: r } }, vdefs: `uniform vec3 uL[${n * 3}]; uniform vec3 uE[${n}]; uniform float uR;`,
    deform: `int j=int(aI+.5); vec3 a_=uL[j*3],b_=uL[j*3+1],c_=uL[j*3+2]; if(aF<-8.) pos=c_+position*uE[j]; else { float t_=position.y; vec3 u_=mix(a_,b_,t_),v_=mix(b_,c_,t_); vec3 T=normalize(v_-u_+vec3(0.,1e-4,0.)); vec3 X=normalize(cross(T,vec3(.21,.13,1.))),Y=cross(X,T); pos=mix(u_,v_,t_)+(X*position.x+Y*position.z)*uR; nor=X*normal.x+Y*normal.z; }` })
  m.set = (i, a, b, c, e) => { L[i * 3].set(...a); L[i * 3 + 1].set(...b); L[i * 3 + 2].set(...c); if (e) E[i].set(...e) }
  return m
}
const rb = (w, h, d, r = .1, s = 3) => new RoundedBoxGeometry(w, h, d, s, r), cy = (a, b, h, s = 20) => new THREE.CylinderGeometry(a, b, h, s), sp = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12), tor = (R, r) => new THREE.TorusGeometry(R, r, 8, 30), pl = (w, h) => new THREE.PlaneGeometry(w, h)
const curveTube = (pts, r, seg = 16, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rad)

// ---------------------------------------------------------------- lettering, title card style: heavy, outlined, a drop shadow and a shine
function letter(g, text, x, y, size, { fill = CR, line = K, drop = RD, arc = 0, font = 'Dela Gothic One', max = 1e4, shine = 1 } = {}) {
  g.font = `${size}px "${font}"`; let W = g.measureText(text).width; if (W > max) { size *= max / W; g.font = `${size}px "${font}"`; W = max }
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.lineJoin = 'round'; let cx = -W / 2; const ch = [...text].map((c, i, a) => { const w = g.measureText(c).width, q = { c, x: cx + w / 2, i }; cx += w; return q })
  const each = fn => ch.forEach(q => { const k = q.x / (W / 2 || 1); g.save(); g.translate(x + q.x, y + arc * k * k + (q.i % 2 ? 1 : -1) * size * .025); g.rotate(arc / (W || 1) * 4 * k * .9); fn(q.c); g.restore() })
  if (drop) each(c => { g.fillStyle = g.strokeStyle = drop; g.lineWidth = size * .2; g.translate(size * .07, size * .09); g.strokeText(c, 0, 0); g.fillText(c, 0, 0) })
  each(c => { g.strokeStyle = line; g.lineWidth = size * .2; g.strokeText(c, 0, 0) }); each(c => { g.fillStyle = fill; g.fillText(c, 0, 0) })
  if (shine) each(c => { g.save(); g.beginPath(); g.rect(-size, -size * .5, size * 2, size * .3); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(c, 0, 0); g.restore() })
}
const SAY = ['HELLO?', 'YOU UP?', 'QUICK QUESTION', 'ASAP!', 'MY 3 AM', 'YOUR NOON', 'TEA TIME', 'STILL TUESDAY', 'TOMORROW ALREADY', 'BED TIME (HA)', 'MAKE THE LOGO BIGGER', 'BIGGER.', 'MORE POP?', 'ACTUALLY, SMALLER', 'ONE MORE THING!', 'BRIEF']
const wrap = s => s.length > 9 && s.includes(' ') ? (w => { let best = 1, d = 99; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' ').length, b = w.slice(i).join(' ').length; if (Math.abs(a - b) < d) { d = Math.abs(a - b); best = i } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')] })(s.split(' ')) : [s]
function sayTex() { // 4 x 4 cells: speech balloons, clock signs, a brief
  return canvasTex(2048, 1024, g => SAY.forEach((s, i) => {
    g.save(); g.translate(i % 4 * 512, (i >> 2) * 256); g.lineJoin = 'round'; const sign = i >= 4 && i <= 9
    g.fillStyle = CR; g.strokeStyle = K; g.lineWidth = 13; g.beginPath()
    if (sign) { g.roundRect(18, 38, 476, 180, 26); g.fill(); g.stroke(); g.lineWidth = 4; g.strokeStyle = RD; g.beginPath(); g.roundRect(36, 56, 440, 144, 14); g.stroke() }
    else { g.ellipse(256, 108, 238, 94, 0, Math.PI * .62, Math.PI * 2.5); g.lineTo(196, 246); g.closePath(); g.fill(); g.stroke() }
    const l = wrap(s), y = sign ? 130 : 108; l.forEach((t, k) => letter(g, t, 256, y + (k - (l.length - 1) / 2) * 62, l.length > 1 ? 56 : 82, { fill: i === 3 || i === 11 || i === 14 ? RD : K, line: CR, drop: 0, shine: 0, max: sign ? 410 : 390 })); g.restore()
  }))
}
const signTex = (a, b) => canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = K; g.beginPath(); g.roundRect(0, 0, w, h, 60); g.fill(); g.fillStyle = '#57524a'; g.beginPath(); g.roundRect(52, 52, w - 104, h - 104, 30); g.fill()
  for (let i = 0; i < 26; i++) { const k = i / 26, per = 2 * (w - 52 + h - 52); let s = k * per, x, y; if (s < w - 52) { x = 26 + s; y = 26 } else if ((s -= w - 52) < h - 52) { x = w - 26; y = 26 + s } else if ((s -= h - 52) < w - 52) { x = w - 26 - s; y = h - 26 } else { x = 26; y = h - 26 - (s - (w - 52)) } g.fillStyle = CR; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill() }
  letter(g, a, w / 2, h * .43, 190, { max: w * .8, arc: 24 }); letter(g, b, w / 2, h * .77, 58, { max: w * .78, drop: 0, shine: 0, line: K })
})

// ---------------------------------------------------------------- the film stock
const style = () => styleMaterial({
  lineW: 1.55, plates: 0, focus: [.95, .92, .84], uniforms: { uLamp: ULAMP, uDawn: UDAWN, uIris: UIRIS, uSun: USUN },
  defs: `uniform float uLamp,uDawn,uIris,uSun; const vec3 BK=vec3(.085,.075,.065);`,
  line: `vec3 lineCol(float d){ return mix(BK,mix(vec3(.36,.34,.31),vec3(.62,.57,.49),uDawn),smoothstep(60.,330.,d)); }`,
  sky: /* glsl */`
  float roofs(float x,float k,float s){ x=x*s+k*9.; float i=floor(x),f=fract(x)-.5; float h=.3+.7*h11(i+k*31.); float t=h11(i*1.7+k); float cap=t<.35?max(0.,.35-abs(f)*.9):(t<.6?sqrt(max(0.,.2-f*f))*.7:0.); return h+cap*.55; }
  vec3 sky(vec3 d,vec2 p){
    float az=atan(d.x,-d.z), h=d.y/max(.15,length(d.xz)); float w=fbm(p/(150.*S));
    vec3 c=mix(vec3(.66,.63,.57),vec3(.20,.19,.185),smoothstep(-.02,.75,h+(w-.5)*.3));
    // stars on the beat
    vec2 g=vec2(az*9.,h*9.), i=floor(g), f=(fract(g)-.5-(h22(i)-.5)*.5); float tw=.6+.4*sin(uT*6.283+h21(i)*40.); float st=step(.72,h21(i+3.))*smoothstep(.09*tw,.06*tw,sqrt(abs(f.x))*sqrt(abs(f.y))*1.6+length(f)*.25); c=mix(c,vec3(.95,.92,.83),st*step(.22,h)*(1.-uDawn));
    // morning: a big flat sunburst
    float a=atan(h-uSun,az), rr=length(vec2(az,h-uSun)); vec3 m=mix(vec3(.96,.91,.79),vec3(.74,.69,.61),smoothstep(.1,1.3,rr+(w-.5)*.3)); m=mix(m*vec3(.86,.85,.83),vec3(.98,.95,.87),step(.5,fract(a*12./6.2832+uT*.02))*.9); m=mix(m,vec3(.99,.97,.90),smoothstep(.5,.49,rr)*.55); m=mix(m,vec3(.86,.60,.48),smoothstep(.26,.0,h+(w-.5)*.12)*.55); c=mix(c,m,uDawn);
    // cartoon cloud banks: rows of round tops with flat feet
    for(int k=0;k<2;k++){ float K_=float(k); float x=az*(5.-K_*1.4)+uT*.012*(1.+K_)+K_*4.; float seg=floor(x/3.); float on=step(.42,h11(seg+K_*7.)); float u=fract(x/3.)-.5; float top=0.; for(int j=-2;j<=2;j++){ float fj=float(j); float R=.15*(1.-abs(fj)*.22)*(.8+.45*h11(seg*3.+fj)); float q=u-fj*.155; top=max(top,sqrt(max(0.,R*R-q*q))); }
      float y=(h-.34-K_*.26-h11(seg)*.12)*1.5; float in1=on*step(0.,y)*step(y,top*.9)*step(.002,top); float in2=on*step(-.012,y)*step(y,top*.9+.014)*step(.002,top); vec3 cc=mix(mix(vec3(.50,.48,.44),vec3(.99,.96,.88),uDawn),mix(vec3(.72,.69,.62),vec3(1.),uDawn),smoothstep(.02,.12,y+(w-.5)*.1)); c=mix(c,BK,in2*mix(.8,.45,uDawn)); c=mix(c,cc,in1); }
    float s2=roofs(az,2.,13.)*.13-.02, s1=roofs(az,1.,8.)*.09-.03; vec3 k2=mix(vec3(.50,.48,.44),vec3(.80,.74,.63),uDawn), k1=mix(vec3(.38,.36,.33),vec3(.66,.61,.52),uDawn);
    c=mix(c,k2,step(h,s2)); c=mix(c,k1,step(h,s1)); vec2 wn=vec2(az*70.,h*90.); c=mix(c,vec3(.93,.88,.75),step(h,s1-.015)*step(.8,h21(floor(wn)))*step(.3,fract(wn.x))*step(.35,fract(wn.y))*(1.-uDawn));
    return c;
  }`,
  world: /* glsl */`
  vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
    if(L>1.5) return b;
    float w=vn(p/(85.*S))*.65+vn(p/(24.*S)+9.)*.35; float sh=smoothstep(.22,.74,L+(w-.5)*.22);
    vec3 c=b*mix(vec3(.52,.50,.48),vec3(1.05,1.03,1.),sh);
    c*=1.-.13*smoothstep(.09,.0,abs(sh-.4));                     // the wash dries darker along its edge
    c*=1.-.34*pow(length(n.xy),6.);                              // airbrushed round
    c*=.92+.15*w; c+=vec3(.05)*step(b.r,.2)*smoothstep(.62,.95,L);  // a lick of shine on the blacks
    vec3 air=mix(vec3(.60,.575,.52),vec3(.90,.84,.72),uDawn); c=mix(c,air,smoothstep(26.,250.,d)*.86);
    return c;
  }`,
  post: /* glsl */`
  vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){
    if(he<.5){ // the brush leans on the shadow side: thick below and to the right
      float k=0.; for(int i=1;i<=5;i++){ vec4 s=g1((p+vec2(-.75,1.)*float(i)*1.15*S)/uRes); k+=step(s.w,min(d,400.)*.94)*step(s.w,48.)*step(s.z,1.985); } k=smoothstep(.2,3.4,k)*(1.-raw);
      c=mix(c,BK,k*.93);
    }
    vec2 u=p/uRes; vec2 q=(u-.5)*vec2(1.08,1.12); float v=dot(q,q); float free=1.-he;
    if(raw<.5){ float lo=lum(c), sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); c=mix(c,vec3(lo)*vec3(1.035,1.,.925),free*(1.-smoothstep(.16,.3,sat))); }
    c*=mix(1.,(1.-smoothstep(.2,.56,v)*.62),free);
    c*=1.+(h11(uTick*.7+2.)-.5)*.05*free;                        // lamp flicker
    c+=(h21(floor(p/(1.35*S))+uTick*7.1)-.5)*.11*free;           // grain
    float ln=h11(floor(uTick/4.)+5.); c+=free*.22*smoothstep(1.3*S,.2*S,abs(p.x-ln*uRes.x-sin(p.y*.004)*3.))*step(.35,h11(floor(uTick/4.)))*(.4+.6*vn(vec2(p.y*.02,uTick)));
    for(int i=0;i<3;i++){ vec2 g=h22(vec2(uTick*3.1+float(i)*17.,4.))*uRes; vec2 r=p-g; float s=(1.5+4.*h11(uTick+float(i)))*S; c=mix(c,vec3(i==0?.95:.06),free*smoothstep(s,s*.5,length(r*vec2(1.,.6+vn(p*.1/S)))) *step(.45,h11(uTick*1.3+float(i)*3.))); }
    if(uIris>.001){ float R=length(vec2(uRes.x/uRes.y,1.))*.5; float r=length((p-uRes*vec2(.5,.5))/uRes.y); float k=(1.-uIris)*R*1.04; float sf=1.6*S/uRes.y; c=mix(c,vec3(.035,.03,.028),smoothstep(k-sf,k+sf,r)*free); }
    return c;
  }`,
})

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(77); scene.add(cam)
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const room = new THREE.Group(), city = new THREE.Group(), shop = new THREE.Group(); scene.add(room, city, shop)
  const V = (...a) => new THREE.Vector3(...a), say = sayTex()

  // ================================================================ the desk
  const lit = { glsl: `{ vec3 q_=vW-vec3(-.62,1.3,-1.); float pool=smoothstep(2.3,.4,length(q_*vec3(.85,1.,.9))); float beam=step(abs(vW.x+.5),.62+.62*max(0.,1.42-vW.y))*step(vW.y,1.5); col*=mix(.22,mix(.5,1.15,clamp(pool*.8+beam*.4,0.,1.)),uLamp); }`, defs: 'uniform float uLamp;', uniforms: { uLamp: ULAMP } }
  lit.glsl += 'if(vW.z<-1.9&&length(vW.xy-vec2(0.,1.1))<.4) discard;'
  const walls = mesh([
    [bx(18, 6, .1), [0, 2.4, -2.4], { c: G }], [bx(4.6, .1, 1.6), [0, .72, -1.0], { c: '#a39b8b' }], [bx(4.7, .14, .06), [0, .66, -.2], { c: D }], [bx(18, .16, .06), [0, .8, -2.32], { c: M }],
    ...[-1, 1].map(s => [rb(.5, .7, 1.2, .05), [s * 1.7, .32, -1.05], { c: D }]),
    // window and its curtains
    [bx(1.5, 1.7, .08), [1.75, 1.95, -2.33], { c: CR }], [bx(1.3, 1.5, .09), [1.75, 1.95, -2.32], { c: '#5d5850' }], [bx(.06, 1.5, .11), [1.75, 1.95, -2.31], { c: CR }], [bx(1.3, .06, .11), [1.75, 1.95, -2.31], { c: CR }], [sp(.2), [2.05, 2.3, -2.3], { c: CR, s: [1, 1, .1] }],
    // coffee, books, pencils
    [cy(.12, .1, .24), [.92, .89, -.86], { c: CR, f: 1, fc: [.92, .87], fs: .24 }], [tor(.075, .022), [1.06, .9, -.86], { c: CR }], [cy(.105, .105, .02), [.92, 1.005, -.86], { c: K }],
    ...[0, 1, 2, 3].map(i => [rb(.52 - i * .03, .085, .38, .02), [1.42 + (i % 2) * .04, .815 + i * .087, -1.15], { c: [RD, CR, D, M][i], r: [0, i * .21 - .2, 0] }]),
    [cy(.09, .08, .22), [-1.32, .88, -.95], { c: D }], ...[0, 1, 2].map(i => [cy(.012, .012, .34, 6), [-1.34 + i * .04, 1.04, -.95], { c: [RD, CR, G][i], r: [.1 * i, 0, .16 - i * .16] }]),
    ...[0, 1, 2, 3, 4].map(i => [bx(.34, .006, .24), [-.1 + i * .06, .775 + i * .007, -.42], { c: i % 2 ? CR : '#ddd5c2', r: [0, .3 * i - .4, 0] }]),
  ], lit); room.add(walls)
  // the title card, pinned to the wall
  const card = new THREE.Mesh(parts([[pl(1.35, .95), [-.02, 2.22, -2.33], {}]]), toon({ ...lit, pat: 4, map: canvasTex(1024, 720, (g, w, h) => {
    g.fillStyle = CR; g.fillRect(0, 0, w, h); g.fillStyle = K; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.beginPath(); g.moveTo(w / 2, h * .5); g.arc(w / 2, h * .5, 900, a, a + TAU / 48); g.fillStyle = '#ddd5c2'; g.fill() }
    g.strokeStyle = K; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26); g.strokeStyle = RD; g.lineWidth = 8; g.strokeRect(44, 44, w - 88, h - 88)
    letter(g, 'THE', w / 2, h * .2, 84, { drop: 0, fill: K, line: CR, shine: 0 }); letter(g, 'NIGHT SHIFT', w / 2, h * .46, 170, { max: w * .82, arc: 34, fill: CR }); letter(g, 'websites and web apps,', w / 2, h * .73, 60, { drop: 0, fill: K, line: CR, shine: 0, max: w * .74 }); letter(g, 'after class', w / 2, h * .84, 60, { drop: 0, fill: RD, line: CR, shine: 0 })
  }) })); room.add(card)
  // wall clock, three in the morning
  const wallClock = mesh([[cy(.3, .3, .1, 32), [0, 0, 0], { r: [Math.PI / 2, 0, 0], c: K }], [cy(.255, .255, .12, 32), [0, 0, 0], { r: [Math.PI / 2, 0, 0], c: CR, f: 4, fc: [0, 0], fs: .5 }], [bx(.022, .2, .02), [0, .1, .075], { c: K }], [bx(.13, .03, .02), [.065, 0, .075], { c: RD }], [sp(.03), [0, 0, .08], { c: K }]], { ...lit, dance: 'bob' }); wallClock.position.set(-2.1, 1.98, -2.28); room.add(wallClock)
  // the lamp
  const lamp = new THREE.Group(); lamp.position.set(-.72, .77, -1.12); room.add(lamp)
  const lampNeck = noodles(1, .026, K, K); lamp.add(lampNeck, mesh([[cy(.17, .2, .05), [0, .02, 0], { c: K }]], lit))
  const shade = mesh([[cy(.07, .25, .26, 26), [0, 0, 0], { c: RD, f: 1, fc: [0, 0], fs: .31 }], [sp(.07), [0, .13, 0], { c: RD }], [cy(.24, .24, .01, 26), [0, -.125, 0], { c: CR }]], { glsl: 'col*=mix(.2,1.05,uLamp); if(vL.y<-.118&&vNl.y<-.5){ col=mix(vec3(.2),vec3(1.,.97,.86),uLamp); if(uLamp>.5) L=1.6; }', defs: 'uniform float uLamp;', uniforms: { uLamp: ULAMP } }); lamp.add(shade)
  const chain = noodles(1, .007, K, RD); chain.set(0, [0, 0, 0], [0, -.1, 0], [0, -.2, 0], [.03, .03, .03]); lamp.add(chain)
  // the laptop, a heavy sleeper
  const lap = new THREE.Group(); lap.position.set(0, .78, -1.28); room.add(lap)
  const uMo = { value: V(0, 0, 0) } // eyes open, mouth w, mouth h
  const screen = mesh([[rb(1.24, .86, .07, .034), [0, .45, -.03], { c: K }], [rb(1.1, .72, .05, .024), [0, .45, -.005], { c: CR, f: 30, fc: [0, .45], fs: 1 }]], {
    uniforms: { uMo, uLamp: ULAMP }, defs: 'uniform vec3 uMo; uniform float uLamp;', glsl: `col*=mix(.3,1.,uLamp); if(vF>25.&&vNl.z>.3){ vec2 p=vUv2; const vec3 B=vec3(.09,.08,.07); float s=p.x<0.?-1.:1.; float up=.05*smoothstep(.1,.6,uMo.z);
      vec2 q=(p-vec2(s*.24,.13+up))/vec2(.105,.17); float rr=length(q); float op=uMo.x; float lid=mix(-.35,1.2,op);
      if(rr<1.1){ col=B; id+=.01; } if(rr<.95){ col=vec3(.99,.97,.9); id=vId+.02; vec2 k=(q-vec2(-s*.18,-.15))/vec2(.6,.66); if(length(k)<1.&&!(abs(atan(k.y,k.x)-.8)<.46)){ col=B; id=vId+.03; } if(q.y>lid){ col=vec3(.72,.68,.6); id=vId+.04; } if(abs(q.y-lid)<.1&&op<.98){ col=B; id=vId+.03; } }
      if(length((vec2(abs(p.x)-.4,p.y+.05))/vec2(.075,.05))<1.){ col=vec3(.80,.40,.32); }
      vec2 m=(p-vec2(0.,-.17+uMo.z*.35))/vec2(uMo.y,uMo.z); float mr=length(m); if(mr<1.) discard; if(mr<1.+.028/uMo.z){ col=B; id=vId+.05; }
      if(uMo.z<.03&&abs(p.x)<uMo.y&&abs(p.y+.17)<.013) col=B; } else { vec2 m=(vL.xy-vec2(0.,.28+uMo.z*.35))/uMo.yz; if(length(m)<1.) discard; }` })
  const keys = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) keys.push([rb(.085, .05, .085, .014, 1), [-.5 + i * .1, .045, .17 + j * .1], { c: j === 1 && i === 4 ? RD : CR, i: i + j * 11 + 3 }])
  const keyb = mesh([[rb(1.24, .06, .62, .03), [0, 0, .32], { c: K }], ...keys], { glsl: 'col*=mix(.22,1.,uLamp);', defs: 'uniform float uLamp;', uniforms: { uLamp: ULAMP }, deform: 'if(pos.y>.03) pos.y+=.035*max(0.,sin(6.2832*uB+aI*.9));' }), lapArms = noodles(2, .032, K, CR); lap.add(screen, keyb, lapArms)
  const zed = sticker(canvasTex(512, 256, (g) => { letter(g, 'Z', 120, 170, 90); letter(g, 'Z', 250, 120, 130); letter(g, 'Z', 410, 90, 170) }), .3); zed.material.uniforms.uMap.value.asp = 2; zed.geometry = pl(.62, .31); zed.position.set(.74, 1.76, -1.35); room.add(zed)
  // down the hatch: a striped gullet with a tongue for a slide
  const thr = new THREE.CatmullRomCurve3([[0, 1.1, -1.32], [0, 1.1, -3.5], [.6, .4, -7], [-.4, -1.4, -11], [0, -3.2, -15], [0, -4.4, -20]].map(p => V(...p)))
  const throat = new THREE.Group(), uThr = { value: .33 }; room.add(throat)
  throat.add(mesh([[new THREE.TubeGeometry(thr, 60, 1, 22), [0, 0, 0], { c: D }]], { side: THREE.BackSide, uniforms: { uThr }, vdefs: 'uniform float uThr;', glsl: `float a=vUv2.x*40.-uTime*1.2; float b=fract(a); col=mix(vec3(.17,.15,.14),vec3(.62,.57,.50),step(.5,b)); id=vId+step(.5,b)*.02; float t=abs(vUv2.y-.5); col*=1.-.75*smoothstep(.15,.95,vUv2.x);`, deform: 'pos.xy=mix(vec2(0.,1.1),pos.xy, mix(uThr,1.,smoothstep(-2.4,-4.4,pos.z)));' }))
  let tongue; const lick = mesh([[sp(.2), [0, .84, -1.52], { c: RD, s: [1.1, .5, 1] }]]); room.add(lick)
  { const maw = mesh([[pl(1.18, .8), [0, .44, -.072], { c: '#25211d' }]], { glsl: 'if(length(vL.xy-vec2(0.,.32))<.31) discard;' }); lap.add(maw) }
  { const pts = Array.from({ length: 12 }, (_, i) => { const p = thr.getPointAt(.035 + i / 11 * .87); return [p.x, p.y - mix(.64, .86, Math.min(1, i / 2)), p.z] }); tongue = mesh([[curveTube(pts, .3, 50), [0, 0, 0], { c: RD }]], { glsl: 'col*=mix(1.,.72,step(abs(vNl.x),.13)*step(0.,vNl.y));' }); throat.add(tongue) }

  // ================================================================ the night city
  const pads = [[0, 6, -16], [-2, 7.1, -31], [2, 6.4, -46], [-1.8, 7.8, -61], [1.8, 7, -76]], ST = [0, 8, -94]
  const rail = new THREE.CatmullRomCurve3([[0, 8, -90], [0, 8, -96], [0, 13, -108], [0, 25, -126], [0, 29.5, -136], [0, 26, -145], [0, 11, -158], [1, 3, -172], [9, 7, -190], [16, 15, -207], [10, 17, -224], [-6, 11, -236], [-15, 7, -250], [-9, 13, -268], [0, 14, -280], [0, 10.2, -293], [0, 9.8, -300]].map(p => V(...p)), false, 'catmullrom', .5)
  const RL = rail.getLength(); rail.arcLengthDivisions = 600; rail.updateArcLengths()
  const near = (x, z) => { let m = 1e9; for (let i = 0; i <= 80; i++) { const p = rail.getPointAt(i / 80); m = Math.min(m, Math.hypot(p.x - x, p.z - z)) } return m }
  const winGlsl = `if(abs(vNl.y)<.5&&vF>-.5&&vF<.5){ vec2 c=vec2(abs(vNl.x)>.5?vL.z:vL.x,vL.y)/vec2(1.9,2.7); vec2 f=fract(c)-.5,k=floor(c); float g=max(fwidth(c.x),fwidth(c.y)); float r_=h21(k+vId*77.); float in_=step(length(max(abs(f)-vec2(.1,.17),0.)),.13); float on=step(.45,fract(r_+floor(uB*.5+r_*4.)*.31)); if(g<.35){ col=mix(col,mix(vec3(.30,.28,.25),vec3(1.,.95,.80),on),in_); if(g<.16) id+=in_*(.01+.02*on); if(in_*on>.5) L=max(L,.8); } }`
  const bd = (w, h) => rb(w, h, w, .8, 1).translate(0, h / 2, 0), fcs = (h, w, f = 1) => ({ f, fc: [0, h], fs: w })
  const B1 = [[cy(3.1, 3.9, 17, 14).translate(0, 8.5, 0), [0, 0, 0], {}], [cy(3.7, 3.4, .9, 14), [0, 17, 0], { c: G }], [new THREE.ConeGeometry(3.7, 5, 14), [0, 19.8, 0], { c: RD }], [sp(.6, 8, 6), [0, 22.4, 0], {}], [cy(3.4, 3.6, 6, 14), [0, 13, .1], fcs(13.2, 5.4, 1)]]
  const B2 = [[bd(8, 15), [0, 0, 0], {}], [rb(8.8, 1, 8.8, .3, 1), [0, 15, 0], { c: G }], [cy(1.7, 1.9, 3, 12), [1.4, 18, 0], { c: M }], [new THREE.ConeGeometry(2.1, 1.5, 12), [1.4, 20.2, 0], { c: K }], [bx(.3, 2, .3), [.4, 16, 1], { c: K }], [bx(.3, 2, .3), [2.4, 16, 1], { c: K }], [rb(7.2, 7, .5, .2, 1), [0, 10.4, 3.9], fcs(10.6, 6.4, 2)]]
  const B3 = [[bd(6.6, 22), [0, 0, 0], {}], [sp(3.5, 14, 7), [0, 22, 0], { c: G }], [cy(.12, .12, 5, 6), [0, 27, 0], { c: K }], [bx(2.4, 1.3, .08), [1.2, 28.6, 0], { c: RD }], [rb(5.9, 6.4, .5, .2, 1), [0, 17.4, 3.2], fcs(17.5, 5.6, 1)]]
  const lots = [[], [], []]; const tones = ['#e2d9c6', '#bdb4a2', '#f3ecda', '#a59d8e', '#d3cab6']; let put = 0
  const lay = (x, z, s) => { if (near(x, z) < 11.5 * s || (z > -96 && Math.abs(x) < 17) || (z < -284 && Math.abs(x) < 15 && z > -420)) return; const k = put++ % 3; lots[k].push({ p: [x, -14.6 - r() * 3, z], s: [s, s * (.85 + r() * .45), s], r: [0, -Math.sign(x) * Math.min(.55, Math.abs(x) * .012) + (r() - .5) * .2, 0], c: tones[(r() * 5) | 0] }) }
  for (let z = 8; z > -300; z -= 13) for (const s of [-1, 1]) { lay(s * (20 + r() * 4), z + r() * 5, .95 + r() * .35); lay(s * (37 + r() * 9), z + r() * 9, 1.15 + r() * .6) }
  for (let i = 0; i < 26; i++) lay((r() - .5) * 90, -118 - r() * 165, .8 + r() * .35); for (let i = 0; i < 12; i++) for (const sd of [-1, 1]) { const k = (i + (sd > 0)) % 3; lots[k].push({ p: [sd * (18 + (i % 3) * 7 + r() * 3), -15, -306.5 - i * 8], s: [.85, .95 + r() * .4, .85], r: [0, -sd * .45, 0], c: tones[(r() * 5) | 0] }) }
  for (let i = 0; i < 34; i++) { const x = (r() - .5) * 260; lay(x, -330 - r() * 190, .8 + r() * .5) }
  const behind = new THREE.Group(); city.add(behind)
  ;[B1, B2, B3].forEach((g, i) => { behind.add(troupe(g, { dance: 'building', glsl: winGlsl }, lots[i].filter(b => b.p[2] > -300))); city.add(troupe(g, { dance: 'building', glsl: winGlsl }, lots[i].filter(b => b.p[2] <= -300))) })
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-Math.PI / 2).translate(0, -14, -300), ink({ color: '#8d8679', color2: '#a89f8f', glsl: 'float g=step(.5,fract(vW.x/26.))*step(.5,fract(vW.z/26.)); col=mix(col,uColor2,g*step(fwidth(vW.x),3.));' })))
  // two long terraces for the chorus line
  const street = new THREE.Group(); city.add(street)
  street.add(mesh([-1, 1].flatMap(s => [[rb(6, 20, 84, .4), [s * 10.2, -4.9, -48], { c: '#9a9283' }], [rb(6.9, .8, 85, .3), [s * 10.2, 5, -48], { c: CR }], [bx(.3, .5, 84), [s * 6.75, 4.2, -48], { c: RD }]]), { glsl: winGlsl }))
  const limbs = (top = 1.1) => [...[-1, 1].flatMap(s => [[curveTube([[s * .2, .66, 0], [s * .24, .34, 0], [s * .22, .04, .02]], .05, 8, 5), [0, 0, 0], { c: K, f: -1, i: 50 }], [sp(.15, 10, 7), [s * .27, .06, .08], { c: K, s: [1, .6, 1.5], i: 51 }], [curveTube([[s * .42, top, 0], [s * .72, top - .16, .05], [s * 1.02, top + .05, .1]], .042, 8, 5), [0, 0, 0], { c: K, f: -2, i: 52 }], [sp(.1, 9, 6), [s * 1.06, top + .08, .1], { c: CR, f: -2, i: 53 }]])]
  const triFlap = new THREE.CylinderGeometry(.5, .5, .05, 3)
  const PHONE = [...limbs(1.05), [cy(.32, .52, .72, 18), [0, .98, 0], { c: K, s: [1.05, 1, .8] }], [cy(.4, .4, .1, 26), [0, 1.0, .34], { r: [Math.PI / 2 - .12, 0, 0], c: CR, f: 2, fc: [0, 1.0], fs: .74 }], [cap(.1, .8), [0, 1.5, 0], { r: [0, 0, Math.PI / 2], c: RD }], [cy(.17, .23, .2, 14), [-.5, 1.42, 0], { c: RD }], [cy(.17, .23, .2, 14), [.5, 1.42, 0], { c: RD }]]
  const MAIL = [...limbs(1.05), [rb(1.24, .86, .2, .06, 1), [0, 1.04, 0], { c: CR, f: 11, fc: [0, 1.06], fs: 1.05 }], [sp(.1, 9, 6), [0, 1.04, .1], { c: RD, s: [1, 1, .5] }]]
  const INBOX = [...limbs(.95), [rb(1.15, .62, .7, .08, 1), [0, .92, 0], { c: M, f: 2, fc: [0, .93], fs: .72 }], [bx(.95, .5, .05), [-.05, 1.35, -.1], { c: CR, r: [0, 0, .12] }], [bx(.95, .5, .05), [.06, 1.3, .06], { c: '#ddd5c2', r: [0, 0, -.1] }], [bx(.8, .4, .05), [.02, 1.26, .2], { c: CR, r: [0, 0, .05] }], [rb(1.25, .1, .8, .04, 1), [0, 1.22, 0], { c: K }]]
  const seats = [[], [], []]; for (let i = 0; i < 17; i++) for (const s of [-1, 1]) seats[(i + (s > 0 ? 1 : 0)) % 3].push({ p: [s * 8.1, 5.4, -10 - i * 4.7], s: [1.75, 1.75, 1.75], r: [0, -s * .62, 0] })
  ;[PHONE, MAIL, INBOX].forEach((g, i) => street.add(troupe(g, { dance: 'dancer' }, seats[i])))
  // the roofs you bounce on: big round drums that give way
  const drums = pads.map((p, i) => {
    const uH = { value: 0 }, top = 3.3, g = mesh([[cy(top, 2.7, 18, 26), [0, -9.4, 0], { c: i % 2 ? '#cfc7b6' : CR }], [cy(top + .35, top + .1, .7, 30), [0, -.35, 0], { c: RD }], [new THREE.SphereGeometry(top + .1, 34, 12, 0, TAU, 0, Math.PI / 2), [0, -.1, 0], { c: CR, s: [1, .18, 1], f: -5 }], [cy(top + .06, 3.12, 6.4, 26), [0, -4.1, .1], { c: i % 2 ? '#cfc7b6' : CR, f: i % 2 ? 2 : 1, fc: [0, -3.9], fs: 4.4 }]],
      { uniforms: { uH }, vdefs: 'uniform float uH;', deform: 'float r_=length(pos.xz)/3.4; if(pos.y>-1.2) pos.y-=uH*1.05*(1.-r_*r_*.55); pos.xz*=1.+uH*.2*exp(-abs(pos.y+3.)*.35); pos.y*=1.+.012*sin(6.2832*uB);', glsl: 'if(vF<-4.5&&vF>-5.5){ float a=atan(vL.z,vL.x)/6.2832*16.; float s=step(.5,fract(a)); s=mix(s,1.,step(length(vL.xz),.55)); col=mix(vec3(.95,.92,.85),vec3(.73,.25,.19),s); id=vId+s*.02; }' })
    g.position.set(...p); g.uH = uH; city.add(g); return g
  })
  // signs, in plain lettering
  const signs = [['FIVERR', 'OPEN ALL NIGHT', -9.6, 12.6, -48, .42], ['UPWORK', 'ALSO OPEN ALL NIGHT', 9.6, 13.2, -68, -.42]].map(([a, b, x, y, z, ry]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.add(mesh([[rb(8.6, 4.5, .4, .3), [0, 0, -.25], { c: K }], [cy(.16, .16, 6, 8), [-2.6, -4.6, -.3], { c: K }], [cy(.16, .16, 6, 8), [2.6, -4.6, -.3], { c: K }]])); const f = new THREE.Mesh(pl(8.2, 4.1), ink({ pat: 4, map: signTex(a, b), flat: 1 })); g.add(f); city.add(g); return g })
  // things they say
  const talk = [[0, -5.4, 9.6, -14, .3, 3.4], [1, 5.6, 9.9, -26, -.35, 3.4], [2, -5.6, 9.6, -23, .35, 3.4], [3, 5.6, 9.8, -50, -.3, 3.2], [0, -5.8, 10.6, -62, .3, 3.2], [2, 5.4, 11.4, -82, -.35, 3.8]]
  const balloons = mesh(talk.map(([c, x, y, z, ry, s]) => [pl(s, s / 2), [x, y, z], { r: [0, ry, 0], cell: c }]), { pat: 4, map: say, dance: 'bob', side: 2, flat: 1 }); street.add(balloons)
  const WING = new THREE.SphereGeometry(.5, 8, 6), FLY = [[rb(1.2, .82, .14, .05, 1), [0, 0, 0], { c: CR, f: 11, fc: [0, .02], fs: 1.0 }], ...[-1, 1].flatMap(s => [0, 1, 2].map(k => [WING, [s * (.95 + .12 * k), .22 - k * .17, -.05], { c: k === 1 ? '#ddd5c2' : CR, s: [.95 - k * .2, .24, .2], r: [0, 0, s * (.35 - k * .2)], f: -3 }]))]
  const birds = []; for (let i = 0; i < 26; i++) birds.push({ p: [(r() - .5) * 26 + (i % 2 ? 5 : -5), 11 + r() * 13, -6 - i * 11 + r() * 5], s: [1.1 + r() * .7, 1.1 + r() * .7, 1.1], r: [0, (r() - .5) * .9, (r() - .5) * .4] }); city.add(troupe(FLY, { dance: 'flyer' }, birds.filter(b => near(b.p[0], b.p[2]) > 4 || b.p[2] > -84)))
  // moon and sun
  const orb = (R_, f, c, lash) => mesh([[sp(R_, 40, 28), [0, 0, 0], { c, f, fc: [0, 0], fs: R_ * 1.5 }], ...(lash ? [[new THREE.ConeGeometry(R_ * .72, R_ * 1.2, 24), [-R_ * .25, R_ * 1.12, 0], { c: RD, r: [0, 0, .35] }], [sp(R_ * .2), [-R_ * .56, R_ * 1.72, 0], { c: CR }], [tor(R_ * .72, R_ * .13), [-.04 * R_, R_ * .66, 0], { c: CR, r: [Math.PI / 2, .35, 0] }]] : [])], { glsl: 'L=max(L,.86); L=1.6; col*=.9+.1*smoothstep(-.6,.5,N.y+N.x*.4); if(vF<.5) L=.8; if(vF>.5&&vNv.z<.4) { col=vec3(.10,.09,.08); id=vId+.09; };' })
  const moon = orb(26, 1, '#fbf3de', true); moon.position.set(-62, 92, -330); scene.add(moon); const sun = orb(62, 1, '#fdf3d6'); sun.position.set(0, -80, -640); scene.add(sun)

  // ================================================================ the coaster
  const fr = s => { const p = rail.getPointAt(clamp(s, 0, 1)), a = rail.getTangentAt(clamp(s, 0, .999)), b = rail.getTangentAt(clamp(s + .022, 0, .999)), y0 = Math.atan2(-a.x, -a.z), y1 = Math.atan2(-b.x, -b.z); return { p, yaw: y0, pitch: Math.asin(clamp(a.y, -1, 1)), roll: clamp((y1 - y0) * 2.6, -.5, .5) } }
  const ties = [], bents = [], q = new THREE.Object3D(); q.rotation.order = 'YXZ'
  const railPts = [[], []]; for (let i = 0; i <= 260; i++) { const f = fr(i / 260); q.position.copy(f.p); q.rotation.set(f.pitch, f.yaw, f.roll); q.updateMatrix(); [-.62, .62].forEach((x, k) => railPts[k].push(V(x, 0, 0).applyMatrix4(q.matrix))) }
  const nT = Math.round(RL / 1.7); for (let i = 0; i <= nT; i++) { const f = fr(i / nT), j = (r() - .5) * .1; ties.push({ p: [f.p.x, f.p.y - .14, f.p.z], s: [2 + r() * .5, .16, .34], r: [f.pitch, f.yaw + j, f.roll + j], c: r() > .5 ? '#b0a795' : '#d3cab6' }) }
  const eul = new THREE.Euler()
  const nB = Math.round(RL / 11); for (let i = 1; i < nB; i++) { const f = fr(i / nB), h = f.p.y + 14, c = Math.cos(f.yaw), s = Math.sin(f.yaw); for (const k of [-1, 1]) bents.push({ p: [f.p.x + k * c * (.9 + h * .05), f.p.y - h / 2 - .2, f.p.z - k * s * (.9 + h * .05)], s: [.55, h, .5], r: [0, f.yaw, k * .1], c: '#bdb4a2' }); const n = Math.min(3, Math.floor(h / 6)); for (let j = 0; j < n; j++) bents.push({ p: [f.p.x, f.p.y - 2.6 - j * 6, f.p.z], s: [.4, 5.6 + j * .5, .24], r: [0, f.yaw, (j % 2 ? 1 : -1) * (.55 + j * .06)], c: '#d3cab6' }) }
  const ride = new THREE.Group(); city.add(ride); const railGeo = k => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts[k]), 520, .09, 6)
  ride.add(mesh([[railGeo(0), [0, 0, 0], { c: K }], [railGeo(1), [0, 0, 0], { c: K }]]), troupe([[bx(1, 1, 1), [0, 0, 0], {}]], { deform: 'pos.y+=.35*sin(6.2832*uB+inst*.9);' }, ties), instances(new THREE.BoxGeometry(1, 1, 1), ink({}), bents))
  let sC = 0; for (let i = 0, m = 0; i < 200; i++) { const y = rail.getPointAt(i / 400).y; if (y > m) { m = y; sC = i / 400 } }
  // the cart, looking back over its shoulder at you
  const cart = new THREE.Group(); cart.rotation.order = 'YXZ'; city.add(cart)
  cart.add(mesh([[rb(1.62, .72, .16, .07), [0, .62, -1.02], { c: RD }], [rb(1.72, .13, .24, .06), [0, 1.0, -1.02], { c: CR }], ...[-1, 1].flatMap(s => [[rb(.14, .62, 2.1, .06), [s * .78, .55, 0], { c: RD }], [rb(.2, .12, 2.2, .05), [s * .78, .9, 0], { c: CR }], [cy(.26, .26, .14, 18), [s * .74, .22, -.7], { c: K, r: [0, 0, Math.PI / 2] }], [cy(.26, .26, .14, 18), [s * .74, .22, .7], { c: K, r: [0, 0, Math.PI / 2] }], [cy(.032, .032, .5, 8), [s * .5, 1.12, -.68], { c: K, r: [.35, 0, 0] }]]), [bx(1.5, .1, 2.1), [0, .28, 0], { c: K }], [cap(.045, 1.05), [0, 1.28, -.6], { c: K, r: [0, 0, Math.PI / 2] }]]))
  const eyes = mesh([[rb(.94, .5, .3, .14), [0, 0, 0], { c: RD, f: 1, fc: [0, -.06], fs: .92 }]], { glsl: 'if(vF>.5&&vNl.z>.3&&vUv2.y<-.12&&col.r>.5&&col.g<.5) col=uColor*vTint;' }); eyes.position.set(0, 1.13, -1.14); eyes.scale.setScalar(.86); cart.add(eyes)
  // clocks along the line, each one sure of itself
  const at = [.12, .215, .262, .33, .43, .52, .61, .71, .80], clocks = [], names = []; at.forEach((s, i) => { const f = fr(s), sd = i % 2 ? 1 : -1, k = i === 1 || i === 2 ? 3.8 : 4.6; const x = f.p.x + Math.cos(f.yaw) * sd * k, z = f.p.z - Math.sin(f.yaw) * sd * k, y = f.p.y + (s < .3 && s > .2 ? 2.2 : 1.4); clocks.push({ p: [x, y - 2.1, z], s: [1.9, 1.9, 1.9], r: [0, f.yaw - sd * .3, 0] }); names.push([pl(3.6, 1.8), [x + Math.sin(f.yaw) * .5, y - 2.55, z + Math.cos(f.yaw) * .95], { r: [0, f.yaw - sd * .3, 0], cell: 4 + i % 6 }]) })
  const CLOCK = [...limbs(1.35), [cy(.86, .86, .34, 34), [0, 1.4, 0], { c: K, r: [Math.PI / 2, 0, 0] }], [cy(.74, .74, .4, 34), [0, 1.4, 0], { c: CR, r: [Math.PI / 2, 0, 0], f: 2, fc: [0, 1.45], fs: 1.12, i: 9 }], ...[-1, 1].map(s => [new THREE.SphereGeometry(.3, 16, 8, 0, TAU, 0, Math.PI / 2), [s * .5, 2.14, 0], { c: RD, r: [0, 0, -s * .6] }]), [cy(.05, .05, .3, 8), [0, 2.34, 0], { c: K }]]
  ride.add(troupe(CLOCK, { dance: 'dancer', glsl: `if(vF>1.5&&vF<2.5&&vNl.z>.3){ vec2 q_=vUv2-vec2(0.,-.045); float rr=length(q_); float an=atan(q_.x,q_.y); float tk=abs(fract(an/6.2832*12.+.5)-.5); if(rr>.52&&rr<.6&&tk<.1) col=vec3(.09,.08,.07); float s_=floor(vId*97.); float m1=uB*.9+s_, h1=s_*1.7+uB*.075; vec2 a=vec2(sin(m1),cos(m1)), b=vec2(sin(h1),cos(h1)); float da=length(q_-a*clamp(dot(q_,a),0.,.46)), db=length(q_-b*clamp(dot(q_,b),0.,.3)); if(da<.026){col=vec3(.09,.08,.07); id=vId+.07;} if(db<.038){col=vec3(.73,.25,.19); id=vId+.08;} if(rr<.06){ col=vec3(.09,.08,.07); id=vId+.09; } }` }, clocks), mesh(names, { pat: 4, map: say, side: 2, flat: 1 }))
  // briefs that fly at you
  const sheetTex = canvasTex(512, 640, (g, w, h) => { g.fillStyle = CR; g.fillRect(0, 0, w, h); g.strokeStyle = K; g.lineWidth = 20; g.strokeRect(10, 10, w - 20, h - 20); letter(g, 'BRIEF', w / 2, 100, 110, { max: 400, fill: RD, drop: 0, line: CR, shine: 0 }); g.strokeStyle = K; g.lineWidth = 9; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.beginPath(); for (let x = 50; x < (i % 3 === 2 ? 300 : 460); x += 6) g.lineTo(x, 205 + i * 44 + Math.sin(x * .16 + i) * 7); g.stroke() } })
  const paperGeo = parts([[pl(.8, 1), [0, 0, 0], {}]]), paper = (id) => new THREE.Mesh(paperGeo, toon({ pat: 4, map: sheetTex, side: 2, ...(id ? { id } : { flat: 1 }), glsl: id ? 'L=.74;' : '', deform: 'pos.z+=.1*sin(pos.y*5.+uB*6.2832)+pos.x*pos.x*.25;' }))
  const briefs = Array.from({ length: 7 }, () => { const m = paper(); m.visible = false; ride.add(m); return m })
  const held = [R, L].map((h, i) => { const m = paper(2.62 + i * .05); m.scale.setScalar(.27); m.position.set(0, .05, -.17); m.rotation.set(-.95, 0, .12); h.add(m); return m })
  const pet = mesh(FLY, { id: 2.55, deform: 'float e_=max(0.,abs(pos.x)-.5); pos.y+=e_*(sin(12.566*uB)*1.2+.2);' }); pet.scale.setScalar(.19); pet.position.set(0, -.07, -.16); pet.rotation.set(-1.0, 0, 0); R.add(pet)

  // ================================================================ the workshop roof
  const SZ = -303.2, FL = 9.6
  shop.add(mesh([[rb(15, 1.2, 26, .3), [0, FL - .62, -309], { c: '#a39b8b' }], [rb(15.6, .5, 26.6, .2), [0, FL - 1.4, -309], { c: K }], [bx(13, 20, 24), [0, FL - 11.6, -309], { c: '#87806f' }],
    ...[-1, 1].flatMap(s => [[rb(.5, .8, 26, .15), [s * 7.2, FL + .3, -309], { c: CR }], [rb(2.6, .22, 1.3, .08), [s * 3.5, FL + 1.1, -304.6], { c: D }], [bx(.18, 1.1, .18), [s * 2.5, FL + .5, -304.6], { c: K }], [bx(.18, 1.1, .18), [s * 4.5, FL + .5, -304.6], { c: K }], [cy(.07, .07, 5, 8), [s * 5.6, FL + 2.5, -306], { c: K }], [sp(.34), [s * 5.6, FL + 5.2, -306], { c: CR, f: 1, fc: [s * 5.6, FL + 5.2], fs: .5 }]]),
    [cy(.26, .3, .08, 18), [1.24, FL + .66, SZ + .3], { c: RD }], [cy(.05, .05, .64, 8), [1.24, FL + .32, SZ + .3], { c: K }], [cy(.2, .22, .05, 14), [1.24, FL + .02, SZ + .3], { c: K }],
    [curveTube([[-5.6, FL + 5.2, -306], [0, FL + 4.3, -306], [5.6, FL + 5.2, -306]], .025, 20, 5), [0, 0, 0], { c: K }], ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => [sp(.13, 10, 8), [i * 1.15, FL + 4.2 + (i * 1.15 / 5.6) ** 2 * .9, -306], { c: i % 2 ? RD : CR }]),
    [rb(1.1, .5, .8, .08), [-3.6, FL + 1.45, -304.6], { c: RD }], [tor(.24, .05), [-3.6, FL + 1.75, -304.6], { c: K }], [cy(.26, .24, .5, 16), [3.1, FL + 1.45, -304.6], { c: G }], [cy(.03, .03, .7, 6), [3.1, FL + 1.9, -304.6], { c: RD, r: [0, 0, .2] }], [cy(.03, .03, .7, 6), [3.2, FL + 1.9, -304.6], { c: CR, r: [0, 0, -.2] }], [cy(.4, .4, .24, 6), [4.2, FL + 1.33, -304.4], { c: M }]],
  { glsl: 'if(vF<.5&&vNl.y>.7&&abs(vW.x)<7.&&vW.y<9.65){ float b=step(.93,fract(vW.x/1.1)); col*=1.-.55*b*step(fwidth(vW.x),.05); }' }))
  // the website: a page with legs, two eyes over the top edge and three things missing
  const site = new THREE.Group(); shop.add(site); const siteBody = new THREE.Group(); site.add(siteBody); const uBuilt = { value: 0 }
  const page = mesh([[rb(2.4, 2.9, .22, .1), [0, 1.45, 0], { c: K }], [rb(2.24, 2.74, .12, .05), [0, 1.45, .07], { c: CR, f: -7 }], [rb(2.24, .26, .14, .04), [0, 2.69, .08], { c: M }], ...[0, 1, 2].map(i => [sp(.06), [-.98 + i * .17, 2.69, .16], { c: i ? CR : RD }])], { uniforms: { uBuilt }, defs: 'uniform float uBuilt;', glsl: `if(vF<-6.5&&vF>-7.5){ for(int i=0;i<3;i++){ vec2 c=i==0?vec2(0.,2.31):(i==1?vec2(0.,1.45):vec2(0.,.46)); vec2 h_=i==0?vec2(1.03,.19):(i==1?vec2(1.03,.56):vec2(.68,.24)); vec2 a=abs(vL.xy-c)-h_; float e=abs(max(a.x,a.y)); if(e<.022&&fract((vL.x+vL.y)*4.5)<.62&&float(i)>=uBuilt) col=vec3(.45,.42,.38); } }` })
  const peep = mesh([[sp(.3), [-.34, 0, 0], { c: CR, f: 0 }], [sp(.3), [.34, 0, 0], { c: CR }]], { defs: '', glsl: 'vec2 q_=vec2(vL.x-sign(vL.x)*.34,vL.y)-vec2(.02,-.03); if(vNl.z>.2){ vec2 k=q_/vec2(.15,.2); if(length(k)<1.&&!(abs(atan(k.y,k.x)-.8)<.46)){ col=vec3(.09,.08,.07); id=vId+.03; } }' }); peep.position.set(0, 3.0, .02)
  const siteLimb = noodles(4, .075, K, K); siteBody.add(page, peep); site.add(siteLimb)
  const mk = (w, h, draw, cw = 1024) => canvasTex(cw, Math.round(cw * h / w), draw), PT = []
  const part = (w, h, tex, slot) => { const g = new THREE.Group(); g.add(mesh([[rb(w, h, .12, .05), [0, 0, 0], { c: K }]]), new THREE.Mesh(pl(w * .965, h - w * .035).translate(0, 0, .066), ink({ pat: 4, map: tex, flat: 1 })), mesh([-1, 1].flatMap(s => [[cy(.05, .05, .06, 6), [s * (w / 2 - .09), h / 2 - .09, .08], { c: M, r: [Math.PI / 2, 0, 0] }], [cy(.05, .05, .06, 6), [s * (w / 2 - .09), -h / 2 + .09, .08], { c: M, r: [Math.PI / 2, 0, 0] }]]))); g.slot = slot; siteBody.add(g); PT.push(g); return g }
  part(2.06, .4, mk(2.06, .4, (g, w, h) => { g.fillStyle = '#57524a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) { g.fillStyle = CR; g.beginPath(); g.roundRect(w * .47 + i * w * .16, h * .4, w * .12, h * .2, 12); g.fill() } }), [0, 2.31, .18])
  part(2.06, 1.14, mk(2.06, 1.14, (g, w, h) => { g.fillStyle = '#cfc7b6'; g.fillRect(0, 0, w, h); g.fillStyle = CR; g.beginPath(); g.arc(w * .72, h * .32, 74, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = K; g.stroke(); for (const [x, y, s, c] of [[.3, .2, 1, '#8d877b'], [.62, .42, .8, '#57524a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(w * (x - .36 * s), h * 1.1); g.quadraticCurveTo(w * x, h * (y - .22), w * (x + .36 * s), h * 1.1); g.fill(); g.stroke() } g.fillStyle = K; for (const x of [.27, .35]) { g.beginPath(); g.ellipse(w * x, h * .52, 13, 28, 0, 0, 7); g.fill() } g.beginPath(); g.lineWidth = 9; g.arc(w * .31, h * .62, 40, .3, 2.84); g.stroke() }), [0, 1.45, .18])
  part(1.36, .48, mk(1.36, .48, (g, w, h) => { g.fillStyle = RD; g.fillRect(0, 0, w, h); letter(g, 'CLICK ME', w / 2, h * .52, 190, { drop: K, max: w * .84 }) }), [0, .46, .18])
  const logo = mesh([[new THREE.CylinderGeometry(.17, .17, .09, 5), [0, 0, 0], { c: RD, r: [Math.PI / 2, 0, 0] }], [sp(.13), [0, 0, .02], { c: CR, s: [1, 1, .5], f: 1, fc: [0, 0], fs: .24 }]]); PT[0].add(logo); logo.position.set(-.76, 0, .13)
  // the tools in your hands
  const wrench = mesh([[rb(.035, .02, .24, .008), [0, 0, -.1], { c: G }], [tor(.034, .013), [0, 0, -.235], { c: G, r: [Math.PI / 2, 0, 0] }], [rb(.045, .024, .04, .006), [0, 0, -.02], { c: RD }]], { id: 2.52 }); wrench.position.set(-.01, -.035, -.09); wrench.rotation.set(0, .9, 0); R.add(wrench)
  const stamp = mesh([[cy(.028, .036, .13, 14), [0, 0, 0], { c: RD }], [sp(.045), [0, .075, 0], { c: RD }], [rb(.27, .06, .15, .015), [0, -.09, 0], { c: K }]], { id: 2.52 }); stamp.position.set(-.01, -.05, -.1); stamp.rotation.set(-1.25, 0, 0); R.add(stamp)
  const sent = new THREE.Mesh(pl(2.0, 1.0), ink({ pat: 4, side: 2, flat: 1, map: canvasTex(1024, 512, (g, w, h) => { g.translate(w / 2, h / 2); g.strokeStyle = RD; g.lineWidth = 34; g.beginPath(); g.roundRect(-460, -190, 920, 380, 50); g.stroke(); g.lineWidth = 8; g.beginPath(); g.roundRect(-425, -155, 850, 310, 30); g.stroke(); g.font = '250px "Dela Gothic One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = RD; g.fillText('SENT', 0, 12, 790); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc((r() - .5) * 960, (r() - .5) * 420, 2 + r() * 7, 0, 7); g.fill() } }) })); sent.position.set(.05, 1.45, .27); sent.rotation.z = .2; siteBody.add(sent)
  // the note with opinions
  const note = new THREE.Group(); shop.add(note)
  const noteBody = mesh([[rb(.62, .62, .07, .02), [0, .55, 0], { c: '#e3a196', f: 3, fc: [0, .55], fs: .56 }], [bx(.64, .13, .075), [0, .82, 0], { c: RD }]], { deform: 'pos.z+=.35*pow(max(0.,.5-pos.y),2.)*2.; pos.x*=1.+.05*cos(6.2832*uB);' }), noteLimb = noodles(4, .024, K, K), bub = [10, 11, 13].map(c => { const m = mesh([[pl(1.3, .65), [0, 0, 0], { cell: c }]], { pat: 4, map: say, side: 2, flat: 1 }); m.position.set(-.12, 1.42, .1); note.add(m); return m }); note.add(noteBody, noteLimb)
  // the cannon, who loves mornings
  const gun = new THREE.Group(); gun.position.set(0, FL, -311.4); shop.add(gun); const barrel = new THREE.Group(); barrel.position.y = 1.7; barrel.rotation.order = 'YXZ'; gun.add(barrel); const uK = { value: 0 }
  barrel.add(mesh([[sp(1.08, 26, 18), [0, 0, 0], { c: K, f: 1, fc: [0, .36], fs: 1.15 }], [cy(.98, 1.06, 3.4, 26), [0, 0, -1.6], { c: K, r: [-Math.PI / 2, 0, 0] }], [tor(1.02, .13), [0, 0, -.4], { c: CR }], [tor(1.0, .12), [0, 0, -1.7], { c: RD }], [tor(1.06, .2), [0, 0, -3.3], { c: CR }], [cy(.4, .46, .2, 20), [0, 1.12, .12], { c: CR, r: [.12, 0, 0] }]], { uniforms: { uK }, vdefs: 'uniform float uK;', deform: 'float b_=exp(-pow((pos.z+3.2-uK*3.2)*1.3,2.))*step(.01,uK)*(1.-uK)*1.6*smoothstep(-.3,-1.1,pos.z); pos.xy*=1.+b_*.6; pos.z*=1.+.04*sin(6.2832*uB);' }))
  const btn = mesh([[cy(.31, .33, .24, 20), [0, 0, 0], { c: RD }]]); btn.position.set(0, 1.3, .14); btn.rotation.x = .12; barrel.add(btn)
  gun.add(mesh([-1, 1].flatMap(s => [[tor(.86, .13), [s * 1.35, .95, 0], { c: RD, r: [0, Math.PI / 2, 0] }], ...[0, 1, 2, 3].map(i => [bx(.1, 1.6, .1), [s * 1.35, .95, 0], { c: CR, r: [i * Math.PI / 4, 0, 0] }]), [sp(.22), [s * 1.42, .95, 0], { c: K }]]).concat([[rb(2.6, .4, 1, .1), [0, 1.0, 0], { c: M }]])))
  const PUFF = []; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r(); PUFF.push({ p: [Math.cos(a) * d * 2.4, Math.sin(a) * d * 1.9 + .4, -r() * 3.4], s: Array(3).fill(.5 + r() * .7), c: r() > .4 ? CR : G }) } const smoke = troupe([[sp(1, 14, 10), [0, 0, 0], { c: '#ffffff', f: 1, fc: [0, 0], fs: 1.5 }]], {}, PUFF); smoke.position.set(0, FL + 4, -314.6); shop.add(smoke)
  const TRAIL = []; for (let i = 0; i < 20; i++) TRAIL.push({ p: [Math.sin(i * 1.9) * .5, 0, 0], s: Array(3).fill(.6 + i * .06), c: i % 3 ? CR : G })
  // the wall at the edge of the roof, and the last letter of the night
  shop.add(mesh([[rb(15, .9, .7, .15), [0, FL + .4, -321.6], { c: CR }], [rb(15.4, .2, 1, .08), [0, FL + .92, -321.6], { c: G }]]))
  const last = new THREE.Group(); shop.add(last); last.add(mesh([[rb(1.3, .88, .2, .06), [0, .98, 0], { c: CR, f: 12, fc: [0, 1.0], fs: 1.08 }], [sp(.11), [0, .97, .11], { c: RD, s: [1, 1, .5] }]], { deform: 'pos.x*=1.+.05*cos(6.2832*uB); pos.y*=1.-.04*cos(6.2832*uB);' })); const lastLimb = noodles(4, .045, K, K), lastSay = mesh([[pl(1.9, .95), [0, 0, 0], { cell: 14 }]], { pat: 4, map: say, side: 2, flat: 1 }); lastSay.position.set(.72, 1.95, 0); last.add(lastLimb, lastSay)

  // ---------------------------------------------------------------- noises
  const J = { font: 'Dela Gothic One', fill: CR, fill2: RD, line: K, out: CR, size: 250, depth: 22, slant: -.08 }
  const N = (t, h, p, par, o) => { const s = sticker(sfxTex(t, { ...J, ...o }), h); s.position.set(...p); par.add(s); return s }
  const s1 = N('CLICK', .26, [-.98, 1.3, -.95], room), s2 = N('YAAAWN', .2, [.62, 1.78, -1.2], room, { arc: .3, slant: 0 }), s3 = N('GULP', .5, [0, 1.62, -1.2], room), s4 = [0, 1, 2, 3, 4].map(i => N(['BOING', 'BOING', 'SPROING', 'BOING', 'DOINK'][i], 1.5, [pads[i][0] + (i % 2 ? 3.3 : -3.3), pads[i][1] + .9, pads[i][2] - 1.4], city, { seed: 4 + i, arc: .25 }))
  const s5 = N('CLANK CLANK', 1.2, [4.4, 20, -119], city), s6 = N('WHEEEEE', 2.6, [3.2, 14, -164], city, { grow: .8, arc: .3 }), s7 = N('BONK', .4, [.75, 11.75, SZ + .3], shop), s8 = N('STAMP!', .42, [.62, 11.4, SZ + .5], shop), s9 = N('BOOM', 1.7, [0, 14.75, -312.9], shop, { grow: .5, arc: .3 })

  // ================================================================ timing
  const hop = track([[.186, -1], [.228, 0], [.266, 1], [.304, 2], [.342, 3], [.38, 4], [.422, 5]]), sAt = track([[.42, .004], [.445, .012], [.5, sC - .035], [.528, sC + .008], [.545, sC + .05], [.575, .40], [.6, .56], [.625, .72], [.65, .88], [.672, .975], [.68, .985]])
  const desk = track([[0, -.05, 1.42, .05, -.06, .36, .05, 62], [.03, -.05, 1.42, .02, -.06, .34, .04, 62], [.05, 0, 1.5, .34, .02, .02, 0, 64], [.068, 0, 1.46, .05, -.02, 0, 0, 62], [.088, 0, 1.44, -.1, -.06, 0, -.02, 62], [.11, 0, 1.5, .08, -.1, .0, .03, 66], [.135, 0, 1.36, -.42, -.06, 0, 0, 76], [.15, 0, 1.12, -1.25, .0, 0, 0, 96], [.17, .1, .85, -5.2, -.12, -.1, .3, 100], [.186, -.2, -1.2, -10.6, -.4, .1, -.2, 104]])
  const roof = track([[.676, 0, 11.36, -300.2, 0, 0, 0, 74], [.7, 0, 10.92, -301.4, -.1, 0, 0, 72], [.74, .05, 10.92, -301.4, -.1, -.04, .02, 72], [.815, -.03, 10.9, -301.4, -.1, .03, -.02, 72], [.83, 0, 11.0, -301.15, -.08, 0, 0, 74], [.842, 0, 10.9, -301.5, -.12, 0, .03, 66], [.856, 0, 11.3, -301.0, .06, 0, 0, 76], [.872, .1, 11.7, -306.2, .07, 0, 0, 72], [.882, 0, 12.1, -307.2, .02, 0, 0, 72], [.893, 0, 12.95, -309.75, -.27, 0, 0, 72], [.9, 0, 12.92, -309.77, -.26, 0, 0, 72], [.91, 0, 13.0, -309.2, .1, 0, 0, 86], [.93, 0, 13.3, -312.4, .1, 0, 0, 72], [.955, 0, 11.7, -319.0, -.02, 0, 0, 64], [1, 0, 11.66, -319.15, -.05, 0, 0, 56]])
  // hands: pose tracks; `grab` below pulls them on to things
  const rest = [.27, -.27, -.52, .4, .2, -.4], gripK = [.3, -.36, -.62, .25, .1, -.1, ...P.grip]
  const hr = track([
    [0, .3, -.34, -.5, .3, .2, -.3, ...P.relax], [.05, .3, -.36, -.5, .3, .2, -.3, ...P.relax], [.07, .16, -.16, -.62, .35, .2, -.1, ...P.point], [.088, .14, -.12, -.68, .3, .2, -.1, ...P.point], [.105, .3, -.12, -.5, 1.2, .2, -.1, ...P.open], [.135, .3, -.02, -.52, 1.35, .1, -.3, ...P.open], [.16, .36, -.1, -.6, .6, .1, -.4, ...P.open], [.186, .37, -.08, -.6, .7, .1, -.4, ...P.open],
    [.43, ...gripK], [.525, ...gripK], [.54, .3, -.04, -.6, 1.1, .1, -.15, ...P.open], [.572, .31, -.02, -.6, 1.15, .1, -.2, ...P.open], [.592, ...gripK], [.606, .26, -.1, -.52, .9, .1, -.1, ...P.open], [.618, .22, .02, -.66, .8, .1, .0, ...P.reach], [.628, .24, -.1, -.56, .75, .25, -.15, ...P.grip], [.672, .27, -.16, -.52, .7, .3, -.2, ...P.grip], [.684, .3, -.2, -.5, .8, .1, -.3, ...P.open],
    [.692, .3, -.12, -.6, .3, .35, -.6, ...P.grip], [.812, .3, -.12, -.6, .3, .35, -.6, ...P.grip], [.822, .22, .08, -.46, .95, .1, -.1, ...P.grip], [.834, .2, .16, -.4, 1.25, .1, -.05, ...P.grip], [.842, .1, -.06, -.74, .25, .1, .0, ...P.grip], [.852, .24, -.02, -.5, .8, .1, -.1, ...P.grip], [.866, .32, -.4, -.45, .6, .2, -.3, ...P.relax], [.884, .16, .16, -.5, 1.1, .05, -.05, ...P.open], [.896, .06, -.12, -.7, .1, .0, .0, ...P.open], [.908, .3, .0, -.5, 1.2, .1, -.3, ...P.open], [.935, .3, -.36, -.5, .5, .2, -.3, ...P.relax], [.96, .27, -.24, -.56, .5, .25, -.4, ...P.relax], [1, .22, -.2, -.6, .55, .3, -.35, ...P.point]])
  const hl = track([
    [0, .2, -.12, -.6, .5, .1, -.2, ...P.reach], [.016, .16, -.02, -.66, .6, .1, -.2, ...P.grip], [.034, .16, -.08, -.66, .5, .1, -.2, ...P.grip], [.05, .28, -.28, -.52, .5, .2, -.3, ...P.open], [.08, .3, -.36, -.5, .3, .2, -.3, ...P.relax], [.105, .3, -.16, -.5, 1.2, .2, -.1, ...P.open], [.135, .3, -.05, -.52, 1.35, .1, -.3, ...P.open], [.16, .36, -.12, -.6, .6, .1, -.4, ...P.open], [.186, .37, -.1, -.6, .7, .1, -.4, ...P.open],
    [.43, ...gripK], [.527, ...gripK], [.542, .32, -.05, -.6, 1.1, .1, -.2, ...P.open], [.574, .31, -.03, -.6, 1.15, .1, -.15, ...P.open], [.592, ...gripK], [.64, .27, -.14, -.52, .9, .1, -.1, ...P.open], [.65, .2, .03, -.68, .8, .1, .0, ...P.reach], [.66, .24, -.1, -.56, .75, .25, -.15, ...P.grip], [.672, .27, -.16, -.52, .7, .3, -.2, ...P.grip], [.684, .3, -.2, -.5, .8, .1, -.3, ...P.open],
    [.692, .3, -.16, -.7, .85, .1, -.15, ...P.open], [.815, .3, -.16, -.7, .85, .1, -.15, ...P.open], [.83, .3, -.2, -.6, 1.0, .1, -.3, ...P.open], [.852, .28, -.22, -.56, .9, .1, -.3, ...P.open], [.866, .3, -.36, -.5, .5, .2, -.3, ...P.relax], [.89, .3, -.36, -.5, .5, .2, -.3, ...P.relax], [.908, .28, .03, -.5, 1.2, .1, -.25, ...P.open], [.935, .3, -.34, -.5, .5, .2, -.3, ...P.relax], [.97, .27, -.26, -.56, .9, .2, -.5, ...P.open], [1, .22, -.22, -.6, 1.0, .2, -.6, ...P.open]])
  const BU = [[.692, .712, 0], [.735, .752, 1], [.775, .79, 2]] // [picked up, on the page, slot]
  const tmp = V(), inv = new THREE.Matrix4(), back = (k, a) => { const x = k - 1; return 1 + (a + 1) * x * x * x + a * x * x }

  const w = {
    scene, cam, hands: [R, L], handsFree: true, style: style(), hue: RD,
    fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0, ang: 1.25, sz: [1.5, 1.15, 1.5], so: [0, 0, 0, 0, 0, 0] }, rig: {},
    cap: { bg: '#f3ecda', fg: '#1a1714', line: '#1a1714', drop: '#b9402f' },
    captions: [
      [.04, .125, 'tr', 'Before the jobs, there was this desk. We both worked nights.'],
      [.205, .295, 'bl', 'Fiverr and Upwork. Websites and web apps, alongside university.'],
      [.32, .41, 'tr', 'It is 3 am. Somebody, somewhere, is having lunch and an idea.'],
      [.435, .52, 'tl', 'Every clock on this ride is right. That is the problem.'],
      [.585, .672, 'br', 'They call it a brief. It never is.'],
      [.69, .775, 'tl', 'Header, picture, button. Hold still, you.'],
      [.79, .865, 'tl', 'Final version. Final final version.'],
      [.905, .99, 'tr', 'Off it goes. Now I can finally slee'],
    ],
    events: [[.032, .3, 'snap'], [.148, .45, 'tunnel'], [.228, .55, 'land'], [.266, .45, 'land'], [.304, .45, 'land'], [.342, .45, 'land'], [.38, .45, 'land'], [.422, .5, 'land'], [.445, .3, 'snap'], [.475, .25, 'snap'], [.54, .35, 'dash'], [.58, .25, 'pass'], [.618, .25, 'whiff'], [.65, .25, 'whiff'], [.674, .5, 'land'], [.712, .35, 'snap'], [.752, .35, 'snap'], [.79, .35, 'snap'], [.842, .9, 'punch'], [.88, .3, 'jump'], [.9, 1, 'smash'], [.965, .3, 'land']],
    update(u, t, tick, rig) {
      const ph = hop(u)[0], tw = Math.floor(t * 12) / 12, calm = rig.still ? .25 : 1; UB.value = Math.floor((tw * 2 * calm + (ph + 1)) * 12) / 12
      const B = t * 2 * calm + ph + 1, pulse = Math.abs(Math.sin(Math.PI * B)), up = .5 - .5 * Math.cos(TAU * UB.value), sway = Math.sin(Math.PI * UB.value), night = u < .186
      const inHop = !night && u < .422, inCart = u >= .422 && u < .676, inShop = u >= .676
      room.visible = night; city.visible = !night; street.visible = u < .5; behind.visible = u < .72; shop.visible = u > .56; ride.visible = u > .24 && u < .72; moon.visible = !night && u < .9; sun.visible = u > .7
      ULAMP.value = u < .032 ? 0 : 1; const dawn = UDAWN.value = ss(.8, .97, u) * .999 * (night ? 0 : 1); sun.position.y = mix(-150, 78, ss(.84, .985, u)); USUN.value = (sun.position.y - 12) / 330; moon.position.y = mix(92, -30, ss(.7, .88, u)); moon.rotation.z = sway * .06; sun.rotation.z = sway * .05; sun.scale.y = .97 + .05 * up
      UIRIS.value = night ? ss(.176, .186, u) * .97 : Math.max(1 - ss(.186, .206, u), ss(.972, 1, u) * .5)
      rig.step = 0; rig.wind = inCart ? .25 + ss(.53, .56, u) * .6 : 0; rig.engine = inCart ? .12 + .2 * ss(.43, .45, u) * (1 - ss(.5, .53, u)) : 0
      w.fx.lines = Math.max(ss(.535, .56, u) * (1 - ss(.585, .6, u)) * .75, ss(.84, .843, u) * (1 - ss(.848, .856, u)) * .6); w.fx.speed = 0; w.fx.skew = sway * 12; w.fx.split = ss(.505, .516, u) * (1 - ss(.529, .537, u))
      const a = hr(u).slice(), b = hl(u).slice()
      // -------------------------------- camera
      cam.rotation.order = 'YXZ'; let g = 0, dip = 0
      if (night) { const k = desk(u); cam.position.set(k[0], k[1], k[2]); cam.rotation.set(k[3], k[4], k[5]); cam.fov = k[6] }
      else if (inHop) {
        const i = Math.floor(ph), f = ph - i, p0 = i < 0 ? [0, 30, 3] : pads[i], p1 = i + 1 > 4 ? [0, 7.72, -90.6] : pads[i + 1], fall = i < 0; g = fall ? f / .92 : clamp((f - .1) / .8); g = Math.min(1, g); const H = 5.2 + (i % 2) * .7
        const y = fall ? mix(p0[1], p1[1], g * g) : mix(p0[1], p1[1], g) + 4 * H * g * (1 - g); dip = f < .1 && !fall ? Math.cos(f / .1 * Math.PI / 2) : f > .9 ? Math.sin((f - .9) / .1 * Math.PI / 2) : 0; if (i === 4 && f > .9) dip *= .3
        cam.position.set(mix(p0[0], p1[0], g), y + 1.75 - dip * 1.15, mix(p0[2], p1[2], g)); const air = 4 * g * (1 - g), yaw = Math.atan2(p0[0] - p1[0], p0[2] - p1[2]) * .8
        cam.rotation.set(fall ? mix(-.75, -.42, g) : mix(.02, -.36, ss(.1, .75, g)) + ss(.8, 1, g) * .3 + dip * .02, fall ? 0 : yaw * air, fall ? Math.sin(g * 5) * .25 * (1 - g) : (i % 2 ? 1 : -1) * .07 * Math.sin(g * Math.PI * 2)); cam.fov = fall ? mix(88, 78, g) : 74 + air * 8 - dip * 6
        // arms go up as you rise, push down as you land
        const arm = fall ? Math.sin(g * Math.PI) * .7 + .3 : air, wag = Math.sin(ph * Math.PI) * .03
        a.splice(0, 12, mix(.31, .38, arm), mix(-.3, -.07, arm) - dip * .04 + wag, -.58, mix(.05, .8, arm), .15, mix(-.1, -.45, arm), ...P.open); b.splice(0, 12, mix(.31, .39, arm), mix(-.3, -.09, arm) - dip * .04 - wag, -.58, mix(.05, .85, arm), .15, mix(-.1, -.5, arm), ...P.open)
        const pt = ss(1.35, 1.5, ph) * (1 - ss(2.62, 2.74, ph)); if (pt) { const q = [.2, -.13 + air * .08, -.56, .75, .2, .05, ...P.grip]; for (let j = 0; j < 12; j++) a[j] = mix(a[j], q[j], pt) }
        const e = ss(4.6, 4.95, ph); if (e) for (let j = 0; j < 12; j++) { a[j] = mix(a[j], gripK[j], e); b[j] = mix(b[j], gripK[j], e) }
      }
      const s = sAt(u)[0], f = fr(s), jolt = (u > .425 && u < .53 ? .02 : .05) * calm
      cart.position.copy(f.p); cart.rotation.set(f.pitch, f.yaw, f.roll); cart.position.y += pulse * jolt + .02; cart.rotation.z += Math.sin(Math.PI * B) * jolt * .5; cart.updateMatrix(); eyes.position.y = 1.13 + .06 * up; eyes.rotation.set(-.12, sway * .1, sway * .07)
      if (inCart) { tmp.set(0, 1.8, .12).applyMatrix4(cart.matrix); cam.position.copy(tmp); const crest = ss(sC - .05, sC + .02, s) * (1 - ss(sC + .06, sC + .14, s)); cam.rotation.set(f.pitch * .92 - .13 - crest * .22, f.yaw, f.roll * .9 + cart.rotation.z - f.roll); cam.fov = 78 + ss(.54, .57, u) * 14 * (1 - ss(.6, .64, u)) }
      if (inShop) { const k = roof(u); cam.position.set(k[0], k[1], k[2]); cam.rotation.set(k[3], k[4], k[5]); cam.fov = k[6]; cam.position.y += Math.sin(clamp((u - .676) / .016) * Math.PI) * .7 + Math.sin(clamp((u - .858) / .02) * Math.PI) * .6 }
      // the shared beat, felt in the knees, and the film slipping in the gate
      if (!inHop) { const amt = (night ? .012 * (1 - ss(.12, .14, u)) : inShop ? .028 * (1 - ss(.93, .97, u) * .5) : 0) * calm; cam.position.y += (pulse - .5) * amt; cam.rotation.z += Math.sin(Math.PI * B) * amt * .35 }
      const gw = calm * .0016; cam.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: Math.sin(tick * 2.4) * gw * .6, offsetY: (((tick * 7919) % 7) / 3.5 - 1) * gw, width: 1, height: 1 }
      cam.updateMatrixWorld(true); inv.copy(cam.matrixWorld).invert()
      const sq = clamp((cam.aspect || 1.6) / 1.45, .56, 1.04); let ga = 0, gb = 0 // how far each hand has been pulled on to something
      const pull = (k, pt, wt, side, o = [0, 0, 0]) => { tmp.copy(pt).applyMatrix4(inv); k[0] = mix(k[0] * sq, tmp.x * side + o[0], wt); k[1] = mix(k[1], tmp.y + o[1], wt); k[2] = mix(k[2], tmp.z + o[2], wt); return 1 }
      // -------------------------------- desk
      if (night) {
        const on = u > .032, wake = ss(.062, .074, u), nod = on ? 1 : .55; shade.position.set(.1 + sway * .02, .72 * nod + up * .035 + .12, .1); shade.rotation.set(-.12, .35, -.2 - sway * .08 - (on ? 0 : .5)); lampNeck.set(0, [0, .03, 0], [-.3 - sway * .05, .45, 0], [shade.position.x - .02, shade.position.y + .12, .1], [.04, .04, .04])
        const pl_ = ss(.016, .03, u) * (1 - ss(.034, .04, u)), bead = V(shade.position.x + .1, shade.position.y - .3 - pl_ * .1, .16); chain.set(0, [shade.position.x + .06, shade.position.y - .1, .12], [bead.x, bead.y + .1, bead.z], [bead.x, bead.y, bead.z], [.028, .028, .028])
        const gr = 1 - ss(.038, .048, u); if (gr > 0) gb = pull(b, V(lamp.position.x + bead.x, lamp.position.y + bead.y, lamp.position.z + bead.z), gr, -1, [.0, -.06, .1])
        const yawn = ss(.074, .086, u) * (1 - ss(.094, .102, u)), eat = ss(.112, .14, u), swallow = ss(.136, .15, u); uMo.value.set(Math.max(0, wake * (1 - yawn * .9)), .08 + yawn * .12 + eat * .3 + swallow * .3, .012 + yawn * .15 + eat * .2 + swallow * .4)
        lap.scale.set(1 - yawn * .08 + eat * .1, 1 + yawn * .2 + eat * .16 + up * .012, 1); screen.rotation.x = -.06 - yawn * .14 + eat * .05; screen.rotation.z = sway * .012 * wake; keyb.rotation.x = eat * .1
        const st = Math.max(yawn, 0), ey = mix(.02, .95, st), ex = mix(.72, .98, st) - eat * .1; for (const k of [0, 1]) { const sd = k ? 1 : -1; lapArms.set(k, [sd * .6, .35, -.02], [sd * (.9 + .15 * st), .2 + st * .2 + eat * .3, .1], [sd * ex, ey + eat * .5 + up * .03, mix(.25, .1, st) + eat * .5], [.06, .055, .06]) }
        s1.pop(u, .032, .038, .058, tick, .1); s2.pop(u, .078, .086, .1, tick, -.1); s3.pop(u, .133, .139, .15, tick, 0); zed.visible = u > .032 && u < .062; zed.scale.setScalar(.8 + up * .2); throat.visible = u > .07; lick.visible = u > .07 && u < .147; tongue.visible = u >= .147; uThr.value = u < .147 ? .33 : 1; walls.visible = card.visible = wallClock.visible = lamp.visible = lap.visible = u < .147
        const poke = ss(.066, .072, u) * (1 - ss(.074, .08, u)); a[2] -= poke * .1
      } else { s4.forEach((m, i) => m.pop(u, .226 + i * .038, .232 + i * .038, .254 + i * .038, tick, i % 2 ? -.15 : .15)); s5.pop(u, .452, .462, .498, tick, .1); s6.pop(u, .545, .555, .585, tick, -.1); s7.position.y = [2.05, 1.4, .5][u < .73 ? 0 : u < .77 ? 1 : 2] * .56 + FL + .62; s7.pop(u, u < .73 ? .711 : u < .77 ? .751 : .789, u < .73 ? .715 : u < .77 ? .755 : .793, u < .73 ? .728 : u < .77 ? .768 : .806, tick, .15); s8.pop(u, .841, .844, .857, tick, .1); s9.pop(u, .899, .904, .922, tick, .06) }
      // -------------------------------- city
      drums.forEach((d, i) => { const k = ph - i, q = k > -.1 && k < .1 ? Math.cos(k / .1 * Math.PI / 2) : k >= .1 && k < .9 ? -Math.sin((k - .1) * 22) * Math.exp(-(k - .1) * 7) * .35 : 0; d.uH.value = q + (Math.abs(k) > .9 ? .08 * (1 - up) : 0) })
      signs.forEach((m, i) => { m.scale.set(1 + .03 * (1 - up), .97 + .06 * up, 1); m.rotation.z = sway * .05 * (i ? 1 : -1) }); pet.visible = ph > 1.42 && ph < 2.7 && inHop
      // -------------------------------- cart: hands on the bar, then in the air, then full of paper
      if (u > .41 && u < .606) { const on = ss(.414, .424, u) * (1 - ss(.527, .54, u)) + ss(.58, .592, u) * (1 - ss(.598, .606, u)); cart.updateMatrixWorld(); if (on > 0) { ga = pull(a, V(.3, 1.28, -.6).applyMatrix4(cart.matrixWorld), on, 1, [0, .03, .085]); gb = pull(b, V(-.3, 1.28, -.6).applyMatrix4(cart.matrixWorld), on, -1, [0, .03, .085]) } }
      briefs.forEach((m, i) => { const c = [.618, .65, .606, .628, .638, .662, .67][i], k = (u - (c - .05)) / .05; m.visible = k > 0 && k < (i < 2 ? 1 : 1.25) && inCart; if (!m.visible) return; const side = [.2, -.2, -1.1, 1.4, -1.6, 1.1, -.9][i], hi = [0, .02, .7, .5, -.1, .8, .6][i]; tmp.set(mix(side * 9, side, k), mix(3.5, hi, k) + Math.sin(k * 7 + i) * .3 * (1 - k), mix(-26, -.75, k)).applyMatrix4(cam.matrixWorld); m.position.copy(tmp); m.quaternion.copy(cam.quaternion); m.rotateZ(Math.sin(k * 6 + i) * .7 * (1 - k)); m.rotateY((1 - k) * 2.4); m.scale.setScalar(mix(1.5, i < 2 ? .3 : .7, k)) })
      held[0].visible = u >= .618 && u < .684; held[1].visible = u >= .65 && u < .684
      // -------------------------------- the build
      if (shop.visible) {
        const load = ss(.858, .888, u), fly = clamp((u - .9) / .06), hitS = u > .842 ? Math.exp(-(u - .842) * 130) * Math.cos((u - .842) * 420) : 0; let sqz = hitS * .22; BU.forEach(([, e]) => { if (u > e) sqz += Math.exp(-(u - e) * 150) * Math.cos((u - e) * 480) * .13 })
        const slim = (cam.aspect || 1.6) < 1; s7.position.x = slim ? .1 : .75; s8.position.x = slim ? .1 : .62; s8.position.y = slim ? 11.85 : 11.4; lastSay.position.x = slim ? .1 : .72; lastSay.position.y = slim ? 2.1 : 1.95
        const calmS = 1 - ss(.82, .835, u) * (1 - ss(.85, .858, u)), bx_ = sway * .05 * calmS, by = .3 + up * .075 * calmS
        site.visible = u < .885 || (u >= .9 && u < .965); site.scale.setScalar(.56); site.rotation.set(0, 0, 0)
        if (u < .9) { const k = load; site.position.set(0, FL + Math.sin(k * Math.PI) * 1.9 + k * 3.1, mix(SZ, -314.2, k)); site.rotation.x = -k * 1.1; site.scale.set(.56 * (1 - k * .25), .56 * (1 + Math.sin(k * Math.PI) * .25), .56) } else { const k = fly; site.position.set(Math.sin(k * 5) * 3 * k, 14 + 62 * k - 46 * k * k, mix(-316, -520, k)); site.scale.setScalar(mix(1, 2.2, k)); site.rotation.set(-.4, k * 9, k * 5) }
        siteBody.position.set(bx_, by, 0); siteBody.rotation.z = -sway * .035 * calmS; siteBody.scale.set(1 + sqz * .5, 1 - sqz, 1); peep.position.y = 3.0 + up * .05; peep.rotation.x = ss(.835, .841, u) * .4 * (1 - ss(.845, .85, u))
        for (const k of [0, 1]) { const sd = k ? 1 : -1, air = load > 0 || u >= .9 ? 1 : 0; siteLimb.set(k, [sd * .55 + bx_, by + .08, 0], [sd * (.85 + (1 - up) * .2), by * .55, .1], [sd * .6 + (air ? sd * .3 : 0), air ? -.3 : .05, .12], [.2, .11, .28]); const wv = sway * sd; siteLimb.set(2 + k, [sd * 1.2 + bx_, by + 1.5, 0], [sd * 1.75, by + 1.3 + wv * .3, .1], [sd * (1.85 - .15 * up), by + 1.9 + wv * .6 + up * .2, .15], [.13, .13, .13]) }
        site.updateMatrixWorld(true); uBuilt.value = u > .79 ? 3 : u > .752 ? 2 : u > .712 ? 1 : 0
        BU.forEach(([c, e, i]) => { const p = PT[i], k = clamp((u - c) / (e - c)); p.visible = u >= c - .012; if (u >= e) { p.position.set(...p.slot); p.rotation.set(0, 0, 0); p.scale.setScalar(1); return }
          const inn = ss(c - .012, c, u); tmp.set(0, mix(-1.3, -.2, inn), -.86).applyMatrix4(cam.matrixWorld); siteBody.worldToLocal(tmp); const z = k < .35 ? -.06 * Math.sin(k / .35 * Math.PI) : Math.pow((k - .35) / .65, 1.6); p.position.set(mix(tmp.x, p.slot[0], z), mix(tmp.y, p.slot[1], z), mix(tmp.z, p.slot[2], z) - (k < .35 ? z * -3 : 0)); p.rotation.set(0, 0, Math.sin(k * 5) * .1 * (1 - z)); p.scale.set(mix(.62, 1, z), mix(.62, 1, z), 1) })
        // both hands carry it, push it home, then spin the bolt
        BU.forEach(([c, e, i]) => { const wt = ss(c - .01, c, u) * (1 - ss(e - .008, e - .002, u)); if (wt <= 0) return; const p = PT[i]; p.updateMatrixWorld(true); const hw = [1.03, 1.03, .68][i]; for (const sd of [1, -1]) { const k = sd > 0 ? a : b; pull(k, V(sd * hw * .82, [-.12, -.3, -.12][i], .1).applyMatrix4(p.matrixWorld), wt, sd, [.02, -.07, .1]); const q = [.95, .1, -.12, ...P.reach]; for (let j = 0; j < 9; j++) k[j + 3] = mix(k[j + 3], q[j], wt) } ga = gb = 1 })
        wrench.visible = u > .69 && u < .815 && !BU.some(([c, e]) => u > c - .014 && u < e + .004); stamp.visible = u > .815 && u < .862
        BU.forEach(([, e, i]) => { const x = e + .013, wt = ss(e + .004, e + .008, u) * (1 - ss(e + .02, e + .024, u)); if (wt > 0) { const p = PT[i]; p.updateMatrixWorld(true); const c = V([.94, .94, .59][i], [.11, .48, .15][i], .1).applyMatrix4(p.matrixWorld); if (ga) { a[0] /= sq } ga = pull(a, c, wt, 1, [.1, -.1, .19]); a[5] = mix(a[5], -.3 + Math.sin((u - x) * 900) * .55, wt); a[3] = mix(a[3], 1.05, wt); a[4] = mix(a[4], .12, wt) } })
        const lg = u < .725 ? 1 : u < .765 ? 1 + .75 * back(ss(.725, .733, u), 2) : u < .805 ? 1.75 + 1.25 * back(ss(.765, .773, u), 2) : 3 - .9 * back(ss(.805, .812, u), 2); logo.scale.setScalar(lg * (1 + .04 * up)); logo.position.set(-.76 + (lg - 1) * .05, 0, .13 + lg * .02)
        sent.visible = u > .842
        // the note hops in, complains, and is shown the way out
        const say_ = [[.716, .738], [.756, .778], [.794, .822]], ni = u < .745 ? 0 : u < .785 ? 1 : 2, [n0, n1] = say_[ni], nk = ss(n0 - .006, n0 + .004, u) * (1 - ss(n1, n1 + .006, u)); note.visible = nk > .01 && u < .84; const sd = 1
        note.position.set(sd * mix(3, slim ? .2 : 1.24, back(nk, 1.2)), FL + (slim ? .3 : .72) + Math.sin(nk * Math.PI) * .5 + up * .05, SZ + (slim ? .5 : .3)); note.scale.setScalar(slim ? .5 : .62); note.rotation.z = -sd * .06 + sway * .06; bub.forEach((m, i) => { m.visible = i === ni; m.position.x = -sd * .1; m.scale.setScalar(.9 + .1 * up) })
        for (const k of [0, 1]) { const q = k ? 1 : -1; noteLimb.set(k, [q * .14, .26, 0], [q * .26, .1 + up * .05, 0], [q * .17, -.04, .04], [.07, .04, .1]); noteLimb.set(2 + k, [q * .3, .6, 0], [q * .62, .56, .02], k ? [.36, .4, .1] : [-.62, .9 + up * .12, .1], [.05, .05, .05]) }
        // cannon
        const push = ss(.892, .896, u) * (1 - ss(.9, .906, u)), kick = u > .9 ? Math.exp(-(u - .9) * 90) * Math.cos((u - .9) * 260) : 0; barrel.rotation.set(.5 + (up - .5) * .04 - kick * .12, 0, sway * .03); barrel.position.set(0, 1.7 - kick * .12, kick * .1); barrel.scale.set(1 + kick * .14, 1 + kick * .06, 1 - kick * .3); gun.visible = u > .84; btn.position.y = 1.3 - push * .13; uK.value = clamp((u - .884) / .016); gun.updateMatrixWorld(true)
        { const wt = ss(.887, .893, u) * (1 - ss(.901, .905, u)); if (wt > 0) ga = pull(a, V(0, .13, 0).applyMatrix4(btn.matrixWorld), wt, 1, [.0, .04, .08]) }
        const sm = u - .9; smoke.visible = sm > 0 && sm < .04; if (smoke.visible) { smoke.scale.setScalar(.35 + 1.55 * (1 - Math.exp(-sm * 90))); smoke.position.y = FL + 4 + sm * 60; smoke.position.z = -315 - sm * 90 } 
        // one more
        const lk = ss(.95, .967, u); last.visible = u > .95; const ly = Math.abs(Math.sin(lk * Math.PI * 1.5)) * (1 - lk) * 2.4; last.position.set(mix(4.4, 0, lk), FL + 1.03 + ly + up * .05, -321.5); last.scale.setScalar(.72); last.rotation.z = (1 - lk) * -.5 + sway * .05; lastSay.visible = u > .968; lastSay.scale.setScalar(.92 + up * .1)
        for (const k of [0, 1]) { const q = k ? 1 : -1; lastLimb.set(k, [q * .28, .62, 0], [q * .42, .3 - up * .04, .02], [q * .3, .02 - up * .06, .06], [.14, .08, .2]); lastLimb.set(2 + k, [q * .64, 1, 0], [q * .95, .9, .05], k ? [1.0, 1.35 + up * .15, .1] : [-1.05, 1.2 - up * .1, .1], [.09, .09, .09]) }
      } else { wrench.visible = stamp.visible = false }
      if (!ga) a[0] *= sq; if (!gb) b[0] *= sq
      if (!inHop && !inCart) { a[1] += (pulse - .5) * .012; b[1] += (pulse - .5) * .012 }
      w.kR = a; w.kL = b
    },
  }
  return w
}
