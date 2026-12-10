(() => {
  const section = document.querySelector('.steps');
  const looks = section.querySelector('.look-scene');
  const content = section.querySelector('.content-scene');
  const rail = section.querySelector('.step-panel');
  const entries = [...rail.querySelectorAll('li')];
  const copies = [...section.querySelectorAll('.step-copy')];
  const teaser = section.querySelector('video');
  const teaserSlot = teaser.parentElement;
  const audience = document.querySelector('.audience-overlay');
  const audienceScreen = audience.querySelector('.audience-screen');
  const followers = audience.querySelector('.audience-followers');
  const likes = audience.querySelector('.audience-likes');
  const layout = section.querySelector('.steps-layout');
  const hearts = audience.querySelector('.audience-hearts');
  for (let i = 0; i < 10; i++) {
    const heart = new Image();
    heart.src = 'assets/audience-like.svg';
    heart.alt = '';
    heart.style.setProperty('--heart-x', ((i * 17) % 46) + 'px');
    heart.style.setProperty('--heart-drift', (i % 2 ? 15 : -12) + 'px');
    heart.style.setProperty('--heart-delay', (-i * .27) + 's');
    hearts.append(heart);
  }
  let lifted = false;
  const mainCard = looks.querySelector('.look-main');
  const connectors = [...content.querySelectorAll('.step-lines:not(.mobile-lines) path')];
  const cards = looks.querySelector('.look-cards');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 600px)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);
  let frame = 0;
  let previousFrame = performance.now();
  let elapsedFrame = 16.7;
  const eased = Object.create(null);

  function follow(name, target) {
    if (reduced.matches || eased[name] === undefined) {
      eased[name] = target;
      return target;
    }
    const value = eased[name] + (target - eased[name]) * (1 - Math.exp(-elapsedFrame / 47));
    if (Math.abs(target - value) < .002) {
      eased[name] = target;
    } else {
      eased[name] = value;
      schedule();
    }
    return eased[name];
  }
  let active = -1;
  let playing = false;

  function activate(index) {
    if (active === index) return;
    active = index;
    rail.style.setProperty('--active-step', index);
    entries.forEach((entry, i) => {
      if (i === index) entry.setAttribute('aria-current', 'step');
      else entry.removeAttribute('aria-current');
    });
    copies.forEach((copy, i) => {
      copy.classList.toggle('is-current', i === index);
      copy.classList.toggle('is-past', i < index);
      copy.inert = i !== index;
    });
  }

  function moveTeaser(target) {
    if (typeof target.moveBefore === 'function') target.moveBefore(teaser, target.firstChild);
    else target.prepend(teaser);
    if (!reduced.matches) teaser.play().catch(() => {});
  }

  function drawAudience(progress, h) {
    const show = progress > 0;
    layout.style.setProperty('--audience-fade', ease(clamp(progress / .26)));
    if (!show) {
      if (lifted) {
        moveTeaser(teaserSlot);
        lifted = false;
      }
      audience.hidden = true;
      audience.classList.remove('reacting');
      return;
    }
    const source = teaserSlot.getBoundingClientRect();
    const scale = section.clientWidth / (mobile.matches ? 360 : 1440);
    const verticalInset = (mobile.matches ? 160 : 76) * scale;
    const availableHeight = Math.max(h * .25, h - 2 * verticalInset);
    const targetWidth = Math.min(270 * scale, availableHeight * 540 / 1169);
    const targetHeight = targetWidth * 1169 / 540;
    const targetCenter = section.getBoundingClientRect().left + section.clientWidth / 2;
    const morph = ease(clamp((progress - .12) / .56));
    const mix = (start, end) => start + (end - start) * morph;
    audience.style.setProperty('--phone-x', mix(source.left, targetCenter - targetWidth / 2) + 'px');
    const phoneHeight = mix(source.height, targetHeight);
    audience.style.setProperty('--phone-y', (h - phoneHeight) / 2 + 'px');
    audience.style.setProperty('--phone-w', mix(source.width, targetWidth) + 'px');
    audience.style.setProperty('--phone-h', phoneHeight + 'px');
    audience.style.setProperty('--phone-radius', mix(6 * scale, 32 * scale) + 'px');
    audience.style.setProperty('--frame-reveal', ease(clamp((progress - .31) / .31)));
    audience.style.setProperty('--profile-reveal', ease(clamp((progress - .62) / .19)));
    const totals = ease(clamp((progress - .64) / .36));
    followers.textContent = totals ? Math.round(totals * 34) + 'k' : '0';
    likes.textContent = totals ? (totals * 1.3).toFixed(1) + 'M' : '0';
    audience.classList.toggle('reacting', progress > .73);
    audience.hidden = false;
    if (!lifted) {
      moveTeaser(audienceScreen);
      lifted = true;
    }
  }

  function drawMobile(h) {
    const bounds = section.getBoundingClientRect();
    const scale = section.clientWidth / 360;
    const distance = Math.max(0, bounds.height - h);
    const offset = Math.min(distance, Math.max(0, -bounds.top));
    const progress = distance ? clamp(offset / distance) : 0;
    // The 360 × 800 reference puts the final teaser at y=246.
    const artScale = Math.min(scale, Math.max(.18, (h - 256 * scale) / 380));
    const artTop = Math.max(218 * artScale, 188 * scale);
    const folded = reduced.matches ? 1 : follow('fold', ease(clamp((progress - .14) / .20)));
    const showing = progress >= .49 && folded >= .99;
    const drawing = showing ? reduced.matches ? 1 : ease(clamp((progress - .49) / .17)) : 0;
    const pan = follow('pan', showing && !reduced.matches ? ease(clamp((progress - .53) / .25)) : 0);
    const audienceProgress = showing && (reduced.matches || pan >= .99) ? clamp((progress - .79) / .21) : 0;
    section.style.setProperty('--mobile-art-top', artTop + 'px');
    section.style.setProperty('--art-scale', artScale);
    section.style.setProperty('--pan-distance', 762 * artScale + 'px');
    looks.style.setProperty('--stack', folded);
    looks.style.setProperty('--approved', ease(clamp((folded - .65) / .35)));
    section.classList.toggle('show-content', showing);
    section.style.setProperty('--origin', showing ? 1 : 0);
    content.style.setProperty('--line-draw', drawing);
    content.style.setProperty('--endpoint', Number(drawing >= .999));
    content.style.setProperty('--outputs', ease(clamp(drawing / .84)));
    content.style.setProperty('--content-pan', pan);
    activate(audienceProgress > 0 ? 2 : showing ? 1 : 0);
    drawAudience(reduced.matches ? Number(audienceProgress > 0) : audienceProgress, h);
  }

  function draw() {
    frame = 0;
    const now = performance.now();
    elapsedFrame = Math.min(42, Math.max(1, now - previousFrame));
    previousFrame = now;
    const h = window.innerHeight;
    if (mobile.matches) {
      drawMobile(h);
      return;
    }
    const contentBounds = content.getBoundingClientRect();
    const lookBounds = looks.getBoundingClientRect();
    const cardCenter = lookBounds.top + cards.offsetTop + cards.offsetHeight / 2;
    const graphBounds = content.querySelector('.content-graph').getBoundingClientRect();
    const fold = clamp((h * .50 - cardCenter) / (h * .25));
    const stack = reduced.matches ? 1 : follow('fold', ease(fold));
    const foldOffset = reduced.matches ? 0 : fold * h * .25;
    looks.style.setProperty('--fold-hold', foldOffset + 'px');
    looks.style.setProperty('--folding', Number(fold > 0));
    const approved = ease(clamp((stack - .65) / .35));
    const afterApproval = stack >= .99 ? clamp((h * .16 - cardCenter) / (h * .16)) : 0;
    const graphScale = graphBounds.width / 664;
    const graphEntry = clamp((h * .91 - graphBounds.top) / (h * .24));
    const contentCenter = graphBounds.top + graphScale * (153 + (44 + 200 * 16 / 9) / 2);
    const centerCue = clamp((h * .70 - contentCenter) / (h * .20));
    const contentProgress = reduced.matches
      ? Number(contentBounds.top < h * .72)
      : afterApproval === 0 ? 0 : Math.max(Math.min(afterApproval, graphEntry), centerCue);
    const lines = ease(contentProgress);
    const teaserCenter = teaserSlot.getBoundingClientRect().top + teaserSlot.offsetHeight / 2;
    const audienceProgress = contentProgress > 0 ? clamp((h * .50 - teaserCenter) / (h * .72)) : 0;
    activate(audienceProgress > 0 ? 2 : contentProgress > 0 ? 1 : 0);

    const mainBounds = mainCard.getBoundingClientRect();
    const scale = graphBounds.width / 664;
    if (scale > 0 && contentProgress > 0) {
      const startX = (mainBounds.left + mainBounds.width / 2 - graphBounds.left) / scale;
      const startY = (mainBounds.bottom - graphBounds.top) / scale + 4;
      const origin = `M${startX.toFixed(2)} ${startY.toFixed(2)}`;
      const coverTop = 153 + (200 * 16 / 9 - 200);
      const coverEnd = coverTop - 4;
      const paths = [
        `${origin}C${startX} ${startY + 82} 8 59 8 149`,
        `${origin}C${startX} ${startY + 82} 232 59 232 149`,
        `${origin}C${startX} ${startY + 55} 456 ${startY + 30} 456 112 C456 132 456 ${coverEnd - 48} 456 ${coverEnd}`
      ];
      paths.forEach((path, i) => {
        if (connectors[i].getAttribute('d') !== path) connectors[i].setAttribute('d', path);
      });
    }
    looks.style.setProperty('--stack', stack);
    looks.style.setProperty('--approved', approved);
    section.classList.toggle('show-content', contentProgress > 0);
    section.style.setProperty('--origin', ease(clamp(contentProgress / .10)));
    content.style.setProperty('--line-draw', lines);
    content.style.setProperty('--endpoint', ease(clamp((lines - .92) / .08)));
    content.style.setProperty('--outputs', ease(clamp((lines - .30) / .47)));
    const pan = contentProgress > 0 && !reduced.matches
      ? ease(clamp((h * .50 - contentBounds.top) / (h * .94)))
      : 0;
    content.style.setProperty('--content-pan', pan);
    drawAudience(reduced.matches ? Number(audienceProgress > 0) : audienceProgress, h);

  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  const observer = new IntersectionObserver(([entry]) => {
    const shouldPlay = entry.isIntersecting && !reduced.matches && !document.hidden;
    if (shouldPlay && !playing) {
      playing = true;
      teaser.play().catch(() => { playing = false; });
    } else if (!shouldPlay && playing) {
      teaser.pause();
      playing = false;
    }
  }, { threshold: .22 });
  observer.observe(teaser);
  reduced.addEventListener('change', () => {
    schedule();
    if (reduced.matches) {
      teaser.pause();
      playing = false;
    }
  });
  cards.addEventListener('pointermove', event => {
    if (!hover.matches || reduced.matches) return;
    const box = cards.getBoundingClientRect();
    looks.style.setProperty('--look-x', 2 * (event.clientX - box.left) / box.width - 1);
    looks.style.setProperty('--look-y', 2 * (event.clientY - box.top) / box.height - 1);
  });
  cards.addEventListener('pointerleave', () => {
    looks.style.setProperty('--look-x', 0);
    looks.style.setProperty('--look-y', 0);
  });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  draw();
})();
