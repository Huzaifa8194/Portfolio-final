'use client';
// The banknote frame: microprint border, four corners (name, nav, serial, UV light).
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Roll } from './Roll';

type Serial = { no: string; label: string };

const MICRO = 'HUZAIFA IMRAN UI UX DESIGN FRONTEND ENGINEERING ISLAMABAD ';

export function Frame({ serials, email }: { serials: Record<string, Serial>; email: string }) {
  const path = usePathname();
  const clean = path.replace(/\/$/, '') || '/';
  const serial = serials[clean] || { no: 'No. 000000', label: 'Unissued' };
  const [uv, setUv] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUv(document.documentElement.dataset.light === 'uv');
  }, []);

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

  const toggle = () => {
    const next = !uv;
    setUv(next);
    document.documentElement.dataset.light = next ? 'uv' : 'day';
    try { localStorage.setItem('lights', next ? 'uv' : 'day'); } catch {}
  };

  const nav = [
    { href: '/#series', label: 'Work', current: false },
    { href: '/about', label: 'About', current: clean === '/about' },
  ];

  return (
    <>
      <div className="micro" aria-hidden="true">
        <span className="micro__t">{MICRO.repeat(12)}</span>
        <span className="micro__b">{MICRO.repeat(12)}</span>
        <span className="micro__l">{MICRO.repeat(6)}</span>
        <span className="micro__r">{MICRO.repeat(6)}</span>
      </div>
      <header className="frame">
        <Link href="/" className="frame__tl mark" aria-label="Huzaifa Imran, home" data-label="Index">
          <svg className="mark__seal" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="18.5" />
            <path d="M12 12v16M12 20h7M19 12v16M26 12v16" />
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
              <a href={`mailto:${email}`} className="nav__link"><Roll>Email</Roll></a>
            </li>
          </ul>
          <button ref={menuBtn} className="menu-btn" aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>
            {menu ? 'Close' : 'Menu'}
          </button>
        </nav>
      </header>
      <div className="frame__bl serial" aria-label={`Serial ${serial.no}, ${serial.label}`}>
        <span className="serial__no">{serial.no}</span>
        <span className="serial__label">{serial.label}</span>
      </div>
      <button className="frame__br lights" aria-pressed={uv} onClick={toggle}>
        <span className="lights__bulb" aria-hidden="true" />
        <span className="lights__text">UV light</span>
        <span className="lights__state" aria-hidden="true">{uv ? 'on' : 'off'}</span>
      </button>
      <div id="menu" className="menu" ref={panel} hidden={!menu}>
        <ul>
          <li><Link href="/" data-label="Index">Index</Link></li>
          <li><Link href="/#series" data-label="Work">Work</Link></li>
          <li><Link href="/about" data-label="About">About</Link></li>
          <li><a href={`mailto:${email}`}>Email</a></li>
        </ul>
        <button className="menu__close" onClick={() => { setMenu(false); menuBtn.current?.focus(); }}>Close menu</button>
      </div>
    </>
  );
}
