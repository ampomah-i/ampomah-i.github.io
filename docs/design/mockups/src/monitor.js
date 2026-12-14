// Monitor figure, mockup script. In the site the polylines and the rho samples are computed at build time
// (addendum 1, section 4); the client only reveals them. Here everything is computed in the page.
const M = { T: 4, HZ: 60, HOLD_A: 1.2, HOLD_B: 1.8, C: 0.05 };
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const distA = t => 0.024 + 0.006 * Math.sin(2 * Math.PI * 0.9 * t) + 0.003 * Math.sin(2 * Math.PI * 2.3 * t + 1);
const distB = t => distA(t) + 0.06 * smooth((t - 2.2) / 0.9);
function episode(dist) { // samples at 60 Hz; rho is the true robustness of G[0,4](dist < C) on the trace so far
  const n = M.T * M.HZ, d = [], rho = []; let r = Infinity;
  for (let i = 0; i <= n; i++) { d.push(dist(i / M.HZ)); r = Math.min(r, M.C - d[i]); rho.push(r); }
  return { d, rho, cross: rho.findIndex(v => v < 0) };
}
const X = i => (i / (M.T * M.HZ) * 400).toFixed(1), YS = d => (96 - d / 0.10 * 92).toFixed(1), YR = r => (104 + (0.03 - r) * 675).toFixed(1);
function mountMonitor(el) {
  const eps = { a: episode(distA), b: episode(distB) }, q = s => el.querySelector(s);
  const sig = q(".m-sig"), pos = q(".m-rho-pos"), neg = q(".m-rho-neg"), head = q(".m-head-line"), run = q(".m-run"), verdict = q(".m-verdict"), rho = q(".m-rho");
  const LOOP = M.T + M.HOLD_A + M.T + M.HOLD_B;
  function draw(t) { // t: seconds into the loop
    const name = t < M.T + M.HOLD_A ? "a" : "b", e = eps[name], local = name === "a" ? t : t - M.T - M.HOLD_A;
    const i = Math.min(M.T * M.HZ, Math.floor(local * M.HZ)), cut = e.cross < 0 ? i : Math.min(i, e.cross);
    const pts = (arr, y, from, to) => arr.slice(from, to + 1).map((v, k) => X(from + k) + "," + y(v)).join(" ");
    sig.setAttribute("points", pts(e.d, YS, 0, i));
    pos.setAttribute("points", pts(e.rho, YR, 0, cut));
    neg.setAttribute("points", e.cross >= 0 && i >= e.cross ? pts(e.rho, YR, e.cross - 1, i) : "");
    head.setAttribute("x1", X(i)); head.setAttribute("x2", X(i)); head.style.display = local >= M.T ? "none" : "";
    run.style.opacity = local < 0.03 ? 0 : 1; // each episode fades in over 200 ms
    const r = e.rho[i], v = r < 0 ? "violated" : "satisfied", txt = "ρ = " + (r < 0 ? "−" : "+") + Math.abs(r).toFixed(3);
    if (rho.textContent !== txt) rho.textContent = txt;
    if (el.dataset.verdict !== v) { el.dataset.verdict = v; verdict.textContent = v; }
    el.dataset.rhoSign = r < 0 ? "neg" : "pos"; el.dataset.rho = r.toFixed(3); el.dataset.episode = name; el.dataset.state = local >= M.T ? "hold" : "running";
  }
  draw(LOOP - 0.001); el.dataset.state = "static"; // final frame: what reduced motion and no-script visitors see
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return { draw, LOOP };
  let t = 0, last = 0, on = false;
  const frame = now => { if (!on) return; t = (t + Math.min(0.05, (now - last) / 1000)) % LOOP; last = now; draw(t); requestAnimationFrame(frame); };
  new IntersectionObserver(([x]) => { const was = on; on = x.isIntersecting && !document.hidden; if (on && !was) { last = performance.now(); requestAnimationFrame(frame); } }, { threshold: 0.25 }).observe(el);
  return { draw, LOOP };
}
window.monitors = [...document.querySelectorAll("[data-monitor]")].map(mountMonitor);
