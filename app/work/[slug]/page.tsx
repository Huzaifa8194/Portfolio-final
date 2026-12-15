import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Film, HeroVideo } from '@/components/Film';
import { bySlug, nextOf, projects, site } from '@/data/site';

export const dynamicParams = false;
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = bySlug(slug);
  if (!p) return {};
  const description = p.lede.length > 158 ? `${p.lede.slice(0, p.lede.lastIndexOf(' ', 150))}.` : p.lede;
  return {
    title: `${p.name}, ${p.kind.toLowerCase()}`,
    description,
    openGraph: { title: `${p.name} | ${site.name}`, description, images: [p.cover.src] },
    twitter: { card: 'summary_large_image', title: `${p.name} | ${site.name}`, description, images: [p.cover.src] },
  };
}

export default async function Work({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = bySlug(slug);
  if (!p) notFound();
  const next = nextOf(p.slug);
  const series = p.series === 'A' ? 'Series A, security products' : 'Series B, client work';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: p.name,
    description: p.lede,
    creator: { '@type': 'Person', name: site.name },
    dateCreated: p.year.slice(0, 4),
    url: `${site.url}/work/${p.slug}`,
    image: `${site.url}${p.cover.src}`,
  };

  return (
    <article className="case">
      <header className="case__head" data-uv-zone>
        <div className="case__day">
          <div className="case__top grid">
            <p className="case__serial mono" data-reveal="fade" data-intro>
              <b>No. {p.serial}</b>
              {series}
            </p>
            <Link href="/#series" className="case__back link" data-label="The series">All case studies</Link>
          </div>
          <h1 className="case__title display">
            <span data-split="chars" data-intro>{p.title[0]}</span>
            {p.title[1] && <span className="l2" data-split="chars" data-intro data-delay="0.12">{p.title[1]}</span>}
          </h1>
          <div className="case__intro grid">
            <p className="case__lede" data-split="lines" data-intro data-delay="0.3">{p.lede}</p>
            <dl className="meta" data-reveal="fade" data-intro data-delay="0.5">
              <div><dt>Kind</dt><dd>{p.kind}</dd></div>
              <div><dt>Year</dt><dd>{p.year}</dd></div>
              <div><dt>Role</dt><dd>{p.role}</dd></div>
              <div><dt>Built with</dt><dd>{p.stack}</dd></div>
              {p.live && <div><dt>Live</dt><dd><a href={p.live} target="_blank" rel="noopener noreferrer">Visit the site<span className="sr-only"> (opens in a new tab)</span></a></dd></div>}
              {p.type && <div><dt>Type</dt><dd>{p.type}</dd></div>}
            </dl>
          </div>
        </div>
        <div className="uv" data-uv-layer aria-hidden="true">
          <span className="uv__kufi glow-2">{p.serial}</span>
          <p className="uv__note">
            <span className="glow">{p.facts[0] ? `${p.facts[0].value}: ${p.facts[0].label}.` : p.kind + '.'}</span>{' '}
            {p.facts[1] ? `${p.facts[1].value}: ${p.facts[1].label}.` : `Captured from the live site, ${p.year}.`}
          </p>
        </div>
      </header>

      <div className="case__hero" {...(p.heroVideo ? { 'data-reveal': 'clip', 'data-intro': '', 'data-delay': '0.2' } : {})}>
        {p.heroVideo ? (
          <HeroVideo src={p.heroVideo} poster={p.hero.src} alt={`Screen recording: ${p.hero.alt}`} />
        ) : (
          <figure data-gl data-gl-instant>
            <Image src={p.hero.src} alt={p.hero.alt} width={1440} height={900} sizes="100vw" loading="eager" fetchPriority="high" />
          </figure>
        )}
      </div>

      <section className="brief wrap grid" aria-label="Brief">
        <div className="brief__label"><span>01</span><h2>The problem</h2></div>
        <p className="brief__text" data-split="lines">{p.challenge}</p>
        <div className="brief__label"><span>02</span><h2>The idea</h2></div>
        <div className="brief__body">
          {p.solution.map((s, i) => <p key={i} data-reveal="up" data-delay={String(i * 0.08)}>{s}</p>)}
        </div>
      </section>

      {p.facts.length > 0 && (
        <section className="facts facts--case wrap grid" aria-label="In numbers">
          {p.facts.map((f, i) => (
            <div className="fact" key={f.label} data-reveal="up" data-delay={String(i * 0.06)}><b>{f.value}</b><span>{f.label}</span></div>
          ))}
        </section>
      )}

      {p.chapters.length > 0 && (
        <section className="chapters wrap grid" aria-labelledby="chapters-title">
          <h2 id="chapters-title">How the page reads</h2>
          <ol>
            {p.chapters.map((c) => (
              <li key={c.n + c.name}><span>{c.n}</span><b>{c.name}</b><span>{c.note}</span></li>
            ))}
          </ol>
        </section>
      )}

      <section className="plates wrap" data-uv-zone aria-labelledby="plates-title">
        <div className="plates__head grid">
          <h2 id="plates-title">Plates</h2>
          <p>Captures of the shipped interface, engraved. The torch, or a hover, shows each one in its real colors.</p>
        </div>
        <div className="plates__grid grid">
          {p.gallery.map((g, i) => (
            <figure className="plate" key={g.src}>
              <figure data-gl>
                <Image src={g.src} alt={g.alt} width={1600} height={1000} sizes="(max-width: 767px) 100vw, 55vw" />
              </figure>
              <figcaption><span className="mono">{String(i + 1).padStart(2, '0')}</span><span>{g.alt}</span></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {p.films.length > 0 && (
        <section className="films wrap grid" aria-labelledby="films-title">
          <h2 id="films-title">Launch film</h2>
          <div className="films__list">
            {p.films.map((f) => <Film key={f.src} {...f} />)}
          </div>
        </section>
      )}

      <section className="swatches wrap grid" aria-labelledby="palette-title">
        <h2 id="palette-title">The product&apos;s inks</h2>
        <ul className="swatches__list">
          {p.palette.map((c) => (
            <li className="swatch" key={c.hex}><i style={{ background: c.hex }} /><span>{c.name}</span><code>{c.hex}</code></li>
          ))}
        </ul>
        {p.study && <p className="study">{p.study}</p>}
      </section>

      <Link href={`/work/${next.slug}`} className="next wrap" data-label={next.name}>
        <div className="next__inner grid">
          <span className="next__label mono"><span className="red">Next note, {next.serial}</span></span>
          <span className="next__name display">{next.name}</span>
          <figure data-gl>
            <Image src={next.cover.src} alt="" width={1600} height={1000} sizes="(max-width: 767px) 100vw, 33vw" />
          </figure>
        </div>
      </Link>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </article>
  );
}
