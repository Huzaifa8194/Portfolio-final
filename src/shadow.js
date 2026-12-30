// ShadowAD. Two inks and one spot colour. Nothing here is drawn with a line: the lamp in your left hand does the drawing.
import * as THREE from 'three'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, add, instances, rng, hand, P, sfxTex, sticker, canvasTex, board, tube, ss, mix, clamp } from './kit.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const BK = '#0b0b0e', WH = '#f4f4f5', AM = '#f5a524', NA = 6, NH = 7, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), V4 = () => new THREE.Vector4(0, -99, 0, 0)

// ---------------------------------------------------------------- the lights (shared by every material)
const DEFS = /* glsl */`
uniform vec3 uLan,uBo,uBd,uDo,uAb[${NA}]; uniform float uLanR,uBk,uDk,uHs; uniform vec4 uAg[${NA}],uHa[${NH}],uHb[${NH}];
float vn(vec2 p); float h21(vec2 p); vec2 h22(vec2 p);
float rk(vec2 p){ float a=vn(p*.9+3.); return abs(a-.5)*1.5+vn(p*vec2(2.3,3.7)+9.)*.42; }
float sph(vec3 a,vec3 b,vec3 c,float r){ vec3 d=b-a; float t=clamp(dot(c-a,d)/dot(d,d),0.,1.); return smoothstep(r*.94,r*1.06,length(a+d*t-c)); }
float cap(vec3 p,vec3 q,vec3 a,vec3 b,float r){ // how near the ray to the lamp passes to a finger
  vec3 d1=q-p,d2=b-a,w=p-a; float A=dot(d1,d1),E=max(dot(d2,d2),1e-6),F=dot(d2,w),B=dot(d1,d2),C=dot(d1,w),D=max(A*E-B*B,1e-7);
  float s=clamp((B*F-C*E)/D,0.,1.),t=clamp((B*s+F)/E,0.,1.); s=clamp((B*t-C)/A,0.,1.); return smoothstep(r*.9,r*1.1,length(p+d1*s-a-d2*t)); }
float brush(vec3 q,vec3 n){ // dry strokes that point away from the lamp
  vec3 a=abs(n); vec2 v=a.y>max(a.x,a.z)?q.xz:(a.x>a.z?q.zy:q.xy); float l=length(v); vec2 u=v/max(l,.001); return vn(u*11.+l*.05)*.55+vn(u*29.+vec2(l*.16,3.))*.45; }
void light(vec3 P,vec3 N,float grit,out float L,out vec3 C){
  float best=-1.; grit*=smoothstep(.4,.05,max(fwidth(P.x),fwidth(P.z))); C=vec3(.957,.957,.96);
  { vec3 v=uLan-P; float d=length(v),x=d/max(uLanR,.01); if(x<1.){ float n=dot(N,v/d); float s=1.;
      if(n>0.){ for(int i=0;i<${NA};i++) s*=sph(P,uLan,uAb[i],.2); if(uHs>.5) for(int i=0;i<${NH};i++) s*=cap(P,uLan,uHa[i].xyz,uHb[i].xyz,uHa[i].w); }
      best=n*s*(1.35-1.35*x)-.27+(brush(-v,N)-.5)*.5*smoothstep(.1,.75,x)*grit*smoothstep(40.,8.,vZ); } }
  if(uBk>.0){ vec3 v=P-uBo; float t=dot(v,uBd),r=length(v-uBd*t); float s=1.-r/(t*uBk)+(vn(P.zy*2.3)-.5)*.3; s=min(s*2.,dot(N,-v/length(v))*1.2+.25); if(t>0.) best=max(best,s); }
  { float s=dot(N,normalize(vec3(-.35,.72,-.5)))-.87+(vn(P.xz*vec2(.5,.9)+P.y)-.5)*.42*grit; best=max(best,s*1.2); }
  for(int i=0;i<${NA};i++){ vec3 v=uAg[i].xyz-P; float d=length(v),x=d/uAg[i].w; if(x<1.){ float s=(dot(N,v/d)+.25)*(1.35-1.35*x)-.3+(brush(-v,N)-.5)*.4*grit; if(s>best||s>.12){best=max(best,s);C=vec3(.961,.647,.141);} } }
  if(uDk>.01){ vec3 v=uDo-P; float d=length(v); float n=dot(N,v/d),x=d/uDk,s=1.; if(x<1.&&n>0.){ for(int i=0;i<${NA};i++) s*=sph(P,uDo,uAb[i],.27); float k=(n*2.4+.1)*s*(1.35-1.35*x)-.3+(brush(-v,N)-.5)*.6*grit*smoothstep(60.,12.,vZ); if(k>best){best=k;C=vec3(.961,.647,.141);} } }
  L=clamp(.5+best/max(fwidth(best)*1.6,.004),0.,1.);
}
vec2 tri(vec2 p,float s){ p=vec2(p.x+p.y*.36,p.y*1.07-p.x*.2); vec2 i=floor(p),f=p-i; return h22(i*2.+step(f.x,f.y)+s)-.5; }
float crack(vec3 P,vec3 N){ if(vZ>16.) return 0.; vec3 a=abs(N); vec2 p=a.y>max(a.x,a.z)?P.xz*vec2(.8,1.2):(a.x>a.z?P.zy:P.xy)*vec2(1.3,.55); p+=vn(p*3.1)*.35; float q=vn(p*1.25+7.)-.5, k=abs(q)/clamp(length(vec2(dFdx(q),dFdy(q)))/max(length(vec2(length(dFdx(p)),length(dFdy(p)))),1e-5),.25,1.5),g=vn(p*2.3+31.); return step(k,.03*smoothstep(.32,.75,g)*smoothstep(16.,7.,vZ)); }
vec3 rough(vec3 N,vec3 P,float k){ vec3 a=abs(N); vec2 p; vec3 t,b; if(a.y>max(a.x,a.z)){p=P.xz;t=vec3(1,0,0);b=vec3(0,0,1);} else if(a.x>a.z){p=P.zy;t=vec3(0,0,1);b=vec3(0,1,0);} else {p=P.xy;t=vec3(1,0,0);b=vec3(0,1,0);}
  float e=.05,h=rk(p); k*=smoothstep(.36,.04,max(fwidth(P.x),fwidth(P.z)));k*=smoothstep(30.,5.,vZ); float q=k*smoothstep(60.,14.,vZ)*5.; vec2 pw=p+vec2(vn(p*.9),vn(p*.9+20.))*.8; vec2 w=tri(pw*vec2(1.1,1.5),3.)*1.15+tri(pw*vec2(3.1,4.3),9.)*.75*smoothstep(15.,5.,vZ); return normalize(N+(t*(h-rk(p+vec2(e,0.)))+b*(h-rk(p+vec2(0.,e))))/e*k*.7+(t*w.x+b*w.y)*q); }`

const STYLE = {
  lineW: 1.05, plates: 0, focus: [.957, .957, .96],
  defs: /* glsl */`uniform float uFlash,uBolt,uRain; const vec3 K=vec3(.043,.043,.055),W=vec3(.957,.957,.96),A=vec3(.961,.647,.141);
  const vec3 MOON=vec3(-.03,.27,-.962);
  float ridge(float a,float s){ return vn(vec2(a*3.+s,1.))*.16+abs(vn(vec2(a*9.+s,2.))-.5)*.09+vn(vec2(a*37.,s))*.018; }`,
  sky: /* glsl */`vec3 sky(vec3 d,vec2 p){
    float az=atan(d.x,-d.z), a=acos(clamp(dot(d,normalize(MOON)),-1.,1.)); vec2 m=(d.xy-MOON.xy);
    vec2 cu=vec2(az*2.2+uT*.006,d.y*9.); float cl=fbm(cu+vec2(cu.y*.25,7.));
    float w=vn(vec2(atan(m.y,m.x)*6.,3.))*.006; float mo=smoothstep(.3625,.36,a+w);
    float cr=step(.7,vn(m*13.+4.))*step(.42,vn(m*50.))+step(.76,vn(m*6.+40.)); vec3 c=mix(K,W,mo*(1.-clamp(cr,0.,1.)));
    float band=smoothstep(.09,.0,abs(d.y-.15-.05*sin(az*4.)))+smoothstep(.05,.0,abs(d.y-.33)); float cc=smoothstep(.56,.57,cl*(.55+.5*min(band,1.))); c=mix(c,K,cc*mo);
    float rim=smoothstep(.51,.52,fbm(cu*vec2(1.3,1.7)+vec2(3.,uT*.004)))*step(.62,vn(vec2(az*9.,d.y*150.)))*0.+step(.78+.5*smoothstep(.36,.85,a),vn(vec2(az*4.+d.y*3.,d.y*46.))); c=mix(c,W,rim*(1.-mo));
    float st=smoothstep(.30,.24,length(fract(vec2(az,d.y)*58.)-.5)+.12)*step(.984,h21(floor(vec2(az,d.y)*58.))); c=mix(c,W,st*(1.-mo));
    if(uBolt>0.){ float x=az+uBolt; float y=d.y; float j=(vn(vec2(y*13.,uBolt*9.))-.5)*.34+(vn(vec2(y*50.,5.))-.5)*.07; float b=smoothstep(1.,.6,abs(x-j)/(.004+.022*max(0.,y))); float x2=x-j-(.34-y)*.9; b=max(b,smoothstep(1.,.5,abs(x2+(vn(vec2(y*40.,8.))-.5)*.08)/.004)*step(y,.34)*step(.1,y)); c=mix(c,W,b*step(.02,y)); }
    for(int i=0;i<2;i++){ float s=i==0?3.:11.; float h=ridge(az,s)*(i==0?1.:.62)-(i==0?.0:.02); if(d.y<h){ float g=h-d.y; float f=vn(vec2(az*26.+d.y*40.,d.y*9.+s)); float lit=step(.60+g*3.6,f)*step(d.y,h-.002)*step(-.08,d.y); c=mix(K,W,lit); } }
    return c; }`,
  world: /* glsl */`vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){ if(L>1.5) return b; return mix(K,b,smoothstep(.47,.53,L)); }`,
  line: 'vec3 lineCol(float d){ return K; }',
  post: /* glsl */`vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){
    if(he>.5||raw>.5) return c;
    vec3 r=normalize(dir+vec3(.13,0.,.05)); float az=atan(r.x,-r.z), y=r.y/max(length(r.xz),.05); float k=0.;
    for(int i=0;i<3;i++){ float N=i==0?46.:(i==1?100.:190.); float x=az/6.2832*N, ci=floor(x); float rr=h11(ci+float(i)*77.); float v=y*(i==0?.75:1.4)+rr*9.+uTick*(.37+.21*rr); float cj=floor(v); float q=h21(vec2(ci,cj+float(i)*31.)); float f=fract(v);
      float w=(i==0?.075:.1)*smoothstep(0.,.75,f)*step(f,.9*(.3+q*.6)); k=max(k,step(1.-.3*uRain,h11(ci*3.1+cj*7.7+float(i)))*smoothstep(w+.04,w,abs(fract(x)-.5))*step(.001,w)); }
    float l=lum(c); vec3 ic=l>.5?K:W; c=mix(c,ic,k*step(.9,d)*(l>.5?step(d,9.)*step(.5,vn(p/(150.*S)+uTick)):1.));
    if(uFlash>.5){ float am=step(.35,c.r-c.b); c=mix(W+K-c,c,am); }
    return c; }`,
}

// value noise for the rock shapes
const hs = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
const n3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z); let s = 0; for (let i = 0; i < 8; i++) { const p = i & 1, q = i >> 1 & 1, r = i >> 2; s += hs(X + p, Y + q, Z + r) * (p ? a : 1 - a) * (q ? b : 1 - b) * (r ? c : 1 - c) } return s }
const crag = (x, y, z) => (n3(x * .5, y * .5, z * .5) - .5) * 1.1 + (Math.abs(n3(x * 1.3, y * 1.6, z * 1.3) - .5)) * .7 + (n3(x * 3.1, y * 3.1, z * 3.1) - .5) * .22
function sheet(nu, nv, f) { // a rock surface from any function of two numbers
  const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv))
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g
}
const poly = (pts, s) => { const x = s * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), f = x - i; return [mix(pts[i][0], pts[i + 1][0], f), mix(pts[i][1], pts[i + 1][1], f)] }
const gy = z => 10 + 3 * ss(-50, -74, z)               // height of the ridge path
const faceZ = (x, y) => -1.12 + crag(x, y, 0) * .42 * (.45 + .55 * ss(.8, 2.4, Math.abs(x))) // the cliff you climb

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 3000), r = rng(77); scene.add(cam)
  const U = { uLan: { value: V3() }, uLanR: { value: 0 }, uBo: { value: V3(-44, 23, -44) }, uBd: { value: V3(1, 0, 0) }, uBk: { value: 0 }, uDo: { value: V3(0, 14.6, -95.2) }, uDk: { value: 0 }, uHs: { value: 0 }, uAg: { value: Array.from({ length: NA }, V4) }, uAb: { value: Array.from({ length: NA }, () => V3(0, -99, 0)) }, uHa: { value: Array.from({ length: NH }, V4) }, uHb: { value: Array.from({ length: NH }, V4) } }
  const lit = (o = {}, bump = .16, extra = '') => ink({ color: WH, uniforms: U, defs: DEFS, ...o, glsl: `vec3 M=${bump ? `rough(N,${o.local ? 'vL*1.7+vId*40.' : 'vW'},${bump.toFixed(3)})` : 'N'}; vec3 C; light(vW,M,${bump ? '1.' : '.35'},L,C); col=C; ${bump > .09 && !o.local ? 'L*=1.-crack(vW,N);' : ''} ${extra}` })
  const rock = lit({ side: 2 }), blk = ink({ color: BK }), amber = ink({ color: AM, flat: 1, glow: 1 })
  const solid = c => ink({ color: c, glsl: 'L=1.6;' })

  // ---- the cliff, the ledge, the gap, the arch, the ridge
  const wet = 'if(abs(N.y)>.6&&vZ<16.){ vec2 q=vW.xz*2.4; vec2 k=floor(q); float t=floor(uTime*12.); float h=h21(k+t*1.7); vec2 f=fract(q)-.3-.4*h22(k+t); float R=length(f); float a=atan(f.y,f.x); if(h>.86&&R<.16&&R>.05&&fract(a*1.3)>.45) L=1.; }'
  const ground = lit({ side: 2 }, .15, wet)
  scene.add(new THREE.Mesh(sheet(46, 44, (u, v) => { const x = mix(-9, 9, u), y = mix(-3, 9.95, v); return [x, y, faceZ(x, y)] }), rock))
  scene.add(new THREE.Mesh(sheet(20, 8, (u, v) => { const x = mix(-9, 9, u), z = mix(3, -1.3, v); return [x, -.12 + crag(x, 0, z) * .3, z] }), rock))
  const cs1 = [[-14, -22], [-5, -10], [-3.2, -2.2], [-2.7, -.05], [-1.4, 0], [0, 0], [1.6, 0], [3.4, .05], [4.4, 1.2], [4.9, 3.6], [5.4, 6.6], [7.5, 9.5], [12, 10]]
  scene.add(new THREE.Mesh(sheet(52, 64, (s, v) => { const z = mix(-.95, -36.3, v), [x, y] = poly(cs1, s), k = Math.abs(x - .4) > 2.5 ? 1 : .13, c = crag(x + 9, y, z); return [x + (k > .5 ? c * .8 : 0), 10 + y * (x > 3.5 ? ss(.4, -5, z) * .75 + .25 : 1) + c * k * .5, z + (v > .98 ? c * .5 : 0)] }), ground))
  scene.add(new THREE.Mesh(sheet(40, 20, (u, v) => { const x = mix(-9, 9, u), y = mix(-14, 10.02, v); return [x, y, -41 + crag(x, y, 41) * .6 * (1 - ss(.9, 1, v))] }), rock))
  scene.add(new THREE.Mesh(sheet(54, 96, (s, v) => { const z = mix(-40.95, -126, v), w = 3 + 10 * ss(-68, -84, z), t = s * 2 - 1, a = Math.abs(t), flat = a < .62, x = Math.sign(t) * (flat ? a / .62 * w : w + (a - .62) * 22), y = flat ? 0 : -Math.pow((a - .62) / .38, 1.15) * 17, c = crag(x + 30, y, z); return [x + (flat ? 0 : c), gy(z) + y + c * (flat ? .14 + .5 * ss(.75, 1, a / .62) : 1.2), z] }), ground))
  // a wall of rock with a hole in it: the lamp throws your hand on this
  const arch = lit({ side: 2 }, .10, 'float ax=abs(vW.x),yy=vW.y-10.; if(yy<1.9?ax<1.75:length(vec2(ax,yy-1.9))<1.75) discard;')
  scene.add(new THREE.Mesh(sheet(56, 40, (u, v) => { const x = mix(-15, 15, u), top = 7.4 + 7 * n3(x * .35 + 5, 1, 2) - Math.abs(x) * .18 + Math.abs(n3(x * 1.4, 4, 4) - .5) * 3, y = mix(-6, top, v), nr = Math.max(0, 1 - Math.hypot(x, y - 1.5) / 4); return [x, 10 + y, -45 + crag(x, y, 45) * .8 * (1 - nr) - v * v * 1.6] }), arch))
  scene.add(new THREE.Mesh(sheet(24, 14, (u, v) => { const a = mix(-.55, Math.PI + .55, u), z = mix(-44.9, -51, v), R = 1.78 + Math.abs(crag(Math.cos(a) * 3, Math.sin(a) * 3, z)) * .5 * v; return [Math.cos(a) * R, 11.9 + Math.sin(a) * R, z] }), rock))
  { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .72 + .5 * n3(p.getX(i) * 2.1 + 5, p.getY(i) * 2.1, p.getZ(i) * 2.1); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 1.1, p.getZ(i) * k) } g.computeVertexNormals()
    const l = []; for (let i = 0; i < 120; i++) { const z = -3 - r() * 100, s = .12 + r() * r() * .7, side = r() > .5 ? 1 : -1; if (z < -34 && z > -51) continue; const w = z > -36 ? 2.5 : 2.6 + 9 * ss(-68, -84, z), x = z > -36 && side > 0 ? 3.5 + r() * .5 : side * (w + r() * 1.1 - .5); if (z < -86 && Math.abs(x) < 9.4) continue; l.push({ p: [x, gy(z) + s * .15, z], s: [s, s * (1 + r()), s], r: [r() * .5, r() * 6, r() * .5] }) } for (let i = 0; i < 10; i++) { const x = (r() > .5 ? 1 : -1) * (1.2 + r() * 2.4); l.push({ p: [x, r() * .2, -.75 - r() * .3], s: [.3 + r() * .3, .3 + r() * .5, .3], r: [0, r() * 6, 0] }) }
    scene.add(instances(g, lit({}, .1), l)) }

  // ---- holds
  const HX = [.34, .44, .3, .4, .36, .46, .32, .42, .3], HY = [2.35, 3.55, 4.75, 5.95, 4.95, 6.3, 7.55, 8.8, 10.02], HT = [.09, .113, .136, .158, .189, .216, .236, .254, .272]
  const holds = HX.map((x, i) => { const y = HY[i], m = rbox(.4, .15, .3, .045, lit({ local: 1 }, .05)); m.position.set(x, y - .075, i === 8 ? -1.12 : faceZ(x, y) + .1); m.rotation.set(-.06, (i % 3 - 1) * .1, (i % 2 ? .09 : -.08)); if (i < 8) scene.add(m); return m })
  const shelf = rbox(.8, .16, .5, .05, rock, .1, 1.12, -.86); scene.add(shelf)
  const chips = []; for (let i = 0; i < 16; i++) { const m = rbox(.05 + r() * .09, .04 + r() * .06, .05 + r() * .06, .01, lit({ local: 1 }, 0)); m.v = [(r() - .5) * 1.2, r() * 1.2, .3 + r() * .9, r() * 9]; scene.add(m); chips.push(m) }

  // ---- the watchtower and its beam
  const beamM = ink({ color: WH, side: 2, glsl: 'float a=vUv2.x*6.2832; float n=vn(vec2(vUv2.x*70.,vUv2.y*5.+floor(uTime*12.)*.37)); float ed=1.-abs(dot(normalize(cameraPosition-vW),N)); if(n<mix(.37,.95,smoothstep(.35,1.,ed))) discard; L=1.6;' })
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.45, .25, 56, 40, 1, true).translate(0, 28, 0), beamM); beam.position.copy(U.uBo.value); beam.frustumCulled = false; scene.add(beam)
  { const t = new THREE.Group(); t.position.set(-44, 0, -44); add(t, cyl(1.2, 2.2, 16, blk, 0, 13, 0, 8), cyl(2, 1.4, 1, blk, 0, 21, 0, 8), cyl(1.5, 1.5, 2.4, solid(WH), 0, 22.7, 0, 8), cyl(.2, 2.3, 1.8, blk, 0, 24.8, 0, 8)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; t.add(box(.18, 2.4, .18, blk, Math.cos(a) * 1.55, 22.7, Math.sin(a) * 1.55)) } const m = new THREE.Mesh(new THREE.ConeGeometry(13, 34, 9, 6), lit({}, .2)); m.position.y = -8; t.add(m); scene.add(t) }

  // ---- three steps, as standing stones
  const sign = (n, s) => { const t = canvasTex(1024, 200, (g, w, h) => { g.fillStyle = AM; g.fillRect(0, 0, w, h); g.fillStyle = BK; g.fillRect(0, 0, 190, h); g.font = '158px "Bangers"'; g.textBaseline = 'middle'; g.fillStyle = AM; g.textAlign = 'center'; g.fillText(n, 95, 108); g.fillStyle = BK; g.textAlign = 'left'; g.fillText(s, 215, 108, 780) }); return new THREE.Mesh(new THREE.PlaneGeometry(2.56, .5), ink({ pat: 4, map: t, raw: 1 })) }
  const stone = (path, h, x, z, ry, n, s) => { const g = new THREE.Group(), b = board(`shadowad/${path}.webp`, h, { frame: BK }), W = h * 1.6; g.position.set(x, gy(z), z); g.rotation.y = ry; b.position.set(0, h / 2 + .55, 0); add(g, b, rbox(W + .7, h + 1.5, .5, .12, rock, 0, h / 2 + .3, -.36)); if (n) { const k = sign(n, s); k.position.set(-W / 2 + 1.1, h + .66, .08); k.rotation.z = .035; g.add(k) } scene.add(g); return g }
  stone('st-03', 2.9, 2.75, -13.5, -.7, '1', 'DESCRIBE THE JOB'); stone('st-04', 2.9, 2.75, -23.5, -.7, '2', 'WATCH THEM WORK')
  stone('st-08', 3, 3.7, -58.5, -.62, '3', 'READ THE REPORT'); stone('st-09', 3.6, -4.1, -67.5, .55)

  // ---- the agents: a block, two eyes, a number, and a lamp on a bent rod
  const halo = c => ink({ color: c, side: 2, glsl: 'vec2 q=vUv2-.5; float R=length(q)*2.,a=atan(q.y,q.x),k=floor(uTime*12.); float s=vn(vec2(a*5.+40.,k*3.1))*.55+vn(vec2(a*13.+90.,k*1.7))*.35; if(R>.38+s*.62||(R>.42&&vn(vec2(a*17.,R*2.+k))<.42)) discard; L=1.6;' })
  const agents = Array.from({ length: NA }, (_, i) => {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body)
    const skin = canvasTex(512, 560, (c, w, h) => { c.fillStyle = BK; c.fillRect(0, 0, w, h); c.fillStyle = WH; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(w / 2 + s * 88, 165, 62, 76, 0, 0, 7); c.fill() } c.fillStyle = BK; for (const s of [-1, 1]) { c.beginPath(); c.arc(w / 2 + s * 78, 138, 30, 0, 7); c.fill() } c.fillStyle = WH; c.font = '270px "Bangers"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0' + (i + 1), w / 2, 410) })
    const back = canvasTex(512, 560, (c, w, h) => { c.fillStyle = BK; c.fillRect(0, 0, w, h); c.fillStyle = WH; c.font = '400px "Bangers"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0' + (i + 1), w / 2, 300) })
    const tall = [1, 1.25, .85, 1.1, .8, 1.3][i], H = .4 * tall, sk = m => ink({ pat: 4, map: m, glsl: 'if(col.r>.3) L=1.6; else L=0.;' })
    const b = rbox(.36, H, .3, .07, lit({}, 0), 0, .16 + H / 2, 0), f = new THREE.Mesh(new THREE.PlaneGeometry(.3, .33), sk(skin)), bk = new THREE.Mesh(new THREE.PlaneGeometry(.3, .33), sk(back)); f.position.set(0, .16 + H / 2, -.153); f.rotation.y = Math.PI; bk.position.set(0, .16 + H / 2, .153)
    const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * .09, .17, 0); add(l, box(.05, .16, .05, lit({}, 0), 0, -.08, 0), box(.09, .05, .15, lit({}, 0), 0, -.145, -.03)); body.add(l); return l })
    const top = .16 + H, rod = tube([[0, top - .02, .04], [0, top + .22, .06], [0, top + .34, -.1], [0, top + .27, -.27]], .014, solid(WH), 18, 6), bulb = new THREE.Group(); bulb.position.set(0, top + .2, -.27); add(bulb, new THREE.Mesh(new THREE.SphereGeometry(.055, 14, 10), solid(WH)), cyl(.02, .065, .045, blk, 0, .062, 0, 10)); const hl = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42), halo(AM)); hl.position.copy(bulb.position)
    add(body, b, f, bk, rod, bulb, hl); scene.add(g); return { g, body, legs, bulb, hl, top }
  })
  // where each one is: keyed z, x and the way it faces (0 = ahead, pi = at you)
  const lead = [3.3, 4.3, 5.4, 3.8, 6.3, 4.8], lane = [-1.75, -1.0, -.3, .4, 1.1, 1.75], run = [-1.5, -.8, -1.9, .3, -.4, .9], sumX = [-3.4, -2.2, -1.1, 1.3, 2.4, 3.6]
  const AZ = lead.map((l, i) => { const g = .574 + i * .004; return track(i === 0
    ? [[0, -.9, .1, 1.2, Math.PI], [.085, -.9, .1, 1.2, Math.PI], [.1, -1, -1.0, 4.9, 2.6], [.15, -1.0, -.75, 6.6, Math.PI], [.25, -1.0, -.75, 6.6, Math.PI], [.276, -4, -1.2, 10, 2.8], [.345, -6.3, lane[0], 10, Math.PI], [.365, -8.4, run[i], 10, 0], [.45, -21 - l, run[i], 10, 0], [.48, -27 - l, run[i], 10, 0], [.512, -35.5, lane[i], 10, .5], [.525, -35.5, lane[i], 10, Math.PI], [g - .008, -35.5, lane[i], 10, Math.PI], [g, -35.4, lane[i], 10, 0], [g + .036, -42.2 - (i % 2), lane[i] * .6, 10, 0], [.66, -47 - l, run[i] * .6, 10, 0], [.735, -76 - l * 1.4, sumX[i], 13, 0], [.75, -83, sumX[i], 13, .2], [.872 + i * .002, -83, sumX[i], 13, 0], [.955, -96 - i * .4, sumX[i] * .2, 13, 0], [1, -104, 0, 13, 0]]
    : [[0, -1.02, lane[i], 10, Math.PI], [.25, -1.02, lane[i], 10, Math.PI], [.276, -5.4 - (i % 2) * .8, lane[i], 10, Math.PI], [.345, -6.2 - (i % 2) * .8, lane[i], 10, Math.PI], [.365, -8 - l * .4, run[i], 10, 0], [.45, -21 - l, run[i], 10, 0], [.48, -27 - l, run[i], 10, 0], [.512, -35.5 + (i % 2) * .1, lane[i], 10, .5 * (i % 2 ? -1 : 1)], [.525, -35.5, lane[i], 10, Math.PI], [g - .008, -35.5, lane[i], 10, Math.PI], [g, -35.4, lane[i], 10, 0], [g + .036, -42.2 - (i % 2), lane[i] * .6, 10, 0], [.66, -47 - l, run[i] * .6, 10, 0], [.735, -76 - l * 1.4, sumX[i], 13, 0], [.75, -83 - (i % 2) * .8, sumX[i], 13, .2], [.872 + i * .002, -83 - (i % 2) * .8, sumX[i], 13, 0], [.955, -96 - i * .4, sumX[i] * .2, 13, 0], [1, -104, 0, 13, 0]]) })

  // ---- the dome
  const DC = V3(0, 12.9, -104), RR = 8.6, HH = 7.6, ROW = [21, 21, 18, 15, 12, 8, 4], blocks = [], O = new THREE.Object3D()
  const put = (p, look, s, row) => { O.position.copy(p); O.lookAt(look); O.updateMatrix(); blocks.push({ p: p.clone(), q: O.quaternion.clone(), s, row, a: r(), b: r(), c: r(), e: r() }) }
  ROW.forEach((n, k) => { const ph = .1 + k * .213, cy = Math.cos(ph), y = Math.sin(ph); for (let i = 0; i < n; i++) { const th = (i + (k % 2) * .5) / n * Math.PI * 2, dx = Math.sin(th), dz = Math.cos(th); if (k < 2 && dz > 0 && Math.abs(dx) < .33) continue; const p = V3(dx * RR * cy, HH * y + .3, dz * RR * cy).add(DC); put(p, V3(dx * cy * 2 / RR, y * 2 / HH, dz * cy * 2 / RR).add(p), [Math.PI * 2 * RR * cy / n * .95, 1.72, 1.35], k) } })
  put(V3(0, HH + .45, 0).add(DC), V3(0, 99, .01).add(DC), [1.9, 1.9, 1.3], 8)
  for (const [z, R0] of [[8.5, 2.28], [9.7, 2.28]]) for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * (Math.PI + .3) - .15, p = V3(Math.cos(a) * R0, Math.sin(a) * R0 + .35, z).add(DC); O.position.copy(p); O.rotation.set(0, 0, a - Math.PI / 2); O.updateMatrix(); blocks.push({ p: p.clone(), q: O.quaternion.clone(), s: [.86, .95, 1.12], row: z > 9 ? 2.5 : 1.5, a: r(), b: r(), c: r(), e: r() }) }
  const nums = canvasTex(1280, 1280, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.fillStyle = '#fff'; g.font = '74px "Bangers"'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 144; i++) g.fillText(String(i + 1).padStart(3, '0'), (i % 12 + .5) * w / 12, (Math.floor(i / 12) + .5) * w / 12) })
  const BG = new RoundedBoxGeometry(1, 1, 1, 2, .07), blockM = lit({ local: 1, map: nums }, .07, 'if(vNl.z>.9){ float n=floor(vTint.r*200.+.5); vec2 q=vUv2; q=(q-vec2(.5,.5))*vec2(1.7,1.5)+.5; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec2 c=vec2(mod(n,12.),11.-floor(n/12.)); float t=smoothstep(.3,.7,textureLod(uMap,(c+q)/12.,0.).r); if(t>.5){ L=L>.5?0.:1.6; col=L>1.?vec3(.957,.957,.96):col; } } } if(L<1.5&&dot(N,normalize(vec3(-.45,.8,.25)))>.62+(vn(vL.xy*9.+vId*50.)-.5)*.16){ L=1.; col=vec3(.957,.957,.96); }')
  const dome = new THREE.InstancedMesh(BG, blockM, blocks.length); dome.frustumCulled = false; blocks.forEach((b, i) => dome.setColorAt(i, new THREE.Color(i / 200, 0, 0))); scene.add(dome)
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24, 0, 7, 0, 1.7), ink({ color: AM, side: 2, glsl: 'L=1.6;' })); core.position.copy(DC); core.scale.set(RR * .9, HH * .93, RR * .9); scene.add(core)
  const door = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.2), ink({ color: AM, uniforms: { uEnd: { value: 0 } }, defs: 'uniform float uEnd;', glsl: 'vec2 q=(vUv2-vec2(.5,.38))*vec2(4.6,4.2); vec2 o=(vUv2-.5)*vec2(4.6,4.2)+vec2(0.,1.65); if(abs(o.x)>1.95||(o.y>0.&&length(o)>1.95)) discard; float a=atan(q.y,q.x),R=length(q)-uEnd,k=floor(uTime*12.); float n=vn(vec2(a*7.+50.,k*.9))*.6+vn(vec2(a*19.+90.,k*2.1))*.4; col=R<.75+n*1.15?vec3(.99,.99,.97):uColor; L=1.6;' })); door.position.set(0, 14.9, -96.2); scene.add(door)

  // ---- yours: a storm lantern and a match
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const HL = V3(0, 0, 1);[R, L].forEach(h => Object.values(h.M).forEach(m => { m.uniforms.uLight.value = HL }))
  const mt = ink({ color: '#3a3a42', id: 2.5, light: HL }), md = ink({ color: '#8a8a92', id: 2.55, light: HL }), lan = new THREE.Group(); cam.add(lan)
  const gl = ink({ color: AM, id: 2.6, uniforms: { uOn: { value: 0 } }, defs: 'uniform float uOn;', glsl: 'vec2 q=vec2(vNl.x,vL.y*12.); col=mix(vec3(.2,.2,.23),mix(uColor,vec3(1.,.98,.9),step(abs(vL.y+.004),.036-.01*abs(vNl.x*3.))),uOn); L=mix(.6,.8,uOn);' })
  { const globe = new THREE.Mesh(new THREE.SphereGeometry(.05, 24, 16), gl); globe.scale.y = 1.2; globe.position.y = -.2; add(lan, globe, cyl(.052, .062, .05, mt, 0, -.29, 0, 24), cyl(.036, .05, .018, md, 0, -.258, 0, 20), cyl(.064, .064, .008, md, 0, -.315, 0, 24), cyl(.024, .05, .03, mt, 0, -.13, 0, 20), cyl(.028, .024, .022, md, 0, -.106, 0, 20))
    for (const s of [-1, 1]) lan.add(tube([[s * .05, -.29, 0], [s * .074, -.27, 0], [s * .074, -.15, 0], [s * .03, -.112, 0]], .006, mt, 20, 6)); lan.add(tube([[-.074, -.16, 0], [-.06, -.05, 0], [0, -.006, 0], [.06, -.05, 0], [.074, -.16, 0]], .0035, md, 26, 6)); const w1 = new THREE.Mesh(new THREE.TorusGeometry(.058, .0028, 6, 28), md); w1.rotation.x = Math.PI / 2; w1.position.y = -.2; lan.add(w1) }
  const lh = new THREE.Mesh(new THREE.PlaneGeometry(.66, .66), halo(AM)); cam.add(lh)
  const mat = new THREE.Group(); R.add(mat); { const st = box(.005, .005, .12, ink({ color: WH, id: 2.7 }), 0, 0, -.06); mat.add(st); mat.position.set(-.012, -.022, -.13); mat.rotation.set(.5, .15, 0) }
  const mh = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), halo(AM)); cam.add(mh)
  // the parts of your hand that can throw a shadow
  const grp = o => o.children.filter(c => c.type === 'Group'), F = grp(R.children[0]).map(a => { const b = grp(a)[0], c = grp(b)[0] || b; return [a, b, c] })

  // ---- lettering
  const S = (t, h, o) => { const s = sticker(sfxTex(t, { fill: WH, fill2: AM, out: WH, line: BK, size: 260, ...o }), h); scene.add(s); return s }
  const s1 = S('FSSST', .2, { seed: 4 }), s2 = S('KRAK!', .55, { seed: 9, fill: AM, fill2: WH }), s3 = S('VWOOOM', 1.5, { seed: 6 }), s4 = S('HUP!', .5, { seed: 11, fill: AM }), s5 = S('KLAK', 3.4, { seed: 14 }), s6 = S('KLAK', 3.8, { seed: 21, fill: AM }), s7 = S('KLUNK!', 4.2, { seed: 5 })
  cam.add(s1); s1.position.set(.3, .24, -.9); s2.position.set(.15, 5.75, -.62); s3.position.set(-2.6, 12.9, -30.5); s4.position.set(1.1, 13.3, -42.5); s5.position.set(-6, 20.5, -97); s6.position.set(8.4, 19.5, -98); s7.position.set(0, 23.6, -98)

  // ---- the camera: x, height over the path, z, pitch, yaw, roll, fov
  const path = track([
    [0, 0, -8.42, .05, -.06, 0, 0, 62], [.04, 0, -8.4, .02, -.05, .06, 0, 58], [.07, .02, -8.38, 0, -.1, .1, .02, 64], [.09, .04, -8.3, -.02, .42, -.08, 0, 74],
    [.106, .08, -7.5, -.05, .1, -.05, .06, 76], [.113, .06, -7.3, -.05, .5, -.05, -.02, 76], [.129, .06, -6.3, -.05, .1, -.02, -.07, 76], [.136, .04, -6.1, -.05, .5, -.06, .02, 76], [.152, .1, -5.1, -.05, .15, -.03, .07, 76], [.158, .1, -4.95, -.04, .5, -.05, 0, 78],
    [.17, .1, -4.4, -.03, .25, -.05, .05, 78], [.18, .22, -5.6, .16, .5, -.12, .3, 96], [.189, .16, -5.95, .1, .62, -.14, .2, 92], [.196, .1, -5.8, .04, .3, .06, -.08, 84], [.205, .1, -5.65, .0, .4, .06, 0, 78], [.214, .08, -5.15, -.04, .62, 0, .03, 76],
    [.23, .06, -3.9, -.05, .12, 0, -.06, 76], [.236, .06, -3.7, -.05, .5, 0, .02, 76], [.248, .08, -2.6, -.05, .12, 0, .06, 76], [.254, .08, -2.45, -.05, .45, 0, 0, 76], [.268, .08, -1.05, -.05, .5, 0, -.05, 76],
    [.28, .1, -.2, -.35, -.35, 0, .06, 78], [.292, .08, .9, -1.6, -.12, 0, -.03, 76], [.308, 0, 1.65, -2.1, .0, .03, 0, 72], [.345, 0, 1.65, -2.6, -.05, .0, 0, 70],
    [.372, -.5, 1.6, -6.8, .03, -.3, -.04, 76], [.398, -.8, 1.6, -9.8, .06, -.5, .02, 74], [.418, -.6, 1.62, -16.2, .02, -.2, -.03, 80], [.438, -.8, 1.6, -19.6, .05, -.48, .02, 74],
    [.462, -.5, 1.1, -24.6, .16, .14, .03, 84], [.473, -.3, .5, -26.4, .3, .1, .12, 88], [.484, -.2, .62, -28, .12, 0, .05, 82], [.5, 0, 1.6, -31, -.05, 0, 0, 76], [.518, .05, 1.62, -32.2, -.02, 0, 0, 70], [.592, .05, 1.62, -32.4, .02, 0, 0, 68],
    [.604, .05, 1.2, -35.5, .02, 0, 0, 80], [.62, 0, 2.7, -38.6, -.42, 0, -.07, 94], [.634, 0, 1.5, -42.4, -.12, 0, .04, 88], [.638, 0, .95, -42.9, -.05, 0, .02, 84], [.655, 0, 1.6, -46.2, .02, 0, 0, 76],
    [.672, .1, 1.6, -52, .02, -.3, -.03, 78], [.69, .1, 1.6, -56, .06, -.22, .02, 78], [.708, .3, 1.6, -61.5, .04, .4, .04, 78], [.722, .2, 1.6, -66, .05, .12, 0, 80], [.745, 0, 1.65, -75.4, .1, 0, 0, 74], [.76, 0, 1.65, -76, .17, 0, 0, 66], [.862, 0, 1.65, -76.6, .15, 0, 0, 62],
    [.88, 0, 1.4, -77.6, .06, 0, 0, 72], [.925, 0, 1.6, -88, .05, 0, .02, 84], [.94, 0, 1.15, -90.2, .1, 0, 0, 86], [.962, 0, 1.9, -92.6, -.02, 0, -.12, 94], [.985, 0, 1.75, -94.2, -.02, 0, -.2, 98], [1, 0, 1.7, -94.85, 0, 0, -.22, 104]])
  const run1 = [.27, -.3, -.5, .5, .25, -1.1, ...P.fist]
  const hr = track([
    [0, .2, -.2, -.5, .5, .4, -.2, .62, .9, 1, 1, .85, .1], [.012, .2, -.13, -.47, .55, .5, -.15, .62, .9, 1, 1, .85, .1], [.03, .06, -.17, -.44, .4, .75, -.1, .62, .9, 1, 1, .85, .1], [.05, .24, -.2, -.5, .7, .3, -.3, .5, .7, .8, .9, .7, .2], [.066, .3, -.24, -.55, .5, .2, -.5, ...P.relax], [.09, .32, .05, -.6, .9, 0, 0, ...P.reach], [.28, .3, -.15, -.5, .2, .1, -.2, ...P.open],
    [.297, .27, -.3, -.5, .5, .2, -.8, ...P.relax], [.312, .27, .02, -.6, 1.25, .15, -.15, ...P.open], [.325, .3, .03, -.6, 1.25, .15, .2, ...P.open], [.338, .27, .02, -.6, 1.25, .15, -.15, ...P.open], [.356, ...run1], [.385, ...run1], [.395, .25, -.04, -.62, .4, -.15, -.2, ...P.point], [.405, .27, -.02, -.6, .4, -.3, -.2, ...P.point], [.42, ...run1], [.452, ...run1],
    [.468, .2, .1, -.55, 1.5, .1, .5, ...P.open], [.482, .28, -.22, -.5, -.3, .1, 0, ...P.open], [.5, ...run1], [.516, .26, -.3, -.55, .9, .1, -.2, ...P.relax], [.53, .16, -.02, -.62, 1.42, .05, .02, .02, .02, .03, .06, .1, 1.05], [.562, .16, -.02, -.62, 1.42, .05, .02, .02, .02, .03, .06, .1, 1.05], [.572, .2, -.02, -.55, 1.3, .1, -.1, .1, .8, 1, 1, .9, 0], [.58, .13, -.03, -.72, .35, .1, -.1, 0, .9, 1, 1, .9, 0], [.592, .15, -.04, -.7, .32, .1, -.1, 0, .9, 1, 1, .9, 0],
    [.604, .28, -.3, -.3, .3, .2, -.6, ...P.fist], [.618, .3, .06, -.62, .7, .1, -.3, ...P.open], [.63, .26, -.12, -.62, .3, .1, -.2, ...P.reach], [.638, .24, -.26, -.5, -.3, .1, 0, ...P.open], [.655, ...run1], [.678, ...run1], [.689, .24, -.02, -.62, .5, -.2, -.2, ...P.open], [.7, ...run1], [.735, ...run1],
    [.755, .28, -.26, -.55, .8, .1, -.2, ...P.relax], [.772, .3, .1, -.6, 1.15, .15, .1, ...P.open], [.8, .22, .02, -.62, 1.1, .1, 0, ...P.open], [.825, .3, .1, -.6, 1.15, .15, .1, ...P.open], [.85, .28, .07, -.58, 1.1, .1, 0, .2, .2, .3, .3, .2, .8], [.858, .22, -.04, -.6, .9, .2, -.2, ...P.fist], [.868, .22, -.05, -.6, .9, .2, -.2, ...P.fist],
    [.885, ...run1], [.93, ...run1], [.945, .26, -.26, -.4, .4, .2, -.5, ...P.fist], [.962, .2, -.05, -.54, .55, .2, -.25, ...P.reach], [1, .19, -.0, -.58, .6, .15, -.15, ...P.open]])
  const G = P.fist, lr = [.27, -.02, -.58, .5, .62, -.1, ...G]
  const hl = track([
    [0, .1, .06, -.54, 0.45, 0.63, 0, ...G], [.03, .1, .06, -.54, 0.45, 0.63, 0, ...G], [.052, .34, .06, -.56, .5, .63, 0, ...G], [.06, .4, .05, -.56, 0.50, 0.63, 0, ...G], [.082, .42, .05, -.6, .5, .63, .1, ...G], [.09, .36, .05, -.6, 0.60, 0.58, .1, ...G], [.106, .3, -.05, -.58, 0.55, 0.58, .1, ...G], [.113, .33, .12, -.6, 0.65, 0.58, .1, ...G], [.129, .3, -.05, -.58, 0.55, 0.58, .1, ...G], [.136, .33, .12, -.6, 0.65, 0.58, .1, ...G], [.17, .3, .0, -.58, 0.55, 0.58, .1, ...G], [.182, .42, .2, -.55, 0.95, 0.58, .5, ...G], [.2, .33, .08, -.6, 0.55, 0.58, .1, ...G], [.23, .3, -.04, -.58, 0.55, 0.58, .1, ...G], [.236, .33, .12, -.6, 0.65, 0.58, .1, ...G], [.27, .3, .05, -.58, 0.55, 0.58, .1, ...G], [.29, .34, .06, -.55, 0.55, 0.58, .1, ...G],
    [.31, .3, .06, -.6, 0.55, 0.58, 0, ...G], [.345, .3, .05, -.6, 0.55, 0.58, 0, ...G], [.36, ...lr], [.455, ...lr], [.473, .3, .06, -.5, 0.55, 0.58, .2, ...G], [.5, ...lr], [.518, .3, .02, -.56, 0.55, 0.58, 0, ...G], [.592, .3, .02, -.56, 0.55, 0.58, 0, ...G], [.62, .36, .16, -.56, 0.75, 0.58, .4, ...G], [.638, .3, .03, -.55, 0.55, 0.58, 0, ...G], [.66, ...lr], [.74, ...lr], [.76, .4, 0, -.6, 0.55, 0.58, 0, ...G], [.862, .4, 0, -.6, 0.55, 0.58, 0, ...G], [.89, ...lr], [.935, ...lr], [.962, .3, .08, -.58, .6, .6, -.1, ...G], [1, .27, .12, -.62, .62, .55, -.1, ...G]])
  const beamT = track([[.3, -88, 13], [.4, -52, 12.4], [.452, -34, 11.75], [.474, -26.6, 11.72], [.5, -12, 12], [.54, 6, 14], [.75, -60, 24], [.9, -90, 25]])
  const lanR = track([[0, 0], [.026, 0], [.034, 2.3], [.05, 2.6], [.1, 4.2], [.28, 4.6], [.31, 8], [.35, 8.5], [.45, 9], [.473, 5], [.5, 9], [.53, 24], [.592, 24], [.63, 11], [.735, 10], [.76, 13], [.87, 11], [1, 7]])
  const FL = [[.173, .181], [.309, .316], [.611, .62], [.8, .806], [.8575, .864]], tmp = V3(), t2 = V3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler(), one = V3(), m4 = new THREE.Matrix4()
  const style = styleMaterial({ ...STYLE, uniforms: { uFlash: { value: 0 }, uBolt: { value: 0 }, uRain: { value: 1 } } }), SU = style.uniforms

  const w = {
    scene, cam, hands: [R, L], handsFree: true, style, fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 }, rig: {},
    cap: { bg: WH, fg: BK, line: BK, drop: AM },
    captions: [
      [.045, .13, 'tl', 'Who turned the night on? Fine. I brought a lamp.'],
      [.2, .29, 'br', 'ShadowAD. A concept site for a crew of security testing agents.'],
      [.31, .37, 'tl', 'House rule: they only test a network you own.'],
      [.385, .455, 'tl', 'You describe the job. Then you watch them work.'],
      [.515, .595, 'tl', 'Risky step ahead. So they stop, and they wait for a human.'],
      [.662, .705, 'tl', 'Then you read the report.'],
      [.75, .85, 'tl', 'Numbered blocks, one sealed dome. They land when I say so.'],
      [.885, .955, 'tr', 'The door is open. I will not be using it politely.'],
    ],
    events: [[.028, .25, 'snap'], [.09, .2, 'snap'], [.113, .2, 'snap'], [.136, .2, 'snap'], [.158, .2, 'snap'], [.171, .7, 'smash'], [.189, .7, 'land'], [.216, .2, 'snap'], [.236, .2, 'snap'], [.254, .2, 'snap'], [.31, .3, 'loom'], [.472, .4, 'whiff'], [.578, .2, 'snap'], [.604, .4, 'jump'], [.637, .8, 'land'], [.79, .25, 'snap'], [.815, .25, 'snap'], [.836, .3, 'snap'], [.858, .75, 'land'], [.942, .5, 'jump'], [.965, .3, 'dash']],
    update(u, t, tick, rig) {
      const k = path(u), sq = clamp(cam.aspect / 1.45, .52, 1.06), z = k[2]
      const nar = clamp((1.25 - cam.aspect) / .6), side = nar * (ss(.36, .39, u) * (1 - ss(.44, .455, u)) + ss(.665, .685, u) * (1 - ss(.7, .72, u)))
      cam.position.set(k[0] + nar * .15 * ss(.085, .1, u) * (1 - ss(.27, .3, u)), gy(z) + k[1], z); cam.rotation.set(k[3], k[4] * (1 + side * .45), k[5], 'YXZ'); cam.fov = k[6]; cam.updateMatrixWorld(true)
      const run = ss(.35, .37, u) * (1 - ss(.45, .465, u)) + ss(.485, .495, u) * (1 - ss(.505, .516, u)) + ss(.592, .597, u) * (1 - ss(.601, .605, u)) + ss(.643, .655, u) * (1 - ss(.73, .745, u)) + ss(.872, .885, u) * (1 - ss(.93, .938, u))
      rig.stride = -z / 2.3; rig.step = run * 1.15; rig.wind = .25 + .5 * ss(.3, .32, u) * (1 - ss(.94, 1, u)); rig.engine = 0
      const sw = Math.sin(rig.stride * Math.PI), a = hr(u).slice(), b = hl(u).slice(), pt = ss(.385, .395, u) * (1 - ss(.405, .42, u)) + ss(.678, .689, u) * (1 - ss(.689, .7, u)), ra = run * (1 - pt)
      a[1] += ra * (sw * .12 + .05); a[2] -= ra * sw * .15; a[3] += ra * sw * .45; a[0] = a[0] * sq - ra * Math.max(0, sw) * .08 * sq; b[1] += run * -sw * .035; b[2] += run * sw * .05; b[0] *= sq
      a[1] += Math.sin(t * 1.1) * .004; b[1] += Math.sin(t * .9 + 1) * .005
      // on the wall the free hand is nailed to its hold while the body moves past it
      for (let i = 0; i < 9; i++) { const g = HT[i], e = i === 3 ? .172 : i < 8 ? HT[i + 1] - .009 : .283, inn = ss(g - .008, g, u), on = inn * (1 - ss(e, e + .004, u)); if (on <= 0) continue
        tmp.copy(holds[i].position); tmp.x += .0; tmp.y += i === 8 ? -.02 : -.035; tmp.z += .17; cam.worldToLocal(tmp); const ex = .62 * Math.max(sq, .75) - tmp.x, ey = -.6 - tmp.y, ez = -.25 - tmp.z, el = Math.hypot(ex, ey, ez), h = [tmp.x, tmp.y, tmp.z, clamp(Math.asin(clamp(-ey / el, -1, 1)), .7, 1.3), clamp(Math.atan2(ex, ez), -.2, .9), -k[5] * .5, .62, .6, .62, .66, .3, .35]; for (let q = 0; q < 12; q++) a[q] = mix(a[q], h[q], on) }
      w.kR = a; w.kL = b; R.set(a, 1); L.set(b, 1); const boil = tick * 1.7

      // the lantern hangs from the fist and swings
      const lk = ss(.028, .034, u), fl = 1 + (Math.sin(boil * 3.1) + Math.sin(boil * 1.3)) * .012
      tmp.set(0, -.012, -.075); L.localToWorld(L.updateMatrixWorld(true) || tmp); cam.worldToLocal(tmp); lan.position.copy(tmp); lan.rotation.set(-k[3] * .8 + run * Math.cos(rig.stride * Math.PI) * .16 + ss(.955, 1, u) * .5, .2, -k[5] + Math.sin(t * 1.7) * .05 + run * sw * .16 + ss(.172, .182, u) * (1 - ss(.182, .21, u)) * -.9, 'XYZ')
      lan.updateMatrixWorld(true); tmp.set(0, -.2, 0); lan.localToWorld(tmp); U.uLan.value.copy(tmp); cam.worldToLocal(t2.copy(tmp)); lh.position.copy(t2).multiplyScalar(1.12); lh.visible = lk > .5; lh.scale.setScalar(.72 + .1 * Math.sin(boil)); gl.uniforms.uOn.value = lk
      const flare = ss(.0, .006, u) * (1 - ss(.044, .052, u)); mat.visible = u < .055; mat.updateMatrixWorld(true); tmp.set(0, 0, -.125); mat.localToWorld(tmp); cam.worldToLocal(tmp); mh.position.copy(tmp); mh.visible = flare > .05; mh.scale.setScalar(.45 + flare * .55 + Math.sin(boil * 2) * .06)
      let Lr = lanR(u)[0] * fl; if (u < .03 && flare > 0) { cam.localToWorld(U.uLan.value.copy(tmp)); Lr = Math.max(Lr, 1.35 * flare * fl) } U.uLanR.value = Math.max(.01, Lr)
      // for the hand signal the lamp is cheated behind the fingers, so the shadow lands on the far wall
      const sg = ss(.518, .53, u) * (1 - ss(.592, .6, u)); if (sg > 0) { tmp.set(a[0] + .01, a[1] - .08, a[2] + .47); cam.localToWorld(tmp); U.uLan.value.lerp(tmp, sg) }
      U.uHs.value = sg > .2 || (u > .06 && u < .28) ? 1 : 0
      if (U.uHs.value) { R.updateMatrixWorld(true); const A = U.uHa.value, B = U.uHb.value; F.forEach(([p, q, c], i) => { p.getWorldPosition(tmp); c.localToWorld(t2.set(0, 0, i === 4 ? -.03 : -.022)); A[i].set(tmp.x, tmp.y, tmp.z, .0125); B[i].set(t2.x, t2.y, t2.z, 0) }); R.localToWorld(tmp.set(-.012, 0, -.075)); R.localToWorld(t2.set(-.006, 0, -.02)); A[5].set(tmp.x, tmp.y, tmp.z, .037); B[5].set(t2.x, t2.y, t2.z, 0); R.localToWorld(tmp.set(0, 0, 0)); R.localToWorld(t2.set(0, 0, .4)); A[6].set(tmp.x, tmp.y, tmp.z, .034); B[6].set(t2.x, t2.y, t2.z, 0) }
      R.getWorldPosition(tmp); HL.copy(U.uLan.value).sub(tmp).normalize().multiplyScalar(.7); HL.y += .45; tmp.set(0, 0, .75).applyQuaternion(cam.quaternion); HL.add(tmp)

      // the beam
      const bt = beamT(u); tmp.set(0, bt[1], bt[0]); U.uBd.value.copy(tmp).sub(U.uBo.value).normalize(); beam.quaternion.setFromUnitVectors(t2.set(0, 1, 0), U.uBd.value); const bo = u > .29; beam.visible = bo; U.uBk.value = bo && u < .74 ? 1.45 / 56 : 0

      // agents
      const duck = ss(.455, .466, u) * (1 - ss(.48, .49, u)), nod = tick % 24 < 2 ? .1 : 1
      agents.forEach((A, i) => { const p = AZ[i](u), px = p[1], pz = p[0], py = p[2], yaw = p[3], d = Math.abs(AZ[i](u + .003)[0] - pz), mv = clamp(d * 3.5), gj = .574 + i * .004, j = clamp((u - gj) / .036), ph = pz * 3.1 + i * 1.9
        const hop = Math.abs(Math.sin(ph)) * .13 * mv * (j > 0 && j < 1 ? 0 : 1), wait = ss(.53, .54, u) * (1 - ss(gj - .012, gj - .008, u))
        const y = (py > 9.5 ? gy(pz) : py) + .02 + hop + Math.sin(j * Math.PI) * 1.5 + Math.abs(Math.sin(t * 5 + i * 1.3)) * .035 * wait
        A.g.position.set(px * (cam.aspect < 1 ? .62 : 1), y, pz); A.g.rotation.set(0, yaw, Math.sin(ph) * .16 * mv); A.g.scale.setScalar(pz < -96.4 ? .001 : 1)
        const sq2 = 1 - duck * .55 + Math.sin(j * Math.PI) * .16; A.body.scale.set(1 + duck * .22, sq2, 1 + duck * .22); A.body.rotation.x = -mv * .2 + (yaw > 2 ? .22 * (1 - mv) : 0)
        A.legs.forEach((l, s) => { l.rotation.x = Math.sin(ph * 1 + s * Math.PI) * .9 * mv + (j > 0 && j < 1 ? (s ? .7 : -.8) : 0) }); A.g.updateMatrixWorld(true)
        A.bulb.getWorldPosition(tmp); U.uAg.value[i].set(tmp.x, tmp.y, tmp.z, 1.15 * fl * (i === 0 ? ss(.05, .056, u) : 1) + .01); A.hl.quaternion.copy(A.g.quaternion).invert().multiply(cam.quaternion); A.hl.visible = i > 0 || u > .052
        A.g.localToWorld(tmp.set(0, .36, 0)); U.uAb.value[i].copy(tmp); if (pz < -96.4) { U.uAg.value[i].y = -99; U.uAb.value[i].y = -99 } })

      // a hold gives way
      const fall = clamp((u - .172) / .05), H3 = holds[3]; H3.position.y = HY[3] - .075 - fall * fall * 14; H3.position.z = faceZ(HX[3], HY[3]) + .1 + fall * 1.2; H3.rotation.x = -.06 - fall * 5; H3.visible = fall < 1
      chips.forEach(c => { c.visible = fall > 0 && fall < 1; c.position.set(HX[3] + c.v[0] * fall * 1.6, HY[3] + c.v[1] * fall * 1.5 - fall * fall * 9, faceZ(HX[3], HY[3]) + .15 + c.v[2] * fall); c.rotation.set(fall * c.v[3], fall * 5, 0) })

      // the dome builds
      blocks.forEach((b, i) => { const s0 = .772 + b.row * .0095 + b.a * .008, x = clamp((u - s0) / (b.row === 8 ? .014 : .02)), e = x * x * (3 - 2 * x), o = 1 - e, th = b.a * 6.28, bob = Math.sin(t * .6 + i) * .25
        tmp.copy(b.p).sub(DC); const out = 1.35 + b.b * .9; tmp.set(mix(tmp.x, tmp.x * out + (b.a - .5) * 9, o), mix(tmp.y, tmp.y * 1.25 + 3.2 + b.c * 9 + bob, o), mix(tmp.z, tmp.z * 1.1 + (b.e - .5) * 6 + 1.5, o)).add(DC); tmp.y -= Math.sin(clamp((u - s0 - .02) / .006) * Math.PI) * .12
        q1.setFromEuler(e0.set((b.b - .5) * 2.4 + Math.sin(t * .3 + i) * .1, (b.c - .5) * 1.8, (b.e - .5) * 2.2)); q0.copy(b.q).slerp(t0q(b.q, q1), o); m4.compose(tmp, q0, one.set(...b.s)); dome.setMatrixAt(i, m4) }); dome.instanceMatrix.needsUpdate = true
      const seal = ss(.77, .86, u); core.visible = u > .6; core.scale.set(RR * mix(.3, .9, seal), HH * mix(.45, .93, seal), RR * mix(.3, .9, seal)); door.visible = seal > .3; door.material.uniforms.uEnd.value = ss(.955, .995, u) * 2.6; U.uDk.value = u > .6 ? mix(12, 27, ss(.77, .87, u)) : 0; U.uDo.value.z = mix(-101, -95.4, ss(.78, .86, u))

      let f = 0; FL.forEach(([x, y], i) => { if (u >= x && u < y) f = i + 1 }); if (rig.still) f = 0; SU.uFlash.value = f ? 1 : 0; SU.uBolt.value = f ? [0, .3, -.42, .35, -.5, .45][f] : 0; SU.uRain.value = u > .965 ? 0 : mix(.35, 1, ss(.03, .1, u)) * (z < -45 && z > -51 ? .15 : 1)
      s1.position.x = .3 * sq; s1.pop(u, .004, .012, .034, tick, .1); s2.pop(u, .171, .176, .2, tick, .12); s3.pop(u, .458, .468, .485, tick, .1); s4.pop(u, .6, .607, .628, tick, -.12); s5.pop(u, .787, .793, .812, tick, .14); s6.pop(u, .813, .82, .842, tick, -.12); s7.pop(u, .857, .863, .885, tick, .05)
      const x = w.fx; x.lines = Math.max(ss(.171, .176, u) * (1 - ss(.186, .194, u)) * .8, ss(.603, .612, u) * (1 - ss(.626, .634, u)) * .7, ss(.93, .965, u) * (1 - ss(.985, 1, u)) * .8); x.focus = [.5, .5]; x.speed = 0
      x.split = ss(.543, .549, u) * (1 - ss(.564, .57, u)); x.ang = .16; x.sz = [2.7, 1.12, 2.4]; x.so = [.045, -.3, .02, 0, .1, -.29]; x.skew = Math.sin(u * 23) * 22
    },
  }
  return w
}
const t0q = (a, b) => _q.copy(a).multiply(b), _q = new THREE.Quaternion()
