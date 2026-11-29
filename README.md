# MBM Reading Intelligence

A personal reading workspace with three modes — **Read**, **Watch**, **Listen** — built as a lightweight static website (HTML, CSS, vanilla JavaScript, JSON data). No framework, no backend, no account.

- **Read:** curated articles with relevance score, summary, professional application, status, favorite, rating and private notes.
- **Watch:** curated YouTube videos per topic plus an editable YouTube search with "Try another idea".
- **Listen:** curated Tidal albums plus an editable Tidal search.
- **Collections:** content is grouped in collections (first one: *HBR · AI, Leadership & Work*, 12 articles). New collections are added as data, not code.

Live site (after GitHub Pages is enabled): `https://<github-user>.github.io/mbm-reading-intelligence/`

## Structure

```
docs/                 ← the website (GitHub Pages serves this folder)
  index.html          markup
  css/styles.css      styles (see "Known technical debt")
  js/store.js         data layer: loads data/*.json, saves progress in localStorage, backup/restore
  js/app.js           UI logic (Read / Watch / Listen, collections, links, dialogs)
  data/collections.json
  data/library.json   articles, keyed by id (e.g. HBR-001); each has "collection"
  data/media.json     per collection: topics → {watchIdeas, videos}, listenIdeas, music
tests/run-tests.js    end-to-end tests (Playwright, headless Chromium)
tools/build_single_file.py   builds one self-contained HTML file in dist/
```

## Run, test, build

```bash
npm install                      # installs Playwright (dev only)
npx playwright install chromium  # first time only
npm run serve                    # http://localhost:8080  (fetch() needs a server; file:// will not load data)
npm test                         # site tests, desktop + mobile
npm run test:single              # also builds and tests dist/MBM_Reading_Intelligence.html
```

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

## Known technical debt

- `css/styles.css` contains stacked override layers from V5 → V5.3 (many `!important`). Consolidate into one clean stylesheet with CSS variables, keeping the V5.3 look identical (compare screenshots before/after).
- `store.js` mimics the earlier Claude database interface (`collection().onSnapshot`, `doc().update`); it can be simplified together with `app.js`.
- Possible next steps: installable PWA (manifest + service worker), data-validation script for new collections.
