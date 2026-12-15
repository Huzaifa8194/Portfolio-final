import Link from 'next/link';
import { Arrow } from '@/components/Arrow';
import { Plan } from '@/components/Plan';
import { Rail } from '@/components/Rail';
import { archive, codeOf, projects, site } from '@/data/site';

// Labels the city stands up on its own landmarks while the camera holds on the map key.
const KEY = [
  { a: 'row-a', name: 'Row A', note: 'Security products, 2026' },
  { a: 'row-b', name: 'Row B', note: 'Client sites, 2024/25' },
  { a: 'blue-area', name: 'Blue Area', note: 'The one strip of towers' },
  { a: 'margalla', name: 'Margalla Hills', note: 'The north edge' },
  { a: 'belt', name: 'Green belt', note: 'An avenue between sectors' },
  { a: 'markaz', name: 'Markaz', note: 'Shops around a market square' },
  { a: 'centaurus', name: 'Centaurus', note: 'Three glass towers' },
  { a: 'faisal', name: 'Faisal Mosque', note: 'Under the hills' },
];

// The plots the camera walks past at street level before it pulls out to the whole plan.
const TOUR = ['digiinn360', 'aegis-shield', 'bestcarevents'];

export default function Home() {
  const tour = TOUR.map((slug) => projects.findIndex((p) => p.slug === slug)).filter((i) => i >= 0);
  return (
    <section className="survey" data-survey data-tour={JSON.stringify(tour)} aria-labelledby="name">
      <div className="survey__stage">
        <div className="survey__copy" data-survey-copy>
          <h1 id="name" className="hero__name display">
            <span data-split="chars" data-intro>Huzaifa</span>
            <span className="l2" data-split="chars" data-intro data-delay="0.1">Imran</span>
          </h1>
          <p className="hero__word" data-reveal="fade" data-intro data-delay="0.45">
            <span className="hero__ar" lang="ar">عمران</span>
            <span>Imran, from <i>ʿumrān</i>: building, settling land, making a city.</span>
          </p>
          <p className="hero__lede" data-split="lines" data-intro data-delay="0.3">
            Product designer and frontend engineer in Islamabad. I design products and build them, mostly for security and SaaS. Every building on this map is one of them.
          </p>
        </div>
        <div className="survey__view" data-reveal="fade" data-intro data-delay="0.05">
          <Plan />
        </div>
        <div className="survey__scrim" aria-hidden="true" />
        <ul className="pins" aria-label="The fourteen plots on the city">
          {projects.map((p, i) => (
            <li key={p.slug}>
              <Link href={`/work/${p.slug}`} className="pin is-off" data-sector-index={i} data-preview={p.cover.src} data-parts={p.chapters.map((c) => c.name).join('|')} data-label={`${codeOf(p)} ${p.name}`}>
                <span className="pin__tag"><b>{codeOf(p)}</b><span className="pin__name">{p.name}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="marks" aria-hidden="true">
          {KEY.map((k) => (
            <span key={k.a} className="mark mark--key is-off" data-anchor={k.a}>
              <span className="mark__dot" />
              <span className="mark__text"><b>{k.name}</b>{k.note}</span>
            </span>
          ))}
          {archive.map((a, i) => (
            <span key={a.name} className="mark mark--flag is-off" data-anchor={`out-${i}`} data-out={i}>
              <span className="mark__text"><b>{String(i + 1).padStart(2, '0')}</b><span className="mark__name">{a.name}</span></span>
            </span>
          ))}
          <span className="mark mark--open is-off" data-anchor="open">
            <span className="mark__dot" />
            <span className="mark__text"><b>Plot X-1</b>Staked out, empty</span>
          </span>
        </div>
        <div className="tip" data-tip aria-hidden="true"><b /><span className="tip__note" /><span className="tip__act" /></div>
        <div className="survey__hint" aria-hidden="true">
          <span className="survey__tick" />
          <span>Scroll to walk through the work</span>
          <span className="readout" data-readout />
        </div>
      </div>

      {/* Chapters: in the city they surface one at a time over the map; without it they read as a page. */}
      <div className="sheets">
        {tour.map((i, k) => {
          const p = projects[i];
          return (
            <article key={p.slug} id={k === 0 ? 's-tour' : undefined} className="chapter chapter--tour" data-chapter={`tour-${k}`} aria-labelledby={`ch-tour-${k}`}>
              <h2 id={`ch-tour-${k}`} className="chapter__title">{p.name}</h2>
              <p className="chapter__meta"><b>{codeOf(p)}</b><span>{p.kind}</span><span>{p.year}</span></p>
              <p>{p.lede}</p>
              <p className="chapter__cta">
                <Link href={`/work/${p.slug}`} className="pill" data-sector-index={i} data-preview={p.cover.src} data-label={`${codeOf(p)} ${p.name}`}>
                  <span className="pill__fill" aria-hidden="true" />
                  <span className="pill__text">Read the case study</span>
                  <Arrow />
                </Link>
              </p>
            </article>
          );
        })}
        <article id="s-plan" className="chapter chapter--plan" data-chapter="plan" aria-labelledby="ch-plan">
          <h2 id="ch-plan" className="chapter__title">All fourteen projects</h2>
          <p>Each roof shows the front page of a product I designed and built.</p>
          <dl className="chapter__rows">
            <div><dt>Row A</dt><dd>Seven security products for DigiInn360, 2026</dd></div>
            <div><dt>Row B</dt><dd>Seven client sites, 2024 and 2025</dd></div>
          </dl>
          <p className="chapter__aside">Select a building to open its case study.</p>
        </article>

        <article id="s-key" className="chapter chapter--key" data-chapter="key" aria-labelledby="ch-key">
          <h2 id="ch-key" className="chapter__title">What I work on</h2>
          <p>
            Security products keep their best work out of sight: a threat hunt, a hardening journal, the rules of a scope. I design the part that has to be read, then build it, so a buyer understands it before the demo call.
          </p>
          <p className="chapter__aside">About the map: it is Islamabad as planned in 1960, with square sectors, a green belt between each, a market square at every centre and the Margalla Hills to the north.</p>
        </article>

        <article id="s-out" className="chapter chapter--out" data-chapter="out" aria-labelledby="ch-out">
          <h2 id="ch-out" className="chapter__title">Twenty-eight more</h2>
          <p>
            Smaller products across Web3, legal education, logistics and e-commerce. Each has a numbered flag on the map; point at a name to find it.
          </p>
          <ol className="gazetteer">
            {archive.map((a, i) => (
              <li key={a.name} data-out-item={i} data-img={a.img}>
                <span className="gazetteer__n">{String(i + 1).padStart(2, '0')}</span>
                {a.live
                  ? <a href={a.live} target="_blank" rel="noopener noreferrer" className="gazetteer__name">{a.name}</a>
                  : <span className="gazetteer__name">{a.name}</span>}
                <span className="gazetteer__kind">{a.kind}</span>
              </li>
            ))}
          </ol>
        </article>

        <article id="s-open" className="chapter chapter--open" data-chapter="open" aria-labelledby="ch-open">
          <h2 id="ch-open" className="chapter__title">Plot X-1 is open</h2>
          <p>
            One plot under the hills is still empty. If your product needs a front page people can actually understand, it can go here.
          </p>
          <p className="chapter__cta">
            <a href={`mailto:${site.email}?subject=Plot%20X-1`} className="pill" data-magnetic="0.06">
              <span className="pill__fill" aria-hidden="true" />
              <span className="pill__text">Start a project</span>
              <Arrow dir="up-right" />
            </a>
          </p>
        </article>
      </div>
      <Rail items={[
        { id: 's-tour', label: 'Tour' },
        { id: 's-plan', label: 'All work' },
        { id: 's-key', label: 'Focus' },
        { id: 's-out', label: 'More work' },
        { id: 's-open', label: 'Contact' },
      ]} />
    </section>
  );
}
