// Global motion: runs once on the client, before the first page initializes.
// Motion verb: settle like a plan sheet, zoom like a survey camera.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ease, isMobile, isTouch, onPage, onScroll, prefersReducedMotion, scrollToTarget, setLoaderExit, setLoaderFormat, setLoaderProgress, setTransition } from '@/engine';
import { navIntent } from '@/engine/next';
import type { City, CityOptions, SectorInfo } from '@/city';
import { cityRef, webglOK } from './cityRef';

gsap.registerPlugin(ScrollTrigger);

// The plan's resting tilt in the first frame: a model seen from the hills, turned like the city grid.
const TILT = { rotationX: 54, rotationZ: -21, xPercent: 16, yPercent: 26, scale: 1.06 };

type TipEntry = { title: string; note: string; act?: string; go?: () => void; hot?: (on: boolean) => void } | null | undefined;
type TipKinds = Partial<Record<SectorInfo['kind'], (i: number) => TipEntry>>;
// What an unremarkable sector says about itself: the plan's own vocabulary.
const LANDMARKS: Record<string, [string, string]> = {
  faisal: ['Faisal Mosque', 'A prayer hall shaped like a tent, four minarets, the foot of the Margalla Hills.'],
  park: ['F-9 Park', 'The biggest green in the city: a cricket ground, a pond and evening walkers.'],
  monument: ['Pakistan Monument', 'Four large petals and three small ones on Shakarparian hill.'],
};
const PLAIN = [
  'Houses on four sub-sectors, a markaz in the middle.',
  'Two-storey houses, a school and a weekly bazaar.',
  'A mosque and a clinic in the markaz, parks in the belt.',
  'Government housing, a sports ground on the green.',
  'A row of shops, a bakery and a chai stall that never closes.',
  'Street lamps, jacaranda trees and a corner pharmacy.',
];

/** Sector naming under the pointer: fills the stage's tip and routes picks. */
function sectorTip(stage: HTMLElement, kinds: TipKinds): Pick<CityOptions, 'onSector' | 'onSectorPick' | 'canPick'> {
  const tip = stage.querySelector<HTMLElement>('[data-tip]');
  const [t, n, a] = tip ? [...tip.children] as HTMLElement[] : [];
  let last: TipEntry = null;
  const entry = (info: SectorInfo): TipEntry => {
    if (info.kind === 'landmark' && info.landmark) { const [t0, n0] = LANDMARKS[info.landmark]; return { title: t0, note: `Sector ${info.name}. ${n0}` }; }
    const own = kinds[info.kind]?.(info.index);
    if (own) return { ...own, title: info.kind === 'project' ? own.title : `${own.title}`, note: `Sector ${info.name}. ${own.note}` };
    return { title: `Sector ${info.name}`, note: PLAIN[(Math.abs(info.c * 7 + info.r * 13)) % PLAIN.length] };
  };
  return {
    onSector: (info, x, y) => {
      last?.hot?.(false);
      last = info ? entry(info) : null;
      last?.hot?.(true);
      if (!tip) return;
      tip.classList.toggle('is-on', !!last);
      if (!last) return;
      t.textContent = last.title; n.textContent = last.note; a.textContent = last.act ?? '';
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const px = Math.min(x + 16, stage.clientWidth - w - 12), py = y + 18 + h > stage.clientHeight - 8 ? y - h - 12 : y + 18;
      tip.style.translate = `${px}px ${py}px`;
    },
    onSectorPick: (info) => entry(info)?.go?.(),
    canPick: (info) => !!entry(info)?.go,
  };
}

/** Opens a case study from the city: a real link, so the router and the dive transition run. */
function follow(host: HTMLElement, href: string, label: string, img: string, sector: number) {
  const a = document.createElement('a');
  a.href = href;
  a.dataset.label = label;
  a.dataset.preview = img;
  a.dataset.sectorIndex = String(sector);
  a.hidden = true;
  host.append(a);
  a.click();
  a.remove();
}

type Intro = gsap.core.Timeline;

/**
 * The page rail: each stop jumps to where its chapter is fully in view on the camera's track,
 * and the stop whose chapter is on screen is marked current.
 */
function rail(tl: gsap.core.Timeline, stops: Record<string, [number, number]>) {
  const nav = document.querySelector<HTMLElement>('[data-rail]');
  if (!nav) return () => {};
  nav.classList.add('is-live');
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-go]')];
  const offs: (() => void)[] = [];
  // Captured on the rail, before Lenis's own anchor handling sends the page to the sticky sheet.
  const go = (e: Event) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('[data-go]');
    const at = a && stops[a.dataset.go!], st = tl.scrollTrigger;
    if (!a || !at || !st) return;
    e.preventDefault(); e.stopPropagation();
    scrollToTarget(st.start + (at[0] + Math.min(0.05, (at[1] - at[0]) * 0.35)) * (st.end - st.start));
  };
  nav.addEventListener('click', go, true);
  offs.push(() => nav.removeEventListener('click', go, true));
  let cur = '';
  const mark = () => {
    const t = tl.scrollTrigger ? tl.scrollTrigger.progress : tl.progress();
    const hit = Object.entries(stops).find(([, [a, b]]) => t >= a && t < b)?.[0] ?? '';
    if (hit === cur) return;
    cur = hit;
    links.forEach((l) => (l.dataset.go === hit ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current')));
  };
  tl.eventCallback('onUpdate', mark);
  mark();
  return () => { offs.forEach((f) => f()); tl.eventCallback('onUpdate', null); nav.classList.remove('is-live'); };
}

/** A chapter surfaces over the map between `a` and `b` of the scene's progress. */
function chapter(tl: gsap.core.Timeline, el: Element | null, a: number, b: number) {
  if (!el) return;
  const d = Math.min(0.03, (b - a) / 4);
  tl.fromTo(el, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: d, ease: 'power2.out' }, a);
  if (b <= 1) tl.to(el, { autoAlpha: 0, y: -20, duration: d * 0.8, ease: 'power2.in' }, b - d * 0.8);
}

/**
 * Mounts a city scene on a stage: loads the engine, plays its intro with the page's, pauses it
 * off screen and keeps one progress value that a scrubbed timeline drives.
 */
function mountCity(intro: Intro, stage: HTMLElement, section: HTMLElement, opts: CityOptions, ready?: (c: City) => void) {
  const st = { city: null as City | null, dead: false, introPlayed: false, p: 0, q: 0 };
  const proxy = { p: 0 };
  intro.add(() => { st.introPlayed = true; st.city?.playIntro(); }, 0);
  import('@/city').then(({ createCity }) => {
    if (st.dead) return;
    const city = createCity(opts);
    st.city = city;
    cityRef.city = city;
    city.setProgress(st.p);
    if (st.q) city.setNext(st.q);
    if (st.introPlayed) city.playIntro();
    ready?.(city);
    ScrollTrigger.refresh();
    ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onToggle: (s) => city.setActive(s.isActive) });
  });
  return {
    proxy,
    get city() { return st.city; },
    update: () => { st.p = proxy.p; st.city?.setProgress(proxy.p); },
    setNext: (q: number) => { st.q = q; st.city?.setNext(q); },
    trigger: (el: Element, extra: ScrollTrigger.Vars = {}): ScrollTrigger.Vars => ({
      trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true,
      // A restored scroll position (back/forward) lands the camera where the page is.
      onRefresh: (self) => { self.animation?.progress(self.progress); st.p = proxy.p; st.city?.setProgress(proxy.p); },
      ...extra,
    }),
    destroy: () => {
      st.dead = true;
      st.city?.destroy();
      if (cityRef.city === st.city) cityRef.city = null;
    },
  };
}

export function setupMotion() {
  // Loader: the survey grid is drawn line by line while the count runs to 100.
  setLoaderFormat((p) => String(Math.round(p)).padStart(3, '0'));
  setLoaderProgress((p, root) => {
    const lines = root.querySelectorAll<SVGPathElement>('.loader__grid path');
    lines.forEach((l, i) => {
      const local = Math.min(1, Math.max(0, p * 1.5 - (i / lines.length) * 0.5));
      l.style.strokeDashoffset = String(1 - local);
    });
  });
  setLoaderExit((root) => gsap.timeline()
    .to(root.querySelector('.loader__meta'), { autoAlpha: 0, y: -8, duration: 0.25, ease: ease.soft }, 0)
    .to(root.querySelector('.loader__grid'), { scale: 1.6, rotationX: 50, rotationZ: -21, autoAlpha: 0, duration: 0.7, ease: ease.inOut }, 0)
    .fromTo(root, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.7, ease: ease.inOut }, 0.05));

  // Page transition. Opening a plot from the city: the camera dives onto it, then the page grows
  // out of the plot's rectangle. From a list or image: the same growth from that rectangle.
  // Anything else: the next sheet slides over the plan from below.
  setTransition({
    leave: async (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const img = c.querySelector<HTMLImageElement>('[data-curtain-img]')!;
      const label = c.querySelector<HTMLElement>('[data-curtain-label]')!;
      label.textContent = navIntent.label || 'Plan';
      let r = navIntent.rect;
      if (navIntent.sector >= 0 && cityRef.city) {
        gsap.to('[data-survey-copy], .pins, .survey__hint, .marks, .chapter, [data-scene-copy]', { autoAlpha: 0, duration: 0.25, ease: ease.soft });
        r = (await cityRef.city.dive(navIntent.sector)) ?? r;
      }
      const tl = gsap.timeline().set(c, { autoAlpha: 1 });
      if (navIntent.img && r && r.width > 40) {
        img.src = navIntent.img;
        const from = `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px)`;
        tl.set(img, { autoAlpha: 1 })
          .fromTo(panel, { clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px)', duration: 0.8, ease: ease.inOut })
          .fromTo(img, { scale: 1.12 }, { scale: 1, duration: 0.8, ease: ease.inOut }, 0)
          .fromTo(label, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: ease.out }, 0.45);
      } else {
        tl.set(img, { autoAlpha: 0 })
          .fromTo(panel, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: ease.inOut })
          .fromTo(label, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: ease.out }, 0.35);
      }
      await tl;
    },
    enter: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      const label = c.querySelector<HTMLElement>('[data-curtain-label]');
      return gsap.timeline()
        .to(label, { autoAlpha: 0, duration: 0.2, ease: ease.soft })
        .to(panel, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.75, ease: ease.inOut }, 0.05)
        .set(c, { autoAlpha: 0 });
    },
  });

  // The frame steps aside while scrolling down and returns on the way up.
  let last = 0;
  onScroll(({ y }) => {
    if (Math.abs(y - last) < 4) return;
    // A jump (restored position, anchor link) is not a scroll: keep the frame in view.
    const jump = Math.abs(y - last) > 400;
    document.documentElement.classList.toggle('frame-away', !jump && y > 160 && y > last);
    last = y;
  });

  // The city. One driver: scroll progress through the survey section lowers the camera from the
  // hills to the plan, so the city, the pins, the north arrow and the hero copy always agree.
  // Without WebGL, or with reduced motion, the CSS plan below stands in and tilts the same way.
  onPage(({ intro }) => {
    const survey = document.querySelector<HTMLElement>('[data-survey]');
    const stage = survey?.querySelector<HTMLElement>('.survey__stage');
    const plan = survey?.querySelector<HTMLElement>('[data-plan]');
    if (!survey || !stage || !plan) return;
    const reduced = prefersReducedMotion();
    const north = document.querySelector<SVGElement>('[data-north]');
    const copy = survey.querySelector('[data-survey-copy]');
    const chapters = survey.querySelectorAll('[data-chapter]');
    const hint = survey.querySelector('.survey__hint');
    const html = document.documentElement;
    // Back/forward can restore this page's DOM as the dive left it: start clean.
    gsap.set([copy, hint, survey.querySelector('.pins'), survey.querySelector('.marks'), ...chapters], { clearProps: 'opacity,visibility,transform' });
    html.classList.remove('frame-away');

    if (!reduced && webglOK()) {
      html.classList.add('city');
      const pins = [...survey.querySelectorAll<HTMLAnchorElement>('.pin')];
      const marks = [...survey.querySelectorAll<HTMLElement>('[data-anchor]')];
      const offs: (() => void)[] = [];
      const m = mountCity(intro, stage, survey, {
        scene: 'home', stage, pins, anchors: marks, north, mobile: isMobile(),
        readout: survey.querySelector<HTMLElement>('[data-readout]'),
        outlying: survey.querySelectorAll('[data-out]').length,
        tour: JSON.parse(survey.dataset.tour || '[]') as number[],
        outImgs: [...survey.querySelectorAll<HTMLElement>('[data-out-item]')].map((li) => li.dataset.img || null),
        projects: pins.map((a) => ({ code: a.dataset.label!.split(' ')[0], name: a.dataset.label!, img: a.dataset.preview!, parts: a.dataset.parts ? a.dataset.parts.split('|') : [] })),
        onHover: (i) => pins.forEach((a, k) => a.classList.toggle('is-hot', k === i)),
        ...sectorTip(stage, {
          project: (i) => { const a = pins[i]; return a && { title: a.dataset.label!, note: 'A case study on this plot.', act: 'Open the case study', go: () => a.click() }; },
          out: (i) => {
            const li = survey.querySelector<HTMLElement>(`[data-out-item="${i}"]`);
            if (!li) return null;
            const link = li.querySelector<HTMLAnchorElement>('a');
            const flag = survey.querySelector(`[data-out="${i}"]`);
            return {
              title: `${li.querySelector('.gazetteer__n')!.textContent} ${li.querySelector('.gazetteer__name')!.textContent}`,
              note: li.querySelector('.gazetteer__kind')!.textContent!,
              act: link ? 'Open the live site' : 'Private build, no public link',
              go: link ? () => window.open(link.href, '_blank', 'noopener') : undefined,
              hot: (on) => { flag?.classList.toggle('is-hot', on); li.classList.toggle('is-hot', on); },
            };
          },
          open: () => ({
            title: 'Plot X-1, open for allotment', note: 'Staked out under the hills and still empty.', act: 'Apply by email',
            go: () => survey.querySelector<HTMLAnchorElement>('[data-chapter="open"] a')?.click(),
          }),
        }),
      }, (city) => {
        // Pins and plots answer each other.
        pins.forEach((a, i) => {
          const on = () => { city.setHover(i); a.classList.add('is-hot'); };
          const off = () => { city.setHover(-1); a.classList.remove('is-hot'); };
          a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
          a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
          offs.push(() => { a.removeEventListener('pointerenter', on); a.removeEventListener('focus', on); a.removeEventListener('pointerleave', off); a.removeEventListener('blur', off); });
        });
      });
      // The gazetteer and the flags answer each other too.
      survey.querySelectorAll<HTMLElement>('[data-out-item]').forEach((li) => {
        const flag = survey.querySelector(`[data-out="${li.dataset.outItem}"]`);
        const on = () => flag?.classList.add('is-hot');
        const off = () => flag?.classList.remove('is-hot');
        li.addEventListener('pointerenter', on); li.addEventListener('pointerleave', off);
        li.addEventListener('focusin', on); li.addEventListener('focusout', off);
        offs.push(() => { li.removeEventListener('pointerenter', on); li.removeEventListener('pointerleave', off); li.removeEventListener('focusin', on); li.removeEventListener('focusout', off); });
      });

      // One timeline over the whole survey: the camera's track and the chapters share its progress.
      const ch = (name: string) => survey.querySelector(`[data-chapter="${name}"]`);
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: m.trigger(survey) })
        .to(m.proxy, { p: 1, duration: 1, onUpdate: m.update }, 0)
        .to(copy, { yPercent: -24, autoAlpha: 0, duration: 0.04 }, 0.015)
        .to(hint, { autoAlpha: 0, duration: 0.03 }, 0.06);
      [[0.07, 0.14], [0.18, 0.25], [0.29, 0.36]].forEach(([a, b], k) => chapter(tl, ch(`tour-${k}`), a, b));
      chapter(tl, ch('plan'), 0.39, 0.52);
      chapter(tl, ch('key'), 0.54, 0.67);
      chapter(tl, ch('out'), 0.69, 0.81);
      chapter(tl, ch('open'), 0.87, 1.01);
      offs.push(rail(tl, { 's-tour': [0.06, 0.37], 's-plan': [0.39, 0.53], 's-key': [0.54, 0.68], 's-out': [0.69, 0.83], 's-open': [0.87, 1.01] }));

      return () => {
        offs.forEach((f) => f());
        m.destroy();
        html.classList.remove('city');
      };
    }

    // CSS plan fallback.
    const clouds = [...plan.querySelectorAll<HTMLElement>('[data-cloud]')];
    const tweens: gsap.core.Animation[] = [];
    if (reduced) return;
    clouds.forEach((cl, i) => {
      tweens.push(gsap.fromTo(cl, { xPercent: -60 + i * 70, yPercent: i * 30 }, {
        xPercent: 260, yPercent: 40 - i * 30, duration: 70 + i * 22, ease: 'none', repeat: -1,
      }).progress(0.15 + i * 0.4));
    });
    ScrollTrigger.create({
      trigger: survey, start: 'top bottom', end: 'bottom top',
      onToggle: (s) => tweens.forEach((t) => (s.isActive ? t.play() : t.pause())),
    });
    if (!isMobile()) {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: survey, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: (s) => survey.classList.toggle('is-flat', s.progress > 0.78),
        },
      });
      tl.fromTo(plan, TILT, { rotationX: 0, rotationZ: 0, xPercent: 0, yPercent: 0, scale: 1, duration: 0.75 }, 0.08)
        .to(copy, { yPercent: -30, autoAlpha: 0, duration: 0.32 }, 0.1)
        .to(hint, { autoAlpha: 0, duration: 0.08 }, 0.02)
        .to({}, { duration: 0.17 });
      if (north) tl.fromTo(north, { rotation: TILT.rotationZ }, { rotation: 0, duration: 0.75, svgOrigin: '14 14' }, 0.08);
    } else {
      gsap.fromTo(plan, { rotationX: 34, yPercent: 6 }, {
        rotationX: 0, yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: plan, start: 'top 95%', end: 'top 35%', scrub: 0.6 },
      });
    }
    return () => { tweens.forEach((t) => t.kill()); };
  });

  // About: the same city from the other side; skills as zoning, the record as a route.
  onPage(({ intro }) => {
    const sec = document.querySelector<HTMLElement>('[data-scene="about"]');
    const stage = sec?.querySelector<HTMLElement>('[data-city-stage]');
    if (!sec || !stage || prefersReducedMotion() || !webglOK()) return;
    const html = document.documentElement;
    const copy = sec.querySelector('[data-survey-copy]');
    const hint = sec.querySelector('.survey__hint');
    const chapters = sec.querySelectorAll('[data-chapter]');
    gsap.set([copy, hint, sec.querySelector('.marks'), ...chapters], { clearProps: 'opacity,visibility,transform' });
    html.classList.add('city', 'city--about');
    const data = JSON.parse(stage.dataset.city!) as { code: string; name: string; img: string; href: string }[];
    const items = [...sec.querySelectorAll<HTMLElement>('[data-zone-item]')];
    const zoneMarks = [...sec.querySelectorAll<HTMLElement>('[data-zone]')];
    const rows = [...sec.querySelectorAll<HTMLElement>('[data-station]')];
    let zoneHot = -1;
    const setZone = (k: number) => {
      zoneHot = k;
      m.city?.setZone(k);
      items.forEach((it, i) => it.classList.toggle('is-hot', i === k));
      zoneMarks.forEach((z, i) => z.classList.toggle('is-hot', i === k));
    };
    const m = mountCity(intro, stage, sec, {
      scene: 'about', stage, projects: data, mobile: isMobile(), stations: rows.length,
      anchors: [...sec.querySelectorAll<HTMLElement>('[data-anchor]')],
      readout: sec.querySelector<HTMLElement>('[data-readout]'), north: document.querySelector<SVGElement>('[data-north]'),
      ...sectorTip(stage, {
        project: (i) => ({ title: `${data[i].code} ${data[i].name}`, note: 'A plot on the plan.', act: 'Open the case study', go: () => follow(stage, data[i].href, `${data[i].code} ${data[i].name}`, data[i].img, i) }),
        zone: (k) => {
          const it = items[k];
          return it && {
            title: it.querySelector('h3')!.textContent!, note: it.querySelector('p')!.textContent!,
            hot: (on) => { if (on) setZone(k); else if (zoneHot === k) setZone(-1); },
          };
        },
      }),
    });
    items.forEach((it, k) => {
      it.addEventListener('pointerenter', () => setZone(k));
      it.addEventListener('pointerleave', () => setZone(-1));
      it.addEventListener('focus', () => setZone(k));
      it.addEventListener('blur', () => setZone(-1));
    });
    const ch = (name: string) => sec.querySelector(`[data-chapter="${name}"]`);
    // The route's stations light up in the record as the line reaches them (the marks are the truth).
    const update = () => { m.update(); const n = m.city?.reached() ?? 0; rows.forEach((r, i) => r.classList.toggle('is-on', i < n)); };
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: m.trigger(sec) })
      .to(m.proxy, { p: 1, duration: 1, onUpdate: update }, 0)
      .to(copy, { yPercent: -20, autoAlpha: 0, duration: 0.06 }, 0.03)
      .to(hint, { autoAlpha: 0, duration: 0.04 }, 0.1);
    chapter(tl, ch('bio'), 0.08, 0.17);
    chapter(tl, ch('zones'), 0.19, 0.45);
    chapter(tl, ch('route'), 0.5, 1.01);
    const unrail = rail(tl, { 's-bio': [0.08, 0.18], 's-zones': [0.19, 0.46], 's-route': [0.5, 1.01] });
    return () => {
      unrail();
      m.destroy();
      html.classList.remove('city', 'city--about');
    };
  });

  // Case study: the plot's site seen from the air, then the flight along the avenues to the next one.
  onPage(({ intro }) => {
    const site = document.querySelector<HTMLElement>('[data-site]');
    const art = document.querySelector<HTMLElement>('[data-case]');
    const head = art?.querySelector<HTMLElement>('.case__head');
    const body = art?.querySelector<HTMLElement>('.case__body');
    const route = art?.querySelector<HTMLElement>('[data-route]');
    if (!site || !art || !head || !body || !route || prefersReducedMotion() || !webglOK() || isMobile()) return;
    const html = document.documentElement;
    const nextLink = route.querySelector<HTMLAnchorElement>('.next');
    gsap.set([head, nextLink], { clearProps: 'opacity,visibility,transform' });
    html.classList.add('city', 'city--case');
    const data = JSON.parse(site.dataset.city!) as { code: string; name: string; img: string; href: string }[];
    const focus = Number(site.dataset.index), next = Number(site.dataset.next);
    const m = mountCity(intro, site, art, {
      scene: 'case', stage: site, projects: data, mobile: isMobile(), focus, next,
      caseData: JSON.parse(site.dataset.caseData || 'null') ?? undefined,
      onPart: (k) => {
        const list = art.querySelector('[data-chapter="reads"]');
        list?.classList.toggle('is-playing', k >= 0);
        list?.querySelectorAll('li').forEach((li, i) => li.classList.toggle('is-on', i === k));
        const on = list?.querySelectorAll('li')[k] as HTMLElement | undefined;
        if (on && list) (list as HTMLElement).scrollTop = Math.max(0, on.offsetTop - (list as HTMLElement).clientHeight * 0.35);
      },
      onPlate: (k) => {
        const el = art.querySelector<HTMLElement>('[data-plate-now]');
        const alts = (JSON.parse(site.dataset.caseData || '{}').alts ?? []) as string[];
        if (el) el.textContent = k >= 0 ? `${k + 1} of ${alts.length}. ${alts[k] ?? ''}` : '';
      },
      anchors: [...site.querySelectorAll<HTMLElement>('[data-anchor]')],
      readout: route.querySelector<HTMLElement>('[data-readout]'),
      ...sectorTip(site, {
        project: (i) => {
          const d = data[i];
          if (i === focus) return { title: `${d.code} ${d.name}`, note: 'You are here.' };
          return { title: `${d.code} ${d.name}`, note: i === next ? 'The next plot.' : 'Another plot on the plan.', act: 'Open the case study', go: () => follow(site, d.href, `${d.code} ${d.name}`, d.img, i) };
        },
      }),
    });
    // The walk: from the title over the plot, through its sector, station by station.
    const ch = (name: string) => body.querySelector(`[data-chapter="${name}"]`);
    gsap.set(body.querySelectorAll('[data-chapter]'), { clearProps: 'opacity,visibility,transform' });
    const walk = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: m.trigger(head, { start: 'top top', endTrigger: body, end: 'bottom bottom' }) })
      .to(m.proxy, { p: 1, duration: 1, onUpdate: m.update });
    chapter(walk, ch('problem'), 0.13, 0.27);
    chapter(walk, ch('idea'), 0.28, 0.43);
    chapter(walk, ch('reads'), 0.44, 0.59);
    chapter(walk, ch('plates'), 0.6, 0.79);
    chapter(walk, ch('colours'), 0.8, 1.01);
    const unrail = rail(walk, { 's-problem': [0.13, 0.28], 's-idea': [0.28, 0.44], 's-reads': [0.44, 0.6], 's-plates': [0.6, 0.8], 's-colours': [0.8, 1.01] });
    // The flight: from leaving the page body to arriving above the next plot.
    const q = { q: 0 };
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: route, start: 'top bottom', end: 'bottom bottom', scrub: 0.8, invalidateOnRefresh: true } })
      .to(q, { q: 1, duration: 1, onUpdate: () => m.setNext(q.q) })
      .fromTo(nextLink, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.86);
    return () => {
      unrail();
      m.destroy();
      html.classList.remove('city', 'city--case');
    };
  });

  // Register: the plot's screen follows the pointer over the entries (fine pointers only).
  onPage(() => {
    const box = document.querySelector<HTMLElement>('[data-preview-box]');
    const rows = [...document.querySelectorAll<HTMLElement>('.entry[data-preview]')];
    if (!box || !rows.length || isTouch() || prefersReducedMotion()) return;
    const img = box.querySelector('img')!;
    const x = gsap.quickTo(box, 'x', { duration: 0.55, ease: ease.soft });
    const y = gsap.quickTo(box, 'y', { duration: 0.55, ease: ease.soft });
    const rot = gsap.quickTo(box, 'rotation', { duration: 0.8, ease: ease.soft });
    let lastX = 0;
    let shown = false;
    const show = (src: string) => {
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      if (!shown) gsap.to(box, { autoAlpha: 1, scale: 1, duration: 0.35, ease: ease.out, overwrite: 'auto' });
      shown = true;
    };
    const hide = () => {
      if (shown) gsap.to(box, { autoAlpha: 0, scale: 0.94, duration: 0.2, ease: ease.soft, overwrite: 'auto' });
      shown = false;
    };
    const move = (e: PointerEvent) => {
      x(e.clientX); y(e.clientY);
      rot(Math.max(-4, Math.min(4, (e.clientX - lastX) * 0.25)));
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
      const hit = document.elementFromPoint(px, py)?.closest('.entry[data-preview]');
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
