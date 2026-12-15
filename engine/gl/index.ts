// DOM-synced WebGL planes on ONE shared canvas.
//   <figure data-gl>          image plane over the <img> inside (the img stays: SEO, a11y, fallback)
//   data-gl-curve="0.09"      the plane sits on the curved specimen wall
//   data-gl-instant           visible immediately
//   data-gl-scrub             printing follows scroll position
// Global inputs (torch, lights) come in through glGlobals, written by the torch driver.
import { Renderer, Camera, Transform, Plane, Program, Mesh, Texture, Vec2 } from 'ogl';
import { gsap } from 'gsap';
import { vertex, imageFragment } from './shaders';
import { scrollState } from '../scroll';
import { prefersReducedMotion } from '../env';

type Item = { el: HTMLElement; mesh: Mesh; program: Program; hover: { v: number }; revealed: boolean; scrub: boolean; curve: number; io?: IntersectionObserver; off: () => void };

/** Written by the concept driver every frame. Torch in CSS px, top-left origin. */
export const glGlobals = {
  torchX: -9999,
  torchY: -9999,
  torchR: 150,
  torchOn: 1,
  uv: 0,
  paper: [0.894, 0.898, 0.863] as number[],
  ink: [0.2, 0.29, 0.255] as number[],
  glow: [0.659, 0.886, 0.784] as number[],
};

let renderer: Renderer | null = null;
let camera: Camera;
let scene: Transform;
let geometry: Plane;
const items: Item[] = [];
const textures = new Map<string, Texture>();
let vw = 0, vh = 0, time = 0, velocity = 0;
let dpr = 1;

export function glSupported() {
  if (prefersReducedMotion()) return false;
  if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return false;
  try { return !!document.createElement('canvas').getContext('webgl'); } catch { return false; }
}

export function initGL() {
  if (renderer || !glSupported()) return;
  dpr = Math.min(devicePixelRatio, 2);
  renderer = new Renderer({ dpr, alpha: true, antialias: false, premultipliedAlpha: true });
  const gl = renderer.gl;
  gl.canvas.classList.add('gl-canvas');
  gl.canvas.setAttribute('aria-hidden', 'true');
  (document.getElementById('gl') || document.body).appendChild(gl.canvas);
  camera = new Camera(gl, { near: -10, far: 10 });
  camera.position.z = 1;
  scene = new Transform();
  geometry = new Plane(gl, { widthSegments: 24, heightSegments: 24 });
  document.documentElement.classList.add('gl-on');
  resize();
  addEventListener('resize', resize);
  gsap.ticker.add(render);
}

function resize() {
  if (!renderer) return;
  vw = innerWidth; vh = innerHeight;
  renderer.setSize(vw, vh);
  camera.orthographic({ left: -vw / 2, right: vw / 2, top: vh / 2, bottom: -vh / 2, near: -10, far: 10 });
}

function loadTexture(img: HTMLImageElement, program: Program) {
  const src = img.currentSrc || img.src;
  const gl = renderer!.gl;
  let tex = textures.get(src);
  const apply = (t: Texture) => {
    program.uniforms.tMap.value = t;
    const im = t.image as HTMLImageElement;
    program.uniforms.uImage.value.set(im.naturalWidth || 1, im.naturalHeight || 1);
    gsap.to(program.uniforms.uReady, { value: 1, duration: 0.4, overwrite: true });
  };
  if (tex) { program.uniforms.tMap.value = tex; if (tex.image) apply(tex); return; }
  tex = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR });
  textures.set(src, tex);
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.decoding = 'async';
  im.onload = () => {
    tex!.image = im;
    apply(tex!);
    // other planes that share this texture and were waiting
    for (const it of items) if (it.program.uniforms.tMap.value === tex) apply(tex!);
  };
  im.src = src;
  program.uniforms.tMap.value = tex;
}

function add(el: HTMLElement) {
  if (!renderer) return;
  const gl = renderer.gl;
  const curve = parseFloat(el.dataset.glCurve || '0');
  const uniforms: Record<string, { value: unknown }> = {
    uPlane: { value: new Vec2(1, 1) },
    uTime: { value: 0 },
    uHover: { value: 0 },
    uVelocity: { value: 0 },
    uReveal: { value: el.hasAttribute('data-gl-instant') ? 1 : 0 },
    uMouse: { value: new Vec2(0.5, 0.5) },
    uTorch: { value: new Vec2(-9999, -9999) },
    uTorchR: { value: 150 },
    uTorchOn: { value: 1 },
    uUV: { value: 0 },
    uDpr: { value: dpr },
    uSeed: { value: Math.random() * 6.28 },
    uPaper: { value: glGlobals.paper },
    uInk: { value: glGlobals.ink },
    uGlow: { value: glGlobals.glow },
    uReady: { value: 0 },
    uCurve: { value: curve },
    uViewport: { value: new Vec2(vw, vh) },
    tMap: { value: new Texture(gl, { image: new Uint8Array([0, 0, 0, 0]), width: 1, height: 1 }) },
    uImage: { value: new Vec2(1, 1) },
  };
  const program = new Program(gl, { vertex, fragment: imageFragment, uniforms, transparent: true });
  const mesh = new Mesh(gl, { geometry, program });
  mesh.setParent(scene);
  const img = el.querySelector('img');
  if (img) {
    if (img.complete && img.naturalWidth) loadTexture(img, program);
    else img.addEventListener('load', () => loadTexture(img, program), { once: true });
  }
  const hover = { v: 0 };
  // Hover lives on the link that owns the figure (or the figure itself).
  const owner = (el.closest('a') as HTMLElement) || el;
  const enter = () => gsap.to(hover, { v: 1, duration: 0.9, ease: 'expo.out', overwrite: true });
  const leave = () => gsap.to(hover, { v: 0, duration: 0.9, ease: 'expo.out', overwrite: true });
  owner.addEventListener('pointerenter', enter);
  owner.addEventListener('pointerleave', leave);
  owner.addEventListener('focus', enter);
  owner.addEventListener('blur', leave);
  const scrub = el.hasAttribute('data-gl-scrub');
  const item: Item = {
    el, mesh, program, hover, revealed: false, scrub, curve,
    off: () => {
      owner.removeEventListener('pointerenter', enter);
      owner.removeEventListener('pointerleave', leave);
      owner.removeEventListener('focus', enter);
      owner.removeEventListener('blur', leave);
    },
  };
  if (!el.hasAttribute('data-gl-instant') && !scrub) {
    item.io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !item.revealed) {
        item.revealed = true;
        gsap.to(program.uniforms.uReveal, { value: 1, duration: parseFloat(el.dataset.glDuration || '1.8'), ease: 'expo.out', delay: parseFloat(el.dataset.delay || '0') });
        item.io?.disconnect();
      }
    }, { rootMargin: '0px 0px -8% 0px' });
    item.io.observe(el);
  }
  items.push(item);
}

export function mountGL(root: ParentNode = document) {
  if (!renderer) return;
  root.querySelectorAll<HTMLElement>('[data-gl]').forEach(add);
}

export function unmountGL() {
  while (items.length) {
    const it = items.pop()!;
    it.off();
    it.io?.disconnect();
    it.mesh.setParent(null);
    it.program.remove?.();
  }
}

/** Fade every plane out, e.g. as part of a page-leave animation. */
export function hideGL(duration = 0.6) {
  return gsap.to(items.map((i) => i.program.uniforms.uReveal), { value: 0, duration, ease: 'expo.in' });
}

let lastDirty = true;
function render(t: number) {
  if (!renderer || document.hidden) return;
  time = t;
  const target = Math.max(-40, Math.min(40, scrollState().velocity));
  velocity += (target - velocity) * 0.12;
  let visible = 0;
  const g = glGlobals;
  for (const it of items) {
    const r = it.el.getBoundingClientRect();
    const onScreen = r.bottom > -120 && r.top < vh + 120 && r.width > 0;
    it.mesh.visible = onScreen;
    if (!onScreen) continue;
    visible++;
    it.mesh.scale.set(r.width, r.height, 1);
    it.mesh.position.set(r.left + r.width / 2 - vw / 2, vh / 2 - (r.top + r.height / 2), 0);
    const u = it.program.uniforms;
    u.uPlane.value.set(r.width, r.height);
    u.uViewport.value.set(vw, vh);
    u.uTime.value = time;
    u.uHover.value = it.hover.v;
    u.uVelocity.value = velocity * 0.05;
    u.uTorch.value.set(g.torchX, vh - g.torchY);
    u.uTorchR.value = g.torchR;
    u.uTorchOn.value = g.torchOn;
    u.uUV.value = g.uv;
    if (it.scrub) u.uReveal.value = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.75)));
  }
  if (visible || lastDirty) {
    renderer.render({ scene, camera });
    lastDirty = visible > 0;
  }
}
