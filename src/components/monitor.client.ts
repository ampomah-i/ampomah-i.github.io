import { frameAt, monitorFrame } from '../lib/monitor';
import type { Episode } from '../lib/monitor';

function mountMonitor(el: HTMLElement) {
  const q = <T extends Element>(selector: string) => el.querySelector<T>(selector)!;
  const signal = q('.m-sig'), positive = q('.m-rho-pos'), negative = q('.m-rho-neg');
  const head = q<SVGLineElement>('.m-head-line'), run = q<SVGGElement>('.m-run');
  const verdict = q('.m-verdict'), rho = q('.m-rho');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed = 0, last = 0, raf = 0, visible = false;
  let previousEpisode: Episode | undefined;
  function draw(episode: Episode, index: number, state: 'static' | 'running' | 'hold') {
    const f = monitorFrame(episode, index);
    signal.setAttribute('points', f.signal); positive.setAttribute('points', f.positive); negative.setAttribute('points', f.negative);
    head.setAttribute('x1', f.x); head.setAttribute('x2', f.x); head.style.display = state === 'running' ? '' : 'none';
    const entering = state !== 'static' && episode !== previousEpisode;
    run.style.transition = entering || state === 'static' ? 'none' : '';
    run.style.opacity = entering ? '0' : '1';
    previousEpisode = episode;
    verdict.textContent = f.verdict; rho.textContent = f.readout;
    Object.assign(el.dataset, { verdict: f.verdict, rhoSign: f.sign, rho: f.rho, episode, state });
  }
  function tick(now: number) {
    elapsed = (elapsed + (last ? Math.max(0, Math.min(0.05, (now - last) / 1000)) : 0)) % 11;
    last = now;
    const f = frameAt(elapsed);
    draw(f.episode, f.index, f.state);
    raf = requestAnimationFrame(tick);
  }
  function sync() {
    const active = visible && !document.hidden && !motion.matches;
    if (!active && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (motion.matches) {
      elapsed = 0; draw('b', 240, 'static'); previousEpisode = undefined;
    } else if (active && !raf) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  draw('b', 240, 'static'); previousEpisode = undefined;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
    sync();
  }, { threshold: 0.25 }).observe(el);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
}

document.querySelectorAll<HTMLElement>('[data-monitor]').forEach(mountMonitor);
