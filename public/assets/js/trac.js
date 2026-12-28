/* El traç: la teulada que es dibuixa en clicar «Serveis» i els dibuixos que es construeixen quan arriben a la pantalla. */
(() => {
  'use strict';
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* ---- Entrada amb la clau: es pot saltar amb un clic o una tecla, i desapareix en acabar ---------------------- */
  const intro = document.querySelector('.intro');
  if (intro) {
    const done = () => { intro.remove(); };
    if (!root.classList.contains('has-intro')) done();
    else {
      const skip = () => { root.classList.remove('has-intro'); done(); };
      intro.addEventListener('click', skip);
      addEventListener('keydown', skip, { once: true });
      intro.addEventListener('animationend', (e) => { if (e.target === intro) done(); });
    }
  }

  /* ---- Dibuixos que s'acaben un cop i es queden ------------------------------------------------------------- */
  $$('.section-head').forEach((el) => el.setAttribute('data-draw', ''));
  const drawings = $$('[data-draw]');
  if (reduce || !('IntersectionObserver' in window)) drawings.forEach((el) => el.classList.add('is-drawn'));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-drawn');
      io.unobserve(e.target);
    }), { threshold: 0.25 });
    drawings.forEach((el) => io.observe(el));

    // Les animacions contínues només corren mentre la seva secció és a la vista
    const rest = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('is-resting', !e.isIntersecting)), { rootMargin: '120px 0px' });
    $$('main > section:not(.dir-hero)').forEach((s) => rest.observe(s));
  }

  /* ---- Teulada de «Serveis» ----------------------------------------------------------------------------------- */
  const header = document.querySelector('[data-header]');
  const tpl = document.getElementById('roof-tpl');
  const { urls } = JSON.parse(document.getElementById('il-data').textContent);
  const TRACE = 1150;   // temps de traç abans de canviar de pàgina: es veu la mà pujant fins a prop del carener
  let leaving = false;

  const redraw = () => {
    root.style.removeProperty('--roof-t');
    const old = document.querySelector('.dir-roof .roof');
    if (old) old.replaceWith(old.cloneNode(true));   // un node nou torna a començar l'animació
  };
  const stage = (href) => {
    leaving = true;
    const el = document.createElement('div');
    el.className = 'roof-stage';
    el.setAttribute('aria-hidden', 'true');
    header.classList.add('is-scrolled');
    el.style.top = `${header.offsetHeight}px`;
    el.innerHTML = '<div class="container"><div class="dir-roof"></div></div>';
    el.querySelector('.dir-roof').append(tpl.content.cloneNode(true));
    document.body.append(el);
    const t0 = performance.now();
    setTimeout(() => {
      try { sessionStorage.setItem('il-roof', String(Math.round(performance.now() - t0))); } catch { /* sense emmagatzematge: es torna a dibuixar */ }
      location.href = href;
    }, TRACE);
  };
  const services = $$('[data-nav] a').filter((a) => a.pathname === urls.services && !a.hash);
  services.forEach((a) => {
    // La pàgina es comença a baixar abans del clic perquè el traç no s'aturi en canviar
    const warm = () => {
      if (a.pathname === location.pathname || document.querySelector('link[data-warm]')) return;
      const l = document.createElement('link');
      l.rel = 'prefetch'; l.href = a.href; l.dataset.warm = '';
      document.head.append(l);
    };
    a.addEventListener('pointerenter', warm); a.addEventListener('focus', warm);
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.pathname === location.pathname) {
        e.preventDefault();
        scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        if (!reduce) redraw();
        return;
      }
      if (reduce) return;
      e.preventDefault();
      if (!leaving) { warm(); stage(a.href); }
    });
  });
  // En tornar enrere, la pàgina guardada pel navegador no ha de quedar tapada per l'escenari
  addEventListener('pageshow', () => { leaving = false; $$('.roof-stage').forEach((el) => el.remove()); header.classList.toggle('is-scrolled', scrollY > 8); });

  /* ---- WhatsApp flotant al mòbil: s'aparta mentre es baixa llegint i torna en pujar ------------------------------ */
  const wa = document.querySelector('.wa-float');
  if (wa) {
    let last = scrollY;
    addEventListener('scroll', () => {
      if (Math.abs(scrollY - last) < 12) return;
      wa.classList.toggle('is-away', scrollY > last && scrollY > 200);
      last = scrollY;
    }, { passive: true });
  }
})();
