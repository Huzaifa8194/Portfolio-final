// AeroNexus. Watercolour. One phone, one working day, seen from a wing made of canvas and sticks.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { ink, styleMaterial } from './print.js'
import { track, box, rbox, cyl, add, instances, BOX, rng, hand, P, sfxTex, sticker, canvasTex, board, shot, tube, ss, mix, clamp } from './kit.js'

// one mesh per material: a bus should not cost sixty draw calls
function press(g) { const by = new Map(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); g.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.material.uniforms.uRaw.value) { const k = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(n)) k.deleteAttribute(n); k.applyMatrix4(inv.clone().multiply(o.matrixWorld)); by.has(o.material) || by.set(o.material, []); by.get(o.material).push([o, k]) } }); for (const [m, l] of by) { l.forEach(([o]) => o.removeFromParent()); g.add(new THREE.Mesh(mergeGeometries(l.map(x => x[1])), m)) } return g }
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2
// ---------------------------------------------------------------- the lie of the land (metres, you fly towards -z)
const MAT = [10, -780], TOWN = [30, -1290], FENCE = 480, ROADY = 2, COAST = -2900
const rx = z => 46 * Math.sin(z * .0042) + 22 * Math.sin(z * .0091 + 1.3)
const rv = z => -250 + 80 * Math.sin(z * .0031 + .6) + 26 * Math.sin(z * .008)
const coast = x => COAST + 60 * Math.sin(x * .006) + 26 * Math.sin(x * .019 + 1)
function land(x, z) {
  const n = Math.sin(x * .0061 + 1) * Math.cos(z * .0052) + .5 * Math.sin(x * .013 + z * .009) + .32 * Math.sin(z * .021 - x * .017), dr = Math.abs(x - rx(z))
  let h = ROADY + ss(30, 380, dr) * (34 + n * 34) + ss(600, 1700, Math.abs(x)) * (150 + 90 * n)
  h = mix(h, 6, 1 - ss(190, 330, Math.hypot((x - MAT[0]) * .85, z - MAT[1]))); h = mix(h, 10, 1 - ss(190, 330, Math.hypot(x - TOWN[0], z - TOWN[1])))
  h -= (1 - ss(16, 60, Math.abs(x - rv(z)))) * 14 * ss(-2900, -2500, z)
  return mix(-14, h, ss(-70, 40, z - coast(x)))
}
const GEO = /* glsl */`
uniform float uDay;
float rx(float z){return 46.*sin(z*.0042)+22.*sin(z*.0091+1.3);}
float rv(float z){return -250.+80.*sin(z*.0031+.6)+26.*sin(z*.008);}
`
const LAND = /* glsl */`
  vec2 q=vW.xz; float wob=vn(q*.011)*26.; vec2 g=mat2(.94,-.34,.34,.94)*q+wob; g/=vec2(104.,72.); g.x+=h11(floor(g.y)+3.)*.8;
  vec2 k=floor(g), f=fract(g); float r=h21(k+.5), wash=fbm(q*.017); float fw=fwidth(q.x)+fwidth(q.y);
  col = r<.2?vec3(.60,.80,.28):r<.34?vec3(.36,.68,.38):r<.52?vec3(.98,.78,.24):r<.64?vec3(.98,.89,.52):r<.75?vec3(.72,.54,.84):r<.86?vec3(.22,.55,.42):vec3(.96,.55,.34);
  float a=r*6.283; float st=sin(dot(q,vec2(cos(a),sin(a)))*1.05+vn(q*.05)*2.); col=mix(col,col*vec3(.74,.80,.78),smoothstep(.1,.7,st)*smoothstep(3.2,.9,fw)*.85);
  float bd=min(min(f.x,1.-f.x)*104.,min(f.y,1.-f.y)*72.);
  col=mix(col,vec3(1.),smoothstep(8.,3.4,bd)*.65);                                  // paper left bare along the hedge
  float hw=2.2+2.4*vn(q*.09); float hedge=smoothstep(hw+.8,hw,bd);
  float wood=smoothstep(.52,.57,vn(q*.0052+7.)*.62+vn(q*.017)*.36+vW.y*.0010-.05); float bush=vn(q*.11); 
  col=mix(col,mix(vec3(.20,.47,.40),vec3(.42,.64,.36),bush),max(wood,hedge)); 
  col=pow(max(col,.03),vec3(.42+1.05*wash));
  float bl=wash-.55; col=pow(col,vec3(1.+.75*exp(-bl*55.)*step(0.,bl)));  // backrun
  // the geofence, painted on the ground
  float fr=length(q-vec2(${TOWN[0]}.,${TOWN[1]}.)); float an=atan(q.y+${-TOWN[1]}.,q.x-${TOWN[0]}.); float fen=smoothstep(4.,3.,abs(fr-${FENCE}.))*step(.35,fract(an*46.));
  col=mix(col,col*vec3(.80,1.,.95),step(fr,${FENCE}.)*.6); 
  // river
  float rd=abs(q.x-rv(q.y)); float riv=smoothstep(17.,14.,rd+vn(q*.05)*6.); col=mix(col,vec3(1.),smoothstep(24.,17.,rd)*.6); col=mix(col,mix(vec3(.36,.68,.84),vec3(.80,.94,.98),vn(vec2(q.x*.12,q.y*.02))),riv);
  // road
  float ro=abs(q.x-rx(q.y)); float rw=5.4; col=mix(col,vec3(.62,.80,.40),smoothstep(15.,9.,ro)*.8); col=mix(col,mix(vec3(.96,.90,.80),vec3(.84,.74,.70),vn(q*vec2(.7,.06))),smoothstep(rw+.4,rw,ro));
  float dash=smoothstep(.24,.14,ro)*step(.5,fract(q.y/8.)); col=mix(col,vec3(1.),dash); col=mix(col,col*.62,smoothstep(.55,.2,abs(ro-rw))*.7);
  if(vZ<90.){ float tuft=smoothstep(.70,.76,vn(q*vec2(3.4,1.5))*.7+vn(q*vec2(9.,3.))*.3)*step(rw+.8,ro); col=mix(col,vec3(.28,.52,.32),tuft*.55*smoothstep(90.,40.,vZ)); }
  id=.31; if(vZ<700.){ id+=.01*step(.5,hedge)*step(rw,ro); id+=.02*step(ro,rw); }
  float sand=smoothstep(7.,1.5,vW.y)*smoothstep(${COAST + 260}.,${COAST + 120}.,q.y); col=mix(col,vec3(.99,.90,.72),sand); 
  L=clamp(L*1.02+.02,0.,1.); 
  if(fen>.5){ col=vec3(.10,.86,.76); L=1.6; id=.36; }
`
const SEA = /* glsl */`
  vec3 v=normalize(vW-cameraPosition); vec2 q=vW.xz; float fw=fwidth(q.x)+fwidth(q.y);
  float w=vn(q*vec2(.02,.055)+vec2(uTime*.05,0.)), w2=vn(q*vec2(.09,.24)-vec2(uTime*.11,0.));
  vec3 day=mix(vec3(.13,.52,.66),vec3(.62,.88,.90),w*.8), dusk=mix(vec3(.045,.10,.19),vec3(.15,.26,.38),w);
  float gr=smoothstep(-.02,-.30,v.y); dusk=mix(vec3(.60,.36,.42),dusk,smoothstep(.0,.34,-v.y)); col=mix(day,dusk,uDay);
  col=pow(col,vec3(.8+.5*w2));
  float crest=smoothstep(.70,.80,w2*.65+w*.42)*smoothstep(9.,2.,fw); col=mix(col,mix(vec3(1.),vec3(.55,.70,.78),uDay),crest*.75);
  float az=v.x/max(-v.z,.05)-.10; float band=smoothstep(.34,.0,abs(az)*(1.+.6*w)); float sp=vn(q*vec2(.05,.35)+uTime*.12); 
  float gl=step(1.-band*.52,sp*.75+.25*w2)*step(v.z,0.)*uDay*smoothstep(-.95,-.45,v.y); col=mix(col,vec3(1.,.80,.46),gl*.95);
  id=.40; L=1.7;
`
// ---------------------------------------------------------------- the press: wet paper
const DEFS = /* glsl */`
uniform float uDay,uMist; vec3 gB;
const vec3 PAP=vec3(.992,.985,.958);
float pap(vec2 p){return vn(p*.62/S)*.55+vn(p*1.35/S+9.)*.45;}
vec3 airc(){return mix(vec3(.80,.90,.95),vec3(.93,.62,.56),uDay);}
`
const SKY = /* glsl */`
vec3 sky(vec3 d,vec2 p){
  vec2 q=d.xz*1.9+d.y*vec2(1.7,-2.3); float n=fbm(q*1.25+4.); float h=d.y+(n-.5)*.20;
  vec3 m=mix(vec3(1.,.93,.80),vec3(.66,.87,.93),smoothstep(-.02,.17,h)); m=mix(m,vec3(.25,.60,.86),smoothstep(.12,.50,h)); m=mix(m,vec3(.10,.36,.72),smoothstep(.42,.95,h));
  vec3 e=mix(vec3(1.,.80,.42),vec3(.98,.53,.36),smoothstep(-.02,.13,h)); e=mix(e,vec3(.76,.38,.50),smoothstep(.10,.27,h)); e=mix(e,vec3(.30,.28,.52),smoothstep(.22,.52,h)); e=mix(e,vec3(.09,.15,.33),smoothstep(.48,.95,h));
  vec3 c=mix(m,e,smoothstep(0.,1.,uDay+(n-.5)*.7*uDay*(1.-uDay)*4.));
  float g=pap(p); float k=.62+.85*n; 
  float b=n-.53; k+=.55*exp(-b*46.)*step(0.,b)*smoothstep(.02,.2,d.y); float b2=.44-n; k+=.4*exp(-b2*50.)*step(0.,b2)*smoothstep(.02,.2,d.y); // backruns
  k*=1.+(.5-g)*.62; c=pow(c,vec3(k));
  // paper left dry: thin high cloud, brushed one way
  float ci=vn(vec2(q.x*2.1+q.y*1.2,q.y*8.))*.6+vn(vec2(q.x*5.,q.y*21.))*.4; c=mix(c,mix(PAP,vec3(1.,.80,.62),uDay),smoothstep(.57,.70,ci+(g-.5)*.22)*smoothstep(.03,.2,d.y)*.8);
  vec3 s1=normalize(vec3(-.42,.62,-.75)), s2=normalize(vec3(.10,.045,-1.));
  float a1=acos(clamp(dot(d,s1),-1.,1.)), a2=acos(clamp(dot(d,s2),-1.,1.)); float wb=(n-.5)*.03+(g-.5)*.006;
  c=mix(c,PAP,(1.-uDay)*smoothstep(.62,.05,a1+wb*6.)*.95);
  c=mix(c,vec3(1.,.90,.62),uDay*smoothstep(.5,.06,a2+wb*5.)*.8); c=mix(c,vec3(1.,.97,.84),uDay*smoothstep(.088,.066,a2+wb*.5));
  c=mix(c,PAP,uMist); gB=c; return c;
}`
const WORLD = /* glsl */`
vec3 world(vec3 b,float L,float d,vec2 p,vec3 n){
  float g=pap(p), w=vn(p/(44.*S)+3.)*.6+vn(p/(15.*S))*.4; b=clamp(b,.03,1.); vec3 c;
  if(L>1.5) c=pow(b,vec3((.86+.30*w)*(1.+(.5-g)*.55)));
  else {
    float l=L+(w-.5)*.15; float lit=smoothstep(.60,.68,l), sh=smoothstep(.43,.38,l); float k=mix(1.12,.74,lit)+sh*.72;
    float t=(l-.405)/.022; k+=.42*exp(-t*t); t=(l-.64)/.022; k+=.16*exp(-t*t);   // every wash dries with a rim
    k*=(.80+.42*w)*(1.+(.5-g)*.60*smoothstep(1.1,.4,lum(b))+(.5-g)*.12);
    c=pow(b,vec3(k)); c*=mix(vec3(1.),mix(vec3(.74,.80,.98),vec3(.62,.52,.78),uDay),sh); c=mix(c,PAP,smoothstep(.80,.97,l)*smoothstep(.50,.62,g)*.26*(1.-uDay));
    c*=mix(vec3(1.),vec3(.92,.66,.62),uDay*(1.-lit*.55)); c=mix(c,c*vec3(1.10,.86,.62),uDay*lit);
    c=mix(c,airc(),smoothstep(160.,3300.,d)*.86);
  }
  c=mix(c,PAP,uMist*smoothstep(1.5,40.,d)); gB=c; return c;
}`
const POST = /* glsl */`
vec3 post(vec3 c,vec2 p,float e,float d,vec3 dir,float he,float raw){
  float g=pap(p);
  if(he<.5&&raw<.5){
    vec2 u=p/uRes; vec4 s=texture(t0,u); vec3 pale=vec3(.93); float me=s.a<=0.?.93:lum(s.rgb), av=0.; float R=(d<3.?4.:6.)*S;
    for(int i=0;i<6;i++){ float a=float(i)*1.0472+.3; vec4 t=texture(t0,u+vec2(cos(a),sin(a))*R*(.6+.8*g)/uRes); av+=t.a<=0.?.93:lum(t.rgb); }
    float dl=av/6.-me; float fade=1.-uMist*.8;
    c=pow(clamp(gB,.01,1.),vec3(1.+clamp(dl,0.,.30)*2.6*fade)); c=mix(c,PAP,clamp(-dl-.03,0.,.25)*2.2*fade*(1.-.55*uDay));
    float gr=smoothstep(.22,.58,vn(p*.95/S+31.)*.6+vn(p*.33/S)*.4); float idz=texture(t1,u).z; float soft=abs(idz-.5)<.0005||d>8000.?.22:1.;
    c=mix(c,lineCol(d),e*.80*gr*soft*fade);
  }
  // the wash stops short of the edge of the sheet
  vec2 m2=min(p,uRes-p)/S; float m=min(m2.x,m2.y)-30.-(vn(p/(30.*S))-.5)*30.-(vn(p/(6.*S))-.5)*9.; 
  if(he<.5){ c=pow(clamp(c,.01,1.),vec3(1.+.55*exp(-max(m,0.)*.20))); c=mix(PAP-.03*g,c,smoothstep(-1.2,1.2,m+(g-.5)*7.)); }
  if(raw<.5&&he<.5) c*=.965+.06*g;
  return c;
}`

// ---------------------------------------------------------------- painted things
function cloudTex(seed) { // a heap of brush dabs, light from the upper left; red = light, alpha = paint
  const r = rng(seed)
  return canvasTex(1024, 512, (g, w, h) => {
    const heaps = 3 + (r() * 2 | 0), H = []; for (let i = 0; i < heaps; i++) H.push([w * (.2 + .6 * (i + r()) / heaps), .35 + r() * .5, 110 + r() * 120]); H[(r() * heaps) | 0][1] = 1
    const puffs = []; for (let i = 0; i < 74; i++) { const [cx, top, sp] = H[(r() * heaps) | 0], t = Math.pow(r(), .75), x = cx + (r() + r() - 1) * sp * (1.6 - 1.15 * t), y = h * .80 - t * top * h * .55; puffs.push([x, y, (96 - 56 * t) * (.55 + r() * .7)]) }
    for (let i = 0; i < 22; i++) puffs.push([w * (.1 + .8 * r()), h * (.80 + r() * .05), 26 + r() * 40])
    puffs.sort((a, b) => a[1] - b[1] + (a[2] - b[2]) * .3); const b = v => `rgb(${v | 0},${v | 0},${v | 0})`
    for (const [x, y, q] of puffs) { const d = clamp((y / h - .22) / .6), a = g.createRadialGradient(x - q * .5, y - q * .62, q * .25, x - q * .16, y - q * .2, q * 1.2), hi = 255 - d * 34, lo = 216 - d * 92; a.addColorStop(0, b(hi)); a.addColorStop(.45, b(hi - 3)); a.addColorStop(.78, b(mix(hi, lo, .5))); a.addColorStop(1, b(lo)); g.fillStyle = a; g.beginPath(); g.ellipse(x, y, q * 1.12, q, 0, 0, 7); g.fill() }
    g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, h * .72, 0, h * .97); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = f; g.fillRect(0, 0, w, h)
  })
}
const mono = '"DM Mono", ui-monospace, Consolas, monospace', sans = '"Hanken Grotesk", "Segoe UI", system-ui, sans-serif'
const phoneArt = {
  one: (g, w, h) => { g.fillStyle = '#e6fff8'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d8a7b'; g.fillRect(0, 0, w, h * .17); g.fillStyle = '#fff'; g.font = `700 ${w * .13}px ${sans}`; g.fillText('Orders', w * .08, h * .125); for (let i = 0; i < 5; i++) { const y = h * (.21 + i * .125); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(w * .06, y, w * .88, h * .1, w * .03); g.fill(); g.fillStyle = '#0f1c26'; g.font = `700 ${w * .075}px ${sans}`; g.fillText('Order', w * .12, y + h * .063); g.fillStyle = i < 2 ? '#14b8a6' : '#c5d3d2'; g.beginPath(); g.roundRect(w * .72, y + h * .033, w * .15, h * .036, 99); g.fill() } g.fillStyle = '#071018'; g.beginPath(); g.roundRect(w * .14, h * .875, w * .72, h * .078, 99); g.fill(); g.fillStyle = '#f2a65a'; g.textAlign = 'center'; g.font = `700 ${w * .085}px ${sans}`; g.fillText('One app only', w / 2, h * .926) },
  home: (g, w, h) => { const a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#0d3b40'); a.addColorStop(1, '#071018'); g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = '#e6fff8'; g.textAlign = 'center'; g.font = `700 ${w * .24}px ${sans}`; g.fillText('9:41', w / 2, h * .2); const c = ['#f2802f', '#29b765', '#5b7a86', '#3f7be8', '#e8b21e', '#9355e0', '#e0453d', '#1fa0d8', '#4a5d68', '#f2a65a', '#14b8a6', '#3a4a55']; c.forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.roundRect(w * (.085 + (i % 4) * .215), h * (.32 + (i / 4 | 0) * .13), w * .175, w * .175, w * .05); g.fill() }) },
  lost: (g, w, h) => { g.fillStyle = '#071018'; g.fillRect(0, 0, w, h); g.strokeStyle = '#14b8a6'; g.lineWidth = w * .05; g.beginPath(); g.arc(w / 2, h * .26, w * .13, Math.PI, 0); g.stroke(); g.fillStyle = '#14b8a6'; g.beginPath(); g.roundRect(w * .29, h * .26, w * .42, h * .15, w * .05); g.fill(); g.textAlign = 'center'; g.fillStyle = '#e6fff8'; g.font = `700 ${w * .17}px ${sans}`; g.fillText('Lost Mode', w / 2, h * .56); g.fillStyle = '#f2a65a'; g.font = `700 ${w * .1}px ${sans}`; g.fillText('This phone is', w / 2, h * .67); g.fillText('locked', w / 2, h * .73) },
}
const phoneTex = k => canvasTex(256, 540, phoneArt[k])

export function world() {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(74, 1.6, .03, 9000), r = rng(97); scene.add(cam)
  const day = { value: 0 }, mist = { value: 0 }, sun = V(-.55, .75, .28)
  const M = o => ink({ light: sun, ...o, uniforms: { uDay: day, ...o.uniforms }, ...(o.glsl ? { defs: GEO + (o.defs || '') } : {}) }), white = M({ color: '#ffffff' })
  const put = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m }

  // ---- land, sea, hills
  { const nx = 104, nz = 190, p = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const t = i / nx * 2 - 1, x = Math.sign(t) * Math.pow(Math.abs(t), 1.7) * 2300, z = mix(500, COAST - 130, j / nz); p.push(x, land(x, z), z); if (i < nx && j < nz) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, M({ glsl: LAND, id: .31, side: 2 })); m.frustumCulled = false; scene.add(m) }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(12000, 6000), M({ glsl: SEA, id: .4 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, COAST - 2500 + 0); sea.position.z = COAST + 420 - 3000; scene.add(sea)
  for (const [R, h0, c, s] of [[4300, 560, '#8fb4d6', 1], [3700, 380, '#6fa0bd', 2], [3150, 250, '#5b9a98', 3]]) {
    const p = [], uv = [], ix = [], n = 220; for (let i = 0; i <= n; i++) { const a = i / n * TAU, sx = Math.sin(a), cz = Math.cos(a), away = ss(-.80, -.45, cz) * .97 + .03, k = Math.abs(Math.sin(a * 7 + s * 2)) * .5 + Math.abs(Math.sin(a * 17 + s)) * .28 + Math.abs(Math.sin(a * 41 + s * 5)) * .12 + .25, H = h0 * k * away; p.push(sx * R, -40, cz * R - 1500, sx * R, H, cz * R - 1500); uv.push(i / n, 0, i / n, 1); if (i < n) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix)
    const m = new THREE.Mesh(g, M({ color: c, side: 2, id: .2 + s * .03, glsl: `float y=vUv2.y; float w=fbm(vec2(vUv2.x*60.,y*2.)); col=mix(col,vec3(.62,.40,.55),uDay*.75); col=mix(mix(vec3(1.,.985,.94),vec3(1.,.72,.52),uDay),col,smoothstep(.0,.75,y+w*.3-.1)); col=pow(col,vec3(.55+w*.8+.7*smoothstep(.86,1.,y))); L=1.7;` })); m.frustumCulled = false; scene.add(m)
  }

  // ---- the staging desk: the home page is a field
  { const F = board('aeronexus/cover.webp', 220, { back: 0 }); const old = F.face.material; F.face.material = ink({ raw: 1, map: old.uniforms.uMap.value, glsl: `vec2 e=min(vUv2,1.-vUv2)*vec2(352.,220.); float n=vn(vW.xz*.09)*11.+vn(vW.xz*.5)*4.; float m=min(e.x,e.y)-n*.9; if(m<0.) discard;  col=texture(uMap,vUv2).rgb; col=pow(col,vec3(.70))*1.12; float g=vn(vW.xz*.25)*.5+vn(vW.xz*.06)*.5; col=mix(col,col*vec3(.72,.95,.9)+vec3(.03,.10,.08),g*.6); col=mix(vec3(.05,.22,.2),col,smoothstep(0.,3.5,m)); col=mix(col,vec3(.992,.985,.958),uMist); id=.33;`, defs: 'uniform float uMist;', uniforms: { uMist: mist } })
    F.rotation.x = -Math.PI / 2; F.position.set(MAT[0], 8.4, MAT[1]); scene.add(F)
    const pg = new THREE.Group(), pw = 43, ph = 84; add(pg, rbox(pw, ph, 5, 2.4, M({ color: '#24464e' })), (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw - 4, ph - 4), ink({ pat: 4, map: phoneTex('home'), raw: 1 })); m.position.z = 2.6; return m })()); pg.rotation.set(-Math.PI / 2, 0, .15); scene.pg = pg; pg.position.set(MAT[0] - .008 * 352, 11.5, MAT[1] + 2); scene.add(pg) }

  // ---- trees, houses, the kiosk
  const T = [], tr = (x, z, s) => { const y = land(x, z); if (y < 1 || (z < -1985 && z > -2135 && x > rx(z) && x < rx(z) + 23)) return; T.push({ p: [x, y + s * .75, z], s: [s * (.8 + r() * .4), s * (.9 + r() * .5), s * (.8 + r() * .4)], r: [0, r() * 6, 0], c: ['#4f9a5e', '#7fb552', '#2f7d6b', '#b8b44a', '#5aa883', '#e0a24a'][(r() * 6) | 0] }) }
  for (let z = -1840; z > -2660; z -= 13) for (const s of [-1, 1]) if (r() > .22) tr(rx(z) + s * (11 + r() * 9), z + r() * 8, 2 + r() * 2.6)
  for (let i = 0; i < 560; i++) { const z = 60 - r() * 2880, x = rx(z) + (r() > .5 ? 1 : -1) * (24 + Math.pow(r(), 1.6) * 620); if (Math.abs(x - MAT[0]) < 190 && Math.abs(z - MAT[1]) < 125) continue; if (Math.hypot(x - TOWN[0], z - TOWN[1]) < 150 && r() > .25) continue; const n = 1 + (r() * 3 | 0); for (let k = 0; k < n; k++) tr(x + (r() - .5) * 22, z + (r() - .5) * 22, 3 + r() * 5) }
  for (let a = 0; a < 90; a++) { const t = r(), e = a % 4; tr(MAT[0] + (e < 2 ? (t - .5) * 372 : (e === 2 ? -184 : 184)), MAT[1] + (e >= 2 ? (t - .5) * 236 : (e ? -118 : 118)), 4 + r() * 3) }
  const blob = new THREE.IcosahedronGeometry(1, 2); { const p = blob.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .86 + .2 * Math.sin(x * 5 + 1) * Math.sin(y * 6) * Math.sin(z * 5 + 2) + .06 * Math.sin(x * 11 + z * 9); p.setXYZ(i, x * k, y * k, z * k) } }
  const nr = t => t.p[2] < -1830 && Math.abs(t.p[0] - rx(t.p[2])) < 48, lo = new THREE.IcosahedronGeometry(1, 1), leaf = M({ glsl: 'vec2 p=vL.xz*1.5+vL.y*vec2(1.1,-1.3); float n=vn(p*1.6)*.55+vn(p*4.1)*.45; col=mix(col,col*vec3(.50,.76,.70),smoothstep(.50,.56,n-.10*vNl.y)); col=mix(col,vec3(.93,.95,.55),smoothstep(.60,.66,n+.16*vNl.y-.06)*.55); L=L*.92+.1*vNl.y;' }); const clump = mergeGeometries([[0, .28, 0, .78], [-.52, -.18, .15, .62], [.5, -.12, -.12, .66], [.05, -.25, .42, .58], [-.02, -.22, -.46, .56]].map(([x, y, z, q]) => new THREE.IcosahedronGeometry(q, 1).translate(x, y, z))); scene.add(instances(clump, leaf, T.filter(nr)), instances(lo, leaf, T.filter(t => !nr(t))))
  const near = T.filter(t => t.p[2] < -1830 && t.s[1] < 6); scene.add(instances(new THREE.CylinderGeometry(.16, .3, 1, 6), M({ color: '#8a5f4a' }), near.map(t => ({ p: [t.p[0], t.p[1] - t.s[1] * .75, t.p[2]], s: [1, t.s[1] * 1.1, 1] }))))
  const gable = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.58, 0), new THREE.Vector2(.58, 0), new THREE.Vector2(0, .62)]), { depth: 1.1, bevelEnabled: false }); gable.translate(0, 0, -.55)
  const HB = [], HR = [], CH = [], house = (x, z, s, ry) => { const y = land(x, z), w = 8 * s, d = 11 * s, h = (6 + r() * 7) * s; HB.push({ p: [x, y + h / 2, z], s: [w, h, d], r: [0, ry, 0], c: ['#fff1d6', '#ffe0c2', '#f5f2ea', '#ffd9b0', '#dff0ea'][(r() * 5) | 0] }); HR.push({ p: [x, y + h, z], s: [w, w * .9, d], r: [0, ry, 0], c: ['#e2654a', '#d9834a', '#c9525a', '#3d8f8f', '#e8965a'][(r() * 5) | 0] }); if (r() > .4) CH.push({ p: [x + Math.cos(ry) * w * .22, y + h + w * .5, z - Math.sin(ry) * w * .22], s: [1.1 * s, 3 * s, 1.1 * s] }) }
  for (const [R, n] of [[52, 15], [84, 26], [120, 34], [158, 30]]) for (let i = 0; i < n; i++) { const a = (i + r() * .4) / n * TAU, x = TOWN[0] + Math.cos(a) * (R + r() * 10), z = TOWN[1] + Math.sin(a) * (R + r() * 10); if (Math.abs(x - rx(z)) < 11) continue; house(x, z, 1 + r() * .5, -a + (r() > .7 ? Math.PI / 2 : 0)) }
  for (let i = 0; i < 26; i++) { const z = -1880 - r() * 760, s = r() > .5 ? 1 : -1; house(rx(z) + s * (34 + r() * 70), z, 1.1, r() * 3) }
  const wins = 'if(abs(vNl.y)<.5){ vec2 p=vec2(abs(vNl.x)>.5?vL.z:vL.x,vL.y); vec2 g=p/vec2(3.1,3.7)+.5; vec2 f=fract(g); float w=step(.3,f.x)*step(f.x,.68)*step(.28,f.y)*step(f.y,.74)*smoothstep(1.2,.5,fwidth(p.y)); float on=step(.45,h21(floor(g)+vId*50.)); col=mix(col,mix(vec3(.42,.60,.70),vec3(1.,.74,.32),uDay*on),w); id+=w*.004; if(w*uDay*on>.5) L=1.6; }'
  scene.add(instances(BOX, M({ glsl: wins }), HB), instances(gable, M({ glsl: 'col=mix(col,col*.78,step(.6,fract(vL.y*1.3))*smoothstep(.6,.2,fwidth(vL.y)));' }), HR), instances(BOX, M({ color: '#c97a5e' }), CH))
  // the square, and the one phone bolted to it
  const Y0 = land(...TOWN), K = new THREE.Group(); put(K, TOWN[0], Y0, TOWN[1]); const wood = M({ color: '#c98a55', glsl: 'float s=vn(vec2(vL.y*.4+vL.z*.4,(vL.x+vL.z)*3.)); col*=.82+.3*s;' }), teal = M({ color: '#2fb8a8' }), dark = M({ color: '#2b4f5a' }), amber = M({ color: '#f2a65a' }), cream = M({ color: '#fff3dc' })
  add(K, cyl(36, 38, 2, cream, 0, 1, 0, 40), cyl(14, 17, 6, teal, 0, 5, 0, 24), box(6, 22, 6, wood, 0, 18, 0), rbox(33, 58, 6, 3.4, dark, 0, 57, 0))
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(29, 53), ink({ pat: 4, map: phoneTex('one'), raw: 1 })); s.position.set(0, 57, 3.1); const b = s.clone(); b.rotation.y = Math.PI; b.position.z = -3.1; add(K, s, b) }
  for (const y of [30, 84]) add(K, box(39, 4, 9, wood, 0, y, 0)); for (const x of [-17.6, 17.6]) add(K, box(3.4, 58, 9, wood, x, 57, 0), cyl(1.6, 1.6, 10.4, amber, x, 30, 0, 14).rotateX(Math.PI / 2), cyl(1.6, 1.6, 10.4, amber, x, 84, 0, 14).rotateX(Math.PI / 2))
  const shack = new THREE.Mesh(new THREE.TorusGeometry(8, 2, 10, 24, Math.PI), amber); shack.position.set(0, 86, 0); K.add(shack)
  press(K); const bill = (path, h, x, y, z, ry, legs = 1) => { const b = board(path, h, { frame: '#7a543c' }); b.children[b.children.length - 1].material = wood; put(b, x, y, z, ry); if (legs) for (const s of [-.5, .5]) { const l = box(h * .045, y + h * .4, h * .045, wood, s * h * 1.1, -(y + h * .4) / 2 + h * .1, -h * .05); b.add(l) } return b }
  bill('aeronexus/st-15.webp', 52, TOWN[0] - 100, Y0 + 50, TOWN[1] - 70, .42); bill('aeronexus/st-13.webp', 52, TOWN[0] + 122, Y0 + 56, TOWN[1] - 50, -.5)

  // ---- the fence you fly through
  const RG = new THREE.Group(), RY = 104, RZ = TOWN[1] - FENCE, RX = 22; put(RG, RX, RY, RZ); const glowT = ink({ color: '#1fd6c0', glow: .6 }), glowA = ink({ color: '#ffb35c', glow: .5 }), RR = 40
  RG.add(new THREE.Mesh(new THREE.TorusGeometry(RR, 1.5, 10, 90), glowT)); const dashR = instances(BOX, glowA, Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU; return { p: [Math.cos(a) * (RR - 5), Math.sin(a) * (RR - 5), 0], s: [1.1, 3.4, 1.1], r: [0, 0, a] } })); RG.add(dashR)
  const posts = []; for (let i = -7; i <= 7; i++) { if (Math.abs(i) < 1) continue; const a = i * .075, x = TOWN[0] + Math.sin(a) * FENCE, z = TOWN[1] - Math.cos(a) * FENCE, y = land(x, z); posts.push({ p: [x, y + 14, z], s: [1.4, 28, 1.4] }) }
  scene.add(instances(BOX, cream, posts), instances(new THREE.SphereGeometry(1, 14, 10), glowT, posts.map(q => ({ p: [q.p[0], q.p[1] + 15, q.p[2]], s: [2.6, 2.6, 2.6] }))))
  for (const s of [-1, 1]) { const x = RX + s * (RR + 1), y = land(x, RZ); scene.add(box(2.6, RY - y, 2.6, wood, x, (RY + y) / 2, RZ)) }
  bill('aeronexus/st-16.webp', 56, RX + 108, 98, RZ - 70, -.42)

  // ---- the bus
  const bus = new THREE.Group(); scene.add(bus); const RF = 3.02, bt = M({ color: '#1fa595' }), bc = M({ color: '#fff0d2' }), gl = M({ color: '#9fd3e0', color2: '#ffffff', glsl: 'col=mix(col,vec3(1.),step(.78,fract((vL.x+vL.y+vL.z)*.55)));' }), blk = M({ color: '#37474f' }), brown = M({ color: '#a9683f' }), red = M({ color: '#d9573f' }), brass = M({ color: '#f0c060' })
  add(bus, rbox(2.5, 1.25, 9.4, .28, bt, 0, 1.12, 0), rbox(2.42, 1.35, 9.2, .5, M({ color: '#ffe7bd', glsl: 'if(vNl.y>.6){ col=mix(col,vec3(.95,.62,.40),step(.5,fract(vL.x*2.1))*.55); col*=.88+.2*vn(vL.xz*4.); }' }), 0, 2.2, 0), box(2.56, .14, 9.3, amber, 0, 1.72, 0), rbox(2.0, .85, .12, .1, gl, 0, 2.3, 4.58), rbox(2.0, .85, .12, .1, gl, 0, 2.3, -4.58))
  for (let i = 0; i < 6; i++) add(bus, rbox(2.5, .78, 1.12, .12, gl, 0, 2.28, -3.55 + i * 1.42)); for (const z of [-3, 3]) for (const x of [-1.2, 1.2]) { const c = cyl(.52, .52, .3, blk, x, .52, z, 20); c.rotation.z = Math.PI / 2; const d = cyl(.24, .24, .34, brass, x, .52, z, 14); d.rotation.z = Math.PI / 2; add(bus, c, d) }
  for (const x of [-.8, .8]) add(bus, cyl(.17, .17, .1, brass, x, 1.1, 4.72, 16).rotateX(Math.PI / 2), cyl(.13, .13, .1, red, x, 1.1, -4.72, 16).rotateX(Math.PI / 2)); add(bus, rbox(2.5, .2, .2, .08, brass, 0, .62, 4.75))
  for (const y of [RF + .06, RF + .3]) for (const x of [-1.02, 1.02]) add(bus, box(.05, .05, 8.2, brass, x, y, 0)); for (let i = 0; i < 9; i++) { add(bus, box(2.04, .045, .05, wood, 0, RF + .02, -4 + i)); for (const x of [-1.02, 1.02]) add(bus, box(.05, .34, .05, brass, x, RF + .16, -4 + i)) }
  add(bus, rbox(.95, .38, .62, .06, brown, -.42, RF + .24, -2.6), rbox(.7, .3, .5, .06, red, .5, RF + .2, -2.5), rbox(.86, .34, .56, .06, M({ color: '#4d7f9c' }), .3, RF + .22, -3.45), rbox(1.1, .42, .7, .08, brown, -.2, RF + .26, 2.7), cyl(.26, .26, .9, amber, .42, RF + .3, 1.8).rotateZ(Math.PI / 2), rbox(.7, .3, .5, .05, bt, -.5, RF + .2, 1.75)); for (const [x, z, w] of [[-.42, -2.6, .97], [-.2, 2.7, 1.12]]) add(bus, box(.07, .4, .72, brass, x - w * .25, RF + .25, z), box(.07, .4, .72, brass, x + w * .25, RF + .25, z))
  press(bus); const BZ = track([[.5, -1985], [.56, -2070], [.6, -2132], [.645, -2212], [.7, -2300], [1, -2420]]), PH0 = [.12, RF + .075, -.35]   // the phone, on the roof
  const busAt = u => { const z = BZ(u)[0], x = rx(z) + 1.6; bus.position.set(x, ROADY + .05, z); bus.rotation.y = Math.atan2(-(rx(z - 1) - rx(z)), 1); bus.updateMatrixWorld() }
  bill('aeronexus/st-18.webp', 13, rx(-2262) - 20, 13, -2262, .5)
  // ---- phone in the world, then in the hand
  const lostT = phoneTex('lost'), homeT = phoneTex('home'), phone = new THREE.Group(), pScr = new THREE.Mesh(new THREE.PlaneGeometry(.071, .15), ink({ pat: 4, map: lostT, raw: 1 })); pScr.position.z = .0056
  add(phone, rbox(.078, .158, .0105, .005, ink({ color: '#14323a', id: 2.6 })), pScr, box(.02, .02, .003, ink({ color: '#14b8a6', id: 2.62 }), 0, .045, -.0062)); scene.add(phone)

  const ringM = ink({ color: '#ff9a3c', glow: .5, id: .7 }), rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 6, 40), ringM); m.rotation.x = Math.PI / 2; m.position.set(PH0[0], PH0[1] + .05, PH0[2]); bus.add(m); return m })

  // ---- clouds
  const CT = [11, 23, 37, 58].map(cloudTex), cloudM = CT.map(t => M({ map: t, side: 2, id: .5, glsl: `vec4 t=texture(uMap,vUv2); float n=vn(vL.xy*.11+vId*9.)*.6+vn(vL.xy*.45)*.4; if(t.a<.30+.62*n*smoothstep(.55,.05,vUv2.y)) discard; float l=clamp(t.r/max(t.a,.3),0.,1.); l+= (vn(vL.xy*.03)-.5)*.16;
    float e=smoothstep(.62,.88,l); vec3 a=mix(vec3(.50,.68,.86),vec3(1.,.995,.97),e); a=mix(a,vec3(.80,.86,.95),exp(-pow((l-.72)/.03,2.))*.25); vec3 b=mix(vec3(.42,.32,.54),vec3(1.,.72,.50),e); b=mix(b,vec3(1.,.90,.70),smoothstep(.86,.98,l)); col=mix(a,b,uDay); col=mix(col,mix(vec3(.80,.90,.96),vec3(.93,.60,.55),uDay),smoothstep(700.,4200.,vZ)*.55); id=.5; L=1.7;` }))
  const CL = [[], [], [], []], cg = new THREE.PlaneGeometry(1, 1), cloud = (x, y, z, s, ry = 0) => CL[(r() * 4) | 0].push({ p: [x, y, z], s: [(r() > .5 ? 1 : -1) * s, s * .5, 1], r: [0, ry, 0] })
  for (let i = 0; i < 15; i++) { const z = -110 - i * 105 - i * i * 4; for (let j = 0; j < 5; j++) { let x = (j - 2 + (r() - .5) * .8) * (150 + i * 42); const s = 200 + r() * 170 + i * 26; if (i < 4 && Math.abs(x) < 120) x = (x < 0 ? -1 : 1) * (150 + r() * 80); cloud(x, 392 + s * .12 + (r() - .5) * 24, z + (r() - .5) * 50, s) } }
  for (const [x, z, s, y] of [[-900, -1700, 900, 520], [760, -1500, 780, 500], [1500, -2300, 1300, 600], [-1900, -2500, 1500, 640], [150, -2900, 1100, 560], [-420, -950, 420, 470]]) cloud(x, y, z, s)
  cloud(-19, 499, -78, 34, .25); cloud(-30, 494, -112, 60, .2); cloud(34, 490, -128, 70, -.2)
  const N2 = CL.map(c => c.length); for (let i = 0; i < 34; i++) { const a = r() * TAU, d = 560 + r() * 1000, x = -60 + Math.sin(a) * d, z = -2640 + Math.cos(a) * d, s = 220 + r() * 330; if (z > -1950 || (Math.abs(x - 45) < 420 && z < -2700)) continue; cloud(x, 210 + r() * 380, z, s, a + Math.PI) }
  const cl1 = CL.map((l, i) => instances(cg, cloudM[i], l.slice(0, N2[i]))), cl2 = CL.map((l, i) => instances(cg, cloudM[i], l.slice(N2[i]))); scene.add(...cl1, ...cl2)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7000, 5200), M({ side: 2, id: .5, glsl: `vec2 q=vW.xz; float n=fbm(q*.0042+2.), m=vn(q*.021); float t=n+m*.10-smoothstep(120.,30.,length((q-vec2(16.,-395.))*vec2(1.,.62)))*.6; if(t<.50) discard; float s=smoothstep(.50,.72,t); col=mix(vec3(.56,.74,.90),vec3(1.,.99,.965),smoothstep(.12,.5,s+(m-.5)*.4)); col=mix(col,vec3(.70,.84,.94),step(.6,vn(q*.012+5.))*.45); col=mix(col,vec3(.86,.93,.97),smoothstep(700.,3600.,vZ)*.7); id=.5; L=1.7;` })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 404, -1900); scene.add(floor)

  // ---- a few white birds that know what they are doing
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.5, -1.5, .5, .2, 0, 0, .3, 0, 0, -.5, 0, 0, .3, 1.5, .5, .2], 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); bg.computeVertexNormals()
  const birds = Array.from({ length: 11 }, (_, i) => { const m = new THREE.Mesh(bg, M({ color: '#ffffff', side: 2, flat: 1 })); const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1); m.o = [k * 3.4 + r() * 2, r() * 2 - Math.abs(k) * .2, -24 - Math.abs(k) * -2.4 + r() * 2]; scene.add(m); return m })

  // ---- the wing: ash ribs, canvas, a trapeze bar
  const W = new THREE.Group(); cam.add(W); const ash = M({ color: '#d79a5c', id: .81, glsl: 'float s=vn(vec2(vL.y*9.,(vL.x+vL.z)*160.)); col*=.84+.28*s;' }), cord = M({ color: '#8a7a68', id: .83 })
  const edgeP = s => { const a = Math.abs(s); return V(s * 4.3, 1.10 + .34 * a - .16 * a * a * a, -2.25 + 2.5 * Math.pow(a, 1.35)) }, tail = s => { const a = Math.abs(s); return V(s * 4.1, 1.12 + .26 * a, .9 + .15 * a) }
  { const n = 64, m = 10, p = [], uv = [], ix = [], ribs = 12; for (let i = 0; i <= n; i++) { const s = i / n * 2 - 1, A = edgeP(s), B = tail(s), bil = Math.abs(Math.sin(s * ribs / 2 * Math.PI)); for (let j = 0; j <= m; j++) { const t = j / m; p.push(mix(A.x, B.x, t), mix(A.y, B.y, t) + Math.sin(t * Math.PI) * .16 + bil * .055 * Math.sin(Math.min(1, t * 1.6) * Math.PI * .5), mix(A.z, B.z, t)); uv.push(s, t); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, b, a + 1, b, b + 1, a + 1) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals()
    W.add(new THREE.Mesh(g, M({ color: '#ffe9bf', side: 2, id: .8, glsl: `float s=vUv2.x, t=vUv2.y; float rb=abs(fract(s*6.+.5)-.5)/6.*4.3; float glowc=smoothstep(.0,.2,rb); col=mix(vec3(.93,.70,.44),vec3(1.,.93,.76),glowc); col=mix(col,vec3(.16,.72,.65),step(.30,abs(s))*step(abs(s),.47)*.85); col=mix(col,vec3(.95,.60,.32),step(.47,abs(s))*step(abs(s),.52)*.9); 
      float w=vn(vUv2*vec2(18.,5.))*.6+vn(vUv2*vec2(50.,16.))*.4; col=pow(col,vec3(.6+.8*w)); float seam=smoothstep(.004,.002,abs(t-.055))*step(.4,fract(s*130.)); col=mix(col,vec3(.55,.36,.25),seam); col*=1.-.18*smoothstep(.07,.0,t); col=mix(col,col*vec3(.95,.62,.60),uDay*.6); L=1.7;` })))
    const le = []; for (let i = 0; i <= 24; i++) le.push(edgeP(i / 12 - 1).toArray()); W.add(tube(le, .021, ash, 70, 8)); for (let k = 0; k <= 6; k++) for (const sg of k ? [-1, 1] : [1]) { const s = sg * k / 6, A = edgeP(s), B = tail(s); W.add(tube([A.toArray(), [mix(A.x, B.x, .5), mix(A.y, B.y, .5) + .13, mix(A.z, B.z, .5)], B.toArray()], k ? .011 : .02, ash, 14, 6)) } }
  press(W); const bar = new THREE.Group(); W.add(bar); { const b = cyl(.0135, .0135, .98, ash, 0, 0, 0, 14); b.rotation.z = Math.PI / 2; bar.add(b); for (const x of [-.27, .27]) { const g = cyl(.0168, .0168, .19, M({ color: '#3f6f73', id: .85, glsl: 'col*=.75+.4*step(.4,fract(vL.y*70.+vL.x*30.));' }), x, 0, 0, 14); g.rotation.z = Math.PI / 2; bar.add(g) } for (const x of [-.475, .475]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.023, 14, 10), M({ color: '#e0a04c', id: .86 })); e.position.x = x; bar.add(e) } }
  const rods = [-1, 1].flatMap(s => [[s, .47, .34, 1.12, -.5, .0095, ash], [s, .47, 1.9, 1.22, -1.05, .0032, cord]]).map(([s, x0, x1, y, z, R, m]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 7), m); c.a = [s * x0, V(s * x1, y, z)]; W.add(c); return c })
  const tell = [-1, 1].map((s, i) => { const g = new THREE.PlaneGeometry(.2, .012, 12, 1), m = new THREE.Mesh(g, M({ color: i ? '#f2a65a' : '#14b8a6', side: 2, id: .87 + i * .01 })); m.s = s; W.add(m); return m })
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.4, 1, 1), M({ side: 2, id: .31, color: '#2f5f66', glsl: 'vec2 p=(vUv2-.5)*vec2(2.,2.); float a=abs(p.x); float f=-.75+1.15*pow(a,1.35), b=.45+.15*a; if(-p.y<f||-p.y>b||a>.97) discard; col=vec3(.34,.56,.50); id=.31; L=.55;' })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow)

  // ---- the receipt
  const KM = [['09:00', 'HANDED OVER', '0 km. Enrolled before it left the desk.', 'cover'], ['0.1 km', 'ONE APP ONLY', 'Kiosk mode. Everything else stays shut.', 'st-15'], ['9 km', 'CROSSES THE FENCE', 'The panel flags it as it leaves.', 'st-16'], ['29 km', 'LEFT ON A BUS', 'Lost Mode locks it and rings it.', 'st-18'], ['40 km', 'STILL IN CONTROL', 'The audit, printed as a receipt.', 'st-19'], ['12', 'CHAPTERS, 1 PHONE', 'One working shift, start to finish.', 'st-06'], ['AERONEXUS', 'THANK YOU', 'Please hold on to your phone.', 'st-27']]
  const slip = canvasTex(2048, 2048, (g, w) => { g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, w); KM.concat([KM[0]]).forEach(([a, b, c], i) => { const y = i * 256; g.save(); g.beginPath(); g.rect(0, y, w, 256); g.clip(); g.fillStyle = '#0f1c26'; g.textBaseline = 'alphabetic'; g.font = `700 118px ${mono}`; g.fillText(a, 70, y + 122); const aw = g.measureText(a).width; g.fillStyle = '#0d8a7b'; g.font = `700 78px ${mono}`; g.fillText(b, 70, y + 206); g.fillStyle = '#3c4d57'; g.font = `600 36px ${mono}`; { let ln = '', yy = y + 74; for (const wd of c.split(' ').concat([null])) { if (wd === null || g.measureText(ln + wd).width > 1130 - aw - 60) { g.fillText(ln, 120 + aw, yy); ln = ''; yy += 42 } if (wd !== null) ln += wd + ' ' } } g.setLineDash([16, 12]); g.lineWidth = 5; g.strokeStyle = '#7a8a90'; g.beginPath(); g.moveTo(1235, y + 14); g.lineTo(1235, y + 242); g.moveTo(1765, y + 14); g.lineTo(1765, y + 242); g.stroke(); g.setLineDash([]); g.fillStyle = '#0f1c26'; let x = 1800; while (x < 2010) { const q = 3 + ((x * 7919 + i * 31) % 11); g.fillRect(x, y + 34, q, 188); x += q + 4 + ((x * 31) % 7) } g.restore() }) })
  KM.concat([KM[0]]).forEach((k, i) => { const im = new Image(); im.onload = () => { slip.image.getContext('2d').drawImage(im, 1255, i * 256 + 14 - 23 + 0, 490, 306); const g = slip.image.getContext('2d'); g.fillStyle = '#fbf6e6'; slip.needsUpdate = true }; im.src = `./screens/aeronexus/${k[3]}.webp` })

  // ---- the flight. The helix is worked out, the rest is keyed by hand.
  const HX = -98, HR0 = 135, H0 = .685, H1 = .885, hel = u => { const t = (u - H0) / (H1 - H0), a = t * TAU; return [HX + HR0 * Math.cos(a), 72 + 350 * Math.pow(t, 1.1), mix(-2440, -2730, t) - HR0 * Math.sin(a), mix(-.11, -.36, Math.sin(t * Math.PI)), a + .72 * Math.sin(Math.min(1, t * 1.02) * Math.PI), .36 * Math.sin(Math.min(1, t) * Math.PI) + .06, 80] }
  const keys = [
    [0, 0, 520, 40, -.10, .05, .05, 74], [.045, 2, 508, -70, -.12, -.05, -.10, 76], [.075, 8, 512, -150, .12, -.02, -.04, 74], [.10, 12, 532, -215, .38, .02, .05, 70], [.118, 14, 537, -240, .34, .05, .12, 70],
    [.135, 15, 520, -262, -.55, .06, .30, 84], [.155, 16, 455, -300, -1.12, .02, .12, 98], [.18, 15, 330, -372, -1.02, 0, -.10, 98], [.215, 6, 205, -480, -.72, -.02, -.06, 88], [.255, 0, 122, -610, -.52, -.02, .02, 78], [.29, 4, 74, -760, -.12, -.10, -.22, 80],
    [.325, 22, 72, -930, .02, .06, .10, 76], [.355, -8, 70, -1080, .02, -.18, .06, 74], [.383, -48, 72, -1185, .0, -.62, -.34, 78], [.399, -58, 76, -1238, .0, -.98, -.42, 80], [.416, -56, 86, -1320, .05, -.62, -.36, 80], [.44, -22, 96, -1470, .06, -.16, -.16, 74], [.475, 20, 104, -1640, .02, 0, .04, 74],
    [.505, 22, 104, -1770, -.05, .02, .05, 82], [.53, 10, 84, -1870, -.42, .12, .34, 90], [.556, rx(-2010) + 6, 30, -2010, -.40, .02, -.18, 92], [.58, rx(-2090) + 4.6, 9, -2090, -.12, .1, -.1, 88], [.645, rx(-2225) + 1, 9.5, -2225, .16, 0, .05, 88], [.665, 38, 34, -2330, .34, .04, .10, 84]]
  for (let i = 0; i <= 18; i++) { const u = mix(H0, H1, i / 18); keys.push([u, ...hel(u)]) }
  keys.push([.902, 40, 446, -2790, .36, TAU - .02, -.05, 74], [.918, 42, 452, -2846, .24, TAU, -.12, 72], [.935, 44, 436, -2915, -.55, TAU, -.24, 84], [.955, 48, 366, -3060, -1.02, TAU, -.05, 96], [.98, 52, 205, -3190, -1.14, TAU + .03, .14, 102], [1, 54, 84, -3270, -1.16, TAU, .22, 108])
  const path = track(keys), rel = track([[.565, 3.4, 5.4, 4.4, -.30, .12, .14, 88], [.59, 1.9, 4.55, 2.3, -.42, .16, .16, 84], [.608, .5, 3.92, 1.0, -.44, .02, .06, 82], [.6225, .02, 3.54, .30, -.20, -.02, 0, 82], [.63, .03, 3.75, .2, -.12, -.02, -.02, 84], [.645, .3, 5.4, -.6, .05, 0, -.05, 88]])
  const relK = u => ss(.553, .575, u) * (1 - ss(.633, .652, u)), pv = V(), fly = u => path(u)
  // ribbon spine: distance along the flight since the snatch
  const SP = [], U0 = .652, U1 = .925; { let s = 0, q = null; for (let i = 0; i <= 520; i++) { const u = mix(U0, U1, i / 520), k = path(u), p = V(k[0], k[1], k[2]); if (q) s += p.distanceTo(q); q = p; SP.push({ u, p, s }) } }
  const RW = 30, rn = SP.length, rg = new THREE.BufferGeometry(), rp = new Float32Array(rn * 6), ru = new Float32Array(rn * 4); { const ix = []; for (let i = 0; i < rn - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } rg.setIndex(ix); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(rn * 6).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); rg.setAttribute('uv', new THREE.BufferAttribute(ru, 2)); SP.forEach((k, i) => { ru[i * 4] = ru[i * 4 + 2] = k.s / (RW * 8); ru[i * 4 + 1] = 0; ru[i * 4 + 3] = 1 }) }
  const rib = new THREE.Mesh(rg, M({ map: slip, side: 2, raw: 1, id: .6, glsl: `float s=vUv2.x, row=mod(floor(s)+3.,8.); vec2 t=vec2(1.-fract(s),1.-(row+1.-clamp(vUv2.y,.01,.99))/8.); col=texture(uMap,t).rgb; float e=min(vUv2.y,1.-vUv2.y); float fold=vn(vec2(s*22.,1.)); if(!gl_FrontFacing) col=mix(vec3(.97,.90,.80),vec3(.80,.74,.76),fold*.8); col*=mix(vec3(1.),vec3(1.,.90,.80),uDay*.8); col*=.90+.16*fold; col=mix(col,vec3(.62,.45,.42),smoothstep(.022,.0,e)*.7);` })); rib.frustumCulled = false; scene.add(rib)
  // and the first half metre of it, coming out of the phone
  const cn = 26, cp = new Float32Array((cn + 1) * 6), curlG = new THREE.BufferGeometry(); { const ix = [], uv = []; for (let i = 0; i <= cn; i++) { uv.push(0, i / cn, 1, i / cn); if (i < cn) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } } curlG.setIndex(ix); curlG.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); curlG.setAttribute('position', new THREE.BufferAttribute(cp, 3)); curlG.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((cn + 1) * 6).map((_, i) => i % 3 === 2 ? 1 : 0), 3)) }
  const curl = new THREE.Mesh(curlG, M({ side: 2, raw: 1, id: .61, glsl: 'vec2 p=vec2(vUv2.x,vUv2.y*22.); vec2 k=floor(vec2(p.x*22.,p.y)); float t=step(.12,vUv2.x)*step(vUv2.x,.88)*step(.3,fract(p.y))*step(fract(p.y),.72)*step(.34,h21(k)); col=mix(vec3(.985,.965,.90),vec3(.12,.20,.25),t*.85); if(fract(p.y/7.)<.14) col=mix(col,vec3(.05,.55,.50),step(.1,vUv2.x)*step(vUv2.x,.9)*step(.35,fract(p.y))); col*=mix(vec3(1.),vec3(1.,.9,.8),uDay);' })); curl.frustumCulled = false; cam.add(curl)

  // ---- noises
  const wet = { line: '#23566b', out: '#fffaf0', depth: 14 }
  const s1 = sticker(sfxTex('FWOOOP', { ...wet, fill: '#bfe8f2', fill2: '#2a8fc0', seed: 5 }), 46), s2 = sticker(sfxTex('BEEP!', { ...wet, fill: '#ffd79a', fill2: '#f28a3a', size: 240 }), 24), s3 = sticker(sfxTex('BRRRING', { ...wet, fill: '#c9fff0', fill2: '#14b8a6', size: 240, seed: 8 }), 1.5), s4 = sticker(sfxTex('SNATCH!', { ...wet, fill: '#ffe39a', fill2: '#f2874a', seed: 2 }), .19, { id: 2.9 }), s5 = sticker(sfxTex('oops', { ...wet, fill: '#fff', fill2: '#f2a65a', size: 200 }), .2)
  s2.position.set(-14, 72, RZ - 215); scene.add(s1, s2); bus.add(s3); s3.position.set(.1, RF + 1.15, -3.9); cam.add(s4, s5); s4.position.set(-.05, .17, -.9); s5.position.set(-.12, .13, -.95); s1.position.set(38, 215, -446); s1.rotation.x = -.95

  // ---- hands
  const R = hand(1), L = hand(-1); cam.add(R, L)
  const G = P.grip, grip = [0, 0, 0, .30, .10, .05, ...G]
  const barK = track([[0, -.30, -.60, 0], [.05, -.30, -.60, 0], [.075, -.29, -.66, 0], [.10, -.25, -.74, 0], [.118, -.24, -.75, 0], [.14, -.33, -.52, 0], [.19, -.34, -.50, 0], [.25, -.31, -.58, 0], [.29, -.28, -.66, 0], [.33, -.30, -.60, 0], [.40, -.30, -.60, 0], [.475, -.28, -.63, 0], [.505, -.30, -.60, 0], [.53, -.34, -.51, 0], [.575, -.32, -.54, 0], [.606, -.36, -.47, 0], [.63, -.35, -.50, 0], [.645, -.27, -.68, 0], [.70, -.29, -.62, 0], [.88, -.29, -.62, 0], [.905, -.25, -.74, 0], [.92, -.25, -.74, 0], [.945, .25, -.5, 0], [.96, 1.2, .6, 0], [1, 2.5, 2.5, 0]])
  // each hand: how much it has left the bar (0..1), then where it goes
  const freeR = track([[.322, 0], [.337, 1], [.373, 1], [.39, 0], [.598, 0], [.609, 1], [1, 1]]), freeL = track([[.012, 0], [.03, 1], [.055, 1], [.072, 0], [.468, 0], [.486, 1], [.51, 1], [.525, 0], [.928, 0], [.942, 1], [1, 1]])
  const PHK = [.25, -.17, -.52, 1.60, Math.PI - .22, .14, .10, .08, .10, .14, .50, .35]
  const freeRk = track([[.32, .22, -.16, -.66, .28, .10, -.5, ...P.point], [.39, .22, -.15, -.68, .34, .14, -.5, ...P.point], [.40, .3, -.2, -.6, .2, 0, 0, ...P.reach], [.60, .24, -.20, -.62, .12, .30, -.15, ...P.open], [.6225, .115, -.235, -.62, .02, .32, -.1, ...P.reach], [.628, .13, -.21, -.58, .14, .30, -.1, .46, .48, .52, .6, .62, .1], [.634, .13, -.17, -.56, .34, .24, -.05, .46, .48, .52, .6, .62, .1], [.642, .21, -.15, -.56, .8, 1.3, .2, .4, .45, .5, .55, .7, .1], [.662, ...PHK], [.90, ...PHK], [.913, .25, -.13, -.56, 1.5, Math.PI - .30, .26, .0, .0, .0, .02, .15, .9], [.925, .25, -.05, -.62, .9, .5, .1, ...P.open], [.94, .24, -.10, -.66, .45, .22, -.2, ...P.open], [1, .20, -.07, -.70, .35, .20, -.1, ...P.reach]])
  const freeLk = track([[.01, .34, -.16, -.62, .15, .1, -.3, ...P.reach], [.04, .37, -.12, -.64, .10, .05, -.55, ...P.open], [.07, .34, -.18, -.62, .2, .1, -.3, ...P.reach], [.48, .36, -.10, -.62, .3, .1, -.5, ...P.open], [.52, .36, -.12, -.62, .4, .1, -.4, ...P.open], [.93, .3, -.2, -.6, .5, .1, -.2, ...P.open], [.945, .24, -.18, -.62, .35, .1, -.1, ...P.open], [1, .25, -.19, -.62, .35, .20, 0, ...P.open]])
  const PQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, -1), V(0, 1, 0))), HQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, -1), V(0, -1, 0))), tmp = V(), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), UP = V(0, 1, 0), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k))
  const w = {
    scene, cam, hands: [R, L], fx: { speed: 0, lines: 0, focus: [.5, .5], sketch: 0, split: 0, skew: 0 }, rig: {}, phone: () => phone, land,
    style: styleMaterial({ defs: DEFS, sky: SKY, world: WORLD, post: POST, line: 'vec3 lineCol(float d){return mix(mix(vec3(.17,.36,.50),vec3(.36,.22,.40),uDay),airc()*.82,smoothstep(120.,2600.,d));}', lineW: .82, plates: 0, focus: [1, .99, .95], uniforms: { uDay: day, uMist: mist } }),
    cap: { bg: '#fffaf0', fg: '#0f1c26', line: '#1d6a72', drop: '#8fd3c9' },
    captions: [
      [.012, .098, 'tl', 'Quiet, at last. AeroNexus keeps a company\'s phones in reach after they leave the building.'],
      [.175, .275, 'tl', '09:00. The home page is a staging desk. One phone gets enrolled there, and I follow it all day.'],
      [.305, .405, 'tl', '0.1 km. Kiosk mode. That phone opens one app and nothing else.'],
      [.43, .54, 'tl', '9 km. It crosses the geofence, and the panel flags it as it leaves.'],
      [.555, .612, 'tl', '29 km. Somebody left it on a bus. Lost Mode locks it and rings it.'],
      [.66, .755, 'tl', 'Got it. And here comes the audit, printed like a till receipt.'],
      [.785, .885, 'tl', '40 km out, still in control. I did the design, the 3D and the front end.'],
      [.935, .995, 'tl', 'So much for control.'],
    ],
    events: [[.10, .2, 'loom'], [.128, .4, 'jump'], [.158, .3, 'pass'], [.505, .4, 'pass'], [.535, .3, 'dash'], [.6225, .55, 'snap'], [.914, .3, 'whiff'], [.93, .5, 'jump'], [.965, .4, 'dash']],
    update(u, t, tick, rig) {
      const k = fly(u).slice(), rk = relK(u); busAt(u)
      if (rk > 0) { const q = rel(u); pv.set(q[0], q[1], q[2]); bus.localToWorld(pv); k[0] = mix(k[0], pv.x, rk); k[1] = mix(k[1], pv.y, rk); k[2] = mix(k[2], pv.z, rk); k[3] = mix(k[3], q[3], rk); k[4] = mix(k[4], bus.rotation.y + q[4], rk); k[5] = mix(k[5], q[5], rk); k[6] = mix(k[6], q[6], rk) }
      const low = ss(.57, .60, u) * (1 - ss(.635, .66, u)), calm = 1 - low, stall = Math.max(ss(.085, .11, u) * (1 - ss(.125, .14, u)), ss(.895, .912, u) * (1 - ss(.925, .935, u)))
      cam.position.set(k[0] + Math.sin(t * .5) * .5 * calm, k[1] + Math.sin(t * .8) * .5 * calm, k[2]); cam.rotation.set(k[3] + Math.sin(t * .7) * .012 + Math.sin(tick * 2.3) * .006 * stall, k[4] + Math.sin(t * .43) * .015, k[5] + Math.sin(t * .55) * .025 * calm, 'YXZ'); cam.fov = k[6]
      const dive = Math.max(ss(.13, .16, u) * (1 - ss(.23, .28, u)), ss(.525, .55, u) * (1 - ss(.60, .62, u)), ss(.93, .96, u))
      rig.step = 0; rig.engine = 0; rig.wind = clamp(.16 + dive * .75 - stall * .16 + low * .3)
      day.value = ss(.66, .86, u); mist.value = ss(.143, .160, u) * (1 - ss(.170, .196, u)) * .96
      sun.set(mix(-.55, .25, day.value), mix(.75, .34, day.value), mix(.28, -.80, day.value))
      // the wing answers a moment before the head does
      const lead = path(Math.min(1, u + .012))[5] - path(Math.max(0, u - .004))[5]
      W.rotation.set(-k[3] * .10 + Math.sin(tick * 2.1) * .012 * stall, 0, clamp(lead * 1.1, -.22, .22) + Math.sin(t * .9) * .012); W.position.y = Math.sin(t * 1.1) * .008
      const b = barK(u), gone = ss(.935, .985, u); if (gone > 0) { W.position.set(gone * 1.2, gone * 3.5, gone * 5); W.rotation.z += gone * .7; W.rotation.x += gone * .7 } else W.position.x = W.position.z = 0
      W.visible = u < .985; const by = gone > 0 ? -.25 : b[0], bz = gone > 0 ? -.72 : b[1]; bar.position.set(0, by, bz); W.updateMatrix()
      for (const c of rods) { const a = tmp.set(c.a[0], by, bz), d = c.a[1]; c.position.copy(a).lerp(d, .5); c.scale.y = a.distanceTo(d); c.quaternion.setFromUnitVectors(UP, pv.copy(d).sub(a).normalize()) }
      tell.forEach((m, i) => { m.position.set(m.s * .40, by + .055, bz + .02); const p = m.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const x = (j % 13) / 12, top = j < 13; const f = rig.wind * .8 + .25; p.setXYZ(j, m.s * x * .05 + Math.sin(x * 7 - tick * 1.9 + i) * .012 * x, (top ? .006 : -.006) - x * .10 * (1 - f) + Math.sin(x * 9 - tick * 2.4) * .014 * x, x * .17 * f) } p.needsUpdate = true })
      // hands: on the bar unless they have somewhere to be
      const on = s => { tmp.set(s * .248, by + .034, bz + .098).applyMatrix4(W.matrix); const g = grip.slice(); g[0] = tmp.x * s; g[1] = tmp.y; g[2] = tmp.z; g[5] += W.rotation.z * s; return g }
      let a = blend(on(1), freeRk(u), freeR(u)[0]), l = blend(on(-1), freeLk(u), gone > 0 ? 1 : freeL(u)[0]); if (gone > 0) a = freeRk(u).slice()
      const fl = rig.wind * .008; if (freeR(u)[0] > .5) { a[1] += Math.sin(tick * 2.1) * fl + Math.sin(t * .9) * .006; for (let i = 6; i < 10; i++) a[i] += Math.sin(tick * 1.3 + i) * .03 * rig.wind } if (freeL(u)[0] > .5) { l[1] += Math.sin(tick * 1.7 + 2) * fl; for (let i = 6; i < 10; i++) l[i] += Math.sin(tick * 1.1 + i * 2) * .05 }
      w.kR = a; w.kL = l
      // the phone: roof, hand, air
      const held = u >= .6225 && u < .914, fall = u >= .914; pScr.material.uniforms.uMap.value = u < .665 ? lostT : homeT
      if (held) { if (phone.parent !== R) R.add(phone); const g = ss(.634, .652, u); phone.position.set(mix(-.018, -.006, g), mix(-.012, -.033, g), mix(-.175, -.112, g) - ss(.902, .914, u) * .075); phone.quaternion.slerpQuaternions(PQ, HQ, g); phone.scale.setScalar(mix(1.5, 1.12, g)) }
      else if (fall) { if (phone.parent !== cam) cam.add(phone); const f = (u - .914) / .086, z = -.56 - Math.pow(f, .8) * .42; phone.position.set(mix(.25, .03, ss(0, .35, f)), .06 * (1 - ss(0, .3, f)) + .02 + Math.sin(Math.min(1, f * 3.2) * Math.PI) * .20 * (1 - f) + .07 * ss(.3, .6, f), z); phone.rotation.set(-.15 + Math.sin(f * 9) * .55, Math.sin(f * 7 + .5) * .45, f * 2.6); phone.scale.setScalar(mix(1.12, 1.55, ss(.1, .6, f))) }
      else { if (phone.parent !== bus) bus.add(phone); phone.position.set(PH0[0] + Math.sin(tick * 2.7) * .006, PH0[1] + Math.abs(Math.sin(tick * 1.9)) * .01, PH0[2]); phone.rotation.set(-Math.PI / 2, 0, .22 + Math.sin(tick * 3.1) * .04); phone.scale.setScalar(1.6) }
      if (held && u > .64 || fall) { curl.visible = true } else curl.visible = false
      w.rope = () => { if (!curl.visible) return; cam.updateMatrixWorld(true); const len = ss(.645, .69, u) * 1.5; m4.copy(cam.matrixWorld).invert().multiply(phone.matrixWorld); const o = tmp.set(0, .079, 0).applyMatrix4(m4).clone(), dir = pv.set(0, 1, 0).transformDirection(m4).clone(), sx = V(1, 0, 0).transformDirection(m4), W0 = .034 * phone.scale.x
        for (let i = 0; i <= cn; i++) { const x = i / cn * len, f = x * x; const px = o.x + dir.x * Math.min(x, .5) + f * (fall ? .1 : .55) + Math.sin(x * 9 - tick * 1.6) * .03 * x, py = o.y + dir.y * (x - x * x * .55) * (fall ? 1.2 : .8) + Math.sin(x * 8 - tick * 1.9) * .05 * x, pz = o.z + dir.z * x + f * (fall ? -.2 : .75); const tw = Math.sin(x * 5 - tick * .7) * .6 * x; cp[i * 6] = px - sx.x * W0; cp[i * 6 + 1] = py - sx.y * W0; cp[i * 6 + 2] = pz - (sx.z + tw) * W0; cp[i * 6 + 3] = px + sx.x * W0; cp[i * 6 + 4] = py + sx.y * W0; cp[i * 6 + 5] = pz + (sx.z + tw) * W0 } curlG.attributes.position.needsUpdate = true }
      // the long part hangs in the air where you have been
      rib.visible = u > U0 + .01; if (rib.visible) { const hd = Math.min(u, .914) - .006; let e = 0; while (e < rn - 1 && SP[e + 1].u < hd) e++; const S = SP[e].s
        for (let i = 0; i < rn; i++) { const q = SP[Math.min(i, e)], back = S - q.s, wd = RW * .5 * ss(-4, 90, back) * (i > e ? 0 : 1), ph = q.s * .045 - tick * .13, amp = ss(10, 160, back), j = i * 6; const nx = q.p.x - HX, nz = q.p.z + 2590, nl = Math.hypot(nx, nz) || 1, sw = Math.sin(ph) * 5 * amp + Math.sin(ph * .37 + 1) * 6 * amp, lean = .30 + Math.sin(ph * .8) * .34 * amp, x = q.p.x + nx / nl * (12 + sw), y = mix(q.p.y, k[1], .42 * ss(20, 260, back)) - 9 + Math.sin(ph * .6 + 2) * 4 * amp, z = q.p.z + nz / nl * (12 + sw); rp[j] = x - nx / nl * lean * wd; rp[j + 1] = y - wd; rp[j + 2] = z - nz / nl * lean * wd; rp[j + 3] = x + nx / nl * lean * wd; rp[j + 4] = y + wd; rp[j + 5] = z + nz / nl * lean * wd } rg.attributes.position.needsUpdate = true }
      // clouds, birds, shadow, ring
      scene.pg.visible = mist.value < .35; floor.visible = u < .165; cl1.forEach(m => { m.visible = u < .66 }); cl2.forEach(m => { m.visible = u > .5 })
      const bo = ss(.29, .34, u) * (1 - ss(.50, .54, u)); birds.forEach((m, i) => { m.visible = bo > 0 || (u > .70 && u < .9); if (!m.visible) return; const v = path(clamp(u + .012)); const z = m.o[2] - (1 - bo) * 30 * (u < .7 ? 1 : 0); pv.set(m.o[0] + 7 + Math.sin(t * .4 + i) * 1.2, m.o[1] + 1.5 + Math.sin(t * .6 + i * 2), z).applyAxisAngle(UP, k[4]); m.position.set(k[0] + pv.x, k[1] + pv.y + (u > .7 ? 5 : 0), k[2] + pv.z); m.rotation.set(0, k[4], k[5] * .8); m.scale.set(1, Math.sin(t * 5 + i * 1.7) * 1.3 + .3, 1) })
      { const gx = k[0] + (u < .5 ? 10 : 2.4), gz = k[2] - 6, h = u > .56 && u < .66 ? ROADY : land(gx, gz); shadow.visible = u > .2 && u < .70; shadow.position.set(gx, Math.max(h, ROADY) + (Math.abs(gx - MAT[0]) < 176 && Math.abs(gz - MAT[1]) < 112 ? 3 : .35), gz); shadow.rotation.z = k[4]; const s = 1 + (k[1] - h) * .012; shadow.scale.set(s, s, 1) }
      rings.forEach((m, i) => { const q = (tick % 9) / 9 + i / 3, f = q % 1; m.visible = u > .56 && u < .612; const s = .14 + f * .85; m.scale.set(s, s, .7 - f * .5) }); dashR.rotation.z = t * .25; RG.children[0].scale.setScalar(1 + Math.sin(tick * .8) * .006)
      s1.pop(u, .16, .175, .205, tick, .1); s2.pop(u, .512, .52, .55, tick, .1); s3.pop(u, .562, .572, .617, tick, .08); s3.visible &&= tick % 6 < 5; s4.pop(u, .6235, .63, .66, tick, .12); s5.pop(u, .916, .922, .945, tick, -.1)
      w.fx.speed = clamp(dive * .8 + low * .5); w.fx.lines = Math.max(ss(.14, .165, u) * (1 - ss(.19, .22, u)) * .5, ss(.538, .555, u) * (1 - ss(.575, .59, u)) * .5, ss(.945, .985, u) * .75); w.fx.focus = [.5, .5]
      w.fx.split = ss(.6195, .624, u) * (1 - ss(.636, .645, u)); w.fx.ang = -.30; w.fx.sz = [1.5, 1.04, 1.35]; w.fx.so = [.10, 0, 0, 0, -.06, -.06]; w.fx.skew = Math.sin(u * 14) * 22
    },
  }
  return w
}
