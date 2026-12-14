// Behaviour ported from docs/design/mockups/src/sphere.js, using the shared
// projection and box rule. Layout and orientation are supplied by the build.
import { project, restingLabels, type Rect } from '../lib/sphere';
import { depth, dust, projectedNodes, restPitch, silhouette, type SphereData } from '../lib/sphere-view';

function mount(svg: SVGSVGElement, data: SphereData) {
  const controller = new AbortController();
  const signal = controller.signal;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hosts = data.nodes.map(n => svg.querySelector<SVGGElement>(`.s-node[data-id="${n.id}"]`)!.parentElement as unknown as SVGElement);
  const groups = hosts.map(h => h.querySelector<SVGGElement>('.s-node')!);
  const dots = groups.map(g => g.querySelector('.s-dot')!);
  const rings = groups.map(g => g.querySelector('.s-ring'));
  const labels = [...svg.querySelectorAll<SVGTextElement>('.s-label')];
  const edges = [...svg.querySelectorAll('.s-link')];
  const grains = [...svg.querySelectorAll('.s-dust circle')];
  const ball = svg.querySelector('.s-ball')!;
  const rows = [...document.querySelectorAll<HTMLElement>('.scroll [data-node]')];
  const adjacency = data.nodes.map((n, i) => new Set([n.id, ...data.links.flatMap(([a, b]) => a === i ? [data.nodes[b].id] : b === i ? [data.nodes[a].id] : [])]));
  let yaw = data.ry0, pitch = restPitch, focused: number | null = null;
  let focusOwner: EventTarget | null = null;
  let target: { yaw: number; pitch: number } | null = null;
  let shown = new Set<string>(), widths = data.nodes.map(n => n.title.length * 7.1);
  const labelChanged = new Map<string, number>();
  let view = { cx: 240, cy: 240, r: 200 }, w = 480, h = 480, exclude: Rect[] = [];
  let keyboard = false, dragging = false, suppressClick = false;
  let lastMouseMove = -Infinity;
  let mousePosition: { x: number; y: number } | null = null;
  let pointer: { id: number; x: number; y: number; type: string } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frameId = 0, last = 0;
  let fadeTimer: ReturnType<typeof setTimeout> | undefined;
  const set = (el: Element, attrs: Record<string, number>) => {
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  };

  function paint(now = performance.now()) {
    const points = projectedNodes(data.nodes, yaw, pitch, view);
    const lit = focused === null ? undefined : adjacency[focused];
    const isLit = (i: number) => lit?.has(data.nodes[i].id) ?? false;
    dust.forEach((p, i) => {
      const q = project(p, yaw, pitch, view);
      set(grains[i], { cx: q.x, cy: q.y, r: 0.55 + 0.75 * depth(q.z), opacity: (lit ? 0.5 : 1) * (0.1 + 0.5 * depth(q.z)) });
    });
    data.links.forEach(([a, b], i) => {
      const on = a === focused || b === focused;
      set(edges[i], { x1: points[a].x, y1: points[a].y, x2: points[b].x, y2: points[b].y,
        opacity: lit ? (on ? 1 : 0.08) : 0.1 + 0.9 * depth((points[a].z + points[b].z) / 2) });
      edges[i].classList.toggle('is-lit', on);
    });
    points.forEach((p, i) => {
      groups[i].setAttribute('transform', `translate(${p.x},${p.y})`);
      set(groups[i], { opacity: lit ? (isLit(i) ? 1 : 0.12) : 0.16 + 0.84 * depth(p.z), 'data-depth': p.z });
      set(dots[i], { r: p.r });
      if (rings[i]) set(rings[i]!, { r: p.r + 3.5 });
      groups[i].classList.toggle('is-lit', isLit(i));
    });
    // Keep keyboard order stable throughout a keyboard session. Pointer use
    // restores depth order once no node is focused and no drag is in flight.
    if (!keyboard && focused === null && !dragging) {
      const layer = hosts[0]?.parentElement;
      if (layer) {
        let cursor = layer.firstElementChild;
        // Moving every host each frame invalidates style across the SVG.
        // Only move hosts whose depth order actually crossed.
        for (const { i } of points.map((p, i) => ({ z: p.z, i })).sort((a, b) => a.z - b.z)) {
          const host = hosts[i];
          if (host === cursor) cursor = cursor.nextElementSibling;
          else layer.insertBefore(host, cursor);
        }
      }
    }
    const dwell = focused === null && !dragging && !reduced.matches;
    const keep = new Set(data.nodes.filter(n => shown.has(n.id) && now - (labelChanged.get(n.id) ?? -Infinity) < 1000).map(n => n.id));
    // Keep a 1 ms margin at the two-second boundary for browser clock precision.
    const hidden = new Set(data.nodes.filter(n => !shown.has(n.id) && now - (labelChanged.get(n.id) ?? -Infinity) < 2001).map(n => n.id));
    const yawError = target ? Math.abs(Math.atan2(Math.sin(target.yaw - yaw), Math.cos(target.yaw - yaw))) : 0;
    const labelOptions = {
      view: { w, h }, limb: { ...view, r: view.r * silhouette }, exclude, shown,
      keep: dwell ? keep : undefined, hidden: dwell ? hidden : undefined,
      // The turn follows the shorter arc monotonically. Admit its label once
      // it reaches the front, then admit neighbours when the turn settles.
      focus: focused === null ? undefined : { id: data.nodes[focused].id, lit: yawError >= 0.6 ? new Set<string>() : yawError >= 0.05 ? new Set([data.nodes[focused].id]) : lit! },
    };
    const placed = restingLabels(points.map((p, i) => ({ ...p, width: widths[i] })), labelOptions);
    // Admit a new idle label only when the known idle trajectory has room
    // through its dwell. Otherwise a brief gap can force an early hide to
    // preserve the label-box and front-dot collision rules.
    if (dwell) {
      const entering = [...placed.keys()].filter(id => !shown.has(id));
      if (entering.length) {
        const futureOptions = { ...labelOptions, shown: new Set(placed.keys()), keep: new Set([...keep, ...entering]) };
        for (const seconds of [0.25, 0.5, 0.75, 1]) {
          const futurePitch = restPitch + (pitch - restPitch) * Math.exp(-1.5 * seconds);
          const future = restingLabels(projectedNodes(data.nodes, yaw + 0.105 * seconds, futurePitch, view)
            .map((p, i) => ({ ...p, width: widths[i] })), futureOptions);
          for (const id of entering) if (!future.has(id)) {
            placed.delete(id);
            labelChanged.set(id, now);
          }
        }
      }
    }
    points.forEach((p, i) => {
      const anchor = placed.get(p.id);
      if (Boolean(anchor) !== shown.has(p.id)) labelChanged.set(p.id, now);
      if (anchor) set(labels[i], anchor);
      labels[i].classList.toggle('show', Boolean(anchor));
      labels[i].classList.toggle('is-lit', isLit(i));
    });
    shown = new Set(placed.keys());
    set(svg, { 'data-yaw': yaw, 'data-pitch': pitch });
  }

  function size() {
    const box = svg.getBoundingClientRect();
    w = box.width; h = box.height;
    if (!w || !h) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    if (innerWidth >= 1024) {
      const intro = document.querySelector('#intro')!.getBoundingClientRect();
      const captionElement = document.querySelector('#figcap')!;
      const caption = captionElement.getBoundingClientRect();
      const hasCaption = getComputedStyle(captionElement).display !== 'none';
      const top = intro.bottom - box.top + 20, bottom = hasCaption ? caption.top - box.top - 16 : h - 16;
      view = { cx: w / 2, cy: (top + bottom) / 2, r: Math.min((bottom - top) / 2 / silhouette - 10, (w - 56) / 2 / silhouette) };
      exclude = (hasCaption ? [intro, caption] : [intro]).map(r => ({ x0: r.left - box.left - 8, x1: r.right - box.left + 8, y0: r.top - box.top - 8, y1: r.bottom - box.top + 8 }));
    } else {
      view = { cx: w / 2, cy: h / 2, r: Math.min(w, h) / 2 / silhouette - 22 };
      exclude = [];
    }
    set(ball, { cx: view.cx, cy: view.cy, r: view.r * silhouette });
    widths = labels.map(label => label.getComputedTextLength());
    paint();
  }

  function focus(i: number | null, turn = false, owner: EventTarget | null = null) {
    if (i !== focused) {
      svg.classList.add('focus-fade');
      clearTimeout(fadeTimer);
      // Allow one frame for the 180 ms CSS transition to start. Idle depth
      // changes must not continually restart hundreds of opacity transitions.
      fadeTimer = setTimeout(() => svg.classList.remove('focus-fade'), 200);
    }
    focused = i; focusOwner = owner; target = null;
    labelChanged.clear();
    if (i !== null && turn && !reduced.matches) {
      const [x, y, z] = data.nodes[i].position;
      target = { yaw: Math.atan2(-x, z), pitch: Math.max(-0.6, Math.min(0.6, 0.7 * Math.atan2(y, Math.hypot(x, z)))) };
    }
    svg.dispatchEvent(new CustomEvent('spherefocus', { bubbles: true, detail: i === null ? null : data.nodes[i].id }));
    paint();
  }
  svg.addEventListener('spherefocus', ((event: CustomEvent<string | null>) => {
    const i = data.nodes.findIndex(n => n.id === event.detail);
    rows.forEach(row => row.classList.toggle('is-lit', i >= 0 && adjacency[i].has(row.dataset.node!)));
  }) as EventListener, { signal });
  groups.forEach((group, i) => {
    group.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse' && !pointer && !keyboard && performance.now() - lastMouseMove < 100) focus(i, false, group);
    }, { signal });
    group.addEventListener('pointerleave', () => { if (focusOwner === group) focus(null); }, { signal });
    if (data.nodes[i].href) {
      hosts[i].addEventListener('focus', () => { if (hosts[i].matches(':focus-visible')) focus(i, true, hosts[i]); }, { signal });
      hosts[i].addEventListener('blur', () => { if (focusOwner === hosts[i]) focus(null); }, { signal });
    }
  });
  rows.forEach(row => {
    const i = data.nodes.findIndex(n => n.id === row.dataset.node);
    if (i < 0) return;
    row.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      timer = setTimeout(() => focus(i, true, row), 120);
    }, { signal });
    row.addEventListener('pointerleave', () => { clearTimeout(timer); if (focusOwner === row) focus(null); }, { signal });
    row.addEventListener('focusin', e => {
      if (!(e.target instanceof Element) || !e.target.matches(':focus-visible')) return;
      clearTimeout(timer); focus(i, true, row);
    }, { signal });
    row.addEventListener('focusout', e => {
      if (!row.contains(e.relatedTarget as Node | null) && focusOwner === row) focus(null);
    }, { signal });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || keyboard) return;
    keyboard = true;
    // Before native Tab traversal, restore the build's file order.
    const active = document.activeElement;
    hosts.forEach(host => host.parentElement!.append(host));
    if (active instanceof SVGElement && svg.contains(active)) active.focus({ preventScroll: true });
  }, { signal });
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const moved = !mousePosition || e.clientX !== mousePosition.x || e.clientY !== mousePosition.y;
    mousePosition = { x: e.clientX, y: e.clientY };
    if (!moved) return;
    lastMouseMove = performance.now();
    keyboard = false;
    // Turning the sphere can fire pointerenter under a stationary mouse.
    // Only actual mouse movement transfers ownership from the keyboard.
    const group = e.target instanceof Element ? e.target.closest('.s-node') : null;
    if (!pointer && group && svg.contains(group) && focusOwner !== group) {
      const i = groups.indexOf(group as SVGGElement);
      if (i >= 0) focus(i, false, group);
    }
  }, { signal });
  document.addEventListener('pointerdown', () => { keyboard = false; }, { signal });
  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType };
    suppressClick = false;
  }, { signal });
  window.addEventListener('pointermove', e => {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    if (!dragging) {
      if (Math.hypot(dx, dy) < 6) return;
      if (pointer.type !== 'mouse' && Math.abs(dy) >= Math.abs(dx)) return;
      dragging = true; suppressClick = true; focus(null);
      svg.classList.add('dragging'); svg.setPointerCapture(e.pointerId);
      pointer.x = e.clientX; pointer.y = e.clientY;
      return;
    }
    yaw += dx * 0.006;
    if (pointer.type === 'mouse') pitch = Math.max(-1, Math.min(1, pitch - dy * 0.006));
    pointer.x = e.clientX; pointer.y = e.clientY;
    paint();
  }, { signal });
  function release() {
    if (pointer && svg.hasPointerCapture(pointer.id)) svg.releasePointerCapture(pointer.id);
    pointer = null; dragging = false; svg.classList.remove('dragging');
  }
  window.addEventListener('pointerup', release, { signal });
  window.addEventListener('pointercancel', release, { signal });
  svg.addEventListener('lostpointercapture', e => {
    // Child touch capture transfers to the SVG when a horizontal drag starts.
    if (e.target === svg) release();
  }, { signal });
  svg.addEventListener('click', e => { if (suppressClick && e.detail > 0) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, signal });

  function frame(now: number) {
    frameId = 0;
    const dt = last ? Math.max(0, Math.min(50, now - last)) / 1000 : 0; last = now;
    if (target && !dragging) {
      const delta = Math.atan2(Math.sin(target.yaw - yaw), Math.cos(target.yaw - yaw));
      const a = 1 - Math.exp(-5 * dt);
      yaw += delta * a; pitch += (target.pitch - pitch) * a;
      if (Math.abs(delta) < 0.0001 && Math.abs(target.pitch - pitch) < 0.0001) target = null;
      paint(now);
    } else if (!dragging && focused === null) {
      yaw += 0.105 * dt;
      pitch += (restPitch - pitch) * (1 - Math.exp(-1.5 * dt));
      paint(now);
    }
    schedule();
  }
  function schedule() {
    if (!frameId && !document.hidden && !reduced.matches) frameId = requestAnimationFrame(frame);
  }
  function motionChange() {
    cancelAnimationFrame(frameId); frameId = 0; last = 0;
    if (reduced.matches) target = null;
    schedule();
  }
  reduced.addEventListener('change', motionChange, { signal });
  document.addEventListener('visibilitychange', motionChange, { signal });
  window.addEventListener('blur', release, { signal });
  window.addEventListener('resize', size, { signal });
  const observer = new ResizeObserver(size);
  observer.observe(svg); observer.observe(document.querySelector('#intro')!); observer.observe(document.querySelector('#figcap')!);
  svg.dataset.mounted = 'true';
  size();
  void document.fonts.ready.then(() => { if (!signal.aborted) size(); });
  schedule();
  return () => {
    clearTimeout(timer); cancelAnimationFrame(frameId); observer.disconnect(); release();
    focus(null); clearTimeout(fadeTimer); svg.classList.remove('focus-fade');
    controller.abort(); delete svg.dataset.mounted;
  };
}

const svg = document.querySelector<SVGSVGElement>('.sphere');
if (svg) {
  const data: SphereData = JSON.parse(document.querySelector('[data-sphere-data]')!.textContent!);
  const displayed = matchMedia('(min-width: 768px)');
  let dispose: (() => void) | undefined;
  function update() {
    if (displayed.matches && !dispose) dispose = mount(svg!, data);
    else if (!displayed.matches && dispose) { dispose(); dispose = undefined; }
  }
  displayed.addEventListener('change', update);
  update();
}
