(() => {
  const root = document.scrollingElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  let previous = 0;
  let position = 0;
  let target = 0;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function tick(now) {
    const limit = Math.max(0, root.scrollHeight - window.innerHeight);
    target = Math.min(limit, Math.max(0, target));
    const elapsed = Math.min(42, now - previous);
    previous = now;
    position += (target - position) * (1 - Math.exp(-elapsed / 75));
    if (Math.abs(target - position) < .6) {
      frame = 0;
      window.scrollTo({ top: target, behavior: 'instant' });
      return;
    }
    window.scrollTo({ top: position, behavior: 'instant' });
    frame = requestAnimationFrame(tick);
  }

  window.addEventListener('wheel', event => {
    const discrete = event.deltaMode !== 0 ||
      (Number.isInteger(event.deltaY) && Math.abs(event.deltaY) >= 48);
    if (!mouse.matches || reduced.matches || !discrete || event.ctrlKey ||
        event.metaKey || event.shiftKey || !event.cancelable || event.deltaX) {
      stop();
      return;
    }
    for (let node = event.target; node instanceof Element && node !== root; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight &&
          ['auto', 'scroll'].includes(getComputedStyle(node).overflowY)) {
        stop();
        return;
      }
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    const start = frame ? target : window.scrollY;
    const next = Math.min(root.scrollHeight - window.innerHeight, Math.max(0, start + event.deltaY * unit));
    if (next === start) return;
    event.preventDefault();
    target = next;
    if (!frame) {
      previous = performance.now();
      position = window.scrollY;
      frame = requestAnimationFrame(tick);
    }
  }, { passive: false });

  window.addEventListener('pointerdown', stop, { passive: true });
  window.addEventListener('keydown', stop);
  window.addEventListener('resize', stop);
  reduced.addEventListener('change', stop);
})();
