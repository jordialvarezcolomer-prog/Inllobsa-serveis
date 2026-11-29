/* Mapa de «On som»: Leaflet + OpenStreetMap, amb el logotip d'Inllobsa com a xinxeta animada.
   Leaflet (carpeta vendor) només es carrega quan el mapa s'acosta a la pantalla. */
(() => {
  'use strict';
  const box = document.querySelector('[data-map]');
  if (!box) return;
  const canvas = box.querySelector('[data-map-canvas]');
  const lat = parseFloat(box.dataset.lat);
  const lng = parseFloat(box.dataset.lng);
  const base = box.dataset.base || '';

  const load = () => new Promise((resolve, reject) => {
    if (window.L) return resolve();
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = `${base}assets/vendor/leaflet/leaflet.css`;
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = `${base}assets/vendor/leaflet/leaflet.js`;
    js.onload = resolve;
    js.onerror = reject;
    document.head.appendChild(js);
  });

  const start = () => load().then(() => {
    const L = window.L;
    const map = L.map(canvas, { center: [lat + 0.0007, lng], zoom: 16, scrollWheelZoom: false, zoomControl: false });
    L.control.zoom({ position: 'topright' }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);
    const icon = L.divIcon({
      className: 'il-pin-wrap',
      iconSize: [0, 0],
      html: `<span class="il-pin"><span class="il-pin-pulse"></span><span class="il-pin-pulse il-pin-pulse--2"></span>
        <span class="il-pin-badge"><img src="${box.dataset.logo}" alt="${box.dataset.logoAlt}" width="96" height="43"></span><span class="il-pin-tail"></span></span>`,
    });
    L.marker([lat, lng], { icon, keyboard: false }).addTo(map);
    box.classList.add('is-ready');
    // La roda del ratolí només amplia el mapa després d'haver-hi fet clic (així no es bloqueja el desplaçament de la pàgina)
    map.on('click', () => map.scrollWheelZoom.enable());
    map.on('mouseout', () => map.scrollWheelZoom.disable());
  }).catch(() => { box.classList.add('is-failed'); });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
    }, { rootMargin: '300px' });
    io.observe(box);
  } else start();
})();
