// The city: a procedural Islamabad of square sectors, green belts and the Margalla Hills, with
// the fourteen projects as screens laid into the central sectors. One world, several scenes:
//   home   the survey: hills, plan, map key, outlying plots, the open plot (contact)
//   case   one plot's site, and the flight along the avenue to the next plot
//   about  the builder: zoning (skills) and the route of the record
// Each scene is a track of camera keyframes driven by one progress value (plus `intro`, 0 = the
// survey sheet seen from above, 1 = built). Camera, building heights, screen colour, pins, labels,
// zones, the route and the readout all read the same sample, so they always agree.
import * as THREE from 'three';
// Ground-truth ambient occlusion (GTAO) from the three.js repository, MIT.
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { gsap } from 'gsap';

export type CityProject = { code: string; name: string; img: string; parts?: string[] };
export type Scene = 'home' | 'case' | 'about';
export type Landmark = 'faisal' | 'park' | 'monument';
export type SectorInfo = { kind: 'project' | 'out' | 'open' | 'zone' | 'plain' | 'landmark'; index: number; name: string; c: number; r: number; landmark?: Landmark };
export type CityOptions = {
  scene: Scene;
  stage: HTMLElement;
  projects: CityProject[];
  mobile: boolean;
  /** Project pins, one per project, in project order (home). */
  pins?: HTMLElement[];
  /** Labels placed on named world points: elements with data-anchor="name". */
  anchors?: HTMLElement[];
  readout?: HTMLElement | null;
  north?: SVGElement | null;
  onHover?: (i: number) => void;
  /** Any sector under the pointer (null when none), in stage pixels. */
  onSector?: (info: SectorInfo | null, x: number, y: number) => void;
  onSectorPick?: (info: SectorInfo) => void;
  canPick?: (info: SectorInfo) => boolean;
  /** case: the project this page is about, and the next one. */
  focus?: number;
  next?: number;
  /** case: what the plot's sector shows on the walk. */
  caseData?: { code: string; problem: string; palette: string[]; chapters: string[]; nums?: string[]; parts?: string[]; gallery: string[]; alts?: string[] };
  /** case: the part of the page (or plate) the walk is showing, -1 when none. */
  onPart?: (k: number) => void;
  onPlate?: (k: number) => void;
  /** home: outlying plots to mark. about: stations on the route. */
  outlying?: number;
  /** home: plots the camera visits at street level before it pulls out to the plan. */
  tour?: number[];
  /** home: a capture of each outlying plot's live site, where there is one. */
  outImgs?: (string | null)[];
  stations?: number;
};
export type City = {
  setProgress: (p: number) => void;
  setNext: (q: number) => void;
  playIntro: () => gsap.core.Timeline;
  dive: (i: number) => Promise<DOMRect | null>;
  setHover: (i: number) => void;
  setZone: (k: number) => void;
  /** about: how many stations the route has reached. */
  reached: () => number;
  setActive: (on: boolean) => void;
  /** case: the distance to the next plot along the avenues, in km. */
  nextKm: number;
  destroy: () => void;
};

const C = {
  sheet: new THREE.Color('#f1ece1'),
  pad: new THREE.Color('#f8f4ea'),
  road: new THREE.Color('#d9d3c4'),
  belt: new THREE.Color('#b9ccaa'),
  tree: new THREE.Color('#6f9a6c'),
  tree2: new THREE.Color('#5a8760'),
  building: new THREE.Color('#faf6ec'),
  hill: new THREE.Color('#a9c096'),
  graphite: new THREE.Color('#211f1b'),
  margalla: new THREE.Color('#2f6b4f'),
  outPad: new THREE.Color('#d9e3c9'),
  rickshaw: new THREE.Color('#4f8a63'),
  taxi: new THREE.Color('#d9b648'),
  bus: new THREE.Color('#b8443a'),
  glass: new THREE.Color('#9db8c4'),
  lamp: new THREE.Color('#fff1c9'),
  water: new THREE.Color('#8fbdc2'),
  park: new THREE.Color('#a9c79b'),
  oval: new THREE.Color('#d3dbb8'),
  kite: new THREE.Color('#3a3430'),
  earth: new THREE.Color('#e3d9c2'),
};
// Zoning colours (about): muted, one per discipline.
const ZONE_COLORS = ['#6f9a80', '#b39a68', '#7891a6', '#a8857f'].map((c) => new THREE.Color(c));
const KM_PER_UNIT = 2 / 12; // a sector is 2 km square

// Build passes, checked one at a time with ?stage=N: 1 model (clay), 2 textures, 3 lighting, 4 details.
const F = { tex: true, light: true, detail: true };
const CLAY = new THREE.Color('#f2f2ef');

const PITCH = 12; // sector 10 + belt 2
const SECT = 10;
const PLOT_W = 8.4;
const PLOT_D = 5.25; // 16:10

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- shader injections ----------
const shared = {
  uTime: { value: 0 },
  uGrow: { value: 0 },
  uLow: { value: 1 },
  // R grass, G asphalt, B plaster: CC0 photographs from Poly Haven, greyscale, packed into one map.
  tDetail: { value: null as THREE.Texture | null },
  uDetailOn: { value: 0 },
};

type Surface = 'grass' | 'road' | 'wall' | 'tower';

const SURFACE_FN = /* glsl */ `
  uniform sampler2D tDetail; uniform float uDetailOn;
  varying vec3 vWN;
  float h21(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
`;

// Photographic grain up close, fading out with distance so the plan stays clean from above.
function surfaceGLSL(kind: Surface) {
  const head = `
    vec3 wp = vCloudPos;
    float camD = length(cameraPosition - wp);
    float near = (1.0 - smoothstep(16.0, 80.0, camD)) * uDetailOn;
  `;
  if (kind === 'grass') return head + `
    float t1 = texture2D(tDetail, wp.xz * 0.21).r;
    float t2 = texture2D(tDetail, wp.xz * 0.029 + 0.37).r;
    gl_FragColor.rgb *= mix(1.0, 0.86 + 0.28 * t2, uDetailOn * 0.8);
    gl_FragColor.rgb *= mix(1.0, 0.7 + 0.6 * t1, near * 0.85);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.9, 1.04, 0.92), near * (1.0 - t1) * 0.5);
  `;
  if (kind === 'road') return head + `
    float t = texture2D(tDetail, wp.xz * 0.42).g;
    float t2 = texture2D(tDetail, wp.xz * 0.06).g;
    gl_FragColor.rgb *= mix(1.0, 0.72 + 0.5 * t * (0.8 + 0.4 * t2), near);
  `;
  const wall = head + `
    vec3 n = normalize(vWN);
    vec2 fuv = abs(n.x) > 0.5 ? wp.zy : abs(n.z) > 0.5 ? wp.xy : wp.xz;
    float pt = texture2D(tDetail, fuv * 0.55).b;
    gl_FragColor.rgb *= mix(1.0, 0.84 + 0.32 * pt, near);
  `;
  if (kind === 'wall') return wall;
  return wall + `
    // Windows: a grid on every wall, glass that catches the sky, a few lit rooms.
    if (abs(n.y) < 0.5 && vBase < 0.93 && wp.y > 0.32) {
      float along = abs(n.x) > 0.5 ? wp.z : wp.x;
      vec2 cell = vec2(along / 0.46, (wp.y - 0.32) / 0.52);
      vec2 f = fract(cell);
      float win = step(0.2, f.x) * step(f.x, 0.8) * step(0.26, f.y) * step(f.y, 0.82);
      float r = h21(floor(cell) + floor(wp.xz * 0.37));
      vec3 glass = mix(vec3(0.33, 0.39, 0.40), vec3(0.66, 0.74, 0.76), f.y);
      glass = mix(glass, vec3(1.0, 0.9, 0.7), step(0.88, r) * 0.85);
      glass *= 0.85 + 0.3 * r;
      float k = win * near * 0.9;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, glass * (0.75 + 0.35 * dot(gl_FragColor.rgb, vec3(0.33))), k);
      gl_FragColor.rgb *= 1.0 - (1.0 - step(0.06, f.y)) * near * 0.18;
    }
  `;
}

const CLOUD_FN = /* glsl */ `
  varying vec3 vCloudPos;
  uniform float uTime;
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
    return mix(mix(h2(i), h2(i+vec2(1,0)), u.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), u.x), u.y); }
  float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*n2(p); p *= 2.03; a *= 0.5; } return v; }
  float cloud(vec3 w){ float c = fbm(w.xz * 0.028 + vec2(uTime * 0.012, uTime * 0.005)); return mix(1.0, 0.8, smoothstep(0.52, 0.72, c)); }
`;

const WORLD_POS = /* glsl */ `
  vec4 cw = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cw = instanceMatrix * cw;
  #endif
  vCloudPos = (modelMatrix * cw).xyz;
`;

const GROW = /* glsl */ `
  float g = clamp((uGrow - aDelay) / 0.28, 0.0, 1.0);
  g = 1.0 - pow(1.0 - g, 3.0);
  transformed.y *= max(g, 0.002) * mix(1.0, uLow, aProj);
`;

/** Lambert with drifting cloud shadows; optionally grows per instance from the ground. */
function cityMaterial(color: THREE.Color, opts: { grow?: boolean; contour?: boolean; vertexColors?: boolean; surface?: Surface } = {}) {
  const m = new THREE.MeshLambertMaterial({ color: F.tex ? color : CLAY });
  const clouds = F.detail, contour = F.detail && opts.contour, ao = F.light && opts.grow;
  const surf = F.tex && opts.surface ? opts.surface : null;
  // three.js keys programs on onBeforeCompile.toString(), which is the same text for every variant here.
  const key = `city:${opts.grow ? 1 : 0}${contour ? 1 : 0}${ao ? 1 : 0}${clouds ? 1 : 0}:${surf ?? '-'}`;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCloudPos;\nvarying float vBase;\n${surf ? 'varying vec3 vWN;' : ''}\n${opts.grow ? 'attribute float aDelay; attribute float aProj; uniform float uGrow; uniform float uLow;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBase = position.y;\n${opts.grow ? GROW : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${WORLD_POS}\n${surf ? `
        vec3 wn = objectNormal;
        #ifdef USE_INSTANCING
          wn = mat3(instanceMatrix) * wn;
        #endif
        vWN = mat3(modelMatrix) * wn;` : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vBase;\n${CLOUD_FN}\n${surf ? SURFACE_FN : ''}`)
      .replace('#include <dithering_fragment>', `
        ${surf ? surfaceGLSL(surf) : ''}
        ${ao ? 'gl_FragColor.rgb *= mix(0.74, 1.0, smoothstep(0.0, 0.45, vBase));' : ''}
        ${clouds ? 'gl_FragColor.rgb *= cloud(vCloudPos);' : ''}
        ${contour ? `
          float hy = vCloudPos.y;
          float line = 1.0 - smoothstep(0.0, 0.09, abs(fract(hy / 1.6) - 0.5) * 2.0 - 0.9) ;
          float on = step(0.25, hy);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.243, 0.42, 0.322), line * on * 0.55);` : ''}
        #include <dithering_fragment>`);
  };
  return m;
}

function growDepth() {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.customProgramCacheKey = () => 'city:growDepth';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDelay; attribute float aProj; uniform float uGrow; uniform float uLow;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${GROW}`);
  };
  return m;
}

// A screen laid into a plot: tinted to the plan's greens, true color when lit.
function plotMaterial(tex: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { tMap: { value: tex }, uColor: { value: 0 }, uFade: { value: 0 }, uReady: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMap; uniform float uColor; uniform float uFade; uniform float uReady; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tMap, vUv).rgb;
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        vec3 tint = mix(vec3(0.16, 0.21, 0.19), vec3(0.88, 0.92, 0.89), smoothstep(0.02, 0.95, l));
        vec3 base = vec3(0.93, 0.94, 0.92);
        vec3 col = mix(tint, c, uColor);
        col = mix(base, col, uReady);
        gl_FragColor = vec4(mix(base, col, uFade), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// ---------- camera poses ----------
type Pose = { pos: THREE.Vector3; target: THREE.Vector3; up: THREE.Vector3; fov: number };
const pose = (p: number[], t: number[], fov: number, up = [0, 1, 0]): Pose => ({
  pos: new THREE.Vector3(...p), target: new THREE.Vector3(...t), up: new THREE.Vector3(...up), fov,
});

export function createCity(opts: CityOptions): City {
  const { scene, stage, projects, readout, north, mobile } = opts;
  const pins = opts.pins ?? [];
  const anchors = opts.anchors ?? [];
  const level = Math.min(4, Math.max(1, Number(new URLSearchParams(location.search).get('stage')) || 4));
  F.tex = level >= 2; F.light = level >= 3; F.detail = level >= 4;
  stage.dataset.cityStage = String(level);
  const rand = rng(1958); // the year Islamabad was chosen as the capital
  const ROWS = mobile ? [-2, -1, 0, 1, 2, 3] : [-3, -2, -1, 0, 1, 2, 3, 4];
  const COLS = mobile ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7];

  // Poses. Desktop: hero looks across the city towards the hills; plan looks straight down on
  // rows A and B. Phones: the plan turns 90 degrees so the seven plots run down the screen.
  const TOP = mobile ? pose([0, 190, 6.01], [0, 0, 6], 40, [1, 0, 0]) : pose([0, 180, 6.01], [0, 0, 6], 30, [0, 0, -1]);
  const HERO = mobile ? pose([24, 20, 88], [0, 10, -18], 46) : pose([44, 15, 64], [-6, 7, -22], 34);
  const PLAN = mobile ? pose([0, 118, 6.01], [0, 0, 6], 40, [1, 0, 0]) : pose([0, 112, 40], [0, 0, 11], 30);

  // ---------- renderer ----------
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
    let dpr = Math.min(devicePixelRatio, mobile ? 1.5 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(C.sheet, 1);
  renderer.shadowMap.enabled = !mobile && F.light;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  if (F.tex && !shared.tDetail.value) {
    shared.tDetail.value = new THREE.TextureLoader().load('/tex/detail.jpg', (t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
      shared.uDetailOn.value = 1;
    });
  } else if (shared.tDetail.value) shared.uDetailOn.value = 1;
  const canvas = renderer.domElement;
  canvas.className = 'city__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const scene3 = new THREE.Scene();
  if (F.light) scene3.fog = new THREE.Fog(C.sheet, mobile ? 120 : 150, mobile ? 260 : 330);
  const camera = new THREE.PerspectiveCamera(30, 1, scene === 'case' ? 0.3 : 1, 800);

  // Afternoon light from the south-west: long shadows towards the hills, lit and shaded faces.
  scene3.add(new THREE.HemisphereLight(0xf4f6f0, C.belt, F.light ? 1.45 : 2.1));
  const sun = new THREE.DirectionalLight(0xfff6e8, F.light ? 2.7 : 2.2);
  sun.position.set(-70, 58, 52);
  // Case pages sit at street level: a lower, warmer afternoon sun and occlusion in every corner.
  let composer: EffectComposer | null = null;
  let gtao: GTAOPass | null = null;
  if (scene === 'case') {
    sun.color.set(0xffe4c0);
    sun.intensity *= 1.08;
    sun.position.set(-62, 38, 58);
    if (!mobile && F.light) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene3, camera));
      gtao = new GTAOPass(scene3, camera, 512, 512);
      gtao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 8, distanceFallOff: 1, screenSpaceRadius: false });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 8 });
      gtao.blendIntensity = 0;
      // The normal pass has to grow the city the way the shaded pass does, or AO draws ghosts of unbuilt blocks.
      gtao.normalMaterial.customProgramCacheKey = () => 'city:gtaoNormal';
      gtao.normalMaterial.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, shared);
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float aDelay; attribute float aProj; uniform float uGrow; uniform float uLow;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>\n${GROW}`);
      };
      composer.addPass(gtao);
      composer.addPass(new OutputPass());
    }
  }
  sun.castShadow = !mobile && F.light;
  if (!F.light) sun.intensity = 1.2;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 80, bottom: -80, near: 10, far: 260 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 2.5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene3.add(sun);

  // ---------- ground and sectors ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), cityMaterial(C.belt, { surface: 'grass' }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene3.add(ground);

  // Plot footprint in world axes. On phones the plan is turned a quarter, so the plots turn with it
  // and their screens stay upright; their order is mirrored so A-1 sits at the top.
  const PX = mobile ? PLOT_D : PLOT_W, PZ = mobile ? PLOT_W : PLOT_D;
  const colOf = (i: number) => (mobile ? 3 - (i % 7) : (i % 7) - 3);
  const projSectors = new Map<string, number>(); // "c,r" -> project index
  projects.forEach((_, i) => projSectors.set(`${colOf(i)},${Math.floor(i / 7)}`, i));

  const OX = mobile ? 3.6 : 5.8, OZ = mobile ? 5.8 : 3.6; // an outlying plot's screen, 16:10
  // The open plot (home): an empty sector by the hills, staked out for the next project.
  const RES = scene === 'home' ? (mobile ? { c: 3, r: -2 } : { c: 4, r: -3 }) : null;
  const isRes = (c: number, r: number) => !!RES && RES.c === c && RES.r === r;

  // Landmark sectors: Islamabad's own, placed where the city has them relative to the grid.
  const LM: Record<string, { key: Landmark; c: number; r: number }> = Object.fromEntries((mobile
    ? [{ key: 'faisal', c: 0, r: -2 }, { key: 'park', c: 0, r: 3 }, { key: 'monument', c: 1, r: 2 }]
    : [{ key: 'faisal', c: -6, r: -3 }, { key: 'park', c: -5, r: 2 }, { key: 'monument', c: -3, r: 4 }]
  ).map((l) => [`${l.c},${l.r}`, l as { key: Landmark; c: number; r: number }]));

  const sectors: { c: number; r: number; cx: number; cz: number; proj: number; out: number; res: boolean; lm: Landmark | null }[] = [];
  for (const r of ROWS) for (const c of COLS) {
    sectors.push({ c, r, cx: c * PITCH, cz: r * PITCH, proj: projSectors.get(`${c},${r}`) ?? -1, out: -1, res: isRes(c, r), lm: LM[`${c},${r}`]?.key ?? null });
  }
  // Outlying plots (home): the archive, spread over the rest of the city in a fixed order.
  const outN = scene === 'home' ? Math.min(opts.outlying ?? 0, 40) : 0;
  const hash = (c: number, r: number) => { const x = Math.sin(c * 127.1 + r * 311.7) * 43758.5453; return x - Math.floor(x); };
  const outSectors = sectors.filter((x) => x.proj < 0 && !x.res && !x.lm).sort((a, b) => hash(a.c, a.r) - hash(b.c, b.r)).slice(0, outN);
  outSectors.forEach((x, k) => (x.out = k));

  // Road base per sector, four sub-sector pads on top.
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const roads = new THREE.InstancedMesh(box, cityMaterial(C.road, { surface: 'road' }), sectors.length);
  const pads = new THREE.InstancedMesh(box, cityMaterial(new THREE.Color(1, 1, 1), { surface: 'wall' }), sectors.length * 4);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3();
  sectors.forEach((sec, i) => {
    roads.setMatrixAt(i, m4.compose(v.set(sec.cx, 0, sec.cz), q, s.set(SECT, 0.06, SECT)));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz], k) => {
      // The open plot has no sub-sectors yet: bare earth instead.
      const sy = sec.res ? 0.001 : 0.12;
      pads.setMatrixAt(i * 4 + k, m4.compose(v.set(sec.cx + dx * 2.6, 0, sec.cz + dz * 2.6), q, s.set(4.4, sy, 4.4)));
      pads.setColorAt(i * 4 + k, !F.tex ? CLAY : sec.out >= 0 ? C.outPad : C.pad);
    });
  });
  roads.receiveShadow = pads.receiveShadow = true;
  scene3.add(roads, pads);

  // ---------- buildings ----------
  const bld: { x: number; z: number; w: number; d: number; h: number; proj: number }[] = [];
  const maxDist = Math.hypot(COLS[COLS.length - 1] * PITCH, ROWS[ROWS.length - 1] * PITCH);
  for (const sec of sectors) {
    const isProj = sec.proj >= 0;
    if (sec.res || sec.lm) continue;
    // Houses on a 3 x 3 lot grid in each sub-sector.
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const x = sec.cx + dx * 2.6 + (a - 1) * 1.42;
        const z = sec.cz + dz * 2.6 + (b - 1) * 1.42;
        const lx = x - sec.cx, lz = z - sec.cz;
        if (Math.abs(lx) < 1.8 && Math.abs(lz) < 1.8) continue; // markaz
        if (dx === 1 && dz === 1 && a === 2 && b === 2) continue; // the sector's mosque
        if (isProj && Math.abs(lx) < PX / 2 + 0.5 && Math.abs(lz) < PZ / 2 + 0.5) continue; // the screen
        if (sec.out >= 0 && opts.outImgs?.[sec.out] && Math.abs(lx) < OX / 2 + 0.5 && Math.abs(lz) < OZ / 2 + 0.5) continue;
        if (rand() < 0.16) continue;
        bld.push({ x, z, w: 0.75 + rand() * 0.4, d: 0.75 + rand() * 0.4, h: 0.32 + rand() * 0.38 + (rand() < 0.08 ? 0.4 : 0), proj: isProj ? 1 : 0 });
      }
    }
    // Markaz towers (not where a screen sits, nor where an outlying plot's flag stands).
    if (!isProj && sec.out < 0) {
      const n = 3 + Math.floor(rand() * 2);
      for (let k = 0; k < n; k++) {
        const ang = (k / n) * Math.PI * 2 + rand();
        bld.push({ x: sec.cx + Math.cos(ang) * 0.85, z: sec.cz + Math.sin(ang) * 0.85, w: 0.8 + rand() * 0.5, d: 0.8 + rand() * 0.5, h: 0.9 + rand() * 1.1, proj: 0 });
      }
    }
  }
  // Blue Area: the one strip of towers, along the avenue north of row A.
  const BLUE_Z = -PITCH / 2;
  const CENTAURUS_X = mobile ? -PITCH * 2.5 : PITCH * 2.5;
  for (let x = COLS[0] * PITCH - 4; x < COLS[COLS.length - 1] * PITCH + 4; x += 1.5) {
    if (rand() < 0.22) continue;
    if (RES && RES.r === -1 && Math.abs(x - RES.c * PITCH) < SECT / 2) continue;
    if (Math.abs(x - CENTAURUS_X) < 3.2) continue;
    // Case: keep the avenue behind the project's notice clear.
    if (scene === 'case' && (opts.focus ?? -1) >= 0 && Math.abs(x - colOf(opts.focus!) * PITCH) < 3.4 && Math.abs(BLUE_Z - Math.floor(opts.focus! / 7) * PITCH) < PITCH) continue;
    const side = rand() < 0.5 ? -1 : 1;
    bld.push({ x, z: BLUE_Z + side * 0.55, w: 1 + rand() * 0.5, d: 0.8 + rand() * 0.3, h: 2.4 + rand() * 3.8 + (rand() < 0.1 ? 3 : 0), proj: 0 });
  }
  const bGeo = box.clone();
  const bDelay = new Float32Array(bld.length);
  const bProj = new Float32Array(bld.length);
  const buildings = new THREE.InstancedMesh(bGeo, cityMaterial(C.building, { grow: true, surface: 'tower' }), bld.length);
  // Case: the bands between the plot and the sector edge become a plaza for boards and kiosks.
  const fFocus = scene === 'case' ? (opts.focus ?? -1) : -1;
  const fcx = fFocus >= 0 ? colOf(fFocus) * PITCH : 0, fcz = fFocus >= 0 ? Math.floor(fFocus / 7) * PITCH : 0;
  const plaza = (x: number, z: number) => {
    if (fFocus < 0) return false;
    const dx = x - fcx, dz = z - fcz;
    if (Math.abs(dx) > SECT / 2 + 0.3 || Math.abs(dz) > SECT / 2 + 0.3) return false;
    return mobile ? Math.abs(dz) < PLOT_W / 2 + 0.7 : Math.abs(dx) < PLOT_W / 2 + 0.7;
  };
  bld.forEach((b, i) => {
    const gone = plaza(b.x, b.z);
    buildings.setMatrixAt(i, m4.compose(v.set(b.x, gone ? -5 : 0.12, b.z), q, s.set(gone ? 0.001 : b.w, gone ? 0.001 : b.h, gone ? 0.001 : b.d)));
    bDelay[i] = (Math.hypot(b.x, b.z - 6) / maxDist) * 0.62 + rand() * 0.12;
    bProj[i] = b.proj;
  });
  bGeo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(bDelay, 1));
  bGeo.setAttribute('aProj', new THREE.InstancedBufferAttribute(bProj, 1));
  buildings.castShadow = buildings.receiveShadow = true;
  buildings.customDepthMaterial = growDepth();
  // Case: the houses of the plot's own sector are painted in the project's palette.
  if (scene === 'case' && opts.caseData?.palette.length && (opts.focus ?? -1) >= 0 && F.tex) {
    const fc = projects.length ? new THREE.Vector3(colOf(opts.focus!) * PITCH, 0, Math.floor(opts.focus! / 7) * PITCH) : new THREE.Vector3();
    const pal = opts.caseData.palette.map((h) => new THREE.Color(h).lerp(new THREE.Color('#ffffff'), 0.35));
    (buildings.material as THREE.MeshLambertMaterial).color.set(0xffffff);
    let k = 0;
    bld.forEach((b, i) => {
      const inside = Math.abs(b.x - fc.x) < SECT / 2 + 0.2 && Math.abs(b.z - fc.z) < SECT / 2 + 0.2;
      buildings.setColorAt(i, inside ? pal[k++ % pal.length] : C.building);
    });
  }
  scene3.add(buildings);

  // ---------- avenues down the middle of every green belt ----------
  const X0 = COLS[0] * PITCH - PITCH / 2, X1 = COLS[COLS.length - 1] * PITCH + PITCH / 2;
  const Z0 = ROWS[0] * PITCH - PITCH / 2, Z1 = ROWS[ROWS.length - 1] * PITCH + PITCH / 2;
  const hAve = [...ROWS, ROWS[ROWS.length - 1] + 1].map((r) => r * PITCH - PITCH / 2);
  const vAve = [...COLS, COLS[COLS.length - 1] + 1].map((c) => c * PITCH - PITCH / 2);
  const AVE_W = 0.72;
  const avenues = new THREE.InstancedMesh(box, cityMaterial(C.road, { surface: 'road' }), hAve.length + vAve.length);
  hAve.forEach((z, i) => avenues.setMatrixAt(i, m4.compose(v.set((X0 + X1) / 2, 0, z), q, s.set(X1 - X0, 0.035, AVE_W))));
  vAve.forEach((x, i) => avenues.setMatrixAt(hAve.length + i, m4.compose(v.set(x, 0, (Z0 + Z1) / 2), q, s.set(AVE_W, 0.035, Z1 - Z0))));
  avenues.receiveShadow = true;
  scene3.add(avenues);

  // ---------- the Margalla Hills, north of the grid ----------
  const southEdge = Z0 - 4;
  const hillY = (x: number, z: number) => {
    const d = southEdge - z; // depth into the hills
    // Front range: a steep wooded face cut by spurs; a higher range behind it.
    const front = 15 + Math.sin(x * 0.047 + 0.7) * 4 + Math.sin(x * 0.13 + 2.1) * 2.2 + Math.sin(x * 0.29 + 1.3) * 0.9;
    const spur = Math.max(0, Math.sin(x * 0.18 + d * 0.06)) * 3 * THREE.MathUtils.smoothstep(d, 4, 22);
    const back = 13 + Math.sin(x * 0.031 + 4.0) * 6 + Math.sin(x * 0.083) * 3 + Math.sin(x * 0.21 + 0.4) * 1.2;
    const y = THREE.MathUtils.smoothstep(d, 0, 20) * (front + spur)
      + THREE.MathUtils.smoothstep(d, 34, 62) * back
      - THREE.MathUtils.smoothstep(d, 22, 34) * THREE.MathUtils.smoothstep(d, 46, 34) * 3;
    return Math.max(0, y);
  };
  const hillGeo = new THREE.PlaneGeometry(520, 90, mobile ? 160 : 300, mobile ? 40 : 70);
  hillGeo.rotateX(-Math.PI / 2);
  hillGeo.translate(0, 0, southEdge - 45);
  const hp = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hp.count; i++) hp.setY(i, hillY(hp.getX(i), hp.getZ(i)));
  hillGeo.computeVertexNormals();
  const hills = new THREE.Mesh(hillGeo, cityMaterial(C.hill, { contour: true, surface: 'grass' }));
  hills.receiveShadow = true;
  scene3.add(hills);

  // ---------- trees: both sides of every avenue, and a forest on the hills ----------
  const cone = new THREE.ConeGeometry(0.34, 1, 6);
  cone.translate(0, 0.5, 0);
  const tp: { x: number; y: number; z: number; h: number; w: number; c: number; d: number }[] = [];
  const step = mobile ? 1.6 : 1.15;
  const side = () => (rand() < 0.5 ? -1 : 1) * (AVE_W / 2 + 0.28 + rand() * 0.3);
  const belt = (x: number, z: number) => (Math.hypot(x, z - 6) / maxDist) * 0.62 + 0.18 + rand() * 0.15;
  for (const z of hAve) for (let x = X0; x < X1; x += step) {
    if (rand() < 0.3 || Math.abs(z - BLUE_Z) < 1.4) continue;
    const tx = x + rand() * step, tz = z + side();
    tp.push({ x: tx, y: 0, z: tz, h: 0.7 + rand() * 0.9, w: 1, c: rand(), d: belt(tx, tz) });
  }
  for (const x of vAve) for (let z = Z0; z < Z1; z += step) {
    if (rand() < 0.3 || Math.abs(z - BLUE_Z) < 1.4) continue;
    const tx = x + side(), tz = z + rand() * step;
    tp.push({ x: tx, y: 0, z: tz, h: 0.7 + rand() * 0.9, w: 1, c: rand(), d: belt(tx, tz) });
  }
  if (F.detail) {
    const n = mobile ? 2600 : 7000;
    for (let k = 0; k < n; k++) {
      const x = (rand() - 0.5) * 360, z = southEdge - 1 - rand() * 80;
      const y = hillY(x, z);
      if (y < 0.5 || rand() < 0.25) continue;
      tp.push({ x, y: y - 0.1, z, h: 0.9 + rand() * 0.8, w: 0.9 + rand() * 0.45, c: rand() * 0.7, d: 0.72 + rand() * 0.2 });
    }
  }
  const tDelay = new Float32Array(tp.length);
  const tProj = new Float32Array(tp.length);
  const trees = new THREE.InstancedMesh(cone, cityMaterial(new THREE.Color(1, 1, 1), { grow: true }), tp.length);
  tp.forEach((t, i) => {
    trees.setMatrixAt(i, m4.compose(v.set(t.x, t.y, t.z), q, s.set(t.w, t.h, t.w)));
    trees.setColorAt(i, !F.tex ? CLAY : t.c > 0.5 ? C.tree : C.tree2);
    tDelay[i] = t.d;
  });
  cone.setAttribute('aDelay', new THREE.InstancedBufferAttribute(tDelay, 1));
  cone.setAttribute('aProj', new THREE.InstancedBufferAttribute(tProj, 1));
  trees.castShadow = !mobile;
  trees.customDepthMaterial = growDepth();
  scene3.add(trees);

  // ---------- traffic: small cars on the avenues, the city's idle motion ----------
  type Car = { axis: 0 | 1; lane: number; t: number; v: number };
  const cars: Car[] = [];
  const carN = F.detail ? (mobile ? 70 : 190) : 0;
  for (let k = 0; k < carN; k++) {
    const axis = rand() < 0.6 ? 0 : 1;
    const lines = axis === 0 ? hAve : vAve;
    // Jinnah Avenue (through the Blue Area) is the busy one.
    const line = axis === 0 && rand() < 0.25 ? BLUE_Z : lines[Math.floor(rand() * lines.length)];
    const dir = rand() < 0.5 ? -1 : 1;
    cars.push({ axis, lane: line + dir * 0.17, t: rand(), v: dir * (0.009 + rand() * 0.012) });
  }
  const carGeo = new THREE.BoxGeometry(1, 1, 1);
  carGeo.translate(0, 0.5, 0);
  const carMesh = new THREE.InstancedMesh(carGeo, cityMaterial(new THREE.Color(1, 1, 1)), Math.max(1, carN));
  carMesh.count = carN;
  const carColors = [C.building, C.building, C.building, C.graphite, C.margalla, C.rickshaw, C.rickshaw, C.taxi];
  cars.forEach((_, k) => carMesh.setColorAt(k, carColors[Math.floor(rand() * carColors.length)]));
  carMesh.visible = false;
  scene3.add(carMesh);
  function moveCars(dt: number) {
    cars.forEach((c, k) => {
      c.t = (c.t + c.v * dt + 1) % 1;
      const along = c.axis === 0 ? X0 + c.t * (X1 - X0) : Z0 + c.t * (Z1 - Z0);
      if (c.axis === 0) m4.compose(v.set(along, 0.03, c.lane), q, s.set(0.46, 0.2, 0.22));
      else m4.compose(v.set(c.lane, 0.03, along), q, s.set(0.22, 0.2, 0.46));
      carMesh.setMatrixAt(k, m4);
    });
    carMesh.instanceMatrix.needsUpdate = true;
  }
  moveCars(0);

  const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const blankTex = new THREE.DataTexture(new Uint8Array([241, 236, 225, 255]), 1, 1);
  blankTex.needsUpdate = true;
  // ---------- outlying plots: a survey flag in each markaz ----------
  const flagN = outSectors.length;
  const poles = new THREE.InstancedMesh(box, cityMaterial(C.graphite), Math.max(1, flagN));
  const flags = new THREE.InstancedMesh(box, cityMaterial(C.margalla), Math.max(1, flagN));
  poles.count = flags.count = flagN;
  const flagAt = (x: { cx: number; cz: number }, k: number) => (opts.outImgs?.[k] ? V3(x.cx - OX / 2 - 0.5, 0, x.cz - OZ / 2 - 0.5) : V3(x.cx, 0, x.cz));
  outSectors.forEach((x, k) => {
    const f = flagAt(x, k);
    poles.setMatrixAt(k, m4.compose(v.set(f.x, 0.1, f.z), q, s.set(0.12, 3.2, 0.12)));
    flags.setMatrixAt(k, m4.compose(v.set(f.x + 0.62, 2.55, f.z), q, s.set(1.1, 0.62, 0.06)));
  });
  poles.castShadow = flags.castShadow = !mobile;
  scene3.add(poles, flags);
  // Where a live site was captured, its first screen lies in the markaz like a smaller plot.
  // Textures load only once the camera heads out to them.
  const outScreens = outSectors.map((x, k) => {
    const src = opts.outImgs?.[k];
    if (!src) return null;
    const mat = plotMaterial(blankTex);
    mat.uniforms.uFade.value = 1;
    const g = new THREE.Group();
    g.position.set(x.cx, 0, x.cz);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(OX + 0.24, 0.24, OZ + 0.24), cityMaterial(C.graphite));
    slab.position.y = 0.12;
    slab.castShadow = slab.receiveShadow = !mobile;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(mobile ? OZ : OX, mobile ? OX : OZ), mat);
    screen.rotation.x = -Math.PI / 2;
    if (mobile) screen.rotation.z = Math.PI / 2;
    screen.position.y = 0.25;
    g.add(slab, screen);
    scene3.add(g);
    return { src, mat, loaded: false };
  });
  function loadOut() {
    outScreens.forEach((o) => {
      if (!o || o.loaded || !F.tex) return;
      o.loaded = true;
      new THREE.TextureLoader().load(o.src, (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        o.mat.uniforms.tMap.value = t;
        gsap.to(o.mat.uniforms.uReady, { value: 1, duration: 0.6 });
      });
    });
  }

  // ---------- the open plot: survey stakes, a taped boundary and a sign ----------
  const resGroup = new THREE.Group();
  const RESP = RES ? new THREE.Vector3(RES.c * PITCH, 0, RES.r * PITCH) : new THREE.Vector3();
  if (RES) {
    resGroup.position.copy(RESP);
    const earth = new THREE.Mesh(new THREE.BoxGeometry(SECT - 0.6, 0.1, SECT - 0.6), cityMaterial(C.earth));
    earth.position.y = 0.05;
    earth.receiveShadow = true;
    resGroup.add(earth);
    const half = (SECT - 1.6) / 2;
    const stakeXs: number[] = [];
    for (let t = -half; t <= half + 0.01; t += half / 4) stakeXs.push(t);
    const stakes = new THREE.InstancedMesh(box, cityMaterial(C.margalla), stakeXs.length * 4);
    let k = 0;
    for (const t of stakeXs) for (const [x, z] of [[t, -half], [t, half], [-half, t], [half, t]]) {
      stakes.setMatrixAt(k++, m4.compose(v.set(x, 0.1, z), q, s.set(0.1, 0.7, 0.1)));
    }
    stakes.castShadow = !mobile;
    const tapeMat = cityMaterial(C.margalla);
    for (const [x, z, sx, sz] of [[0, -half, half * 2, 0.04], [0, half, half * 2, 0.04], [-half, 0, 0.04, half * 2], [half, 0, 0.04, half * 2]]) {
      const tape = new THREE.Mesh(box, tapeMat);
      tape.position.set(x, 0.62, z);
      tape.scale.set(sx, 0.04, sz);
      resGroup.add(tape);
    }
    // The sign: drawn on a canvas in the site's display face.
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 600;
    const g = cv.getContext('2d')!;
    const disp = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
    g.fillStyle = '#f6f7f4'; g.fillRect(0, 0, 1024, 600);
    g.fillStyle = '#2f6b4f'; g.fillRect(0, 0, 1024, 92);
    g.fillStyle = '#f6f7f4'; g.font = `600 44px ${disp}`; g.fillText('PLOT X-1, OPEN FOR ALLOTMENT', 48, 62);
    g.fillStyle = '#211f1b'; g.font = `600 112px ${disp}`; g.fillText('Your product', 48, 250);
    g.fillText('goes here.', 48, 370);
    g.font = `400 40px ${disp}`; g.fillStyle = '#655f55'; g.fillText('Islamabad, sector plan 2026. Apply by email.', 48, 520);
    const signTex = new THREE.CanvasTexture(cv);
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = 4;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.46), new THREE.MeshBasicMaterial({ map: F.tex ? signTex : null, color: F.tex ? 0xffffff : CLAY }));
    board.position.set(0.8, 2.5, 1.6);
    board.rotation.y = 0.55;
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.56, 0.08), cityMaterial(C.graphite));
    back.position.copy(board.position);
    back.rotation.y = board.rotation.y;
    back.translateZ(-0.05);
    back.castShadow = !mobile;
    const legs = [-1.5, 1.5].map((dx) => {
      const leg = new THREE.Mesh(box, cityMaterial(C.graphite));
      leg.scale.set(0.12, 1.3, 0.12);
      leg.position.copy(board.position).add(v.set(Math.cos(board.rotation.y) * dx, -2.5, -Math.sin(board.rotation.y) * dx));
      leg.castShadow = !mobile;
      return leg;
    });
    resGroup.add(stakes, back, board, ...legs);
    scene3.add(resGroup);
  }

  // ---------- zoning (about): four districts, one per discipline ----------
  const zoneDefs = scene === 'about'
    ? (mobile
      ? [{ c: [-4, -3], r: [-2, -1] }, { c: [2, 3], r: [-2, -1] }, { c: [-4, -3], r: [2, 3] }, { c: [2, 3], r: [2, 3] }]
      : [{ c: [-1, 1], r: [-3, -2] }, { c: [4, 6], r: [-3, -1] }, { c: [-1, 1], r: [2, 3] }, { c: [4, 6], r: [2, 3] }])
    : [];
  const zones = zoneDefs.map((z, k) => {
    const x0 = z.c[0] * PITCH - SECT / 2, x1 = z.c[1] * PITCH + SECT / 2;
    const z0 = z.r[0] * PITCH - SECT / 2, z1 = z.r[1] * PITCH + SECT / 2;
    const mat = new THREE.MeshBasicMaterial({ color: ZONE_COLORS[k], transparent: true, opacity: 0, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 1.2, z1 - z0 + 1.2), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((x0 + x1) / 2, 0.16, (z0 + z1) / 2);
    plane.renderOrder = 2;
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(x1 - x0 + 1.2, z1 - z0 + 1.2)), new THREE.LineBasicMaterial({ color: ZONE_COLORS[k], transparent: true, opacity: 0 }));
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(plane.position.x, 0.2, plane.position.z);
    scene3.add(plane, edge);
    return { plane, edge, center: new THREE.Vector3(plane.position.x, 0.4, plane.position.z), hot: 0 };
  });

  // ---------- the route (about): the record, drawn along the avenues ----------
  const routeStops = scene === 'about'
    ? (mobile ? [[-3, 4], [-2, 3], [-1, 3], [0, 2], [1, 1]] : [[-5, 5], [-3, 4], [-1, 3], [1, 2], [3, 1]]).slice(0, opts.stations ?? 5)
    : [];
  const stopPos = routeStops.map(([ix, iz]) => new THREE.Vector3(ix * PITCH - PITCH / 2, 0.3, iz * PITCH - PITCH / 2));
  const routePath = new THREE.CurvePath<THREE.Vector3>();
  const stopFrac: number[] = [];
  let route: THREE.Mesh | null = null;
  let routeIndexCount = 0;
  if (stopPos.length > 1) {
    for (let k = 0; k < stopPos.length - 1; k++) {
      const a = stopPos[k], b = stopPos[k + 1], corner = new THREE.Vector3(b.x, 0.3, a.z);
      routePath.add(new THREE.LineCurve3(a, corner));
      routePath.add(new THREE.LineCurve3(corner, b));
    }
    const lens = routePath.getCurveLengths();
    const total = lens[lens.length - 1];
    stopFrac.push(0);
    for (let k = 1; k < stopPos.length; k++) stopFrac.push(lens[k * 2 - 1] / total);
    const tube = new THREE.TubeGeometry(routePath, 400, 0.32, 6, false);
    routeIndexCount = tube.index!.count;
    route = new THREE.Mesh(tube, cityMaterial(C.margalla));
    route.castShadow = !mobile;
    tube.setDrawRange(0, 0);
    scene3.add(route);
    const discs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 24), cityMaterial(C.graphite), stopPos.length);
    stopPos.forEach((p, k) => discs.setMatrixAt(k, m4.compose(v.set(p.x, 0.3, p.z), q, s.set(1, 1, 1))));
    scene3.add(discs);
  }

  // ---------- the fourteen screens ----------
  const loader = new THREE.TextureLoader();
  const slabGeo = new THREE.BoxGeometry(PLOT_W + 0.3, 0.3, PLOT_D + 0.3);
  slabGeo.translate(0, 0.15, 0);
  const slabMat = cityMaterial(C.graphite);
  const blank = new THREE.DataTexture(new Uint8Array([241, 236, 225, 255]), 1, 1);
  blank.needsUpdate = true;
  const plotPos = (i: number) => new THREE.Vector3(colOf(i) * PITCH, 0, Math.floor(i / 7) * PITCH);
  // Each project is a building on its plot. From above, its roof is the front page (the plan still reads);
  // from the street, the front page is the wall over the entrance, the name runs along the top,
  // and the side carries a directory: one floor per part of the page.
  const GF = 0.78, FL = 0.48;
  const caseFocus = scene === 'case' ? (opts.focus ?? -1) : -1;
  const floorsOf = (i: number) => {
    const n = (projects[i].parts?.length ?? 0) || 3 + ((i * 7 + 3) % 4);
    return Math.min(i === caseFocus ? 8 : 6, Math.max(3, n));
  };
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const coverFit = (t: THREE.Texture, aspect: number) => {
    const img = t.image as { width: number; height: number } | undefined;
    if (!img || !img.width) return;
    const ia = img.width / img.height;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if (ia > aspect) { t.repeat.set(aspect / ia, 1); t.offset.set((1 - aspect / ia) / 2, 0); }
    else { t.repeat.set(1, ia / aspect); t.offset.set(0, 1 - ia / aspect); }
    t.anisotropy = maxAniso;
    t.needsUpdate = true;
  };
  const fontD = () => getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
  const bodyMat = cityMaterial(C.building, { surface: 'tower' });
  const glassMat = cityMaterial(C.glass);
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const flat = (w: number, h: number, mat: THREE.Material, layer = 1) => {
    // Facade decals: a depth bias per layer, so planes a few centimetres apart never flicker at a distance.
    mat.polygonOffset = true; mat.polygonOffsetFactor = -layer; mat.polygonOffsetUnits = -layer * 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  };
  const plots = projects.map((p, i) => {
    const group = new THREE.Group();
    group.position.copy(plotPos(i));
    if (mobile) group.rotation.y = -Math.PI / 2;
    const floors = floorsOf(i);
    const H = GF + floors * FL + 0.22;
    // Local +z is the street front on desktop; with the mobile turn, local -z faces the street.
    const fz = mobile ? -1 : 1;
    const ry = fz > 0 ? 0 : Math.PI;
    const FW = PLOT_W + 0.3, FD = PLOT_D + 0.3;
    const slab = new THREE.Mesh(unit, bodyMat);
    slab.scale.set(FW, H, FD);
    slab.castShadow = slab.receiveShadow = true;
    const cap = new THREE.Mesh(unit, slabMat);
    cap.scale.set(FW + 0.14, 0.14, FD + 0.14); cap.position.y = H - 0.07;
    cap.castShadow = true;
    const tex = !F.tex ? blank : loader.load(p.img, (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      renderer.initTexture(t);
      gsap.to(mat.uniforms.uReady, { value: 1, duration: 0.6 });
      // The wall gets its own copy once the image is in, cropped to the wall's shape.
      const ht = t.clone(); ht.colorSpace = THREE.SRGBColorSpace; coverFit(ht, heroW / heroH);
      heroMat.map = ht; heroMat.color.set(0xffffff); heroMat.needsUpdate = true;
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    const mat = plotMaterial(tex);
    mat.uniforms.uFade.value = 1;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(PLOT_W, PLOT_D), mat);
    screen.rotation.x = -Math.PI / 2;
    screen.position.y = H + 0.085; // just above the rim
    // The front: the top of the front page as a media wall, the name above it, glass at street level.
    const heroW = PLOT_W * 0.94, heroH = H - GF - 0.86;
    const heroMat = new THREE.MeshBasicMaterial({ color: F.tex ? C.graphite : CLAY });
    const hero = flat(heroW, heroH, heroMat, 2);
    hero.position.set(0, GF + 0.12 + heroH / 2, fz * (FD / 2 + 0.04)); hero.rotation.y = ry;
    const heroFrame = new THREE.Mesh(unit, slabMat);
    heroFrame.scale.set(heroW + 0.14, heroH + 0.14, 0.06); heroFrame.position.set(0, GF + 0.05, fz * (FD / 2 - 0.015));
    const nameC = document.createElement('canvas'); nameC.width = 1024; nameC.height = 64;
    {
      const x = nameC.getContext('2d')!;
      x.fillStyle = '#211f1b'; x.fillRect(0, 0, 1024, 64);
      x.font = `600 38px ${fontD()}`; x.fillStyle = '#9fc2ac'; x.fillText(p.code, 22, 45);
      const nm = p.name.startsWith(p.code) ? p.name.slice(p.code.length).trim() : p.name;
      x.fillStyle = '#f1ece1'; x.fillText(nm.toUpperCase(), 22 + x.measureText(p.code + '  ').width, 45);
    }
    const nameT = new THREE.CanvasTexture(nameC); nameT.colorSpace = THREE.SRGBColorSpace; nameT.anisotropy = maxAniso;
    const name = flat(heroW, heroW / 16, new THREE.MeshBasicMaterial({ map: F.tex ? nameT : null, color: F.tex ? 0xffffff : CLAY }), 2);
    name.position.set(0, H - 0.14 - heroW / 32, fz * (FD / 2 + 0.04)); name.rotation.y = ry;
    const glass = flat(PLOT_W * 0.94, GF - 0.16, glassMat, 1);
    glass.position.set(0, 0.08 + (GF - 0.16) / 2, fz * (FD / 2 + 0.02)); glass.rotation.y = ry;
    group.add(slab, cap, screen, heroFrame, hero, name, glass);
    if (i !== caseFocus) {
      // A plain entrance canopy; the case page puts shops here instead.
      const can = new THREE.Mesh(unit, cityMaterial(C.margalla));
      can.scale.set(1.6, 0.06, 0.55); can.position.set(0, GF - 0.1, fz * (FD / 2 + 0.27));
      group.add(can);
    }
    // The directory on the east wall: one line per floor, the parts of the page, top floor first.
    const parts = (p.parts ?? []).slice(0, floors);
    if (parts.length && F.tex) {
      const dw = FD * 0.86, dh = H - GF - 0.3;
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * dh / dw);
      const x = c.getContext('2d')!;
      x.fillStyle = 'rgba(31,37,35,0.92)'; x.fillRect(0, 0, c.width, c.height);
      const row = c.height / floors;
      for (let f = 0; f < floors; f++) {
        const y = f * row;
        const label = parts[floors - 1 - f];
        x.strokeStyle = 'rgba(241,236,225,0.18)'; x.beginPath(); x.moveTo(0, y); x.lineTo(c.width, y); x.stroke();
        x.fillStyle = '#9fc2ac'; x.font = `600 ${Math.round(row * 0.4)}px ${fontD()}`;
        x.fillText(String(floors - f).padStart(2, '0'), 18, y + row * 0.64);
        if (label) { x.fillStyle = '#f1ece1'; x.fillText(label.length > 22 ? label.slice(0, 21) + '.' : label, 18 + row * 1.1, y + row * 0.64); }
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      const dir = flat(dw, dh, new THREE.MeshBasicMaterial({ map: t }));
      dir.position.set(FW / 2 + 0.02, GF + 0.05 + dh / 2, 0); dir.rotation.y = Math.PI / 2;
      group.add(dir);
    }
    slab.userData.index = i;
    scene3.add(group);
    return { group, slab, screen, mat, lift: 0, H, fz, heroMat, heroAspect: heroW / heroH };
  });

  // ---------- Islamabad: the things that make the grid a city ----------
  // Everything below is instanced and flat-coloured: lamps, shops, mosques, people, billboards,
  // the metro bus, roundabouts, kites, and the landmarks. Each grows with the intro like the houses.
  const dl = (x: number, z: number) => (Math.hypot(x, z - 6) / maxDist) * 0.62 + 0.12 + rand() * 0.1;
  const E = new THREE.Euler();
  const M = (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(0, ry, 0)), new THREE.Vector3(sx, sy, sz));
  type Inst = { m: THREE.Matrix4; d?: number; c?: THREE.Color };
  function inst(geo: THREE.BufferGeometry, color: THREE.Color, list: Inst[], o: { grow?: boolean; shadow?: boolean; basic?: boolean } = {}) {
    const g = geo.clone();
    const n = Math.max(1, list.length);
    const tinted = list.some((x) => x.c);
    const mat = o.basic ? new THREE.MeshBasicMaterial({ color: tinted ? 0xffffff : color }) : cityMaterial(tinted ? new THREE.Color(1, 1, 1) : color, { grow: o.grow });
    const mesh = new THREE.InstancedMesh(g, mat, n);
    mesh.count = list.length;
    const del = new Float32Array(n), pr = new Float32Array(n);
    list.forEach((x, i) => { mesh.setMatrixAt(i, x.m); del[i] = x.d ?? 0.5; if (x.c) mesh.setColorAt(i, F.tex ? x.c : CLAY); });
    if (o.grow) {
      g.setAttribute('aDelay', new THREE.InstancedBufferAttribute(del, 1));
      g.setAttribute('aProj', new THREE.InstancedBufferAttribute(pr, 1));
      mesh.customDepthMaterial = growDepth();
    }
    mesh.castShadow = !!o.shadow && !mobile && F.light;
    mesh.receiveShadow = true;
    scene3.add(mesh);
    return mesh;
  }
  const base = (geo: THREE.BufferGeometry) => { geo.translate(0, -((geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox!)).min.y), 0); return geo; };
  const cyl = base(new THREE.CylinderGeometry(1, 1, 1, 8));
  const dome = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const coneTip = base(new THREE.ConeGeometry(1, 1, 8));
  const plainSector = (x: (typeof sectors)[number]) => x.proj < 0 && !x.res && !x.lm && x.out < 0;
  const detail = F.detail;

  // Street lamps along both kerbs of every avenue.
  const lampPole: Inst[] = [], lampHead: Inst[] = [];
  if (detail) {
    const ls = mobile ? 4.2 : 2.8;
    const lamp = (x: number, z: number, along: 0 | 1, side: number) => {
      const d = dl(x, z);
      lampPole.push({ m: M(x, 0, z, 0.06, 0.95, 0.06), d });
      lampHead.push({ m: along === 0 ? M(x, 0.92, z - side * 0.12, 0.12, 0.05, 0.3) : M(x - side * 0.12, 0.92, z, 0.3, 0.05, 0.12), d });
    };
    for (const z of hAve) for (let x = X0 + 1; x < X1; x += ls) { if (Math.abs(z - BLUE_Z) < 0.1) continue; lamp(x, z + 0.5, 0, 1); lamp(x + ls / 2, z - 0.5, 0, -1); }
    for (const x of vAve) for (let z = Z0 + 1; z < Z1; z += ls) { lamp(x + 0.5, z, 1, 1); lamp(x - 0.5, z + ls / 2, 1, -1); }
    // Jinnah Avenue: double rows of lamps between the towers.
    for (let x = X0 + 1; x < X1; x += ls * 0.75) lamp(x, BLUE_Z, 0, 1);
  }
  inst(box, C.graphite, lampPole, { grow: true });
  inst(box, C.lamp, lampHead, { grow: true, basic: true });

  // Markaz shops with coloured awnings, in rows facing each other across the market square.
  const AWN = ['#b9654f', '#c9a24a', '#4f8a7a', '#6f8f5a', '#8a6f9a', '#c47a5a', '#5a7fa0'].map((c) => new THREE.Color(c));
  const shop: Inst[] = [], awning: Inst[] = [], sign: Inst[] = [];
  if (detail) for (const x of sectors) {
    if (!plainSector(x)) continue;
    for (const side of [-1, 1]) for (let k = -2; k <= 2; k++) {
      const sx = x.cx + k * 0.62, sz = x.cz + side * 1.62, d = dl(sx, sz);
      const c = AWN[Math.floor(rand() * AWN.length)];
      shop.push({ m: M(sx, 0.12, sz, 0.56, 0.4 + rand() * 0.25, 0.4), d });
      awning.push({ m: M(sx, 0.4, sz - side * 0.27, 0.58, 0.035, 0.18), d, c });
      if (rand() < 0.5) sign.push({ m: M(sx, 0.62, sz - side * 0.21, 0.4, 0.1, 0.02), d, c: AWN[Math.floor(rand() * AWN.length)] });
    }
  }
  inst(box, C.building, shop, { grow: true, shadow: true });
  inst(box, C.building, awning, { grow: true });
  inst(box, C.building, sign, { grow: true });

  // A mosque in every sector: a hall, a dome and one minaret.
  const mHall: Inst[] = [], mDome: Inst[] = [], mMin: Inst[] = [], mTip: Inst[] = [];
  if (detail) for (const x of sectors) {
    if (x.res || x.lm) continue;
    const mx = x.cx + 4.02, mz = x.cz + 4.02, d = dl(mx, mz);
    mHall.push({ m: M(mx, 0.12, mz, 0.95, 0.34, 0.95), d });
    mDome.push({ m: M(mx, 0.46, mz, 0.3, 0.3, 0.3), d: d + 0.04 });
    mMin.push({ m: M(mx + 0.38, 0.12, mz - 0.38, 0.06, 1.25, 0.06), d });
    mTip.push({ m: M(mx + 0.38, 1.37, mz - 0.38, 0.09, 0.22, 0.09), d: d + 0.05 });
  }
  inst(box, C.building, mHall, { grow: true, shadow: true });
  inst(dome, C.building, mDome, { grow: true, shadow: true });
  inst(cyl, C.building, mMin, { grow: true, shadow: true });
  inst(coneTip, C.margalla, mTip, { grow: true });

  // Roundabouts where the avenues cross.
  const rb: Inst[] = [], rbIn: Inst[] = [];
  if (detail) for (const z of hAve) for (const x of vAve) {
    if (rand() < 0.35) continue;
    rb.push({ m: M(x, 0, z, 1.05, 0.05, 1.05) });
    rbIn.push({ m: M(x, 0, z, 0.78, 0.09, 0.78), c: rand() < 0.5 ? C.park : C.tree });
  }
  inst(cyl, C.park, rb);
  inst(cyl, C.park, rbIn);

  // Billboards on the avenue south of the plan: each project's front page, at street level.
  const boards: THREE.Mesh[] = [];
  if (detail) {
    const bz = 2 * PITCH - PITCH / 2;
    const legMat = cityMaterial(C.graphite);
    plots.forEach((pl, i) => {
      const bx = colOf(i) * PITCH + (i < 7 ? -2.6 : 2.6);
      const g = new THREE.Group();
      g.position.set(mobile ? bz : bx, 0, mobile ? bx : bz);
      if (mobile) g.rotation.y = -Math.PI / 2;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.24, 1.4), new THREE.MeshBasicMaterial({ map: F.tex ? pl.mat.uniforms.tMap.value : null, color: F.tex ? 0xffffff : CLAY }));
      face.position.set(0, 1.85, 0.06);
      const back = new THREE.Mesh(box, legMat);
      back.scale.set(2.36, 1.52, 0.1);
      back.position.set(0, 1.09, -0.02);
      for (const lx of [-1, 1]) {
        const leg = new THREE.Mesh(box, legMat);
        leg.scale.set(0.09, 1.1, 0.09);
        leg.position.set(lx * 0.8, 0, -0.05);
        g.add(leg);
      }
      g.add(back, face);
      back.castShadow = !mobile && F.light;
      g.scale.y = 0.001;
      g.visible = scene !== 'case';
      scene3.add(g);
      boards.push(g as unknown as THREE.Mesh);
    });
  }

  // The red metro bus on Jinnah Avenue, and its stations.
  const buses: { t: number; v: number; lane: number }[] = [];
  const busN = detail ? (mobile ? 4 : 7) : 0;
  for (let k = 0; k < busN; k++) { const dir = k % 2 ? 1 : -1; buses.push({ t: rand(), v: dir * 0.012, lane: BLUE_Z + dir * 0.17 }); }
  const busMesh = inst(box, C.bus, buses.map(() => ({ m: M(0, 0, 0, 1, 1, 1) })));
  busMesh.visible = false;
  const stations: Inst[] = [];
  if (detail) for (const x of vAve) stations.push({ m: M(x + PITCH / 2, 0.36, BLUE_Z, 1.6, 0.05, 0.34), c: C.bus });
  inst(box, C.bus, stations);

  // People: in every markaz, around every plot and at the landmarks. They walk in slow circles.
  const CLOTHES = ['#f4f1ea', '#efe6d2', '#9fb8c9', '#6f7f5a', '#8a3f3a', '#5b5f63', '#2c2f31', '#c8a46a', '#7a5c8a'].map((c) => new THREE.Color(c));
  type Walker = { x: number; z: number; r: number; rz: number; a: number; v: number };
  const walkers: Walker[] = [];
  if (detail) {
    for (const x of sectors) {
      if (x.res) continue;
      if (plainSector(x)) for (let k = 0; k < (mobile ? 3 : 6); k++) walkers.push({ x: x.cx, z: x.cz, r: 0.5 + rand() * 0.8, rz: 0.5 + rand() * 0.8, a: rand() * 6.28, v: (rand() < 0.5 ? -1 : 1) * (0.15 + rand() * 0.25) });
    }
    projects.forEach((_, i) => {
      const c = plotPos(i);
      for (let k = 0; k < (mobile ? 8 : 16); k++) walkers.push({ x: c.x, z: c.z, r: PX / 2 + 0.35 + rand() * 0.4, rz: PZ / 2 + 0.35 + rand() * 0.4, a: rand() * 6.28, v: (rand() < 0.5 ? -1 : 1) * (0.06 + rand() * 0.1) });
    });
  }
  const people = inst(box, C.building, walkers.map(() => ({ m: M(0, 0, 0, 1, 1, 1), c: CLOTHES[Math.floor(rand() * CLOTHES.length)] })));
  people.visible = false;
  function movePeople(dt: number) {
    walkers.forEach((w0, k) => {
      w0.a += w0.v * dt;
      people.setMatrixAt(k, m4.compose(v.set(w0.x + Math.cos(w0.a) * w0.r, 0.12, w0.z + Math.sin(w0.a) * w0.rz), q, s.set(0.1, 0.24, 0.1)));
    });
    people.instanceMatrix.needsUpdate = true;
  }

  // Black kites circling on the thermals over the city.
  const kites: { cx: number; cz: number; r: number; y: number; a: number; v: number }[] = [];
  for (let k = 0; k < (detail ? (mobile ? 14 : 34) : 0); k++) {
    const th = Math.floor(rand() * 5);
    kites.push({ cx: (th - 2) * 30 + rand() * 6, cz: -20 + (th % 3) * 18, r: 3 + rand() * 5, y: 13 + rand() * 9, a: rand() * 6.28, v: 0.25 + rand() * 0.2 });
  }
  const kiteGeo = new THREE.ConeGeometry(0.35, 0.9, 3);
  kiteGeo.rotateX(Math.PI / 2);
  kiteGeo.scale(1.6, 0.15, 1);
  const kiteMesh = inst(kiteGeo, C.kite, kites.map(() => ({ m: M(0, 0, 0, 1, 1, 1) })), { basic: true });
  kiteMesh.visible = false;
  const kq = new THREE.Quaternion();
  function moveKites(dt: number) {
    kites.forEach((k0, k) => {
      k0.a += k0.v * dt;
      kq.setFromEuler(E.set(Math.sin(k0.a * 3) * 0.12, -k0.a, 0.35));
      kiteMesh.setMatrixAt(k, m4.compose(v.set(k0.cx + Math.cos(k0.a) * k0.r, k0.y + Math.sin(k0.a * 2) * 0.4, k0.cz + Math.sin(k0.a) * k0.r), kq, s.set(1, 1, 1)));
    });
    kiteMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------- landmarks ----------
  const landmarks: THREE.Group[] = [];
  const white = cityMaterial(C.building, { surface: 'wall' });
  const lmAt = (key: Landmark) => sectors.find((x) => x.lm === key);
  const add = (g: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0, shadow = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry;
    m.castShadow = shadow && !mobile && F.light; m.receiveShadow = true;
    g.add(m);
    return m;
  };
  if (detail) {
    // Faisal Mosque: a tent of a prayer hall between four pencil minarets, at the foot of the hills.
    const fs = lmAt('faisal');
    if (fs) {
      const g = new THREE.Group();
      g.position.set(fs.cx, 0, fs.cz);
      add(g, box, cityMaterial(C.pad), 0, 0, 0, 9.4, 0.3, 9.4, 0, false);
      const tent = base(new THREE.ConeGeometry(1, 1, 4));
      add(g, tent, white, 0, 0.3, 0.4, 3.4, 3.2, 3.4, Math.PI / 4);
      add(g, box, white, 0, 0.3, -2.6, 6.2, 0.5, 2.2, 0, false);
      for (const [mx, mz] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) {
        add(g, cyl, white, mx, 0.3, mz, 0.16, 7.6, 0.16);
        add(g, coneTip, white, mx, 7.9, mz, 0.2, 1.1, 0.2);
        add(g, cyl, cityMaterial(C.pad), mx, 5.6, mz, 0.26, 0.18, 0.26, 0, false);
      }
      landmarks.push(g); scene3.add(g);
    }
    // F-9 Park: the city's big green, with a cricket ground and a pond.
    const pk = lmAt('park');
    if (pk) {
      const g = new THREE.Group();
      g.position.set(pk.cx, 0, pk.cz);
      add(g, box, cityMaterial(C.park, { surface: 'grass' }), 0, 0, 0, SECT, 0.08, SECT, 0, false);
      add(g, cyl, cityMaterial(C.oval), -1.2, 0.02, -0.8, 2.4, 0.08, 2.0, 0, false);
      add(g, box, cityMaterial(C.earth), -1.2, 0.04, -0.8, 0.22, 0.08, 1.1, 0, false);
      add(g, cyl, cityMaterial(C.water), 2.6, 0.02, 2.4, 1.5, 0.08, 1.0, 0, false);
      const pt: Inst[] = [];
      for (let k = 0; k < 70; k++) {
        const x = (rand() - 0.5) * 9, z = (rand() - 0.5) * 9;
        if (Math.hypot((x + 1.2) / 2.6, (z + 0.8) / 2.2) < 1 || Math.hypot((x - 2.6) / 1.7, (z - 2.4) / 1.2) < 1) continue;
        pt.push({ m: M(pk.cx + x, 0.06, pk.cz + z, 0.9 + rand() * 0.4, 0.9 + rand() * 0.9, 0.9 + rand() * 0.4), d: 0.7, c: rand() < 0.5 ? C.tree : C.tree2 });
      }
      inst(cone, C.tree, pt, { grow: true, shadow: true });
      for (let k = 0; k < (mobile ? 10 : 24); k++) walkers.push({ x: pk.cx - 1.2, z: pk.cz - 0.8, r: 2.5 + rand() * 0.4, rz: 2.1 + rand() * 0.4, a: rand() * 6.28, v: 0.1 + rand() * 0.1 });
      landmarks.push(g); scene3.add(g);
    }
    // Pakistan Monument: four large petals and three small ones on a mound.
    const mo = lmAt('monument');
    if (mo) {
      const g = new THREE.Group();
      g.position.set(mo.cx, 0, mo.cz);
      const granite = cityMaterial(new THREE.Color('#cbb9a5'));
      add(g, base(new THREE.CylinderGeometry(3.4, 4.6, 1, 24)), cityMaterial(C.park), 0, 0, 0, 1, 0.9, 1, 0, false);
      const petal = base(new THREE.SphereGeometry(1, 10, 8, 0, Math.PI, 0, Math.PI));
      for (let k = 0; k < 7; k++) {
        const big = k < 4, a = (k / (big ? 4 : 3)) * Math.PI * 2 + (big ? 0 : Math.PI / 4);
        const r = big ? 0.9 : 1.9;
        const m = add(g, petal, granite, Math.cos(a) * r, 0.9, Math.sin(a) * r, big ? 1.6 : 0.9, big ? 3.2 : 1.7, big ? 0.9 : 0.6, -a + Math.PI / 2);
        m.rotation.x = -0.18;
      }
      add(g, cyl, granite, 0, 0.9, 0, 0.6, 0.5, 0.6);
      landmarks.push(g); scene3.add(g);
    }
    // Centaurus: three glass towers on one podium in the Blue Area.
    {
      const g = new THREE.Group();
      g.position.set(CENTAURUS_X, 0, BLUE_Z);
      const glass = cityMaterial(C.glass, { surface: 'tower' });
      add(g, box, white, 0, 0, 0, 4.4, 1.1, 1.9);
      [[-1.25, 7.2], [0, 8.6], [1.25, 6.6]].forEach(([x, hh]) => add(g, box, glass, x, 1.1, 0, 1.0, hh, 1.0, x * 0.2));
      landmarks.push(g); scene3.add(g);
    }
    // Daman-e-Koh: the viewpoint on the ridge, and the TV mast further along.
    {
      const x = mobile ? -10 : -20, z = southEdge - 12, y = hillY(x, z);
      const g = new THREE.Group();
      g.position.set(x, y - 0.2, z);
      add(g, box, cityMaterial(C.pad), 0, 0, 0, 3.4, 0.35, 2.2);
      add(g, base(new THREE.ConeGeometry(1, 1, 4)), cityMaterial(C.bus), 0, 1.4, 0, 1.9, 0.9, 1.4, Math.PI / 4);
      for (const [px, pz] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) add(g, box, white, px, 0.35, pz, 0.12, 1.1, 0.12);
      landmarks.push(g); scene3.add(g);
      const tx = mobile ? 14 : 34, tz = southEdge - 26, ty = hillY(tx, tz);
      const mast = new THREE.Group();
      mast.position.set(tx, ty - 0.2, tz);
      for (let k = 0; k < 6; k++) add(mast, cyl, cityMaterial(k % 2 ? C.building : C.bus), 0, k * 1.6, 0, 0.18 - k * 0.02, 1.6, 0.18 - k * 0.02);
      landmarks.push(mast); scene3.add(mast);
    }
    // Rawal Lake, east of the grid, with a few boats.
    {
      const g = new THREE.Group();
      g.position.set(X1 + (mobile ? 22 : 34), 0, mobile ? 0 : 8);
      add(g, cyl, cityMaterial(C.water), 0, 0.01, 0, mobile ? 14 : 24, 0.04, mobile ? 30 : 38, 0, false);
      for (let k = 0; k < 6; k++) add(g, box, white, (rand() - 0.5) * 14, 0.05, (rand() - 0.5) * 26, 0.8, 0.18, 0.3, rand() * 3);
      landmarks.push(g); scene3.add(g);
    }
  }
  landmarks.forEach((g) => (g.userData.sy = 1));

  function moveBuses(dt: number) {
    buses.forEach((b0, k) => {
      b0.t = (b0.t + b0.v * dt + 1) % 1;
      busMesh.setMatrixAt(k, m4.compose(v.set(X0 + b0.t * (X1 - X0), 0.03, b0.lane), q, s.set(1.5, 0.32, 0.28)));
    });
    busMesh.instanceMatrix.needsUpdate = true;
  }
  function liveDetail(dt: number) {
    const on = st.intro > 0.92;
    busMesh.visible = people.visible = on && detail;
    // Kites only from the low views: from above they read as noise over the plan.
    kiteMesh.visible = on && detail && camera.position.y < 60;
    const rise = THREE.MathUtils.smoothstep(st.intro, 0.45, 0.95);
    landmarks.forEach((g) => (g.scale.y = Math.max(0.001, rise)));
    boards.forEach((g) => (g.scale.y = Math.max(0.001, rise)));
    if (!on || !detail) return;
    moveBuses(dt); movePeople(dt); moveKites(dt);
  }

  // ---------- case: the plot's sector, furnished for the walk ----------
  const caseKiosks: THREE.Vector3[] = [];
  let caseTick: (() => void) | null = null;
  const cd = opts.caseData;
  const fIdx = opts.focus ?? -1;
  if (scene === 'case' && cd && fIdx >= 0) {
    const C0 = plotPos(fIdx);
    const pal = cd.palette.map((h) => new THREE.Color(h));
    const legMat = cityMaterial(C.graphite);
    const lampMat = new THREE.MeshBasicMaterial({ color: C.lamp });
    const board = (w: number, h: number, legs: number, map: THREE.Texture | null, pos: THREE.Vector3, ry: number) => {
      const g = new THREE.Group();
      g.position.copy(pos); g.rotation.y = ry;
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: F.tex ? map : null, color: F.tex ? 0xffffff : CLAY }));
      face.position.set(0, legs + h / 2, 0.065);
      const back = new THREE.Mesh(box, legMat);
      back.scale.set(w + 0.18, h + 0.18, 0.12); back.position.set(0, legs - 0.09, -0.01);
      back.castShadow = back.receiveShadow = !mobile && F.light;
      // Two steel legs with a cross brace and a footing each.
      for (const lx of [-1, 1]) {
        const leg = new THREE.Mesh(box, legMat); leg.scale.set(0.12, legs, 0.12); leg.position.set(lx * w * 0.33, 0, -0.06); leg.castShadow = !mobile && F.light; g.add(leg);
        const foot = new THREE.Mesh(box, cityMaterial(C.pad)); foot.scale.set(0.34, 0.08, 0.34); foot.position.set(lx * w * 0.33, 0, -0.06); g.add(foot);
      }
      const brace = new THREE.Mesh(box, legMat); brace.scale.set(w * 0.66, 0.07, 0.07); brace.position.set(0, legs * 0.55, -0.06); g.add(brace);
      // A catwalk under the face and three lamps on arms that light it from above.
      const walk = new THREE.Mesh(box, legMat); walk.scale.set(w + 0.1, 0.04, 0.32); walk.position.set(0, legs - 0.14, 0.14); g.add(walk);
      for (const lx of [-0.33, 0, 0.33]) {
        const arm = new THREE.Mesh(box, legMat); arm.scale.set(0.04, 0.04, 0.42); arm.position.set(lx * w, legs + h + 0.08, 0.18); g.add(arm);
        const head = new THREE.Mesh(box, lampMat); head.scale.set(0.2, 0.06, 0.1); head.position.set(lx * w, legs + h + 0.05, 0.38); g.add(head);
      }
      // A soft wash from the lamps, fading down the face.
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(w, h * 0.5), new THREE.MeshBasicMaterial({ map: washTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.22 }));
      wash.position.set(0, legs + h * 0.75, 0.07);
      g.add(back, face, wash);
      scene3.add(g);
      landmarks.push(g);
      return g;
    };
    let washT: THREE.Texture | null = null;
    function washTex() {
      if (washT) return washT;
      const c = document.createElement('canvas'); c.width = 4; c.height = 64;
      const x = c.getContext('2d')!; const gr = x.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(1, 'rgba(255,240,205,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
      washT = new THREE.CanvasTexture(c); washT.colorSpace = THREE.SRGBColorSpace;
      return washT;
    }
    // Fill the board like CSS object-fit: cover, anchored to the top of the page.
    const cover = (t: THREE.Texture, aspect: number) => {
      const img = t.image as { width: number; height: number };
      const ia = img.width / img.height;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      if (ia > aspect) { t.repeat.set(aspect / ia, 1); t.offset.set((1 - aspect / ia) / 2, 0); }
      else { t.repeat.set(1, ia / aspect); t.offset.set(0, 1 - ia / aspect); }
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
    };
    // The notice board inside the plaza north of the plot: the problem, printed.
    {
      const cv = document.createElement('canvas');
      cv.width = 1024; cv.height = 640;
      const g = cv.getContext('2d')!;
      const disp = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
      const body = getComputedStyle(document.documentElement).getPropertyValue('--font-text').trim() || 'sans-serif';
      g.fillStyle = '#f6f7f4'; g.fillRect(0, 0, 1024, 640);
      g.fillStyle = '#211f1b'; g.fillRect(0, 0, 1024, 96);
      g.fillStyle = '#f6f7f4'; g.font = `600 46px ${disp}`; g.fillText(`${cd.code}  The problem`, 44, 64);
      // The project's own colours as a strip along the foot of the notice.
      const sw = cd.palette.length ? 1024 / cd.palette.length : 1024;
      cd.palette.forEach((hex, k) => { g.fillStyle = hex; g.fillRect(k * sw, 612, sw + 1, 28); });
      g.fillStyle = '#211f1b'; g.font = `400 38px ${body}`;
      const words = cd.problem.split(' ');
      let line = '', y = 170;
      for (const w0 of words) {
        const t = line ? `${line} ${w0}` : w0;
        if (g.measureText(t).width > 936) { g.fillText(line, 44, y); line = w0; y += 52; if (y > 590) break; } else line = t;
      }
      if (y <= 590) g.fillText(line, 44, y);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      // A rooftop sign along the back edge of the building, facing the street.
      const RH = plots[fIdx].H + 0.07, back = (PLOT_D + 0.3) / 2 - 0.5;
      const pos = mobile ? new THREE.Vector3(C0.x - back, RH, C0.z) : new THREE.Vector3(C0.x, RH, C0.z - back);
      board(4.2, 2.62, 0.45, tex, pos, mobile ? Math.PI / 2 : 0);
    }
    // The ground floor: one shop per part of the page, each under the project's colours with its name on the fascia.
    const fpl = plots[fIdx];
    const n = Math.min(cd.chapters.length, 8);
    const fz = fpl.fz, ryF = fz > 0 ? 0 : Math.PI;
    const FDh = (PLOT_D + 0.3) / 2;
    const uw = (PLOT_W * 0.94) / Math.max(1, n);
    const disp2 = fontD();
    fpl.group.updateMatrixWorld(true);
    for (let k = 0; k < n; k++) {
      const lx = -PLOT_W * 0.47 + (k + 0.5) * uw;
      const col = pal[k % Math.max(1, pal.length)] ?? C.margalla;
      const awn = new THREE.Mesh(box, cityMaterial(col));
      awn.scale.set(uw * 0.9, 0.05, 0.42); awn.position.set(lx, GF - 0.2, fz * (FDh + 0.21));
      awn.rotation.x = fz * 0.18;
      const pier = new THREE.Mesh(box, cityMaterial(C.graphite));
      pier.scale.set(0.07, GF - 0.08, 0.07); pier.position.set(lx - uw / 2, 0, fz * (FDh + 0.03));
      const c = document.createElement('canvas'); c.width = 256; c.height = 72;
      const x = c.getContext('2d')!;
      x.fillStyle = '#211f1b'; x.fillRect(0, 0, 256, 72);
      x.fillStyle = cd.palette[k % Math.max(1, cd.palette.length)] ?? '#2f6b4f'; x.fillRect(0, 64, 256, 8);
      x.fillStyle = '#9fc2ac'; x.font = `600 26px ${disp2}`; x.fillText(cd.nums?.[k] ?? String(k + 1).padStart(2, '0'), 12, 42);
      const nm = cd.chapters[k] ?? '';
      x.fillStyle = '#f1ece1'; x.font = `500 22px ${disp2}`; x.fillText(nm.length > 15 ? nm.slice(0, 14) + '.' : nm, 56, 42);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      const sign = flat(uw * 0.86, uw * 0.86 * 72 / 256, new THREE.MeshBasicMaterial({ map: F.tex ? t : null, color: F.tex ? 0xffffff : CLAY }));
      sign.position.set(lx, GF - 0.04, fz * (FDh + 0.06)); sign.rotation.y = ryF;
      // Warm light from each shop window spilling on the pavement.
      const spill = flat(uw * 0.8, 0.9, new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
      spill.rotation.x = -Math.PI / 2; spill.position.set(lx, 0.135, fz * (FDh + 0.5));
      fpl.group.add(awn, pier, sign, spill);
      caseKiosks.push(fpl.group.localToWorld(new THREE.Vector3(lx, 0, fz * (FDh + 0.55))).setY(0));
    }
    // Visitors at the kiosks, lamps along the plaza, benches and planters.
    const crowd: Inst[] = [], heads: Inst[] = [], lampP: Inst[] = [], lampH: Inst[] = [], bench: Inst[] = [], plant: Inst[] = [];
    const tones = [C.graphite, C.margalla, C.bus, C.taxi, C.glass, ...pal];
    caseKiosks.forEach((p, k) => {
      const m = 2 + (k % 3);
      for (let j = 0; j < m; j++) {
        const a = (rand() - 0.5) * Math.min(1.1, uw), d = 0.1 + rand() * 0.7;
        const x = mobile ? p.x + d : p.x + a, z = mobile ? p.z + a : p.z + d;
        crowd.push({ m: M(x, 0.12, z, 0.13, 0.3, 0.1, rand() * 3), d: 0.7, c: tones[(k * 3 + j) % tones.length] });
        heads.push({ m: M(x, 0.42, z, 0.09, 0.09, 0.09), d: 0.72 });
      }
    });
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      for (const side of [-1, 1]) {
        const along = -PLOT_W / 2 - 0.2 + t * (PLOT_W + 0.4);
        const across = side * (SECT / 2 - 0.25);
        const x = mobile ? C0.x + across : C0.x + along, z = mobile ? C0.z + along : C0.z + across;
        if (k % 2 === 0) { lampP.push({ m: M(x, 0.12, z, 0.05, 1.1, 0.05), d: 0.6 }); lampH.push({ m: M(x, 1.2, z, 0.16, 0.05, 0.16), d: 0.62 }); }
        else if (side > 0) bench.push({ m: mobile ? M(x - 0.3, 0.12, z, 0.16, 0.12, 0.5) : M(x, 0.12, z - 0.3, 0.5, 0.12, 0.16), d: 0.6 });
        else plant.push({ m: M(x, 0.12, z, 0.34, 0.22, 0.34), d: 0.6 });
      }
    }
    inst(box, C.building, crowd, { grow: true });
    inst(box, C.earth, heads, { grow: true });
    inst(box, C.graphite, lampP, { grow: true, shadow: true });
    inst(box, C.lamp, lampH, { basic: true });
    inst(box, C.graphite, bench, { grow: true });
    inst(box, C.pad, plant, { grow: true });
    inst(new THREE.SphereGeometry(0.5, 8, 6).translate(0, 0.5, 0), C.margalla, plant.map((p) => ({ m: p.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 1, 0)), d: 0.65 })), { grow: true, shadow: true });
    // The gallery lives on the building: one image per shop window, and the largest on the west wall.
    const gal = cd.gallery;
    const texCache = new Map<string, THREE.Texture>();
    const galTex = (src: string, aspect: number) => {
      const t = new THREE.TextureLoader().load(src, (x) => { x.colorSpace = THREE.SRGBColorSpace; coverFit(x, aspect); renderer.initTexture(x); });
      t.colorSpace = THREE.SRGBColorSpace;
      texCache.set(src + aspect, t);
      return t;
    };
    // The whole capture, letterboxed onto a wall-shaped canvas: nothing of the page is cut off.
    const fitTex = (src: string, aspect: number) => {
      const cv = document.createElement('canvas');
      cv.width = 1600; cv.height = Math.round(1600 / aspect);
      const g = cv.getContext('2d')!;
      g.fillStyle = '#0c1012'; g.fillRect(0, 0, cv.width, cv.height);
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => {
        const k = Math.min(cv.width / im.width, cv.height / im.height);
        const w = im.width * k, h = im.height * k;
        g.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
        t.needsUpdate = true;
        renderer.initTexture(t);
      };
      im.src = src;
      return t;
    };
    const awnMats: THREE.Material[] = [];
    fpl.group.children.forEach((c) => { const mm = (c as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined; if (mm && (c as THREE.Mesh).geometry === box && Math.abs((c as THREE.Mesh).scale.z - 0.42) < 0.01) awnMats.push(mm); });
    if (gal.length && F.tex) {
      const sw = (PLOT_D + 0.3) * 0.86, sh = fpl.H - GF - 0.3;
      const side = flat(sw, sh, new THREE.MeshBasicMaterial({ map: galTex(gal[Math.min(1, gal.length - 1)], sw / sh) }));
      side.position.set(-((PLOT_W + 0.3) / 2 + 0.02), GF + 0.05 + sh / 2, 0); side.rotation.y = -Math.PI / 2;
      const sideFrame = new THREE.Mesh(box, cityMaterial(C.graphite));
      sideFrame.scale.set(0.04, sh + 0.14, sw + 0.14); sideFrame.position.set(-((PLOT_W + 0.3) / 2), GF - 0.02, 0);
      fpl.group.add(sideFrame, side);
      // The players: the front wall shows the part being walked past, the west wall the plate.
      const partTex = (cd.parts ?? []).map((src) => (src ? fitTex(src, fpl.heroAspect) : null));
      const plateTex = gal.map((src) => fitTex(src, sw / sh));
      const sideMat = side.material as THREE.MeshBasicMaterial;
      const awnBase = awnMats.map((mm) => (mm as THREE.MeshLambertMaterial).color.clone());
      let heroDefault: THREE.Texture | null = null, curPart = -2, curPlate = -2;
      caseTick = () => {
        const wt = (st.p - 0.45) / 0.12, pt = (st.p - 0.61) / 0.16;
        const part = st.q === 0 && wt >= 0 && wt <= 1 ? Math.min(n - 1, Math.floor(wt * n)) : -1;
        if (part !== curPart) {
          curPart = part;
          if (!heroDefault) heroDefault = fpl.heroMat.map;
          const t = part >= 0 ? partTex[part] : null;
          fpl.heroMat.map = t ?? heroDefault; fpl.heroMat.needsUpdate = true;
          awnMats.forEach((mm, k) => (mm as THREE.MeshLambertMaterial).color.copy(awnBase[k]).lerp(new THREE.Color('#c9cdc6'), part >= 0 && k !== part ? 0.7 : 0));
          opts.onPart?.(part);
        }
        const plate = st.q === 0 && pt >= 0 && pt <= 1 ? Math.min(gal.length - 1, Math.floor(pt * gal.length)) : -1;
        if (plate !== curPlate) {
          curPlate = plate;
          sideMat.map = plateTex[Math.max(0, plate)] ?? sideMat.map; sideMat.needsUpdate = true;
          opts.onPlate?.(plate);
        }
      };
    }
  }

  // ---------- tracks ----------
  type Look = { pose: Pose; shift: number };
  type Key = { at: number; until?: number; pose: Pose | ((t: number) => Pose); low?: number; color?: number; pins?: number; zones?: number; shift?: number; shiftY?: number };
  type Sample = { pose: Pose; low: number; color: number; pins: number; zones: number; shift: number; shiftY: number };
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const P = (pos: THREE.Vector3, target: THREE.Vector3, fov: number, up = new THREE.Vector3(0, 1, 0)): Pose => ({ pos, target, up, fov });
  const mixPose = (a: Pose, b: Pose, t: number): Pose => ({
    pos: a.pos.clone().lerp(b.pos, t), target: a.target.clone().lerp(b.target, t),
    up: a.up.clone().lerp(b.up, t).normalize(), fov: lerp(a.fov, b.fov, t),
  });
  const evalKey = (k: Key, t: number) => (typeof k.pose === 'function' ? k.pose(t) : k.pose);
  const valsOf = (k: Key) => ({ low: k.low ?? 0, color: k.color ?? 0, pins: k.pins ?? 0, zones: k.zones ?? 0, shift: k.shift ?? 0, shiftY: k.shiftY ?? 0 });
  function sample(keys: Key[], p: number): Sample {
    if (p <= keys[0].at) return { pose: evalKey(keys[0], 0), ...valsOf(keys[0]) };
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i], end = k.until ?? k.at, n = keys[i + 1];
      if (p >= k.at && p <= end) return { pose: evalKey(k, end > k.at ? (p - k.at) / (end - k.at) : 1), ...valsOf(k) };
      if (n && p > end && p < n.at) {
        const t = ease((p - end) / (n.at - end));
        const a = valsOf(k), b = valsOf(n);
        return {
          pose: mixPose(evalKey(k, 1), evalKey(n, 0), t),
          low: lerp(a.low, b.low, t), color: lerp(a.color, b.color, t), pins: lerp(a.pins, b.pins, t),
          zones: lerp(a.zones, b.zones, t), shift: lerp(a.shift, b.shift, t), shiftY: lerp(a.shiftY, b.shiftY, t),
        };
      }
    }
    const last = keys[keys.length - 1];
    return { pose: evalKey(last, 1), ...valsOf(last) };
  }

  const st = { started: false, intro: 0, p: 0, q: 0, time: 0, hover: -1, zone: -1, active: true, dive: 0, diveTarget: null as Pose | null };
  const UP_PLAN = mobile ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1);
  const topOf = (c: THREE.Vector3, d: number, fov: number): Pose => P(new THREE.Vector3(c.x, d, c.z + 0.001), c.clone(), fov, UP_PLAN.clone());
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  let main: Key[] = [];
  let tourSet = new Set<number>();
  let nextTrack: Key[] = [];
  let introFrom: Pose = TOP;
  let pathLen = 0;
  let nextPath: THREE.CurvePath<THREE.Vector3> | null = null;
  const focus = opts.focus ?? -1, nextI = opts.next ?? -1;

  if (scene === 'home') {
    const R = RESP;
    const KEYV = mobile ? P(V(26, 40, 66), V(0, 2, -4), 46) : P(V(40, 30, 50), V(-6, 1, -10), 34);
    const WIDE = mobile ? P(V(0, 112, 34), V(0, 0, -12), 50) : P(V(0, 150, 92), V(0, 0, -2), 40);
    const yours = (t: number) => {
      const a = 0.62 + t * 0.22;
      const r = mobile ? 22 : 26;
      return P(V(R.x + Math.sin(a) * r, mobile ? 11 : 10, R.z + Math.cos(a) * r), V(R.x - (mobile ? 0 : 3), 2.2, R.z - 1), mobile ? 46 : 32);
    };
    // Street level at a plot: in front of its screen, drifting slowly along the kerb while it holds.
    const street = (i: number) => (t: number) => {
      const c = plotPos(i);
      if (mobile) return P(V(c.x + 9 - t * 2, (plots[i]?.H ?? 3) * 0.9, c.z + 1.5 - t * 3), V(c.x, (plots[i]?.H ?? 3) * 0.5, c.z), 52);
      const hh = plots[i]?.H ?? 3;
      // From the avenue in front, short of the next row's roofs, a little wider so the whole wall fits.
      return P(V(c.x - 2.5 + t * 5, hh * 0.85, c.z + 8.2), V(c.x + t * 1, hh * 0.55, c.z), 52);
    };
    const tour = (opts.tour ?? []).slice(0, 3);
    const TOUR_AT = [[0.07, 0.13], [0.18, 0.24], [0.29, 0.35]];
    main = [
      { at: 0, pose: HERO },
      ...(tour.length ? [{ at: 0.035, pose: (() => { const c = plotPos(tour[0]); return mobile ? P(V(c.x + 16, 16, c.z + 4), V(c.x, 1, c.z), 50) : P(V(c.x - 4, 15, c.z + 22), V(c.x, 1.5, c.z), 40); })() } as Key] : []),
      ...tour.map((i, k): Key => ({ at: TOUR_AT[k][0], until: TOUR_AT[k][1], pose: street(i), color: 0.2, shift: mobile ? 0 : -0.17, shiftY: mobile ? 0.2 : 0 })),
      { at: 0.41, until: 0.5, pose: PLAN, low: 0.78, color: 1, pins: 1 },
      { at: 0.56, until: 0.65, pose: KEYV, low: 0.2, color: 1, shift: mobile ? 0 : -0.12 },
      { at: 0.71, until: 0.79, pose: WIDE, low: 0.45, color: 0.6, shift: mobile ? 0 : -0.17 },
      { at: 0.89, until: 1, pose: yours, shift: mobile ? 0 : -0.16 },
    ];
    tourSet = new Set(tour);
  } else if (scene === 'case') {
    const C0 = plotPos(focus);
    const N = plotPos(nextI);
    // The site view: the camera keeps circling the plot, a little higher as the page scrolls.
    const orbit = (t: number) => {
      const a = -0.75 + st.time * 0.02 + t * 0.45;
      const r = (mobile ? 24 : 19) + t * 6, y = (mobile ? 13 : 8) + t * 9;
      return P(V(C0.x + Math.sin(a) * r, y, C0.z + Math.cos(a) * r), V(C0.x, 0.6, C0.z), mobile ? 46 : 32);
    };
    const S = mobile ? 0 : -0.22, SY = mobile ? 0.2 : 0;
    const UPM = new THREE.Vector3(1, 0, 0);
    const FH = plots[focus]?.H ?? 3;
    // Over the roof's back edge, looking down at the notice in the plaza behind the building.
    const problem = mobile
      ? P(V(C0.x + 2.2, FH + 1.6, C0.z + 0.4), V(C0.x - (PLOT_D + 0.3) / 2 + 0.5, FH + 1.85, C0.z), 62)
      : P(V(C0.x + 0.6, FH + 1.7, C0.z + 3.4), V(C0.x + 0.3, FH + 1.8, C0.z - (PLOT_D + 0.3) / 2 + 0.5), 48);
    const idea = mobile ? P(V(C0.x, FH + 14, C0.z + 0.01), V(C0.x, FH, C0.z), 48, UPM.clone()) : P(V(C0.x + 0.4, FH + 8.6, C0.z + 3.6), V(C0.x + 0.4, FH, C0.z + 0.3), 42);
    // Eye level over the plot's edge, looking out at the kiosks with the gallery behind them.
    // Eye level on the pavement, walking past the shops with the media wall above them.
    // Across the street, the whole front in frame: the wall plays each part while the shops light in turn.
    const walk = (t: number) => mobile
      ? P(V(C0.x + PX / 2 + 13.5, FH * 0.62, C0.z + 0.3 - t * 0.6), V(C0.x + PX / 2, FH * 0.3, C0.z), 66)
      : P(V(C0.x + 0.2 - t * 0.4, FH * 0.5, C0.z + PZ / 2 + 7), V(C0.x, FH * 0.47, C0.z + PZ / 2), 67);
    const plates = (t: number) => mobile
      ? P(V(C0.x + 0.3 - t * 0.6, FH * 0.52, C0.z - PZ / 2 - 3.0), V(C0.x, FH * 0.5, C0.z - PZ / 2), 66)
      : P(V(C0.x - PX / 2 - 3.0, FH * 0.52, C0.z + 0.3 - t * 0.6), V(C0.x - PX / 2, FH * 0.5, C0.z), 64);
    const colours = (t: number) => {
      const a = 0.6 + t * 0.5 + st.time * 0.01, r = mobile ? 22 : 17;
      return P(V(C0.x + Math.sin(a) * r, mobile ? 14 : 9, C0.z + Math.cos(a) * r), V(C0.x, 0.5, C0.z), mobile ? 50 : 38);
    };
    main = [
      { at: 0, until: 0.1, pose: orbit, shift: mobile ? 0 : -0.27, shiftY: mobile ? 0.19 : 0 },
      { at: 0.16, until: 0.24, pose: problem, shift: S, shiftY: SY },
      { at: 0.3, until: 0.4, pose: idea, shift: S, shiftY: SY, low: 0.3 },
      { at: 0.46, until: 0.56, pose: walk, shift: mobile ? 0 : -0.22, shiftY: mobile ? 0.22 : SY },
      { at: 0.62, until: 0.76, pose: plates, shift: S, shiftY: SY },
      { at: 0.82, until: 1, pose: colours, shift: S, shiftY: SY },
    ];
    introFrom = topOf(C0, mobile ? 17 : 11.5, mobile ? 40 : 30);
    // The way to the next plot: along the avenue south of the row, then up to it.
    const yAve = (Math.floor(focus / 7) * PITCH) + PITCH / 2;
    const yAveN = (Math.floor(nextI / 7) * PITCH) - PITCH / 2;
    nextPath = new THREE.CurvePath<THREE.Vector3>();
    const pts = Math.floor(focus / 7) === Math.floor(nextI / 7)
      ? [C0, V(C0.x, 0, yAve), V(N.x, 0, yAve), N]
      : [C0, V(C0.x, 0, yAve), V(C0.x + PITCH / 2, 0, yAve), V(C0.x + PITCH / 2, 0, yAveN), V(N.x, 0, yAveN), N];
    for (let k = 0; k < pts.length - 1; k++) nextPath.add(new THREE.LineCurve3(pts[k], pts[k + 1]));
    pathLen = nextPath.getLength();
    const fly = (t: number) => {
      const tg = nextPath!.getPointAt(clamp01(t));
      const lift = Math.sin(t * Math.PI) * 6;
      return P(V(tg.x + (mobile ? 6 : 10), (mobile ? 22 : 14) + lift, tg.z + (mobile ? 18 : 15)), V(tg.x, 0.5, tg.z), mobile ? 46 : 34);
    };
    nextTrack = [
      { at: 0, pose: fly(0), low: 0 },
      { at: 0.12, until: 0.78, pose: fly, low: 0.25 },
      { at: 0.95, until: 1, pose: topOf(N, mobile ? 17 : 11.5, mobile ? 40 : 30), low: 0.3 },
    ];
  } else {
    const A_HERO = mobile ? P(V(-22, 20, 88), V(0, 10, -18), 46) : P(V(-46, 15, 64), V(6, 7, -22), 34);
    const ZONES = mobile ? P(V(0, 200, 60), V(0, 0, 2), 46) : P(V(0, 170, 95), V(0, 0, 2), 36);
    const follow = (t: number) => {
      const tg = routePath.curves.length ? routePath.getPointAt(clamp01(t)) : V(0, 0, 0);
      return P(V(tg.x + (mobile ? 10 : 18), mobile ? 34 : 26, tg.z + (mobile ? 26 : 28)), V(tg.x, 0.5, tg.z), mobile ? 46 : 34);
    };
    main = [
      { at: 0, pose: A_HERO },
      { at: 0.16, until: 0.42, pose: ZONES, low: 0.35, color: 0.3, zones: 1, shift: mobile ? 0 : -0.17 },
      { at: 0.52, until: 1, pose: follow, low: 0.2, color: 0.3, shift: mobile ? 0 : -0.2 },
    ];
  }
  const routeF = () => (scene === 'about' ? clamp01((st.p - 0.52) / 0.48) : 0);

  // ---------- camera ----------
  const lookTarget = new THREE.Vector3();
  let w = 1, h = 1;
  let cur: Sample = sample(main, 0);
  function placeCamera() {
    cur = st.q > 0 && nextTrack.length ? sample(nextTrack, st.q) : sample(main, st.p);
    let pose = cur.pose, shift = cur.shift, shiftY = cur.shiftY;
    if (st.intro < 1) { const t = ease(st.intro); pose = mixPose(introFrom, pose, t); shift *= t; shiftY *= t; }
    if (st.diveTarget && st.dive > 0) { const t = ease(st.dive); pose = mixPose(pose, st.diveTarget, t); shift *= 1 - t; shiftY *= 1 - t; }
    lookTarget.copy(pose.target);
    if (scene3.fog instanceof THREE.Fog) {
      const d = pose.pos.distanceTo(pose.target);
      scene3.fog.near = Math.max(mobile ? 120 : 150, d * 1.05);
      scene3.fog.far = Math.max(mobile ? 260 : 330, d * 2.4);
    }
    camera.position.copy(pose.pos);
    camera.up.copy(pose.up);
    camera.fov = pose.fov;
    camera.lookAt(pose.target);
    // Shift the picture sideways so the subject clears the text column.
    if (Math.abs(shift) > 0.001 || Math.abs(shiftY) > 0.001) camera.setViewOffset(w, h, shift * w, shiftY * h, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  function resize() {
    const r = stage.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    if (composer && gtao) {
      composer.setSize(w, h);
      // Occlusion is soft by nature: half resolution looks the same and costs a quarter.
      const pr = renderer.getPixelRatio();
      gtao.setSize(Math.round(w * pr * 0.5), Math.round(h * pr * 0.5));
    }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  // ---------- pins and labels ----------
  const anchor = new THREE.Vector3();
  const toScreen = (el: HTMLElement, p: THREE.Vector3, on: boolean, flip = false) => {
    anchor.copy(p).project(camera);
    const vis = on && anchor.z < 1 && Math.abs(anchor.x) < 1.05 && Math.abs(anchor.y) < 1.05;
    const x = ((anchor.x + 1) / 2) * w;
    if (vis) el.style.transform = `translate3d(${x}px, ${((1 - anchor.y) / 2) * h}px, 0)`;
    el.classList.toggle('is-off', !vis);
    // Labels near the right edge read to the left of their point.
    if (flip) el.classList.toggle('is-flip', x > w - 190);
  };
  const cornerOf = (i: number, y: number) => {
    const c = plots[i].group.position;
    const H = plots[i].H;
    return mobile ? V(c.x - PX / 2 - 0.15, y + H, c.z - PZ / 2 - 0.15) : V(c.x - PX / 2 - 0.15, y + H, c.z + PZ / 2 + 0.15);
  };
  function placePins() {
    const show = st.intro > 0.85 && st.q === 0;
    plots.forEach((pl, i) => {
      const el = pins[i];
      if (el) toScreen(el, cornerOf(i, 0.3), show && (cur.pins > 0.5 || i === st.hover));
    });
  }
  // Named points for labels, and when each is shown.
  const named: Record<string, () => THREE.Vector3> = {
    'row-a': () => V(colOf(4) * PITCH, 0.4, -PZ / 2 - 0.4),
    'row-b': () => V(colOf(10) * PITCH, 0.4, PITCH + PZ / 2 + 0.4),
    'blue-area': () => V(-6, 7, BLUE_Z),
    centaurus: () => V(CENTAURUS_X, 9.2, BLUE_Z),
    faisal: () => { const f = sectors.find((x) => x.lm === 'faisal'); return f ? V(f.cx, 8.6, f.cz) : V(0, -99, 0); },
    margalla: () => V(2, hillY(2, southEdge - 10) + 1, southEdge - 10),
    belt: () => V(PITCH / 2, 0.6, -PITCH * 1.6),
    markaz: () => V(PITCH, 2, PITCH * 2),
    open: () => V(RESP.x, 4.6, RESP.z),
    here: () => focus >= 0 ? cornerOf(focus, 0.4) : V(0, 0, 0),
    next: () => nextI >= 0 ? cornerOf(nextI, 0.4) : V(0, 0, 0),
  };
  if (mobile) {
    named['row-a'] = () => V(PITCH * 3 + PX / 2 + 1, 0.4, -PZ / 2);
    named['row-b'] = () => V(PITCH * 3 + PX / 2 + 1, 0.4, PITCH - PZ / 2);
    named['blue-area'] = () => V(-20, 6, BLUE_Z);
    named.margalla = () => V(0, hillY(0, southEdge - 14) + 1, southEdge - 14);
    named.markaz = () => V(-3 * PITCH, 2, 2 * PITCH);
  }
  caseKiosks.forEach((p, k) => (named[`ck-${k}`] = () => V(p.x, 1.1, p.z)));
  outSectors.forEach((x, k) => { const f = flagAt(x, k); named[`out-${k}`] = () => V(f.x, 3.4, f.z); });
  zones.forEach((z, k) => (named[`zone-${k}`] = () => z.center));
  stopPos.forEach((p, k) => (named[`stop-${k}`] = () => V(p.x, 0.6, p.z)));
  const windowOf = (name: string): boolean => {
    const p = st.p;
    if (st.intro < 0.85) return false;
    if (scene === 'home') {
      if (/^(row-|blue-|margalla|belt|markaz|centaurus|faisal)/.test(name)) return p > 0.54 && p < 0.67;
      if (name.startsWith('out-')) return p > 0.69 && p < 0.8;
      if (name === 'open') return p > 0.88;
    }
    if (scene === 'case') {
      if (name === 'here') return st.q === 0 && st.p < 0.12;
      if (name.startsWith('ck-')) return false;
      if (name === 'next') return st.q > 0.9;
    }
    if (scene === 'about') {
      if (name.startsWith('zone-')) return p > 0.13 && p < 0.46;
      if (name.startsWith('stop-')) return p > 0.5 && routeF() >= stopFrac[Number(name.slice(5))] - 0.01;
    }
    return false;
  };
  function placeAnchors() {
    for (const el of anchors) {
      const name = el.dataset.anchor!;
      const at = named[name];
      if (at) toScreen(el, at(), windowOf(name), true);
    }
  }

  // Readout and north arrow: where world north (-z) points on screen, and the camera's height.
  let lastRead = '';
  let lastRot = 999;
  const n0 = new THREE.Vector3(), n1 = new THREE.Vector3();
  function placeReadout() {
    n0.copy(lookTarget).project(camera);
    n1.copy(lookTarget).add(v.set(0, 0, -10)).project(camera);
    const rot = Math.round(THREE.MathUtils.radToDeg(Math.atan2((n1.x - n0.x) * w, (n1.y - n0.y) * h)));
    if (north && rot !== lastRot) { gsap.set(north, { rotation: rot, svgOrigin: '14 14' }); lastRot = rot; }
    if (!readout) return;
    let txt: string;
    if (scene === 'case' && st.q > 0) {
      const left = Math.max(0, (1 - clamp01((st.q - 0.12) / 0.66)) * pathLen * KM_PER_UNIT);
      txt = left > 0.05 ? `${left.toFixed(1)} km to ${projects[nextI]?.code}` : `Arrived at ${projects[nextI]?.code}`;
    } else {
      const alt = Math.round(camera.position.y * 10) * 10;
      const hdg = (360 - rot + 360) % 360;
      txt = `Altitude ${alt.toLocaleString('en-US')} m, heading ${String(hdg).padStart(3, '0')}°`;
    }
    if (txt !== lastRead) { readout.textContent = txt; lastRead = txt; }
  }

  // ---------- sectors: every one has a name, and answers the pointer ----------
  // Islamabad's own scheme: a letter per row of sectors (north to south), a number per column
  // (rising to the west). The projects keep their plan codes; everything else reads like F-7.
  const letterOf = (r: number) => String.fromCharCode(68 + r - ROWS[0] + (mobile ? 0 : -1)); // C or D first
  const sectorName = (c: number, r: number) => `${letterOf(r)}-${11 - c}`;
  const zoneOf = (c: number, r: number) => zoneDefs.findIndex((z) => c >= z.c[0] && c <= z.c[1] && r >= z.r[0] && r <= z.r[1]);
  function infoAt(c: number, r: number): SectorInfo | null {
    const sec = sectors.find((x) => x.c === c && x.r === r);
    if (!sec) return null;
    const name = sectorName(c, r);
    if (sec.proj >= 0) return { kind: 'project', index: sec.proj, name, c, r };
    if (sec.out >= 0) return { kind: 'out', index: sec.out, name, c, r };
    if (sec.res) return { kind: 'open', index: 0, name, c, r };
    if (sec.lm) return { kind: 'landmark', index: 0, name, c, r, landmark: sec.lm };
    const z = zoneOf(c, r);
    if (z >= 0) return { kind: 'zone', index: z, name, c, r };
    return { kind: 'plain', index: 0, name, c, r };
  }

  // The hover frame: four thin rails around the sector, lifted a little.
  const sel = new THREE.Group();
  const railMat = new THREE.MeshBasicMaterial({ color: C.graphite, transparent: true, opacity: 0.85 });
  const RAIL = 0.16, SH = SECT / 2 + 0.35;
  for (const [x, z, sx, sz] of [[0, -SH, SH * 2 + RAIL, RAIL], [0, SH, SH * 2 + RAIL, RAIL], [-SH, 0, RAIL, SH * 2], [SH, 0, RAIL, SH * 2]]) {
    const rail = new THREE.Mesh(box, railMat);
    rail.position.set(x, 0.12, z);
    rail.scale.set(sx, 0.08, sz);
    sel.add(rail);
  }
  sel.visible = false;
  scene3.add(sel);

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitP = new THREE.Vector3();
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let cur0: SectorInfo | null = null;
  function sectorFromEvent(e: PointerEvent): SectorInfo | null {
    if (st.intro < 0.9 || st.dive > 0 || st.q > 0) return null;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // Plots first (they stand above the ground when lifted), then the ground grid.
    const hit = ray.intersectObjects(slabs, false)[0];
    if (hit) { const i = hit.object.userData.index as number; return infoAt(colOf(i), Math.floor(i / 7)); }
    if (!ray.ray.intersectPlane(groundPlane, hitP)) return null;
    const c = Math.round(hitP.x / PITCH), rr = Math.round(hitP.z / PITCH);
    if (Math.abs(hitP.x - c * PITCH) > SECT / 2 + 0.6 || Math.abs(hitP.z - rr * PITCH) > SECT / 2 + 0.6) return null; // on a belt
    return infoAt(c, rr);
  }
  const same = (a: SectorInfo | null, b: SectorInfo | null) => a?.c === b?.c && a?.r === b?.r && !!a === !!b;
  function hoverSector(info: SectorInfo | null, e?: PointerEvent) {
    const changed = !same(info, cur0);
    cur0 = info;
    if (changed) {
      sel.visible = !!info;
      if (info) sel.position.set(info.c * PITCH, 0, info.r * PITCH);
      const i = info?.kind === 'project' ? info.index : -1;
      if (i !== st.hover) { setHover(i); opts.onHover?.(i); }
      canvas.style.cursor = info && opts.canPick?.(info) ? 'pointer' : '';
    }
    // On a case page the plot you are on needs no tip: it would sit over the story.
    const own = scene === 'case' && info?.kind === 'project' && info.index === focus;
    if (e && !own) { const r = canvas.getBoundingClientRect(); opts.onSector?.(info, e.clientX - r.left, e.clientY - r.top); }
    else opts.onSector?.(null, 0, 0);
  }
  const onMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') hoverSector(sectorFromEvent(e), e); };
  const onLeave = () => hoverSector(null);
  // Mouse: click picks the hovered sector. Touch: the first tap names a sector, a second tap opens it.
  const onUp = (e: PointerEvent) => {
    const info = sectorFromEvent(e);
    if (e.pointerType === 'mouse') { if (info) opts.onSectorPick?.(info); return; }
    if (info && same(info, cur0)) opts.onSectorPick?.(info);
    else hoverSector(info, e);
  };
  let downAt = { x: 0, y: 0 };
  const onDown = (e: PointerEvent) => { downAt = { x: e.clientX, y: e.clientY }; };
  const onTap = (e: PointerEvent) => { if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 8) onUp(e); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onTap);
  if (finePointer) {
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
  }
  const slabs = plots.map((p) => p.slab);
  function setHover(i: number) {
    st.hover = i;
    plots.forEach((pl, k) => {
      const on = k === i;
      gsap.to(pl, { lift: on ? 1 : 0, duration: on ? 0.45 : 0.3, ease: on ? 'expo.out' : 'power3.out', overwrite: true });
    });
  }
  function setZone(k: number) { st.zone = k; }

  // ---------- frame ----------
  let lastFrame = -1;
  // Adaptive quality: if frames run long for a second, step the resolution down; ambient occlusion goes first.
  let frameN = 0, slow = 0, fast = 0;
  const MIN_DPR = 0.85;
  function adapt(deltaMs: number) {
    if (!st.started || st.intro < 1) return;
    if (deltaMs > 26) { slow++; fast = 0; } else if (deltaMs < 14) { fast++; slow = 0; } else { slow = Math.max(0, slow - 1); fast = 0; }
    if (slow > 45) {
      slow = 0;
      if (composer && gtao && dpr <= 1.25) { composer.dispose(); composer = null; gtao = null; return; }
      if (dpr > MIN_DPR) { dpr = Math.max(MIN_DPR, dpr - 0.2); renderer.setPixelRatio(dpr); resize(); }
    } else if (fast > 240 && dpr < Math.min(devicePixelRatio, 1.5)) {
      fast = 0; dpr = Math.min(devicePixelRatio, 1.5, dpr + 0.15); renderer.setPixelRatio(dpr); resize();
    }
  }
  if (renderer.shadowMap.enabled) renderer.shadowMap.autoUpdate = false;
  // Compile every shader before the intro so the first seconds don't stutter.
  if (renderer.extensions.has('KHR_parallel_shader_compile')) renderer.compileAsync(scene3, camera).catch(() => {});
  else renderer.compile(scene3, camera);
  function tick(time: number, deltaMs = 16) {
    if (!st.active || document.hidden) return;
    // Until the intro starts the city is a still sheet under the loader: a few frames a second.
    if (!st.started && time - lastFrame < 0.25) return;
    lastFrame = time;
    frameN++;
    adapt(deltaMs);
    // Shadows move slowly: redraw the shadow map every other frame.
    if (renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = frameN % 2 === 0 || st.intro < 1;
    st.time = time;
    shared.uTime.value = time;
    shared.uGrow.value = st.intro * 1.12;
    placeCamera();
    shared.uLow.value = 1 - cur.low;
    const nextOn = scene === 'case' ? THREE.MathUtils.smoothstep(st.q, 0.55, 0.92) : 0;
    plots.forEach((pl, i) => {
      // Buildings stay put on hover (lifting one pushes it into street-level cameras); hover lights the screen.
      pl.group.position.y = 0;
      pl.group.scale.y = Math.max(0.002, Math.min(1, (st.intro * 1.12 - 0.25) / 0.6));
      const base = scene === 'case' ? (i === focus ? 1 : i === nextI ? Math.max(0.15, nextOn) : 0.15) : tourSet.has(i) && st.p < 0.38 ? 1 : cur.color;
      pl.mat.uniforms.uColor.value = Math.max(base, pl.lift, st.dive > 0 && st.diveTarget ? 0 : 0);
    });
    if (outScreens.length) {
      if (st.intro >= 1) loadOut();
      const on = st.p > 0.68 && st.p < 0.82 ? 1 : 0;
      outScreens.forEach((o, k) => {
        if (!o) return;
        const target = cur0?.kind === 'out' && cur0.index === k ? 1 : on * 0.9;
        o.mat.uniforms.uColor.value += (target - o.mat.uniforms.uColor.value) * 0.15;
      });
    }
    hills.scale.y = 0.02 + 0.98 * THREE.MathUtils.smoothstep(st.intro, 0.05, 0.6);
    carMesh.visible = carN > 0 && st.intro > 0.92;
    if (carMesh.visible) moveCars(Math.min(deltaMs, 50) / 1000);
    liveDetail(Math.min(deltaMs, 50) / 1000);
    zones.forEach((z, k) => {
      const target = cur.zones * (st.zone < 0 ? 0.55 : st.zone === k ? 0.8 : 0.14);
      z.hot += (target - z.hot) * 0.12;
      (z.plane.material as THREE.MeshBasicMaterial).opacity = z.hot;
      (z.edge.material as THREE.LineBasicMaterial).opacity = Math.min(1, z.hot * 2);
    });
    if (route) route.geometry.setDrawRange(0, Math.floor(routeIndexCount * routeF() / 6) * 6);
    placePins();
    placeAnchors();
    placeReadout();
    caseTick?.();
    if (composer && gtao) {
      gtao.blendIntensity = 0.9 * Math.min(1, Math.max(0, (st.intro - 0.6) / 0.4));
      composer.render();
    } else renderer.render(scene3, camera);
  }
  gsap.ticker.add(tick);

  // ---------- API ----------
  function setProgress(p: number) {
    st.p = p;
    stage.classList.toggle('is-plan', scene === 'home' && p > 0.38 && p < 0.53);
  }
  function setNext(qv: number) { st.q = qv; }

  function playIntro() {
    st.started = true;
    return gsap.timeline().to(st, { intro: 1, duration: scene === 'home' ? 2.6 : 1.6, ease: 'none' });
  }

  function dive(i: number): Promise<DOMRect | null> {
    const pl = plots[i];
    if (!pl) return Promise.resolve(null);
    const c = pl.group.position;
    st.diveTarget = topOf(V(c.x, 0, c.z), mobile ? 17 : 11.5, mobile ? 40 : 30);
    gsap.to(pl, { lift: 0, duration: 0.3 });
    pl.mat.uniforms.uColor.value = 1;
    return new Promise((resolve) => {
      gsap.to(st, {
        dive: 1, duration: 0.85, ease: 'none',
        onUpdate: () => { pl.lift = Math.max(pl.lift, 0); pl.mat.uniforms.uColor.value = 1; },
        onComplete: () => {
          // Screen rectangle of the plot after the dive, so the page can grow from it.
          const pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dz]) =>
            new THREE.Vector3(c.x + (dx * PX) / 2, pl.H + 0.085, c.z + (dz * PZ) / 2).project(camera));
          const r = stage.getBoundingClientRect();
          const xs = pts.map((p) => r.left + ((p.x + 1) / 2) * w), ys = pts.map((p) => r.top + ((1 - p.y) / 2) * h);
          resolve(new DOMRect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)));
        },
      });
    });
  }

  function setActive(on: boolean) { st.active = on; }

  function destroy() {
    gsap.ticker.remove(tick);
    composer?.dispose();
    ro.disconnect();
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointerup', onTap);
    gsap.killTweensOf(st);
    plots.forEach((pl) => { gsap.killTweensOf(pl); pl.mat.uniforms.tMap.value.dispose(); });
    outScreens.forEach((o) => o?.mat.uniforms.tMap.value.dispose());
    scene3.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material as THREE.Material | undefined;
      if (mat && 'map' in mat && (mat as THREE.MeshBasicMaterial).map) (mat as THREE.MeshBasicMaterial).map!.dispose();
      if (mat && 'dispose' in mat) mat.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }

  if (!F.detail) { st.intro = 1; st.started = true; plots.forEach((pl) => (pl.mat.uniforms.uReady.value = F.tex ? 0 : 1)); }
  placeCamera();
  return { setProgress, setNext, playIntro, dive, setHover, setZone, setActive, reached: () => (scene === 'about' && st.p > 0.5 ? stopFrac.filter((f) => routeF() >= f - 0.01).length : 0), nextKm: pathLen * KM_PER_UNIT, destroy };
}
