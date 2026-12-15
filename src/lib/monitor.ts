// Signal, STL running minimum and plot geometry from design addendum 1 §4.
// Shared by Astro's static render and the browser; no DOM or dependencies.
export const distA = (t: number) => 0.024 + 0.006 * Math.sin(2 * Math.PI * 0.9 * t)
  + 0.003 * Math.sin(2 * Math.PI * 2.3 * t + 1);
export function distB(t: number) {
  const u = Math.max(0, Math.min(1, (t - 2.2) / 0.9));
  return distA(t) + 0.06 * u * u * (3 - 2 * u);
}
export function sampleEpisode(signal: (t: number) => number) {
  const dist = Array.from({ length: 241 }, (_, i) => signal(i / 60));
  let minimum = Infinity;
  const rho = dist.map(d => minimum = Math.min(minimum, 0.05 - d));
  return { dist, rho, cross: rho.findIndex(r => r < 0) };
}
export const episodes = { a: sampleEpisode(distA), b: sampleEpisode(distB) };
export type Episode = keyof typeof episodes;
export function frameAt(seconds: number): { episode: Episode; state: 'running' | 'hold'; index: number } {
  const t = seconds % 11;
  const episode = t < 5.2 ? 'a' : 'b';
  const hold = episode === 'a' ? t >= 4 : t >= 9.2;
  // Decimal phase boundaries such as 7.75 - 5.2 can fall below a sample
  // by floating-point roundoff. The epsilon is less than a nanosecond.
  const index = hold ? 240 : Math.floor(((episode === 'a' ? t : t - 5.2) + 1e-10) * 60);
  return { episode, state: hold ? 'hold' : 'running', index };
}
const x = (i: number) => (100 * i / 60).toFixed(1);
const plot = (values: number[], y: (v: number) => number) => values.map((v, i) => `${x(i)},${y(v).toFixed(1)}`);
const paths = Object.fromEntries(Object.entries(episodes).map(([name, e]) => [name, {
  signal: plot(e.dist, d => 96 - 920 * d), robustness: plot(e.rho, r => 104 + 675 * (0.03 - r)),
}])) as Record<Episode, { signal: string[]; robustness: string[] }>;
export function monitorFrame(name: Episode, index: number) {
  const e = episodes[name], p = paths[name], r = e.rho[index];
  const cut = e.cross < 0 ? index : Math.min(index, e.cross);
  return {
    signal: p.signal.slice(0, index + 1).join(' '),
    positive: p.robustness.slice(0, cut + 1).join(' '),
    negative: e.cross >= 0 && index >= e.cross ? p.robustness.slice(e.cross - 1, index + 1).join(' ') : '',
    x: x(index), rho: r.toFixed(3), sign: r < 0 ? 'neg' : 'pos',
    verdict: r <= 0 ? 'violated' : index === e.rho.length - 1 ? 'satisfied' : 'pending',
    readout: `ρ = ${r < 0 ? '−' : '+'}${Math.abs(r).toFixed(3)}`,
  };
}
