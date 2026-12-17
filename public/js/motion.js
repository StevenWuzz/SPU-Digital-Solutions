(() => {
  'use strict';
  const root = document.documentElement;
  const menu = document.querySelector('.menu-toggle');
  const nav = document.getElementById('primary-nav');
  if (menu && nav) {
    root.classList.add('motion-nav');
    const close = () => { menu.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); };
    menu.addEventListener('click', () => {
      const open = menu.getAttribute('aria-expanded') === 'true';
      if (open) close(); else { menu.setAttribute('aria-expanded','true'); nav.classList.add('open'); }
    });
    nav.addEventListener('click', event => { if (event.target.closest('a')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { close(); menu.focus(); } });
  }
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('motion');
  const figure = document.querySelector('.story-figure');
  const chapters = Array.from(document.querySelectorAll('.story-chapter'));
  let scheduled = false;
  function update() {
    scheduled = false;
    if (!figure || !chapters.length || window.innerWidth <= 760) return;
    const center = window.innerHeight * 0.5;
    let closest = 0, distance = Infinity;
    chapters.forEach((chapter, i) => {
      const r = chapter.getBoundingClientRect();
      const delta = Math.abs((r.top + r.bottom) / 2 - center);
      if (delta < distance) { closest = i; distance = delta; }
    });
    if (figure.dataset.stage !== String(closest)) {
      figure.dataset.stage = String(closest);
      const state = figure.querySelector('.scene-state');
      if (state) state.textContent = String(closest + 1).padStart(2,'0') + ' / 03';
    }
  }
  function schedule() { if (!scheduled) { scheduled = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  schedule();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.setAttribute('data-reveal',''); observer.unobserve(entry.target); } });
  }, {threshold:0.12});
  document.querySelectorAll('.section-heading, .lab-panel, .experience, .steps, .contact-inner').forEach(el => observer.observe(el));
})();
