# MBM Reading Intelligence

A personal reading workspace with three modes — **Read**, **Watch**, **Listen** — built as a lightweight static website (HTML, CSS, vanilla JavaScript, JSON data). No framework, no backend, no account.

- **Read:** curated articles with relevance score, summary, professional application, status, favorite, rating and private notes.
- **Watch:** curated YouTube videos per topic plus an editable YouTube search with "Try another idea".
- **Listen:** curated Tidal albums plus an editable Tidal search.
- **Collections:** content is grouped in collections (first one: *HBR · AI, Leadership & Work*, 12 articles). New collections are added as data, not code.

Live site: https://mibema6480-debug.github.io/mbm-reading-intelligence/ (GitHub Pages, `main` branch, `/docs` folder)

## Structure

```
docs/                 ← the website (GitHub Pages serves this folder)
  index.html          markup
  manifest.webmanifest, sw.js, icons/   installable app (PWA): home-screen icon + offline copy
  css/styles.css      styles: one stylesheet, design tokens as CSS variables in :root
  js/store.js         data layer: loads data/*.json, saves progress in localStorage, backup/restore
  js/app.js           UI logic (Read / Watch / Listen, collections, links, dialogs)
  data/collections.json
  data/library.json   articles, keyed by id (e.g. HBR-001); each has "collection"
  data/media.json     per collection: topics → {watchIdeas, videos}, listenIdeas, music
  recetas/index.html  recipe book (Spanish, self-contained page: data and code inline) → /recetas/
tests/run-tests.js    end-to-end tests (Playwright, headless Chromium)
tools/build_single_file.py   builds one self-contained HTML file in dist/
tools/make_icons.js          regenerates docs/icons/ (node tools/make_icons.js)
```

## Run, test, build

```bash
npm install                      # installs Playwright (dev only)
npx playwright install chromium  # first time only
npm run serve                    # http://localhost:8080  (fetch() needs a server; file:// will not load data)
npm test                         # site tests, desktop + mobile
npm run test:single              # also builds and tests dist/MBM_Reading_Intelligence.html
```

## Installable app (PWA)

- iPhone: open the site in Safari → Share → **Add to Home Screen**. It opens full screen and works offline.
- The home-screen app keeps its **own** saved progress, separate from Safari: move notes with **Backup → Download** in Safari, then **Backup → Restore** in the app.
- `sw.js` serves files network-first (new articles appear as soon as they are published) and falls back to the saved copy offline. Bump `VERSION` in `sw.js` when adding or removing files listed in `SHELL`.
- The single-file build drops the PWA tags (they only work on the website).

## Data model

`library.json` → `{ "<ID>": { title, year, category, score, source, sourceName, url, summary, application, published, collection, newsletterKey, linkStatus, added, status, favorite, rating, notes, updated } }`

- IDs match `^[A-Z]{2,8}-\d{1,5}$` (e.g. `HBR-001`, `BUD-001`).
- `status`, `favorite`, `rating`, `notes`, `updated` in the JSON are defaults; the user's own values live in the browser (`localStorage` key `mbm.reading.progress.v1`) and in backup files.
- `url` must be `https://`. `category` links an article to `media.json → topics[category]`.
- Optional per-article `watchIdeas: [..]` overrides the topic's search ideas.

`media.json` → `{ "<collection-id>": { topics: { "<category>": { watchIdeas: [], videos: [{title, creator, url, why}] } }, listenIdeas: [], music: [{title, artist, mood, url, why}] } }`

- Video URLs must be `https://www.youtube.com/watch?v=<11 chars>`; music URLs must be on `tidal.com` or `listen.tidal.com`.

## Adding a collection (e.g. Buddhism)

1. Add an entry to `collections.json` (`name`, `description`, `order`, `active`).
2. Add articles to `library.json` with new IDs (e.g. `BUD-001`) and `"collection": "<id>"`; verify every URL.
3. Add `media.json → "<id>"` with topics (one per category used), `listenIdeas` and optional `music`.
4. Run `npm test`, commit, push. GitHub Pages republishes automatically.

## Privacy and content rules

- The repository and the GitHub Pages site are **public**. Never commit personal data, notes, backups, emails or copyrighted full texts.
- Newsletter reading copies (HBR emails) are **not** in this repo. A personal single-file copy can include them with `--newsletters <private.json>` stored outside the repo (`private/` is git-ignored).
- Notes and progress never leave the user's browser except through an explicit backup download.

## History

- V1–V2: Google Apps Script + Google Sheets (private web app; Sheet V2 kept as archive).
- V3.x: Watch/Listen search, newsletter reading copy (Apps Script V3.1 candidate never deployed).
- V4.x: Claude-hosted private page with database; collections; fixed top-pick links.
- V5.x: standalone single HTML; link fallback dialog; design iterations; V5.3 uses the Canva font-pairing guide (Source Serif 4 + Source Sans 3, one accent color).
- V6.0: this repository — code split into files, data in JSON, tests, single-file build.
- V6.1: stylesheet consolidated (no override layers, CSS variables; look unchanged, verified by pixel-identical screenshots); installable PWA with offline use.
- V6.2: "Morning Mining Digest" look — same palette (pale pink #fff1ec, bands #ffe3dc, ink #1a1817, teal #0d7680, claret #990f3d), fonts (Source Serif 4 headings + IBM Plex Sans text) and sizes as MBM's daily digest; thin rules instead of boxes; automatic dark theme.

## Known technical debt

- `store.js` mimics the earlier Claude database interface (`collection().onSnapshot`, `doc().update`); it can be simplified together with `app.js`.
- Possible next step: data-validation script for new collections.
