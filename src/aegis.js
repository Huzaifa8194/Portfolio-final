// Aegis. A security console in a box, until you open it. Hand-painted mecha cel: daylight steel, painted sky, light from under the table.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ink, styleMaterial } from './print.js'
import { track, box, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, shot, ss, mix, clamp } from './kit.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2
// ---------------------------------------------------------------- cut steel
const X0 = new THREE.Object3D()
const G = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => { X0.position.set(x, y, z); X0.rotation.set(rx, ry, rz); X0.scale.setScalar(s); X0.updateMatrix(); const o = g.index ? g.toNonIndexed() : g.clone(); o.applyMatrix4(X0.matrix); for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o }
const one = (mat, ...gs) => new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], mat)
function cham(w, h, d, c = .12, b = .05) { // a block with cut corners and a bevel, the way a mecha part is drawn
  const s = Math.min(w, h), k = c * s, e = b * Math.min(s, d), x = w / 2 - e, y = h / 2 - e, p = new THREE.Shape([[x - k, -y], [x, -y + k], [x, y - k], [x - k, y], [-x + k, y], [-x, y - k], [-x, -y + k], [-x + k, -y]].map(q => new THREE.Vector2(...q)))
  const g = new THREE.ExtrudeGeometry(p, { depth: d - e * 2, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -d / 2 + e); return g
}
const rod = (r, h, seg = 16, r2 = r) => new THREE.CylinderGeometry(r2, r, h, seg)
const poly = (pts, d, b = .03, hole) => { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))); if (hole) s.holes.push(new THREE.Path(hole.map(q => new THREE.Vector2(...q)))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1 }); return g }
// the window of the machine is the shield itself: eight corners, eight plates, eight modules
const WIN = [[-1.13, .66], [0, .73], [1.13, .66], [1.2, .18], [.86, -.36], [0, -.66], [-.86, -.36], [-1.2, .18]]

// ---------------------------------------------------------------- paint
const STEEL = /* glsl */`
vec3 chrome(vec3 n, vec3 w){ vec3 r=reflect(normalize(w-cameraPosition),n); float h=r.y+.06*sin(r.x*4.+1.)-.02;
  vec3 up=mix(vec3(.97,.98,1.),vec3(.16,.42,.80),smoothstep(.02,.62,h)); vec3 dn=mix(vec3(.10,.08,.20),vec3(.70,.58,.52),smoothstep(-.02,-.7,h)); return h>0.?up:dn; }
vec2 face(vec3 l, vec3 n){ vec3 a=abs(n); return a.x>.6?l.zy:(a.y>.6?l.xz:l.xy); }
`
// painted plate: panel lines, an airbrushed fall across each panel, a slice of sky lying on it
const PLATE = /* glsl */`
  vec2 q=face(vL,vNl)/uCell, k=floor(q), f=fract(q); float r=h21(k+3.1); float fw=max(fwidth(q.x),fwidth(q.y));
  float on=smoothstep(.3,.12,fw);
  vec2 m=min(f,1.-f); float seam=step(min(m.x,m.y),.014);
  col=mix(col,uColor2,step(.84,r)*on); col*=mix(1.,mix(.86,1.08,f.y),on);
  vec2 bolt=abs(f-.5)-.38; col=mix(col,col*.45,step(length(bolt),.03)*on*step(r,.5));
  col=mix(col,col*.5,seam*on); if(fw<.12) id+=step(.72,r)*.01;
  vec3 ch=chrome(N,vW); col=mix(col,ch,uMetal*(.6+.4*step(.5,r)));
`
const steel = (color, color2, cell = .5, metal = .22, o = {}) => ink({ color, color2, cell: [cell, cell], defs: STEEL + 'uniform float uMetal;', uniforms: { uMetal: { value: metal } }, glsl: PLATE, light: V(.35, .8, .55), ...o })
const chromeM = (o = {}) => ink({ color: '#ffffff', defs: STEEL, glsl: 'col=chrome(N,vW); L=max(L,.6);', ...o })
const hazard = (cell = .1, o = {}) => ink({ color: '#f6b21b', color2: '#17131f', defs: STEEL, uniforms: { uHz: { value: cell } }, glsl: 'vec2 q=face(vL,vNl); col=mix(uColor,uColor2,step(.5,fract((q.x+q.y)/uHz)));', ...o, defs: STEEL + 'uniform float uHz;' })
// transmitted light: writes to the glow plate only, like a second exposure through a mask
function light(glsl, uniforms = {}, side = THREE.DoubleSide) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms,
    vertexShader: 'out vec2 u; out vec3 vP; void main(){ u=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2; in vec2 u; in vec3 vP; ${Object.entries(uniforms).map(([n, x]) => `uniform ${x.value?.isColor || x.value?.isVector3 ? 'vec3' : 'float'} ${n};`).join('')} void main(){ vec3 g=vec3(0.); ${glsl} o0=vec4(0.); o1=vec4(0.); o2=vec4(g,0.); }` })
}

// ---------------------------------------------------------------- sky, painted once on a canvas
function heap(g, r, cx, cy, w, h, pal, n = 60) { // cumulus: many round dabs, dark ones first, lit on the sun side
  const D = []; for (let i = 0; i < n; i++) { const x = (r() * 2 - 1), top = Math.pow(Math.max(0, 1 - x * x), .62) * (.62 + .38 * Math.sin(x * 5 + cx)), y = Math.pow(r(), .8) * top; D.push([cx + x * w, cy - y * h, (h * .13 + r() * h * .15) * (1.15 - .6 * y) * (1.1 - .55 * x * x), y]) }
  D.sort((a, b) => b[3] - a[3])
  const dab = (x, y, q, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, q, q * .92, 0, 0, 7); g.fill() }
  for (const [x, y, q, k] of D) { dab(x, y, q, k > .3 ? pal[1] : pal[0]); dab(x + q * .1, y - q * .13, q * .84, k > .34 ? pal[2] : pal[1]); if (k > .18) { dab(x + q * .2, y - q * .26, q * .62, pal[3]); for (let j = 0; j < 3; j++) { const a = -2.4 + r() * 2.2; dab(x + Math.cos(a) * q * .72, y + Math.sin(a) * q * .7, q * .24, pal[3]) } } }
}
const DAY = ['#4f78c4', '#86abe2', '#cfe1f7', '#fffcee'], FAR = ['#7fabe0', '#a5c8ec', '#d0e4f5', '#fff4dc']
const skyTex = () => { const t = canvasTex(4096, 1360, (g, w, h) => {
  const r = rng(77), hz = h * (1 - .87 / 2.09), l = g.createLinearGradient(0, 0, 0, hz); l.addColorStop(0, '#062c80'); l.addColorStop(.45, '#0f55c0'); l.addColorStop(.74, '#2683dc'); l.addColorStop(.9, '#6bbcee'); l.addColorStop(1, '#ffe7ba'); g.fillStyle = l; g.fillRect(0, 0, w, hz + 2)
  const m = g.createLinearGradient(0, hz, 0, h); m.addColorStop(0, '#fdeccd'); m.addColorStop(.08, '#a9cbec'); m.addColorStop(.4, '#4f82cc'); m.addColorStop(1, '#25559f'); g.fillStyle = m; g.fillRect(0, hz, w, h)
  // high thin brush strokes
  for (let i = 0; i < 190; i++) { const x = r() * w, y = hz * (.12 + r() * .5), q = 60 + r() * 330; g.strokeStyle = `rgba(235,246,255,${.05 + r() * .14})`; g.lineWidth = 2 + r() * 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + q * .5, y - 14 - r() * 16, x + q, y - 26 - r() * 20); g.stroke() }
  for (let i = 0; i < 46; i++) heap(g, r, r() * w, hz + 6, 70 + r() * 150, 26 + r() * 60, FAR, 26)
  for (let i = 0; i < 15; i++) { const x = (i + .15 + r() * .7) / 15 * w; if (Math.abs(x - w * .56) < 190) continue; heap(g, r, x, hz + 22, 130 + r() * 210, 130 + r() * 300, DAY, 120) }
  // the floor of cloud, bigger towards your feet
  for (let j = 0; j < 9; j++) { const y = hz + 16 + j * j * 6.4 + j * 14, s = .4 + j * .3; for (let i = 0; i < 40 / s; i++) heap(g, r, r() * w, y + r() * 14 * s, (60 + r() * 90) * s, (24 + r() * 26) * s, DAY, 20) }
  const a = g.createLinearGradient(0, hz - 60, 0, hz + 60); a.addColorStop(0, 'rgba(255,240,208,0)'); a.addColorStop(.5, 'rgba(255,240,208,.6)'); a.addColorStop(1, 'rgba(255,240,208,0)'); g.fillStyle = a; g.fillRect(0, hz - 60, w, 120)
}, false); t.wrapS = THREE.RepeatWrapping; return t }
const cloudCard = seed => { const t = canvasTex(1024, 560, (g, w, h) => { const r = rng(seed); heap(g, r, w / 2, h * .8, w * .4, h * .66, DAY, 150); heap(g, r, w * (.3 + r() * .4), h * .84, w * .34, h * .3, DAY, 60) }); return t }

const STYLE = u => styleMaterial({
  uniforms: u, lineW: .82, plates: .25, focus: [1, .97, .84],
  defs: /* glsl */`uniform sampler2D uSky; uniform vec3 uSun,uWash; uniform vec2 uSunP; uniform float uFlare,uBlast,uG,uWhite,uDusk;`,
  sky: /* glsl */`vec3 sky(vec3 d,vec2 p){
    float el=asin(clamp(d.y,-1.,1.)), az=atan(d.x,-d.z); vec2 uv=vec2(az/6.28318+.5,(el+.87)/2.09);
    uv+=(vec2(vn(p/(9.*S)),vn(p/(9.*S)+31.))-.5)*.0016;                                  // the edge of a loaded brush
    vec3 c=textureLod(uSky,vec2(uv.x,clamp(uv.y,.002,.998)),0.).rgb; c+=(vn(vec2(p.x/(60.*S)+p.y/(9.*S),p.y/(5.*S)))-.5)*.035;
    float a=acos(clamp(dot(d,uSun),-1.,1.)); a/=1.+uDusk*1.5; vec3 X=normalize(cross(uSun,vec3(1.,.02,.01))),Y=cross(uSun,X); float an=atan(dot(d,X),dot(d,Y));
    c=mix(c,vec3(1.,.93,.72),smoothstep(.42,.03,a)*(.5+.3*uDusk)); float ray=smoothstep(.2,.9,vn(vec2(an*5.+20.,1.)))*smoothstep(.7,.1,a); c=mix(c,vec3(1.,.97,.86),ray*.3);
    c=mix(c,vec3(1.,.80,.42),smoothstep(.088,.075,a)*.55); c=mix(c,vec3(1.,.995,.95),smoothstep(.062,.058,a));
    if(uBlast>.001){ vec2 q=(vUv-vec2(.5,.52))*vec2(uRes.x/uRes.y,1.); float r=length(q),t=atan(q.y,q.x); float w=step(.46,fract(t*3.82+.6*vn(vec2(t*4.+9.,uTick))));
      vec3 b=mix(vec3(1.,.98,.80),vec3(1.,.62,.08),smoothstep(.2,.62,r)); b=mix(b,vec3(.98,.24,.05),smoothstep(.5,1.15,r)); b=mix(b,mix(b,vec3(1.,.95,.62),.75),w); c=mix(c,b,smoothstep(0.,.5,uBlast*1.8-r*.6)); }
    return c; }`,
  world: /* glsl */`vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
    if(L>1.5) return b;
    vec3 sh=b*vec3(.55,.64,.86)+vec3(.0,.01,.03), dp=b*vec3(.31,.37,.62)+vec3(.02,.02,.07); float w=.012;
    vec3 c=mix(dp,sh,smoothstep(.34-w,.34+w,L)); c=mix(c,b,smoothstep(.585-w,.585+w,L));
    c=mix(c,min(b*1.28+.07,1.),smoothstep(.62,.98,L)*.55);                               // the airbrush, on top of the flat paint
    c=mix(c,vec3(1.,.995,.96),smoothstep(.955,.965,L)*.8);
    float rim=smoothstep(.80,.90,length(n))*step(.12,n.y+n.x*.35); c=mix(c,vec3(1.,.90,.68),rim*.55*smoothstep(.2,3.,d));
    c=mix(c,vec3(.76,.88,.97),smoothstep(50.,340.,d)*.62);
    c=mix(c,c*uWash,smoothstep(5.,3.,d)); return c; }`,
  line: /* glsl */`vec3 lineCol(float d){ float id=texture(t1,vUv).z; vec3 c=mix(vec3(.045,.035,.09),vec3(.36,.45,.66),smoothstep(45.,300.,d)); return id>.001&&id<.012?vec3(.50,.62,.86):c; }`,
  post: /* glsl */`
  float hexa(vec2 q,float r){ q=abs(q); return max(q.x*.866+q.y*.5,q.y)-r; }
  vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){
    float k=1.-.65*he-.85*raw; vec2 u=vUv; float asp=uRes.x/uRes.y;
    // second exposure: hot core, coloured bleed, orange halation
    vec3 g=texture(t2,u).rgb*.85+textureLod(t2,u,2.5).rgb*.5+textureLod(t2,u,4.5).rgb*.7+textureLod(t2,u,6.).rgb*.8; vec3 hal=textureLod(t2,u,5.5).rgb;
    c+=g*k; c+=vec3(.30,.10,.0)*lum(hal)*k;
    // a lens flare drawn by hand: hard-edged cells on a line through the middle
    if(uFlare>.01&&uSunP.x>-.2&&uSunP.x<1.2&&uSunP.y>-.2&&uSunP.y<1.2){ float z=texture(t1,clamp(uSunP,.004,.996)).w; if(z<=0.||z>8000.){
      vec2 s=(uSunP-.5)*vec2(asp,1.), q=(u-.5)*vec2(asp,1.); float f=0.; vec3 a=vec3(0.);
      for(int i=0;i<6;i++){ float t=i==0?.45:i==1?.12:i==2?-.25:i==3?-.5:i==4?-.95:-1.35; float r=i==0?.018:i==1?.034:i==2?.012:i==3?.055:i==4?.026:.095; float h=hexa(q-s*t,r); float w=1.4/uRes.y; vec3 tc=i%3==0?vec3(1.,.72,.30):(i%3==1?vec3(.45,.95,1.):vec3(1.,.45,.38)); a+=tc*(smoothstep(w,-w,h)*.17+smoothstep(w*2.5,w,abs(h))*.26); }
      vec2 o=q-s; float l=length(o); a+=vec3(1.,.85,.6)*smoothstep(.004,.0,abs(l-.23))*.1; float st=max(smoothstep(.006,0.,abs(o.y)*(1.+l*2.))*smoothstep(.75,0.,abs(o.x)),smoothstep(.005,0.,abs(o.x))*smoothstep(.34,0.,abs(o.y))); a+=vec3(1.,.96,.85)*st*.9; a+=vec3(1.,.9,.7)*smoothstep(.4,0.,l)*.1; c+=a*uFlare*(1.-.6*he)*(1.-.8*raw); } }
    float r=length((u-.5)*vec2(1.05,1.15)); c=mix(c,vec3(.10,.01,.05),smoothstep(.72-.42*uG,.95-.3*uG,r)*uG*(1.-he)*.95);
    c=mix(c,vec3(1.,.985,.93),uWhite*(1.-he*.45)*mix(.3,1.,smoothstep(2.,20.,d)));
    c=mix(c,vec3(1.),step(.99985,h21(floor(p/(2.2*S))+uTick*7.))*.7);                    // dust on the cel
    c+=(h21(p+uTick*3.)-.5)*.03; return c; }`,
})

// ---------------------------------------------------------------- the machine's arm. Fingers point to -z, palm down, like yours
function bigArm(side, M) {
  const g = new THREE.Group(), i = new THREE.Group(); i.scale.x = side; g.add(i); const { W, D, C, O, K } = M
  const row = (w, h, l) => [-.39, -.13, .13, .39].map((x, n) => G(cham(w, h, l * (n === 3 ? .9 : 1), .2, .12), x, 0, -l / 2))
  const f1 = new THREE.Group(), f2 = new THREE.Group(), f3 = new THREE.Group(), th = new THREE.Group(); f1.position.set(0, .02, -1); f2.position.z = -.5; f3.position.z = -.38; th.position.set(-.55, -.12, -.35)
  add(i, one(W, G(cham(1.12, .44, .98, .22, .1), 0, 0, -.5), G(cham(1.2, .2, .42, .3, .1), 0, .24, -.82), G(cham(1.5, 1.24, 1.7, .22, .07), 0, .04, 1.5), G(cham(1.72, .5, 1.0, .3, .1), 0, .62, 1.75)), one(D, G(rod(.42, .5), 0, 0, .3, Math.PI / 2), G(cham(1.3, 1.05, .5, .2, .1), 0, 0, 2.55), G(rod(.62, 1.5, 18), 0, 0, 3.05, 0, 0, Math.PI / 2), G(cham(1.0, .9, 3, .2, .08), 0, -.1, 4.6), G(cham(.8, .1, .5, .3, .1), 0, -.26, -.5)), one(K, G(rod(.1, 1.5, 12), .55, -.62, 2.2, Math.PI / 2), G(rod(.1, 1.5, 12), -.55, -.62, 2.2, Math.PI / 2), G(rod(.5, .1, 20), 0, 0, .56, Math.PI / 2)), one(C, G(cham(.5, .06, 1.1, .3, .1), 0, .9, 1.75), G(cham(1.24, .08, .1, .3, .1), 0, .3, -1.02)), one(O, G(cham(.26, .3, .7, .2, .1), .78, .1, 1.3), G(cham(.26, .3, .7, .2, .1), -.78, .1, 1.3)))
  add(f1, one(W, ...row(.235, .27, .48)), one(D, G(rod(.12, 1.02, 10), 0, 0, 0, 0, 0, Math.PI / 2)), f2); add(f2, one(W, ...row(.21, .23, .36)), one(D, G(rod(.105, .98, 10), 0, 0, 0, 0, 0, Math.PI / 2)), f3); add(f3, one(D, ...row(.19, .2, .28)))
  add(th, one(W, G(cham(.25, .27, .52, .2, .1), 0, 0, -.26), G(cham(.22, .24, .36, .2, .1), .1, 0, -.66, 0, -.5))); add(i, f1, th)
  g.curl = c => { f1.rotation.x = -c * 1.5; f2.rotation.x = -c * 1.65; f3.rotation.x = -c * 1.1; th.rotation.set(-c * .5, mix(.8, -.75, c), 0) }; g.curl(.2); return g
}

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(19); scene.add(cam)
  const body = new THREE.Group(); scene.add(body)
  const T = { value: 0 }, PH = { value: 0 }
  const sun = V(.27, .40, -1).normalize(), sun2 = V(.03, 1, -.13).normalize()
  const U = { uSky: { value: skyTex() }, uSun: { value: sun.clone() }, uWash: { value: V(1, 1, 1) }, uSunP: { value: new THREE.Vector2(-9, -9) }, uFlare: { value: 0 }, uBlast: { value: 0 }, uG: { value: 0 }, uWhite: { value: 0 }, uDusk: { value: 0 } }
  const key = V(.3, .75, -.55), hl0 = V(.45, .8, .5)

  // ------------------------------------------------ the hangar: a hall of daylight steel, doors at the far end
  const hall = new THREE.Group(); scene.add(hall); const DZ = -132, HW = 25, HH = 44
  const wall = steel('#b9cfde', '#9dbad0', 8, .1, { light: V(.5, .9, -.3), glsl: PLATE + 'float wn=fract((vW.z*.8+vW.y)/27.); L=wn<.42?.8:(wn<.47?.5:.42); if(wn<.42) col=mix(col,vec3(1.,.95,.80),.35);' })
  const floor = ink({ color: '#9db6c8', color2: '#f6b21b', defs: STEEL, light: V(0, 1, 0), glsl: `
    float x=abs(vW.x), z=vW.z; vec2 q=vW.xz/6., f=fract(q); vec2 m=min(f,1.-f); float fw=max(fwidth(q.x),fwidth(q.y)); col*=.88+.2*h21(floor(q)); col=mix(col,col*.5,step(min(m.x,m.y),.012)*smoothstep(.3,.1,fw));
    float hz=step(5.2,x)*step(x,6.6); col=mix(col,mix(uColor2,vec3(.09,.08,.13),step(.5,fract((vW.x+z)/2.4))),hz); id+=hz*.03; float tr=step(1.5,x)*step(x,2.7); col=mix(col,vec3(.16,.19,.28),tr); id+=tr*.05; col=mix(col,vec3(.9,.95,1.),step(abs(x-2.1),.12));
    // the open door lying on the floor as light
    vec3 rr=chrome(N,vW); col=mix(col,rr,.22); float s=smoothstep(-20.,-125.,z+abs(vW.x)*1.2); col=mix(col,vec3(1.,.97,.84),smoothstep(.2,1.,s)*.75); L=mix(.56,1.,step(.34,s+.08*sin(vW.x*1.7))); ` })
  const pl = (w, h, m, x, y, z, rx, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); hall.add(o); return o }
  pl(HW * 2, 190, floor, 0, 0, -45, -Math.PI / 2, 0); pl(190, HH, wall, -HW, HH / 2, -45, 0, Math.PI / 2); pl(190, HH, wall, HW, HH / 2, -45, 0, -Math.PI / 2); pl(HW * 2, 190, steel('#8fabc2', '#7d9ab3', 9, .1, { light: V(0, -1, -.6) }), 0, HH, -45, Math.PI / 2, 0)
  const ribs = [], lam = [], pipes = [], stuff = []
  for (let z = 20; z > DZ; z -= 15.2) { for (const s of [-1, 1]) { ribs.push({ p: [s * (HW - 1.4), HH / 2, z], s: [2.8, HH, 2.4] }, { p: [s * (HW - 5), HH - 4.4, z], s: [9.5, 1.6, 1.8], r: [0, 0, s * -.72] }, { p: [s * (HW - 3.4), 14, z], s: [1.6, 28, 1.5] }); lam.push({ p: [s * (HW - 4.3), 24, z + .8], s: [.3, 6, .3] }); lam.push({ p: [s * 7.6, .3, z], s: [.5, .4, 5] }) } ribs.push({ p: [0, HH - 1.4, z], s: [HW * 2, 2.6, 2.2] }) }
  for (const s of [-1, 1]) { for (const y of [11, 22]) { pipes.push({ p: [s * (HW - 5), y, -45], s: [6, .5, 170] }, { p: [s * (HW - 7.9), y + 1.3, -45], s: [.12, .12, 170] }, { p: [s * (HW - 7.9), y + .7, -45], s: [.1, .1, 170] }) } pipes.push({ p: [s * 13, HH - 5.5, -45], s: [1.2, 1.4, 170] }) }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 8 - r() * 125, h = 1.4 + r() * 3; stuff.push({ p: [s * (11 + r() * 7), h / 2, z], s: [2 + r() * 3, h, 2 + r() * 4], c: ['#e9eef3', '#f6a21b', '#4d7fa8', '#c9d5df', '#e2572f'][(r() * 5) | 0] }) }
  hall.add(instances(BOX, steel('#d3dfe8', '#b3c8d8', 6, .14, { light: hl0 }), ribs), instances(BOX, steel('#7696b2', '#66859f', 6, .14, { light: hl0 }), pipes), instances(BOX, steel('#ffffff', '#dfe6ee', 2.2, .1, { light: hl0 }), stuff))
  const lampM = ink({ color: '#fff1c4', glow: .5 }); hall.add(instances(BOX, lampM, lam))
  // cranes over your head, with chains and a hook
  const crane = new THREE.Group(); crane.add(one(hazard(3), G(cham(44, 2.4, 3, .2, .05), 0, 37, -30), G(cham(6, 3, 5, .2, .08), 5, 35, -30)), one(steel('#54708a', '#465f78', 1), G(rod(.16, 12, 8), 5, 28, -30), G(cham(2, 2, 1.4), 5, 21.5, -30))); hall.add(crane)
  // ground crew with light sticks
  const crewM = ink({ color: '#ffffff', light: hl0 }), crewL = [], wand = []; const crewP = [[-3.7, -6.5], [4.4, -10], [-8.6, -17], [8.4, -24], [-8.8, -40], [8.8, -55]]
  for (const [x, z] of crewP) crewL.push({ p: [x, .45, z], s: [.34, .9, .28], c: '#24507a' }, { p: [x, 1.2, z], s: [.52, .66, .32], c: '#f08a1a' }, { p: [x, 1.7, z], s: [.3, .32, .32], c: '#e9eef3' }, { p: [x, 1.72, z + .13], s: [.24, .1, .12], c: '#1b2740' }, { p: [x + .36, 1.62, z], s: [.13, .62, .14], r: [0, 0, -.7], c: '#f08a1a' }, { p: [x - .36, 1.62, z], s: [.13, .62, .14], r: [0, 0, .7], c: '#f08a1a' })
  const crew = instances(BOX, crewM, crewL); hall.add(crew); crewP.forEach(([x, z]) => { for (const s of [-1, 1]) { const w = box(.09, .62, .09, ink({ color: '#ff7a2a', glow: .7 }), x + s * .62, 2.05, z); w.s = s; hall.add(w); wand.push(w) } })
  // doors
  const doorM = steel('#d5dfe8', '#b4c5d3', 5.5, .14, { light: V(.2, .9, .5) }), doors = [-1, 1].map(s => { const g = new THREE.Group(); add(g, one(doorM, G(cham(26, HH, 2.4, .02, .1), 0, HH / 2, 0)), one(hazard(4), G(new THREE.BoxGeometry(2.6, HH, 2.8), -s * 12, HH / 2, 0)), one(ink({ color: '#35d0f0' }), G(new THREE.BoxGeometry(16, 1, 2.7), s * 2, 30, 0), G(new THREE.BoxGeometry(16, .5, 2.7), s * 2, 28.4, 0))); g.position.z = DZ; hall.add(g); return g })
  hall.add(one(hazard(3), G(new THREE.BoxGeometry(HW * 2, 3, 3), 0, HH - 1.5, DZ + 3)))
  const shaftK = { value: 0 }, shafts = new THREE.Mesh(mergeGeometries([-1, 0, 1].flatMap(i => [G(new THREE.PlaneGeometry(9, 120), i * 13, 15, DZ + 48, Math.PI / 2 - .26, 0, 0)])), light('float a=pow(1.-abs(u.x-.5)*2.,.6)*smoothstep(0.,.25,u.y)*smoothstep(1.,.55,u.y); g=vec3(1.,.88,.60)*a*.16*uK;', { uK: shaftK })); hall.add(shafts)

  // ------------------------------------------------ the box, 11.4 by 10.6 by 4.3 cm on the site, a bit bigger here so you can see in
  const BS = 1.55, bw = .114 * BS, bd = .106 * BS, bh = .043 * BS, dark = ink({ color: '#2b3340', light: V(-.4, .8, .5) }), dk2 = ink({ color: '#151a24' }), cu = ink({ color: '#e07a2e' }), sil = ink({ color: '#dfe8f2' }), grn = ink({ color: '#1f6e5a' }), blu = ink({ color: '#35d0f0', glow: .5 })
  const bx = new THREE.Group(), rr = (w, d, k) => { const x = w / 2, y = d / 2; return [[x - k, -y], [x - k * .3, -y + k * .3], [x, -y + k], [x, y - k], [x - k * .3, y - k * .3], [x - k, y], [-x + k, y], [-x + k * .3, y - k * .3], [-x, y - k], [-x, -y + k], [-x + k * .3, -y + k * .3], [-x + k, -y]] }
  const shell = G(poly(rr(bw, bd, .028), bh * .8, .002, rr(bw - .016, bd - .016, .024).reverse()), 0, 0, 0, -Math.PI / 2)
  add(bx, one(dark, shell), one(grn, G(new THREE.BoxGeometry(bw - .014, .004, bd - .014), 0, .012, 0)), one(cu, G(new THREE.BoxGeometry(.044, .012, .044), .012, .02, .012)), one(sil, ...[...Array(9)].map((_, i) => G(new THREE.BoxGeometry(.003, .026, .05), .046 + i * .0045, .027, -.036)), G(new THREE.BoxGeometry(.05, .006, .016), -.03, .018, .05)), one(dk2, G(rod(.026, .02, 20), -.042, .025, -.034), ...[-.048, -.034].map(x => G(new THREE.BoxGeometry(.008, .012, .04), x, .02, .014))), one(blu, G(new THREE.BoxGeometry(.022, .005, .003), -.03, .03, bd / 2 + .003), G(new THREE.BoxGeometry(.022, .005, .003), -.03, .018, bd / 2 + .003)))
  const lid = new THREE.Group(); { const sh = WIN.map(q => [q[0] * .016, q[1] * .021]); add(lid, one(dark, G(poly(rr(bw + .003, bd + .003, .028), .01, .003), 0, 0, 0, -Math.PI / 2)), one(blu, G(poly(sh, .001, 0), 0, .0135, .002, -Math.PI / 2)), one(sil, G(new THREE.BoxGeometry(.052, .0015, .006), 0, .0135, .03))) }
  // ------------------------------------------------ the shield that rises, then becomes the window of the machine
  const shK = { value: 0 }, shield = new THREE.Group(), out = WIN.map(q => [q[0] * 1.02, q[1] * 1.02]); shield.add(one(ink({ color: '#7df0ff', glow: .16, uniforms: { uK: shK }, defs: 'uniform float uK;', glsl: 'float s=step(.5,fract((vNl.z>.5?vL.y+vL.x*.4:0.)*3.)); col=mix(col,vec3(.93,1.,1.),s*.6);' }), poly(out, .05, .015, WIN.map(q => [q[0] * .98, q[1] * .975]).reverse())))
  const core = one(ink({ color: '#18a9dc', glow: .12 }), poly(WIN.map(q => [q[0] * .74, q[1] * .74]), .05, .015)); shield.add(core); body.add(shield)
  const beamK = { value: 0 }, beam = new THREE.Mesh(new THREE.CylinderGeometry(.085, .026, .5, 28, 1, true), light('float v=u.y; float s=.55+.45*sin(u.x*62.8+uT*1.5)*sin(u.x*25.+2.); g=mix(vec3(.45,.95,1.),vec3(.02,.42,.75),v)*(1.-v)*s*.42*uK;', { uK: beamK, uT: T })); body.add(beam)

  // ------------------------------------------------ the cockpit: eight plates round a shield-shaped window
  const pit = new THREE.Group(); body.add(pit); const ring = new THREE.Group(); ring.position.z = -1.62; pit.add(ring)
  const inn0 = V(.25, .85, .5), inn = inn0.clone(), plateM = steel('#6d8aa6', '#58738d', .62, .17, { light: inn }), trimM = steel('#e9eef3', '#cdd8e2', .5, .13, { light: inn }), darkM = steel('#34455c', '#29384d', .4, .16, { light: inn }), hz = hazard(.1, { light: inn }), kr = chromeM({ light: inn })
  const NAMES = ['TRIAGE', 'HUNT', 'WATCH', 'RESPOND', 'PERSISTENCE', 'TRUST', 'FLEET', 'ATT&CK']
  const icon = [g => { for (let i = 0; i < 3; i++) g.fillRect(-40, -34 + i * 28, 80 - i * 24, 16) }, g => { g.beginPath(); g.arc(-6, -6, 28, 0, 7); g.moveTo(16, 16); g.lineTo(40, 40); g.stroke() }, g => { g.beginPath(); g.ellipse(0, 0, 44, 26, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill() }, g => { g.beginPath(); g.moveTo(10, -44); g.lineTo(-26, 8); g.lineTo(-2, 8); g.lineTo(-10, 44); g.lineTo(28, -10); g.lineTo(4, -10); g.fill() }, g => { g.beginPath(); g.arc(0, 0, 32, .6, 5.6); g.stroke(); g.beginPath(); g.moveTo(18, -40); g.lineTo(42, -16); g.lineTo(10, -8); g.fill() }, g => { g.beginPath(); g.moveTo(-34, 0); g.lineTo(-8, 28); g.lineTo(38, -28); g.stroke() }, g => { for (const [x, y] of [[-26, -22], [26, -22], [-26, 22], [26, 22]]) g.fillRect(x - 18, y - 14, 36, 28) }, g => { for (let i = 0; i < 9; i++) g[i % 4 ? 'strokeRect' : 'fillRect'](-40 + (i % 3) * 28, -40 + ((i / 3) | 0) * 28, 22, 22) }]
  const tileT = NAMES.map((n, i) => canvasTex(512, 280, (g, w, h) => { g.fillStyle = '#ff8a12'; g.fillRect(0, 0, w, h); const l = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 300); l.addColorStop(0, '#ffd257'); l.addColorStop(1, '#ff7d0a'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#1b0d10'; g.lineWidth = 14; g.strokeRect(16, 16, w - 32, h - 32); g.save(); g.translate(w - 92, 92); g.lineWidth = 11; icon[i](g); g.restore(); g.font = '64px "Dela Gothic One"'; g.fillText('0' + (i + 1), 42, 104); g.font = '78px "Dela Gothic One"'; const q = Math.min(1, 428 / g.measureText(n).width); g.save(); g.translate(42, 226); g.scale(q, 1); g.fillText(n, 0, 0); g.restore() }))
  const plates = WIN.map((a, i) => {
    const b = WIN[(i + 1) % 8], o = (q, k = 1.95) => [q[0] * k, q[1] * k], g = new THREE.Group(), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
    const inset = q => [mix(mx * 1.35, q[0], .93), mix(my * 1.35, q[1], .93)]
    add(g, one(i % 2 ? trimM : plateM, G(poly([a, o(a), o(b), b].map(inset), .14, .02), 0, 0, 0)), one(darkM, G(poly([a, o(a, 1.09), o(b, 1.09), b].map(q => [q[0], q[1]]), .22, .015), 0, 0, 0), ...[0, 1, 2, 3, 4].map(j => G(cham(.2, .018, .04, .3, .1), mx * 1.62 + (b[0] - a[0]) * .3, my * 1.62 + (b[1] - a[1]) * .3 + (j - 2) * .04, .17)), ...[-1, 1].map(j => G(rod(.028, .05, 12), mx * 1.62 - (b[0] - a[0]) * .32 + j * .05, my * 1.62 - (b[1] - a[1]) * .32, .17, Math.PI / 2))))
    // the module key, set where you can see it
    const at = [[-.34, .885], [.34, .885], [1.48, .5], [1.44, -.1], [.46, -.7], [-.46, -.7], [-1.44, -.1], [-1.48, .5]][i], on = { value: 0 }
    const t = new THREE.Mesh(new THREE.PlaneGeometry(.37, .204), ink({ pat: 4, map: tileT[i], uniforms: { uOn: on }, defs: 'uniform float uOn;', glsl: 'float d=dot(col,vec3(.33)); vec3 off=mix(vec3(.10,.09,.13),vec3(.36,.22,.18),smoothstep(.2,.7,d)); vec3 hot=mix(col,vec3(1.,.98,.85),clamp(uOn-1.,0.,1.)*step(.3,d)); col=mix(off,hot,step(.5,uOn)); L=1.6; glow=col*step(.5,uOn)*(.32+.9*clamp(uOn-1.,0.,1.));' })); t.position.set(at[0], at[1], .185); t.rotation.set(-at[1] * .3, -at[0] * -.0, 0)
    const bz = one(darkM, G(cham(.42, .25, .05, .12, .1), 0, 0, -.03)); t.add(bz); g.add(t); g.tile = t; g.on = on; g.at = at; g.mid = V(mx * 1.35, my * 1.35, 0); ring.add(g); return g })
  const tub = (() => { const p = [], q = [[1.8, -.02], [2.0, 1.1], [2.0, 2.7]]; for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) { const a = WIN[i], b = WIN[(i + 1) % 8], v = (c, k) => [c[0] * k[0], c[1] * k[0], k[1]], A = v(a, q[j]), B = v(b, q[j]), C = v(b, q[j + 1]), D = v(a, q[j + 1]); p.push(...A, ...B, ...C, ...A, ...C, ...D) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); return new THREE.Mesh(g, steel('#4d6680', '#3f566e', .8, .12, { light: inn, side: 2 })) })(); ring.add(tub)
  // struts from the window back over your head
  const roof = new THREE.Group(); roof.add(one(trimM, ...[-1, 1].flatMap(s => [G(cham(.13, .16, 2.4, .2, .1), s * 1.2, .98, -.6, .2, 0, s * .3)])), one(kr, ...[-1, 1].map(s => G(rod(.03, 2.2, 12), s * .98, 1.12, -.6, Math.PI / 2 + .2)))); pit.add(roof)
  // dash and side consoles
  const dash = new THREE.Group(); add(dash, one(darkM, G(cham(1.5, .16, .5, .3, .1), 0, -.64, -1.02, .5), G(cham(.34, .12, .3, .2, .1), 0, -.47, -.98, .35)), one(plateM, G(cham(.3, .22, .9, .2, .06), .62, -.6, -.62), G(cham(.3, .22, .9, .2, .06), -.62, -.6, -.62)), one(hz, G(new THREE.BoxGeometry(1.36, .03, .02), 0, -.555, -.78, .5))); pit.add(dash)
  const sw = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; sw.push({ p: [s * (.5 + (i >> 1) % 4 * .07), -.478, -.96 + (i >> 3) * .1], s: [.036, .02, .036], c: ['#f6b21b', '#35d0f0', '#e9eef3', '#ff4d3d', '#f6b21b'][(r() * 5) | 0] }) } const swM = instances(BOX, ink({ color: '#ffffff', glow: .18 }), sw); pit.add(swM)
  // two sticks
  const grpM = ink({ color: '#1d2534', light: inn }), redM = ink({ color: '#ff4d3d', light: inn }), metM = chromeM()
  const sticks = [1, -1].map(s => { const g = new THREE.Group(); add(g, one(grpM, G(rod(.023, .15, 14, .026), 0, -.005, 0), G(cham(.062, .05, .085, .25, .1), 0, .088, -.012, .2), G(rod(.05, .07, 16, .03), 0, -.2, 0), G(rod(.062, .03, 16), 0, -.24, 0)), one(redM, G(rod(.013, .02, 12), 0, .118, -.006), G(cham(.016, .05, .022, .2, .1), 0, .045, -.036)), one(metM, G(rod(.012, .14, 10), 0, -.13, 0), G(new THREE.TorusGeometry(.045, .006, 8, 18, 3.4), 0, .01, -.03, 0, Math.PI / 2, -1.7))); g.s = s; pit.add(g); return g })
  // monitors. The boot goes down the middle one, the modules on the two beside it
  const S = n => shot('aegis-shield/' + n), T0 = { boot: S('st-11.webp'), menu: S('st-12.webp'), film: S('film-1-7.webp'), tri: S('st-14.webp'), resp: S('st-19.webp'), fleet: S('st-24.webp'), att: S('st-26.webp'), cover: S('cover.webp') }
  const CROP = { boot: [.15, .18, .7, .66], menu: [.15, .18, .7, .66], film: [.1, .14, .8, .72], tri: [.06, .25, .55, .5], resp: [.1, .27, .52, .47], fleet: [.11, .25, .52, .47], att: [.09, .26, .52, .47] }
  const mon = (w, h) => { const g = new THREE.Group(), on = { value: 0 }, cr = { value: new THREE.Vector4(0, 0, 1, 1) }; const f = new THREE.Mesh(new THREE.PlaneGeometry(w, h), ink({ pat: 4, raw: 1, map: T0.boot, uniforms: { uOn: on, uCr: cr }, defs: 'uniform float uOn; uniform vec4 uCr;', glsl: `vec2 q=uCr.xy+vUv2*uCr.zw; col=texture(uMap,q).rgb; col=col*1.25+vec3(.012,.03,.045); float y=abs(vUv2.y-.5)*2.; float o=clamp(uOn,0.,1.); col=mix(vec3(.03,.05,.08),col,step(y,o)); float ln=smoothstep(.05,.0,abs(y-o))*step(.01,o)*step(o,.985); col+=vec3(.5,1.,1.)*ln; glow=vec3(.2,.8,1.)*ln+col*.04;` })); f.position.z = .031
    add(g, f, one(trimM, G(cham(w + .1, h + .1, .05, .06, .1), 0, 0, 0)), one(ink({ color: '#ff8a12', glow: .5 }), G(new THREE.BoxGeometry(.07, .012, .01), w / 2 - .05, -h / 2 - .026, .028), G(new THREE.BoxGeometry(w * .3, .006, .01), 0, h / 2 + .027, .028)), one(darkM, G(cham(.12, .1, .5, .2, .1), 0, 0, -.27), G(cham(.2, .16, .06, .2, .1), -w * .09, -h / 2 - .1, 0))); g.on = on; g.show = k => { f.material.uniforms.uMap.value = T0[k]; cr.value.set(...(CROP[k] || [.02, .08, .96, .87])) }; pit.add(g); return g }
  const mC = mon(1.06, .62), mL = mon(.76, .43), mR = mon(.76, .43)
  // the cable that goes looking for the monitor
  const cabP = [[.01, -.44, -.9], [.2, -.36, -.74], [.36, -.18, -.86], [.2, .04, -.98], [-.08, .0, -.9], [-.32, -.2, -.86], [-.28, -.4, -1.0], [-.1, -.34, -1.12]], cabG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cabP.map(p => V(...p))), 110, .0125, 8), cable = new THREE.Mesh(cabG, ink({ color: '#35b8e8', light: inn })); pit.add(cable); const cabC = new THREE.CatmullRomCurve3(cabP.map(p => V(...p))), plug = one(metM, G(cham(.045, .03, .05, .2, .1))); pit.add(plug)

  // ------------------------------------------------ head-up type
  const huM = (tex, glow = .12) => ink({ pat: 4, map: tex, glow }), hud = new THREE.Group(); body.add(hud)
  const lock = (g, x, y, a, b) => { g.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + i * a, y + j * (b - a * .35)); g.lineTo(x + i * a, y + j * b); g.lineTo(x + i * (a - a * .35), y + j * b) } g.stroke() }
  const ret = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.4), huM(canvasTex(1500, 1000, (g, w, h) => { g.strokeStyle = g.fillStyle = '#ff7a00'; g.lineWidth = 13; const cx = w / 2, cy = h / 2; lock(g, cx, cy, 120, 120); g.beginPath(); g.moveTo(cx - 40, cy); g.lineTo(cx - 14, cy); g.moveTo(cx + 14, cy); g.lineTo(cx + 40, cy); g.moveTo(cx, cy - 40); g.lineTo(cx, cy - 14); g.stroke(); for (const s of [-1, 1]) { for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(cx + s * 520, cy + i * 64); g.lineTo(cx + s * (520 - (i % 4 ? 30 : 74)), cy + i * 64); g.stroke() } g.beginPath(); g.moveTo(cx + s * 200, cy + 6); g.lineTo(cx + s * 380, cy + 6); g.lineTo(cx + s * 380, cy + 34); g.stroke() } }))); ret.position.z = -1.7; hud.add(ret)
  const words = ['3', '2', '1', 'GO', 'ALARMS', 'BLOCK'].map((s, i) => canvasTex(900, 420, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '300px "Dela Gothic One"'; const q = Math.min(1.25, 820 / g.measureText(s).width); g.translate(w / 2, h / 2); g.scale(q * (i < 4 ? 1.1 : 1), 1); g.fillStyle = i === 4 ? '#ff3322' : '#ff8a12'; g.fillText(s, 0, 14) }))
  const word = new THREE.Mesh(new THREE.PlaneGeometry(1.08, .5), huM(words[0], .12)); word.position.set(0, .3, -1.55); hud.add(word)

  // ------------------------------------------------ the machine outside the window
  const mk = V(.35, .8, .1), BM = { W: steel('#eef3f7', '#d4dee8', 1.3, .12, { light: mk }), D: steel('#46607c', '#38506a', 1.1, .2, { light: mk }), C: ink({ color: '#35d0f0', light: mk }), O: ink({ color: '#ff8a12', light: mk }), K: chromeM({ light: mk }) }
  const aR = bigArm(1, BM), aL = bigArm(-1, BM); aR.scale.setScalar(2.5); aL.scale.setScalar(2.5); body.add(aR, aL)
  const big = new THREE.Group(); { const s = 5.6, o = WIN.map(q => [q[0] * s * .92, q[1] * s * 1.12]), sc = (k, z = 0) => o.map(q => [q[0] * k, q[1] * k]); const bk = steel('#7f99b2', '#9db3c8', 3, .2, { light: V(-.3, .7, .4) }); add(big, one(BM.W, poly(o, .7, .16, sc(.86).reverse())), one(bk, G(poly(sc(.87), .25, .05), 0, 0, -.1)), one(BM.D, G(cham(1.2, 8, .7, .2, .1), 0, 0, .7), G(cham(9.4, .9, .6, .2, .1), 0, 1.1, .7), G(cham(6, .8, .5, .2, .1), 0, -2, .7), ...[[-3, 1.1], [3, 1.1], [-2, -2], [2, -2]].map(q => G(rod(.6, .8, 14), q[0], q[1], .9, Math.PI / 2))), one(BM.O, ...[-1, 1].flatMap(k => [G(cham(.5, 2.4, .4, .3, .1), k * 4.2, 2.6, .6, 0, 0, k * .1), G(cham(.4, 1.6, .4, .3, .1), k * 3.1, -1.1, .6, 0, 0, -k * .45)])), one(ink({ color: '#6df0ff', glow: .55 }), poly(sc(1.055), .1, 0, sc(1.03).reverse()))) } body.add(big)
  // hot light spilling round the edge of the shield
  const blK = { value: 0 }, blast = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), light('vec2 q=u-.5; float d=length(q)*2., a=atan(q.y,q.x); float s=.6+.4*sin(a*17.+floor(uT*12.)*2.); g=(vec3(1.,.55,.12)*exp(-d*3.2)*2.2+vec3(1.,.95,.75)*exp(-d*9.)*3.+vec3(1.,.4,.1)*s*exp(-d*4.)*.8)*uK*step(d,1.)*(1.-d);', { uK: blK, uT: T })); blast.position.z = -16; body.add(blast)
  const rgK = { value: 0 }, rgR = { value: 0 }, wave = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), light('float d=length(vP.xy); float w=.035+.05*uR; float e=smoothstep(w,0.,abs(d-uR)); float i=smoothstep(uR-.35,uR,d)*step(d,uR); g=(vec3(.75,1.,1.)*e*.9+vec3(.1,.7,1.)*i*.3)*uK;', { uK: rgK, uR: rgR })); wave.scale.setScalar(95); wave.position.z = -70; body.add(wave)

  // ------------------------------------------------ flight path
  const path = track([ // u  x y z  pitch yaw roll fov
    [0, 0, 1.75, 0, -.04, .05, 0, 62], [.1, 0, 1.75, 0, -.07, 0, 0, 58], [.175, 0, 1.75, 0, .02, 0, 0, 64], [.21, 0, 2.0, 0, .05, -.03, .02, 72], [.27, 0, 9, 0, -.12, .05, -.03, 76], [.325, 0, 17, 0, -.02, 0, 0, 74], [.42, 0, 17, 0, 0, 0, 0, 71], [.5, 0, 17, 0, 0, 0, 0, 71], [.535, 0, 15.6, 1.6, -.06, 0, 0, 64], [.549, 0, 15.5, 1.8, -.05, 0, 0, 62], [.565, 0, 15.8, -7, .03, 0, 0, 86], [.59, 0, 16.3, -58, .03, 0, 0, 94], [.612, 0, 17.5, -136, .06, 0, 0, 98], [.632, 1, 24, -250, .12, 0, .04, 92], [.655, 10, 34, -350, .08, -.12, -.42, 82], [.682, 14, 34, -450, .17, .02, .2, 82], [.72, -6, 38, -600, .2, .06, -.1, 88], [.77, 6, 42, -800, .18, -.05, .1, 88], [.8, 0, 42, -920, .1, 0, 0, 82], [.82, 0, 42, -974, .06, 0, 0, 80], [.838, 0, 42, -980, .06, 0, 0, 80], [.846, 0, 42, -976, .0, 0, .06, 90], [.862, 0, 42, -984, .05, 0, 0, 78], [.88, 0, 43, -1050, .05, 0, 0, 90], [.905, 0, 50, -1130, .32, 0, 0, 84], [.935, 0, 130, -1200, 1.2, 0, .25, 96], [.965, 0, 420, -1240, 1.43, 0, .7, 100], [1, 0, 800, -1290, 1.47, 0, .9, 84]])
  const spin = track([[.692, 0], [.707, .9], [.735, TAU], [.745, TAU], [.757, TAU * .86], [.784, 0]])
  const pl2 = u => { const k = path(u); return V(k[0], k[1], k[2]) }

  // ------------------------------------------------ clouds you pass
  const ct = [11, 58, 93].map(cloudCard), cm = ct.map(t => ink({ pat: 4, map: t, side: 2, glsl: 'id=.006; L=1.6;' })), cards = [[], [], []]
  for (let i = 0; i < 66; i++) { const z = -300 - r() * 1500, s = r() < .5 ? -1 : 1, d = 50 + r() * 260, w = 70 + r() * 130; cards[i % 3].push({ p: [s * d, r() < .45 ? -60 - r() * 60 : -20 + r() * 110, z], s: [w, w * .55, 1] }) }
  for (let i = 0; i < 120; i++) { const a = r() * TAU, y = 130 + r() * 1150, d = 26 + r() * 100 + ss(420, 800, y) * 75, w = 60 + r() * 80 + ss(420, 800, y) * 50; cards[i % 3].push({ p: [Math.cos(a) * d, y, -1215 - (y - 130) * .1 + Math.sin(a) * d], s: [w, w * .62, 1], r: [Math.PI / 2 - .1, 0, a + Math.PI / 2, 'XYZ'] }) }
  const clouds = new THREE.Group(), high = new THREE.Group(); cards.forEach((l, i) => { for (const [g, q] of [[clouds, l.filter(o => !o.r)], [high, l.filter(o => o.r).map(o => ({ ...o, r: o.r.slice(0, 3) }))]]) g.add(instances(new THREE.PlaneGeometry(1, 1), cm[i], q)) }); scene.add(clouds, high)

  // ------------------------------------------------ the swarm. Three kinds: one flies straight at you, one leads you, one has lost its mind
  const NM = 56, SEG = 66, RAD = 7, mis = []
  for (let i = 0; i < NM; i++) {
    const last = i >= 43, uh = last ? .823 + (i - 43) * .0019 : mix(.682, .803, i / 42), ul = uh - mix(.05, .085, r()), k = i % 3, A = r() * TAU, E0 = pl2(last ? .846 : uh), at0 = pl2(ul)
    const Sg = V((r() * 2 - 1) * 210, (r() * 2 - 1) * 90 - 10, 0).add(V(E0.x, E0.y + 45, at0.z - (last ? 250 : 330) - r() * 130)), rd = last ? 0 : 5.5 + r() * 9 + ss(.755, .775, uh) * 9, E1 = last ? V((r() - .5) * 7, (r() - .5) * 7 + 1, -20).add(E0) : V(Math.cos(A) * rd, Math.sin(A) * rd, 0).add(E0)
    const amp = [10, 34, 26][k] * (.7 + r() * .7) * (last ? .7 : 1), w = [3, 6.5, 13][k] * (r() < .5 ? -1 : 1), ph = r() * TAU, tm = last ? 1 : 1.35
    const f = t => { const e = Math.sin(Math.min(1, t) * Math.PI), q = V().lerpVectors(Sg, E1, t), a = ph + w * t; const j = k === 2 ? Math.sin(t * 31 + ph) * 5 * e : 0; q.x += Math.cos(a) * amp * e + j; q.y += Math.sin(a) * amp * .8 * e + (t > 1 ? (t - 1) * 60 * Math.sin(A) : 0); if (t > 1) q.x += (t - 1) * 90 * Math.cos(A); return q }
    mis.push({ f, ul, uh, tm, seed: r() })
  }
  const tp = [], tn = [], tu = [], ti = [], a1 = V(), a2 = V(), a3 = V(), up = V(.1, 1, .05).normalize()
  mis.forEach((m, n) => { for (let i = 0; i <= SEG; i++) { const t = i / SEG * m.tm, c = m.f(t); a1.copy(m.f(t + .004)).sub(c).normalize(); a2.crossVectors(a1, up).normalize(); a3.crossVectors(a2, a1); for (let j = 0; j < RAD; j++) { const a = j / RAD * TAU, b = n * (SEG + 1) * RAD; tp.push(c.x, c.y, c.z); tn.push(a2.x * Math.cos(a) + a3.x * Math.sin(a), a2.y * Math.cos(a) + a3.y * Math.sin(a), a2.z * Math.cos(a) + a3.z * Math.sin(a)); tu.push(m.ul + (m.uh - m.ul) * t, (i * 1.37 + a * .9 + n * 9) * (n >= 43 ? -1 : 1)); if (i < SEG) { const q = b + i * RAD + j, q2 = b + i * RAD + (j + 1) % RAD; ti.push(q, q + RAD, q2, q2, q + RAD, q2 + RAD) } } } })
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setAttribute('normal', new THREE.Float32BufferAttribute(tn, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2)); tg.setIndex(ti)
  const smokeM = ink({ color: '#ffffff', side: 2, light: V(.3, .9, .2), uniforms: { uPh: PH }, defs: 'uniform float uPh;', glsl: `
    float age=uPh-vUv2.x; if(age<0.) discard; float n=vn(vW.xy*.55+vW.z*.35)*.6+vn(vW.zy*1.3)*.4; if(n<smoothstep(.035,.085,age)*1.05) discard;
    L+= (n-.5)*.5; float hot=1.-smoothstep(.0,.0035,age); col=L>.6?vec3(1.,.985,.93):(L>.38?vec3(1.,.70,.56):vec3(.80,.32,.36)); col=mix(col,vec3(1.,.52,.14),smoothstep(.007,.0,age)); col=mix(col,vec3(1.,.95,.6),hot); glow=vec3(1.,.42,.1)*hot*1.2; id=.006+step(.9,hot)*.1; L=1.6;` })
  smokeM.vertexShader = smokeM.vertexShader.replace('uniform float uId;', 'uniform float uId, uPh;').replace('mat4 m = modelMatrix;', 'mat4 m = modelMatrix; float age=max(0.,uPh-uv.x); float lump=.62+.62*abs(sin(uv.y*1.15))*(.6+.4*sin(uv.y*.37)); vec3 pp=position+normal*(age<=0.?0.:(.4+2.5*(1.-exp(-age*85.)))*lump*(uv.y<0.?.6:1.)*smoothstep(4.,17.,distance(position,cameraPosition)));').replace('m * vec4(position, 1.)', 'm * vec4(pp, 1.)')
  const smoke = new THREE.Mesh(tg, smokeM); smoke.frustumCulled = false; scene.add(smoke)
  // the alarms themselves: a red bell nose with a warning collar
  const noseG = mergeGeometries([G(new THREE.ConeGeometry(.62, 1.7, 8), 0, 0, 1.4, Math.PI / 2), G(rod(.62, 2.2, 8), 0, 0, -.5, Math.PI / 2), ...[0, 1, 2].map(i => G(cham(.12, 1.1, 1.1, .2, .1), Math.cos(i * 2.09) * .85, Math.sin(i * 2.09) * .85, -1.1, 0, 0, i * 2.09 + Math.PI / 2))]), heads = new THREE.InstancedMesh(noseG, ink({ color: '#ff3a2c', light: V(.3, .9, .2), glsl: 'if(vL.z<.35&&vL.z>-.15){col=vec3(1.,.95,.85);id+=.03;} glow=vec3(1.,.12,.05)*.35;' }), NM); heads.frustumCulled = false; scene.add(heads)
  const boxT = canvasTex(256, 256, (g, w) => { g.strokeStyle = g.fillStyle = '#ff7a00'; g.lineWidth = 16; lock(g, w / 2, w / 2, 100, 100); g.beginPath(); g.moveTo(128, 0); g.lineTo(112, 22); g.lineTo(144, 22); g.fill() }), marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), huM(boxT, .3), NM); marks.frustumCulled = false; scene.add(marks)

  // ------------------------------------------------ painted explosions
  const NB = 26, bg = new THREE.IcosahedronGeometry(1, 3), boomM = ink({ color: '#ffffff', light: V(.3, .9, .3), glsl: `
    float a=vTint.x*2.; vec3 q=vNl*2.3; float n=vn(q.xy*1.6+q.z*1.3+vTint.y*40.)*.62+vn(q.yz*3.4+vTint.y*17.)*.38; if(n<a-1.) discard; float h=n+.62-a*.62+(L-.5)*.35;
    col=h>.98?vec3(1.,1.,.90):h>.76?vec3(1.,.88,.30):h>.56?vec3(1.,.50,.08):h>.38?vec3(.74,.16,.12):vec3(.40,.25,.42); col=mix(col,h>.45?vec3(1.,.95,.90):vec3(.82,.74,.86),smoothstep(.75,1.25,a)); glow=vec3(1.,.5,.12)*step(.76,h)*.14*step(a,1.); id=.02+step(.56,h)*.03+step(.38,h)*.03; L=1.6;` })
  boomM.vertexShader = boomM.vertexShader.replace('mat4 m = modelMatrix;', 'mat4 m = modelMatrix; vec3 pp=position*(1.+.34*abs(sin(position.x*5.1+position.y*3.3))*abs(sin(position.z*4.7+position.y*6.1+1.)));').replace('m * vec4(position, 1.)', 'm * vec4(pp, 1.)')
  const booms = new THREE.InstancedMesh(bg, boomM, NB); booms.frustumCulled = false; booms.setColorAt(0, new THREE.Color(0, 0, 0)); body.add(booms)
  const BL = []; for (let i = 0; i < NB; i++) { if (i < 9) BL.push({ u: .823 + i * .0027, p: [(r() - .5) * 13, (r() - .5) * 10, -22 - r() * 5], s: 3 + r() * 3.5, d: .022 }); else { const a = i * 2.4, k = (i - 9) / 17, d = 14 + k * 62; BL.push({ u: .8745 + k * .017, p: [Math.cos(a) * d * 1.25, Math.sin(a) * d * .55 + 3, -78 - k * 95], s: 9 + r() * 9 + k * 9, d: .032 }) } }
  const targets = instances(noseG, ink({ color: '#ff3a2c', glsl: 'glow=vec3(1.,.12,.05)*.3;' }), BL.slice(9).map(b => ({ p: b.p, s: [2.6, 2.6, 2.6] }))); body.add(targets)

  const shG = new THREE.TetrahedronGeometry(1), shL = []; for (let i = 0; i < 90; i++) { const a = r() * TAU, d = .25 + r() * .9; shL.push({ p: [Math.cos(a) * d, Math.sin(a) * d * .8, (r() - .2) * .7], s: [.006 + r() * .018, .006 + r() * .012, .004], r: [r() * 6, r() * 6, r() * 6], c: ['#fffbe8', '#ffd257', '#ff6a12', '#35d0f0'][(r() * 4) | 0] }) }
  const shards = instances(shG, ink({ color: '#ffffff', flat: 1 }), shL); body.add(shards)

  // ------------------------------------------------ sound effects
  const fx = (t, h, x, y, z, o) => { const s = sticker(sfxTex(t, { font: 'Dela Gothic One', size: 230, fill: '#ffd257', fill2: '#ff6a12', line: '#160d20', out: '#fff8ea', depth: 22, slant: -.2, grow: .25, ...o }), h); s.position.set(x, y, z); body.add(s); return s }
  const cy = { fill: '#e8fdff', fill2: '#35d0f0' }, rd = { fill: '#ffb030', fill2: '#ff3322' }
  const f1 = fx('CLIK', .085, .2, .06, -.6, cy), f2 = fx('KA-CHUNK', .26, .0, .33, -1.3), f3 = fx('CLANG', .24, 0, .32, -1.3, cy), f4 = fx('KA-THOOOM', 1.0, 0, 1.15, -4.2), f5 = fx('SHREEEE', 1.1, 1.6, 1.3, -4.4, rd), f6 = fx('KRAAANG', 1.5, .2, 1.5, -4.6, rd), f7 = fx('BWOOOM', 1.8, -2.9, 2.3, -5.5, cy)

  // ------------------------------------------------ hands
  const R = hand(1), L = hand(-1); body.add(R, L)
  const STK = [.33, -.27, -.56, .16, .1, -1.5, ...P.grip], PALM = [.06, -.2, -.42, .22, .04, Math.PI, .1, .04, .06, .16, .3, 1]
  const hr = track([[0, ...PALM], [.05, .05, -.185, -.42, .2, .02, Math.PI, .1, .04, .06, .16, .3, 1], [.13, .05, -.2, -.42, .16, 0, Math.PI, .1, .04, .06, .16, .3, 1], [.17, .04, -.23, -.44, .14, 0, Math.PI, .1, .04, .06, .16, .3, 1], [.225, .03, -.41, -.8, .1, 0, Math.PI, .1, .04, .06, .16, .3, 1], [.245, .22, -.2, -.6, .5, 0, 1.2, ...P.open], [.268, .33, -.1, -.58, .9, 0, .1, ...P.open], [.292, ...STK.slice(0, 1), -.2, -.55, .3, .1, -1.2, ...P.open], [.306, ...STK], [.545, ...STK], [.565, .33, -.29, -.52, .2, .1, -1.5, ...P.grip], [.85, ...STK], [.862, .34, -.24, -.4, .2, .1, -1.5, ...P.grip], [.876, .2, -.13, -.76, .1, .12, -1.2, ...P.fist], [.893, .22, -.15, -.74, .1, .12, -1.2, ...P.fist], [.915, ...STK], [1, ...STK]])
  const hl = track([[0, .34, -.42, -.42, .5, .2, .2, ...P.relax], [.025, .2, -.05, -.47, -.05, .9, .1, ...P.reach], [.045, .1, -.062, -.485, -.2, 1.05, .05, .42, .4, .42, .48, .5, .5], [.056, .095, -.064, -.485, -.22, 1.05, .05, .52, .5, .52, .58, .62, .4], [.1, .24, .05, -.5, .1, .85, .4, .52, .5, .52, .58, .62, .4], [.135, .38, -.12, -.46, .3, .4, .6, .5, .5, .5, .55, .6, .4], [.15, .34, -.2, -.5, .5, .2, .3, ...P.reach], [.175, .17, -.03, -.55, 1.05, -.1, .1, ...P.open], [.21, .24, .02, -.6, 1.2, .1, 0, ...P.open], [.268, .33, -.1, -.58, .9, 0, .1, ...P.open], [.292, .33, -.2, -.55, .3, .1, -1.2, ...P.open], [.31, ...STK], [.35, ...STK], [.545, ...STK], [.565, .33, -.29, -.52, .2, .1, -1.5, ...P.grip], [.795, ...STK], [.81, .3, -.16, -.56, .6, .1, -.6, ...P.relax], [.822, .17, -.07, -.56, 1.2, 0, .12, ...P.open], [.845, .165, -.07, -.56, 1.25, 0, .12, ...P.open], [.848, .17, -.11, -.45, 1.3, 0, .16, .3, .24, .28, .34, .2, 1.1], [.862, .18, -.08, -.54, 1.2, 0, .12, ...P.open], [.885, ...STK], [.945, ...STK], [.968, .22, -.02, -.6, 1.0, .1, .08, ...P.open], [1, .2, .03, -.62, 1.15, .1, .05, ...P.open]])
  // machine arms in the space of the cockpit: x y z rx ry rz curl
  const ar = track([[0, 9, 26, -9, .2, 0, 0, .1], [.262, 7, 16, -11, .5, .1, 0, .1], [.29, 3.9, -1.7, -10, .5, .3, .1, .1], [.304, 3.9, -1.3, -10, .8, .3, .1, .05], [.316, 3.6, -1.1, -10, 1.0, .35, .1, 1], [.332, 3.7, -1.5, -10, .9, .3, .1, 1], [.352, 6, -10, -5, .2, 0, 0, 1], [.84, 6, -10, -5, .2, 0, 0, 1], [.862, 5.2, -4.6, -5, .3, .1, -.2, 1], [.876, -.4, 1.5, -15, .22, .34, -.3, 1], [.892, 0, 1.1, -14, .2, .34, -.3, 1], [.915, 7, -11, -5, .2, 0, 0, 1], [1, 7, -12, -5, .2, 0, 0, 1]])
  const al = track([[0, 9, 26, -9, .2, 0, 0, .1], [.266, 7, 16, -11, .5, .1, 0, .1], [.294, 3.9, -1.7, -10, .5, .3, .1, .1], [.306, 3.9, -1.3, -10, .8, .3, .1, .05], [.318, 3.6, -1.1, -10, 1.0, .35, .1, 1], [.332, 3.7, -1.5, -10, .9, .3, .1, 1], [.352, 6, -10, -5, .2, 0, 0, 1], [1, 6, -10, -5, .2, 0, 0, 1]])
  const sd = track([[.785, -13, -15, -8, -.5, .9], [.806, -7, -6, -10, -.2, .5], [.822, 0, .35, -10.5, 0, .04], [.844, 0, .4, -10.5, 0, .02], [.849, .2, .2, -7.6, .07, -.03], [.862, 0, .3, -9.6, 0, .02], [.876, -8, -4, -9, -.4, .5], [.895, -16, -15, -8, -.6, .9], [1, -16, -15, -8, -.6, .9]])
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), O1 = new THREE.Object3D(), hm = (k, side, sq, m) => { O1.rotation.order = 'YXZ'; O1.position.set(k[0] * side * sq, k[1], k[2]); O1.rotation.set(k[3], k[4] * side, k[5] * side); O1.scale.setScalar(1); O1.updateMatrix(); return m.copy(O1.matrix) }
  const bloc = new THREE.Matrix4().makeRotationZ(Math.PI).setPosition(0, -.03, -.092), lloc = new THREE.Matrix4().makeTranslation(0, bh * .8 + .003, 0), QO = new THREE.Object3D(), qa = V(), qb = V(), cc = new THREE.Color(), q1 = new THREE.Quaternion()
  const pop = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2)
  body.add(bx, lid)
  // the flare needs the true camera, so ask at the moment of drawing
  const eye = new THREE.Mesh(new THREE.PlaneGeometry(.001, .001), ink({})); eye.frustumCulled = false; eye.position.z = -.2; eye.onBeforeRender = (a, b, c) => { qa.copy(U.uSun.value).multiplyScalar(4000).add(cam.position).project(c); const f = qb.copy(U.uSun.value).transformDirection(c.matrixWorldInverse).z < 0; U.uSunP.value.set(f ? qa.x * .5 + .5 : -9, qa.y * .5 + .5) }; cam.add(eye)

  const w = {
    scene, cam, hands: [R, L], style: STYLE(U), fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0, ang: .32, sz: [1.5, 1.25, 1.7], so: [-.12, .05, 0, 0, .2, .13] }, rig: {}, hue: '#1c6fd0',
    cap: { bg: '#ff8a12', fg: '#160d20', line: '#160d20', drop: '#0a3f9c' },
    captions: [
      [.015, .1, 'tl', 'A whole security console. In a box I can hold in one hand.'],
      [.115, .2, 'tr', 'On the Aegis Shield site, the lid lifts and a shield rises off the chip.'],
      [.225, .32, 'tl', 'Then one cable finds a monitor. Here, everything finds me.'],
      [.375, .455, 'tr', 'Eight modules. Each one is a real dashboard, on one timeline.'],
      [.465, .545, 'tl', 'The film is called "200 days to under 2 minutes". So. Hurry.'],
      [.625, .7, 'tl', 'Oh good. Every alarm at once.'],
      [.715, .795, 'tr', 'Triage says start with the worst one. They all say they are the worst one.'],
      [.805, .87, 'tl', 'My arm goes up. So does the big one.'],
      [.905, .985, 'tr', 'That is how opening a box should feel.'],
    ],
    events: [[.056, .15, 'snap'], [.118, .3, 'loom'], [.2, .2, 'snap'], [.23, .3, 'snap'], [.262, .3, 'snap'], [.29, .5, 'land'], [.317, .55, 'land'], [.366, .1, 'snap'], [.385, .1, 'snap'], [.41, .1, 'snap'], [.51, .3, 'loom'], [.55, 1, 'dash'], [.58, .6, 'tunnel'], [.612, .7, 'jump'], [.695, .4, 'pass'], [.725, .4, 'pass'], [.75, .4, 'pass'], [.78, .4, 'pass'], [.826, .4, 'land'], [.846, 1, 'punch'], [.876, 1, 'smash'], [.92, .4, 'dash'], [.965, .5, 'whiff']],
    update(u, t, tick, rig, vel) {
      const as = cam.aspect, sq = clamp(as / 1.45, .52, 1.06), nar = clamp(as / 1.5, .4, 1), ph = as < 1, live = rig.still ? 0 : 1; T.value = t; PH.value = u
      const k = path(u), roll = k[5] + spin(u)[0], push = ss(.549, .562, u) * (1 - ss(.612, .64, u)), g2 = ss(.905, .93, u) * (1 - ss(.965, .99, u))
      body.position.set(k[0], k[1], k[2]); body.rotation.set(k[3], k[4], roll, 'YXZ')
      // a barrel roll goes round a line, not on the spot
      const br = Math.abs(spin(u)[0] % TAU); body.translateY(-Math.sin(br * .5) * 2.2); body.updateMatrixWorld()
      inn.copy(inn0).lerp(qa.copy(inn0).applyQuaternion(body.quaternion), ss(.89, .93, u)) // the lamp in here climbs with you
      cam.position.copy(body.position); cam.rotation.copy(body.rotation)
      // the head: follows the module keys, gets thrown back by the catapult
      const n8 = clamp((u - .366) / .072) * 8, look = n8 > 0 && n8 < 8 ? plates[Math.min(7, n8 | 0)].at : null, lk = look ? Math.sin((n8 % 1) * Math.PI) * .5 + .5 : 0
      if (look) { cam.rotateY(-look[0] * .1 * lk); cam.rotateX(look[1] * .1 * lk) } cam.translateZ(push * .1 + g2 * .05); cam.translateY(-push * .02); cam.fov = k[6]
      rig.step = 0; rig.engine = ss(.33, .4, u) * .5 + push * .5; rig.wind = .1 + push * 1.1 + ss(.62, .66, u) * .45 + g2 * .5; if (u < .5) rig.wind = 0

      hall.visible = u < .66; clouds.visible = u > .55 && u < .95; high.visible = u > .888; const dO = 5 + 24 * ss(.485, .528, u); doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (13 + dO) }); shaftK.value = .7 + .8 * ss(.49, .53, u); wand.forEach((m, i) => { m.visible = u < .285; m.rotation.z = -m.s * (.7 + .6 * Math.sin(t * 5 + i)) * live; }); crane.position.x = Math.sin(u * 9) * 5

      // hands, box, lid
      const a = hr(u).slice(), b = hl(u).slice(); if (u < .2) { a[1] += Math.sin(t * 1.3) * .003 * live } if (u > .3) { const s = Math.sin(roll) * .12; if (a[6] > .6 && u < .86) a[4] += s; if (b[6] > .6) b[4] -= s } w.kR = a; w.kL = b
      { const kk = u < .2255 ? a : hr(.2255), m = hm(kk, 1, sq, m4).multiply(bloc); m.decompose(bx.position, bx.quaternion, bx.scale); if (u < .2255) bx.rotateY(-.28 + .28 * ss(.04, .14, u)); else bx.scale.setScalar(1) }
      { bx.updateMatrix(); const g = .056; if (u < g) m5.multiplyMatrices(bx.matrix, lloc); else { const ka = hr(g).slice(); hm(ka, 1, sq, m4).multiply(bloc); m4.decompose(O1.position, O1.quaternion, O1.scale); O1.rotateY(-.28 + .28 * ss(.04, .14, g)); O1.updateMatrix(); m5.multiplyMatrices(O1.matrix, lloc); const kb = hl(g).slice(); m5.premultiply(hm(kb, -1, sq, m4).invert()); m5.premultiply(hm(b, -1, sq, m4)) } m5.decompose(lid.position, lid.quaternion, lid.scale); const q = ss(.136, .16, u); lid.position.x -= q * .6; lid.position.y -= q * q * .9; lid.rotateX(q * 4); lid.visible = u < .16 }
      // shield: up the light, then out to become the window
      { const e = ss(.075, .165, u), z = ss(.172, .205, u), s = mix(mix(.004, .072, ss(.07, .15, u)), 1, z * z * (1.6 - .6 * z)); shield.visible = u > .07; qa.set(.012, .03 + e * .19, .012).applyMatrix4(bx.matrix); shield.position.set(mix(qa.x, 0, z), mix(qa.y, 0, z), mix(qa.z, -1.44, z)); shield.scale.set(s * mix(1, nar, z), s, s); if (u > .5) { const op = 1 + .5 * ss(.614, .65, u); shield.scale.set(nar * op, op, 1) }; shield.rotation.set(0, (1 - z) * (t * .5 * live + e * 7), 0); core.visible = z < .55; beam.position.set(qa.x, qa.y - e * .19 + .22, qa.z); beam.visible = u > .07 && u < .23; beamK.value = ss(.075, .1, u) * (1 - ss(.19, .225, u)) * (.9 + .1 * Math.sin(tick * 2.1)) }
      // eight plates fly out of the box and lock round the window
      pit.visible = u > .18; const op = 1 + .5 * ss(.614, .65, u); ring.scale.set(nar * op, op, 1); { const q = pop((u - .285) / .035); tub.visible = q > .001; tub.scale.setScalar(2 - q) }
      plates.forEach((p, i) => { const s = pop((u - .19 - i * .0125) / .03), v = 1 - clamp(s); p.visible = s > .001; qa.copy(bx.position).sub(ring.position); qa.x /= nar; const c = p.mid; p.scale.setScalar(Math.max(.001, s)); p.position.set(mix(qa.x, 0, s) + Math.sin(v * Math.PI) * c.x * .5, mix(qa.y, 0, s) + Math.sin(v * Math.PI) * c.y * .6, v * .75); p.rotation.set(v * 2.4 * Math.sign(c.y), v * 2 * -Math.sign(c.x), v * 1.5); const o = n8 - i; p.on.value = o <= 0 ? 0 : 1 + clamp(1 - o * .8); if (u > .66 && u < .85) p.on.value = tick % 4 < 2 ? 1 : 1.25; const ts = mix(.62, 1, (nar - .4) / .6); p.tile.scale.set(ts / nar / op, ts / op, 1); p.tile.position.set(p.at[0] * (1 - (op - 1) * .33), p.at[1] * (1 - (op - 1) * (i < 2 ? .36 : .2)), .185 + (op - 1) * .3) })
      { const s = pop((u - .215) / .035), v = 1 - clamp(s); dash.visible = s > .001; dash.position.set(0, -v * .5, 0); dash.scale.set(Math.max(.01, s) * mix(.62, 1, nar), Math.max(.01, s), Math.max(.01, s)); swM.visible = u > .25; swM.scale.x = mix(.62, 1, nar); const q = pop((u - .27) / .04); roof.visible = q > .001; roof.position.y = (1 - q) * 1.6 }
      // sticks rise into the palms
      sticks.forEach((g, i) => { const s = pop((u - .25 - i * .008) / .035), h = i ? b : a, near = u > .3 && (i ? (u < .795 || u > .885) : (u < .858 || u > .912)) && !(i && u > .945), kk = near ? h : STK; g.visible = s > .001; g.position.set((kk[0] - .036) * (i ? -1 : 1) * sq, kk[1] - (1 - s) * .6, kk[2] - .088); g.rotation.set(-.12, 0, near ? Math.sin(roll) * -.1 : 0) })
      // monitors
      { const s = pop((u - .322) / .03), off = ss(.492, .52, u), z = ph ? .74 : 1; mC.visible = s > .001 && off < .99; mC.position.set(0, mix(-1.3, .02, s) - off * 1.6 - (ph ? 0 : .0), -1.2); mC.rotation.set(-off * 1.2, 0, 0); mC.scale.setScalar(z); mC.on.value = ss(.342, .36, u); mC.show(u < .4 ? 'boot' : u < .447 ? 'menu' : 'film')
        const sL = pop((u - .425) / .025), sR = pop((u - .437) / .025); for (const [m, q, d] of [[mL, sL, -1], [mR, sR, 1]]) { m.visible = q > .001 && off < .99; if (ph) { m.position.set(d * (1 - q) * 1.2 + d * off * 1.6, d * .5 + .02, -1.16); m.rotation.set(d * .15, 0, 0); m.scale.setScalar(.8) } else { m.position.set(d * mix(2.4, .77, q) + d * off * 1.8, -.02, -.95); m.rotation.set(0, -d * mix(1.6, .5, q) - d * off, 0); m.scale.setScalar(1) } m.on.value = ss(.44, .455, u + (d < 0 ? .006 : -.004)) } mL.show(u < .474 ? 'tri' : 'resp'); mR.show(u < .48 ? 'att' : 'fleet') }
      { const q = ss(.238, .312, u); cable.visible = u > .238 && u < .5; cabG.setDrawRange(0, Math.floor(q * 110) * 48); plug.visible = cable.visible && q < .995; cabC.getPointAt(clamp(q), plug.position); cabC.getTangentAt(clamp(q), qa); plug.lookAt(qb.copy(plug.position).add(qa).applyMatrix4(pit.matrixWorld)); { const c = 1 - .62 * ss(.312, .33, u); cable.scale.y = c; cable.position.y = -.44 * (1 - c) } }

      // the big arms answer yours
      const A = ar(u), rx = nar; aR.visible = (u > .26 && u < .372) || (u > .845 && u < .914); aR.position.set(A[0] * mix(.55, 1, rx), A[1], A[2]); aR.rotation.set(A[3], A[4], A[5], 'YXZ'); aR.curl(A[6])
      const B = al(u); aL.visible = (u > .266 && u < .372) || (u > .785 && u < .894); aL.position.set(-B[0] * mix(.55, 1, rx), B[1], B[2]); aL.rotation.set(B[3], -B[4], -B[5], 'YXZ'); aL.curl(B[6])
      const D = sd(u); big.visible = u > .785 && u < .894; if (big.visible) { const z = ph ? .62 : 1; big.position.set(D[0], D[1], D[2]); big.rotation.set(D[3], 0, D[4]); big.scale.setScalar(z); aL.position.set(D[0] - 1.9 * z, D[1] - 1.7 * z, D[2] + 2.3); aL.rotation.set(1.05 + D[3], -.55, -.62 + D[4], 'YXZ'); aL.scale.setScalar(1.75 * z); aL.curl(1) } else aL.scale.setScalar(2.5)

      // light and heat
      const hit = ss(.8455, .8475, u) * (1 - ss(.856, .868, u)), pre = ss(.823, .828, u) * (1 - ss(.86, .868, u)) * (.35 + .25 * Math.sin(tick * 2.4)), cnt = ss(.8745, .8765, u) * (1 - ss(.884, .9, u)); U.uBlast.value = Math.max(hit, cnt * .75); blK.value = Math.max(hit * 1.5, pre); blast.visible = blK.value > .01
      { const h = clamp((u - .846) / .022), c = clamp((u - .8745) / .03), q = c > 0 ? c : h; shards.visible = q > 0 && q < 1; const e = 1 - Math.pow(1 - q, 2.5); shards.position.z = c > 0 ? -60 : -13; shards.scale.setScalar((c > 0 ? 90 : 22) * (.1 + e)); shards.rotation.z = e * .4 } rgR.value = ss(.8745, .9, u) * .95; rgK.value = cnt + ss(.8745, .876, u) * (1 - ss(.89, .905, u)) * .6; wave.visible = rgK.value > .01
      const alarm = ss(.655, .68, u) * (1 - ss(.858, .872, u)), bl = .5 + .5 * Math.sin(t * 6), W = U.uWash.value; W.set(1, 1, 1); if (alarm) { const q = alarm * (.62 + .38 * bl * live); W.set(1 + .06 * q, 1 - .56 * q, 1 - .55 * q) }; if (hit) W.set(1.5, 1.05, .7)
      const cl = ss(.915, .955, u); U.uSun.value.copy(sun).lerp(sun2, ss(.915, .935, u)).normalize(); U.uDusk.value = ss(.94, .975, u); if (u > .93) { const q = ss(.94, .98, u); W.set(1 + .35 * q, 1 + .22 * q, 1 + .02 * q) } U.uFlare.value = ss(.6, .615, u) * (1 - .8 * alarm) * (1 - hit) * mix(1, .9, cl); U.uG.value = push * .85 + ss(.9, .925, u) * (1 - ss(.95, .97, u)) * .6 + Math.sin(br * .5) * .35
      U.uWhite.value = ss(.604, .613, u) * (1 - ss(.614, .632, u)) * .92 + ss(.93, .948, u) * (1 - ss(.952, .968, u)) * .55

      // the swarm
      const sw = u > .6 && u < .9; smoke.visible = heads.visible = marks.visible = sw
      if (sw) mis.forEach((m, i) => { const q = (u - m.ul) / (m.uh - m.ul), on = q > 0 && q < m.tm; if (on) { m.f(q); QO.position.copy(m.f(q)); QO.up.set(0, 1, 0); QO.lookAt(m.f(q + .004)); QO.rotateZ(t * 4 + i); { const near = QO.position.distanceTo(cam.position); QO.scale.setScalar((1.2 + Math.min(3.2, near * .012)) * ss(4, 11, near)) } } else QO.scale.setScalar(0); QO.updateMatrix(); heads.setMatrixAt(i, QO.matrix); const d = QO.position.distanceTo(cam.position), ok = on && q < .93 && d > 30; QO.scale.setScalar(ok ? d * .052 * (1 + .25 * Math.max(0, 1 - q * 6)) : 0); QO.quaternion.copy(cam.quaternion); QO.rotateZ(q < .2 ? (1 - q * 5) * 1.5 : 0); QO.updateMatrix(); marks.setMatrixAt(i, QO.matrix) }), heads.instanceMatrix.needsUpdate = marks.instanceMatrix.needsUpdate = true
      booms.visible = u > .82 && u < .94; targets.visible = u > .858 && u < .9
      if (booms.visible) { BL.forEach((o, i) => { const q = (u - o.u) / o.d, on = q > 0 && q < 1; QO.position.set(...o.p); QO.rotation.set(i, i * 2, q + i); QO.scale.setScalar(on ? o.s * (.25 + .85 * (1 - Math.pow(1 - q, 3))) : 0); QO.updateMatrix(); booms.setMatrixAt(i, QO.matrix); booms.setColorAt(i, cc.setRGB(clamp(q), (i * .37) % 1, 0)); if (i >= 9) { QO.scale.setScalar(q > .06 ? 0 : 2.6); QO.rotation.set(Math.sin(i) * .3, Math.cos(i * 2) * .4, i); QO.updateMatrix(); targets.setMatrixAt(i - 9, QO.matrix) } }); booms.instanceMatrix.needsUpdate = booms.instanceColor.needsUpdate = targets.instanceMatrix.needsUpdate = true }

      // orange type
      ret.visible = u > .525 && u < .9 && !(u > .8 && u < .872); ret.scale.x = ph ? .5 : 1; ret.scale.y = ph ? .5 : 1; const cn = u < .5275 || u > .56 ? -1 : u < .535 ? 0 : u < .5425 ? 1 : u < .549 ? 2 : 3, al2 = u > .655 && u < .69 && tick % 6 < 4 ? 4 : -1, wi = cn >= 0 ? cn : al2; word.visible = wi >= 0; if (wi >= 0) { word.material.uniforms.uMap.value = words[wi]; word.scale.setScalar((ph ? .6 : 1) * (wi === 3 ? 1.25 : wi === 4 ? .9 : 1)) }
      f1.pop(u, .054, .06, .085, tick, .1); f2.pop(u, .284, .291, .313, tick, .1); f3.pop(u, .315, .32, .342, tick, -.12); f4.pop(u, .551, .558, .604, tick, .06); f5.pop(u, .69, .7, .735, tick, -.1); f6.pop(u, .8462, .849, .87, tick, .05); f7.pop(u, .877, .881, .903, tick, -.06)
      if (ph) for (const s of [f1, f2, f3, f4, f5, f6, f7]) { s.scale.multiplyScalar(.5); s.position.x = Math.sign(s.position.x) * Math.min(Math.abs(s.position.x), .1 * -s.position.z) }

      const F = w.fx, sp = ss(.492, .5, u) * (1 - ss(.522, .53, u)); F.split = sp; F.speed = push + ss(.62, .65, u) * .3 + g2 * .6; F.lines = Math.max(push * .95, ss(.64, .69, u) * (1 - ss(.79, .82, u)) * .45, hit * .8, cnt * .7, g2 * .7) * (1 - sp); F.focus = [.5, u > .8 && u < .9 ? .52 : .5]; F.skew = Math.sin(roll) * 60 + push * 40
    },
  }
  return w
}
