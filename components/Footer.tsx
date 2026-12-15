import { site } from '@/data/site';
import { Arrow } from './Arrow';

export function Footer() {
  return (
    <footer className="foot">
      <div className="belt" aria-hidden="true" />
      <div className="foot__inner wrap">
        <p className="foot__lead" data-split="lines">Have a product that is hard to explain? Security, SaaS, a dashboard nobody reads. Send me the brief.</p>
        <p className="foot__cta">
          <a href={`mailto:${site.email}`} className="pill pill--big" data-magnetic="0.06">
            <span className="pill__fill" aria-hidden="true" />
            <span className="pill__text">Email me</span>
            <Arrow dir="up-right" />
          </a>
          <a href={`mailto:${site.email}`} className="link foot__mail">{site.email}</a>
        </p>
        <div className="foot__bottom grid">
          <div>
            <h2>Elsewhere</h2>
            <ul className="foot__links">
              <li><a href={site.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
              <li><a href={site.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
            </ul>
          </div>
          <div>
            <h2>Based in</h2>
            <p>{site.place}<br /><span className="muted">{site.coords}</span></p>
          </div>
          <div>
            <h2>Colophon</h2>
            <p>Set in Archivo and Switzer, with Reem Kufi for one word. The plan follows Islamabad&apos;s sector grid.</p>
          </div>
          <div>
            <h2>Built with</h2>
            <p>Next.js, GSAP and Lenis. © 2026 {site.name}.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
