import Link from 'next/link';
import { Arrow } from '@/components/Arrow';

export default function NotFound() {
  return (
    <section className="void wrap">
      <div className="void__plot" aria-hidden="true">
        <span className="void__lines" />
      </div>
      <div className="void__copy">
        <h1 className="void__title display" data-split="chars" data-intro>Unplotted</h1>
        <p data-reveal="fade" data-intro data-delay="0.3">
          This address is not on the plan. Every page here has a plot code in its corner; this one falls between the sectors.
        </p>
        <Link href="/" className="pill" data-label="Plan" data-reveal="fade" data-intro data-delay="0.4">
          <span className="pill__fill" aria-hidden="true" />
          <span className="pill__text">Back to the plan</span>
          <Arrow />
        </Link>
      </div>
    </section>
  );
}
