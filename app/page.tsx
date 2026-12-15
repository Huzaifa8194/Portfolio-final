import Image from 'next/image';
import Link from 'next/link';
import { Seal } from '@/components/Seal';
import { projects } from '@/data/site';

const NOTE = ['Series 2026', 'UI/UX designer and frontend engineer, working from Islamabad.'];
const DENOM = 'case studies in two series';
const LEDE = 'I make security software readable. Seven product sites for DigiInn360 this year, thirty client products before that.';

export default function Home() {
  const seriesA = projects.filter((p) => p.series === 'A');
  const seriesB = projects.filter((p) => p.series === 'B');

  // The wall: every project's cover plus one plate, interleaved A/B, dealt into four columns.
  const pass = (pick: (p: (typeof projects)[number]) => { src: string; alt: string }, tag: string) =>
    seriesA.flatMap((a, i) => [a, seriesB[i]].filter(Boolean).map((p) => ({ p, img: pick(p), key: `${p.slug}-${tag}` })));
  const tiles = [...pass((p) => p.cover, 'c'), ...pass((p) => p.gallery[1] ?? p.gallery[0], 'g')];
  const cols: (typeof tiles)[] = [[], [], [], []];
  tiles.forEach((t, i) => cols[i % 4].push(t));

  return (
    <>
      <section className="hero" data-uv-zone aria-labelledby="name">
        <Seal className="hero__seal" seed={0.6} />
        <div className="hero__day">
          <div className="hero__top">
            <p className="hero__note" data-reveal="fade" data-intro data-delay="0.5">
              <span className="mono red">{NOTE[0]}</span>
              {NOTE[1]}
            </p>
            <p className="hero__denom" data-reveal="fade" data-intro data-delay="0.6">
              <b>14</b>
              <span className="mono">{DENOM}</span>
            </p>
          </div>
          <h1 id="name" className="hero__name display">
            <span data-split="chars" data-intro>Huzaifa</span>
            <span className="l2" data-split="chars" data-intro data-delay="0.15">Imran</span>
          </h1>
          <div className="hero__foot">
            <p className="hero__lede" data-split="lines" data-intro data-delay="0.35">
              {LEDE}
            </p>
            <p className="hero__hint" data-reveal="fade" data-intro data-delay="0.8">
              <span className="only-hover">Your pointer is a UV torch. </span>
              <span className="only-touch">Touch the page to steer the UV torch. </span>
              Parts of this page are printed in ink that only shows under it.
            </p>
          </div>
          <div className="hero__home" data-torch-home aria-hidden="true" />
        </div>
        <div className="uv" data-uv-layer aria-hidden="true">
          <Seal className="uv__seal" seed={0.6} tone="uv" />
          <span className="uv__kufi glow-2">حذيفة</span>
          <span className="uv__sirr glow">صاحب السر</span>
          <p className="uv__note" style={{ right: '6%', top: '64%' }}>
            <span className="glow">Sahib al-sirr: the keeper of the secret.</span> Hudhayfah ibn al-Yaman was trusted with one. Huzaifa is his name in Urdu.
          </p>
          <p className="uv__note" style={{ left: 'calc(var(--edge) + var(--gutter))', top: '22%' }}>
            <span className="glow-3">Every screen on this site is a real capture.</span> Under the torch it shows in true color.
          </p>
          {/* Same skeleton as the day layer, so the outlined name sits exactly on the printed one. */}
          <div className="hero__day hero__day--uv">
            <div className="hero__top">
              <p className="hero__note"><span className="mono">{NOTE[0]}</span>{NOTE[1]}</p>
              <p className="hero__denom" style={{ visibility: 'hidden' }}><b>14</b><span className="mono">{DENOM}</span></p>
            </div>
            <div className="hero__name display uv__outline">
              <span>Huzaifa</span>
              <span className="l2">Imran</span>
            </div>
            <div className="hero__foot"><p className="hero__lede">{LEDE}</p></div>
          </div>
        </div>
      </section>

      <section className="specimens wrap" id="specimens" data-uv-zone aria-labelledby="specimens-title">
        <div className="specimens__head grid">
          <h2 id="specimens-title" className="h2" data-split="lines">Specimen<br />prints</h2>
          <p data-reveal="up">
            Each screen is engraved the way a banknote prints a portrait: tone carried by line. Bring the torch over a print, or open it, to see the interface as it shipped.
          </p>
        </div>
        <div className="wall">
          {cols.map((col, ci) => (
            <div className="wall__col" key={ci}>
              {col.map(({ p, img, key }) => (
                <Link key={key} href={`/work/${p.slug}`} className="tile" data-label={p.name}>
                  <figure data-gl data-gl-curve="0.11">
                    <Image src={img.src} alt={img.alt} width={1600} height={1000} sizes="(max-width: 767px) 48vw, 25vw" />
                  </figure>
                  <span className="tile__cap">
                    <span className="tile__name">{p.name}</span>
                    <span className="mono red">{p.serial}</span>
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="statement wrap" aria-labelledby="statement-title">
        <h2 id="statement-title" className="sr-only">What I do</h2>
        <div className="grid">
          <p className="statement__text" data-split="lines">
            Security products keep their best work hidden: a threat hunt, a hardening journal, the rules of a scope. I design <em>the part that has to be read</em>, then build it, so a buyer understands it before the demo call.
          </p>
        </div>
        <div className="facts grid">
          <div className="fact" data-reveal="up"><b>7</b><span>Security product sites designed and built in 2026</span></div>
          <div className="fact" data-reveal="up" data-delay="0.08"><b>30+</b><span>Products shipped for clients since 2024</span></div>
          <div className="fact" data-reveal="up" data-delay="0.16"><b>6</b><span>Industries: security, SaaS, legal tech, e-commerce, AI and Web3</span></div>
        </div>
      </section>

      <section className="series wrap" id="series" aria-labelledby="series-title">
        <div className="series__head grid">
          <h2 id="series-title" className="h2" data-split="lines">The series</h2>
          <p data-reveal="fade">Every row opens a full case study, with the live site linked from it.</p>
        </div>
        {[
          { title: 'Series A, 2026: security products for DigiInn360', list: seriesA },
          { title: 'Series B, 2024/25: client work', list: seriesB },
        ].map((g) => (
          <div className="group" key={g.title}>
            <div className="group__title">
              <h3>{g.title}</h3>
              <span className="mono muted">{g.list.length} notes</span>
            </div>
            <ul>
              {g.list.map((p) => (
                <li key={p.slug}>
                  <Link href={`/work/${p.slug}`} className="row flood" data-preview={p.cover.src} data-label={p.name}>
                    <Image className="row__thumb" src={p.cover.src} alt="" width={160} height={100} sizes="72px" />
                    <span className="row__serial">{p.serial}</span>
                    <span className="row__name">{p.name}</span>
                    <span className="row__kind">{p.kind}</span>
                    <span className="row__year">{p.year}</span>
                    <span className="row__arrow" aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="preview" data-preview-box aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={projects[0].cover.src} />
        </div>
      </section>
    </>
  );
}
