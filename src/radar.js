// Radar. A cold war spy comic cut from five inks: black, deep navy, paper, one red, one blue.
// The reader stands on a round radar deck over Islamabad and makes one full turn of the body, 000 to 360.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ink, styleMaterial } from './print.js'
import { track, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, board, ss, mix, clamp } from './kit.js'

const RAD = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const uLamp = { value: V(0, 6, 0) }, uCool = { value: 0 }, uSweep = { value: 0 }, uAlarm = { value: 0 }
const INKS = `const vec3 K=vec3(.012,.027,.059),NV=vec3(.062,.118,.235),PW=vec3(.933,.953,.976),RD=vec3(1.,.2,.255),BL=vec3(.353,.635,1.);`
const DEFS = `uniform vec3 uLamp; uniform float uCool,uSweep,uAlarm,uHeat; ${INKS}`
const LAMP = `L=dot(N,normalize(uLamp-vW))*.5+.5; `
// a material lit by the lamp that hangs over the reader's shoulder; uHeat 0 = risk red, 1 = cooled blue
const M = (o = {}) => ink({ ...o, defs: DEFS + (o.defs || ''), glsl: LAMP + (o.glsl || ''), uniforms: { uLamp, uCool, uSweep, uAlarm, uHeat: o.heat || { value: 0 } } })

// colour codes baked into a merged prop, so a whole machine is one draw call
const k_ = 0, n_ = 1, w_ = 2, r_ = 3, b_ = 4, h_ = 5, hz_ = 6, v_ = 7, dt_ = 8, hot_ = 9, rg_ = 10
const PROP = `
  float pi=floor(vUv2.x+.5), ci=floor(vUv2.y+.5); id=vId*.4+h11(pi*3.71+1.)*.9; vec3 HT=mix(RD,BL,step(.5,uHeat));
  col=ci<.5?K:ci<1.5?NV:ci<2.5?PW:ci<3.5?HT:ci<4.5?BL:HT;
  if(ci>5.5&&ci<6.5) col=mix(K,PW,step(.5,fract((vL.x+vL.y+vL.z)*3.2)));
  else if(ci>6.5&&ci<7.5) col=mix(K,PW,step(.62,fract(vL.y*13.)));
  else if(ci>7.5&&ci<8.5){ vec2 q=fract((abs(vNl.y)>.5?vL.xz:abs(vNl.x)>.5?vL.zy:vL.xy)*9.)-.5; col=mix(NV,PW,step(length(q),.2)); }
  else if(ci>8.5&&ci<9.5){ glow=HT*.5; L=1.6; }
  else if(ci>9.5) col=mix(K,PW,step(.5,fract(length(vL.xy)*7.)));`
class Kit {
  constructor() { this.g = []; this.n = 0 }
  add(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), n = g.attributes.position.count, uv = new Float32Array(n * 2); this.n++
    for (let i = 0; i < n; i++) { uv[i * 2] = this.n; uv[i * 2 + 1] = c }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1))); this.g.push(g); return this
  }
  box(w, h, d, c, ...p) { return this.add(new THREE.BoxGeometry(w, h, d), c, ...p) }
  cyl(a, b, h, c, x, y, z, rx = 0, rz = 0, seg = 20) { return this.add(new THREE.CylinderGeometry(a, b, h, seg), c, x, y, z, rx, 0, rz) }
  tor(R, r, c, ...p) { return this.add(new THREE.TorusGeometry(R, r, 8, 40), c, ...p) }
  bar(a, b, r, c, seg = 8) { const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()))); const m = A.add(B).multiplyScalar(.5); return this.add(g, c, m.x, m.y, m.z) }
  mesh(heat, o = {}) { const m = new THREE.Mesh(mergeGeometries(this.g), M({ glsl: PROP, heat, ...o })); this.g.forEach(g => g.dispose()); return m }
}

const SKY = `
float ridge(vec2 h,float s){ float a=1.-abs(2.*vn(h*s)-1.),b=1.-abs(2.*vn(h*s*2.7+9.)-1.),c=vn(h*s*9.); return a*.6+b*.3+c*.1; }
vec3 sky(vec3 d,vec2 p){
  d=normalize(d); vec3 sd=normalize(vec3(-.16,.24,-1.)); float a=acos(clamp(dot(d,sd),-1.,1.)); float hl=max(length(d.xz),.05); vec2 hd=d.xz/hl; float h=d.y/hl;
  float cool=smoothstep(-.25,.25,uCool*3.9-a-.3);
  // op art rings run out from the disc and close again on the far side of the sky
  float R=a/.125-uT*.06, f=fract(R), w=fwidth(R)*.8+.001; float dH=mix(.56,.10,smoothstep(.3,1.5,a)); float dC=mix(.18,.74,smoothstep(.3,2.0,a));
  float duty=mix(dH,dC,cool); float on=smoothstep(duty+w,duty-w,abs(f-.5)*2.);
  vec3 hot=mix(K,mix(RD,NV*1.5,step(.94,a)),on); vec3 dusk=mix(BL,mix(NV,K,smoothstep(1.4,2.6,a)),on);
  vec3 c=mix(hot,dusk,cool);
  float sun=smoothstep(.302,.298,a); c=mix(c,mix(RD,PW,cool),sun); c=mix(c,K,smoothstep(.014,.010,abs(a-.318))*(1.-cool*.6));
  // searchlights: hard diagonal cones
  float az=atan(d.x,-d.z);
  for(int i=0;i<5;i++){ float fi=float(i); float ca=.62+fi*1.2; float da=mod(az-ca+3.14159,6.28318)-3.14159; float t=(mod(fi,2.)<.5?-.62:.7)+sin(uT*.21+fi*2.)*.10; float s=sin(t),k=cos(t); vec2 q=vec2(da*k-h*s,da*s+h*k); 
    float inb=smoothstep(.0,.006,.035+q.y*.115-abs(q.x))*step(0.,q.y)*step(abs(da),1.5); float hv=mod(fi,2.)<.5?1.:smoothstep(.3,.7,abs(fract(p.y/(9.*S))-.5)*2.); vec3 bc=mix(mod(fi,3.)<.5?PW:mix(NV*2.,PW,.25),BL,uCool*.55); c=mix(c,bc,inb*hv*(1.-uCool*.55)*(1.-sun)); }
  // the Margalla Hills to the north, low plain to the south; contour lines echo down from the crest
  float no=smoothstep(-.35,.9,-hd.y); 
  float r1=mix(.028,.215,no)*(.42+.72*ridge(hd+3.,2.6)); float r2=mix(.012,.125,no)*(.4+.75*ridge(hd+8.,3.7));
  vec3 lh=mix(mix(RD,BL,cool),PW,.0);
  if(h<r1){ float e=(r1-h); float cl=fract(e*46.+vn(hd*22.)*.7); float lw=.28*smoothstep(.13,.0,e); c=mix(mix(K,NV,.75),lh,step(cl,lw)*step(.004,e)); c=mix(c,PW,step(e,.0035)); }
  if(h<r2){ float e=(r2-h); float cl=fract((hd.x*36.+e*70.)+vn(hd*14.+e*9.)*2.); c=mix(K,NV,step(cl,.45*smoothstep(.09,.0,e))); c=mix(c,mix(NV*2.2,BL,cool),step(e,.0028)); }
  return c;
}`
const WORLD = `
float arcs(vec2 p,float c,float v){ vec2 q=p-vec2(uRes.x*.5,-uRes.y*.3); float x=length(q)/c+(vn(p*.012/S)-.5)*.7; float d=abs(fract(x)-.5)*2.,w=1.7*S/c; return smoothstep(1.-v-w,1.-v+w,d)*step(.02,v); }
vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
  if(L>1.5) return b;
  float lb=lum(b); vec3 c=b; float lit=step(.28,lb);
  float dk=smoothstep(.60,.33,L);
  c=mix(c,K,max(step(.8,dk),arcs(p,7.5*S,dk*.85))*mix(1.,.96,lit));             // engraved arcs into solid black
  c=mix(c,mix(BL,PW,.1),arcs(p,7.5*S,smoothstep(.70,1.02,L)*.34)*(1.-lit)*smoothstep(90.,10.,d)); // light scraped out of the dark
  float at=smoothstep(60.,520.,d); c=mix(c,mix(K,NV,.6),at*.8);
  c=mix(c,mix(c,c*vec3(.62,.80,1.02),lit),uCool*.75*step(.6,c.r));
  return c;
}`
const POST = `
vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){
  if(he>.5||raw>.5||d>8000.) return c;
  vec4 A=texture(t0,vUv); float dark=step(lum(A.rgb),.28); 
  vec3 lc=mix(PW,BL,smoothstep(4.,30.,d)); c=mix(c,lc,e*dark*smoothstep(.40,.52,A.a)*smoothstep(400.,60.,d));
  return c;
}`

const sign = (n, t, bg, fg, ac) => canvasTex(1024, 512, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ac; g.beginPath(); g.moveTo(0, h); g.lineTo(w * .5, 0); g.lineTo(w * .74, 0); g.lineTo(w * .2, h); g.fill()
  g.fillStyle = fg; g.font = '330px "Dela Gothic One"'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.save(); g.translate(40, h * .4); g.scale(Math.min(1, 940 / g.measureText(n).width), 1); g.fillText(n, 0, 0); g.restore()
  g.fillRect(40, h * .73, w - 80, 10); g.font = '104px "Bangers"'; g.textAlign = 'right'; g.fillText(t, w - 46, h * .87); g.lineWidth = 18; g.strokeStyle = fg; g.strokeRect(9, 9, w - 18, h - 18)
})

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(77); scene.add(cam)
  const D = new THREE.Group(); scene.add(D)
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const pol = (b, rr, y = 0) => V(Math.sin(b * RAD) * rr, y, -Math.cos(b * RAD) * rr)
  const st = b => { const g = new THREE.Group(); g.rotation.y = -b * RAD; D.add(g); return g }
  const S0 = st(0), S1 = st(72), S2 = st(144), S3 = st(216), S4 = st(288)
  const heat = [0, 1, 2, 3, 4].map(() => ({ value: 0 }))

  // ------------------------------------------------------------ the deck is one big scope
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(12, 11.2, 1.1, 120), M({ glsl: `
    if(abs(vNl.y)>.5){ float q=length(vL.xz), a=atan(vL.x,-vL.z); float dg=a/6.28318*360.; float w=fwidth(q)+.0005;
      float sec=mod(floor((dg+18.)/36.),2.); col=mix(PW,NV,sec); vec3 fg=mix(K,PW,sec); id=.1+sec*.05;
      vec3 HT=mix(RD,BL,step(0.,uCool*1.25-mod(dg+360.,360.)/360.));
      // a wedge of colour driven out to every bearing
      float sd=mod(dg+36.,72.)-36.; float wd=step(abs(sd),(8.2-q)*1.15)*step(2.5,q); col=mix(col,HT,wd); id+=wd*.03;
      if(q<2.5){ float b=step(.5,fract(q/.36)); col=mix(K,PW,b); id=.3+b*.03; if(q<.72){ col=HT; id=.4; } }
      float rg=smoothstep(w,0.,abs(fract((q-2.5)/1.9+.5)-.5)*1.9-.022)*step(2.4,q); col=mix(col,fg,rg);
      if(q>8.4){ col=K; id=.5; float tk=abs(fract(dg/5.+.5)-.5)*5.*RADI*q; float big=step(abs(fract(dg/30.+.5)-.5)*30.,2.); float t=step(tk,.035+big*.05)*step(8.55,q)*step(q,8.95+big*.5); col=mix(col,PW,t); float ch=step(.5,fract(dg/6.))*step(9.8,q)*step(q,10.5); col=mix(col,PW,ch); col=mix(col,HT,step(10.9,q)*step(q,11.35)); id+=t*.03+ch*.05; }
      // the sweep and its afterglow, printed as radial strokes
      float da=mod(uSweep-a,6.28318); float tr=1.-da/1.05; if(tr>0.&&q>.7){ float s=abs(fract(a*42.)-.5)*2.; float m=step(s,tr*tr*1.05); col=mix(col,mix(HT,PW,step(.965,tr)),m); if(m>.5) L=max(L,.8); }
    } else { col=mix(K,PW,step(.5,fract(atan(vL.x,-vL.z)*20.))); id=.6; }`.replaceAll('RADI', RAD.toFixed(6)) }))
  deck.position.y = -.55; D.add(deck)
  // rail: posts, two hoops
  { const k = new Kit(); for (let i = 0; i < 40; i++) { const p = pol(i * 9 + 4.5, 11.7); k.cyl(.05, .07, 1.1, i % 2 ? w_ : r_, p.x, .55, p.z, 0, 0, 8) } k.tor(11.7, .05, w_, 0, 1.1, 0, Math.PI / 2).tor(11.7, .035, n_, 0, .6, 0, Math.PI / 2); D.add(k.mesh(heat[0])) }
  // the sweep arm: a low truss that comes round and wants your ankles
  const arm = new THREE.Group(); D.add(arm)
  { const k = new Kit(); k.cyl(.42, .6, .42, r_, 0, .2, 0).cyl(.28, .28, .56, w_, 0, .3, 0); for (const x of [-.13, .13]) k.box(.05, .05, 11, w_, x, .16, -5.7); k.box(.05, .05, 11, r_, 0, .42, -5.7); for (let i = 0; i < 22; i++) { const z = -.5 - i * .5; k.bar([-.13, .16, z], [0, .42, z - .25], .014, w_, 5).bar([.13, .16, z], [0, .42, z - .25], .014, w_, 5).bar([-.13, .16, z], [.13, .16, z - .5], .014, r_, 5) } k.box(.5, .34, .4, k_, 0, .3, -11.1).box(.4, .22, .05, hot_, 0, .3, -11.32); arm.add(k.mesh(heat[0])) }

  // ------------------------------------------------------------ the city below, and the horizon
  const land = new THREE.Mesh(new THREE.CircleGeometry(4000, 60).rotateX(-Math.PI / 2), M({ glsl: `
    vec2 g=vW.xz/86.; vec2 f=abs(fract(g)-.5); float w=max(fwidth(g.x),fwidth(g.y)); float s=step(.5-.035-w*.4,max(f.x,f.y)); float big=step(.5-.018-w*.2,max(abs(fract(g.x/4.)-.5),abs(fract(g.y/4.)-.5)));
    col=K; vec3 HT=mix(RD,BL,uCool); col=mix(col,NV*1.5,s); col=mix(col,mix(BL,PW,.6),big*smoothstep(1500.,150.,vZ)); id=.2; L=1.6; ` })); land.position.y = -44; scene.add(land)
  { const B = [], T = []; for (let i = 0; i < 300; i++) { const b = r() * 360, dd = 70 + r() * r() * 560, no = Math.cos(b * RAD); if (no > .72 && dd > 120) continue; const s = 14 + r() * 20, h = (no < -.1 ? 18 + r() * r() * 62 : 8 + r() * 24) * (dd < 110 ? .6 : 1), p = pol(b, dd); B.push({ p: [p.x, -44 + h / 2, p.z], s: [s, h, s * (.7 + r() * .6)], c: '#ffffff' }); if (h > 40) T.push({ p: [p.x, -44 + h + 6, p.z], s: [.7, 13, .7] }) }
    // three towers that lean into one another, south of the deck
    for (const [b, h] of [[196, 96], [203, 112], [210, 90]]) { const p = pol(b, 240); B.push({ p: [p.x, -44 + h / 2, p.z], s: [21, h, 21], c: '#ffffff' }); for (let j = 1; j < 4; j++) B.push({ p: [p.x, -44 + h + j * 4 - 2, p.z], s: [21 - j * 5, 4, 21 - j * 5], c: '#ffffff' }) }
    scene.add(instances(BOX, M({ glsl: `vec3 a=abs(vNl); if(a.y<.5){ vec2 q=vec2(a.x>.5?vL.z:vL.x,vL.y)/vec2(3.4,4.2),k=floor(q),f=fract(q); float w=max(fwidth(q.x),fwidth(q.y)),rr=h21(k+vId*71.); float on=step(.66,rr)*step(.22,f.x)*step(f.x,.78)*step(.25,f.y)*step(f.y,.8); vec3 lc=rr>.965?mix(RD,BL,uCool):PW; col=mix(K,lc,on*smoothstep(.55,.2,w)); col=mix(col,NV,smoothstep(.2,.6,w)*.9); if(on>.5&&w<.4) L=1.6; } else col=NV;` }), B), instances(BOX, M({ glsl: 'col=PW;' }), T)) }
  // the mosque at the foot of the hills: a folded tent between four pencils
  { const k = new Kit(), t = new THREE.ConeGeometry(31, 30, 4, 1); k.add(t, w_, 0, 15, 0, 0, Math.PI / 4).add(new THREE.ConeGeometry(25, 31, 4, 1), n_, 0, 15.5, 0, 0, 0).box(76, 3, 76, w_, 0, 1.5, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) k.cyl(1.9, 2.5, 58, w_, x * 32, 29, z * 32, 0, 0, 8).cyl(.05, 1.9, 22, w_, x * 32, 69, z * 32, 0, 0, 8).cyl(2.7, 2.7, 2, k_, x * 32, 53, z * 32, 0, 0, 8); k.cyl(62, 190, 34, n_, 0, -17, 0, 0, 0, 40); const m = k.mesh(heat[0], { glsl: PROP + ' if(ci>1.5&&ci<2.5){ col=N.x*.8+N.z>.25||N.y>.8?PW:BL; L=1.6; } if(ci>.5&&ci<1.5&&vNl.y>-.1&&vL.y<.5){ col=K; id=.31; L=1.6; }' }); const p = pol(17, 300); m.position.set(p.x, -12, p.z); m.rotation.y = .5; scene.add(m) }

  // ------------------------------------------------------------ 000 the dish, the desk with the winch, the red phone
  const dish = new THREE.Group(); dish.position.set(-.9, 4.35, -7.6); S0.add(dish)
  { const pts = []; for (let i = 0; i <= 16; i++) { const x = i / 16 * 2.9; pts.push(new THREE.Vector2(x, x * x * .125)) }
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 64).rotateX(Math.PI / 2), M({ side: 2, heat: heat[0], glsl: `float q=length(vL.xy); vec3 HT=mix(RD,BL,step(.5,uHeat)); if(gl_FrontFacing==(vNl.z>0.)||true){ float b=step(.5,fract(q/.58)); col=mix(PW,K,b); if(q<.58) col=HT; if(q>2.62) col=HT; id+=b*.02; } float a=atan(vL.y,vL.x); float s=step(abs(fract(a/6.28318*16.)-.5)*q,.035); col=mix(col,NV,s);` })); dish.add(bowl)
    const k = new Kit(); k.tor(2.9, .07, w_, 0, 0, 1.05); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, c = Math.cos(a), s = Math.sin(a); k.bar([c * .5, s * .5, -.75], [c * 2.8, s * 2.8, .9], .035, n_, 6).bar([c * 1.5, s * 1.5, .22], [c * 1.5, s * 1.5, -.18], .025, w_, 5) } k.tor(1.5, .04, w_, 0, 0, -.12).cyl(.55, .4, .8, r_, 0, 0, -.6, Math.PI / 2)
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; k.bar([Math.cos(a) * 2.2, Math.sin(a) * 2.2, .6], [0, 0, 2.5], .035, w_, 6) } k.cyl(.12, .3, .5, r_, 0, 0, 2.45, -Math.PI / 2).cyl(.1, .1, .3, k_, 0, 0, 2.75, Math.PI / 2); dish.add(k.mesh(heat[0]))
    const f = new Kit(); f.cyl(.75, 1.15, 3.1, n_, -.9, 1.5, -8.3).cyl(1.3, 1.5, .3, hz_, -.9, .15, -8.3).box(2.2, .5, 1, r_, -.9, 3.2, -8.3); for (const s of [-1, 1]) f.box(.24, 1.8, .7, w_, -.9 + s * 1, 4, -8.3); f.tor(1.05, .08, w_, -.9, 2.5, -8.3, Math.PI / 2).box(.9, 1.7, .1, v_, -.9, 1.3, -7.25); for (let i = 0; i < 6; i++) f.box(.5, .05, .06, w_, .15, .5 + i * .42, -7.6, 0, .6, 0); S0.add(f.mesh(heat[0])) }
  const crank = new THREE.Group(); crank.position.set(.2, 1.4, -1.98); S0.add(crank)
  { const k = new Kit(); k.box(1.45, .9, .5, n_, -.08, .45, -2.35).box(1.6, .08, .66, w_, -.1, .92, -2.33).box(1.2, .07, .5, r_, 0, .06, -2.3).box(.5, .5, .04, v_, .3, .45, -2.08).box(.5, .5, .04, dt_, -.3, .45, -2.08)
    k.box(.62, .5, .3, k_, 0, 1.2, -2.5, -.35).cyl(.2, .2, .06, w_, -.02, 1.26, -2.34, Math.PI / 2 - .35, 0, 30)
    k.bar([.03, .95, -2.2], [.03, 1.4, -1.98], .024, r_).bar([.37, .95, -2.2], [.37, 1.4, -1.98], .024, r_).cyl(.02, .02, .38, w_, .2, 1.4, -1.98, 0, Math.PI / 2)
    k.bar([-.42, 1.3, -1.96], [-.1, 1.3, -1.96], .02, w_).bar([-.4, 1.3, -1.96], [-.4, .95, -2.12], .018, r_).bar([-.12, 1.3, -1.96], [-.12, .95, -2.12], .018, r_); for (let i = 0; i < 5; i++) k.cyl(.024, .024, .05, i % 2 ? r_ : w_, .38 + (i % 2) * .1, .98, -2.2 - i * .08)
    S0.add(k.mesh(heat[0]))
    const c = new Kit(); c.box(.035, .19, .05, w_, -.12, .075, 0).box(.035, .19, .05, w_, .12, .075, 0).cyl(.028, .028, .32, k_, 0, 0, 0, 0, Math.PI / 2).cyl(.022, .022, .24, r_, 0, .16, 0, 0, Math.PI / 2); crank.add(c.mesh(heat[0])) }
  const scopeMat = () => M({ side: 2, glsl: `float q=length(vL.xy),a=atan(vL.x,vL.y); vec3 HT=mix(RD,BL,step(.5,uHeat)); float m=q/RR; col=K; col=mix(col,NV*2.,step(.93,fract(m*4.+.03))); col=mix(col,NV*2.,step(min(abs(vL.x),abs(vL.y)),RR*.008)); float da=mod(uTime*1.3-a,6.28318); float tr=1.-da/1.6; col=mix(col,BL,step(abs(fract(a*24.)-.5)*2.,tr)*step(0.,tr)); vec2 bp=vec2(sin(vId*50.),cos(vId*70.))*RR*.5; col=mix(col,HT,step(length(vL.xy-bp),RR*(.07+.03*sin(uTime*5.)))); L=1.6;` })
  const scope = (rr, heat_) => { const m = scopeMat(); m.fragmentShader = m.fragmentShader.replaceAll('RR', rr.toFixed(3)); m.uniforms.uHeat = heat_; m.uniforms.uTime = uTime; return new THREE.Mesh(new THREE.CircleGeometry(rr, 40), m) }
  const uTime = { value: 0 }
  { const s = scope(.18, heat[0]); s.position.set(-.02, 1.275, -2.305); s.rotation.x = -.35; S0.add(s) }
  // the phone: sits on the desk in red, answered in blue
  const mkHandset = () => { const k = new Kit(); k.add(new THREE.TorusGeometry(.13, .02, 10, 20, 2.2), h_, 0, -.095, 0, 0, 0, Math.PI / 2 - 1.1).cyl(.036, .042, .045, h_, -.112, -.045, 0, 0, .2).cyl(.036, .042, .045, h_, .112, -.045, 0, 0, -.2).cyl(.03, .03, .05, w_, -.112, -.05, 0, 0, .2).cyl(.03, .03, .05, w_, .112, -.05, 0, 0, -.2); return k.mesh(heat[0], { glsl: PROP + ' L=max(L,.66);' }) }
  const phone = new THREE.Group(); phone.position.set(-.6, .99, -2.2); S0.add(phone)
  { const k = new Kit(); k.box(.26, .07, .22, h_, 0, .035, 0).box(.2, .06, .13, h_, 0, .09, -.02).box(.03, .05, .06, w_, -.07, .135, -.02).box(.03, .05, .06, w_, .07, .135, -.02).cyl(.07, .07, .02, w_, 0, .085, .075, .7).cyl(.03, .03, .03, k_, 0, .09, .08, .7); phone.add(k.mesh(heat[0])) }
  const set0 = mkHandset(); set0.position.set(0, .215, -.02); phone.add(set0); const set1 = mkHandset(); L.add(set1); set1.position.set(0, -.034, -.1); set1.rotation.set(0, 0, 0); set1.scale.setScalar(1.05); set1.material.uniforms.uId.value = 2.6

  // ------------------------------------------------------------ 072 a wall with a hole in it, and the plate that fits
  const door = new THREE.Group()
  { const k = new Kit(), Z = -4.2, H = .72, Y = 1.72; const pl = (x, y, w, h, c, z = Z) => { k.box(w, h, .22, c, x, y, z); for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.cyl(.035, .035, .06, k_, x + sx * (w / 2 - .09), y + sy * (h / 2 - .09), z + .12, Math.PI / 2, 0, 8) }
    pl(0, .48, 1.44, .96, w_); pl(0, 2.98, 1.44, 1.08, w_); pl(-1.28, 1.2, 1.1, 2.4, n_); pl(1.28, 1.2, 1.1, 2.4, n_); pl(-1.28, 2.96, 1.1, 1.1, r_); pl(1.28, 2.96, 1.1, 1.1, hz_); pl(-2.36, 1.1, 1.04, 2.2, w_); pl(2.36, 1.1, 1.04, 2.2, r_); pl(-2.36, 2.7, 1.04, 1, k_); pl(2.36, 2.7, 1.04, 1, w_)
    k.box(5.9, .16, .4, w_, 0, 3.58, Z).box(5.9, .2, .5, k_, 0, .1, Z); for (const x of [-2.9, 2.9]) k.box(.2, 3.8, .5, r_, x, 1.9, Z); for (const x of [-1.8, 1.8]) k.bar([x, 3, Z - .1], [x * 1.1, 0, Z - 2], .08, n_)
    k.tor(H + .06, .05, r_, 0, Y, Z + .1); S1.add(k.mesh(heat[1]))
    const d = new Kit(); d.box(1.42, 1.42, .13, w_, .71, 0, 0).box(.16, 1.42, .15, hz_, .1, 0, 0).box(.16, 1.42, .15, hz_, 1.33, 0, 0).tor(.6, .035, r_, .71, 0, .07).cyl(.12, .12, .16, k_, .71, 0, .05, Math.PI / 2).tor(.42, .045, k_, .71, 0, .07).tor(.24, .03, r_, .71, 0, .07).box(1.2, .1, .06, r_, .71, .55, .08).box(1.2, .1, .06, r_, .71, -.55, .08); for (const y of [-.45, .45]) d.cyl(.07, .07, .24, k_, 0, y, .04); for (const x of [.1, 1.32]) for (const y of [-.62, .62]) d.cyl(.04, .04, .05, k_, x, y, .08, Math.PI / 2, 0, 8); door.add(d.mesh(heat[1])); door.position.set(-.71, Y, Z + .2); S1.add(door) }
  // the light behind the gap
  const leak = new THREE.Mesh(new THREE.CircleGeometry(2.6, 40), M({ heat: heat[1], glsl: `float q=length(vL.xy); col=mix(mix(RD,BL,step(.5,uHeat)),K,step(.5,fract(q*3.4-uTime*.9*(1.-uHeat)))); L=1.6;` })); leak.position.set(0, 1.9, -5.1); S1.add(leak); leak.material.uniforms.uTime = uTime

  // ------------------------------------------------------------ 144 the knife switch
  const lever = new THREE.Group(); lever.position.set(0, .98, -2.57); S2.add(lever)
  { const k = new Kit(); k.box(1.1, .82, .62, n_, 0, .41, -2.25).box(1.2, .08, .74, w_, 0, .85, -2.22).box(.9, .5, .04, hz_, 0, .45, -1.92).box(.9, 1.5, .1, k_, 0, 1.6, -2.62).box(1, .08, .16, w_, 0, 2.38, -2.62); for (const x of [-.17, .17]) k.box(.1, .16, .14, w_, x, .96, -2.12).box(.03, .2, .09, r_, x - .035, .98, -1.72).box(.03, .2, .09, r_, x + .035, .98, -1.72).box(.03, .24, .09, r_, x - .035, 1.95, -2.5).box(.03, .24, .09, r_, x + .035, 1.95, -2.5); k.cyl(.12, .12, .05, hot_, -.32, 2.1, -2.56, Math.PI / 2).cyl(.12, .12, .05, hot_, .32, 2.1, -2.56, Math.PI / 2).cyl(.07, .07, .07, w_, -.32, 2.1, -2.56, Math.PI / 2).cyl(.07, .07, .07, w_, .32, 2.1, -2.56, Math.PI / 2); for (const x of [-.45, .45]) k.bar([x, .85, -2.5], [x * 2.2, 0, -3.6], .06, r_).bar([x * .9, .3, -2.5], [x * 4, .05, -5.5], .05, w_); { const m = k.mesh(heat[2]); m.position.z = -.45; S2.add(m) }
    const l = new Kit(); for (const x of [-.17, .17]) l.box(.035, .86, .07, r_, x, .43, 0); l.box(.46, .06, .06, w_, 0, .7, 0).cyl(.03, .03, .5, k_, 0, .92, 0, 0, Math.PI / 2).cyl(.045, .045, .05, r_, -.26, .92, 0, 0, Math.PI / 2).cyl(.045, .045, .05, r_, .26, .92, 0, 0, Math.PI / 2).box(.03, .1, .03, w_, -.17, .87, 0).box(.03, .1, .03, w_, .17, .87, 0); lever.add(l.mesh(heat[2])) }
  // and what it raises: a dome of light drawn in latitude and longitude
  const uUp = { value: 0 }, uHit = { value: V(0, 5, -9) }, uHitK = { value: 0 }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(11.3, 72, 30, 0, Math.PI * 2, 0, Math.PI / 2), M({ side: 2, glsl: `float el=asin(clamp(vL.y/11.3,0.,1.))/1.5708, a=atan(vL.x,-vL.z); float la=abs(fract(el*9.)-.5)*2., lo=abs(fract(a/6.28318*30.)-.5)*2.; float ln=max(step(.90,la),step(.93+el*.0,lo)*step(el,.89)); float hd=distance(vL,uHit); float rp=step(abs(fract(hd*.8)-.5),.22*(1.-uHitK))*step(hd,uHitK*9.)*step(.001,uHitK)*step(uHitK,.999); float edge=step(abs(el-uUp),.012); if(el>uUp||(ln<.5&&rp<.5&&edge<.5)) discard; col=(rp>.5||edge>.5)?PW:BL; id=.77; L=1.6;`, defs: 'uniform float uUp,uHitK; uniform vec3 uHit;' })); Object.assign(dome.material.uniforms, { uUp, uHit, uHitK }); D.add(dome)

  // ------------------------------------------------------------ 216 the watch: a bank of scopes
  { const k = new Kit(); k.box(3.5, 1.3, .9, n_, 0, .65, -3.9).box(3.7, .1, 1.1, w_, 0, 1.32, -3.85).box(3.5, 2, .5, k_, 0, 2.36, -4.1).box(3.7, .12, .66, w_, 0, 3.4, -4.1).box(1, .9, .05, v_, -1.1, .65, -3.43).box(1, .9, .05, hz_, 1.1, .65, -3.43).box(1, .9, .05, dt_, 0, .65, -3.43)
    const q = [[0, 2.3, .74], [-1.22, 2.76, .4], [1.22, 2.76, .4], [-1.22, 1.86, .4], [1.22, 1.86, .4]]; q.forEach(([x, y, a], i) => { k.tor(a + .05, .055, i ? w_ : r_, x, y, -3.82); const s = scope(a, heat[3]); s.position.set(x, y, -3.835); S3.add(s) }); for (let i = 0; i < 12; i++) k.cyl(.035, .035, .06, [w_, r_, w_][i % 3], -1.3 + i * .235, 1.4, -3.5); for (const x of [-1.6, 1.6]) k.bar([x, 3.4, -4.1], [x, 4.3, -4.1], .03, w_).add(new THREE.SphereGeometry(.1, 12, 8), hot_, x, 4.36, -4.1); S3.add(k.mesh(heat[3])) }

  // ------------------------------------------------------------ 288 the machine under the sheet
  const names = ['ShadowAD', 'SysBastion', 'Aegis Shield', 'AeroNexus', 'DarkIntel360', 'AppSiege']
  const face = canvasTex(1536, 1280, (g, w, h) => {
    g.fillStyle = '#eef3f9'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff3341'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .62, 0); g.lineTo(0, h * .42); g.fill()
    g.fillStyle = '#03070f'; g.font = '300px "Dela Gothic One"'; g.textBaseline = 'middle'; g.fillText('28', 50, 190); g.font = '104px "Bangers"'; g.fillText('SERVICES.', 600, 120); g.fillText('ONE LIST.', 600, 232)
    for (let i = 0; i < 28; i++) { const x = 60 + (i % 14) * 102, y = 372 + (i / 14 | 0) * 104; g.fillStyle = '#03070f'; g.fillRect(x, y, 84, 84); g.fillStyle = '#5aa2ff'; g.beginPath(); g.arc(x + 42, y + 42, 28, 0, 7); g.fill(); g.fillStyle = '#eef3f9'; g.beginPath(); g.arc(x + 33, y + 33, 9, 0, 7); g.fill() }
    g.fillStyle = '#03070f'; g.fillRect(0, 610, w, h - 610); g.fillStyle = '#eef3f9'; g.font = '84px "Bangers"'; g.fillText('6 PRODUCT SITES, ALL WIRED IN', 60, 682)
    names.forEach((n, i) => { const x = 60 + (i % 3) * 484, y = 760 + (i / 3 | 0) * 250; g.fillStyle = i % 2 ? '#5aa2ff' : '#eef3f9'; g.fillRect(x, y, 450, 216); g.fillStyle = '#03070f'; for (let k = 5; k > 0; k--) { g.fillStyle = k % 2 ? '#03070f' : '#eef3f9'; g.beginPath(); g.arc(x + 225, y + 74, k * 12, 0, 7); g.fill() } g.fillStyle = '#03070f'; g.font = '64px "Bangers"'; g.textAlign = 'center'; g.fillText(n, x + 225, y + 176); g.textAlign = 'left' })
  })
  { const k = new Kit(); k.box(2.7, 2.35, 1.1, n_, 0, 1.18, -3.65).box(2.9, .14, 1.3, r_, 0, .07, -3.65).box(2.8, .1, 1.2, w_, 0, 2.4, -3.65).cyl(.32, .4, .5, w_, -.7, 2.7, -3.7).cyl(.22, .22, .7, r_, .5, 2.75, -3.7, 0, .4).box(.06, 1.8, .8, v_, 1.37, 1.2, -3.65).box(.06, 1.8, .8, v_, -1.37, 1.2, -3.65); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .2; k.bar([a * 2.2, 2.4, -3.9], [a * 5, 3.4 + (i % 2) * .3, -4.4], .045, i % 2 ? b_ : w_).bar([a * 5, 3.4 + (i % 2) * .3, -4.4], [a * 11, .1, -6.4], .045, i % 2 ? b_ : w_) } S4.add(k.mesh(heat[4])); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.08), ink({ pat: 4, map: face, raw: 1 })); f.position.set(0, 1.24, -3.08); S4.add(f) }
  const NX = 26, NY = 34, sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, NX, NY), M({ side: 2, glsl: `L=max(L,.72); col=PW; float x=(vUv2.x-.5)*3.1, y=vUv2.y*5.2; float s=step(abs(x+y*.22-.25),.34); col=mix(col,RD,s); float m=length(vec2(x,y-1.62)); if(m<.62) col=mix(RD,mix(K,PW,step(.5,fract(m*4.03))),step(.13,m)); float fx=x*3.1+sin(y*1.7)*.25+vn(vec2(x*2.,y*.7))*.8; float f=abs(fract(fx)-.5)*2.; float hh=h11(floor(fx)); if(f<(.10+.16*hh)*smoothstep(2.25*(.5+hh),.0,y)) col=K; if(f<.16*smoothstep(2.4,3.6,y)) col=K; id=.42;` })); sheet.frustumCulled = false; S4.add(sheet)

  // ------------------------------------------------------------ real screens on gantries, and the bearing signs
  const stage = new THREE.Group(); D.add(stage); const screens = []; const gantry = (g, b, rr, h, path, tilt = .05) => { const q = new THREE.Group(); q.position.copy(pol(b, rr, .55 + h / 2)); q.rotation.set(tilt, -b * RAD, 0, 'YXZ'); g.add(q); const bd = board(path, h, { raw: 1, frame: '#eef3f9', pad: .03 }); q.add(bd); screens.push(bd); return q }
  const legs = new Kit(); const gant = (sb, off, rr, h, path) => { const b = sb + off, g = gantry(stage, b, rr, h, path), w = h * 1.6, at = (x, y, z) => { const q = V(x, y, -rr - z).applyAxisAngle(V(0, 1, 0), -b * RAD); return [q.x, q.y, q.z] }; for (const s of [-1, 1]) legs.bar(at(s * w * .34, 0, .3), at(s * w * .34, h + 1.1, .3), .07, r_).bar(at(s * w * .34, h, .3), at(s * w * .34, 0, 1.9), .05, w_).bar(at(s * w * .34, .4, .3), at(-s * w * .34, h * .9, .3), .04, w_); const l = at(0, .3, -.1); legs.box(w * .6, .14, .3, hz_, l[0], l[1], l[2], 0, -b * RAD); return g }
  const scA = gant(0, 33, 7, 2.9, 'digiinn360/st-00.webp'); const formB = board('digiinn360/st-08.webp', 2.9, { raw: 1, frame: '#eef3f9', pad: .03 }); scA.add(formB)
  gant(72, 44, 7, 2.8, 'digiinn360/st-01.webp'); gant(144, 36, 7, 2.9, 'digiinn360/st-03.webp'); gant(216, 41, 7, 2.9, 'digiinn360/st-04.webp'); gant(288, 38, 8, 2.8, 'digiinn360/st-06.webp'); stage.add(legs.mesh(heat[0]))
  const SG = [[0, 'SEE', S0, 2.35, .62, -3.9, .85], [72, 'TEST', S1, 0, 4.4, -4.15, 1.5], [144, 'PROTECT', S2, -2.15, 1.45, -4.0, 1.05], [216, 'WATCH', S3, 0, 4.25, -4.1, 1.5], [288, 'BUILD', S4, 0, 3.75, -4.7, 1.5]]
  const sg = SG.map(([n, t, g, x, y, z, h], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 2, h), ink({ pat: 4, raw: 1, map: sign(String(n).padStart(3, '0') + '°', t, i % 2 ? '#03070f' : '#eef3f9', i % 2 ? '#eef3f9' : '#03070f', '#ff3341') })); m.position.set(x, y, z); m.rotation.z = i % 2 ? -.06 : .07; g.add(m); return m })
  const talk = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .9), ink({ pat: 4, raw: 1, map: sign('360°', 'TALK', '#eef3f9', '#03070f', '#5aa2ff') })); talk.position.copy(sg[0].position); talk.rotation.z = -.05; S0.add(talk)

  // ------------------------------------------------------------ the risks: one-eyed red kites
  const wingG = side => { const s = new THREE.Shape(); s.moveTo(0, .42); s.lineTo(1.25, .1); s.lineTo(.98, -.08); s.lineTo(1.02, -.38); s.lineTo(.68, -.16); s.lineTo(.6, -.52); s.lineTo(.34, -.2); s.lineTo(.12, -.55); s.lineTo(0, -.3); const g = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.scale(side, 1, 1); if (side < 0) { const ix = g.attributes.position; for (let i = 0; i < ix.count; i += 3) for (const at of [g.attributes.position, g.attributes.normal]) { const a = [at.getX(i), at.getY(i), at.getZ(i)]; at.setXYZ(i, at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1)); at.setXYZ(i + 1, ...a) } } return g }
  const bodyG = (() => { const q = []; const push = (g, x, y, z, s = [1, 1, 1], rx = 0) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), V(...s))); q.push(g) }
    push(new THREE.OctahedronGeometry(1), 0, 0, -.1, [.2, .17, .72]); push(new THREE.ConeGeometry(.07, .9, 4), 0, .02, -.95, [1, 1, .5], -Math.PI / 2); push(new THREE.ConeGeometry(.09, .42, 3), 0, .2, -.15, [.3, 1, 1.6], -.5); for (const x of [-.1, 0, .1]) push(new THREE.ConeGeometry(.028, .13, 4), x, -.2, .47, [1, 1, 1], Math.PI); push(new THREE.BoxGeometry(.28, .05, .2), 0, -.13, .42); return mergeGeometries(q.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g })) })()
  const headG = new THREE.SphereGeometry(.22, 26, 18), wR = wingG(1), wL = wingG(-1)
  const beast = () => { const ht = { value: 0 }, g = new THREE.Group(), b = M({ heat: ht, side: 2, glsl: 'L=max(L,.60); col=mix(RD,BL,step(.5,uHeat)); if(abs(vL.x)<.02&&vL.z<.3) col=K;' }), wm = M({ heat: ht, side: 2, glsl: 'L=max(L,.60); col=mix(RD,BL,step(vUv2.x,uHeat*1.5-.02)); float s=length(vUv2-vec2(0.,.2)); col=mix(col,K,step(.68,fract(s*4.2/length(vec2(1.))))*step(.3,s)); ' }), h = M({ heat: ht, glsl: `L=max(L,.62); vec3 q=normalize(vL); float a=acos(clamp(q.z,-1.,1.)); vec3 HT=mix(RD,BL,step(.5,uHeat)); col=HT; if(a<1.02){ col=a<.24?PW:a<.5?K:a<.62?PW:a<.74?HT:PW; if(a<.24&&(q.x>-.02||uHeat>.5&&a>.12)) col=K; float lid=mix(.12+.62*abs(q.x),.16+.0*q.x,uHeat); if(q.y>lid||q.y<-mix(.75,.34,uHeat)){ col=K; if(q.y>lid+.09) col=HT; } } id=vId+step(a,1.02)*.05;` })
    const hd = new THREE.Mesh(headG, h), r1 = new THREE.Mesh(wR, wm), l1 = new THREE.Mesh(wL, wm); hd.position.set(0, .02, .42); r1.position.x = .1; l1.position.x = -.1; g.add(new THREE.Mesh(bodyG, b), hd, r1, l1); scene.add(g)
    g.flap = (a, fold = 0) => { r1.rotation.set(0, -fold * 1.1, a); l1.rotation.set(0, fold * 1.1, -a) }; g.heat = ht; g.wing = wm; return g }
  const A = beast(), Bs = [beast(), beast(), beast()], C = beast(); const all = [A, ...Bs, C]
  // the far flock
  const FL = []; for (let i = 0; i < 46; i++) { const p = pol(r() * 360, 45 + r() * 90, 14 + r() * 40); FL.push({ p: [p.x, p.y, p.z], s: [3, 3, 3], r: [r() * .6 - .3, r() * 6.3, r() * .8 - .4], c: '#ffffff' }) }
  const flock = new THREE.Group(), kite = new THREE.BufferGeometry(); kite.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .8, 1.5, .5, -.5, 0, 0, -.2, 0, 0, .8, 0, 0, -.2, -1.5, .5, -.5], 3)); kite.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); kite.computeVertexNormals(); flock.add(instances(kite, M({ side: 2, glsl: 'float a=atan(vW.x,-vW.z)/6.28318; col=mix(RD,BL,step(fract(a+1.),uCool*1.2)); L=1.6;' }), FL)); scene.add(flock)

  // ------------------------------------------------------------ lettering
  const RED = { fill: '#ff3341', fill2: '#ff3341', line: '#03070f', out: '#eef3f9' }, BLUE = { ...RED, fill: '#5aa2ff', fill2: '#eef3f9' }, PAP = { ...RED, fill: '#eef3f9', fill2: '#ff3341' }
  const stk = (g, tx, h, o, x, y, z) => { const s = sticker(sfxTex(tx, { font: 'Dela Gothic One', size: 220, ...o }), h, { side: 2 }); s.position.set(x, y, z); g.add(s); return s }
  const s1 = stk(S0, 'KRRRANK', .5, PAP, .05, 2.3, -3.4), s2 = stk(S1, 'SKREEE', 1.1, RED, 1.25, 2.8, -3.5), s3 = stk(S1, 'KLANG', 1.0, BLUE, .1, 2.75, -3.8), s4 = stk(S2, 'KA-CHUNK', .5, PAP, 0, 1.62, -2.75), s5 = stk(S2, 'BOING', 1.5, BLUE, -1.2, 5.7, -7.4), s6 = stk(S3, 'GOTCHA', .34, BLUE, .1, 2.2, -3.3), s7 = stk(S4, 'FWUMP', .7, PAP, -.2, 2.5, -2.9), s8 = stk(S0, 'BRRRING', .4, RED, -.75, 1.72, -2.55)

  const sfx = [s1, s2, s3, s4, s5, s6, s7, s8]

  // ------------------------------------------------------------ the body. [u, stand bearing, stand radius, eye height, look bearing, pitch, roll, fov]
  const path = track([
    [0, 0, .75, .95, 0, -.9, .12, 74], [.028, 0, .78, .8, 0, -1.0, .08, 74], [.06, 0, 1.2, 1.72, 2, .13, -.02, 72], [.08, 0, 1.3, 1.64, 1, -.12, 0, 68], [.115, 0, 1.34, 1.62, -2, -.02, .04, 72], [.14, 0, 1.28, 1.68, 0, .12, 0, 72],
    [.172, 14, 1.3, 1.68, 27, .34, -.09, 72], [.205, 20, 1.35, 1.68, 31, .3, -.02, 66], [.23, 64, 1.35, 1.7, 73, .02, -.06, 72], [.247, 71, 1.35, 1.55, 72, .08, 0, 78], [.264, 72, 1.0, .82, 75, .62, -.26, 94], [.274, 72, .95, .8, 82, .9, -.36, 96], [.288, 72, 1.5, 1.25, 70, .08, .12, 82],
    [.297, 72, 2.35, 1.5, 70, .0, .1, 78], [.306, 72, 2.7, 1.5, 71, -.02, .05, 76], [.32, 72, 3.42, 1.56, 72, .03, -.02, 74], [.338, 73, 2.9, 1.66, 82, .05, .02, 72], [.358, 92, 2.1, 1.6, 98, -.42, .1, 78], [.374, 106, 1.95, 2.5, 108, -.62, -.06, 86], [.39, 118, 1.9, 1.3, 124, -.2, .05, 76],
    [.41, 143, 1.9, 1.7, 144, .03, 0, 70], [.427, 144, 2.2, 1.78, 144, .02, -.03, 72], [.436, 144, 1.75, 1.7, 144, .0, 0, 74], [.449, 144, 1.12, 1.36, 144, -.3, .07, 82], [.472, 144, 1.1, 1.68, 146, .46, -.04, 84], [.505, 146, 1.2, 1.7, 150, .44, .04, 80], [.53, 176, 1.3, 1.66, 182, .1, -.09, 70], [.553, 206, 1.4, 1.66, 213, .08, -.02, 70],
    [.572, 215, 1.6, 1.6, 226, .1, -.13, 74], [.588, 215, 1.85, 1.5, 205, .0, .16, 78], [.603, 216, 2.1, 1.62, 215, .08, -.04, 74], [.63, 216, 1.7, 1.64, 216, .02, .03, 62], [.655, 216, 1.5, 1.66, 217, .1, 0, 64], [.675, 220, 1.3, 1.7, 232, .3, .08, 72], [.70, 250, 1.4, 1.95, 258, -.02, -.1, 76],
    [.725, 284, 1.7, 1.6, 287, -.02, 0, 72], [.742, 288, 2.2, 1.5, 288, -.16, 0, 70], [.768, 288, 1.3, 1.62, 284, .1, .2, 84], [.79, 288, 1.3, 1.68, 288, -.06, 0, 72], [.832, 289, 1.2, 1.68, 289, -.1, 0, 68], [.86, 326, 1.35, 1.68, 332, .1, -.09, 70],
    [.888, 350, 1.32, 1.64, 345, -.16, .04, 66], [.912, 354, 1.4, 1.6, 344, -.2, .02, 64], [.945, 360, 1.1, 1.72, 357, .1, .03, 68], [.97, 360, .95, 1.75, 364, .17, .01, 68], [1, 360, .9, 1.76, 365, .17, 0, 66]])
  const swp = track([[0, -46], [.15, -42], [.235, -20], [.33, 14], [.358, 66], [.374, 106], [.39, 146], [.45, 236], [.55, 330], [.685, 560], [.70, 610], [.72, 662], [.86, 800], [1, 900]])
  const lift = track([[.44, 0, 0, 0], [.46, -1, .03, 0], [.52, 15, -.02, .02], [.56, 17, 0, 0], [1, 17, 0, 0]]), tilt = track([[0, .05, 0], [.04, 0, 0], [.24, 0, 0], [.266, -.06, .15], [.295, .03, -.04], [.32, 0, 0], [.362, 0, .05], [.39, .07, -.05], [.42, 0, 0], [.448, -.05, 0], [.48, 0, 0], [.575, 0, -.08], [.59, 0, .1], [.62, 0, 0], [.69, 0, .05], [.705, .05, -.05], [.75, 0, 0], [.77, .06, 0], [.80, 0, 0], [1, 0, 0]])
  const rest = [.32, -.33, -.52, .4, .25, -.9, ...P.relax]
  const hr = track([[0, .24, -.12, -.56, .35, .05, -.1, ...P.open], [.03, .22, -.1, -.54, .3, .05, -.1, ...P.open], [.06, .34, -.28, -.54, .5, .2, -.6, ...P.relax], [.075, .2, -.2, -.6, .35, 0, 0, ...P.reach], [.082, .2, -.2, -.6, .35, 0, 0, ...P.grip], [.142, .2, -.2, -.6, .35, 0, 0, ...P.grip], [.155, .3, -.26, -.55, .4, .1, -.5, ...P.relax],
    [.176, .17, -.13, -.66, .42, .16, -.9, ...P.point], [.21, .16, -.11, -.7, .48, .16, -.9, ...P.point], [.232, .3, -.24, -.55, .5, .2, -.6, ...P.reach], [.25, .26, -.02, -.5, 1.2, .1, .2, ...P.open], [.272, .22, .03, -.46, 1.3, .1, .5, ...P.open], [.29, .2, -.1, -.6, 1.2, 0, 0, ...P.open], [.32, .16, -.08, -.6, 1.3, 0, .05, ...P.open], [.334, .3, -.2, -.6, .9, .1, -.2, ...P.open],
    [.355, .34, -.24, -.54, .5, .2, -.6, ...P.fist], [.374, .4, .02, -.6, .8, .2, -.7, ...P.open], [.392, .34, -.2, -.56, .5, .2, -.5, ...P.open], [.408, .16, -.1, -.6, .6, 0, 0, ...P.reach], [.418, .16, .0, -.6, .75, 0, 0, ...P.grip], [.44, .16, .0, -.6, .75, 0, 0, ...P.grip], [.455, .16, -.2, -.5, .3, 0, 0, ...P.grip], [.468, .34, -.14, -.6, .8, .1, -.2, ...P.open], [.51, .32, -.2, -.6, .7, .1, -.3, ...P.open], [.53, ...rest],
    [.558, .28, -.14, -.6, .9, .1, -.2, ...P.open], [.572, .3, -.02, -.72, 1.0, .1, -.3, ...P.reach], [.578, .26, -.02, -.74, .9, .2, -.5, ...P.fist], [.592, .24, -.12, -.6, .9, .1, -.2, ...P.open], [.602, .12, -.02, -.72, .95, .0, -.2, ...P.reach], [.609, .1, -.08, -.6, .55, .05, -.9, ...P.grip], [.64, .08, -.13, -.55, .5, .05, -1.0, ...P.grip], [.658, .1, -.1, -.56, .2, .05, -2.6, ...P.open], [.68, .2, -.04, -.6, .4, .1, -2.4, ...P.open], [.70, .34, -.16, -.56, .6, .2, -.6, ...P.fist],
    [.725, .2, -.2, -.6, .4, 0, 0, ...P.reach], [.738, .2, -.2, -.6, .4, 0, 0, ...P.grip], [.772, .32, .02, -.5, .9, .1, -.3, ...P.fist], [.785, .34, -.2, -.55, .6, .1, -.5, ...P.open], [.806, .16, -.06, -.7, .3, .08, -.4, ...P.point], [.84, .2, -.07, -.7, .3, .1, -.4, ...P.point], [.86, ...rest], [.90, .32, -.26, -.54, .5, .2, -.6, ...P.relax], [.94, .3, -.2, -.56, .6, .15, -.5, ...P.relax], [.965, .27, -.13, -.6, 1.2, .1, -.1, ...P.open], [1, .36, -.24, -.58, .9, .1, -.4, ...P.relax]])
  const hl = track([[0, .24, -.12, -.56, .35, .05, -.1, ...P.open], [.03, .22, -.1, -.54, .3, .05, -.1, ...P.open], [.06, .32, -.26, -.56, .5, .2, -.6, ...P.relax], [.075, .2, -.2, -.6, .3, 0, 0, ...P.reach], [.082, .2, -.2, -.6, .3, 0, 0, ...P.grip], [.142, .2, -.2, -.6, .3, 0, 0, ...P.grip], [.16, ...rest], [.21, ...rest],
    [.232, .3, -.24, -.55, .5, .2, -.6, ...P.reach], [.25, .24, -.05, -.5, 1.2, .1, .2, ...P.open], [.272, .2, .06, -.44, 1.35, .1, .4, ...P.open], [.29, .2, -.1, -.6, 1.2, 0, 0, ...P.open], [.32, .16, -.08, -.6, 1.3, 0, .05, ...P.open], [.334, .32, -.18, -.6, .9, .1, -.2, ...P.open], [.355, .36, -.2, -.54, .5, .2, -.6, ...P.fist], [.374, .38, .06, -.6, .8, .2, -.7, ...P.open], [.392, .3, -.16, -.56, .4, .2, -.4, ...P.open],
    [.408, .16, -.1, -.6, .6, 0, 0, ...P.reach], [.418, .16, .0, -.6, .75, 0, 0, ...P.grip], [.44, .16, .0, -.6, .75, 0, 0, ...P.grip], [.455, .16, -.2, -.5, .3, 0, 0, ...P.grip], [.468, .3, -.08, -.6, .9, .1, -.2, ...P.open], [.51, .34, -.2, -.6, .7, .1, -.3, ...P.open], [.53, ...rest], [.558, .28, -.16, -.6, .9, .1, -.2, ...P.open], [.585, .16, -.08, -.72, 1.0, .1, -.1, ...P.reach], [.592, .16, -.06, -.72, .9, .1, -.3, ...P.fist], [.609, .26, -.22, -.6, .8, .1, -.4, ...P.open], [.64, .2, -.23, -.56, .5, -.1, -.5, ...P.reach], [.66, .28, -.24, -.56, .5, .1, -.6, ...P.relax], [.70, .34, -.12, -.56, .6, .2, -.6, ...P.fist],
    [.725, .2, -.2, -.6, .4, 0, 0, ...P.reach], [.738, .2, -.2, -.6, .4, 0, 0, ...P.grip], [.772, .28, -.02, -.5, .9, .1, -.3, ...P.fist], [.79, ...rest], [.86, ...rest], [.888, .2, -.22, -.6, .3, 0, 0, ...P.reach], [.905, .2, -.22, -.6, .3, 0, 0, ...P.grip], [.93, .27, -.09, -.56, .6, .1, -.9, ...P.grip], [1, .35, -.1, -.58, .65, .1, -1.0, ...P.grip]])

  // the creatures' flight plans, in deck space
  const S = (g, x, y, z) => V(x, y, z).applyAxisAngle(V(0, 1, 0), g.rotation.y)
  const a1 = track([[.12, 40, 60, 32], [.165, 27, 15, 9], [.205, 30, 8.4, 5.3], [.22, 52, 11, 6], [.234, 74, 13, 2.2]]), a2 = track([[.236, .1, 1.8, -8], [.249, 0, 1.74, -5.2], [.257, 0, 1.76, -3.9], [.265, .15, 1.75, -2.4], [.274, .35, 2.0, -1.15], [.284, .9, 3.2, 2.2], [.30, 3, 8, 14]])
  const posA = u => u < .234 ? (k => pol(k[0], k[1], k[2]))(a1(u)) : u < .31 ? S(S1, ...a2(u)) : V(0, -200, 0)
  const hitU = [.482, .492, .502], hitB = [126, 164, 146], hitY = [6.4, 6.0, 8.4]
  const posB = (i, u) => { const h = pol(hitB[i], Math.sqrt(10.6 ** 2 - hitY[i] ** 2), hitY[i]), o = h.clone().normalize(); if (u < hitU[i]) { const k = (hitU[i] - u) / .035; return h.addScaledVector(o, k * 34) } const k = (u - hitU[i]) / .05; return h.addScaledVector(o, k * 9).add(V(0, k * 2 - k * k * 4, 0)) }
  const c1 = track([[.556, 0, 2.3, -3.75], [.565, .15, 2.0, -3.3], [.576, .62, 1.72, -2.65], [.582, .2, 2.05, -2.8], [.590, -.5, 1.62, -2.7], [.598, -.1, 1.85, -2.9], [.609, .1, 1.6, -2.62]])
  const glide = (i, u, t) => { const k = (u - .86) / .14; return pol(357 + [16, 22, -24, 29, 9][i] + k * 8, [8.5, 11, 13, 14, 17][i], [5.0, 7.6, 7.4, 5.4, 10.4][i] + Math.sin(t * .7 + i * 1.7) * .25) }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v1 = V(), v2 = V(), G1 = V(0, -.03, -.098), G2 = V(0, -.022, -.11)
  const grab = (h, on, grp, x, y, z, g) => { if (on <= .001) return; v1.set(x, y, z); grp.localToWorld(v1); cam.worldToLocal(v1); v2.copy(g).applyQuaternion(h.quaternion); v1.sub(v2); h.position.lerp(v1, on); h.updateMatrixWorld(true) }
  const win = (a, b, c, d, u) => ss(a, b, u) * (1 - ss(c, d, u))
  const place = (g, p, to, s, roll = 0) => { g.position.copy(p); g.up.set(0, 1, 0); if (to.distanceToSquared(p) > 1e-9) g.lookAt(to); g.rotateZ(roll); g.scale.setScalar(s) }
  const clothP = sheet.geometry.attributes.position; const hem = V(); let clothU = -1, U = 0, TK = 0
  const cloth = (u, tick) => { // hem in the fists, the rest follows late
    const q = clamp((u - .744) / .046), key = u < .744 ? 0 : q + tick * 10; if (key === clothU) return; clothU = key; let n = 0
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, n++) {
      const x = i / NX - .5, v = 1 - j / NY, len = v * 5.2; let y, z; const front = -2.98, top = 2.62 // v 0 = hem
      if (len < 2.25) { y = .32 + len; z = front + .1 * (1 - len / 2.25) + Math.sin(x * 34) * .035 * (1 - len / 2.4) } else if (len < 3.6) { y = top + Math.sin((len - 2.25) * 6 + x * 9) * .05 + .16 * Math.exp(-(((x * 3 + .7) * 2) ** 2)) + .12 * Math.exp(-(((x * 3 - .5) * 2) ** 2)); z = front - (len - 2.25) } else { y = top - (len - 3.6); z = -4.34 + Math.sin(x * 30) * .04 }
      let X = x * 3.1; const over = Math.max(0, Math.abs(X) - 1.4); y -= over * 1.6; X -= Math.sign(X) * over * .6
      if (q > 0) { const kk = clamp(q * 1.7 - v * .7), k = ss(0, .55, kk), an = mix(.35, 2.75, ss(0, 1, kk)), sl = (v - .17) * 3.4, go = ss(.72, 1, q); const fx = X * (1 - .2 * kk) + hem.x + go * 1.2, fy = hem.y + Math.sin(an) * sl + Math.sin(v * 6 - q * 9 + tick * .4) * .28 * v + go * 2.4, fz = hem.z - Math.cos(an) * sl + Math.sin(v * 7 + x * 5 + tick * .5) * .18 + go * 1.6; X = mix(X, fx, k); y = mix(y, fy, k); z = mix(z, fz, k) }
      clothP.setXYZ(n, X, y, z)
    } clothP.needsUpdate = true; sheet.geometry.computeVertexNormals() }

  const w = {
    scene, cam, hands: [R, L], rig: {}, fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 },
    style: styleMaterial({ defs: `uniform float uCool; ${INKS}`, sky: SKY, world: WORLD, post: POST, line: 'vec3 lineCol(float d){return K;}', lineW: 1.1, plates: .45, focus: [.933, .953, .976], uniforms: { uCool } }),
    cap: { bg: '#eef3f9', fg: '#03070f', line: '#03070f', drop: '#ff3341' },
    captions: [
      [.03, .125, 'tl', 'DigiInn360. A security company in Islamabad. I designed and built its site.'],
      [.145, .225, 'tr', 'Bearing 000. See. There is one.'],
      [.285, .37, 'tl', 'Bearing 072. Test. Find the gap. Then shut it.'],
      [.4, .5, 'tr', '144. Protect. Shields up.'],
      [.545, .67, 'tl', '216. Watch. Every risk starts red. Once it is dealt with, it cools to blue.'],
      [.7, .755, 'tr', '288. Build. What is under here?'],
      [.79, .865, 'tl', '28 services in one list. 6 product sites linked.'],
      [.89, .985, 'br', '360. Talk. One scroll, one full turn, and the phone is for you.'],
    ],
    update(u, t, tick, rig) {
      U = u; uTime.value = t; const k = path(u).slice(), a = tilt(u), l = lift(u)
      if (cam.aspect < 1) k[1] -= .28 * win(.066, .08, .145, .16, u) + .3 * win(.728, .74, .75, .765, u) + 1.6 * win(.776, .795, .84, .865, u)
      const idle = Math.sin(t * .5) * .006; D.position.y = l[0]; D.rotation.set(a[0] + l[1] + idle, 0, a[1] + l[2] + Math.sin(t * .37) * .006); D.updateMatrixWorld(true)
      const hop = u; v1.copy(pol(k[0], k[1], k[2])); D.localToWorld(v1); cam.position.copy(v1); e4.set(k[4] + Math.sin(t * .8) * .004, -k[3] * RAD, k[5], 'YXZ'); q4.setFromEuler(e4); cam.quaternion.copy(D.quaternion).multiply(q4); cam.rotation.order = 'YXZ'; cam.fov = k[6]
      cam.updateMatrixWorld(true); uLamp.value.copy(pol(k[3] - 62, 3.2, k[2] + 3.6)).applyMatrix4(D.matrixWorld)
      const wk = win(.29, .30, .312, .322, u) + win(.338, .345, .362, .368, u) * .8 + win(.515, .53, .545, .56, u) * .8 + win(.84, .85, .87, .885, u) * .8
      rig.step = Math.min(1, wk); rig.stride = (k[3] / 72) * 3.2 + k[1] * 1.4; rig.wind = .25 + .5 * win(.45, .48, .52, .58, u); rig.engine = win(.45, .46, .5, .53, u) * .8 + win(.08, .09, .13, .145, u) * .3
      sfx.forEach(q => { q.base = cam.aspect < 1 ? .68 : 1 }); const kr = hr(u).slice(), kl = hl(u).slice(); for (const [h, s] of [[kr, 0], [kl, 2]]) { h[1] += Math.sin(t * 1.1 + s) * .004; for (let i = 6; i < 10; i++) h[i] += Math.sin(t * 1.3 + i + s) * .015 } w.kR = kr; w.kL = kl
      // heat
      uCool.value = clamp(ss(.31, .33, u) * .2 + ss(.47, .53, u) * .22 + ss(.615, .655, u) * .2 + ss(.76, .82, u) * .18 + ss(.88, .945, u) * .2)
      heat[0].value = ss(.93, .955, u); heat[1].value = ss(.312, .325, u); heat[2].value = ss(.446, .452, u); heat[3].value = ss(.625, .65, u); heat[4].value = ss(.762, .772, u)
      uSweep.value = swp(u)[0] * RAD; arm.rotation.y = -uSweep.value; flock.rotation.y = -t * .02
      // machines
      stage.position.y = -5.2 * Math.pow(ss(.935, .985, u), 1.2); stage.visible = u < .985; S1.position.y = stage.position.y; S1.visible = stage.visible
      const cr = clamp((u - .083) / .057), turns = (cr * cr * (3 - 2 * cr)) * Math.PI * 6; crank.rotation.x = -turns * (u < .5 ? 1 : 1); w.cr = turns
      dish.rotation.x = mix(mix(1.1, -.18, ss(.083, .145, u)), -.95, ss(.5, .6, u)) + Math.sin(turns * 1) * .015 * win(.083, .09, .13, .14, u)
      const dr = mix(-1.8, 0, ss(.294, .319, u)); door.rotation.y = dr + (u > .319 ? Math.sin((u - .319) * 900) * .03 * Math.exp(-(u - .319) * 260) : 0)
      const lv = mix(-.32, 1.42, Math.pow(clamp((u - .426) / .02), 1.5)); lever.rotation.x = lv
      uUp.value = 1.02 * ss(.45, .478, u) * (1 - .0 * u); let hk = 0; for (let i = 0; i < 3; i++) { const q = (u - hitU[i]) / .03; if (q > 0 && (q < 1 || !hk)) { hk = Math.min(1, q); uHit.value.copy(posB(i, hitU[i])) } } uHitK.value = hk; dome.visible = u > .448 && u < .7; if (u > .6) uUp.value = 1.02 * (1 - ss(.62, .695, u))
      const late = u > .5; screens[0].visible = !late; formB.visible = late; sg[0].visible = !late; talk.visible = late
      set0.visible = u < .912; set1.visible = u >= .912; phone.rotation.z = win(.875, .885, .905, .912, u) * Math.sin(tick * 2.4) * .06; set0.position.y = .215 + win(.875, .885, .905, .912, u) * Math.abs(Math.sin(tick * 1.9)) * .02
      sheet.visible = u < .792; TK = tick; if (sheet.visible && u < .744) cloth(u, tick)
      // risks
      const fl = i => Math.sin(tick * .9 + i * 2) * .5
      { const p = posA(u), n = posA(u + .002); if (u < .2 && u > .16) n.copy(cam.position); else if (u < .234) n.lerp(cam.position, .6); const late = u > .84; A.visible = (u > .12 && u < .302) || late; if (late) { place(A, glide(0, u, t), glide(0, u + .01, t), 1.5, .6); A.flap(Math.sin(t * 2) * .22 + .1); A.heat.value = 1 } else { place(A, D.localToWorld(p), u < .234 ? n : D.localToWorld(n), mix(1.7, 1.05, ss(.21, .234, u)), u > .25 ? (u - .25) * 9 : Math.sin(tick * .4) * .15); const fo = win(.24, .249, .262, .27, u); if (u < .23) A.rotateX(.6); A.flap(fl(0) * (1 - fo) + fo * .15, fo * .9); A.heat.value = 0 } }
      Bs.forEach((b, i) => { const late = u > .84; b.visible = (u > .445 && u < .56) || late; if (late) { place(b, glide(i + 1, u, t), glide(i + 1, u + .01, t), 1.5, .6); b.flap(Math.sin(t * 2 + i) * .22 + .1); b.heat.value = 1; return } const p = D.localToWorld(posB(i, u)); const hit = u > hitU[i]; place(b, p, hit ? v2.copy(cam.position) : v2.set(0, 2 + D.position.y, 0), 1.7, hit ? (u - hitU[i]) * 60 * (i % 2 ? 1 : -1) : 0); b.flap(hit ? .7 : fl(i), hit ? 0 : .35); b.rotateX(hit ? .9 : .55); b.scale.setScalar(2.9); b.heat.value = ss(hitU[i], hitU[i] + .012, u) })
      const hu = ss(.62, .645, u); C.heat.value = u > .84 ? 1 : hu; C.visible = (u > .556 && u < .705) || u > .84; C.flap(u > .84 ? Math.sin(t * 2 + 4) * .22 : mix(Math.sin(tick * 1.9) * .8, Math.sin(t * 2.2) * .28 + .3, hu), u > .606 && u < .66 ? mix(.75, .35, hu) : 0)
      // print
      s1.pop(u, .09, .1, .14, tick, .1); s2.pop(u, .246, .252, .285, tick, -.14); s3.pop(u, .318, .323, .35, tick, .1); s4.pop(u, .446, .451, .475, tick, .1); s5.pop(u, .483, .489, .525, tick, -.12); s6.pop(u, .609, .614, .65, tick, .1); s7.pop(u, .764, .77, .79, tick, -.12); s8.pop(u, .872, .878, .912, tick, .14)
      const f = w.fx; f.speed = win(.155, .165, .172, .18, u) * .5 + win(.255, .262, .275, .285, u) * .6 + win(.525, .535, .545, .553, u) * .4 + win(.845, .855, .865, .88, u) * .4
      f.lines = win(.246, .256, .276, .288, u) * .85 + win(.443, .449, .46, .468, u) * .7 + win(.604, .611, .62, .634, u) * .5; f.focus = [.5, .52]
      const sp = Math.max(win(.248, .254, .262, .268, u), win(.606, .611, .628, .636, u)), c = u > .5; f.split = sp; f.ang = c ? -.38 : .42; f.sz = c ? [2.0, 1.04, 1.7] : [1.8, 1.02, 1.8]; f.so = c ? [-.06, .06, 0, 0, .06, .0] : [.02, .02, 0, 0, .0, -.06]; f.skew = Math.sin(u * 11) * 24
    },
    // last word before the plate is pulled: hands go exactly where the thing is
    rope() {
      const u = U
      const cy = 1.4 + Math.cos(-w.cr) * .16, cz = -1.98 + Math.sin(-w.cr) * .16; grab(R, win(.074, .082, .141, .149, u), S0, .2, cy, cz, G1); grab(L, win(.074, .082, .141, .149, u), S0, -.26, 1.3, -1.96, G1)
      { const o = win(.301, .308, .322, .331, u); door.updateMatrixWorld(true); grab(R, o, door, .95, -.16, .1, G2); grab(L, o, door, .48, -.2, .1, G2) }
      { const o = win(.41, .42, .454, .464, u); lever.updateMatrixWorld(true); grab(R, o, lever, .13, .92, 0, G1); grab(L, o, lever, -.13, .92, 0, G1) }
      { const o = win(.728, .738, .744, .7441, u); const n = (NY - 6) * (NX + 1), ix = n + Math.round(NX * .57), il = n + Math.round(NX * .43); grab(R, o, S4, clothP.getX(ix), clothP.getY(ix) + .05, clothP.getZ(ix), G1); grab(L, o, S4, clothP.getX(il), clothP.getY(il) + .05, clothP.getZ(il), G1) }
      if (sheet.visible && u >= .744) { hem.set(0, 0, 0).add(R.localToWorld(v1.copy(G1))).add(L.localToWorld(v2.copy(G1))).multiplyScalar(.5); S4.worldToLocal(hem); hem.z -= .1; cloth(u, TK) }
      grab(L, win(.89, .902, .911, .925, u), S0, -.6, 1.22, -2.22, G1)
      if (u > .84) { const p = glide(4, u, performance.now() / 1000); place(C, p.add(v2.set(0, D.position.y, 0)), glide(4, u + .01, 0).add(v2.set(0, D.position.y, 0)), 1.5, .6); for (const [i, b] of [A, ...Bs].entries()) { b.position.y += D.position.y; void i } }
      else if (C.visible) { const p = S(S3, ...c1(u)), h = ss(.602, .609, u), o = ss(.657, .69, u); D.localToWorld(p); v1.set(0, -.03, -.13); R.localToWorld(v1); p.lerp(v1, h); if (o > 0) p.lerp(D.localToWorld(S(S3, 1.2, 5.5, -6)), o); place(C, p, o > .05 ? D.localToWorld(S(S3, 3, 9, -14)) : cam.position, mix(mix(.2, .36, ss(.556, .572, u)), .3, h), Math.sin(performance.now() / 90) * .16 * h * (1 - ss(.62, .645, u))); if (h > .9 && o < .1) C.rotateX(-.38 * ss(.62, .65, u)) }
      scene.updateMatrixWorld()
    },
    events: [[.012, .5, 'land'], [.1, .15, 'line'], [.17, .2, 'whiff'], [.25, .35, 'loom'], [.268, .5, 'pass'], [.319, .55, 'land'], [.364, .3, 'jump'], [.387, .5, 'land'], [.447, .8, 'smash'], [.482, .35, 'snap'], [.492, .35, 'snap'], [.502, .4, 'snap'], [.578, .2, 'whiff'], [.592, .2, 'whiff'], [.609, .7, 'punch'], [.692, .3, 'jump'], [.704, .35, 'land'], [.752, .3, 'dash'], [.768, .3, 'pass'], [.912, .15, 'line']],
  }
  return w
}
