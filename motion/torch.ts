// The concept driver: ONE torch position feeds everything that carries the concept.
//   - CSS: --tx/--ty/--tr on each [data-uv-layer] (the hidden ink is masked to the torch)
//   - GL:  glGlobals.torchX/Y/R/On and .uv (engraved prints fluoresce under it)
//   - DOM: the #torch ring
// Inputs: pointer (fine or touch), an idle sweep when nobody moves, and the lights switch.
import { gsap } from 'gsap';
import { glGlobals, onPage, prefersReducedMotion, isTouch } from '@/engine';

const st = { x: 0, y: 0, tx: 0, ty: 0, r: 0, on: 0, uv: 0, last: -10, moved: false, inside: false, px: 0, py: 0 };
let zones: HTMLElement[] = [];
let layers: HTMLElement[] = [];
let ring: HTMLElement | null = null;

const radius = () => (innerWidth < 768 ? 110 : Math.min(190, Math.max(130, innerWidth * 0.1)));

/** Where the torch rests when nobody is steering it: over the page's [data-torch-home], or 70%/45% of the first zone. */
function home(t: number, zone: DOMRect | null) {
  const anchor = document.querySelector<HTMLElement>('[data-torch-home]');
  const reduced = prefersReducedMotion();
  if (anchor) {
    const a = anchor.getBoundingClientRect();
    const cx = a.left + a.width / 2, cy = a.top + a.height / 2;
    if (reduced) return { x: cx, y: cy };
    return { x: cx + Math.sin(t * 0.31) * a.width * 0.32, y: cy + Math.sin(t * 0.47 + 1.2) * a.height * 0.3 };
  }
  if (!zone) return { x: innerWidth * 0.7, y: innerHeight * 0.45 };
  const cx = zone.left + zone.width * 0.62, cy = zone.top + Math.min(zone.height, innerHeight) * 0.45;
  if (reduced) return { x: cx, y: cy };
  return { x: cx + Math.sin(t * 0.31) * zone.width * 0.22, y: cy + Math.sin(t * 0.47 + 1.2) * Math.min(zone.height, innerHeight) * 0.18 };
}

function tick(time: number) {
  const reduced = prefersReducedMotion();
  // Is the steering point inside a UV zone?
  let zoneRect: DOMRect | null = null;
  let inside = false;
  for (const z of zones) {
    const r = z.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    zoneRect ??= r;
    if (st.px >= r.left && st.px <= r.right && st.py >= r.top && st.py <= r.bottom) inside = true;
  }
  const idle = !st.moved || time - st.last > 3.2 || !inside;
  if (idle) {
    const h = home(time, zoneRect);
    st.tx = h.x; st.ty = h.y;
  } else {
    st.tx = st.px; st.ty = st.py;
  }
  const k = idle ? 0.04 : 0.22;
  if (reduced) { st.x = st.tx; st.y = st.ty; }
  else { st.x += (st.tx - st.x) * k; st.y += (st.ty - st.y) * k; }
  const visibleZone = !!zoneRect;
  const targetOn = visibleZone ? 1 : 0;
  st.on += (targetOn - st.on) * (reduced ? 1 : 0.08);
  const targetR = radius() * (idle ? 0.92 : 1);
  st.r += (targetR - st.r) * 0.1;
  const uvTarget = document.documentElement.dataset.light === 'uv' ? 1 : 0;
  st.uv += (uvTarget - st.uv) * (reduced ? 1 : 0.08);

  glGlobals.torchX = st.x;
  glGlobals.torchY = st.y;
  glGlobals.torchR = st.r * st.on;
  glGlobals.torchOn = st.on;
  glGlobals.uv = st.uv;

  for (const l of layers) {
    const r = l.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) continue;
    l.style.setProperty('--tx', `${(st.x - r.left).toFixed(1)}px`);
    l.style.setProperty('--ty', `${(st.y - r.top).toFixed(1)}px`);
    l.style.setProperty('--tr', `${(st.r * st.on).toFixed(1)}px`);
  }
  if (ring) {
    ring.style.transform = `translate3d(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px, 0)`;
    ring.style.setProperty('--tr', `${(st.r * st.on).toFixed(1)}px`);
    ring.style.opacity = String(st.on * (1 - st.uv));
  }
}

export function startTorch() {
  ring = document.getElementById('torch');
  st.x = st.tx = innerWidth * 0.7;
  st.y = st.ty = innerHeight * 0.45;
  st.r = radius();
  const move = (e: PointerEvent) => {
    st.px = e.clientX; st.py = e.clientY;
    st.last = gsap.ticker.time;
    st.moved = true;
  };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
  if (isTouch()) addEventListener('pointerup', () => { st.last = gsap.ticker.time - 2; }, { passive: true });
  gsap.ticker.add(tick);
  onPage(() => {
    zones = [...document.querySelectorAll<HTMLElement>('[data-uv-zone]')];
    layers = [...document.querySelectorAll<HTMLElement>('[data-uv-layer]')];
    return () => { zones = []; layers = []; };
  });
}
