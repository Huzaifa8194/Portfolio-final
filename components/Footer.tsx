import { site } from '@/data/site';
import { Seal } from './Seal';

export function Footer() {
  return (
    <footer className="foot" data-uv-zone>
      <div className="foot__day">
        <Seal className="foot__seal" seed={3.1} />
        <p className="foot__kicker">Working on something hard to explain? Security, SaaS, a dashboard nobody reads. Send it over.</p>
        <p className="foot__cta display">
          <a href={`mailto:${site.email}`} className="flood" data-magnetic="0.08">Email me<span className="arrow" aria-hidden="true">↗</span></a>
        </p>
        <p className="foot__mail"><a href={`mailto:${site.email}`} className="link">{site.email}</a></p>
        <div className="foot__bottom grid">
          <div>
            <h2>Elsewhere</h2>
            <ul className="foot__links">
              <li><a href={site.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
              <li><a href={site.github} target="_blank" rel="noopener noreferrer">GitHub</a></li>
            </ul>
          </div>
          <div>
            <h2>Printed in</h2>
            <p>{site.place}<br /><span className="muted">{site.coords}</span></p>
          </div>
          <div>
            <h2>Colophon</h2>
            <p>Set in Panchang and Switzer, serials in Martian Mono, hidden ink in Reem Kufi.</p>
          </div>
          <div>
            <h2>Built with</h2>
            <p>Next.js, GSAP, Lenis and OGL. © 2026 {site.name}.</p>
          </div>
        </div>
      </div>
      <div className="uv" data-uv-layer aria-hidden="true">
        <Seal className="uv__seal" seed={3.1} tone="uv" />
        <span className="uv__kufi glow-2">حذيفة</span>
        <p className="uv__note">
          <span className="glow">If you can read this, the torch works.</span> The inbox works too.
        </p>
      </div>
    </footer>
  );
}
