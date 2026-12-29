# Come scrivere un articolo per italiaoscurastorie.it

Ogni articolo è un file JSON in `content/articoli/<slug>.json`. Il generatore (`node build.mjs`) crea la pagina HTML, la sitemap, il feed RSS, `llms.txt` e i dati strutturati (Article, VideoObject, FAQPage, BreadcrumbList) da solo.

Esempio completo: `content/articoli/terremoto-messina-1908.json`.

## Campi

| Campo | Obbligatorio | Note |
|---|---|---|
| slug | sì | solo `a-z`, `0-9`, `-`. Contiene la parola chiave principale. Es. `terremoto-messina-1908` |
| titolo | sì | 50-65 caratteri, parola chiave all'inizio, risponde a una domanda reale |
| descrizione | sì | 140-160 caratteri, meta description |
| data | sì | `YYYY-MM-DD` |
| ora | no | `HH:MM` |
| aggiornato | no | `YYYY-MM-DD` se l'articolo viene rivisto |
| categoria | sì | una tra: Tragedie dimenticate, Antica Roma, Emigrazione, Tradizioni e feste, Misteri e leggende, Leggi assurde, Vita quotidiana, Personaggi |
| tag | sì | 6-12 parole chiave in italiano |
| argomenti | sì | 3-6 entità (luoghi, persone, eventi) per i dati strutturati |
| video | se c'è | `{ "youtube": "ID", "titolo", "pubblicato": "2026-12-27T20:30:00+01:00", "durata": "PT11M", "short": false }` |
| immagine | no | percorso `/img/...` |
| sommario | sì | 60-90 parole. Risposta diretta e autonoma: chi, cosa, quando, dove, numeri. È il testo che Google, Bing e ChatGPT citano |
| punti_chiave | sì | 4-7 frasi brevi con fatti e numeri |
| sezioni | sì | 5-10 sezioni `{ "titolo", "paragrafi": [], "elenco": [] }`. Titoli H2 formulati come le ricerche reali |
| faq | sì | 4-8 domande come le scrive la gente su Google, risposte di 1-3 frasi |
| fonti | sì | almeno 3 fonti affidabili `{ "titolo", "url" }` (Treccani, enti pubblici, musei, archivi, Wikipedia) |
| correlati | no | slug di altri articoli |
| nota | no | se il video usa Nino, dire che è un personaggio inventato |

Nei paragrafi si può usare `**grassetto**`, `*corsivo*` e `[testo](url)`.

## Regole SEO e LLM

- Lunghezza: 900-1600 parole in totale.
- Solo fatti verificabili. Le leggende si dichiarano leggende. Numeri incerti come intervalli («da 60.000 a oltre 100.000»).
- Nino non compare come persona reale: l'articolo racconta i fatti in terza persona.
- Una parola chiave principale nel titolo, nello slug, nel sommario e in un H2.
- Frasi chiare, una idea per paragrafo, niente riempitivo.
- Non copiare testo dalle fonti: riscrivere.
- Nessun dato personale, nessuna promessa falsa.

## Pubblicare

1. Salvare il JSON in `content/articoli/`.
2. `node build.mjs` deve dire `OK: N articoli generati`. Se dà errore, correggere il campo indicato.
3. Il sito si aggiorna con il deploy (Netlify).
