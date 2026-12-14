// Chromium halves the page frame rate while two videos play, which shows in the
// sphere's rotation, so only the topmost visible clip plays.
const visibleClips = new Set<HTMLElement>();
const syncs: (() => void)[] = [];
const cards = [...document.querySelectorAll<HTMLElement>('[data-clip]')];
const active = () => cards.find(card => visibleClips.has(card));

function mountClip(card: HTMLElement) {
  const video = card.querySelector('video')!;
  const button = card.querySelector<HTMLButtonElement>('.clip-play')!;
  const nativeControls = video.controls;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  button.hidden = false;

  function play(once: boolean) {
    video.loop = !once;
    // A rejected autoplay promise leaves the poster and manual play available.
    void video.play().catch(() => {});
  }
  function sync() {
    if (!visible || active() !== card || document.hidden || reduced.matches) video.pause();
    else play(false);
  }
  function state() {
    const playing = !video.paused && !video.ended;
    video.controls = nativeControls && playing;
    card.toggleAttribute('data-playing', playing);
    button.disabled = playing;
  }
  state();
  button.addEventListener('click', () => play(reduced.matches));
  video.addEventListener('play', state);
  video.addEventListener('pause', state);
  video.addEventListener('ended', state);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .5;
    if (visible) visibleClips.add(card); else visibleClips.delete(card);
    syncs.forEach(run => run());
  }, { threshold: .5 }).observe(card);
  syncs.push(sync);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
}

cards.forEach(mountClip);
