import type { Metadata } from 'next';
import { Rail } from '@/components/Rail';
import { me, projects, codeOf, site } from '@/data/site';

export const metadata: Metadata = {
  title: 'About',
  description: 'Huzaifa Imran designs and builds interfaces for security and SaaS products in Islamabad: research, flows, design systems and the production front end.',
};

// The record runs in time order along the route: the oldest station first.
const stations = [...me.experience].reverse();
const ZONE = ['zone-0', 'zone-1', 'zone-2', 'zone-3'];

export default function About() {
  return (
    <section className="survey survey--about" data-scene="about" aria-labelledby="about-title">
      <div className="survey__stage" data-city-stage data-city={JSON.stringify(projects.map((q) => ({ code: codeOf(q), name: q.name, img: q.cover.src, href: `/work/${q.slug}`, parts: q.chapters.map((c) => c.name) })))}>
        <header className="survey__copy about__head" data-survey-copy>
          <h1 id="about-title" className="about__title display">
            <span data-split="chars" data-intro>About</span>
            <span className="l2" data-split="chars" data-intro data-delay="0.1">the builder</span>
          </h1>
          <div className="about__name">
            <p className="about__ar" lang="ar" data-reveal="fade" data-intro data-delay="0.3">عمران</p>
            <p className="about__story" data-split="lines" data-intro data-delay="0.35">{me.name}</p>
          </div>
        </header>
        <div className="survey__scrim" aria-hidden="true" />
        <div className="marks" aria-hidden="true">
          {me.skills.map((s, i) => (
            <span key={s.name} className={`mark mark--zone mark--z${i} is-off`} data-anchor={ZONE[i]} data-zone={i}>
              <span className="mark__text"><b>{s.name}</b>{s.items.length} disciplines</span>
            </span>
          ))}
          {stations.map((e, i) => (
            <span key={e.who + e.when} className="mark mark--key mark--stop is-off" data-anchor={`stop-${i}`}>
              <span className="mark__dot" />
              <span className="mark__text"><b>{e.who}</b>{e.when}</span>
            </span>
          ))}
        </div>
        <div className="tip" data-tip aria-hidden="true"><b /><span className="tip__note" /><span className="tip__act" /></div>
        <div className="survey__hint" aria-hidden="true">
          <span className="survey__tick" />
          <span>Scroll to read on</span>
          <span className="readout" data-readout />
        </div>
      </div>

      <div className="sheets">
        <article id="s-bio" className="chapter chapter--bio" data-chapter="bio" aria-labelledby="ch-bio">
          <h2 id="ch-bio" className="chapter__title">In short</h2>
          <p>{me.intro}</p>
          <p className="chapter__aside">{me.about}</p>
        </article>

        <article id="s-zones" className="chapter chapter--zones" data-chapter="zones" aria-labelledby="ch-zones">
          <h2 id="ch-zones" className="chapter__title">What I do</h2>
          <p className="chapter__aside">Each discipline is a district on the map. Point at one to find it.</p>
          <ul className="zones">
            {me.skills.map((s, i) => (
              <li key={s.name} className={`zones__item zones__item--z${i}`} data-zone-item={i} tabIndex={0}>
                <h3><i aria-hidden="true" />{s.name}</h3>
                <p>{s.items.join(', ')}</p>
              </li>
            ))}
          </ul>
        </article>

        <article id="s-route" className="chapter chapter--route" data-chapter="route" aria-labelledby="ch-route">
          <h2 id="ch-route" className="chapter__title">Experience</h2>
          <ol className="stations">
            {stations.map((e, i) => (
              <li key={e.who + e.when} data-station={i}>
                <span className="stations__when">{e.when}</span>
                <b>{e.who}</b>
                <span className="stations__what">{e.what}. {e.note}.</span>
              </li>
            ))}
          </ol>
        </article>
      </div>
      <Rail items={[{ id: 's-bio', label: 'In short' }, { id: 's-zones', label: 'What I do' }, { id: 's-route', label: 'Experience' }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'AboutPage', url: `${site.url}/about`, name: `About ${site.name}` }).replace(/</g, '\\u003c') }} />
    </section>
  );
}
