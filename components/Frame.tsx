'use client';
// The plan sheet's frame: mark and name, nav, the current address, and a north arrow.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Roll } from './Roll';

type Place = { code: string; label: string };
type WorkRow = { row: string; note: string; items: { href: string; code: string; name: string; kind: string }[] };

export function Frame({ places, email, work }: { places: Record<string, Place>; email: string; work: WorkRow[] }) {
  const path = usePathname();
  const clean = path.replace(/\/$/, '') || '/';
  const place = places[clean] || { code: 'X', label: 'Page not found' };
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => { setMenu(false); }, [path]);

  useEffect(() => {
    if (!menu) return;
    const links = panel.current?.querySelectorAll<HTMLElement>('a, button');
    links?.[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setMenu(false); menuBtn.current?.focus(); }
      if (e.key === 'Tab' && links && links.length) {
        const first = links[0], last = links[links.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.documentElement.classList.add('menu-open');
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.classList.remove('menu-open'); };
  }, [menu]);


  return (
    <>
      <header className="frame">
        <Link href="/" className="frame__tl brand" aria-label="Huzaifa Imran, home" data-label="Plan">
          <svg className="brand__glyph" viewBox="0 0 32 32" aria-hidden="true">
            <rect x="1.5" y="1.5" width="29" height="29" />
            <path d="M16 1.5v29M1.5 16h29" />
            <rect className="brand__markaz" x="12.5" y="12.5" width="7" height="7" />
          </svg>
          <span className="brand__text">
            <span className="brand__name"><Roll>Huzaifa Imran</Roll></span>
            <span className="brand__role">Product designer and frontend engineer</span>
          </span>
        </Link>
        <nav className="frame__tr" aria-label="Main">
          <ul className="nav">
            <li>
              <button ref={menuBtn} className="nav__link nav__work" aria-expanded={menu} aria-controls="menu" aria-current={clean.startsWith('/work') ? 'page' : undefined} onClick={() => setMenu(!menu)}>
                <span className="nav__full">{menu ? 'Close' : 'Work'}</span>
                <span className="nav__short">{menu ? 'Close' : 'Menu'}</span>
                <svg className="nav__chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" /></svg>
              </button>
            </li>
            <li className="nav__wide">
              <Link href="/about" className="nav__link" aria-current={clean === '/about' ? 'page' : undefined} data-label="About"><Roll>About</Roll></Link>
            </li>
            <li className="nav__wide">
              <a href={`mailto:${email}`} className="nav__link nav__link--mail"><Roll>Contact</Roll></a>
            </li>
          </ul>
        </nav>
      </header>
      <p className="frame__bl place" aria-label={`You are at ${place.label}`}>
        <b>{place.code}</b>
        <span>{place.label}</span>
      </p>
      <div className="frame__br north" aria-hidden="true">
        <svg viewBox="0 0 28 28" data-north>
          <circle cx="14" cy="14" r="12.5" />
          <path d="M14 4.5 18 18l-4-2.6L10 18Z" />
        </svg>
        <span>33.68° N<br />73.05° E</span>
      </div>
      <div id="menu" className="menu" ref={panel} hidden={!menu} role="dialog" aria-modal="true" aria-label="All work">
        <div className="menu__inner">
          <div className="menu__rows">
            {work.map((r) => (
              <section key={r.row} className="menu__row" aria-labelledby={`menu-${r.row}`}>
                <h2 id={`menu-${r.row}`} className="menu__head">{r.row}<span>{r.note}</span></h2>
                <ul>
                  {r.items.map((it) => (
                    <li key={it.href}>
                      <Link href={it.href} className="menu__item" aria-current={clean === it.href ? 'page' : undefined} data-label={`${it.code} ${it.name}`}>
                        <span className="menu__code">{it.code}</span>
                        <span className="menu__name">{it.name}</span>
                        <span className="menu__kind">{it.kind}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <ul className="menu__pages">
            <li><Link href="/" data-label="Plan">Home, the map</Link></li>
            <li><Link href="/about" data-label="About">About</Link></li>
            <li><a href={`mailto:${email}`}>{email}</a></li>
          </ul>
        </div>
      </div>
    </>
  );
}
