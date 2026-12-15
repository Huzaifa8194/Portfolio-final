import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="void" data-uv-zone>
      <div className="void__day">
        <p className="mono red">No serial</p>
        <h1 className="void__title display" data-split="chars" data-intro>Counterfeit</h1>
        <p data-reveal="fade" data-intro data-delay="0.4">
          Every real page on this site carries a serial number in its corner. This one has none, so it is not one of mine.
        </p>
        <Link href="/" className="btn flood" data-label="Index" data-reveal="fade" data-intro data-delay="0.5">
          Back to the index <span className="arrow" aria-hidden="true">→</span>
        </Link>
        <div className="hero__home" data-torch-home aria-hidden="true" />
      </div>
      <div className="uv" data-uv-layer aria-hidden="true">
        <span className="uv__kufi glow">VOID</span>
      </div>
    </section>
  );
}
