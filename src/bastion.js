// SysBastion. A copperplate engraving. Run the fortress while it shuts, pull Restore, and watch the same run go backwards.
// Everything in the hall is a function of one story clock, s. Scroll plays s from 0 to 1, then back to 0 at speed.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, shot, ss, mix, clamp } from './kit.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
// shared by every engraved surface: line pitch in pixels, and the ball of "negative plate" that Restore lets loose
const SH = { uInkK: { value: 1 }, uNegR: { value: 0 }, uNegC: { value: V(0, 0, 0) } }

// ---------------------------------------------------------------- the burin
const DEFS = /* glsl */`
uniform float uInkK,uNegR; uniform vec3 uNegC;
const vec3 SD=normalize(vec3(.72,.60,.34));
float hh2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nz2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh2(i),hh2(i+vec2(1,0)),f.x),mix(hh2(i+vec2(0,1)),hh2(i+vec2(1,1)),f.x),f.y);}
// One family of parallel cuts. c runs across the lines in metres; w is how much of the pitch is ink. The pitch is
// held steady on the paper by doubling, and every second line thins away before the next doubling.
float ln(float c,float w){
  float fw=length(vec2(dFdx(c),dFdy(c)))+1e-6, px=5.6*uInkK, l=log2(fw*px), k=floor(l), f=l-k, P2=exp2(k+1.), pp=P2/fw, x=c/P2;
  float a=abs(fract(x+.5)-.5)*pp, b=abs(fract(x)-.5)*pp, g=smoothstep(.95,.25,f), ha=w*pp*.5/(1.+g), hb=ha*g;
  float s=max(smoothstep(ha+.6,ha-.6,a)*smoothstep(0.,.5,ha), smoothstep(hb+.6,hb-.6,b)*smoothstep(0.,.5,hb));
  return mix(s,w,smoothstep(1.2,4.,fw));
}
float sunM(vec3 p){ float t=(12.-p.x)/SD.x, y=p.y+t*SD.y, z=p.z+t*SD.z, q=mod(z,9.)-4.5, e=.05+t*.006, tp=12.6+sqrt(max(0.,1.-q*q/2.9))*2.;
  return smoothstep(1.7,1.7-e,abs(q))*smoothstep(7.6,7.6+e,y)*smoothstep(tp,tp-e,y)*step(p.x,11.9)*smoothstep(.07,.13,abs(q)); }
float wF(float z){return floor(z/9.)*3.4+clamp(mod(z,9.)-2.8,0.,3.4);}
// metres of window light the eye looks through on the way to p
float beam(vec3 a,vec3 b){ float k1=SD.y/SD.x,k2=SD.z/SD.x, ya=a.y+(12.-a.x)*k1, yb=b.y+(12.-b.x)*k1, dy=yb-ya, t0=0., t1=1.;
  if(abs(dy)>1e-3){float m=(7.6-ya)/dy,n=(14.-ya)/dy; t0=max(0.,min(m,n)); t1=min(1.,max(m,n));} else if(ya<7.6||ya>14.) return 0.;
  if(t1<=t0) return 0.; float za=a.z+(12.-a.x)*k2, zb=b.z+(12.-b.x)*k2, z0=mix(za,zb,t0), z1=mix(za,zb,t1), dz=z1-z0;
  float fr=abs(dz)<.02?step(abs(mod(z0,9.)-4.5),1.7):(wF(z1)-wF(z0))/dz; return fr*(t1-t0)*length(b-a); }
// banknote rosette: a braid of sine envelopes round a ring
float guil(vec2 p,float R,float A,float n,float fw){ float r=length(p),a=atan(p.y,p.x),m=0.; if(abs(r-R)>A*1.05) return 0.;
  for(int i=0;i<7;i++){ float ph=float(i)*.4488, e=A*(.62+.38*cos(a*n*.5)), rr=R+e*sin(n*a+ph*2.), sl=e*n*cos(n*a+ph*2.)/max(r,.01); m=max(m,smoothstep(1.35,.45,abs(r-rr)/(fw*sqrt(1.+sl*sl)))); }
  return m*smoothstep(A*.12,A*.03,fw)+.45*smoothstep(A*.03,A*.12,fw); }
`
const HEAD = obj => /* glsl */`
  vec3 pap=col, ik=vec3(.04,.045,.075); vec3 an=abs(${obj ? 'vNl' : 'vNw'}), q=${obj ? 'vL' : 'vW'}; float c1,c2,over=0.,haze=1.;
  if(an.y>.6){c1=q.x;c2=q.z;} else if(an.x>.6){c1=q.y;c2=q.z;} else {c1=q.y;c2=q.x;}
  vec3 ey=normalize(cameraPosition-vW); float ndl=dot(N,SD), fc=abs(dot(N,ey)), fwp=fwidth(q.x)+fwidth(q.y)+fwidth(q.z);
  float T=.05+.60*smoothstep(-.95,1.,ndl), neg=step(distance(vW,uNegC),uNegR);`
const TAIL = metal => /* glsl */`
  T+=sunM(vW+N*.08)*smoothstep(-.05,.35,ndl)*.8;
  T-=smoothstep(7.,22.,vW.y)*.20; T-=smoothstep(16.,3.,vZ)*.06; T-=smoothstep(1.2,0.,vW.y)*.10*step(an.y,.6);
  float hz=(1.-exp(-vZ*.011))*haze; T=mix(T,.80,hz); T=mix(T,1.,(1.-exp(-beam(cameraPosition,vW)*.055))*.55*haze);
  T+=(nz2(vec2(c1*1.7,c2*.6))-.5)*.10;${metal ? ' T=T*.92+.19;' : ''} T=clamp(T,0.,1.);
  float c3=c1*.5+c2*.87, c4=c1*.5-c2*.87, D=1.-T, w1,w2,w3;
  if(neg>.5){ w1=smoothstep(.10,.92,T)*.80; w2=smoothstep(.62,1.,T)*.5; w3=0.; } else { w1=smoothstep(.05,.80,D)*.80; w2=smoothstep(.50,.98,D)*.62; w3=smoothstep(.74,1.05,D)*.6; }
  float dt=smoothstep(.20,.07,w1), a=ln(c1,w1), b=ln(c3,mix(w2,.52,dt)), k=mix(max(a,b),a*b,dt); k=max(k,ln(c4,w3)); k=max(k,over);
  if(neg>.5){ vec3 gr=${metal ? 'mix(vec3(.10,.065,.02),vec3(.36,.23,.09),T)' : 'mix(vec3(.028,.05,.13),vec3(.114,.204,.38),T*.9)'}, li=${metal ? 'vec3(1.,.80,.46)' : 'mix(vec3(.97,.95,.88),vec3(.62,.72,.92),hz)'}; col=mix(gr,li,k); L=.75; }
  else { ${metal ? 'pap*=mix(.72,1.22,T); pap=mix(pap,vec3(1.,.95,.76),smoothstep(.72,.95,T)*.8);' : 'pap*=mix(.90,1.,T);'} col=mix(pap,mix(ik,vec3(.114,.204,.38),smoothstep(.1,.75,hz)),k); L=.25; }`
const IVORY = '#f8f4e6', GOLD = '#c79650'
// o.obj: lines travel with the object. o.metal: gold. code may move c1, c2 (line directions), T (tone), over (solid ink), id
const E = (o = {}, code = '') => { const { obj, metal, uniforms, ...rest } = o; return ink({ color: metal ? GOLD : IVORY, ...rest, defs: DEFS, uniforms: { ...SH, ...uniforms }, glsl: HEAD(obj) + code + TAIL(metal) }) }
const BLOCKS = /* glsl */`{ vec2 g=vec2(c2/2.1,vW.y/1.05); g.x+=.5*mod(floor(g.y),2.); vec2 b0=floor(g); float r=h21(b0+3.); float fd=smoothstep(.12,.04,fwp); T+=(r-.5)*.17*fd; id+=r*.06*step(.5,fd); }`

const STYLE = {
  lineW: 1.15, plates: 0, focus: [.10, .16, .32], uniforms: { uNg: { value: 0 } },
  defs: 'uniform float uNg;',
  sky: `vec3 sky(vec3 d,vec2 p){ vec3 a=uNg>.5?vec3(.03,.05,.13):vec3(.965,.955,.91), b=uNg>.5?vec3(.9):vec3(.114,.204,.38); return mix(a,b,hatch(p,1.5708,6.*S,.25+.3*smoothstep(0.,-.5,d.y))); }`,
  world: `vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){ return b; }`,
  line: `vec3 lineCol(float d){ float a=texture(t0,vUv).a, me=step(1.99,texture(t1,vUv).z); vec3 k=mix(vec3(.03,.035,.06),vec3(.114,.204,.38),smoothstep(25.,110.,d)); return a>.5&&a<2.5&&me<.5&&d<8000.?mix(vec3(.98,.95,.86),vec3(.5,.62,.86),smoothstep(25.,110.,d)):k; }`,
  post: `vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){ return raw>.5||he>.5?c:c*(1.-.05*vn(p*.35/S)); }`,
}

// ---------------------------------------------------------------- shapes
const geo = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g.index ? g.toNonIndexed() : g }
const bx = (w, h, d, x, y, z, rx, ry, rz) => geo(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz)
const cy = (a, b, h, x, y, z, rx, ry, rz, n = 18) => geo(new THREE.CylinderGeometry(a, b, h, n), x, y, z, rx, ry, rz)
const mesh = (list, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(list.length === 1 ? list[0] : mergeGeometries(list), mat); m.position.set(x, y, z); return m }
const extr = (s, d, seg = 24) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: seg }); g.translate(0, 0, -d / 2); return g }
const pathCircle = (x, y, r) => new THREE.Path().absarc(x, y, r, 0, Math.PI * 2)
const arch = (p, w, h) => { p.moveTo(-w, -.5); p.lineTo(-w, h - w * 1.1); p.quadraticCurveTo(-w * .92, h - w * .25, 0, h); p.quadraticCurveTo(w * .92, h - w * .25, w, h - w * 1.1); p.lineTo(w, -.5); p.closePath(); return p }
const wallShape = (h, hole) => { const s = new THREE.Shape(); s.moveTo(-12, -1); s.lineTo(12, -1); s.lineTo(12, h); let x = 12; for (let i = 0; i < 10; i++) { s.lineTo(x -= 1.2, h); s.lineTo(x, h + 1.2); s.lineTo(x -= 1.2, h + 1.2); s.lineTo(x, h) } s.closePath(); if (hole) s.holes.push(hole); return s }

const SERIF = '"Playfair Display", Georgia, "Times New Roman", serif'
const guilCanvas = (g, x, y, R, A, n, col, lw = 1.4) => { g.strokeStyle = col; g.lineWidth = lw; for (let i = 0; i < 9; i++) { g.beginPath(); for (let k = 0; k <= 720; k++) { const a = k / 720 * Math.PI * 2, r = R + A * (.62 + .38 * Math.cos(a * n / 2)) * Math.sin(n * a + i / 9 * Math.PI * 2); k ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + r, y) } g.stroke() } }
const plaque = (n, name, shut) => canvasTex(720, 460, (g, w, h) => {
  g.fillStyle = '#f8f4e6'; g.fillRect(0, 0, w, h); g.globalAlpha = .4; guilCanvas(g, w - 110, 110, 62, 26, 12, '#c79650', 1.6); g.globalAlpha = 1
  g.strokeStyle = '#0b0c14'; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); g.lineWidth = 3; g.strokeRect(28, 28, w - 56, h - 56)
  g.fillStyle = '#1d3461'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 92px ${SERIF}`; g.fillText(n, w - 110, 114)
  g.textAlign = 'left'; g.fillStyle = '#0b0c14'; g.font = `800 62px ${SERIF}`; name.split('|').forEach((s, i) => g.fillText(s, 56, 88 + i * 66)); g.fillRect(56, 238, w - 112, 4)
  g.font = `700 34px ${SERIF}`; g.fillStyle = '#6d5a38'; g.fillText('WAS', 60, 284); g.fillText('NOW', 372, 284)
  g.font = `900 92px ${SERIF}`; g.fillStyle = '#1d3461'; g.fillText('open', 56, 368); if (shut) { g.fillStyle = '#0b0c14'; g.fillRect(360, 312, 290, 110); g.fillStyle = '#f0c27a'; g.fillText('shut', 400, 364) } else { g.fillStyle = '#1d3461'; g.fillText('open', 368, 368) }
})

const TOOLS = ['System|Restore', 'MSConfig', 'Registry|Editor', 'UAC|Settings', 'Windows|Services', 'Windows|Firewall', 'Task|Manager', 'Active|Connections', 'Event|Viewer', 'Windows|Updates', 'System|Information', 'Command|Prompt', 'Windows|Features', 'PowerShell', 'Disk|Cleanup', 'DCOM|Config']
const GATES = [['1', 'A script you|double-click'], ['2', 'A batch file|run anyway'], ['3', 'A connection|going out'], ['4', 'A PowerShell|script'], ['5', 'A connection|coming in']]
const SHORT = ['Script', 'Batch file', 'Going out', 'PowerShell', 'Coming in']

const rockGeo = () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = c => Math.round(c * 1.7) / 1.7, k = .72 + .5 * Math.abs(Math.sin(q(x) * 9.1 + q(y) * 5.3 + q(z) * 7.7)); p.setXYZ(i, x * k * 1.15, y * k * .8, z * k) } g.computeVertexNormals(); return g }
export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1.6, .03, 6000), r = rng(77); scene.add(cam)
  const Z = { g1: -24, g2: -48, pitA: -64, pitB: -74.5, g4: -98, wh: -115, g5: -133, book: -152.3, end: -172 }

  // ---------------------------------------------------------------- the hall
  const stone = E({}, BLOCKS), plain = E({}), dark = E({ color: '#e9e2cf' }, 'T-=.22;')
  const wallM = E({}, /* glsl */`${BLOCKS} { float z=mod(vW.z,9.)-4.5, tp=12.6+sqrt(max(0.,1.-z*z/2.9))*2.; float ins=step(abs(z),1.7)*step(7.6,vW.y)*step(vW.y,tp), rim=step(abs(z),2.15)*step(7.,vW.y)*step(vW.y,tp+.5);
    if(rim>.5){ id=vId+.07; T+=.12; } if(ins>.5){ id=vId+.11; if(vW.x>0.){ T=1.4; haze=0.; float bar=max(step(abs(z),.07),step(abs(mod(vW.y,1.6)-.8),.06)); if(bar>.5){ T=0.; over=1.; id+=.05; } } else { T-=.34; c1=vW.z; c2=vW.y; } }
    float n=step(abs(z),1.9)*step(.8,vW.y)*step(vW.y,5.+sqrt(max(0.,1.-z*z/3.7))*1.3); if(n>.5){ T-=.30; id=vId+.09; } }`)
  const floorM = E({}, /* glsl */`{ vec2 g=floor(vW.xz/vec2(2.,2.25)); float rr=h21(g), fd=smoothstep(.10,.03,fwp); T+=.10+(rr-.5)*.16*fd; id+=rr*.05*step(.5,fd);
    float ax=abs(vW.x); if(ax<2.3&&ax>2.){ T-=.35; id=vId+.09; }
    vec2 m=vec2(vW.x,mod(vW.z,18.)-9.); float l=length(m); if(l<2.){ id=vId+.07; T+=.1; c1=l; c2=atan(m.y,m.x)*1.2; float g2=max(guil(m,1.3,.55,16.,fwidth(l)),guil(m,.5,.25,8.,fwidth(l))); pap=mix(pap,vec3(.78,.59,.31),.55*smoothstep(1.95,1.9,l)); T+=.25; over=g2*.85; } }`)
  const pit = -34
  scene.add(instances(BOX, floorM, [{ p: [0, -.5, (14 + Z.pitA) / 2], s: [24, 1, 14 - Z.pitA] }, { p: [0, -.5, (Z.pitB + Z.end) / 2], s: [24, 1, Z.pitB - Z.end] }]))
  scene.add(instances(BOX, wallM, [-1, 1].map(s => ({ p: [s * 12.5, 8, -79], s: [1, 16, 190] }))))
  scene.add(instances(BOX, stone, [
    { p: [0, pit / 2 - .5, Z.pitA + .5], s: [24, -pit, 1] }, { p: [0, pit / 2 - .5, Z.pitB - .5], s: [24, -pit, 1] }, { p: [-12.4, pit / 2, -69], s: [1, -pit, 12] }, { p: [12.4, pit / 2, -69], s: [1, -pit, 12] },
    { p: [0, 14, 14.5], s: [25, 30, 1] },
    // steps up to the iris, and the plinths
    { p: [0, .3, Z.g2 + .2], s: [8, .6, 9] }, { p: [0, .75, Z.g2 + .1], s: [6.8, .5, 6.4] }]))
  { const g = new THREE.CylinderGeometry(12.2, 12.2, 190, 40, 1, true, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); g.translate(0, 16, -79)
    scene.add(new THREE.Mesh(g, E({ side: THREE.BackSide }, `{ float a=atan(vW.y-16.,vW.x)*12.; c1=vW.z; c2=a; vec2 g=floor(vec2(vW.z/3.,a/3.14)); float rr=h21(g), fd=smoothstep(.2,.06,fwp); vec2 f=abs(fract(vec2(vW.z/3.,a/3.14))-.5); if(max(f.x,f.y)<.36){ id+=.06*step(.5,fd); T-=.12; } T-=.08; }`))) }
  { const pier = mergeGeometries([cy(.85, .85, 16, 0, 8, 0, 0, 0, 0, 16), ...[0, 1, 2, 3].map(i => cy(.32, .32, 16, Math.cos(i * 1.5708 + .785) * .86, 8, Math.sin(i * 1.5708 + .785) * .86, 0, 0, 0, 10)), bx(2.7, .9, 2.7, 0, .45, 0), bx(2.4, .35, 2.4, 0, 1.05, 0), cy(1.7, 1.05, 1.1, 0, 15.2, 0, 0, 0, 0, 16), bx(3.3, .45, 3.3, 0, 15.95, 0)])
    const L = [], RB = []; for (let i = -1; i < 19; i++) { const z = -9 * i; if (Math.abs(z - Z.pitA + 5) < 6) { } for (const s of [-1, 1]) L.push({ p: [s * 8.9, 0, z] }); RB.push({ p: [0, 16, z] }) }
    scene.add(instances(pier, E({}, 'if(an.y<.6){ c1=vW.y+(1.-fc)*.55; c2=vW.x-vW.z; T+=(fc-.55)*.30; }'), L))
    const rib = new THREE.TorusGeometry(11.6, .5, 7, 30, Math.PI), rib2 = new THREE.TorusGeometry(11.0, .28, 6, 30, Math.PI)
    scene.add(instances(mergeGeometries([rib, rib2]), E({}, '{ vec2 m=vec2(vW.x,vW.y-16.); c1=atan(m.y,m.x)*11.; c2=length(m)*2.+vW.z; T-=.05; id+=.05*step(.5,fract(c1/1.6))*step(fwp,.2); }'), RB)) }
  // hooded guardians in the aisles, both hands on the sword
  { const lathe = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 14).toNonIndexed(), G = mergeGeometries([bx(2.3, .7, 1.5, 0, .35, 0), lathe([[.95, .7], [.8, 1.5], [.62, 3], [.66, 3.8], [.86, 4.3], [.7, 4.62], [.24, 4.8]]), geo(new THREE.SphereGeometry(.42, 12, 10), 0, 5.0, .05), geo(new THREE.ConeGeometry(.52, 1.15, 12, 1, true), 0, 5.35, -.05, -.18), cy(.34, .22, 1.5, -.85, 3.7, .2, .5, 0, .28, 10), cy(.34, .22, 1.5, .85, 3.7, .2, .5, 0, -.28, 10), cy(.17, .2, 1.1, -.42, 3.05, .72, 1.1, 0, -.9, 8), cy(.17, .2, 1.1, .42, 3.05, .72, 1.1, 0, .9, 8), bx(.2, 2.3, .07, 0, 1.85, .95), bx(1, .15, .16, 0, 3.05, .95), cy(.07, .07, .5, 0, 3.35, .95)]), L = []
    for (let i = 0; i < 18; i++) { const z = -9 * i - 4.5; if ([Z.g1, Z.g2, Z.g4, Z.wh, Z.g5, -82, -69].some(g => Math.abs(g - z) < 3.2)) continue; for (const s of [-1, 1]) L.push({ p: [s * 10.7, 0, z], r: [0, -s * 1.25, 0], s: [1.05, 1.05, 1.05] }) }
    scene.add(instances(G, E({ obj: 1 }, 'c1=vL.y+(1.-fc)*.35; c2=vL.x-vL.z; T+=(fc-.6)*.35-.10; if(vL.y>4.6&&vL.z>.12&&length(vL.xy-vec2(0.,5.2))<.40) T-=.7;'), L)) }
  // walkways, beams and hanging chain high up, the Piranesi habit
  { const B = []; for (const [z, y, a] of [[-13, 13, .12], [-37, 14.5, -.18], [-57, 12.6, .1], [-88, 14, -.14], [-106, 15, .16], [-142, 13.5, -.1]]) { B.push({ p: [0, y, z], s: [23, .5, 1.5], r: [0, a, 0] }, { p: [0, y + 1.1, z + .7], s: [23, .12, .12], r: [0, a, 0] }); for (let i = -7; i < 8; i++) B.push({ p: [i * 1.55 * Math.cos(a) + .7 * Math.sin(a), y + .7, z + .7 - i * 1.55 * Math.sin(a)], s: [.1, .9, .1] }) } scene.add(instances(BOX, dark, B)) }
  const linkG = new THREE.TorusGeometry(.17, .055, 5, 10); linkG.scale(.72, 1.25, 1)
  { const C = []; for (const [x, z, y0] of [[-5.2, -14, 7], [5.6, -36, 6.5], [-6, -58, 6], [6.2, -86, 7.5], [-5.6, -108, 8], [6, -140, 7]]) for (let y = y0, i = 0; y < 15; y += .34, i++) C.push({ p: [x, y, z], r: [0, i % 2 ? 1.57 : 0, 0] }); scene.add(instances(linkG, dark, C)) }

  // the far wall and its rose window
  { const g = mesh([new THREE.PlaneGeometry(26, 32).toNonIndexed()], E({}, /* glsl */`{ vec2 m=vec2(vW.x,vW.y-14.5); float l=length(m), fw=fwidth(l); T+=.2; haze=.5; if(l<8.6){ id=vId+.06; c1=l; c2=atan(m.y,m.x)*5.; T=.55; if(l<8.){ id=vId+.12; T=1.4; float k=max(guil(m,6.2,1.7,24.,fw),max(guil(m,3.4,1.2,16.,fw),guil(m,1.3,.9,10.,fw))); pap=mix(pap,vec3(.93,.80,.55),.8); over=k*.9; if(abs(l-4.7)<.12||abs(l-2.2)<.1) over=1.; } } }`), 0, 14, Z.end + .1); scene.add(g) }

  // ---------------------------------------------------------------- the five ways in
  const gold = E({ obj: 1, metal: 1 }), goldW = E({ metal: 1 }, 'c1=vW.x+vW.y; c2=vW.x-vW.y;')
  const gate = (z, hole, d = 1.6, h = 11.4) => scene.add(mesh([extr(wallShape(h, hole), d)], stone, 0, 0, z))
  const ring = (z, r0, r1, y, d) => { const s = new THREE.Shape().absarc(0, 0, r1, 0, 7); s.holes.push(pathCircle(0, 0, r0)); scene.add(mesh([extr(s, d, 40)], E({ metal: 1, obj: 1 }, 'if(an.z>.5){ c1=length(vL.xy); c2=atan(vL.y,vL.x)*4.; float k=atan(vL.y,vL.x)*24./6.2832; if(length(vec2(fract(k)-.5,(c1-' + ((r0 + r1) / 2).toFixed(2) + ')*2.))<.24){ T+=.4; id+=.05; } } else { c1=vL.z; c2=atan(vL.y,vL.x)*4.; }'), 0, y, z)) }
  // screens over the gates, in gold frames
  const frames = [], screens = []
  const screen = (path, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * h, h), ink({ pat: 4, raw: 1, map: shot('sysbastion/' + path) })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); frames.push({ p: [x - Math.sin(ry) * .12, y, z - Math.cos(ry) * .12], s: [1.6 * h + .5, h + .5, .2], r: [0, ry, 0] }); screens.push(m); return m }
  screen('st-00.webp', 4.3, 0, 8.7, Z.g1 + 1.05); screen('st-05.webp', 3.6, 0, 9.35, Z.g2 + 1.05); screen('st-01.webp', 4.2, 0, 9.2, -82 + 1.05); screen('st-09.webp', 3.5, 0, 9.6, Z.g4 + 1.05); screen('st-11.webp', 3.4, 0, 9.7, Z.g5 + 1.05)
  const plq = GATES.map(([n, t], i) => { const z = [Z.g1, Z.g2, Z.pitA + 1.6, Z.g4, Z.g5][i] + .95, A = plaque(n, t, 0), B = plaque(n, t, 1), x = [-5.2, -5.6, -4.9, -5.7, -5.1][i], m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.85), ink({ pat: 4, raw: 1, map: A })); m.position.set(x, 3.2, z); scene.add(m); frames.push({ p: [x, 3.2, z - .1], s: [3.15, 2.1, .16] }); m.T = [A, B]; return m })

  // 1. portcullis
  gate(Z.g1, arch(new THREE.Path(), 3.1, 6), 1.8)
  const port = (() => { const g = []; for (let i = -4; i <= 4; i++) { g.push(bx(.2, 7, .2, i * .7, 3.9, 0)); g.push(geo(new THREE.ConeGeometry(.21, .62, 4), i * .7, .12, 0, Math.PI, 0, 0)) } for (let j = 0; j < 7; j++) g.push(bx(6.1, .17, .3, 0, .95 + j * 1.0, .02)); for (let i = -4; i <= 4; i++) for (let j = 0; j < 7; j++) g.push(geo(new THREE.OctahedronGeometry(.13), i * .7, .95 + j, .2)); return mesh(g, E({ obj: 1, metal: 1 }, 'if(an.z>.5||an.x>.5){ c1=vL.x*.7+vL.y*.7; c2=vL.x-vL.y; T+=(vNl.x)*.12; }'), 0, 0, Z.g1) })(); scene.add(port)
  // 2. iris
  const IY = 3.5; gate(Z.g2 + .7, pathCircle(0, IY, 3.3), .5); gate(Z.g2 - .7, pathCircle(0, IY, 3.3), .5); ring(Z.g2 + 1.0, 3.25, 3.85, IY, .35); ring(Z.g2 - 1.0, 3.25, 3.85, IY, .35)
  const NB = 11, bladeS = new THREE.Shape(); bladeS.moveTo(-1.9, .55); bladeS.quadraticCurveTo(.2, -.28, 3.2, .75); bladeS.lineTo(3.1, 3.4); bladeS.lineTo(-1.3, 3.9); bladeS.closePath()
  const blades = instances(extr(bladeS, .07, 10), E({ obj: 1, metal: 1 }, 'if(an.z>.5){ float l=length(vL.xy-vec2(.4,-6.)); c1=l; c2=vL.x*1.3; T+=.22*smoothstep(-2.,3.,vL.x)-.10+(vId-.45)*.12; if(abs(l-6.55)<.07) over=.9; }'), Array.from({ length: NB }, () => ({ p: [0, 0, 0] }))); scene.add(blades)
  // 3. the bridge
  const bridge = (() => { const g = []; for (let i = 0; i < 14; i++) g.push(bx(4.4, .22, .66, 0, -.12, -.4 - i * .72)); const m = mesh(g, E({ obj: 1, color: '#efe6cf' }, '{ float k=floor((vL.z)/.72); c1=vL.z+nz2(vec2(vL.x*1.3,k*7.))*.12; c2=vL.x; T+=(h11(k+90.)-.5)*.22; }')); const f = []; for (const s of [-1, 1]) f.push(bx(.26, .42, 10.3, s * 2.2, .02, -5.1)); f.push(bx(4.8, .3, .3, 0, .05, -10.2)); for (let i = 0; i < 4; i++) f.push(bx(4.5, .06, .2, 0, .02, -1.4 - i * 2.6)); const b = new THREE.Group(); b.add(m, mesh(f, gold)); b.position.set(0, 0, Z.pitA); scene.add(b); return b })()
  { const g = []; for (const s of [-1, 1]) g.push(bx(1.6, 10, 1.8, s * 3.4, 5, Z.pitA + .7), bx(2, .7, 2.2, s * 3.4, 9.9, Z.pitA + .7)); g.push(bx(8.8, 1.3, 1.5, 0, 10.6, Z.pitA + .7)); scene.add(mesh(g, stone)); const d = []; for (const s of [-1, 1]) d.push(cy(.62, .62, .5, s * 2.3, 9.4, Z.pitA - .3, 0, 0, 1.5708, 24)); scene.add(mesh(d, goldW)) }
  const NL = 30, chain = instances(linkG, E({ obj: 1, metal: 1 }), Array.from({ length: NL * 2 }, () => ({ p: [0, 0, 0] }))); scene.add(chain)
  gate(-82, arch(new THREE.Path(), 3.6, 6.6), 1.6)
  // 4. the turning lock: a slot in the wheel, a slot in the plate behind it
  const LY = 3.6, slot = () => { const p = new THREE.Path(); p.moveTo(-1.05, -3.1); p.lineTo(1.05, -3.1); p.lineTo(1.05, -.75); p.absarc(0, -.75, 1.05, 0, Math.PI); p.closePath(); return p }
  gate(Z.g4 - .2, pathCircle(0, LY, 3.5), 1.4); ring(Z.g4 + .7, 3.45, 4.1, LY, .5)
  const lockM = E({ obj: 1, metal: 1 }, /* glsl */`if(an.z>.5){ float l=length(vL.xy), a=atan(vL.y,vL.x), fw=fwidth(l); c1=l; c2=a*2.; T+=.22*sin(a*2.+1.); float b=floor(l/.45); T+=(mod(b,2.)-.5)*.10;
    over=max(guil(vL.xy,2.75,.38,30.,fw),guil(vL.xy,1.55,.30,18.,fw)*step(0.,vL.y+.2)); if(l>2.3&&l<3.2||l<1.95&&l>1.15&&vL.y>-.2) T+=.25; if(abs(l-3.28)<.05||abs(l-2.2)<.05) over=1.; } else { c1=vL.z; c2=vL.x+vL.y; T-=.15; }`)
  const lock = (() => { const s = new THREE.Shape().absarc(0, 0, 3.48, 0, Math.PI * 2); s.holes.push(slot()); const g = new THREE.Group(); g.add(mesh([extr(s, .5, 48)], lockM)); const h = []; for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 6.2832; h.push(cy(.13, .13, .3, Math.cos(a) * 2.75, Math.sin(a) * 2.75, .3, 1.5708)) } h.push(geo(new THREE.SphereGeometry(.42, 20, 14), 0, .72, .25)); for (let i = 0; i < 3; i++) h.push(cy(.07, .07, 1.5, 0, 0, 0, 0, 0, i * 1.0472, 10).translate(0, .72, .5)); g.add(mesh(h, gold)); g.position.set(0, LY, Z.g4 + .5); scene.add(g); return g })()
  { const s = new THREE.Shape().absarc(0, 0, 3.55, 0, Math.PI * 2); s.holes.push(slot()); scene.add(mesh([extr(s, .5, 40)], E({ obj: 1, color: '#d9d2bd' }, 'if(an.z>.5){ c1=length(vL.xy); c2=atan(vL.y,vL.x)*2.; T-=.25; }'), 0, LY, Z.g4 - .1)) }
  // the wheel of sixteen tools
  const WY = 5.9, WR = 4.3; gate(Z.wh - .6, pathCircle(0, WY, 5.75), 1, 12.4); ring(Z.wh + .1, 5.7, 6.2, WY, .4)
  const wheel = new THREE.Group(); wheel.position.set(0, WY, Z.wh); scene.add(wheel)
  { const g = [new THREE.TorusGeometry(5.25, .2, 8, 72).toNonIndexed(), new THREE.TorusGeometry(2.1, .13, 8, 48).toNonIndexed(), cy(.95, .95, .7, 0, 0, 0, 1.5708, 0, 0, 32), cy(.5, .62, 1.1, 0, 0, .1, 1.5708, 0, 0, 24)]; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; g.push(cy(.055, .075, 4.5, Math.cos(a) * 3, Math.sin(a) * 3, 0, 0, 0, a - 1.5708, 8)); g.push(bx(.55, .5, .5, Math.cos(a + .196) * 5.4, Math.sin(a + .196) * 5.4, 0, 0, 0, a + .196)) }
    wheel.add(mesh(g, E({ obj: 1, metal: 1 }, 'if(an.z>.5){ c1=length(vL.xy); c2=atan(vL.y,vL.x)*3.; } else { c1=vL.z; c2=length(vL.xy); }'))) }
  const toolTex = canvasTex(1600, 1120, (g) => { TOOLS.forEach((t, i) => { const x = i % 4 * 400, y = (i / 4 | 0) * 280; g.fillStyle = '#0c1020'; g.fillRect(x, y, 400, 280); g.strokeStyle = '#c79650'; g.lineWidth = 12; g.strokeRect(x + 12, y + 12, 376, 256); g.lineWidth = 2; g.strokeRect(x + 26, y + 26, 348, 228); g.fillStyle = '#f6f6f6'; g.textAlign = 'center'; g.textBaseline = 'middle'; const l = t.split('|'); g.font = `700 ${l.some(q => q.length > 10) ? 54 : 64}px ${SERIF}`; l.forEach((q, k) => g.fillText(q, x + 200, y + 144 + (k - (l.length - 1) / 2) * 68)) }) })
  const plates = instances(new THREE.PlaneGeometry(1.24, .87), ink({ map: toolTex, raw: 1, defs: '', glsl: 'float k=floor(vTint.r*255./15.+.5); vec2 c=vec2(mod(k,4.),3.-floor(k/4.)); col=texture(uMap,(c+vUv2)/4.).rgb;' }), TOOLS.map((_, i) => ({ p: [0, 0, 0], c: new THREE.Color(i * 15 / 255, 0, 0) }))); scene.add(plates)
  const barG = mergeGeometries([cy(.045, .045, 1.15, 0, 0, 0, 0, 0, 1.5708, 10), geo(new THREE.SphereGeometry(.085, 10, 8), -.58, 0, 0), geo(new THREE.SphereGeometry(.085, 10, 8), .58, 0, 0), bx(.05, .05, .5, 0, 0, -.25)]), bars = instances(barG, gold, TOOLS.map(() => ({ p: [0, 0, 0] }))); scene.add(bars)
  // 5. bolts
  { const p = new THREE.Path(); p.moveTo(-2.9, -.5); p.lineTo(2.9, -.5); p.lineTo(2.9, 7.3); p.lineTo(-2.9, 7.3); p.closePath(); gate(Z.g5, p, 1.7); const f = []; for (const s of [-1, 1]) f.push(bx(.4, 7.6, 1.95, s * 3, 3.6, 0)); f.push(bx(6.4, .45, 1.95, 0, 7.4, 0)); scene.add(mesh(f, gold, 0, 0, Z.g5)) }
  const boltG = mergeGeometries([cy(.41, .41, 3.6, 1.95, 0, 0, 0, 0, 1.5708, 26), cy(.41, .28, .16, .08, 0, 0, 0, 0, 1.5708, 26), cy(.445, .445, .12, .75, 0, 0, 0, 0, 1.5708, 26)])
  const bolts = instances(boltG, E({ obj: 1, metal: 1 }, 'c1=vL.x+(1.-fc)*.12; c2=vL.y+vL.z; T+=(fc-.6)*.35; if(an.x>.6){ c1=length(vL.yz); T+=.2; }'), Array.from({ length: 16 }, () => ({ p: [0, 0, 0] }))); scene.add(bolts)

  // ---------------------------------------------------------------- the ledger, the lever, the four kinds of evidence
  const book = new THREE.Group(); book.position.set(0, 2.1, Z.book); book.rotation.x = -.62; scene.add(book)
  const cover = [bx(7.1, 4.0, .16, 0, 0, -.42)], leaf = []; for (const s of [-1, 1]) leaf.push(bx(3.36, 3.7, .3, s * 1.72, 0, -.15))
  book.add(mesh(cover, E({ obj: 1, metal: 1 })), mesh(leaf, E({ obj: 1 }, 'T+=.25;')))
  const page = (title, sub) => canvasTex(1024, 1130, (g, w, h) => { g.fillStyle = '#f8f4e6'; g.fillRect(0, 0, w, h); g.globalAlpha = .55; guilCanvas(g, w / 2, 120, 88, 26, 14, '#c79650', 1.8); g.globalAlpha = 1; g.strokeStyle = '#1d3461'; g.lineWidth = 3; g.strokeRect(30, 30, w - 60, h - 60); g.strokeRect(40, 40, w - 80, h - 80); g.fillStyle = '#0b0c14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 150px ${SERIF}`; g.lineWidth = 26; g.strokeStyle = '#f8f4e6'; g.strokeText(title, w / 2, 132); g.fillText(title, w / 2, 132); g.font = `600 45px ${SERIF}`; g.fillStyle = '#1d3461'; sub.split('|').forEach((s, i) => g.fillText(s, w / 2, 900 + i * 62)) })
  const leafP = (x, t, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.53), ink({ pat: 4, raw: 1, map: t })); m.position.set(x, 0, .02); const s = new THREE.Mesh(new THREE.PlaneGeometry(2.86, 1.79), ink({ pat: 4, raw: 1, map: p })); s.position.set(x, .06, .03); book.add(m, s); return s }
  const sWas = shot('sysbastion/st-03.webp'), sNow = shot('sysbastion/st-04.webp'), sBack = shot('sysbastion/st-07.webp')
  leafP(-1.72, page('Was', 'Every switch off. Every door open.|I write it down first.'), sWas); const nowP = leafP(1.72, page('Now', 'Every switch on. Every door shut.|The old value stays on the left.'), sNow)
  scene.add(mesh([bx(4.6, .5, 2.6, 0, .25, 0), bx(3.2, 1.1, .9, 0, .95, -.45), bx(2.2, .3, 1.5, 0, .6, .2)], stone, 0, 0, Z.book - .3))
  const LP = V(0, .84, Z.book + 3.05), lever = new THREE.Group(); lever.position.copy(LP); scene.add(lever)
  lever.add(mesh([cy(.035, .045, .72, 0, .36, 0), cy(.036, .036, .66, 0, .74, 0, 0, 0, 1.5708), geo(new THREE.SphereGeometry(.06, 16, 12), .35, .74, 0), geo(new THREE.SphereGeometry(.06, 16, 12), -.35, .74, 0)], gold))
  scene.add(mesh([cy(.17, .17, .16, 0, 0, 0, 0, 0, 1.5708, 26), bx(.2, .86, .26, 0, -.45, 0), bx(.46, .1, .46, 0, -.8, 0)], gold, LP.x, LP.y, LP.z))
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.62, .2), ink({ pat: 4, raw: 1, map: canvasTex(620, 200, (g, w, h) => { g.fillStyle = '#0c1020'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c79650'; g.lineWidth = 12; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#f0c27a'; g.font = `900 112px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Restore', w / 2, 104) }) })); m.position.set(LP.x, LP.y - .08, LP.z + .2); m.rotation.x = -.35; scene.add(m) }
  const EV = [['Policy value', -7], ['Journal', -3.1], ['Readback', 3.1], ['Runtime denial', 7]], ballL = [], rods = [], evZ = -161
  EV.forEach(([name, x], c) => { for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * 6.283; rods.push(cy(.045, .045, 11, x + Math.cos(a) * 1.25, 6, evZ + Math.sin(a) * 1.25, 0, 0, 0, 6)) } for (const y of [.5, 4, 7.5, 11.4]) rods.push(geo(new THREE.TorusGeometry(1.27, .11, 6, 28), x, y, evZ, 1.5708)); const t = canvasTex(640, 170, (g, w, h) => { g.fillStyle = '#f8f4e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#0b0c14'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#1d3461'; g.font = `800 78px ${SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, 90) }), m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, .82), ink({ pat: 4, raw: 1, map: t })); m.position.set(x, 8.5, evZ + 1.45); scene.add(m)
    const n = [20, 28, 24, 16][c]; for (let i = 0; i < n; i++) ballL.push({ x: x + (r() - .5) * 1.4, z: evZ + (r() - .5) * 1.4, y: .7 + (i / 3 | 0) * .62 + r() * .12, t0: .865 + i / n * .05 + r() * .008 }) })
  scene.add(mesh(rods, goldW)); const balls = instances(new THREE.SphereGeometry(.43, 16, 11), E({ obj: 1 }, 'c1=vL.y+vL.x*.3; c2=vL.x; if(vId>.45){ pap=vec3(.788,.855,.973);} if(vId>.7){ pap=vec3(.78,.59,.31);} T+=.30; haze=.4;'), ballL.map(b => ({ p: [b.x, b.y, b.z] }))); scene.add(balls)

  // ---------------------------------------------------------------- the run, keyed on story time
  const path = track([ // s, x, y, z, rx, ry, rz, fov
    [0, 0, 1.66, 4, -.02, 0, 0, 82], [.05, 0, 1.66, -4, .02, .02, 0, 88], [.12, .1, 1.66, -15, .06, 0, .03, 92], [.15, .1, 1.3, -19.4, .10, 0, .12, 94], [.175, 0, .52, -22.6, .30, -.02, .20, 98], [.2, 0, .46, -25.8, .20, -.05, .16, 96], [.218, 0, .9, -28.2, .02, -.5, .0, 86], [.240, .1, 1.55, -30.6, .02, -2.95, -.1, 80], [.278, .1, 1.62, -32.4, .05, -3.12, .05, 74], [.298, .1, 1.64, -34.6, .0, -.5, .08, 84], [.31, 0, 1.66, -36.4, .05, 0, 0, 88],
    [.345, 0, 1.75, -42.4, .14, 0, 0, 90], [.358, 0, 2.7, -44.8, .12, 0, 0, 90], [.372, .0, 3.45, -47.2, .0, 0, .10, 96], [.385, .0, 3.35, -49.4, -.22, 0, .22, 98], [.40, 0, 1.5, -52.2, -.2, 0, .06, 88], [.415, 0, 1.6, -54.6, .05, .02, 0, 86], [.45, 0, 1.68, -61.5, .10, 0, 0, 92],
    [.468, 0, 2.3, -65.4, .26, 0, .02, 92], [.495, 0, 4.9, -71.6, .20, 0, -.03, 94], [.508, 0, 6.6, -73.6, -.14, .02, -.08, 100], [.528, 0, 4.6, -77.2, -.42, 0, .05, 98], [.540, 0, 1.0, -79.0, -.25, .1, .02, 84], [.553, .1, 1.45, -79.5, .10, 2.95, -.06, 80], [.590, .1, 1.62, -80.3, .16, 3.12, .04, 76], [.606, 0, 1.64, -83.0, .02, .4, .08, 84],
    [.62, -.1, 1.66, -88, .06, 0, 0, 88], [.645, .1, 1.78, -95, .06, 0, .06, 88], [.658, .62, 1.95, -97.6, .0, -.06, .42, 92], [.668, .5, 1.85, -99.4, .0, 0, .40, 92], [.682, 0, 1.66, -103.5, .1, 0, .0, 86], [.702, 0, 1.7, -111.5, .24, 0, 0, 84], [.715, 0, 1.85, -113.5, .24, 0, 0, 84],
    [.80, 0, 1.85, -113.5, .16, 0, 0, 84], [.812, .7, 1.75, -115.4, .0, -.05, -.05, 90], [.828, .2, 1.62, -119, .02, 0, 0, 86], [.855, 0, 1.66, -127, .04, .06, 0, 90], [.868, -.02, 1.62, -131.6, .02, .55, -.10, 88], [.880, .0, 1.6, -133.4, .0, .95, -.16, 86], [.892, .0, 1.62, -135.6, .02, .4, .06, 88], [.905, 0, 1.66, -138.5, .20, 0, 0, 84], [.93, 0, 1.68, -145.4, .22, 0, 0, 80], [.955, 0, 1.92, -148.45, .02, 0, 0, 78], [.97, .0, 1.94, -148.5, -.10, 0, 0, 74], [1, .0, 1.84, -148.1, -.15, 0, -.05, 70]])
  const run = [.27, -.26, -.5, .7, .25, -.95, ...P.fist], hrun = [.27, -.24, -.5, .55, .2, -.7, .5, .55, .6, .7, .6, .3]
  const HR = track([[0, ...hrun], [.13, ...run], [.158, .30, .02, -.55, 1.1, .1, -.1, ...P.open], [.2, .22, .12, -.5, 1.45, .2, .1, ...P.open], [.222, .34, -.1, -.5, .7, .1, -.4, ...P.open], [.25, .40, -.10, -.55, .9, -.1, -.5, ...P.open], [.275, .36, -.14, -.52, .9, .1, -.4, ...P.open], [.305, ...run], [.345, ...run],
    [.362, .13, -.02, -.52, .25, .25, -.5, ...P.reach], [.385, .11, .02, -.62, .1, .2, -.5, ...P.reach], [.398, .2, -.26, -.5, .3, .1, -.1, ...P.open], [.42, ...run], [.485, ...run], [.505, .42, .12, -.5, .9, -.2, -.5, ...P.open], [.528, .36, .0, -.52, .5, 0, -.3, ...P.open], [.541, .2, -.2, -.5, .2, .1, 0, ...P.open], [.56, .38, -.12, -.52, .9, 0, -.5, ...P.open], [.58, .34, -.16, -.5, .9, .1, -.5, ...P.open], [.605, ...run], [.64, ...run],
    [.655, .34, .04, -.5, 1.25, -.15, -.1, ...P.open], [.668, .34, .0, -.42, 1.2, -.3, -.1, ...P.open], [.685, ...run], [.70, .2, .0, -.6, .7, .1, -.1, ...P.reach], [.81, .2, .0, -.6, .7, .1, -.1, ...P.reach], [.83, ...run], [.852, ...run], [.868, .16, .0, -.62, 1.25, -.1, .1, ...P.open], [.884, .12, .0, -.58, 1.25, -.1, .1, ...P.open], [.9, ...run], [.94, ...hrun], [.958, .24, -.1, -.6, .5, .1, -.2, ...P.reach], [1, .24, -.2, -.5, .4, .1, -.2, ...P.grip]])
  const HL = track([[0, ...hrun], [.13, ...run], [.16, .34, -.24, -.5, .1, .1, .1, ...P.open], [.2, .36, -.24, -.46, .0, .1, .15, ...P.open], [.222, .32, -.24, -.5, .1, .1, 0, ...P.open], [.25, .36, -.08, -.52, .9, 0, -.5, ...P.open], [.275, .33, -.16, -.52, .9, .1, -.4, ...P.open], [.305, ...run], [.345, ...run],
    [.362, .12, -.04, -.55, .25, .25, -.5, ...P.reach], [.385, .10, .0, -.64, .1, .2, -.5, ...P.reach], [.398, .2, -.25, -.5, .3, .1, -.1, ...P.open], [.42, ...run], [.485, ...run], [.505, .44, .06, -.5, .9, -.2, -.5, ...P.open], [.528, .38, .04, -.52, .5, 0, -.3, ...P.open], [.541, .22, -.2, -.5, .2, .1, 0, ...P.open], [.56, .36, -.1, -.52, .9, 0, -.5, ...P.open], [.58, .36, -.15, -.5, .9, .1, -.5, ...P.open], [.605, ...run], [.64, ...run],
    [.655, .24, -.22, -.5, .8, .2, -.6, ...P.fist], [.668, .24, -.22, -.5, .8, .2, -.6, ...P.fist], [.685, ...run], [.70, .2, .0, -.6, .7, .1, -.1, ...P.reach], [.81, .2, .0, -.6, .7, .1, -.1, ...P.reach], [.83, ...run], [.852, ...run], [.868, .26, -.24, -.45, .9, .3, -.8, ...P.fist], [.884, .26, -.24, -.45, .9, .3, -.8, ...P.fist], [.9, ...run], [.94, ...hrun], [.96, .32, -.16, -.6, .1, .1, 0, ...P.open], [1, .33, -.18, -.58, .1, .1, .05, ...P.open]])
  // each gate shuts in its own way
  const gPort = track([[.09, 5.4], [.105, 4.2], [.11, 4.3], [.14, 2.7], [.146, 2.8], [.185, 1.05], [.225, .85], [.252, .75], [.260, -.1], [1, -.1]])
  const gIris = track([[.27, 3.35], [.30, 2.7], [.33, 2.0], [.374, 1.02], [.392, .82], [.42, 0], [1, 0]])
  const gBr = track([[.40, 0], [.43, .02], [.468, .20], [.50, .46], [.53, .75], [.565, 1.45], [.572, 1.52], [1, 1.52]])
  const gLock = track([[.58, 0], [.60, .02], [.625, .22], [.655, .34], [.672, .44], [.70, 1.57], [1, 1.57]])
  const gBolt = track([[.79, 5.8], [.81, 4.6], [.84, 2.4], [.876, 1.05], [.888, .95], [.905, 0], [1, 0]])
  const orbit = s => ss(.712, .797, s) * .35 + clamp((s - .715) / .08) * .65   // turns of the wheel you ride
  const leverA = track([[.955, -.42], [.968, -.42], [.985, .06], [.995, .62], [1, .62]])
  const clock = track([[0, 0], [.03, .035], [.138, .225], [.190, .288], [.330, .545], [.378, .592], [.588, .93], [.625, .966], [.655, 1], [.685, 1], [.71, .955], [.885, .02], [.905, 0], [1, 0]]) // u to s
  const uOf = (s, back) => { let a = back ? .685 : 0, b = back ? .905 : .655; for (let i = 0; i < 30; i++) { const m = (a + b) / 2, c = clock(m)[0]; if ((c < s) !== !!back) a = m; else b = m } return a }
  const zAt = s => path(s)[2]; const sOf = z => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; zAt(m) > z ? a = m : b = m } return a }

  // rubble: thrown out as each gate moves, and put back when the clock turns
  const RUB = [], PUF = [], K = 26, burst = (n, s0, z, dir, y0, y1, w, np = 6) => { for (let i = 0; i < n; i++) { const sd = r() > .5 ? 1 : -1; RUB.push({ t0: s0 + r() * .035, p: [sd * (w * .35 + r() * w * .65), y0 + r() * (y1 - y0), z + dir * .7], v: [sd * (r() * 2.4 - .5), r() * 3, dir * (1 + r() * 4)], s: .12 + r() * r() * .55, a: [r() * 6, r() * 6, r() * 6], w: r() * 5 - 2 }) } for (let i = 0; i < np; i++) { const sd = i % 2 ? 1 : -1; PUF.push({ t0: s0 + r() * .02, p: [sd * (w * .75 + r() * 2.5), .3 + r() * 1.4, z + dir * (1 + r() * 2)], s: .5 + r() * .8, d: dir }); for (let q = 0, b = PUF[PUF.length - 1]; q < 3; q++) PUF.push({ t0: b.t0 + r() * .01, p: [b.p[0] + (r() - .5) * 1.3, b.p[1] + r() * .5 - .1, b.p[2] + (r() - .5) * .9], s: b.s * (.4 + r() * .4), d: dir }) } }
  burst(30, .10, Z.g1, 1, 5, 9, 5, 8); burst(26, .258, Z.g1, -1, .2, 5, 4.5, 12); burst(26, .29, Z.g2 + .7, 1, 4, 9, 5, 6); burst(20, .565, Z.pitA - .2, -1, 5, 10, 4.5, 12); burst(24, .61, Z.g4 + .4, 1, 5, 9, 5, 6); burst(20, .70, Z.wh, 1, 8, 12, 6, 4); burst(26, .815, Z.g5, 1, 5, 9, 5, 6)
  for (let i = 0; i < 100; i++) { const z = -6 - r() * 132, x = (r() > .5 ? 1 : -1) * (2 + r() * 5.5); if (Math.abs(z + 69) < 6) continue; RUB.push({ t0: sOf(z) - .085 - r() * .02, p: [x + Math.sign(x) * 1.3, 17 + r() * 4, z], v: [r() - .5, 0, r() - .5], s: .2 + r() * .55, a: [r() * 6, r() * 6, r() * 6], w: r() * 4 - 2 }) }
  const rubM = instances(rockGeo(), E({ obj: 1 }, 'c1=dot(vL,normalize(vNl.zxy+.1)); c2=dot(vL,normalize(cross(vNl,vNl.zxy+.1))); T+=.05;'), RUB.map(() => ({ p: [0, -50, 0] }))), pufM = instances(new THREE.IcosahedronGeometry(1, 2), E({ obj: 1 }, 'c1=vL.y+vL.x*.35+(1.-fc)*.3; c2=vL.x-vL.y*.3; T=.18+.85*fc*smoothstep(-.9,.7,N.y*.7+N.x*.5); haze=.3;'), PUF.map(() => ({ p: [0, -50, 0] }))); scene.add(rubM, pufM)

  // ---------------------------------------------------------------- lettering
  const so = { font: 'Dela Gothic One', fill: '#f8f4e6', fill2: '#c79650', line: '#0b0c14', out: '#f8f4e6', depth: 22, size: 250, slant: -.1 }
  const st = (t, h, x, y, z, o = {}, ry = 0, par = scene) => { const m = sticker(sfxTex(t, { ...so, ...o }), h); m.position.set(x, y, z); m.rotation.y = ry; par.add(m); return m }
  const S1 = st('RRRATTLE', 1.7, 4.9, 2.7, Z.g1 + 1.6), S2 = st('KLANG!', 2.3, .9, 3.1, Z.g1 - 2.2, { seed: 8 }, Math.PI), S3 = st('SHHNK', 1.9, 5.9, 4.6, Z.g2 + 1.6, { seed: 5 }), S4 = st('CREEEAK', 1.8, 4.3, 3.2, Z.pitA - 3, { seed: 9 }), S5 = st('BOOM!', 2.6, -.4, 3.6, Z.pitA - 7, { seed: 14 }, Math.PI), S6 = st('TOK TOK TOK', 1.5, -5.9, 5.7, Z.g4 + 1.6, { seed: 4, grow: .2 }), S7 = st('WHIRRR', 1.5, 0, WY, Z.wh + 1.2, { seed: 21 }), S8 = st('THUD THUD', 1.8, 5.6, 4.4, Z.g5 + 1.6, { seed: 31, grow: .2 }), S9 = st('CHUNK!', .42, .62, .22, -1.5, { seed: 11 }, 0, cam)
  // the journal card held up beside you while time runs back
  const cardC = document.createElement('canvas'); cardC.width = 620; cardC.height = 640; const cardT = new THREE.CanvasTexture(cardC); cardT.anisotropy = 8; let cardS = ''
  const drawCard = st => { if (st === cardS) return; cardS = st; const g = cardC.getContext('2d'), w = 620, h = 640; g.fillStyle = '#f8f4e6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#0b0c14'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.fillStyle = '#0c1020'; g.fillRect(14, 14, w - 28, 134); g.fillStyle = '#f0c27a'; for (const x of [44, 104]) { g.beginPath(); g.moveTo(x + 60, 38); g.lineTo(x, 81); g.lineTo(x + 60, 124); g.fill() } g.font = `900 82px ${SERIF}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('Restore', 206, 82); SHORT.forEach((n, i) => { const y = 200 + i * 92, back = st[i] === '1'; g.fillStyle = back ? '#dfe8fb' : '#f8f4e6'; g.fillRect(16, y - 45, w - 32, 90); g.fillStyle = '#0b0c14'; g.fillRect(16, y + 45, w - 32, 2); g.font = `700 50px ${SERIF}`; g.fillText(n, 38, y + 2); g.font = `900 56px ${SERIF}`; g.fillStyle = back ? '#1d3461' : '#8d8470'; g.fillText(back ? 'open' : 'shut', 440, y) }); cardT.needsUpdate = true }
  drawCard('00000'); const card = new THREE.Mesh(new THREE.PlaneGeometry(.31, .32), ink({ pat: 4, raw: 1, map: cardT })); cam.add(card)
  const dialT = canvasTex(420, 420, (g, w) => { const c = w / 2; g.fillStyle = '#0b0c14'; g.beginPath(); g.arc(c, c, 206, 0, 7); g.fill(); g.fillStyle = '#c79650'; g.beginPath(); g.arc(c, c, 194, 0, 7); g.fill(); g.fillStyle = '#f8f4e6'; g.beginPath(); g.arc(c, c, 168, 0, 7); g.fill(); guilCanvas(g, c, c, 92, 34, 12, '#c79650', 1.5); g.fillStyle = '#0b0c14'; for (let i = 0; i < 12; i++) { g.save(); g.translate(c, c); g.rotate(i * Math.PI / 6); g.fillRect(-5, -164, 10, i % 3 ? 22 : 38); g.restore() } })
  const dial = new THREE.Group(), dfa = new THREE.Mesh(new THREE.PlaneGeometry(.2, .2), ink({ pat: 4, raw: 1, map: dialT })), hm = ink({ color: '#0b0c14', raw: 1 }), h1 = new THREE.Group(), h2 = new THREE.Group(); h1.add(box(.009, .072, .002, hm, 0, .03, .004)); h2.add(box(.012, .048, .002, hm, 0, .02, .006)); dial.add(dfa, h1, h2); cam.add(dial)
  ;[card, dfa, h1.children[0], h2.children[0]].forEach((m, i) => { m.renderOrder = 10 + i; m.material = m.material.clone(); m.material.depthTest = false }); card.material.uniforms.uMap.value = cardT; dfa.material.uniforms.uMap.value = dialT

  // ---------------------------------------------------------------- you
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const legs = new THREE.Group(); cam.add(legs); { const tr = ink({ color: '#2a2f9e', id: 2.3 }), bt = ink({ color: '#1a1430', id: 2.7 }), so2 = ink({ color: '#fff6e4', id: 2.8 }); for (const s of [-1, 1]) { const g = new THREE.Group(); const c = cyl(.085, .12, .8, tr, 0, .0, .42); c.rotation.x = 1.45; g.add(c, rbox(.13, .24, .13, .05, bt, 0, .04, -.02), rbox(.12, .28, .035, .015, so2, 0, .05, -.1)); g.position.set(s * .17, s * .03, s * .1); g.rotation.set(-.25, -s * .1, -s * .12); legs.add(g) } }
  // the box: the dark case that Aegis opens in the next chapter; that everything folds down into
  const caseG = new THREE.Group(); cam.add(caseG); const CA = ink({ color: '#2b3340', id: 2.6 }), CB = ink({ color: '#232a35', id: 2.65 }), CD = ink({ color: '#151a22', id: 2.75 }), CG = ink({ color: '#35e0ee', glow: .6, id: 2.85 })
  const parts = [[rbox(.19, .042, .125, .012, CA, 0, .027, 0), [0, 1, .2]], [rbox(.19, .05, .125, .012, CB, 0, -.024, 0), [.3, -1, .1]], [rbox(.182, .006, .118, .002, CD, 0, .003, 0), [-1, .3, .3]], [rbox(.042, .034, .012, .004, CG, 0, .004, .064), [0, .1, 1]], [rbox(.012, .07, .09, .004, CD, -.093, 0, 0), [-1, 0, 0]], [rbox(.012, .07, .09, .004, CD, .093, 0, 0), [1, .1, 0]]].map(([m, d]) => { caseG.add(m); m.home = m.position.clone(); m.dir = V(...d).normalize(); return m })

  // ---------------------------------------------------------------- frame by frame
  const o3 = new THREE.Object3D(), v1 = V(0, 0, 0), v2 = V(0, 0, 0), qq = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ')
  const put = (m, i) => { o3.updateMatrix(); m.setMatrixAt(i, o3.matrix) }
  const lerpK = (a, b, k) => a.map((x, i) => mix(x, b[i], k))
  let sq = 1; const hold = (side, wp, rx, ry, rz, pose) => { v1.copy(wp); cam.worldToLocal(v1); eu.set(rx, ry * side, rz * side); v2.set(0, -.034, -.092).applyEuler(eu); v1.sub(v2); return [v1.x * side / sq, v1.y, v1.z, rx, ry, rz, ...pose] }
  const boxR = [.128, -.135, -.40, .25, .42, -1.25, .42, .46, .5, .55, .35, .15]
  const w = {
    scene, cam, hands: [R, L], style: styleMaterial(STYLE), fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 }, rig: {},
    cap: { bg: '#f8f4e6', fg: '#0b0c14', line: '#0b0c14', drop: '#c79650' },
    captions: [
      [.03, .115, 'tr', 'SysBastion. The house rule is on the wall: deny by default.'],
      [.145, .225, 'br', 'Five ways into a Windows PC. Every one is closing. Some of them on me.'],
      [.265, .345, 'tr', 'A connection going out? Not today.'],
      [.375, .435, 'br', 'Four down. Mind the elbows.'],
      [.445, .53, 'tr', 'Sixteen Windows tools on one wheel. I only wanted to walk past.'],
      [.555, .648, 'tl', 'All five shut, and every change is in the journal. So the way back is one lever.'],
      [.70, .79, 'tl', 'Restore reads the journal backwards. Every old value goes home.'],
      [.80, .875, 'tl', 'Even the dust knows where it lived.'],
      [.915, .985, 'tr', 'Exactly as it was. And one small box.'],
    ],
    update(u, t, tick, rig) {
      SH.uInkK.value = w.style.uniforms.uPx.value || 1; sq = clamp(cam.aspect / 1.45, .52, 1.06)
      const s = clamp(clock(u)[0]), back = u > .675, rew = ss(.683, .69, u) * (1 - ss(.888, .9, u)), end = ss(.893, .93, u)
      const k = path(s).slice(), turn = s > .705 && s < .81 ? orbit(s) : s >= .81 ? 1 : 0, ph = turn * Math.PI * 2, on = ss(.700, .714, s) * (1 - ss(.797, .806, s))
      k[0] += Math.sin(ph) * WR * on; k[1] += (1 - Math.cos(ph)) * WR * on; k[4] += .30 * Math.sin(ph) * on; k[3] += (Math.cos(ph) - 1) * .22 * on; k[5] += Math.sin(ph) * .5 * on
      k[3] = mix(k[3], -.13, end); k[6] = mix(k[6] + rew * 6, 66, end)
      cam.position.set(k[0], k[1], k[2]); cam.rotation.set(k[3], k[4], k[5] + rew * Math.sin(tick * 2.4) * .02, 'YXZ'); cam.fov = k[6]; cam.updateMatrixWorld(true)
      // legs under you
      const air = Math.max(ss(.148, .165, s) * (1 - ss(.205, .222, s)), ss(.34, .352, s) * (1 - ss(.395, .405, s)), ss(.49, .5, s) * (1 - ss(.538, .55, s)), ss(.7, .712, s) * (1 - ss(.805, .815, s))), stop = Math.max(ss(.225, .24, s) * (1 - ss(.27, .295, s)), ss(.545, .555, s) * (1 - ss(.575, .6, s)), ss(.935, .955, s))
      rig.stride = (4 - k[2]) / 2.5; rig.step = ss(.004, .02, s) * (1 - air) * (1 - stop) * 1.1; rig.wind = (.3 + rew * .5) * (1 - air * .4) * (1 - stop) * ss(.003, .02, s); rig.engine = 0
      // the gates
      port.position.y = gPort(s)[0] + (s > .09 && s < .255 ? Math.sin(s * 900) * .02 : 0)
      const ir = gIris(s)[0]; for (let i = 0; i < NB; i++) { const a = i / NB * 6.2832 + (3.35 - ir) * .42; o3.rotation.set(0, .035, a); const rr = ir - .12; o3.position.set(-Math.sin(a) * rr, IY + Math.cos(a) * rr, Z.g2 + (i - NB / 2) * .03); o3.scale.setScalar(1); put(blades, i) } blades.instanceMatrix.needsUpdate = true
      const br = gBr(s)[0]; bridge.rotation.x = br
      for (let c = 0; c < 2; c++) { const x = c ? 2.2 : -2.2, ax = c ? 2.3 : -2.3, ty = Math.sin(br) * 10 + .2, tz = Z.pitA - Math.cos(br) * 10, sag = (1 - Math.min(1, br * 2)) * .9; for (let i = 0; i < NL; i++) { const f = (i + .5) / NL, dy = ty - 9.4, dz = tz - Z.pitA + .3, len = Math.hypot(dy, dz) / NL; o3.position.set(mix(ax, x, f), 9.4 + dy * f - Math.sin(f * Math.PI) * sag, Z.pitA - .3 + dz * f); o3.rotation.set(Math.atan2(dz, dy), i % 2 ? 1.57 : 0, 0); o3.rotation.order = 'XYZ'; o3.scale.set(1, len / .34, 1); put(chain, c * NL + i) } } chain.instanceMatrix.needsUpdate = true; o3.scale.setScalar(1)
      const lk = gLock(s)[0]; lock.rotation.z = lk + (s > .6 && s < .69 ? Math.max(0, Math.sin(s * 420)) * .025 : 0)
      const wa = ph + (s < .705 ? -(.705 - s) * 9 : s > .803 ? ss(.803, .815, s) * .196 + Math.max(0, s - .815) * 4 : 0); wheel.rotation.z = wa
      for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i / 16 * 6.2832 + wa; o3.rotation.set(0, 0, 0); o3.position.set(Math.cos(a) * 3.3, WY + Math.sin(a) * 3.3, Z.wh + .22); put(plates, i); o3.position.set(Math.cos(a) * WR, WY + Math.sin(a) * WR, Z.wh + .72); put(bars, i) } plates.instanceMatrix.needsUpdate = bars.instanceMatrix.needsUpdate = true
      const bg = gBolt(s)[0]; for (let i = 0; i < 16; i++) { const c = i & 1, lv = i >> 1, j = Math.max(0, bg - (bg > .1 && bg < 5.7 ? (h1f(i) - .3) * .5 * Math.min(1, bg - .1) : 0)) / 2; o3.rotation.set(0, c ? 0 : Math.PI, 0); o3.position.set(c ? j : -j, .46 + lv * .92, Z.g5); put(bolts, i) } bolts.instanceMatrix.needsUpdate = true
      const shutAt = [.18, .33, .47, .63, .84]; plq.forEach((m, i) => { m.material.uniforms.uMap.value = m.T[s > shutAt[i] ? 1 : 0] })
      for (let i = 0; i < RUB.length; i++) { const b = RUB[i]; let q = (s - b.t0) * K; const fl = b.s * .55, v0 = b.v[1], tl = (v0 + Math.sqrt(v0 * v0 + 19.6 * (b.p[1] - fl))) / 9.8; q = clamp(q, 0, tl); const sl = q / tl; o3.position.set(b.p[0] + b.v[0] * q, b.p[1] + v0 * q - 4.9 * q * q, b.p[2] + b.v[2] * q); o3.rotation.set(b.a[0] + b.w * q * 2, b.a[1] + b.w * q, b.a[2]); o3.scale.setScalar(Math.max(.001, b.s * ss(0, .12, sl))); put(rubM, i) } rubM.instanceMatrix.needsUpdate = true
      for (let i = 0; i < PUF.length; i++) { const b = PUF[i], q = Math.max(0, (s - b.t0) * K), g = 1 - Math.exp(-q * 2.2), e = g * (1 - ss(1.6, 3.6, q)); o3.position.set(b.p[0] * (1 + g * .25), b.p[1] + g * .9, b.p[2] + b.d * g * 2); o3.rotation.set(0, 0, 0); o3.scale.setScalar(Math.max(.001, b.s * e * .85)); put(pufM, i) } pufM.instanceMatrix.needsUpdate = true
      ballL.forEach((b, i) => { const q = Math.max(0, (s - b.t0) * K), y = Math.max(b.y, 13 - 6 * q * q); o3.position.set(b.x, q ? y : -9, b.z); o3.rotation.set(q, q * .7, 0); o3.scale.setScalar(1); put(balls, i) }); balls.instanceMatrix.needsUpdate = true
      const lv = leverA(s)[0]; lever.rotation.x = lv; lever.updateMatrixWorld(true); nowP.material.uniforms.uMap.value = u > .672 ? sBack : sNow

      // hands
      let a = HR(s).slice(), b = HL(s).slice(); const rn = Math.min(1, rig.step) * (1 - ss(.93, .95, s)), sw = Math.sin(rig.stride * Math.PI)
      const free = 1 - Math.max(ss(.345, .355, s) * (1 - ss(.4, .415, s)), ss(.64, .652, s) * (1 - ss(.67, .682, s)), ss(.69, .7, s) * (1 - ss(.81, .825, s)), ss(.855, .866, s) * (1 - ss(.888, .9, s))), j = rn * free
      a[1] += j * (sw * .13 + .06); a[2] -= j * sw * .16; a[3] += j * sw * .5; a[0] -= j * Math.max(0, sw) * .08; b[1] += j * (-sw * .13 + .06); b[2] += j * sw * .16; b[3] -= j * sw * .5; b[0] -= j * Math.max(0, -sw) * .08
      const gw = ss(.704, .714, s) * (1 - ss(.799, .807, s)); if (gw > 0) { const A = -Math.PI / 2 + wa, X = Math.cos(A) * WR, Y = WY + Math.sin(A) * WR; a = lerpK(a, hold(1, v0s(X + .24, Y, Z.wh + .72), .55, .1, -.1, P.grip), gw); b = lerpK(b, hold(-1, v0s(X - .24, Y, Z.wh + .72), .55, .1, -.1, P.grip), gw) }
      const gl = ss(.958, .967, s); if (gl > 0) { v3.set(.17, .74, 0); lever.localToWorld(v3); a = lerpK(a, hold(1, v3, .35 + lv * .5, .12, -.1, P.grip), gl); v3.set(-.17, .74, 0); lever.localToWorld(v3); b = lerpK(b, hold(-1, v3, .35 + lv * .5, .12, -.1, P.grip), gl) }
      if (end > 0) { const br2 = Math.sin(t * 1.4) * .003, q = [...boxR]; q[0] /= sq; q[1] += br2; a = lerpK(a, q, end); b = lerpK(b, q, end) }
      if (sq < .85) { const dv = mix(1, .9 / sq, ss(.35, .362, s) * (1 - ss(.39, .4, s))); a[0] *= dv; b[0] *= dv }
      w.kR = a; w.kL = b
      const lg = Math.max(ss(.150, .165, s) * (1 - ss(.208, .222, s)), ss(.497, .508, s) * (1 - ss(.535, .543, s))); legs.visible = lg > .02; legs.position.set(.02, mix(-1.3, -.52, lg), -1.02); legs.rotation.x = .16
      // the case comes together
      caseG.visible = u > .889; caseG.position.set(0, -.145 + Math.sin(t * 1.4) * .003, -.50); caseG.rotation.set(.30, .0 + Math.sin(t * .7) * .03, 0); caseG.scale.setScalar(.92)
      parts.forEach((m, i) => { const f = 1 - ss(.895 + i * .004, .925 + i * .006, u); m.position.copy(m.home).addScaledVector(m.dir, f * f * 1.6); m.position.z -= f * f * 3; m.rotation.set(f * 5 * m.dir.y, f * 6 * m.dir.x, f * 4) })
      // the plate turns to its negative from the lever outward, and folds back into the box
      if (u < .8) { SH.uNegC.value.copy(LP); SH.uNegR.value = Math.pow(ss(.654, .69, u), 2.2) * 260 } else { v3.copy(caseG.position); cam.localToWorld(v3); SH.uNegC.value.copy(v3); SH.uNegR.value = Math.pow(1 - ss(.893, .945, u), 2.4) * 260 }
      w.style.uniforms.uNg.value = SH.uNegR.value > 60 ? 1 : 0

      // lettering, mirrored when time runs back
      S1.pop(s, .100, .108, .16, tick, .06); S2.pop(s, .258, .264, .292, tick, -.08); S3.pop(s, .30, .315, .372, tick, -.08); S4.pop(s, .425, .445, .497, tick, .06); S5.pop(s, .570, .575, .600, tick, .08); S6.pop(s, .612, .628, .662, tick, -.05); S7.pop(s, .728, .738, .79, tick, .1); S8.pop(s, .826, .84, .874, tick, .05); S9.pop(u, .637, .643, .668, tick, .1)
      if (back) for (const m of [S1, S2, S3, S4, S5, S6, S7, S8]) m.scale.x *= -1
      const nar = Math.min(1, cam.aspect / 1.3), ty = Math.tan(cam.fov * Math.PI / 360), cd = 1.0, cs = ss(.684, .694, u) * (1 - ss(.884, .895, u)); card.visible = dial.visible = cs > .01
      card.position.set(ty * cam.aspect * cd * (cam.aspect < 1 ? .55 : .76), ty * cd * (cam.aspect < 1 ? .52 : .45), -cd); card.scale.setScalar(Math.max(.01, cs) * ty * 1.95 * mix(.62, 1, nar)); card.rotation.z = -.04 + ((tick * 7) % 3 - 1) * .006
      dial.position.set(card.position.x - .17 * card.scale.x, card.position.y - .2 * card.scale.x, -cd + .02); dial.scale.setScalar(card.scale.x * .8); h1.rotation.z = s * Math.PI * 2 * -26; h2.rotation.z = s * Math.PI * 2 * -4
      drawCard(GATES.map((_, i) => s < shutAt[i] ? '1' : '0').join(''))
      const fast = ss(.05, .12, s) * (1 - stop) * (1 - ss(.93, .95, s)); w.fx.lines = Math.max(fast * .28, ss(.35, .365, s) * (1 - ss(.39, .4, s)) * .8, ss(.495, .508, s) * (1 - ss(.53, .54, s)) * .85, rew * .72); w.fx.focus = [.5, .52]; w.fx.speed = 0
      w.fx.split = ss(.602, .618, u) * (1 - ss(.638, .648, u)); w.fx.ang = .22; w.fx.sz = [1.5, 1.12, 1.5]; w.fx.so = [.06, .08, 0, -.03, -.06, .08]
      w.fx.skew = Math.sin(u * 21) * 26 * (1 - end)
    },
    events: [],
  }
  const v3 = V(0, 0, 0), v4 = V(0, 0, 0), v0s = (x, y, z) => v4.set(x, y, z), h1f = i => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x) }
  scene.add(instances(BOX, goldW, frames))
  const F = (s, p, k) => w.events.push([uOf(s), p, k]), B = (s, p, k) => w.events.push([uOf(s, 1), p, k])
  F(.105, .35, 'snap'); F(.165, .5, 'land'); F(.260, .75, 'pass'); F(.374, .5, 'dash'); F(.403, .5, 'land'); F(.505, .45, 'jump'); F(.541, .8, 'land'); F(.572, .6, 'pass'); F(.628, .3, 'snap'); F(.655, .35, 'snap'); F(.714, .4, 'snap'); F(.808, .4, 'dash'); F(.876, .55, 'whiff'); F(.905, .5, 'pass')
  w.events.push([.6435, .9, 'smash'], [.686, .6, 'tunnel']); B(.89, .4, 'whiff'); B(.72, .35, 'scrub'); B(.57, .45, 'whiff'); B(.42, .35, 'scrub'); B(.26, .45, 'whiff'); w.events.push([.945, .3, 'snap'])
  return w
}
