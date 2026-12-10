(() => {
  const sequence = document.querySelector('.sequence');
  const view = sequence.querySelector('.viewport');
  const work = sequence.querySelector('.work');
  const hero = sequence.querySelector('.hero');
  const lines = [...work.querySelectorAll('.work-line')];
  const count = work.querySelector('.follower-count');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  const columns = 72;
  const rows = 40;
  const order = Array.from({ length: rows }, (_, y) => Array.from({ length: columns }, (_, x) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return .57 * (1 - y / (rows - 1)) + .15 * x / (columns - 1) + .28 * (n - Math.floor(n));
  }));
  let requested = false;
  let previousMask = -1;

  function pixelMask(value) {
    if (value === previousMask) return;
    previousMask = value;
    if (value === 0 || value === 1) {
      hero.style.removeProperty('--pixel-mask');
      return;
    }
    const runs = [];
    order.forEach((row, y) => {
      let start = -1;
      for (let x = 0; x <= columns; x++) {
        if (row[x] > value) {
          if (start < 0) start = x;
        } else if (start >= 0) {
          runs.push(`M${start} ${y}h${x - start}v1H${start}z`);
          start = -1;
        }
      }
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${columns} ${rows}" preserveAspectRatio="none" shape-rendering="crispEdges"><path fill="white" d="${runs.join('')}"/></svg>`;
    hero.style.setProperty('--pixel-mask', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }

  function draw() {
    requested = false;
    const distance = sequence.offsetHeight - view.offsetHeight;
    const progress = distance > 0
      ? clamp(-sequence.getBoundingClientRect().top / distance)
      : 0;
    const opening = clamp(progress / .23);
    const pixels = motion.matches ? Number(opening > 0) : Math.round(ease(opening) * 200) / 200;
    pixelMask(pixels);
    hero.classList.toggle('is-covered', pixels === 1);
    hero.inert = pixels >= .6;
    work.inert = pixels < .6;
    view.classList.toggle('on-light', pixels >= .55);
    lines.forEach((line, index) => {
      const start = .25 + index * .15;
      const sweep = motion.matches ? Number(pixels > 0) : clamp((progress - start) / .125);
      const reveal = motion.matches ? sweep : ease(clamp((progress - start - .102) / .132));
      const hasLeadWord = index < 2;
      const leadShare = .21;
      const lead = hasLeadWord ? clamp(sweep / leadShare) : 0;
      const rest = hasLeadWord ? clamp((sweep - leadShare) / (1 - leadShare)) : sweep;
      line.style.setProperty('--fill', (-16 + 116 * rest) + '%');
      line.style.setProperty('--reveal', rest.toFixed(3));
      line.style.setProperty('--lead-ink', (lead * 100).toFixed(2) + '%');
      line.style.setProperty('--asset', reveal.toFixed(3));
      if (index === lines.length - 1) {
        const label = reveal > 0 ? (26.7 * reveal).toFixed(1) + 'k' : '0';
        if (count.textContent !== label) count.textContent = label;
      }
    });
  }

  function schedule() {
    if (requested) return;
    requested = true;
    requestAnimationFrame(draw);
  }

  function resize() {
    sequence.style.setProperty('--travel', Math.round(Math.max(view.offsetHeight, window.innerHeight) * 1.55) + 'px');
    schedule();
  }

  new ResizeObserver(resize).observe(view);
  window.addEventListener('scroll', schedule, { passive: true });
  motion.addEventListener('change', schedule);
  resize();
})();
