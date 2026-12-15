// Letter roll: the label rolls up and an identical copy rolls in. Used for every nav link.
export function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}
