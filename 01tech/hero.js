const scene = document.querySelector('.hero');
const viewport = document.querySelector('.viewport');
const canvas = document.querySelector('.animation');
const ctx = canvas.getContext('2d');
const portrait = document.querySelector('.talent-image');
const video = document.querySelector('video');
const loader = document.querySelector('.loader');
const role = document.querySelector('.role');
const selectors = [...document.querySelectorAll('[data-talent]')];
const foreground = document.querySelector('.effects-front');
const background = document.querySelector('.effects-back');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 600px)');
const hover = matchMedia('(hover: hover) and (pointer: fine)');
const samples = document.createElement('canvas');
const sampler = samples.getContext('2d', { willReadFrequently: true });
const colored = document.createElement('canvas');
const paint = colored.getContext('2d');
const interval = 6400;
const asset = name => 'assets/' + name;
const artworks = ['model.png', 'musician.png', 'blogger.png'].map(name => {
  const img = new Image();
  img.src = asset(name);
  return img;
});
const poster = new Image();
poster.src = asset('intro.jpg');
const cleanBackground = new Image();
cleanBackground.src = 'bg.png';
let backgroundSamples;

const scenes = [
  { role: 'a model', back: ['photos'], front: ['product'] },
  { role: 'a musician', back: ['player'], front: ['artist'] },
  { role: 'a bloger', back: ['profile', 'activity'], front: ['social'] }
];
function bubble(name) {
  return `<div class="widget ${name}"><img src="${asset('ui-' + name + '.png')}" alt=""></div>`;
}
for (const name of scenes.flatMap(({ back, front }) => [...back, ...front])) {
  const img = new Image();
  img.src = asset('ui-' + name + '.png');
}

let current = 0;
let readyAt = 0;
let switchAt = 0;
let queued = null;
let frameWidth = 0;
let frameHeight = 0;
const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const ease = x => x * x * (3 - 2 * x);
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const animationFrame = () => new Promise(requestAnimationFrame);

function fit() {
  const scale = viewport.clientWidth / (mobile.matches ? 360 : 1440);
  document.documentElement.style.setProperty('--scale', scale);
  document.documentElement.style.setProperty('--stage-height', viewport.clientHeight / scale + 'px');
  frameWidth = canvas.clientWidth;
  frameHeight = canvas.clientHeight;
  const density = Math.min(1.5, Math.max(1, scale * devicePixelRatio));
  canvas.width = Math.round(frameWidth * density);
  canvas.height = Math.round(frameHeight * density);
  colored.width = frameWidth;
  colored.height = frameHeight;
  ctx.setTransform(canvas.width / frameWidth, 0, 0, canvas.height / frameHeight, 0, 0);
}
new ResizeObserver(fit).observe(viewport);
mobile.addEventListener('change', fit);

function noise(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function dots(source, transparent, opacity = 1) {
  const step = mobile.matches ? 4 : 5;
  const cols = Math.ceil(frameWidth / step);
  const rows = Math.ceil(frameHeight / step);
  if (samples.width !== cols || samples.height !== rows) {
    samples.width = cols;
    samples.height = rows;
    backgroundSamples = undefined;
  }
  if (!transparent && !backgroundSamples && cleanBackground.naturalWidth) {
    sampler.drawImage(cleanBackground, 0, 0, cols, rows);
    backgroundSamples = sampler.getImageData(0, 0, cols, rows).data;
  }
  sampler.clearRect(0, 0, cols, rows);
  sampler.drawImage(source, 0, 0, cols, rows);
  const values = sampler.getImageData(0, 0, cols, rows).data;
  ctx.fillStyle = '#e8eefb';
  ctx.strokeStyle = '#edf2ff';
  ctx.lineWidth = .65;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      const alpha = values[i + 3] / 255;
      if (alpha < .1) continue;
      const luminance = values[i] * .53 + values[i + 1] * .44 + values[i + 2] * .03;
      const warmth = values[i] - values[i + 2];
      const edge = Math.abs((x + .5) / cols - .5) * 2;
      const lights = clamp((luminance - (transparent ? 9 : 15)) / 112) *
        (transparent ? alpha : (1 - edge ** 4) * (warmth < -12 ? .13 : 1));
      const body = ease(clamp((y / rows - .40) / .20));
      // The blue background is brighter than the black shirt. Use that
      // separation to recover shadow detail while the portrait is in motion.
      const coverage = transparent ? alpha : backgroundSamples && edge < .72
        ? ease(clamp((backgroundSamples[i + 2] - values[i + 2] - 18) / 46))
        : 0;
      const intensity = Math.max(lights, .34 * body * coverage);
      if (intensity < .055) continue;
      ctx.globalAlpha = intensity * opacity;
      ctx.beginPath();
      ctx.arc((x + .5) * step, (y + .5) * step, .25 + intensity * 1.53, 0, Math.PI * 2);
      if (intensity > .55) ctx.stroke(); else ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function pixels(image, progress, size) {
  paint.clearRect(0, 0, frameWidth, frameHeight);
  const columns = Math.ceil(frameWidth / size);
  const rows = Math.ceil(frameHeight / size);
  const ratioX = image.naturalWidth / frameWidth;
  const ratioY = image.naturalHeight / frameHeight;
  const edgeCells = [];
  for (let row = 0; row < rows; row++) {
    for (let col = Math.floor(columns * .21); col < columns * .77; col++) {
      const x = col * size;
      const y = row * size;
      const order = ((1 - y / frameHeight) * .68 + x / frameWidth * .10 + noise(col, row) * .17) * .93;
      const age = progress - order;
      if (age <= 0) continue;
      paint.drawImage(image, x * ratioX, y * ratioY, size * ratioX, size * ratioY, x, y, size, size);
      if (age < .15) edgeCells.push([x, y, age, noise(col + 1, row)]);
    }
  }
  paint.globalCompositeOperation = 'source-atop';
  for (const [x, y, age, tint] of edgeCells) {
    paint.globalAlpha = (1 - age / .15) * .69;
    paint.fillStyle = tint > .77 ? '#ffb56b' : tint > .40 ? '#316dff' : '#101227';
    paint.fillRect(x, y, size, size);
    paint.fillStyle = '#090d1c';
    paint.beginPath();
    paint.arc(x + size / 2, y + size / 2, size * .29, 0, Math.PI * 2);
    paint.fill();
  }
  paint.globalAlpha = 1;
  paint.globalCompositeOperation = 'source-over';
  ctx.drawImage(colored, 0, 0);
}

function populate(index, updateRole = true) {
  current = index;
  if (updateRole) role.textContent = scenes[index].role;
  foreground.innerHTML = scenes[index].front.map(bubble).join('');
  background.innerHTML = scenes[index].back.map(bubble).join('');
  selectors.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
    button.style.setProperty('--progress', 0);
  });
}

function showWidgets(show) {
  for (const layer of [foreground, background]) layer.classList.toggle('visible', show);
}

function updateTimer(now) {
  if (!switchAt && !document.hidden) {
    const progress = clamp((now - readyAt) / interval);
    selectors[current].style.setProperty('--progress', progress * 100);
    if (progress === 1 && !reducedMotion.matches) change((current + 1) % scenes.length);
  }
  requestAnimationFrame(updateTimer);
}

async function change(index) {
  if (switchAt) {
    queued = index;
    return;
  }
  if (index === current) {
    readyAt = performance.now();
    return;
  }
  switchAt = performance.now();
  const previousRole = scenes[current].role;
  const nextRole = scenes[index].role;
  const previous = artworks[current];
  const next = artworks[index];
  showWidgets(false);
  await next.decode().catch(() => {});
  if (!next.naturalWidth) {
    showWidgets(true);
    readyAt = performance.now();
    switchAt = 0;
    const pending = queued;
    queued = null;
    if (pending !== null && pending !== current) change(pending);
    return;
  }
  if (!reducedMotion.matches) {
    ctx.clearRect(0, 0, frameWidth, frameHeight);
    ctx.drawImage(previous, 0, 0, frameWidth, frameHeight);
    scene.classList.add('switching', 'typing');
    const begin = await animationFrame();
    let now = begin;
    let swapped = false;
    while (now - begin < 730) {
      const phase = clamp((now - begin) / 730);
      ctx.clearRect(0, 0, frameWidth, frameHeight);
      const oldWord = previousRole.slice(2);
      const newWord = nextRole.slice(2);
      const word = phase < .36
        ? oldWord.slice(0, Math.ceil(oldWord.length * (1 - phase / .36)))
        : newWord.slice(0, Math.floor(newWord.length * clamp((phase - .36) / .56)));
      role.textContent = 'a ' + word;
      if (phase < .36) {
        const d = phase / .36;
        const lowWidth = Math.round(300 - 234 * ease(d));
        samples.width = lowWidth;
        samples.height = Math.round(lowWidth * 9 / 16);
        sampler.drawImage(previous, 0, 0, samples.width, samples.height);
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 1 - d;
        ctx.drawImage(samples, 0, 0, frameWidth, frameHeight);
        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = true;
      } else {
        if (!swapped) {
          populate(index, false);
          swapped = true;
        }
        pixels(next, ease((phase - .36) / .64), mobile.matches ? 8 : 13);
      }
      now = await animationFrame();
    }
  }
  populate(index);
  portrait.src = next.src;
  await portrait.decode().catch(() => {});
  scene.classList.remove('switching', 'typing');
  showWidgets(true);
  readyAt = performance.now();
  switchAt = 0;
  if (queued !== null) {
    const pending = queued;
    queued = null;
    if (pending !== current) change(pending);
  }
}

async function intro() {
  fit();
  populate(0);
  await Promise.allSettled([poster.decode(), artworks[0].decode(), cleanBackground.decode()]);
  if (!reducedMotion.matches) {
    if (poster.naturalWidth) dots(poster, false);
    loader.hidden = true;
    const begin = await animationFrame();
    let played = true;
    video.play().catch(() => { played = false; });
    let now = begin;
    let colorAt;
    let revealAt;
    while (true) {
      const elapsed = now - begin;
      const playback = video.currentTime;
      if (playback > 2.85 || elapsed > (played ? 3750 : 550)) scene.classList.add('interface');
      if (colorAt === undefined && (playback > 3.48 || elapsed > (played ? 4550 : 670))) {
        colorAt = now;
        scene.classList.add('color');
      }
      if (revealAt === undefined && (video.ended || elapsed > (played ? 5400 : 880))) {
        revealAt = now;
        video.pause();
      }
      const phase = revealAt === undefined ? 0 : clamp((now - revealAt) / 1120);
      if (revealAt !== undefined && (phase === 1 || !artworks[0].naturalWidth)) break;
      const source = video.readyState >= 2 ? video : poster;
      ctx.clearRect(0, 0, frameWidth, frameHeight);
      if (source.videoWidth || source.naturalWidth) dots(source, false, 1 - ease(phase));
      if (phase > 0) pixels(artworks[0], ease(phase), mobile.matches ? 7 : 12);
      now = await animationFrame();
    }
    video.pause();
  }
  loader.hidden = true;
  scene.classList.add('color', 'interface', 'ready');
  showWidgets(true);
  readyAt = performance.now();
  requestAnimationFrame(updateTimer);
}

selectors.forEach(button => button.addEventListener('click', () => {
  if (scene.classList.contains('ready')) change(Number(button.dataset.talent));
}));
scene.addEventListener('pointermove', event => {
  if (!hover.matches || reducedMotion.matches || !scene.classList.contains('ready')) return;
  const rect = scene.getBoundingClientRect();
  scene.style.setProperty('--pointer-x', ((event.clientX - rect.x) * scene.offsetWidth / rect.width) + 'px');
  scene.style.setProperty('--pointer-y', ((event.clientY - rect.y) * scene.offsetHeight / rect.height) + 'px');
  scene.classList.add('pointer-active');
  scene.style.setProperty('--x', clamp(2 * (event.clientX - rect.x) / rect.width - 1, -1, 1));
  scene.style.setProperty('--y', clamp(2 * (event.clientY - rect.y) / rect.height - 1, -1, 1));
});
scene.addEventListener('pointerleave', () => {
  scene.classList.remove('pointer-active');
  scene.style.setProperty('--x', 0);
  scene.style.setProperty('--y', 0);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && readyAt) readyAt = performance.now();
});

const news = document.querySelector('.news');
const newsButton = document.querySelector('.news-head');
const newsMore = document.querySelector('.news-more');
function openNews(open) {
  news.classList.toggle('open', open);
  newsButton.setAttribute('aria-expanded', String(open));
  newsMore.inert = !open;
}
news.addEventListener('pointerenter', () => { if (hover.matches) openNews(true); });
news.addEventListener('pointerleave', () => { if (hover.matches && !news.contains(document.activeElement)) openNews(false); });
news.addEventListener('focusout', event => {
  if (!news.contains(event.relatedTarget) && !news.matches(':hover')) openNews(false);
});
news.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    openNews(false);
    newsButton.focus();
  }
});
newsButton.addEventListener('click', () => {
  openNews(!news.classList.contains('open') || news.matches(':hover') && hover.matches);
});
document.querySelector('[data-open-news]').addEventListener('click', () => {
  if (!mobile.matches) { openNews(true); newsButton.focus(); }
});

const menu = document.querySelector('.menu');
menu.addEventListener('click', () => {
  const open = menu.closest('.dock').classList.toggle('menu-open');
  menu.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('.flip').forEach(button => {
  const original = document.createElement('span');
  original.append(...button.childNodes);
  const copy = original.cloneNode(true);
  copy.className = 'flip-copy';
  copy.setAttribute('aria-hidden', 'true');
  const track = document.createElement('span');
  track.className = 'flip-track';
  track.append(original, copy);
  const window = document.createElement('span');
  window.className = 'flip-window';
  window.append(track);
  button.append(window);
});

intro();
