// Guilloche rosettes, drawn the way banknote engravers lay them out: bands of phase-shifted
// waves that interlace into a lattice. Drawn once per canvas; idle motion is two layers turning
// against each other (the moiré is the security feature).

type Opts = { color: string; progress?: number; seed?: number; weight?: number };

const TAU = Math.PI * 2;

function band(ctx: CanvasRenderingContext2D, R: number, f: (th: number, k: number) => number, curves: number, steps: number, tMax: number) {
  for (let k = 0; k < curves; k++) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const th = (i / steps) * tMax;
      const r = R * f(th, k);
      const x = Math.cos(th) * r;
      const y = Math.sin(th) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export function drawRosette(canvas: HTMLCanvasElement, opts: Opts) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const size = canvas.clientWidth;
  if (!size) return;
  const px = Math.round(size * dpr);
  if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const p = opts.progress ?? 1;
  const s = opts.seed ?? 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, px, px);
  ctx.translate(px / 2, px / 2);
  ctx.strokeStyle = opts.color;
  ctx.lineWidth = (opts.weight ?? 0.7) * dpr;
  ctx.lineJoin = 'round';
  const R = px / 2 - 2 * dpr;
  const steps = 720;
  const tMax = TAU * p;
  const n = Math.max(1, Math.round(steps * p));
  // Outer lattice band
  band(ctx, R, (th, k) => 0.83 + 0.085 * Math.sin(24 * th + (k / 22) * TAU + s), 22, n, tMax);
  // Middle band, modulated so it breathes in three lobes
  band(ctx, R, (th, k) => 0.58 + 0.1 * Math.sin(15 * th + (k / 18) * TAU) * (0.65 + 0.35 * Math.cos(3 * th + s)), 18, n, tMax);
  // Inner rosette petals
  band(ctx, R, (th, k) => 0.08 + 0.3 * Math.abs(Math.sin(6 * th + k * 0.045 + s)), 16, n, tMax);
  // Keyline rings
  if (p > 0.98) {
    for (const rr of [0.995, 0.715, 0.455]) { ctx.beginPath(); ctx.arc(0, 0, R * rr, 0, TAU); ctx.stroke(); }
  }
}

/** Draw every [data-rosette] canvas inside root, with its color from CSS. */
export function drawAll(root: ParentNode = document) {
  root.querySelectorAll<HTMLCanvasElement>('canvas[data-rosette]').forEach((c) => {
    const color = getComputedStyle(c).color;
    drawRosette(c, { color, seed: parseFloat(c.dataset.seed || '0'), weight: parseFloat(c.dataset.weight || '0.7') });
  });
}
