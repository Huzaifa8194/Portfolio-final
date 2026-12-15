// "On this page": the stops of a scene, always in view. Plain anchors without the city;
// with it, motion/setup.ts turns each into a jump along the camera's track and marks the current one.
export type RailItem = { id: string; label: string };

export function Rail({ items, label = 'On this page' }: { items: RailItem[]; label?: string }) {
  return (
    <nav className="rail" aria-label={label} data-rail>
      <ol>
        {items.map((it, i) => (
          <li key={it.id}>
            <a href={`#${it.id}`} data-go={it.id}>
              <span className="rail__n" aria-hidden="true">{i + 1}</span>
              <span className="rail__label">{it.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
