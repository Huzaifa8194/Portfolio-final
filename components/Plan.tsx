import Image from 'next/image';
import Link from 'next/link';
import { codeOf, projects, rowName, type Project } from '@/data/site';

// Contour lines of the Margalla Hills along the plan's north edge. Deterministic, so the
// server and client draw the same ridge.
function ridge(k: number) {
  const pts: string[] = [];
  for (let x = 0; x <= 1400; x += 14) {
    const lift = Math.sin(x / 390 + 0.4) * 26 + Math.sin(x / 170 + k * 0.55) * 15 + Math.sin(x / 61 + k * 1.3) * 5;
    const y = 30 + k * 15 - lift * (1 - k * 0.13);
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

function Sector({ p, priority }: { p: Project; priority?: boolean }) {
  const code = codeOf(p);
  return (
    <li className="plan__cell">
      <Link href={`/work/${p.slug}`} className="sector" data-label={`${code} ${p.name}`} data-sector>
        <span className="sector__plot">
          <Image src={p.cover.src} alt="" width={640} height={400} sizes="(max-width: 767px) 44vw, 15vw" priority={priority} />
        </span>
        <span className="sector__lines" aria-hidden="true" />
        <span className="sector__tag">
          <b>{code}</b>
          <span>{p.name}</span>
        </span>
      </Link>
    </li>
  );
}

export function Plan() {
  const rows = (['A', 'B'] as const).map((r) => ({ r, list: projects.filter((p) => p.series === r) }));
  return (
    <div className="plan" data-plan>
      <svg className="plan__ridge" viewBox="0 0 1400 120" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={ridge(k)} />)}
      </svg>
      <span className="plan__hills" aria-hidden="true">Margalla Hills</span>
      {rows.map(({ r, list }, ri) => (
        <div className="plan__row" key={r}>
          {ri > 0 && <div className="plan__avenue" aria-hidden="true" />}
          <h3 className="plan__rowname">{rowName[r]}</h3>
          <ul className="plan__grid">
            {list.map((p, i) => <Sector key={p.slug} p={p} priority={ri === 0 && i < 4} />)}
          </ul>
        </div>
      ))}
      <span className="plan__cloud plan__cloud--1" data-cloud aria-hidden="true" />
      <span className="plan__cloud plan__cloud--2" data-cloud aria-hidden="true" />
    </div>
  );
}

/** A small location map for a case study: the plan's 2 x 7 grid with this plot filled. */
export function LocMap({ current }: { current: Project }) {
  return (
    <div className="locmap" aria-hidden="true">
      {(['A', 'B'] as const).map((r) => (
        <div className="locmap__row" key={r}>
          <span className="locmap__r">{r}</span>
          {projects.filter((p) => p.series === r).map((p) => (
            <span key={p.slug} className={p.slug === current.slug ? 'locmap__cell is-here' : 'locmap__cell'} />
          ))}
        </div>
      ))}
    </div>
  );
}
