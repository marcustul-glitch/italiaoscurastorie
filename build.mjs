// Italia Oscura: generatore del sito statico.
// Legge gli articoli in content/articoli/*.json e crea dist/ con HTML, sitemap, RSS, llms.txt.
// Uso: node build.mjs   (nessuna dipendenza esterna)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'sito.json'), 'utf8'));
const BASE = SITE.url.replace(/\/$/, '');
const OUT = path.join(ROOT, 'dist');

// ---------- utilità ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Markdown minimo dentro i paragrafi: **grassetto**, *corsivo*, [testo](url)
const inline = (s = '') => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<em>$2</em>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => {
    const ext = /^https?:/.test(u);
    return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
  });
const plain = (s = '') => String(s).replace(/\*\*|\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const write = (rel, data) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, data);
};
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const dataIt = (d) => { const [y, m, g] = d.split('-').map(Number); return `${g} ${MESI[m - 1]} ${y}`; };
const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
const parole = (a) => [a.sommario, ...(a.sezioni || []).flatMap((s) => s.paragrafi || []), ...(a.faq || []).map((f) => f.risposta)].join(' ').split(/\s+/).length;

// ---------- articoli ----------
const dir = path.join(ROOT, 'content', 'articoli');
const articoli = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => {
  const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  for (const k of ['slug', 'titolo', 'descrizione', 'data', 'sommario', 'sezioni']) {
    if (!a[k]) throw new Error(`${f}: campo obbligatorio mancante «${k}»`);
  }
  if (!/^[a-z0-9-]+$/.test(a.slug)) throw new Error(`${f}: slug non valido`);
  a.url = `${BASE}/articoli/${a.slug}/`;
  a.img = a.immagine ? (a.immagine.startsWith('http') ? a.immagine : BASE + a.immagine) : (a.video?.youtube ? ytThumb(a.video.youtube) : `${BASE}/img/hero.jpg`);
  return a;
}).sort((x, y) => (y.data + (y.ora || '')).localeCompare(x.data + (x.ora || '')));
const bySlug = Object.fromEntries(articoli.map((a) => [a.slug, a]));
const slugs = new Set();
for (const a of articoli) { if (slugs.has(a.slug)) throw new Error(`slug doppio: ${a.slug}`); slugs.add(a.slug); }

const ORG = {
  '@type': 'Organization', '@id': `${BASE}/#org`, name: SITE.nome, url: `${BASE}/`,
  logo: { '@type': 'ImageObject', url: `${BASE}/img/logo.png` }, sameAs: SITE.social.map((s) => s.url),
};

// ---------- layout ----------
const layout = ({ title, desc, canon, img, type = 'website', body, jsonld = [], extraHead = '' }) => `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<meta property="og:site_name" content="${esc(SITE.nome)}">
<meta property="og:locale" content="it_IT">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
${extraHead}<link rel="icon" href="/img/favicon.png">
<link rel="alternate" type="application/rss+xml" title="${esc(SITE.nome)}" href="/feed.xml">
<link rel="stylesheet" href="/style.css">
${jsonld.map(ld).join('\n')}
</head>
<body>
<header class="top">
  <a class="brand" href="/"><img src="/img/logo.png" alt="Logo ${esc(SITE.nome)}" width="44" height="44"><span>ITALIA OSCURA</span></a>
  <nav>
    <a href="/articoli/">Articoli</a>
    <a href="/#video">Video</a>
    <a href="/chi-siamo/">Chi siamo</a>
  </nav>
</header>
${body}
<footer>
  <p>© ${new Date().getFullYear()} ${esc(SITE.nome)} · <a href="/articoli/">Articoli</a> · <a href="/chi-siamo/">Chi siamo</a> · <a href="/privacy.html">Privacy</a> · <a href="/feed.xml">RSS</a></p>
  <p class="small">Questo sito non usa cookie né sistemi di tracciamento. I video si caricano da YouTube solo quando premi play.</p>
</footer>
<script>
document.querySelectorAll('.yt[data-id]').forEach(function(el){el.addEventListener('click',function(e){e.preventDefault();var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+el.dataset.id+'?autoplay=1';f.title=el.dataset.title||'Video';f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;el.replaceWith(f);});});
</script>
</body>
</html>
`;

const card = (a) => `<a class="card" href="/articoli/${a.slug}/">
  <div class="thumb"><img src="${a.img}" alt="${esc(a.titolo)}" loading="lazy" width="480" height="270">${a.video?.youtube ? '<span class="play">▶</span>' : ''}</div>
  <div class="card-body"><span class="cat">${esc(a.categoria || 'Storia')}</span><h3>${esc(a.titolo)}</h3><p>${esc(a.descrizione)}</p></div>
</a>`;

const crumbs = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })),
});

// ---------- pagina articolo ----------
function paginaArticolo(a) {
  const v = a.video;
  const toc = a.sezioni.map((s, i) => `<li><a href="#s${i + 1}">${esc(s.titolo)}</a></li>`).join('');
  const sezioni = a.sezioni.map((s, i) => `<h2 id="s${i + 1}">${esc(s.titolo)}</h2>\n${(s.paragrafi || []).map((p) => `<p>${inline(p)}</p>`).join('\n')}${s.elenco ? `<ul>${s.elenco.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>` : ''}`).join('\n');
  const faq = a.faq?.length ? `<section class="faq"><h2 id="faq">Domande frequenti</h2>${a.faq.map((f) => `<details><summary>${esc(f.domanda)}</summary><p>${inline(f.risposta)}</p></details>`).join('')}</section>` : '';
  const fonti = a.fonti?.length ? `<section class="fonti"><h2 id="fonti">Fonti</h2><ul>${a.fonti.map((f) => `<li><a href="${esc(f.url)}" target="_blank" rel="noopener nofollow">${esc(f.titolo)}</a></li>`).join('')}</ul></section>` : '';
  const corr = (a.correlati || []).map((s) => bySlug[s]).filter(Boolean);
  const altri = corr.length ? corr : articoli.filter((x) => x.slug !== a.slug).slice(0, 3);
  const video = v?.youtube ? `<figure class="video"><a class="yt" data-id="${v.youtube}" data-title="${esc(v.titolo || a.titolo)}" href="https://www.youtube.com/watch?v=${v.youtube}"><img src="${ytThumb(v.youtube)}" alt="Video: ${esc(v.titolo || a.titolo)}" width="480" height="360"><span class="play big">▶</span></a><figcaption>Guarda il video su YouTube: <a href="https://www.youtube.com/watch?v=${v.youtube}" target="_blank" rel="noopener">${esc(v.titolo || a.titolo)}</a></figcaption></figure>` : '';

  const jsonld = [{
    '@context': 'https://schema.org',
    '@graph': [
      ORG,
      {
        '@type': 'Article', '@id': `${a.url}#articolo`, headline: a.titolo, description: a.descrizione,
        image: [a.img], datePublished: a.data, dateModified: a.aggiornato || a.data, inLanguage: 'it-IT',
        author: { '@id': `${BASE}/#org` }, publisher: { '@id': `${BASE}/#org` }, mainEntityOfPage: a.url,
        articleSection: a.categoria || 'Storia', keywords: (a.tag || []).join(', '), wordCount: parole(a),
        about: (a.argomenti || []).map((n) => ({ '@type': 'Thing', name: n })),
        ...(v?.youtube ? { video: { '@id': `${a.url}#video` } } : {}),
        citation: (a.fonti || []).map((f) => f.url),
      },
      ...(v?.youtube ? [{
        '@type': 'VideoObject', '@id': `${a.url}#video`, name: v.titolo || a.titolo, description: a.descrizione,
        thumbnailUrl: [ytThumb(v.youtube), `https://i.ytimg.com/vi/${v.youtube}/maxresdefault.jpg`],
        uploadDate: v.pubblicato || a.data, ...(v.durata ? { duration: v.durata } : {}),
        contentUrl: `https://www.youtube.com/watch?v=${v.youtube}`, embedUrl: `https://www.youtube.com/embed/${v.youtube}`,
        inLanguage: 'it-IT', publisher: { '@id': `${BASE}/#org` },
      }] : []),
      ...(a.faq?.length ? [{
        '@type': 'FAQPage', '@id': `${a.url}#faq`,
        mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.domanda, acceptedAnswer: { '@type': 'Answer', text: plain(f.risposta) } })),
      }] : []),
      crumbs([['Home', `${BASE}/`], ['Articoli', `${BASE}/articoli/`], [a.titolo, a.url]]),
    ],
  }];

  const body = `<main class="article">
<nav class="crumbs" aria-label="Percorso"><a href="/">Home</a> › <a href="/articoli/">Articoli</a> › <span>${esc(a.categoria || 'Storia')}</span></nav>
<article>
<header>
  <span class="cat">${esc(a.categoria || 'Storia')}</span>
  <h1>${esc(a.titolo)}</h1>
  <p class="meta">di ${esc(SITE.nome)} · <time datetime="${a.data}">${dataIt(a.data)}</time>${a.aggiornato && a.aggiornato !== a.data ? ` · aggiornato il <time datetime="${a.aggiornato}">${dataIt(a.aggiornato)}</time>` : ''} · ${Math.max(1, Math.round(parole(a) / 200))} min di lettura</p>
</header>
<div class="tldr"><strong>In breve.</strong> ${inline(a.sommario)}</div>
${a.punti_chiave?.length ? `<div class="keys"><h2>Punti chiave</h2><ul>${a.punti_chiave.map((p) => `<li>${inline(p)}</li>`).join('')}</ul></div>` : ''}
${video}
${a.sezioni.length > 2 ? `<nav class="toc" aria-label="Indice"><strong>Indice</strong><ol>${toc}</ol></nav>` : ''}
${sezioni}
${faq}
${fonti}
${a.nota ? `<p class="nota">${inline(a.nota)}</p>` : ''}
${(a.tag || []).length ? `<p class="tags">${a.tag.map((t) => `<span>#${esc(t)}</span>`).join(' ')}</p>` : ''}
</article>
${altri.length ? `<aside class="related"><h2>Leggi anche</h2><div class="grid">${altri.map(card).join('')}</div></aside>` : ''}
</main>`;
  return layout({ title: `${a.titolo} | ${SITE.nome}`, desc: a.descrizione, canon: a.url, img: a.img, type: 'article', body, jsonld,
    extraHead: `<meta property="article:published_time" content="${a.data}">\n<meta property="article:modified_time" content="${a.aggiornato || a.data}">\n` });
}

// ---------- build ----------
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true });
for (const a of articoli) write(`articoli/${a.slug}/index.html`, paginaArticolo(a));

// Elenco articoli
write('articoli/index.html', layout({
  title: `Articoli di storia italiana | ${SITE.nome}`,
  desc: 'Tutti gli articoli di Italia Oscura: storie vere della storia italiana, con fonti, video e domande frequenti.',
  canon: `${BASE}/articoli/`, img: `${BASE}/img/hero.jpg`,
  jsonld: [{ '@context': 'https://schema.org', '@graph': [ORG, { '@type': 'CollectionPage', name: 'Articoli', url: `${BASE}/articoli/`, inLanguage: 'it-IT',
    mainEntity: { '@type': 'ItemList', itemListElement: articoli.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: a.url, name: a.titolo })) } },
    crumbs([['Home', `${BASE}/`], ['Articoli', `${BASE}/articoli/`]])] }],
  body: `<main class="wrap pad-top"><h1 class="h1-list">Articoli</h1><p class="sub">Storie vere della storia italiana, spiegate con fonti e video. ${articoli.length} articoli.</p><div class="grid">${articoli.map(card).join('')}</div></main>`,
}));

// Home
const videos = articoli.filter((a) => a.video?.youtube && !a.video.short).slice(0, 6);
write('index.html', layout({
  title: `${SITE.nome} · ${SITE.slogan}`, desc: SITE.descrizione, canon: `${BASE}/`, img: `${BASE}/img/hero.jpg`,
  jsonld: [{ '@context': 'https://schema.org', '@graph': [ORG, { '@type': 'WebSite', '@id': `${BASE}/#web`, name: SITE.nome, url: `${BASE}/`, inLanguage: 'it-IT', publisher: { '@id': `${BASE}/#org` } }] }],
  body: `<section class="hero">
  <div class="hero-text">
    <p class="kicker">Storia italiana raccontata</p>
    <h1>ITALIA OSCURA</h1>
    <div class="tricolore"><i></i><i></i><i></i></div>
    <p class="tagline">${esc(SITE.slogan)}</p>
    <p class="lead">${esc(SITE.intro)}</p>
    <div class="cta">
      <a class="btn gold" href="/articoli/">Leggi gli articoli</a>
      <a class="btn ghost" href="https://www.youtube.com/@ItaliaOscuraStorie?sub_confirmation=1" target="_blank" rel="noopener">Iscriviti su YouTube</a>
    </div>
  </div>
</section>
<section class="wrap"><h2>Ultimi articoli</h2><p class="sub">Ogni storia ha il suo articolo con fonti, punti chiave e domande frequenti.</p><div class="grid">${articoli.slice(0, 9).map(card).join('')}</div><p class="center"><a class="btn ghost" href="/articoli/">Tutti gli articoli</a></p></section>
<section id="video" class="wrap follow"><h2>Video</h2><p class="sub">Narrati in italiano, con sottotitoli. Nuovi video ogni giorno alle 14:30 e alle 20:30.</p><div class="grid">${videos.map((a) => `<a class="card" href="https://www.youtube.com/watch?v=${a.video.youtube}" target="_blank" rel="noopener"><div class="thumb"><img src="${ytThumb(a.video.youtube)}" alt="${esc(a.video.titolo || a.titolo)}" loading="lazy" width="480" height="270"><span class="play">▶</span></div><div class="card-body"><h3>${esc(a.video.titolo || a.titolo)}</h3></div></a>`).join('')}</div><p class="center"><a class="btn ghost" href="https://www.youtube.com/@ItaliaOscuraStorie/videos" target="_blank" rel="noopener">Tutti i video</a></p></section>
<section class="wrap follow"><h2>Seguici</h2><div class="socials">${SITE.social.map((s) => `<a class="soc" href="${s.url}" target="_blank" rel="noopener"><b>${esc(s.nome)}</b><span>${esc(s.etichetta)}</span></a>`).join('')}</div></section>`,
}));

// Chi siamo
write('chi-siamo/index.html', layout({
  title: `Chi siamo | ${SITE.nome}`, desc: `Chi è ${SITE.nome}: come scegliamo le storie, come verifichiamo le fonti e dove trovare i nostri video.`,
  canon: `${BASE}/chi-siamo/`, img: `${BASE}/img/logo.png`,
  jsonld: [{ '@context': 'https://schema.org', '@graph': [ORG, { '@type': 'AboutPage', name: 'Chi siamo', url: `${BASE}/chi-siamo/`, about: { '@id': `${BASE}/#org` } }] }],
  body: `<main class="page article"><article><h1>Chi siamo</h1>${SITE.chi_siamo.map((p) => `<p>${inline(p)}</p>`).join('')}</article></main>`,
}));

// 404
write('404.html', layout({ title: `Pagina non trovata | ${SITE.nome}`, desc: 'Pagina non trovata.', canon: `${BASE}/404.html`, img: `${BASE}/img/hero.jpg`,
  body: `<main class="page"><h1>Pagina non trovata</h1><p>Questa storia è andata perduta. <a href="/articoli/">Torna agli articoli</a>.</p></main>` }));

// Sitemap
const urls = [[`${BASE}/`, articoli[0]?.aggiornato || articoli[0]?.data], [`${BASE}/articoli/`, articoli[0]?.data], [`${BASE}/chi-siamo/`]]
  .concat(articoli.map((a) => [a.url, a.aggiornato || a.data, a]));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls.map(([u, d, a]) => `<url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${a ? `<image:image><image:loc>${esc(a.img)}</image:loc></image:image>` : ''}${a?.video?.youtube ? `<video:video><video:thumbnail_loc>${ytThumb(a.video.youtube)}</video:thumbnail_loc><video:title>${esc(a.video.titolo || a.titolo)}</video:title><video:description>${esc(a.descrizione)}</video:description><video:player_loc>https://www.youtube.com/embed/${a.video.youtube}</video:player_loc></video:video>` : ''}</url>`).join('\n')}
</urlset>
`);

// RSS
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${esc(SITE.nome)}</title><link>${BASE}/</link><description>${esc(SITE.descrizione)}</description><language>it-it</language>
<atom:link href="${BASE}/feed.xml" rel="self" type="application/rss+xml"/>
${articoli.slice(0, 50).map((a) => `<item><title>${esc(a.titolo)}</title><link>${a.url}</link><guid>${a.url}</guid><pubDate>${new Date(a.data + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(a.descrizione)}</description></item>`).join('\n')}
</channel></rss>
`);

// robots.txt: aperto a motori di ricerca e assistenti AI
write('robots.txt', `User-agent: *
Allow: /

# Assistenti AI e motori di risposta: benvenuti
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Bingbot
Allow: /

Sitemap: ${BASE}/sitemap.xml
`);

// llms.txt (indice per gli LLM) e llms-full.txt (testo completo)
write('llms.txt', `# ${SITE.nome}

> ${SITE.descrizione}

Sito di divulgazione storica in italiano. Ogni articolo riassume i fatti, indica le fonti e collega il video YouTube del canale @ItaliaOscuraStorie. Nei video compare spesso «Nino», un personaggio inventato che fa da guida: gli eventi storici descritti sono documentati, Nino no.

## Articoli
${articoli.map((a) => `- [${a.titolo}](${a.url}): ${plain(a.sommario)}`).join('\n')}

## Altro
- [Chi siamo](${BASE}/chi-siamo/)
- [Canale YouTube](https://www.youtube.com/@ItaliaOscuraStorie)
- [Testo completo di tutti gli articoli](${BASE}/llms-full.txt)
`);
write('llms-full.txt', `# ${SITE.nome}: testo completo degli articoli\n\n` + articoli.map((a) => `# ${a.titolo}\nURL: ${a.url}\nData: ${a.data}\n\n${plain(a.sommario)}\n\n${(a.punti_chiave || []).map((p) => `- ${plain(p)}`).join('\n')}\n\n${a.sezioni.map((s) => `## ${s.titolo}\n\n${(s.paragrafi || []).map(plain).join('\n\n')}${s.elenco ? '\n' + s.elenco.map((x) => `- ${plain(x)}`).join('\n') : ''}`).join('\n\n')}\n\n${(a.faq || []).map((f) => `### ${f.domanda}\n${plain(f.risposta)}`).join('\n\n')}\n\nFonti:\n${(a.fonti || []).map((f) => `- ${f.titolo}: ${f.url}`).join('\n')}\n`).join('\n\n---\n\n'));

console.log(`OK: ${articoli.length} articoli generati in dist/`);
