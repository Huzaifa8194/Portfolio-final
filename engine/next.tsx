'use client';
// Next.js App Router adapter. Render <Engine setup={…} /> once, as the LAST child of <body>.
// Internal links get the leave → push → enter transition. Back/forward skips the curtain.
import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { boot, cleanup, enter, leave, onPage, scrollToTarget, type PageFn } from './index';

/** Last clicked internal link, so the transition can name where it is going. */
export const navIntent = { label: '', x: 0, y: 0, img: '', rect: null as DOMRect | null, sector: -1 };

export function Engine({ setup }: { setup?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const mode = useRef<'idle' | 'push' | 'pop'>('idle');
  const first = useRef(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { boot(setup); }, []);

  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest('a');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-no-transition')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) {
        // Same page: smooth-scroll to the hash instead of a reload.
        if (url.hash) {
          const el = document.getElementById(url.hash.slice(1));
          if (el) { e.preventDefault(); scrollToTarget(el); history.replaceState(null, '', url.hash); }
        }
        return;
      }
      e.preventDefault();
      if (mode.current !== 'idle') return;
      mode.current = 'push';
      navIntent.label = a.dataset.label || a.textContent?.trim() || '';
      navIntent.x = e.clientX || innerWidth / 2;
      navIntent.y = e.clientY || innerHeight / 2;
      // The plot being opened: its image and where it sits, so the camera can zoom from it.
      const pic = a.querySelector('img');
      navIntent.img = pic?.currentSrc || pic?.src || a.dataset.preview || '';
      navIntent.rect = (pic?.closest('[class$="__plot"]') || pic || a).getBoundingClientRect();
      navIntent.sector = a.dataset.sectorIndex ? Number(a.dataset.sectorIndex) : -1;
      const href = url.pathname + url.search + url.hash;
      router.prefetch(href);
      await leave();
      cleanup();
      router.push(href, { scroll: false });
    };
    const onPop = () => { mode.current = 'pop'; cleanup(); };
    document.addEventListener('click', onClick, true);
    addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('click', onClick, true);
      removeEventListener('popstate', onPop);
    };
  }, [router]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const pop = mode.current === 'pop';
    mode.current = 'idle';
    enter({ transition: !pop, scrollTop: !pop });
  }, [pathname]);

  return null;
}

export function usePage(fn: PageFn) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onPage(fn), []);
}
