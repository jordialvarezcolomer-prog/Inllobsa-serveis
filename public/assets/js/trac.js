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

  /* ---- Vídeos: el procés passa sol, en bucle: el gravem → el muntem → el publiquem ----------------------------- */
  const reelStage = document.querySelector('[data-reels]');
  if (reelStage) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reels = [...reelStage.querySelectorAll('.reel')];
    const roof = reelStage.querySelector('[data-reels-roof]');
    const deck = reelStage.querySelector('.reels-stage');
    const steps = [...reelStage.querySelectorAll('.reels-step')];
    const pause = reelStage.querySelector('.reels-pause');
    const flash = reelStage.querySelector('.reels-flash');
    const clock = () => reels[front].querySelector('.reel-rec time');
    const n = reels.length;
    const LENGTH = [3000, 3600, 7500];
    let act = calm ? 3 : 1;
    let front = 0;
    let visible = false;
    let paused = false;
    let elapsed = 0;
    let beat = 0;
    let then = 0;
    let raf = 0;

    const heart = (reel) => {
      if (calm) return;
      const h = document.createElement('i');
      h.className = 'reel-heart';
      h.style.setProperty('--dx', `${Math.round(Math.random() * 70 - 48)}px`);
      h.style.setProperty('--s', (0.7 + Math.random() * 0.8).toFixed(2));
      h.style.setProperty('--r', `${Math.round(Math.random() * 40 - 20)}deg`);
      h.addEventListener('animationend', () => h.remove());
      reel.querySelector('.reel-hearts').append(h);
    };
    // Només sonen els que es veuen: el del davant, i els tres un cop publicat
    const play = () => reels.forEach((reel, i) => {
      const video = reel.querySelector('video');
      const seen = i === front || (act === 3 && !reel.classList.contains('is-far'));
      if (!seen || !visible || paused || calm) { video.pause(); return; }
      if (!video.src) video.src = video.dataset.src;
      video.muted = true;
      video.play().catch(() => {});
    });
    const show = (k) => {
      front = (k + n) % n;
      reels.forEach((reel, i) => {
        let p = (i - front + n) % n;
        if (p > n / 2) p -= n;
        reel.style.setProperty('--p', p);
        reel.classList.toggle('is-front', p === 0);
        reel.classList.toggle('is-far', Math.abs(p) > 1);
        reel.querySelector('.reel-like').tabIndex = p === 0 ? 0 : -1;
      });
      play();
    };
    const setAct = (a) => {
      act = a;
      elapsed = 0;
      beat = 0;
      reelStage.dataset.act = a;
      steps.forEach((s, i) => {
        s.classList.toggle('is-on', i === a - 1);
        s.querySelector('b').style.transform = `scaleX(${i < a - 1 ? 1 : 0})`;
      });
      if (a === 1) show(0);
      if (a === 3) {
        show(front);
        if (roof && !calm) roof.querySelectorAll('.roof-ink, .roof-nib').forEach((el) => el.getAnimations().forEach((x) => { x.currentTime = 0; x.play(); }));
        setTimeout(() => { if (act === 3 && visible) reels.forEach((reel) => { for (let k = 0; k < 5; k += 1) setTimeout(() => heart(reel), k * 110); }); }, 500);
      }
      play();
    };
    const tick = (now) => {
      const dt = Math.min(100, now - then);
      then = now;
      elapsed += dt;
      beat += dt;
      const t = Math.min(1, elapsed / LENGTH[act - 1]);
      steps[act - 1].querySelector('b').style.transform = `scaleX(${t})`;
      deck.style.setProperty('--t', t.toFixed(3));
      reels[front].querySelector('.reel-bar i').style.transform = `scaleX(${Math.min(1, beat / 2500)})`;
      if (act === 1) clock().textContent = `00:0${Math.floor(elapsed / 1000)}`;
      // Muntatge: un tall cada 0,6 s. Publicat: cors i un pis nou cada 2,5 s
      if (act === 2 && beat >= 600) { beat = 0; show(front + 1); flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on'); }
      if (act === 3) {
        if (Math.floor(elapsed / 420) !== Math.floor((elapsed - dt) / 420)) heart(reels[front]);
        if (beat >= 2500 && t < 0.9) { beat = 0; show(front + 1); }
      }
      if (t >= 1) setAct((act % 3) + 1);
      raf = requestAnimationFrame(tick);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (visible && !paused && !calm) { then = performance.now(); raf = requestAnimationFrame(tick); }
      play();
    };
    const measure = () => {
      const w = deck.clientWidth;
      const h = deck.clientHeight;
      const vw = Math.min(720, w);
      deck.style.setProperty('--pw', `${Math.min(264, w * 0.62, (h - 76) / 2.06)}px`);
      deck.style.setProperty('--vw', `${vw}px`);
      deck.style.setProperty('--vh', `${Math.min(h - 40, vw * (w < 640 ? 1.15 : 0.6))}px`);
    };

    reels.forEach((reel, i) => {
      const video = reel.querySelector('video');
      const like = reel.querySelector('.reel-like');
      let tapped = 0;
      like.addEventListener('click', () => { like.classList.add('is-liked'); for (let k = 0; k < 7; k += 1) setTimeout(() => heart(reel), k * 90); });
      // Doble toc sobre el vídeo: cor gran, com a Instagram
      video.addEventListener('click', () => {
        const now = Date.now();
        if (act !== 3 || now - tapped > 350) { tapped = now; return; }
        tapped = 0;
        const big = document.createElement('i');
        big.className = 'reel-big';
        big.addEventListener('animationend', () => big.remove());
        reel.querySelector('.reel-phone').append(big);
        like.click();
      });
      reel.querySelector('.reel-pick').addEventListener('click', () => { beat = 0; show(i); });
    });
    const move = (d) => { beat = 0; elapsed = Math.min(elapsed, 2000); show(front + d); };
    reelStage.querySelector('[data-reels-prev]').addEventListener('click', () => move(-1));
    reelStage.querySelector('[data-reels-next]').addEventListener('click', () => move(1));
    let x = null;
    deck.addEventListener('pointerdown', (e) => { x = e.clientX; });
    deck.addEventListener('pointerup', (e) => { if (act === 3 && x !== null && Math.abs(e.clientX - x) > 40) move(e.clientX < x ? 1 : -1); x = null; });
    steps.forEach((s, i) => s.addEventListener('click', () => { setAct(i + 1); run(); }));
    pause.addEventListener('click', () => {
      paused = !paused;
      pause.setAttribute('aria-pressed', String(paused));
      pause.setAttribute('aria-label', paused ? pause.dataset.play : pause.dataset.pause);
      run();
    });
    if (!calm) {
      deck.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = deck.getBoundingClientRect();
        deck.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 16).toFixed(2)}deg`);
        deck.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 8).toFixed(2)}deg`);
      });
      deck.addEventListener('pointerleave', () => { deck.style.setProperty('--rx', '0deg'); deck.style.setProperty('--ry', '0deg'); });
    }
    measure();
    addEventListener('resize', measure);
    setAct(act);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }, { threshold: 0.35 }).observe(deck);
    document.addEventListener('visibilitychange', run);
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
