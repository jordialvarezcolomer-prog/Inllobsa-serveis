/* Bàner de cookies: guarda l'elecció al navegador (localStorage) i avisa la resta de scripts amb l'esdeveniment "il:consent".
   Ara mateix la web no fa servir cookies d'estadística ni de màrqueting; si en el futur s'hi afegeix alguna eina,
   només s'ha de carregar quan window.ilConsent.analytics / .marketing siguin true. */
(() => {
  'use strict';
  const KEY = 'il-cookie-consent';
  const box = document.querySelector('[data-cookie]');
  if (!box) return;
  const $ = (s) => box.querySelector(s);
  const panel = $('[data-cookie-panel]');
  const prefsBtn = $('[data-cookie-prefs]');

  // L'elecció només es recorda durant la visita (sessionStorage): el bàner torna a sortir cada vegada que s'obre la web
  const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
  const write = (v) => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* sense emmagatzematge: s'ignora */ } };

  const apply = (c) => {
    window.ilConsent = { necessary: true, analytics: !!c.analytics, marketing: !!c.marketing };
    document.dispatchEvent(new CustomEvent('il:consent', { detail: window.ilConsent }));
  };
  const show = () => { box.hidden = false; requestAnimationFrame(() => box.classList.add('is-in')); };
  const hide = () => {
    box.classList.remove('is-in');
    setTimeout(() => { box.hidden = true; }, 350);
  };
  const save = (c) => { write({ ...c, ts: Date.now() }); apply(c); hide(); };
  const setPanel = (open) => {
    panel.hidden = !open;
    prefsBtn.setAttribute('aria-expanded', String(open));
  };

  $('[data-cookie-all]').addEventListener('click', () => save({ analytics: true, marketing: true }));
  $('[data-cookie-necessary]').addEventListener('click', () => save({ analytics: false, marketing: false }));
  prefsBtn.addEventListener('click', () => setPanel(panel.hidden));
  $('[data-cookie-save]').addEventListener('click', () => save({
    analytics: $('[data-cookie-cat="analytics"]').checked,
    marketing: $('[data-cookie-cat="marketing"]').checked,
  }));

  // Qualsevol botó amb data-cookie-open (peu de pàgina, política) torna a obrir el bàner amb la selecció actual
  document.querySelectorAll('[data-cookie-open]').forEach((b) => b.addEventListener('click', () => {
    const c = read() || {};
    $('[data-cookie-cat="analytics"]').checked = !!c.analytics;
    $('[data-cookie-cat="marketing"]').checked = !!c.marketing;
    setPanel(true);
    show();
  }));

  const saved = read();
  if (saved) apply(saved); else show();
})();
