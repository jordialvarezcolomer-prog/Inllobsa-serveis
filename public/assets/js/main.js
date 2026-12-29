(() => {
  'use strict';
  const root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  /* Capçalera: línia inferior en desplaçar */
  const header = $('[data-header]');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menú mòbil */
  const nav = $('[data-nav]');
  const toggle = $('[data-menu-toggle]');
  const toggleLabel = $('[data-menu-label]');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggleLabel.textContent = open ? toggle.dataset.labelClose : toggle.dataset.labelOpen;
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  /* Pàgina activa al menú */
  $$('a', nav).forEach((a) => {
    const here = location.pathname.split('index.html').join('');
    if (a.pathname === here) { a.classList.add('is-active'); a.setAttribute('aria-current', 'page'); }
  });

  /* Secció activa al menú */
  const sections = $$('main section[id]');
  const links = $$('[data-nav-link]');
  if (hasIO) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-active', a.hash === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  /* Canvi d'idioma conservant la secció on es troba l'usuari */
  const sectionInView = () => {
    const line = innerHeight * 0.4;
    const passed = sections.filter((s) => s.getBoundingClientRect().top <= line);
    return passed.length ? passed[passed.length - 1].id : '';
  };
  $$('[data-lang-switch]').forEach((a) => a.addEventListener('click', () => {
    const id = sectionInView();
    a.hash = id && id !== 'top' ? id : '';
  }));

  /* Carrusel del hero: passa sol cada 4 s des del primer moment, sense controls */
  const carousel = $('[data-carousel]');
  if (carousel) {
    const slides = $$('[data-slide]', carousel);
    const DELAY = 4000;
    let index = 0, timer = null;
    const slidesWrap = slides[0].parentElement;
    const show = (i) => {
      if (i !== index) slidesWrap.classList.add('has-moved');
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => {
        const active = n === index;
        s.classList.toggle('is-active', active);
        s.setAttribute('aria-hidden', String(!active));
      });
    };
    const play = () => { clearInterval(timer); timer = setInterval(() => show(index + 1), DELAY); };
    document.addEventListener('visibilitychange', () => (document.hidden ? clearInterval(timer) : play()));
    show(0);
    slidesWrap.classList.add('is-ready');
    play();
  }

  /* Comptadors animats de les xifres (admeten decimals: data-decimals) */
  const decimalSep = (0.5).toLocaleString(root.lang).charAt(1);
  const format = (n, decimals) => n.toFixed(decimals).replace('.', decimalSep);
  const countUp = (el) => {
    const target = Number(el.dataset.count);
    const decimals = Number(el.dataset.decimals || 0);
    if (!target || reduceMotion) return;
    const from = target > 1000 ? target - 60 : 0;   // els anys compten només els últims anys
    const duration = Number(el.dataset.countDuration || 1600);
    const start = performance.now() + Number(el.dataset.countDelay || 0);   // el retard deixa el número a 0 abans d'arrencar
    const step = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = format(from + (target - from) * eased, decimals);
      if (t < 1) requestAnimationFrame(step);
    };
    el.textContent = format(from, decimals);
    requestAnimationFrame(step);
  };

  /* Aparició esglaonada dels elements i arrencada dels comptadors */
  // Elements de les pàgines noves que també apareixen suaument en baixar
  $$('.featured-title, .scroll-hint, .teaser-box > *, .map-card, .legal-box > *').forEach((el) => el.setAttribute('data-reveal', ''));
  const revealables = $$('[data-reveal]');
  if (hasIO && !reduceMotion) {
    const groups = new Map();
    revealables.forEach((el) => {
      const siblings = groups.get(el.parentElement) || [];
      siblings.push(el);
      groups.set(el.parentElement, siblings);
      el.style.transitionDelay = `${Math.min(siblings.length - 1, 5) * 80}ms`;
    });
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('is-visible');
      $$('[data-count]', el).forEach(countUp);
      // Un cop ha aparegut, treu el retard perquè no afecti els efectes en passar-hi per sobre
      setTimeout(() => { el.style.transitionDelay = ''; }, 1200);
      io.unobserve(entry.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-visible'));
  }

  /* Titulars que entren paraula per paraula (data-split): es respecten les etiquetes internes com <em> */
  $$('[data-split]').forEach((el) => {
    let n = 0;
    let last = null;
    const split = (node) => [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          // L'espai entre paraules és un marge de la paraula anterior (no un espai de text) perquè no es perdi
          // si la pàgina que l'allotja (p. ex. Inmovilla) canvia com es mostra el text
          if (/^\s+$/.test(part)) { if (last) last.classList.add('gap'); return; }
          const w = document.createElement('span');
          w.className = 'w';
          w.style.setProperty('--w', n++);
          w.textContent = part;
          last = w;
          frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        split(child);
      }
    });
    el.setAttribute('aria-label', el.textContent.trim());
    split(el);
  });

  /* Blocs que s'animen en entrar a la pantalla sense amagar-se abans (p. ex. la línia del màrqueting) */
  if (hasIO) {
    const io = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    }), { rootMargin: '0px 0px -15% 0px' });
    $$('[data-animate]').forEach((el) => io.observe(el));
  } else {
    $$('[data-animate]').forEach((el) => el.classList.add('is-in'));
  }

  /* Targetes de serveis i màrqueting: llum que segueix el cursor i una lleugera inclinació 3D */
  if (!reduceMotion && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('[data-spotlight]').forEach((card) => {
      const tilt = card.classList.contains('service-card');
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', `${x * 100}%`);
        card.style.setProperty('--my', `${y * 100}%`);
        if (tilt) {
          card.style.setProperty('--rx', `${(0.5 - y) * 6}deg`);
          card.style.setProperty('--ry', `${(x - 0.5) * 6}deg`);
        }
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* Animacions SVG (llançament a cistella i ruta Manresa–Vic): només es mou quan és a la pantalla i si no es demana reduir el moviment */
  $$('.band-hoop, .solvia-route svg').forEach((svg) => {
    if (!svg.pauseAnimations) return;
    svg.pauseAnimations();
    if (reduceMotion || !hasIO) return;
    new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations())))
      .observe(svg);
  });

  /* Màrqueting (escriptori): una «W» uneix les cinc fases, 3 a dalt i 2 a baix */
  const net = $('[data-mk-net]');
  if (net) {
    const svg = $('.mk-net', net);
    const paths = $$('path', svg);
    const icons = $$('.mk-icon-wrap', net);
    const order = [0, 3, 1, 4, 2];   // dalt-esquerra, baix-esquerra, dalt-centre, baix-dreta, dalt-dreta
    const draw = () => {
      if (innerWidth < 1100 || icons.length < 5) return;
      // posicions sense comptar les transformacions de les animacions d'entrada
      const pts = icons.map((ic) => {
        const card = ic.offsetParent;
        return [card.offsetLeft + ic.offsetLeft + ic.offsetWidth / 2, card.offsetTop + ic.offsetTop + ic.offsetHeight / 2];
      });
      const d = order.map((i, k) => `${k ? 'L' : 'M'}${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`).join(' ');
      paths.forEach((p) => p.setAttribute('d', d));
      svg.style.setProperty('--len', Math.ceil(paths[0].getTotalLength()));
      order.forEach((i, k) => icons[i].style.setProperty('--n', k));
    };
    draw();
    addEventListener('resize', draw);
    if (document.fonts) document.fonts.ready.then(draw);
  }

  /* Equip: en tocar o activar la foto amb el teclat, s'amplia i mostra la frase */
  const people = $$('.person');
  people.forEach((person) => {
    const photo = $('[data-person-photo]', person);
    if (!photo) return; // sense frase no hi ha res per obrir
    const toggle = () => {
      const open = !person.classList.contains('is-open');
      people.forEach((p) => {
        p.classList.remove('is-open');
        $('[data-person-photo]', p)?.setAttribute('aria-pressed', 'false');
      });
      person.classList.toggle('is-open', open);
      photo.setAttribute('aria-pressed', String(open));
    };
    photo.addEventListener('click', toggle);
    // Amb la frase oberta, tocar-la (o tocar la foto un altre cop) torna a mostrar les dades
    person.addEventListener('click', (e) => {
      if (person.classList.contains('is-open') && e.target.closest('.person-body')) toggle();
    });
    photo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  /* Ressenyes: carrusel continu en dues files */
  const marquee = $('[data-marquee]');
  if (marquee) {
    const tracks = $$('[data-marquee-track]', marquee);
    const toggleBtn = $('[data-marquee-toggle]', marquee);

    // "Llegeix-la sencera" només quan el text queda retallat
    const setupReadMore = (scope) => $$('.review', scope).forEach((review) => {
      const text = $('[data-review-text] p', review);
      const btn = $('[data-review-more]', review);
      if (!btn) return;
      const more = btn.textContent;
      btn.hidden = text.scrollHeight <= text.clientHeight + 2;
      btn.onclick = () => {
        const open = review.classList.toggle('is-open');
        btn.textContent = open ? btn.dataset.less : more;
        btn.setAttribute('aria-expanded', String(open));
      };
    });

    if (!reduceMotion) {
      tracks.forEach((track) => {
        // Es dupliquen les targetes perquè el moviment sigui continu; la còpia queda oculta per als lectors de pantalla
        [...track.children].forEach((item) => {
          const clone = item.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          $$('button, a', clone).forEach((el) => el.setAttribute('tabindex', '-1'));
          track.appendChild(clone);
        });
      });
      marquee.classList.add('is-ready');
      const setDuration = () => tracks.forEach((track) => {
        track.style.setProperty('--marquee-duration', `${Math.round(track.scrollWidth / 2 / 38)}s`); // ~38 px/s
      });
      setDuration();
      addEventListener('resize', setDuration);
      toggleBtn.addEventListener('click', () => {
        const paused = marquee.classList.toggle('is-paused');
        toggleBtn.setAttribute('aria-label', paused ? marquee.dataset.labelPlay : marquee.dataset.labelPause);
      });
    }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setupReadMore(marquee));
  }

  /* Any actual al peu */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* Passos de Serveis: la teulada taronja recorre els quatre passos segons el scroll (i torna enrere en pujar);
     en arribar al final cau sobre el pas 04 i construeix una casa. Tot depèn només de la posició de scroll. */
  const roofScroller = $('[data-roof-scroller]');
  if (roofScroller) {
    const roof = $('[data-roof]', roofScroller);
    const steps = $$('.roof-step', roof);
    const marker = $('.roof-marker', roof);
    const fill = $('.roof-fill', roof);
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
    const HOUSE = 125;   // alçada del dibuix de la casa (px)
    const pinned = $('.roof-pin', roofScroller);
    const track = $('.roof-track', roof);
    const house = $('.roof-house', roof);
    // Posa la teulada petita i la casa segons el progrés del final f (0–1): la teulada puja, creix i cau sobre les parets
    const finale = (f, hop) => {
      let ty = 0; let sc = 1;
      // quant ha de pujar la teulada respecte del camí perquè quedi exactament sobre les parets
      const LAND = track.offsetTop + marker.offsetTop - parseFloat(getComputedStyle(house).top) - 61;
      if (f > 0.3 && f <= 0.6) { const u = (f - 0.3) / 0.3; const e = u * u * (3 - 2 * u); ty = 150 * e; sc = 1 + 3 * e; }
      else if (f > 0.6) { const u = (f - 0.6) / 0.4; ty = 150 - (150 - LAND) * easeOutBack(u); sc = 4; }
      marker.style.transform = `translateY(${(-(ty + hop)).toFixed(1)}px) scale(${sc.toFixed(3)})`;
      roof.style.setProperty('--w', clamp(f / 0.22).toFixed(3));
      roof.style.setProperty('--d', clamp((f - 0.2) / 0.16).toFixed(3));
      roof.classList.toggle('is-built', f > 0.96);
      roof.classList.toggle('is-finale', f > 0.02);   // en el final, la teulada passa per sobre de les targetes
    };
    // Mòbil i tauleta: la teulada baixa per una línia vertical, de targeta en targeta, al ritme del scroll,
    // i al final construeix la casa sobre el 04 (en pujar, tot es desfà)
    const renderVertical = () => {
      const yOf = (i) => steps[i].offsetTop;
      const y1 = yOf(0);
      const yEnd = yOf(steps.length - 1) - 30;
      const ref = reduceMotion ? 1e6 : innerHeight * 0.62 - roof.getBoundingClientRect().top;
      const my = clamp(ref, y1, yEnd);
      steps.forEach((el, i) => el.classList.toggle('is-on', reduceMotion || ref >= yOf(i) - 90));
      track.style.top = `${y1}px`;
      track.style.height = `${yEnd - y1}px`;
      fill.style.height = `${my - y1}px`;
      marker.style.top = `${my - y1 - 17}px`;   // la teulada és dins la pista, que comença a y1
      house.style.top = `${yEnd - HOUSE}px`;
      const f = reduceMotion ? 1 : clamp((ref - yEnd) / 300);
      fill.style.opacity = (1 - clamp(f / 0.2)).toFixed(2);   // la línia s'esvaeix quan comença la casa (la teulada és dins la pista: no es toca la pista)
      const moving = ref > y1 && ref < yEnd;
      finale(f, moving ? Math.abs(Math.sin(my / 22)) * 7 : 0);
    };
    const render = () => {
      const wide = matchMedia('(min-width: 901px)').matches;
      roof.classList.toggle('is-vertical', !wide);
      if (!wide) { renderVertical(); return; }
      ['top', 'height'].forEach((k) => { track.style[k] = ''; fill.style[k] = ''; }); fill.style.opacity = '';
      marker.style.top = ''; house.style.top = '';
      if (reduceMotion) { steps.forEach((el) => el.classList.add('is-on')); return; }
      const sr = roofScroller.getBoundingClientRect();
      const pin = parseFloat(getComputedStyle(pinned).top) || 0;
      const run = (sr.height - pinned.offsetHeight) * 0.96;
      const p = clamp((pin - sr.top) / Math.max(1, run));
      const t = clamp(p / 0.5);                 // 0–50 %: la teulada recorre el camí
      const f = clamp((p - 0.5) / 0.5);         // 50–100 %: la casa es construeix
      steps.forEach((el, i) => el.classList.toggle('is-on', p > 0.02 && t >= i / 3 - 0.001));
      fill.style.width = `${(t * 100).toFixed(2)}%`;
      const hop = t < 1 && p > 0.02 ? Math.abs(Math.sin(t * Math.PI * 6)) * 7 : 0;   // petits salts mentre avança
      marker.style.left = `${(t * 100).toFixed(2)}%`;
      finale(f, hop);
    };
    addEventListener('scroll', render, { passive: true });
    addEventListener('resize', render);
    addEventListener('load', render);
    render();
  }

  /* Cintes en moviment (data-swipe-marquee): avancen soles i es poden passar més ràpid lliscant amb el dit o el ratolí */
  $$('[data-swipe-marquee]').forEach((box) => {
    const speed = Number(box.dataset.swipeMarquee) || 50;   // px per segon
    const half = () => box.scrollWidth / 2;
    let hold = false; let release; let pos = 0; let last = performance.now(); let ready = false; let onScreen = true;
    const stop = () => { hold = true; clearTimeout(release); };
    const go = (ms) => { clearTimeout(release); release = setTimeout(() => { hold = false; pos = box.scrollLeft; }, ms); };
    box.addEventListener('touchstart', stop, { passive: true });
    box.addEventListener('touchend', () => go(1500), { passive: true });
    box.addEventListener('touchcancel', () => go(1500), { passive: true });
    box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') stop(); });
    addEventListener('pointerup', () => { if (hold) go(1200); });
    box.addEventListener('mouseenter', stop);
    box.addEventListener('mouseleave', () => go(300));
    box.addEventListener('wheel', () => { stop(); go(1200); }, { passive: true });
    box.addEventListener('scroll', () => {
      const h = half();
      if (!h) return;
      if (box.scrollLeft >= h) box.scrollLeft -= h; else if (box.scrollLeft <= 0) box.scrollLeft += h;
      if (hold) pos = box.scrollLeft;
    }, { passive: true });
    if (hasIO) new IntersectionObserver((es) => { onScreen = es.some((e) => e.isIntersecting); }).observe(box);
    const tick = (now) => {
      const dt = Math.min(64, now - last); last = now;
      const h = half();
      if (h && !ready) { ready = true; pos = h * 0.25; box.scrollLeft = pos; }
      if (ready && !hold && onScreen && !reduceMotion) {
        pos += speed * dt / 1000;
        if (pos >= h) pos -= h;
        box.scrollLeft = pos;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* Paral·laxi suau d'elements decoratius (data-parallax): es mouen més lents que la pàgina */
  const parallax = $$('[data-parallax]');
  if (parallax.length && !reduceMotion) {
    const move = () => parallax.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      el.style.translate = `0 ${Math.round(r.top * -0.18)}px`;
    });
    addEventListener('scroll', move, { passive: true });
    move();
  }

  /* Barra de progrés de lectura (fina, taronja) sota la capçalera */
  const bar = document.createElement('div');
  bar.className = 'read-progress';
  bar.setAttribute('aria-hidden', 'true');
  header.appendChild(bar);
  const onProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0})`;
  };
  addEventListener('scroll', onProgress, { passive: true });
  addEventListener('resize', onProgress);
  onProgress();

  /* Transició suau entre pàgines: la pàgina s'esvaeix en sortir i entra pujant */
  if (!reduceMotion) {
    addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.target && a.target !== '_self') return;
      if (a.origin !== location.origin || a.hasAttribute('download')) return;
      if (a.pathname === location.pathname && a.search === location.search) return; // ancora a la mateixa pàgina
      e.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(() => { location.href = a.href; }, 260);
    });
  }
})();
