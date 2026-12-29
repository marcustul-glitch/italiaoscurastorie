// Avvisa Bing, Yandex e gli altri motori IndexNow delle pagine del sito.
// Uso: node indexnow.mjs            (tutte le pagine della sitemap)
//      node indexnow.mjs <slug> ...  (solo gli articoli indicati, più home e /articoli/)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/sito.json'), 'utf8'));
const host = new URL(SITE.url).host;
const keyFile = fs.readdirSync(path.join(ROOT, 'static')).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
const key = keyFile.replace('.txt', '');

let urls;
const slugs = process.argv.slice(2);
if (slugs.length) {
  urls = [`${SITE.url}/`, `${SITE.url}/articoli/`, ...slugs.map((s) => `${SITE.url}/articoli/${s}/`)];
} else {
  const xml = await (await fetch(`${SITE.url}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(SITE.url));
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: `${SITE.url}/${key}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${res.status} per ${urls.length} URL`);
