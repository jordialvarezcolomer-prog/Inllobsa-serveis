# Inllobsa · Landing page corporativa (CA / ES)

Landing page corporativa d'Inllobsa, immobiliària de Manresa des de 1977.
Presenta l'empresa, els serveis, l'equip i els canals de contacte. **No és un portal d'immobles**:
no mostra pisos, preus ni cercadors.

- Català (idioma per defecte): `/`
- Castellà: `/es/`

## Veure-la

- **Ràpid, sense instal·lar res:** descarregueu la carpeta `public/` i arrossegueu-la a https://app.netlify.com/drop.
  En pocs segons tindreu una URL pública de prova.
- **Desplegament continu:** a Netlify, *Add new site → Import an existing project → GitHub*, trieu aquest repositori
  i la branca. El fitxer `netlify.toml` ja indica l'ordre de build (`node build.mjs`) i la carpeta que es publica (`public`).
- **En local:** `node build.mjs && cd public && python3 -m http.server`, i obriu http://localhost:8000.

Per replicar la web (igual o per a una altra empresa), vegeu `docs/REPLICAR.md`.

## Versió en un sol fitxer

Per enganxar o pujar la web on no es poden afegir fitxers a part:

```bash
node build.mjs && node tools/standalone.mjs
```

Es creen `standalone/inllobsa-ca.html` i `standalone/inllobsa-es.html` (uns 0,9 MB cadascun), amb els estils,
el JavaScript i les imatges a dins. El selector d'idioma de cada fitxer enllaça a l'altre, així que s'han de
publicar tots dos amb aquests noms i a la mateixa carpeta. Les fonts tipogràfiques es carreguen de Google Fonts.

## Estructura

```
src/
  template.html     Plantilla única (mateixa estructura per a tots dos idiomes)
  i18n/ca.json      Tots els textos en català
  i18n/es.json      Tots els textos en castellà
  site.json         Dades corporatives: telèfons, WhatsApp, correu, adreça, NIF, URL…
  team.json         Equip: foto, nom, càrrec (CA/ES), correu i telèfon
  reviews.json      Ressenyes reals de clients (buit per defecte; vegeu més avall)
build.mjs           Genera public/index.html i public/es/index.html (sense dependències)
public/             Web publicable (CSS, JS, imatges optimitzades en WebP + JPEG)
netlify.toml        Configuració de desplegament a Netlify
```

Per canviar un text, editeu `src/i18n/*.json` o `src/*.json` i executeu `node build.mjs`.
No editeu directament `public/**/index.html`, perquè es regeneren.
El build falla si les dues llengües no tenen exactament les mateixes claus.

## Seccions

Capçalera amb barra superior (adreça, horari, telèfon, correu) · Hero amb carrusel de fotos de l'equip ·
Xifres animades · Avantatges · Som Inllobsa · Serveis (6) · Valoració per a propietaris (`#valoracio`) ·
Màrqueting (5, units per una «W») · Valors (4, amb les icones del catàleg) · Equip (8 persones amb correu i WhatsApp) · Ressenyes · Territori ·
Solvia Store Vic · Contacte (WhatsApp, telèfon, correu, visita, horari) · Peu de pàgina · Botó flotant de WhatsApp.

## Funcionalitats

- **WhatsApp:** botó a la capçalera, botó flotant, bloc de valoració, targeta de contacte i un enllaç per a cada servei
  i per a cada persona de l'equip. Tots porten un missatge predefinit en l'idioma de la pàgina.
- **Correu i telèfon:** enllaços `mailto:` i `tel:` a la barra superior, a les targetes de l'equip i al contacte.
- **Carrusel del hero:** passa sol cada 4 s des que s'obre la pàgina, sense controls visibles.
- **Animacions:** les xifres compten fins al seu valor quan apareixen, i les targetes i els números
  apareixen de manera esglaonada en fer scroll.
- **Selector CA/ES:** conserva la secció on es troba l'usuari.
- **SEO:** `title` i `description` per idioma, `canonical`, `hreflang`, Open Graph, JSON-LD (`RealEstateAgent`, amb horari),
  `sitemap.xml` i `robots.txt`.
- **Accessibilitat:** HTML semàntic, enllaç «Salta al contingut», focus visible i textos alternatius a totes les fotos.

## Ressenyes

- Resum: **+250 ressenyes** amb comptador animat i estrelles que s'omplen, i el segell «Verificades per Google». Cada ressenya enllaça a Google Maps (`reviewsUrl` a `src/site.json`).
- Un carrusel continu de dues files (en sentits oposats) mostra les ressenyes de `src/reviews.json`.
  S'atura en passar-hi el cursor i té un botó de pausa. Les ressenyes llargues es retallen i tenen el botó «Llegeix-la sencera».
- Hi ha 28 ressenyes reals de 5 estrelles, amb el text literal i l'idioma original. Quan se n'ha escurçat una, s'hi ha posat «[…]».
  No s'hi han inclòs la ressenya marcada per revisar («La Maravillosa VIDA»), la que no és de la immobiliària (Jose Antonio Reina)
  ni la que menciona comentaris negatius sobre els lloguers (Diego Ramírez).
- Per afegir-ne o treure'n, editeu `src/reviews.json` (`name`, `lang`, `text`) i executeu `node build.mjs`.

## Equip

Les persones apareixen en ziga-zaga, alternant a banda i banda d'un eix central. En passar el cursor per sobre de la foto
(o en tocar-la, al mòbil, o en activar-la amb el teclat), la foto s'amplia i surt la frase de la persona, en cursiva i entre cometes.
Mentre no s'hi passa el cursor, es veuen el nom, el càrrec, el correu i el WhatsApp. Les frases són a `src/team.json` (`quote.ca` i `quote.es`).

## Fonts del contingut

- Brief de la web de referència https://inllobsa.netlify.app/, facilitat per Inllobsa: textos, serveis, valors,
  equip, horari, territori i Solvia Store Vic.
- Brief i captures de https://www.mgo.cat/, facilitats per Inllobsa: referència de disseny.
- Logotip, fotos de l'equip (també la de grup a l'aire lliure) i ressenyes de Google facilitats per Inllobsa. Els colors de marca s'han extret del logotip.
- Dades legals (Inmobiliaria Llobsa, SA, NIF A08469967) i història: www.inllobsa.com i Ajuntament de Manresa.

Des de l'entorn de desenvolupament no s'ha pogut accedir directament a cap d'aquestes webs, perquè la xarxa les bloqueja.

## Pendent de revisar o aportar

1. **Icona del valor «Formació»:** la guia comercial no té aquest valor, així que s'hi ha posat un birret dibuixat en el mateix estil (`src/art/training.svg`). La resta d'icones dels serveis i dels valors surten del catàleg (`public/assets/img/icons/`).
2. **Text de la targeta «Experts en intel·ligència artificial»** (màrqueting): redactat a partir de la indicació «som experts en IA». Reviseu-lo a `src/i18n/*.json` (`marketing.items`).
3. **Text del valor «Formació»:** està redactat a partir del nom del valor. Reviseu-lo a `src/i18n/*.json` (`values.items`).
4. **Frases de l'equip:** les de `src/team.json` són **propostes redactades a partir del càrrec**. Cal validar-les amb cada persona abans de publicar.
5. **Fotos ↔ noms de l'equip:** s'han assignat per semblança amb les fotos de la web de Netlify. Reviseu-les a `src/team.json` (camp `photo`).
6. **Novena persona:** la de la foto `public/assets/img/team/equip-01-*` (cabell llarg castany, braços creuats) surt a les fotos de grup,
   però no a la llista de l'equip. Si cal, afegiu-la a `src/team.json` amb el nom, el càrrec i el contacte.
7. **Avís legal, política de privacitat i cookies:** cal enllaçar-los al peu de pàgina quan tingueu les URL.
8. **Instagram:** no hi ha cap URL verificada. Només s'enllaça Facebook.
9. **WhatsApp de Solvia Store Vic:** només es coneix el telèfon (621 234 741), així que només hi ha botó de trucada.
10. **URL definitiva** del web: actualitzeu `url` a `src/site.json` (canonical, hreflang i sitemap).

## Versió per integrar a Inmovilla

```bash
node build.mjs && node tools/embed.mjs
```

Genera `inllobsa-ca-inmovilla.html` i `inllobsa-es-inmovilla.html`: un fragment (sense `<html>`/`<body>`) amb els
estils encapsulats dins de `#inllobsa` perquè no xoquin amb els de la plantilla, sense logotip a la capçalera ni botó
flotant de WhatsApp, i amb l'amplada adaptada al contenidor on s'enganxa.

## Immobles (connectats a Inmovilla)

La web mostra els immobles reals del CRM i, quan un immoble es ven o es retira a Inmovilla, desapareix sol.

- `netlify/functions/immobles.mjs` llegeix el XML d'Inmovilla i el serveix com a JSON a `/api/immobles` (memòria cau de 5 min;
  si Inmovilla falla, es manté l'últim llistat correcte).
- Pàgines: portada amb cercador i **Destacats**, `/immobles/` (filtres: comprar/llogar, tipus, població, referència,
  superfície, habitacions, banys, característiques) i `/immoble/?ref=XXXX` (fitxa amb galeria). També en castellà (`/es/…`).
- Estil: `public/assets/css/immobles.css`; lògica: `public/assets/js/immobles.js`; textos: clau `props` de `src/i18n/*.json`.
- Variables d'entorn opcionals a Netlify (*Site configuration → Environment variables*):
  - `INMOVILLA_XML_URL`: URL del XML (per defecte, la de la immobiliària).
  - `INMOVILLA_HIDE_STATES`: estats de fitxa (`estadoficha`) que s'han d'amagar, separats per comes (p. ex. `7`).
- Desplegament: a Netlify, *Import an existing project → GitHub*. Les funcions només es publiquen d'aquesta manera
  (no arrossegant la carpeta `public/`).
- Prova en local: `node build.mjs && node tools/dev.mjs` i obriu http://localhost:8080.

Les versions d'un sol fitxer (`tools/standalone.mjs`) i per a Inmovilla (`tools/embed.mjs`) corresponen a la landing
anterior i no inclouen la part d'immobles.

## Pàgines i estructura (nova)

La web ja no és una sola pàgina llarga. Cada pàgina combina blocs de `src/blocks/` dins la mateixa capçalera i peu (vegeu `pages` a `build.mjs`):

- **Inici** (`/`): cercador, banner de promoció, Destacats i resum «Som Inllobsa».
- **Immobles** (`/immobles/`) i fitxa (`/immoble/?ref=…`).
- **Serveis** (`/serveis/`): serveis, valoració per a propietaris i màrqueting.
- **Nosaltres** (`/nosaltres/`): equip, valors, ressenyes, territori i Solvia Store Vic.
- **Contacte** (`/contacte/`) i **Cookies** (`/cookies/`).

El bàner de cookies és a `public/assets/js/cookies.js` (l'elecció es guarda al navegador). Els textos de la política són orientatius: convé que els revisi un assessor legal.

## Cloudflare Pages (alternativa a Netlify)

El mateix repositori serveix per als dos. A Cloudflare Pages: *Build command* `node build.mjs`, *Output directory* `public`,
i la funció `/api/immobles` surt de `functions/api/immobles.js` (reutilitza `netlify/functions/immobles.mjs`).
Variables opcionals: `INMOVILLA_XML_URL` i `INMOVILLA_HIDE_STATES`. Les sortides saltades es fan amb `[skip ci]` al missatge del commit.
