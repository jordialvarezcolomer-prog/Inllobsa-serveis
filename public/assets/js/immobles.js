/* Immobles: cercador, destacats, llistat i fitxa. Llegeix /api/immobles (XML d'Inmovilla). */
(() => {
  'use strict';
  const dataEl = document.getElementById('il-data');
  if (!dataEl) return;
  const { lang, p: T, site, urls } = JSON.parse(dataEl.textContent);
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const nf = new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'ca-ES');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

  /* ---- Dades ---------------------------------------------------------------- */
  let promise;
  const load = () => (promise ||= fetch('/api/immobles').then((r) => {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then((j) => j.items));

  const GROUPS = { habitatge: ['pis', 'casa'], 'local-nau': ['local', 'nau'] };
  const isRentMode = (op) => op === 'llogar';
  const price = (p, op) => {
    const rent = isRentMode(op) || (!p.sell && p.rent);
    const v = rent ? p.preuA : p.preuV;
    if (p.consultar || !v) return T.onRequest;
    return `${nf.format(v)} €${rent ? ` <small>${esc(T.perMonth)}</small>` : ''}`;
  };
  const priceNum = (p, op) => {
    const rent = isRentMode(op) || (!p.sell && p.rent);
    return p.consultar ? 0 : (rent ? p.preuA : p.preuV) || 0;
  };
  // El preu «compta» fins al seu valor quan entra la targeta
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const countUp = (el, delay) => {
    const target = Number(el.dataset.n);
    if (!target || reduceMotion) return;
    const suffix = el.querySelector('small');
    const tail = suffix ? ` <small>${suffix.innerHTML}</small>` : '';
    const t0 = performance.now() + delay;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1100));
      const e = 1 - Math.pow(1 - k, 4);
      el.innerHTML = `${nf.format(Math.round(target * e))} €${tail}`;
      if (k < 1) requestAnimationFrame(step);
    };
    el.innerHTML = `0 €${tail}`;
    requestAnimationFrame(step);
  };
  // Cada targeta entra (cortina a la foto, text que puja, preu que compta) just quan es veu a la pantalla,
  // també les que queden fora i s'hi arriba baixant o lliscant. Fins llavors queden amagades.
  const revealCards = (els) => {
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-shown')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting)
        .sort((a, b) => (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left))
        .forEach((en, n) => {
          const el = en.target;
          io.unobserve(el);
          const k = Math.min(n, 5);
          el.style.setProperty('--i', k);
          el.classList.add('is-new');
          const pr = el.querySelector('.prop-price');
          if (pr) countUp(pr, k * 90 + 620);
        });
    }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
    els.forEach((el) => io.observe(el));
  };
  const typeName = (p) => T.typeNames[p.tipo] || p.tipo;
  const title = (p) => `${typeName(p)} – ${p.ciutat}`;
  const detailHref = (p) => `${urls.detail}?ref=${encodeURIComponent(p.ref)}${p._op ? '' : ''}`;
  const num = (n) => (n ? nf.format(n) : '0');
  // Inmovilla en serveix una versió petita (400 px) de cada foto: «29-1.jpg» → «29-1s.jpg»
  const small = (u) => String(u).replace(/(\d)(\.\w+)$/, '$1s$2');

  // Només les dades que tenen sentit: un pàrquing no ensenya «Hab. 0»
  const specs = (p) => {
    const rows = [[esc(T.ref), esc(p.ref)], [esc(T.m2).replace('M²', 'M<sup>2</sup>'), p.m2 && num(p.m2)], [esc(T.hab), p.hab && num(p.hab)], [esc(T.wc), p.banys && num(p.banys)]];
    return `<dl class="prop-specs">${rows.filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  };

  const card = (p, op, tag = 'li') => `
    <${tag} class="prop">
      <a class="prop-link" href="${detailHref(p)}" aria-label="${esc(title(p))}${p.zona ? `, ${esc(p.zona)}` : ''} · ${esc(T.ref)} ${esc(p.ref)}">
        <span class="prop-media">
          <span class="prop-photo" style="background-image:url('${esc(small(p.fotos[0]))}')">
            <img class="ph1" src="${esc(p.fotos[0])}" alt="" loading="lazy" decoding="async" width="640" height="480">
            ${p.fotos[1] ? `<img class="ph2" data-src="${esc(p.fotos[1])}" alt="" decoding="async" width="640" height="480">` : ''}
            ${p.m2 ? `<span class="cota" aria-hidden="true"><b>${num(p.m2)} m²</b></span>` : ''}
            <span class="prop-arrow" aria-hidden="true"><svg class="icon"><use href="#i-arrow"/></svg></span>
          </span>
          <span class="prop-more">${esc(T.moreInfo)}</span>
        </span>
        <span class="prop-title serif">${esc(title(p))}</span>
        ${p.zona && !/^catalu/i.test(p.zona) ? `<span class="prop-zone">${esc(p.zona.replace(/´/g, "'"))}</span>` : ''}
        <span class="prop-price serif" data-n="${priceNum(p, op)}">${price(p, op)}</span>
      </a>
      ${specs(p)}
    </${tag}>`;

  // La segona foto de cada targeta només es descarrega la primera vegada que s'hi passa el cursor
  document.addEventListener('pointerover', (e) => {
    const card = e.target.closest && e.target.closest('.prop');
    const img = card && card.querySelector('.ph2[data-src]');
    if (img) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
  });

  // Canvi d'idioma: es conserven els filtres de l'URL (llistat) o la referència (fitxa)
  $$('[data-lang-switch]').forEach((a) => a.addEventListener('click', () => { if (location.search) a.search = location.search; }));

  /* ---- Interruptor Comprar / Llogar ----------------------------------------- */
  const setupToggle = (root, onChange) => {
    const btn = $('.op-switch', root);
    const input = $('input[name="op"]', root);
    const set = (op, silent) => {
      input.value = op;
      btn.setAttribute('aria-checked', String(op === 'llogar'));
      root.dataset.op = op;
      if (!silent && onChange) onChange(op);
    };
    btn.addEventListener('click', () => set(input.value === 'llogar' ? 'comprar' : 'llogar'));
    $('.op-buy', root).addEventListener('click', () => set('comprar'));
    $('.op-rent', root).addEventListener('click', () => set('llogar'));
    set(input.value, true);
    return set;
  };

  const fillCities = (select, items, selected) => {
    const counts = {};
    items.forEach((p) => { counts[p.ciutat] = (counts[p.ciutat] || 0) + 1; });
    Object.keys(counts).sort((a, b) => a.localeCompare(b, lang)).forEach((c) => {
      const o = document.createElement('option');
      o.value = c; o.textContent = c; select.appendChild(o);
    });
    if (selected) select.value = selected;
  };

  /* ---- Cercador de la portada ------------------------------------------------ */
  const finder = $('[data-finder]');
  if (finder) {
    setupToggle($('[data-op-toggle]', finder), (op) => document.dispatchEvent(new CustomEvent('il:op', { detail: op })));
    load().then((items) => fillCities($('[data-city-select]', finder), items)).catch(() => {});
    finder.addEventListener('submit', () => {
      // No s'envien camps buits perquè la URL quedi neta
      $$('select, input[name="ref"]', finder).forEach((el) => { if (!el.value) el.disabled = true; });
    });
  }

  // En tornar enrere amb el navegador, els camps buits del cercador es tornen a activar
  addEventListener('pageshow', () => { if (finder) $$('select, input', finder).forEach((el) => { el.disabled = false; }); });

  /* ---- Plànol de la portada: cada estança diu quants immobles hi ha ara mateix ------------------------------ */
  const plan = $('.plan');
  if (plan) {
    load().then((items) => {
      [['[data-plan-buy]', 'sell'], ['[data-plan-rent]', 'rent']].forEach(([sel, key]) => {
        const el = $(sel, plan);
        const tpl = plan.parentElement.dataset[key];
        const n = items.filter((p) => p[key]).length;
        if (el && tpl && n) el.textContent = fill(tpl, { n });
      });
    }).catch(() => {});
  }

  /* ---- Promoció: banner a pantalla completa. Fotos de l'immoble cada 3 s, preu i dades en directe;
          s'amaga sol si l'immoble ja no és a Inmovilla ------------------------------------------------- */
  const promo = $('[data-promo]');
  if (promo) {
    load().then((items) => {
      const p = items.find((x) => String(x.ref) === promo.dataset.ref);
      // Sense promoció no hi ha vídeo a sota: la capçalera torna a ser blanca i fixa
      if (!p) { promo.hidden = true; document.body.classList.remove('is-home'); return; }
      // La promoció té diversos pisos: s'ensenya «A partir de» el preu més baix de tots els de la mateixa promoció
      const group = p.promo ? items.filter((x) => x.promo === p.promo && x.sell && x.preuV) : [];
      const low = group.length ? Math.min(...group.map((x) => x.preuV)) : 0;
      $('[data-promo-label]', promo).textContent = low ? T.from : (p.sell ? T.detail.salePrice : T.detail.rentPrice);
      $('[data-promo-price]', promo).innerHTML = low ? `${nf.format(low)} €` : price(p, p.sell ? 'comprar' : 'llogar');
      // El preu «compta» fins al seu valor en obrir la portada
      if (low) { const pe = $('[data-promo-price]', promo); pe.dataset.n = low; countUp(pe, 1300); }
      // «Descobreix-la» porta a la llista dels pisos d'aquesta promoció
      if (p.promo) $$('a[href]', promo).forEach((a) => { a.href = `${urls.list}?promo=${encodeURIComponent(p.promo)}`; });

      // El vídeo de la promoció es reprodueix en bucle; si el navegador n'impedeix l'autoreproducció, es queda el cartell (foto)
      const vid = $('.promo-video', promo);
      if (vid) {
        // La versió lleugera del mòbil la tria el mateix HTML (<source media>); aquí només es força amb l'estalvi de dades
        const lite = navigator.connection && navigator.connection.saveData;
        if (lite && vid.dataset.mobile) { vid.src = vid.dataset.mobile; vid.load(); }
        if (reduceMotion) vid.removeAttribute('autoplay'); else { const pl = vid.play(); if (pl && pl.catch) pl.catch(() => {}); }
        // Lleuger paral·laxi en baixar
        if (!reduceMotion) {
          const wrap = $('[data-promo-slides]', promo);
          const content = $('.promo-content', promo);
          addEventListener('scroll', () => {
            if (scrollY > 1400) return;
            wrap.style.transform = `translateY(${Math.round(scrollY * 0.12)}px) scale(${(1 + scrollY * 0.00012).toFixed(4)})`;
            // El text puja una mica més lent i s'esvaeix mentre la pàgina avança
            content.style.transform = `translateY(${Math.round(scrollY * 0.22)}px)`;
            content.style.opacity = Math.max(0, 1 - scrollY / (innerHeight * 0.75)).toFixed(3);
          }, { passive: true });
        }
      }
    }).catch(() => {});
  }

  /* ---- Destacats (carrusel) -------------------------------------------------- */
  const featured = $('[data-featured]');
  if (featured) {
    const track = $('[data-track]', featured);
    load().then((items) => {
      // Els destacats segueixen l'interruptor Comprar / Llogar del cercador
      let op = 'comprar';
      const pickFor = (o) => items
        .filter((p) => p.fotos.length >= 1 && (o === 'llogar' ? p.rent && p.preuA : p.sell && p.preuV))
        .sort((a, b) => (b.destacat - a.destacat) || String(b.data).localeCompare(String(a.data)))
        .slice(0, 9);
      // Cada targeta entra quan es veu (també lliscant en horitzontal al mòbil); abans queden amagades
      const fill = (o) => {
        track.innerHTML = pickFor(o).map((p) => card(p, o)).join('') || `<li class="carousel-msg">${esc(T.none)}</li>`;
        track.scrollLeft = 0;
        revealCards([...track.querySelectorAll('.prop')]);
        update();
      };
      document.addEventListener('il:op', (e) => {
        if (e.detail === op) return;
        op = e.detail;
        track.classList.add('is-swapping');
        setTimeout(() => { fill(op); track.classList.remove('is-swapping'); }, 220);
      });
      const step = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 17 : 360);
      const update = () => {
        $('[data-prev]', featured).disabled = track.scrollLeft < 4;
        $('[data-next]', featured).disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      };
      $('[data-prev]', featured).addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
      $('[data-next]', featured).addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
      track.addEventListener('scroll', update, { passive: true });
      addEventListener('resize', update);
      fill(op);
    }).catch(() => { track.innerHTML = `<li class="carousel-msg">${esc(T.error)}</li>`; });
  }

  /* ---- Llistat ---------------------------------------------------------------- */
  const listing = $('[data-listing]');
  const form = $('[data-listing-form]');
  if (listing && form) {
    const grid = $('[data-grid]', listing);
    const countEl = $('[data-count]', listing);
    const none = $('[data-none]', listing);
    const moreBtn = $('[data-more]', listing);
    const PAGE = 12;
    let items = [];
    let shown = PAGE;
    const state = { op: 'comprar', tipus: '', poblacio: '', ref: '', sup: '', hab: '', banys: '', car: [], promo: '' };

    // Característiques (casella per cadascuna)
    const featBox = $('[data-features]', form);
    featBox.innerHTML = Object.entries(T.featureNames).map(([k, label]) =>
      `<label class="check"><input type="checkbox" value="${esc(k)}"><span>${esc(label)}</span></label>`).join('');

    const setChips = (name, v) => $$(`[data-chips="${name}"] button`, form).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));

    // Llegeix l'estat de la URL
    const qs = new URLSearchParams(location.search);
    ['op', 'tipus', 'poblacio', 'ref', 'sup', 'hab', 'banys', 'promo'].forEach((k) => { if (qs.get(k)) state[k] = qs.get(k); });
    if (qs.get('car')) state.car = qs.get('car').split(',');
    if (state.op !== 'llogar') state.op = 'comprar';

    const setOp = setupToggle($('[data-op-toggle]', form), (op) => { state.op = op; apply(); });
    setOp(state.op, true);

    const toForm = () => {
      form.tipus.value = state.tipus; form.ref.value = state.ref; form.sup.value = state.sup;
      form.poblacio.value = state.poblacio;
      setChips('hab', state.hab); setChips('banys', state.banys);
      $$('input[type=checkbox]', featBox).forEach((c) => { c.checked = state.car.includes(c.value); });
    };
    const fromForm = () => {
      state.tipus = form.tipus.value; state.poblacio = form.poblacio.value;
      state.ref = form.ref.value.trim(); state.sup = form.sup.value;
      state.car = $$('input[type=checkbox]:checked', featBox).map((c) => c.value);
    };

    const matches = (p) => {
      if (state.op === 'llogar' ? !p.rent : !p.sell) return false;
      if (state.promo && p.promo !== state.promo) return false;
      if (state.tipus) {
        const list = GROUPS[state.tipus] || [state.tipus];
        if (!list.includes(p.tipus)) return false;
      }
      if (state.poblacio && p.ciutat !== state.poblacio) return false;
      if (state.ref && !String(p.ref).toLowerCase().includes(state.ref.toLowerCase())) return false;
      if (state.sup && p.m2 < Number(state.sup)) return false;
      if (state.hab && p.hab < Number(state.hab)) return false;
      if (state.banys && p.banys < Number(state.banys)) return false;
      return state.car.every((f) => p.features.includes(f));
    };

    let lastKey = '';
    let lastShown = 0;
    let pending;
    const render = () => {
      clearTimeout(pending);
      // Si ja hi ha immobles i canvien els filtres, els vells se'n van amb un fos abans que entrin els nous
      if (grid.children.length && JSON.stringify(state) !== lastKey) {
        grid.classList.add('is-leaving');
        pending = setTimeout(paint, 230);
      } else paint();
    };
    const paint = () => {
      grid.classList.remove('is-leaving');
      const note = $('[data-promo-note]', listing);
      if (note) note.hidden = !state.promo;
      const result = items.filter(matches)
        .sort((a, b) => (b.destacat - a.destacat) || String(b.data).localeCompare(String(a.data)));
      const key = JSON.stringify(state);
      // En canviar els filtres entren tots els immobles; en «Veure'n més», només els nous
      const start = key === lastKey ? lastShown : 0;
      countEl.textContent = result.length === 1 ? T.results1 : fill(T.resultsN, { n: nf.format(result.length) });
      if (key !== lastKey) { countEl.classList.remove('is-pop'); void countEl.offsetWidth; countEl.classList.add('is-pop'); }
      grid.innerHTML = result.slice(0, shown).map((p) => card(p, state.op)).join('');
      const cards = [...grid.children];
      cards.slice(0, start).forEach((el) => el.classList.add('is-shown'));   // les que ja hi eren no tornen a entrar
      revealCards(cards.slice(start));
      lastKey = key;
      lastShown = Math.min(shown, result.length);
      none.hidden = result.length > 0;
      moreBtn.hidden = result.length <= shown;
      // «Esborrar filtres» també a la vista quan hi ha resultats, no només quan no n'hi ha cap
      const filtered = ['tipus', 'poblacio', 'ref', 'sup', 'hab', 'banys'].some((k) => state[k]) || state.car.length > 0;
      $('[data-clear-row]', listing).hidden = !filtered || !result.length;
    };

    const syncUrl = () => {
      const q = new URLSearchParams();
      Object.entries(state).forEach(([k, v]) => { if (k === 'op' ? v === 'llogar' : (Array.isArray(v) ? v.length : v)) q.set(k, Array.isArray(v) ? v.join(',') : v); });
      history.replaceState(null, '', q.toString() ? `?${q}` : location.pathname);
    };
    function apply() { shown = PAGE; fromForm(); syncUrl(); render(); }

    form.addEventListener('submit', (e) => { e.preventDefault(); apply(); $('.results', document)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    form.addEventListener('change', apply);
    let t; form.ref.addEventListener('input', () => { clearTimeout(t); t = setTimeout(apply, 250); });
    $$('[data-chips] button', form).forEach((b) => b.addEventListener('click', () => {
      const name = b.closest('[data-chips]').dataset.chips;
      state[name] = state[name] === b.dataset.v ? '' : b.dataset.v;
      setChips(name, state[name]); apply();
    }));
    moreBtn.addEventListener('click', () => { shown += PAGE; render(); });
    const promoClear = $('[data-promo-clear]', listing);
    if (promoClear) promoClear.addEventListener('click', () => { state.promo = ''; apply(); });
    $$('[data-clear]', listing).forEach((b) => b.addEventListener('click', () => {
      Object.assign(state, { tipus: '', poblacio: '', ref: '', sup: '', hab: '', banys: '', car: [], promo: '' });
      toForm(); apply();
    }));

    load().then((data) => {
      items = data;
      fillCities(form.poblacio, items, state.poblacio);
      // En tornar d'una fitxa: mateixos immobles carregats i mateix punt de la pàgina
      let saved;
      const nav = performance.getEntriesByType('navigation')[0];
      try { if (nav && nav.type === 'back_forward') saved = JSON.parse(sessionStorage.getItem('il-list') || 'null'); } catch { /* sense emmagatzematge */ }
      if (saved && saved.q === location.search) shown = saved.shown; else saved = null;
      toForm(); render();
      if (saved) {
        [...grid.children].forEach((el) => el.classList.add('is-shown'));
        const at = () => scrollTo({ top: saved.y, behavior: 'instant' });
        at(); requestAnimationFrame(at);
      }
      addEventListener('pagehide', () => {
        try { sessionStorage.setItem('il-list', JSON.stringify({ q: location.search, y: Math.round(scrollY), shown })); } catch { /* sense emmagatzematge */ }
      });
    }).catch(() => { countEl.textContent = T.error; });
  }

  /* ---- «Tornar als immobles»: si es ve del llistat, hi torna amb els mateixos filtres i al mateix punt -------- */
  const back = $('.detail-back a');
  if (back) back.addEventListener('click', (e) => {
    try {
      const from = new URL(document.referrer);
      if (from.origin === location.origin && from.pathname === urls.list && history.length > 1) { e.preventDefault(); history.back(); }
    } catch { /* sense referent: enllaç normal */ }
  });

  /* ---- Fitxa ------------------------------------------------------------------ */
  const detail = $('[data-detail]');
  if (detail) {
    const body = $('[data-detail-body]', detail);
    const ref = new URLSearchParams(location.search).get('ref');
    const notFound = () => {
      body.innerHTML = `<div class="results-none"><p>${esc(T.detail.notFound)}</p><a class="btn btn-primary btn-sm" href="${urls.list}">${esc(T.detail.other)}</a></div>`;
    };
    load().then((items) => {
      const p = items.find((x) => String(x.ref) === ref);
      if (!p) return notFound();
      const op = p.sell ? 'comprar' : 'llogar';
      document.title = `${title(p)} · ${T.ref} ${p.ref} | Inllobsa`;
      // Sota el preu: fila destacada (Ref. / M² / Hab. / WC) i, a sota, la resta de dades de l'immoble
      const facts = [
        [T.detail.usable, p.m2u && p.m2u !== p.m2 && `${num(p.m2u)} m²`],
        [T.detail.plot, p.parcela && `${num(p.parcela)} m²`],
        [T.detail.floor, p.planta], [T.detail.year, p.any], [T.detail.state, T.states[p.estat] || ''],
        [T.detail.energy, p.energia && p.energia !== '0' && p.energia],
      ].filter(([, v]) => v);
      const prices = [];
      if (p.sell) prices.push(`<p class="detail-price serif"><span class="detail-label">${esc(T.detail.salePrice)}</span> ${price(p, 'comprar')}</p>`);
      if (p.rent) prices.push(`<p class="detail-price serif"><span class="detail-label">${esc(T.detail.rentPrice)}</span> ${price(p, 'llogar')}</p>`);
      const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(fill(T.detail.waMsg, { ref: p.ref, title: title(p) }))}`;
      const mail = `mailto:${site.email}?subject=${encodeURIComponent(fill(T.detail.mailSubject, { ref: p.ref }))}`;
      const map = p.lat && p.lng ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : '';
      // La descripció s'ensenya en català quan la web és en català (si Inmovilla no la té, en castellà)
      const desc = ((lang === 'ca' && p.descCa) || p.desc || '').split(/\n+/).filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join('');
      // Altres immobles semblants: mateixa operació i tipus, primer la mateixa població i el preu més proper
      const val = (x) => (op === 'llogar' ? x.preuA : x.preuV) || 0;
      const similar = items.filter((x) => x !== p && x.tipus === p.tipus && val(x))
        .sort((x, y) => ((y.ciutat === p.ciutat) - (x.ciutat === p.ciutat)) || Math.abs(val(x) - val(p)) - Math.abs(val(y) - val(p))).slice(0, 3);
      body.innerHTML = `
        <div class="detail-grid">
          <div class="gallery" data-gallery>
            <div class="gallery-main">
              <img src="${esc(p.fotos[0])}" alt="${esc(title(p))}" data-main>
              <button class="carousel-arrow carousel-prev" type="button" aria-label="${esc(T.prev)}" data-gprev></button>
              <button class="carousel-arrow carousel-next" type="button" aria-label="${esc(T.next)}" data-gnext></button>
              <span class="gallery-count" data-gcount></span>
            </div>
            <ul class="gallery-thumbs">${p.fotos.map((f, i) => `<li><button type="button" data-i="${i}" aria-label="${esc(T.detail.openPhoto)} ${i + 1}"><img src="${esc(small(f))}" alt="" loading="lazy" width="96" height="72"></button></li>`).join('')}</ul>
          </div>
          <aside class="detail-side">
            <p class="kicker">${esc(p.zona)}${p.zona ? ' · ' : ''}${esc(p.ciutat)}</p>
            <h1 class="detail-title serif">${esc(title(p))}</h1>
            ${prices.join('')}
            ${specs(p)}
            ${facts.length ? `<dl class="detail-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
            <div class="detail-contact">
              <h2 class="serif">${esc(T.detail.contactTitle)}</h2>
              <p>${esc(T.detail.contactText)}</p>
              <div class="contact-icons">
                <a class="icon-btn icon-btn--wa" href="${wa}" target="_blank" rel="noopener" aria-label="${esc(T.detail.whatsapp)}" title="${esc(T.detail.whatsapp)}"><svg class="icon" aria-hidden="true"><use href="#i-whatsapp"/></svg></a>
                <a class="icon-btn icon-btn--tel" href="tel:${esc(site.phoneHref)}" aria-label="${esc(T.detail.call)} ${esc(site.phone)}" title="${esc(T.detail.call)} ${esc(site.phone)}"><svg class="icon" aria-hidden="true"><use href="#i-phone"/></svg></a>
                <a class="icon-btn icon-btn--mail" href="${mail}" aria-label="${esc(T.detail.email)}" title="${esc(T.detail.email)}"><svg class="icon" aria-hidden="true"><use href="#i-mail"/></svg></a>
              </div>
            </div>
          </aside>
        </div>
        <div class="detail-info">
          ${p.features.length ? `<section><h2 class="serif">${esc(T.features)}</h2><ul class="tags">${p.features.map((f) => `<li class="tag">${esc(T.featureNames[f] || f)}</li>`).join('')}</ul></section>` : ''}
          ${desc ? `<section><h2 class="serif">${esc(T.detail.description)}</h2><div class="detail-desc">${desc}</div></section>` : ''}
          ${map ? `<p><a class="text-link" href="${map}" target="_blank" rel="noopener">${esc(T.detail.map)}</a></p>` : ''}
        </div>
        ${similar.length ? `<section class="similar"><h2 class="serif">${esc(T.detail.similar)}</h2><ul class="prop-grid">${similar.map((x) => card(x, op)).join('')}</ul></section>` : ''}`;
      revealCards($$('.similar .prop', body));

      // Galeria
      let i = 0;
      const main = $('[data-main]', body);
      const count = $('[data-gcount]', body);
      const thumbs = $$('.gallery-thumbs button', body);
      const go = (n) => {
        i = (n + p.fotos.length) % p.fotos.length;
        main.classList.remove('is-swap'); void main.offsetWidth; main.classList.add('is-swap');
        main.src = p.fotos[i];
        count.textContent = `${i + 1} / ${p.fotos.length}`;
        thumbs.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
        // Es desplaça només la tira de miniatures, mai la pàgina
        const li = thumbs[i] && thumbs[i].parentElement;
        if (li) li.parentElement.scrollTo({ left: li.offsetLeft - (li.parentElement.clientWidth - li.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
      };
      $('[data-gprev]', body).addEventListener('click', () => go(i - 1));
      $('[data-gnext]', body).addEventListener('click', () => go(i + 1));
      thumbs.forEach((b) => b.addEventListener('click', () => go(Number(b.dataset.i))));
      if (p.fotos.length < 2) $$('.carousel-arrow, .gallery-thumbs', body).forEach((el) => { el.hidden = true; });
      go(0);

      // Passar fotos amb el dit o el ratolí (arrossegar), amb el gest horitzontal del trackpad i amb les fletxes del teclat
      const stage = $('.gallery-main', body);
      let x0 = null; let y0 = 0; let dragged = false;
      stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; dragged = false; });
      stage.addEventListener('pointermove', (e) => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) { dragged = true; main.style.transform = `translateX(${dx * 0.35}px)`; }
      });
      const end = (e) => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        x0 = null; main.style.transform = '';
        if (dragged && Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
      };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', () => { x0 = null; main.style.transform = ''; });
      stage.addEventListener('pointerleave', (e) => { if (x0 !== null) end(e); });
      stage.addEventListener('dragstart', (e) => e.preventDefault());
      let wheelLock = false;
      stage.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaX) < 24 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
        e.preventDefault();
        if (wheelLock) return;
        wheelLock = true; setTimeout(() => { wheelLock = false; }, 450);
        go(i + (e.deltaX > 0 ? 1 : -1));
      }, { passive: false });
      addEventListener('keydown', (e) => {
        if (e.target.closest && e.target.closest('input, select, textarea')) return;
        if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1);
      });
    }).catch(() => { body.innerHTML = `<p class="results-count serif">${esc(T.error)}</p>`; });
  }
})();
