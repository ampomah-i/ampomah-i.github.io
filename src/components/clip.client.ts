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
    if (!visible || document.hidden || reduced.matches) video.pause();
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
    sync();
  }, { threshold: .5 }).observe(card);
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
}

document.querySelectorAll<HTMLElement>('[data-clip]').forEach(mountClip);
