import type { Metadata } from 'next';
import { Seal } from '@/components/Seal';
import { archive, me, site } from '@/data/site';

export const metadata: Metadata = {
  title: 'About',
  description: 'Huzaifa Imran designs and builds interfaces for security and SaaS products in Islamabad: research, flows, design systems and the production front end.',
};

export default function About() {
  return (
    <>
      <header className="about__head" data-uv-zone>
        <Seal className="hero__seal" seed={2.2} />
        <div className="about__day">
          <p className="mono red" data-reveal="fade" data-intro>No. HI 000002</p>
          <h1 className="about__title display">
            <span data-split="chars" data-intro>Keeper</span>
            <span className="l2" data-split="chars" data-intro data-delay="0.12">of secrets</span>
          </h1>
          <div className="about__kufi grid">
            <p className="about__word" lang="ar" data-reveal="fade" data-intro data-delay="0.3" data-torch-home>حذيفة</p>
            <p className="about__story" data-split="lines" data-intro data-delay="0.4">{me.name}</p>
          </div>
        </div>
        <div className="uv" data-uv-layer aria-hidden="true">
          <Seal className="uv__seal" seed={2.2} tone="uv" />
          <span className="uv__kufi glow">صاحب السر</span>
          <p className="uv__note"><span className="glow-2">Sahib al-sirr.</span> The one trusted with what others cannot be told.</p>
        </div>
      </header>

      <section className="bio wrap grid" aria-labelledby="bio-title">
        <h2 id="bio-title">In short</h2>
        <div className="bio__text">
          <p data-split="lines">{me.intro}</p>
          <p data-reveal="up">{me.about}</p>
        </div>
      </section>

      <section className="skills wrap grid" aria-labelledby="skills-title">
        <h2 id="skills-title">What I do</h2>
        <div className="skills__list">
          {me.skills.map((s, i) => (
            <div key={s.name} data-reveal="up" data-delay={String(i * 0.06)}>
              <h3>{s.name}</h3>
              <ul>{s.items.map((it) => <li key={it}>{it}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="record wrap grid" aria-labelledby="record-title">
        <h2 id="record-title">Record</h2>
        <ol>
          {me.experience.map((e) => (
            <li key={e.who + e.when}><span>{e.when}</span><b>{e.who}</b><span>{e.what}</span><span className="muted">{e.note}</span></li>
          ))}
        </ol>
      </section>

      <section className="archive wrap grid" aria-labelledby="archive-title">
        <h2 id="archive-title">Archive</h2>
        <p className="archive__intro">
          Twenty-eight products where the engineering led and the interface followed: platforms, dashboards, Web3 and e-commerce. Live links open the real thing.
        </p>
        <ol>
          {archive.map((a) => (
            <li key={a.name}>
              <b>{a.name}</b>
              <span>{a.kind}</span>
              <span className="muted">{a.note}</span>
              {a.live ? (
                <a href={a.live} target="_blank" rel="noopener noreferrer">Visit<span className="sr-only"> {a.name} (opens in a new tab)</span></a>
              ) : (
                <span className="muted" style={{ justifySelf: 'end' }}>Private</span>
              )}
            </li>
          ))}
        </ol>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'AboutPage', url: `${site.url}/about`, name: `About ${site.name}` }).replace(/</g, '\\u003c') }} />
    </>
  );
}
