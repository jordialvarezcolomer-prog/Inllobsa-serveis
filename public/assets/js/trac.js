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

  /* ---- Vídeos: el del davant sona 6 segons (sense so), amb cors, i passa el següent ---------------------------- */
  const reelStage = document.querySelector('[data-reels]');
  if (reelStage) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reels = [...reelStage.querySelectorAll('.reel')];
    const roof = reelStage.querySelector('[data-reels-roof]');
    const n = reels.length;
    let front = 0;
    let visible = false;
    let hearts = 0;
    let published = true;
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
    const play = () => {
      clearInterval(hearts);
      reels.forEach((reel, i) => {
        const video = reel.querySelector('video');
        const side = i !== front;
        if (!visible || calm || (side && !(reelStage.classList.contains('is-film') && published && !reel.classList.contains('is-far')))) { video.pause(); return; }
        if (!video.src) video.src = video.dataset.src;
        video.muted = true;
        video.play().catch(() => {});
        if (!side && published) hearts = setInterval(() => { if (!document.hidden) heart(reel); }, 450);
      });
    };
    const show = (k) => {
      front = (k + n) % n;
      reels.forEach((reel, i) => {
        let p = (i - front + n) % n;
        if (p > n / 2) p -= n;
        reel.style.setProperty('--p', p);
        reel.classList.toggle('is-front', p === 0);
        reel.classList.toggle('is-far', Math.abs(p) > 1);
        reel.querySelector('.reel-like').tabIndex = p === 0 ? 0 : -1;
        reel.querySelector('.reel-bar i').style.transform = '';
        if (p !== 0) return;
        const video = reel.querySelector('video');
        if (video.src) video.currentTime = 0;
      });
      // La teulada es torna a dibuixar sobre cada pis
      if (roof && !calm) roof.querySelectorAll('.roof-ink, .roof-nib').forEach((el) => el.getAnimations().forEach((a) => { a.currentTime = 0; a.play(); }));
      play();
    };
    reels.forEach((reel, i) => {
      const video = reel.querySelector('video');
      const bar = reel.querySelector('.reel-bar i');
      const like = reel.querySelector('.reel-like');
      const clock = reel.querySelector('.reel-rec time');
      let last = 0;
      video.addEventListener('timeupdate', () => {
        if (i !== front) return;
        const length = Math.min(6, video.duration || 6);
        const t = video.currentTime;
        bar.style.transform = `scaleX(${Math.min(1, t / length)})`;
        clock.textContent = `00:0${Math.min(9, Math.floor(t))}`;
        // 6 segons (o el final, si és més curt: en fer la volta el temps torna enrere)
        if (t >= 6 || t + 1 < last) { last = 0; if (n > 1 && published) show(front + 1); else video.currentTime = 0; return; }
        last = t;
      });
      like.addEventListener('click', () => { like.classList.add('is-liked'); for (let k = 0; k < 7; k += 1) setTimeout(() => heart(reel), k * 90); });
      reel.querySelector('.reel-pick').addEventListener('click', () => show(i));
    });
    reelStage.querySelector('[data-reels-prev]').addEventListener('click', () => show(front - 1));
    reelStage.querySelector('[data-reels-next]').addEventListener('click', () => show(front + 1));
    // Al mòbil, lliscant amb el dit
    const deck = reelStage.querySelector('.reels-stage');
    let x = null;
    deck.addEventListener('pointerdown', (e) => { x = e.clientX; });
    deck.addEventListener('pointerup', (e) => { if (x !== null && Math.abs(e.clientX - x) > 40) show(front + (e.clientX < x ? 1 : -1)); x = null; });
    // La pel·lícula: gravar (visor apaïsat) → muntar (es torna mòbil) → publicar (arriben els altres i els cors)
    if (!calm) {
      reelStage.classList.add('is-film');
      published = false;
      const steps = [...reelStage.querySelectorAll('.reels-step')];
      const header = document.querySelector('.site-header');
      const ramp = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
      let size = null;
      let queued = false;
      const measure = () => {
        reelStage.style.setProperty('--top', `${header.offsetHeight}px`);
        const w = deck.clientWidth;
        const h = deck.clientHeight;
        const pw = Math.min(270, w * 0.62, (h - 52) / 2.06);
        reelStage.classList.toggle('is-small', pw < 170);
        const vw = Math.min(760, w);
        size = { pw, ph: pw * 2.06, vw, vh: Math.min(h - 10, vw * (w < 640 ? 1.15 : 0.6)) };
      };
      const frame = () => {
        queued = false;
        if (!size) measure();
        const box = reelStage.getBoundingClientRect();
        const run = box.height - (innerHeight - header.offsetHeight);
        const q = Math.min(1, Math.max(0, (header.offsetHeight - box.top) / run));
        const m = ramp(q, 0.22, 0.48);
        const f = ramp(q, 0.6, 0.82);
        const set = (k, v) => reelStage.style.setProperty(k, v);
        set('--pw', `${size.pw}px`);
        set('--w-now', `${size.vw + (size.pw - size.vw) * m}px`);
        set('--h-now', `${size.vh + (size.ph - size.vh) * m}px`);
        set('--m', m.toFixed(3));
        set('--f', f.toFixed(3));
        set('--ui', ramp(q, 0.4, 0.52).toFixed(3));
        set('--e', (ramp(q, 0.24, 0.32) * (1 - ramp(q, 0.58, 0.64))).toFixed(3));
        set('--cut', ramp(q, 0.26, 0.58).toFixed(3));
        set('--hit', f > 0.6 ? 'auto' : 'none');
        const step = q < 0.26 ? 0 : q < 0.6 ? 1 : 2;
        steps.forEach((s, i) => s.classList.toggle('is-on', i === step));
        const now = f > 0.85;
        if (now !== published) {
          published = now;
          play();
          // Esclat de cors en publicar
          if (now) reels.forEach((reel) => { for (let k = 0; k < 6; k += 1) setTimeout(() => heart(reel), k * 110); });
          if (now && roof) roof.querySelectorAll('.roof-ink, .roof-nib').forEach((el) => el.getAnimations().forEach((a) => { a.currentTime = 0; a.play(); }));
        }
      };
      const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
      addEventListener('scroll', queue, { passive: true });
      addEventListener('resize', () => { size = null; queue(); });
      // A l'ordinador, el mòbil del davant segueix el cursor
      deck.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = deck.getBoundingClientRect();
        reelStage.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 16 * (published ? 1 : 0.35)).toFixed(2)}deg`);
        reelStage.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 10 * (published ? 1 : 0.35)).toFixed(2)}deg`);
      });
      deck.addEventListener('pointerleave', () => { reelStage.style.setProperty('--rx', '0deg'); reelStage.style.setProperty('--ry', '0deg'); });
      show(0);
      frame();
      addEventListener('load', () => { size = null; queue(); });
    } else {
      show(0);
    }
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play(); }, { threshold: 0.1 }).observe(deck);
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
