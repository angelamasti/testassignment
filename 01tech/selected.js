(() => {
  const section = document.querySelector('.selected-work');
  const stage = section.querySelector('.selected-visual');
  const prior = document.querySelector('.steps');
  const audience = document.querySelector('.audience-overlay');
  const contact = document.querySelector('.contact');
  const image = stage.querySelector('.gallery-image');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const buttons = [...stage.querySelectorAll('.case-button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:600px)');
  const photos = ['mila', 'lana', 'kai'].map(name => {
    const photo = new Image();
    photo.src = 'assets/gallery-' + name + '.webp';
    return photo;
  });
  const dwell = 6400;
  const duration = 760;
  const clamp = n => Math.min(1, Math.max(0, n));
  const ease = n => n * n * (3 - 2 * n);
  const position = index => mobile.matches ? [61, 58, 60][index] : 50;
  let active = 0;
  let displayed = 0;
  let requested = null;
  let begin = 0;
  let elapsed = 0;
  let previousTime = 0;
  let frame = 0;
  let visible = false;

  function show(index) {
    displayed = index;
    image.src = photos[index].src;
    image.style.setProperty('--photo-x', position(index) + '%');
    canvas.hidden = true;
  }

  function select(index, now) {
    requested = null;
    elapsed = 0;
    begin = now;
    active = index;
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === index));
      button.style.setProperty('--case-progress', '0%');
    });
    if (reduced.matches || displayed === active) show(active);
  }

  function pixels(photo, progress) {
    if (!photo.complete || !photo.naturalWidth) return;
    canvas.hidden = false;
    const w = canvas.width, h = canvas.height;
    const ratio = Math.min(photo.naturalWidth / w, photo.naturalHeight / h);
    const cropW = w * ratio, cropH = h * ratio;
    const offsetX = (photo.naturalWidth - cropW) * position(active) / 100;
    const offsetY = (photo.naturalHeight - cropH) / 2;
    const size = Math.round(Math.max(8, w / 78));
    ctx.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        const hash = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
        const random = hash - Math.floor(hash);
        const threshold = ((1 - y / h) * .63 + x / w * .17 + random * .20);
        const age = progress - threshold;
        if (age <= 0) continue;
        const tileW = Math.min(size, w - x);
        const tileH = Math.min(size, h - y);
        ctx.drawImage(photo, offsetX + x * ratio, offsetY + y * ratio, tileW * ratio, tileH * ratio, x, y, tileW, tileH);
        if (age < .10) {
          ctx.globalAlpha = (1 - age / .10) * .34;
          ctx.fillStyle = random < .35 ? '#ff8b38' : random < .7 ? '#3994fb' : '#f4f4ff';
          ctx.fillRect(x, y, tileW, tileH);
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  function exitPrior(h) {
    const previousBottom = prior.getBoundingClientRect().bottom;
    const enter = ease(clamp((h - previousBottom) / (h * .24)));
    const scale = section.clientWidth / (mobile.matches ? 360 : 1440);
    const inset = 20 * scale * enter;
    prior.classList.toggle('selected-exit', enter > 0);
    prior.style.setProperty('--selected-inset', inset + 'px');
    prior.style.setProperty('--selected-round', 60 * scale * enter + 'px');
    audience.style.setProperty('--selected-exit-y', Math.min(0, previousBottom - h) + 'px');
    audience.style.setProperty('--selected-exit-scale', 1 - inset * 2 / section.clientWidth);
    audience.style.setProperty('--selected-exit-opacity', previousBottom < 0 ? 0 : 1);
    section.classList.toggle('active', previousBottom < h * .65);
    const bounds = section.getBoundingClientRect();
    const contactTop = contact.getBoundingClientRect().top;
    const arcProgress = clamp((h - contactTop) / h);
    const drift = reduced.matches ? 0 : -Math.min(42, h * .055) * ease(arcProgress);
    stage.style.setProperty('--gallery-drift', drift.toFixed(2) + 'px');
    visible = previousBottom <= 0 && bounds.bottom > h * .35 &&
      contactTop >= h && !document.hidden;
  }

  function draw(now) {
    frame = 0;
    const delta = previousTime ? Math.min(50, now - previousTime) : 0;
    previousTime = now;
    exitPrior(stage.clientHeight);
    if (requested !== null) select(requested, now);
    if (visible && !reduced.matches) {
      elapsed += delta;
      if (elapsed >= dwell) select((active + 1) % photos.length, now);
    }
    const progress = reduced.matches ? 1 : clamp((now - begin) / duration);
    if (displayed !== active && photos[active].complete && photos[active].naturalWidth) {
      if (progress === 1) show(active);
      else pixels(photos[active], ease(progress));
    }
    buttons[active].style.setProperty('--case-progress', (reduced.matches ? 100 : clamp(elapsed / dwell) * 100) + '%');
    if ((visible && !reduced.matches) || (displayed !== active && progress < 1)) schedule();
    else previousTime = 0;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const density = Math.min(devicePixelRatio, 1.4);
    canvas.width = Math.max(1, Math.round(stage.clientWidth * density));
    canvas.height = Math.max(1, Math.round(stage.clientHeight * density));
    image.style.setProperty('--photo-x', position(displayed) + '%');
    schedule();
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => {
    if (displayed !== active && !canvas.hidden) show(active);
    requested = index;
    schedule();
  }));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  photos.forEach(photo => photo.decode().then(schedule, schedule));
  resize();
})();
