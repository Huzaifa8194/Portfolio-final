'use client';
// The plan sheet's frame: mark and name, nav, the current address, and a north arrow.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Roll } from './Roll';

type Place = { code: string; label: string };

export function Frame({ places, email }: { places: Record<string, Place>; email: string }) {
  const path = usePathname();
  const clean = path.replace(/\/$/, '') || '/';
  const place = places[clean] || { code: 'X', label: 'Unplotted land' };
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

  const nav = [
    { href: '/#series', label: 'Work', current: clean.startsWith('/work') },
    { href: '/about', label: 'About', current: clean === '/about' },
  ];

  return (
    <>
      <header className="frame">
        <Link href="/" className="frame__tl mark" aria-label="Huzaifa Imran, home" data-label="Plan">
          <svg className="mark__glyph" viewBox="0 0 32 32" aria-hidden="true">
            <rect x="1.5" y="1.5" width="29" height="29" />
            <path d="M16 1.5v29M1.5 16h29" />
            <rect className="mark__markaz" x="12.5" y="12.5" width="7" height="7" />
          </svg>
          <span className="mark__name"><Roll>Huzaifa Imran</Roll></span>
        </Link>
        <nav className="frame__tr" aria-label="Main">
          <ul className="nav">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="nav__link" aria-current={n.current ? 'page' : undefined} data-label={n.label}>
                  <Roll>{n.label}</Roll>
                </Link>
              </li>
            ))}
            <li>
              <a href={`mailto:${email}`} className="nav__link nav__link--mail"><Roll>Email</Roll></a>
            </li>
          </ul>
          <button ref={menuBtn} className="menu-btn" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
            {menu ? 'Close' : 'Menu'}
          </button>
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
      <div id="menu" className="menu" ref={panel} hidden={!menu}>
        <ul>
          <li><Link href="/" data-label="Plan">Plan</Link></li>
          <li><Link href="/#series" data-label="Work">Work</Link></li>
          <li><Link href="/about" data-label="About">About</Link></li>
          <li><a href={`mailto:${email}`}>Email</a></li>
        </ul>
        <button className="menu__close" onClick={() => { setMenu(false); menuBtn.current?.focus(); }}>Close menu</button>
      </div>
    </>
  );
}
