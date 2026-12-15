/** One arrow, drawn, in the same 1.5px stroke as the plan's linework. */
export function Arrow({ dir = 'right', className = 'arrow' }: { dir?: 'right' | 'up-right' | 'left'; className?: string }) {
  const rot = dir === 'up-right' ? -45 : dir === 'left' ? 180 : 0;
  return (
    <svg className={className} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" style={{ rotate: `${rot}deg` }}>
      <path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
    </svg>
  );
}
