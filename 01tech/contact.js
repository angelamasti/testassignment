(() => {
  const section = document.querySelector('.contact');
  const form = section.querySelector('form');
  const steps = [...form.querySelectorAll('.contact-step')];
  const back = form.querySelector('.contact-back');
  const completed = section.querySelector('.contact-complete');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  let current = 0;
  const arc = section.querySelector('#contact-arc path');
  let arcFrame = 0;

  function updateArc() {
    arcFrame = 0;
    const top = section.getBoundingClientRect().top;
    const viewportHeight = window.innerHeight;
    const progress = Math.max(0, Math.min(1, (viewportHeight - top) / viewportHeight));
    const entering = !reduced.matches && progress < 1;
    section.classList.toggle('arc-entering', entering);
    if (!entering) return;
    const settle = Math.max(0, (progress - .78) / .22);
    const remaining = 1 - settle * settle * (3 - 2 * settle);
    const edge = (.11 * remaining).toFixed(4);
    const control = (-.035 * remaining).toFixed(4);
    arc.setAttribute('d', `M0 ${edge} Q.5 ${control} 1 ${edge} V1 H0 Z`);
  }

  function scheduleArc() {
    if (!arcFrame) arcFrame = requestAnimationFrame(updateArc);
  }

  window.addEventListener('scroll', scheduleArc, { passive: true });
  window.addEventListener('resize', scheduleArc);
  reduced.addEventListener('change', scheduleArc);
  updateArc();


  function show(index) {
    current = index;
    steps.forEach((step, i) => { step.hidden = i !== index; });
    back.disabled = index === 0;
    steps[index].querySelector('h2').focus({ preventScroll: true });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (current < steps.length - 1) {
      show(current + 1);
    } else {
      form.hidden = true;
      completed.hidden = false;
      completed.querySelector('h2').focus({ preventScroll: true });
    }
  });

  back.addEventListener('click', () => { if (current > 0) show(current - 1); });
  completed.querySelector('[data-edit-answers]').addEventListener('click', () => {
    completed.hidden = true;
    form.hidden = false;
    show(2);
  });
  document.querySelector('.dock .join').addEventListener('click', () => {
    section.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  section.addEventListener('pointermove', event => {
    if (!pointer.matches || reduced.matches) return;
    const rect = section.getBoundingClientRect();
    section.style.setProperty('--pointer-x', (event.clientX - rect.left) + 'px');
    section.style.setProperty('--pointer-y', (event.clientY - rect.top) + 'px');
    section.classList.add('pointer-active');
  });
  section.addEventListener('pointerleave', () => section.classList.remove('pointer-active'));
})();
