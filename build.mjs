// Genera les versions en català (/) i castellà (/es/) a partir de src/template.html
// i dels fitxers de dades de src/. Sense dependències: `node build.mjs`.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, 'public');
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const template = read('src/template.html');
const site = json('src/site.json');
const team = json('src/team.json');
const reviews = json('src/reviews.json');
const promo = json('src/promo.json');
const langs = { ca: json('src/i18n/ca.json'), es: json('src/i18n/es.json') };

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const digits = (s) => String(s).replace(/\D/g, '');
// Icona en mapa de bits que s'acoloreix amb CSS (color actual)
const maskStyle = (url) => `-webkit-mask-image:url(${url});mask-image:url(${url})`;
const waLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

const stamps = new Map();
const stamp = (file) => {
  if (!stamps.has(file)) stamps.set(file, createHash('sha1').update(readFileSync(join(out, file))).digest('hex').slice(0, 8));
  return stamps.get(file);
};

function lookup(path, scopes, optional = false) {
  for (const scope of scopes) {
    const value = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
    if (value !== undefined) return value;
  }
  if (optional) return undefined;
  throw new Error(`Clau inexistent: ${path}`);
}

// Troba el bloc {{#tag path}} … {{/tag}} més extern, tenint en compte els blocs niats.
function nextBlock(tpl, tag) {
  const open = new RegExp(`\\{\\{#${tag} ([\\w.]+)\\}\\}`, 'g');
  const m = open.exec(tpl);
  if (!m) return null;
  const token = new RegExp(`\\{\\{(#${tag} [\\w.]+|\\/${tag})\\}\\}`, 'g');
  token.lastIndex = m.index + m[0].length;
  let depth = 1, t;
  while ((t = token.exec(tpl))) {
    depth += t[1].startsWith('#') ? 1 : -1;
    if (depth === 0) {
      return { start: m.index, end: token.lastIndex, path: m[1], body: tpl.slice(m.index + m[0].length, t.index) };
    }
  }
  throw new Error(`Bloc {{#${tag} ${m[1]}}} sense tancar`);
}

function render(tpl, scopes) {
  // {{#each path}} … {{/each}}: `this.x` és l'element actual, `this` sol per a llistes de text,
  // {{@num}} és l'índex (01, 02…) i {{@i}} l'índex des de 0. Es poden niuar.
  let b;
  while ((b = nextBlock(tpl, 'each'))) {
    const list = lookup(b.path, scopes);
    if (!Array.isArray(list)) throw new Error(`${b.path} no és una llista`);
    const html = list.map((item, i) => render(
      b.body.replace(/\{\{@num\}\}/g, String(i + 1).padStart(2, '0')).replace(/\{\{@i\}\}/g, String(i)),
      [{ this: item }, ...scopes],
    )).join('');
    tpl = tpl.slice(0, b.start) + html + tpl.slice(b.end);
  }
  // {{#if path}} … {{/if}}: només es mostra si el valor no és buit (una llista buida compta com a buida).
  while ((b = nextBlock(tpl, 'if'))) {
    const v = lookup(b.path, scopes, true);
    const show = Array.isArray(v) ? v.length > 0 : Boolean(v);
    tpl = tpl.slice(0, b.start) + (show ? render(b.body, scopes) : '') + tpl.slice(b.end);
  }
  tpl = tpl.replace(/\{\{\{([\w.@]+)\}\}\}/g, (_, path) => String(lookup(path, scopes)));
  return tpl.replace(/\{\{([\w.@]+)\}\}/g, (_, path) => escape(lookup(path, scopes)));
}

for (const [code, dict] of Object.entries(langs)) {
  const isDefault = code === 'ca';
  const ctx = {
    ...dict,
    hoopSvg: read('src/art/hoop.svg').trim(),
    routeSvg: read('src/art/route.svg').trim(),
    // Il·lustracions animades dels valors (src/art/*.svg), inserides dins l'HTML
    values: {
      ...dict.values,
      // Icona del catàleg (public/assets/img/icons/val-*.png) si n'hi ha; si no, la il·lustració SVG de src/art
      items: dict.values.items.map((it) => ({
        ...it,
        artHtml: existsSync(join(out, `assets/img/icons/val-${it.art}.png`))
          ? `<span class="mask-icon" style="${maskStyle(`/assets/img/icons/val-${it.art}.png`)}" aria-hidden="true"></span>`
          : read(`src/art/${it.art}.svg`).trim(),
      })),
    },
    services: {
      ...dict.services,
      items: dict.services.items.map((it) => ({ ...it, waHref: waLink(site.whatsapp, `${dict.wa.service} ${it.title}`) })),
    },
    site,
    homeAbs: '',
    promo: { ...promo, ...promo[code], href: `${isDefault ? '' : '/es'}/immoble/?ref=${encodeURIComponent(promo.ref)}` },
    immoblesUrl: isDefault ? '/immobles/' : '/es/immobles/',
    typeOptions: [
      ...Object.entries(dict.props.groups).map(([value, label]) => ({ value, label })),
      ...Object.entries(dict.props.types).filter(([k]) => k !== 'altres').map(([value, label]) => ({ value, label })),
    ],
    ilData: JSON.stringify({
      lang: code,
      p: dict.props,
      site: { whatsapp: site.whatsapp, phone: site.phone, phoneHref: site.phoneHref, email: site.email },
      urls: { list: isDefault ? '/immobles/' : '/es/immobles/', detail: isDefault ? '/immoble/' : '/es/immoble/', services: isDefault ? '/serveis/' : '/es/serveis/' },
    }).replace(/</g, '\\u003c'),
    base: isDefault ? '' : '../',
    otherLang: isDefault ? 'es' : 'ca',
    otherHref: isDefault ? 'es/index.html' : '../index.html',
    links: {
      waGeneral: waLink(site.whatsapp, dict.wa.general),
      waValuation: waLink(site.whatsapp, dict.wa.valuation),
    },
    members: team.map((m) => {
      const role = m.role?.[code] || '';
      return {
        ...m,
        role,
        quote: m.quote?.[code] || '',
        alt: m.name ? [m.name, role].filter(Boolean).join(', ') : dict.team.altFallback,
        waHref: m.phone ? waLink(`34${digits(m.phone)}`, dict.wa.person) : '',
      };
    }),
    // Ressenyes repartides en dues files per al carrusel continu
    reviewRows: [0, 1].map((row) => ({
      items: reviews.filter((_, i) => i % 2 === row).map((r) => ({
        ...r,
        initials: r.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase(),
      })),
    })),
  };
  const prefix = isDefault ? '' : '/es';
  const u = {
    home: `${prefix}/`.replace(/^\/\/$/, '/'),
    immobles: `${prefix}/immobles/`,
    immoble: `${prefix}/immoble/`,
    serveis: `${prefix}/serveis/`,
    nosaltres: `${prefix}/nosaltres/`,
    contacte: `${prefix}/contacte/`,
    cookies: `${prefix}/cookies/`,
  };
  Object.assign(ctx, { u, homeAbs: u.home });

  // Pàgines: cada una combina blocs de src/blocks/ (o un fitxer de src/pages/) dins la mateixa capçalera i peu.
  const pages = [
    { slug: '', blocks: ['promo', 'finder', 'featured', 'about-teaser'] },
    { slug: 'serveis', blocks: ['director', 'valoracio', 'services', 'marketing'] },
    { slug: 'nosaltres', blocks: ['hero', 'about', 'values', 'team', 'reviews', 'territory', 'solvia'] },
    { slug: 'contacte', blocks: ['contact', 'map'] },
    { slug: 'immobles', file: 'immobles' },
    { slug: 'immoble', file: 'immoble' },
    { slug: 'cookies', file: 'cookies' },
    { slug: '404', file: '404' },
  ];
  for (const pg of pages) {
    const home = pg.slug === '';
    const depth = home ? (isDefault ? '' : '../') : (isDefault ? '../' : '../../');
    const pageCtx = {
      ...ctx,
      base: depth,
      path: home ? dict.path : `${prefix}/${pg.slug}/`,
      otherHref: home ? (isDefault ? '/es/' : '/') : `${isDefault ? '/es' : ''}/${pg.slug}/`,
      meta: home ? dict.meta : { ...dict.meta, ...(dict.pages?.[pg.slug] || {}), ...(pg.slug.startsWith('immobl') ? { title: dict.props.metaTitle, description: dict.props.metaDescription } : {}) },
      pageTitle: dict.props.pageTitle,
      bodyClass: home ? 'is-home' : `p-${pg.slug}`,
    };
    // Dibuixos compartits (src/partials): teulada del logotip, línia del peu, plànol navegable i edifici de la història
    for (const [k, f] of [['roof', 'roof'], ['footerRoof', 'footer-roof'], ['plan', 'plan'], ['building', 'building']]) {
      pageCtx[k] = render(read(`src/partials/${f}.html`), [pageCtx]).trim();
    }
    // Portada: cada lletra de «obra nova» s'aixeca per separat; la teulada del logotip cobreix l'última paraula
    if (pageCtx.promo) {
      let n = 0;
      const words = pageCtx.promo.big.split(' ');
      pageCtx.promoLetters = words.map((word, w) => `<span class="obra-word">${[...word].map((c) => `<span class="obra-letter"><b style="--i:${n++}">${c}</b></span>`).join('')}${w === words.length - 1 ? `<span class="obra-roof">${pageCtx.roof}</span>` : ''}</span>`).join(' ');
    }
    const main = pg.file
      ? render(read(`src/pages/${pg.file}.html`), [pageCtx])
      : pg.blocks.map((n) => render(read(`src/blocks/${n}.html`), [pageCtx])).join('\n');
    const caPath = `/${pg.slug ? pg.slug + '/' : ''}`;
    let html = render(template, [{ ...pageCtx, main }])
      .replace(/\s*<link rel="preload" as="image"[^>]*>/, '')
      .replace(/<link rel="alternate" hreflang="ca" href="[^"]*">/, `<link rel="alternate" hreflang="ca" href="${site.url}${caPath}">`)
      .replace(/<link rel="alternate" hreflang="es" href="[^"]*">/, `<link rel="alternate" hreflang="es" href="${site.url}/es${caPath}">`)
      .replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/, `<link rel="alternate" hreflang="x-default" href="${site.url}${caPath}">`);
    // Cada CSS/JS porta l'empremta del seu contingut (?v=…): els canvis es veuen sempre, encara que el navegador en guardi còpia
    html = html.replace(/((?:src|href)=")((?:\.\.\/)*)(assets\/(?:css|js)\/[\w.-]+)"/g, (_, attr, up, file) => `${attr}${up}${file}?v=${stamp(file)}"`);
    if (pg.slug === '404') {
      // Pàgina d'error: Cloudflare serveix la 404.html més propera; se serveix des de qualsevol adreça, així que els recursos van des de l'arrel
      html = html.replace(/((?:src|href)="|url\()(?:\.\.\/)+assets\//g, '$1/assets/').replace('</title>', '</title>\n  <meta name="robots" content="noindex">');
      const d404 = isDefault ? out : join(out, code);
      writeFileSync(join(d404, '404.html'), html);
      console.log(`✓ ${join(d404, '404.html').replace(root + '/', '')}`);
      continue;
    }
    const dir = home ? (isDefault ? out : join(out, code)) : join(isDefault ? out : join(out, code), pg.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
    console.log(`✓ ${join(dir, 'index.html').replace(root + '/', '')}`);
  }
}

// Comprovació: les dues llengües han de tenir exactament les mateixes claus.
const keys = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
const [ca, es] = [keys(langs.ca), keys(langs.es)];
const missing = [...ca.filter((k) => !es.includes(k)), ...es.filter((k) => !ca.includes(k))];
if (missing.length) {
  console.error('Claus no coincidents entre ca i es:', missing);
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${['', 'serveis/', 'nosaltres/', 'contacte/', 'immobles/', 'cookies/'].flatMap((slug) => [`/${slug}`, `/es/${slug}`]).map((p) => `  <url>
    <loc>${site.url}${p}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="ca" href="${site.url}${p.replace(/^\/es\//, '/')}"/>
    <xhtml:link rel="alternate" hreflang="es" href="${site.url}${p.startsWith('/es/') ? p : '/es' + p}"/>
  </url>`).join('\n')}
</urlset>
`);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
