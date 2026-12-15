import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Rail } from '@/components/Rail';
import { notFound } from 'next/navigation';
import { Arrow } from '@/components/Arrow';
import { Film, HeroVideo } from '@/components/Film';
import { LocMap } from '@/components/Plan';
import { bySlug, codeOf, nextOf, projects, rowName, site } from '@/data/site';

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

// One picture per part of the page: the capture whose caption names the part, else the captures in page order.
function partImages(p: (typeof projects)[number]) {
  const pool = [p.hero, ...p.gallery];
  const key = (t: string) => t.toLowerCase().replace(/^the\s+/, '').trim();
  const n = p.chapters.length;
  return p.chapters.map((c, k) => {
    const word = key(c.name);
    const hit = pool.find((g) => g.alt.startsWith(`${c.n},`) || g.alt.toLowerCase().includes(word));
    if (hit) return hit.src;
    return pool[Math.round((k * (pool.length - 1)) / Math.max(1, n - 1))].src;
  });
}

export default async function Work({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = bySlug(slug);
  if (!p) notFound();
  const next = nextOf(p.slug);
  const code = codeOf(p);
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
    <article className="case" data-case>
      {/* The site view: one city behind the page, seen at the top and on the way to the next plot. */}
      <div
        className="site"
        data-site
        data-index={projects.indexOf(p)}
        data-next={projects.indexOf(next)}
        data-case-data={JSON.stringify({ code, problem: p.challenge, palette: p.palette.map((c) => c.hex), chapters: p.chapters.map((c) => c.name), nums: p.chapters.map((c) => c.n), parts: partImages(p), gallery: p.gallery.map((g) => g.src), alts: p.gallery.map((g) => g.alt) })}
        data-city={JSON.stringify(projects.map((q) => ({ code: codeOf(q), name: q.name, img: q.cover.src, href: `/work/${q.slug}`, parts: q.chapters.map((c) => c.name) })))}
      >
        <div className="marks" aria-hidden="true">
          <span className="mark mark--key mark--here is-off" data-anchor="here">
            <span className="mark__dot" />
            <span className="mark__text"><b>{code}, this plot</b>{p.kind}</span>
          </span>
          <span className="mark mark--key mark--open is-off" data-anchor="next">
            <span className="mark__dot" />
            <span className="mark__text"><b>{codeOf(next)}, {next.name}</b>The next plot</span>
          </span>
          {p.chapters.slice(0, 8).map((c, k) => (
            <span key={c.n + c.name} className="mark mark--key is-off" data-anchor={`ck-${k}`}>
              <span className="mark__dot" />
              <span className="mark__text"><b>{c.n} {c.name}</b>{c.note}</span>
            </span>
          ))}
        </div>
        <div className="tip" data-tip aria-hidden="true"><b /><span className="tip__note" /><span className="tip__act" /></div>
      </div>
      <header className="case__head wrap" data-scene-copy>
        <div className="case__top">
          <Link href="/" className="back" data-label="Plan">
            <Arrow dir="left" />
            <span>All work</span>
          </Link>
          <p className="case__row" data-reveal="fade" data-intro>{rowName[p.series]}</p>
        </div>
        <div className="case__titling">
          <p className="case__code display" aria-hidden="true" data-reveal="fade" data-intro>{code}</p>
          <h1 className="case__title display">
            <span data-split="chars" data-intro data-delay="0.08">{p.title[0]}</span>
            {p.title[1] && <span className="l2" data-split="chars" data-intro data-delay="0.16">{p.title[1]}</span>}
          </h1>
        </div>
        <div className="case__intro grid">
          <p className="case__lede" data-split="lines" data-intro data-delay="0.3">{p.lede}</p>
          <div className="titleblock" data-reveal="fade" data-intro data-delay="0.45">
            <LocMap current={p} />
            <dl className="meta">
              <div><dt>Address</dt><dd>{code}</dd></div>
              <div><dt>Project</dt><dd>{p.kind}</dd></div>
              <div><dt>Year</dt><dd>{p.year}</dd></div>
              <div><dt>Role</dt><dd>{p.role}</dd></div>
              <div><dt>Built with</dt><dd>{p.stack}</dd></div>
              {p.live && <div><dt>Live</dt><dd><a href={p.live} target="_blank" rel="noopener noreferrer" className="link">Visit the site<span className="sr-only"> (opens in a new tab)</span></a></dd></div>}
              {p.type && <div><dt>Typefaces</dt><dd>{p.type}</dd></div>}
            </dl>
          </div>
        </div>
      </header>

      <div className="case__body">
      <div className="case__sheets">
      <figure className="markaz wrap" data-reveal="clip" data-intro data-delay="0.2">
        <div className="markaz__frame">
          {p.heroVideo ? (
            <HeroVideo src={p.heroVideo} poster={p.hero.src} alt={`Screen recording: ${p.hero.alt}`} />
          ) : (
            <Image src={p.hero.src} alt={p.hero.alt} width={1440} height={900} sizes="100vw" loading="eager" fetchPriority="high" />
          )}
        </div>
        <figcaption><b>{code}, markaz</b><span>{p.hero.alt}</span></figcaption>
      </figure>

      <section id="s-problem" className="sub wrap grid" aria-labelledby="s1" data-chapter="problem">
        <h2 id="s1" className="sub__title">The problem</h2>
        <p className="sub__lead" data-split="lines">{p.challenge}</p>
      </section>

      <section id="s-idea" className="sub wrap grid" aria-labelledby="s2" data-chapter="idea">
        <h2 id="s2" className="sub__title">The idea</h2>
        <div className="sub__body">
          {p.solution.map((s, i) => <p key={i} data-reveal="up" data-delay={String(i * 0.06)}>{s}</p>)}
        </div>
        {p.facts.length > 0 && (
          <dl className="figures">
            {p.facts.map((f, i) => (
              <div key={f.label} data-reveal="up" data-delay={String(i * 0.05)}><dt>{f.label}</dt><dd>{f.value}</dd></div>
            ))}
          </dl>
        )}
      </section>

      {p.chapters.length > 0 && (
        <section id="s-reads" className="chapters wrap grid" aria-labelledby="chapters-title" data-chapter="reads">
          <h2 id="chapters-title" className="sub__title">The page, part by part</h2>
          <p className="chapters__intro">The front wall shows each part as you scroll.</p>
          <ol>
            {p.chapters.map((c) => (
              <li key={c.n + c.name}><span>{c.n}</span><b>{c.name}</b><span>{c.note}</span></li>
            ))}
          </ol>
        </section>
      )}

      <section id="s-plates" className="plates wrap" aria-labelledby="s3" data-chapter="plates">
        <div className="plates__head grid">
          <h2 id="s3" className="sub__title">Screens</h2>
          <p>Captures of the shipped interface, shown large on the side wall.</p>
          <p className="plates__now" data-plate-now aria-live="polite" />
        </div>
        <div className="plates__grid">
          {p.gallery.map((g) => (
            <figure className="plate" key={g.src} data-reveal="clip">
              <Image src={g.src} alt={g.alt} width={1600} height={1000} sizes="(max-width: 767px) 100vw, 60vw" />
              <figcaption>{g.alt}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section id="s-colours" className="sub wrap grid" aria-labelledby="s4" data-chapter="colours">
        <h2 id="s4" className="sub__title">{p.films.length ? 'Film and colours' : 'Colours'}</h2>
        {p.films.length > 0 && (
          <div className="films">
            {p.films.map((f) => <Film key={f.src} {...f} />)}
          </div>
        )}
        <ul className="swatches">
          {p.palette.map((c) => (
            <li className="swatch" key={c.hex}><i style={{ background: c.hex }} /><span>{c.name}</span><code>{c.hex}</code></li>
          ))}
        </ul>
        {p.study && <p className="study">{p.study}</p>}
      </section>

      </div>
      </div>
      <section className="route" data-route aria-label="The next plot">
        <div className="route__stage">
          <p className="route__readout" aria-hidden="true"><span data-readout /></p>
          <Link href={`/work/${next.slug}`} className="next wrap" data-label={`${codeOf(next)} ${next.name}`} data-sector-index={projects.indexOf(next)} data-preview={next.cover.src}>
            <span className="next__label">Next project, {codeOf(next)}</span>
            <span className="next__name display">{next.name}<Arrow /></span>
            <span className="next__plot">
              <Image src={next.cover.src} alt="" width={1600} height={1000} sizes="(max-width: 767px) 100vw, 40vw" />
            </span>
          </Link>
        </div>
      </section>
      <Rail items={[
        { id: 's-problem', label: 'Problem' },
        { id: 's-idea', label: 'Idea' },
        ...(p.chapters.length ? [{ id: 's-reads', label: 'Walkthrough' }] : []),
        { id: 's-plates', label: 'Screens' },
        { id: 's-colours', label: p.films.length ? 'Film and colours' : 'Colours' },
      ]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </article>
  );
}
