// Global motion: runs once on the client, before the first page initializes.
import { gsap } from 'gsap';
import { ease, onPage, onScroll, prefersReducedMotion, isTouch, setLoaderExit, setLoaderFormat, setLoaderProgress, setTransition } from '@/engine';
import { navIntent } from '@/engine/next';
import { drawAll, drawRosette } from './rosette';
import { startTorch } from './torch';

export function setupMotion() {
  startTorch();

  // Loader: the rosette is engraved line by line while the counter prints a serial.
  setLoaderFormat((p) => `No. ${String(Math.round(p * 10)).padStart(6, '0').replace(/(\d{3})(\d{3})/, '$1 $2')}`);
  let lastDrawn = -1;
  setLoaderProgress((p, root) => {
    const c = root.querySelector<HTMLCanvasElement>('[data-loader-rosette]');
    const q = Math.round(p * 60) / 60;
    if (!c || q === lastDrawn) return;
    lastDrawn = q;
    drawRosette(c, { color: getComputedStyle(c).color, progress: Math.max(0.02, q), weight: 0.8 });
  });
  setLoaderExit((root) => {
    const tl = gsap.timeline();
    const anchor = document.querySelector<HTMLElement>('[data-torch-home]')?.getBoundingClientRect();
    const hx = anchor ? anchor.left + anchor.width / 2 : innerWidth * 0.7;
    const hy = anchor ? anchor.top + anchor.height / 2 : innerHeight * 0.45;
    root.style.setProperty('--hx', `${hx}px`);
    root.style.setProperty('--hy', `${hy}px`);
    tl.to(root.querySelector('.loader__meta'), { autoAlpha: 0, y: -12, duration: 0.3, ease: ease.soft }, 0)
      .to(root.querySelector('[data-loader-rosette]'), { scale: 1.35, autoAlpha: 0, duration: 0.7, ease: ease.inOut }, 0)
      .fromTo(root, { '--hole': '0px' }, { '--hole': `${Math.hypot(innerWidth, innerHeight) * 1.1}px`, duration: 0.7, ease: ease.inOut }, 0.05);
    return tl;
  });

  // Page transition: the lights go out. UV floods from the click point, the destination's name
  // fluoresces in the dark, then the light closes back to a point on the new page.
  setTransition({
    leave: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const label = c.querySelector<HTMLElement>('[data-curtain-label]');
      if (label) label.textContent = navIntent.label || 'Index';
      const at = `${navIntent.x}px ${navIntent.y}px`;
      return gsap.timeline()
        .set(c, { autoAlpha: 1 })
        .fromTo(panel, { clipPath: `circle(0% at ${at})` }, { clipPath: `circle(150% at ${at})`, duration: 0.85, ease: ease.inOut })
        .fromTo(label, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: ease.out }, 0.35);
    },
    enter: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const label = c.querySelector<HTMLElement>('[data-curtain-label]');
      return gsap.timeline()
        .to(label, { autoAlpha: 0, duration: 0.25, ease: ease.soft })
        .to(panel, { clipPath: 'circle(0% at 50% 50%)', duration: 0.85, ease: ease.inOut }, 0.1)
        .set(c, { autoAlpha: 0 });
    },
  });

  // The frame steps aside while scrolling down and returns on the way up.
  let last = 0;
  onScroll(({ y }) => {
    if (Math.abs(y - last) < 4) return;
    document.documentElement.classList.toggle('frame-away', y > 160 && y > last);
    last = y;
  });

  // Rosettes: drawn per page, redrawn on resize and when the lights change; two layers turn
  // against each other at rest and speed up with scroll.
  onPage(() => {
    drawAll();
    const spins: gsap.core.Tween[] = [];
    if (!prefersReducedMotion()) {
      document.querySelectorAll<HTMLElement>('[data-spin]').forEach((el) => {
        const dir = parseFloat(el.dataset.spin || '1');
        spins.push(gsap.to(el, { rotation: 360 * dir, duration: 180, ease: 'none', repeat: -1 }));
      });
    }
    const offScroll = onScroll(({ velocity }) => {
      const s = 1 + Math.min(Math.abs(velocity) * 0.6, 14);
      spins.forEach((t) => gsap.to(t, { timeScale: s, duration: 0.5, overwrite: true }));
    });
    let raf = 0;
    const redraw = () => { clearTimeout(raf); raf = window.setTimeout(() => drawAll(), 150); };
    addEventListener('resize', redraw);
    const mo = new MutationObserver(redraw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-light'] });
    return () => { offScroll(); removeEventListener('resize', redraw); mo.disconnect(); clearTimeout(raf); };
  });

  // Ledger: a print of the project follows the pointer over the rows (fine pointers only).
  onPage(() => {
    const box = document.querySelector<HTMLElement>('[data-preview-box]');
    const rows = [...document.querySelectorAll<HTMLElement>('[data-preview]')];
    if (!box || !rows.length || isTouch() || prefersReducedMotion()) return;
    const img = box.querySelector('img')!;
    const x = gsap.quickTo(box, 'x', { duration: 0.6, ease: ease.soft });
    const y = gsap.quickTo(box, 'y', { duration: 0.6, ease: ease.soft });
    const rot = gsap.quickTo(box, 'rotation', { duration: 0.8, ease: ease.soft });
    let lastX = 0;
    let shown = false;
    const show = (src: string) => {
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      if (!shown) gsap.to(box, { autoAlpha: 1, scale: 1, duration: 0.5, ease: ease.out, overwrite: 'auto' });
      shown = true;
    };
    const hide = () => {
      if (shown) gsap.to(box, { autoAlpha: 0, scale: 0.85, duration: 0.35, ease: ease.soft, overwrite: 'auto' });
      shown = false;
    };
    const move = (e: PointerEvent) => {
      x(e.clientX); y(e.clientY);
      rot(Math.max(-8, Math.min(8, (e.clientX - lastX) * 0.4)));
      lastX = e.clientX;
    };
    const enters = rows.map((r) => {
      const fn = () => show(r.dataset.preview!);
      r.addEventListener('pointerenter', fn);
      r.addEventListener('pointerleave', hide);
      return () => { r.removeEventListener('pointerenter', fn); r.removeEventListener('pointerleave', hide); };
    });
    let px = 0, py = 0;
    const track = (e: PointerEvent) => { px = e.clientX; py = e.clientY; };
    // pointerleave never fires when the page scrolls under a still pointer: check on scroll.
    const offScroll = onScroll(() => {
      if (!shown) return;
      const hit = document.elementFromPoint(px, py)?.closest('[data-preview]');
      if (!hit) hide();
      else show((hit as HTMLElement).dataset.preview!);
    });
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointermove', track, { passive: true });
    return () => {
      enters.forEach((f) => f());
      offScroll();
      removeEventListener('pointermove', move);
      removeEventListener('pointermove', track);
      gsap.set(box, { autoAlpha: 0 });
    };
  });
}
