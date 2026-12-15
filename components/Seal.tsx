// A two-tone guilloche seal: two rosettes printed in different inks that turn against each
// other at rest (moiré). Drawn by motion/rosette.ts; purely decorative.
export function Seal({ className, seed = 0, tone = 'day' }: { className: string; seed?: number; tone?: 'day' | 'uv' }) {
  return (
    <div className={className} aria-hidden="true">
      <canvas data-rosette data-seed={seed} data-spin="1" className={tone === 'uv' ? 'rosette glow-3' : 'rosette'} />
      <canvas data-rosette data-seed={seed + 1.7} data-weight="0.55" data-spin="-1" className={tone === 'uv' ? 'rosette glow' : 'rosette rosette--2'} />
    </div>
  );
}
