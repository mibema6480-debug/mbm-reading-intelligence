// End-to-end tests for MBM Reading Intelligence (headless Chromium via Playwright).
// Usage:  npm test                 (serves docs/ on a local port and runs every check)
//         npm run test:single      (also tests dist/MBM_Reading_Intelligence.html via file://)
// Env:    CHROME_PATH=/path/to/chrome  to use an installed Chrome instead of Playwright's Chromium.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DOCS = path.join(__dirname, '..', 'docs');
const SINGLE = path.join(__dirname, '..', 'dist', 'MBM_Reading_Intelligence.html');
const testSingle = process.argv.includes('--single');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };

let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('FAIL ' + msg); } };

function serve() {
  const server = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    let file = path.join(DOCS, p);
    if (file.startsWith(DOCS) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); // like GitHub Pages
    if (!file.startsWith(DOCS) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

async function suite(browser, url, label, viewport) {
  console.log(`\n=== ${label} · ${viewport.width}px`);
  const ctx = await browser.newContext({ viewport, acceptDownloads: true });
  const external = [];
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => { external.push(r.request().url()); r.abort(); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(url);
  await page.waitForSelector('#articles .article', { timeout: 8000 });

  const library = JSON.parse(fs.readFileSync(path.join(DOCS, 'data', 'library.json'), 'utf8'));
  const ids = Object.keys(library).sort();
  ok((await page.locator('#articles .article').count()) === ids.length, `library shows ${ids.length} articles`);
  ok((await page.locator('#articles [data-id]').first().getAttribute('data-id')) === ids.slice().sort((a, b) => library[b].score - library[a].score)[0], 'sorted by relevance');
  ok((await page.locator('.rec').count()) === 3, '3 top picks');
  const recipesHref = await page.getAttribute('#recipesLink', 'href');
  ok(label === 'site' ? recipesHref === 'recetas/' : recipesHref === 'https://mibema6480-debug.github.io/mbm-reading-intelligence/recetas/', 'sidebar links to the recipe book');
  ok(await page.isVisible('#recipesLink'), 'recipe book link is visible');

  const popupOpens = async (selector, expectPrefix, name) => {
    const n = external.length;
    const [pop] = await Promise.all([page.waitForEvent('popup', { timeout: 3000 }).catch(() => null), page.click(selector)]);
    await page.waitForTimeout(250);
    const hit = external.slice(n).find((u) => u.startsWith(expectPrefix));
    ok(pop && hit, `${name} opens ${expectPrefix}`);
    if (pop) await pop.close();
  };

  // Links: top picks, every library card, detail, YouTube, Tidal
  await popupOpens('.rec .rec-link', 'https://hbr.org/', 'top pick link');
  ok((await page.locator('#articles .art-link').count()) === ids.length, 'every library card has a real link');
  await popupOpens(`#articles .article:has([data-id="${ids[ids.length - 1]}"]) .art-link`, 'https://hbr.org/', 'last library card link');
  await page.locator(`#articles [data-id="${ids[1]}"]`).click();
  ok((await page.textContent('#detail h2')).includes(library[ids[1]].title.slice(0, 20)), 'card selects article');
  await popupOpens('#detail a.primary', 'https://hbr.org/', 'detail link');

  // Top pick card body switches to Read and reveals details
  await page.click('#watchTab');
  await page.locator('.rec .rec-open').nth(1).click();
  await page.waitForTimeout(500);
  ok(!(await page.evaluate(() => document.getElementById('readPane').hidden)), 'top pick switches to Read');

  // Save + persistence
  const target = ids[3];
  await page.locator(`#articles [data-id="${target}"]`).click();
  await page.selectOption('#readingStatus', 'Reading');
  await page.selectOption('#rating', '4');
  await page.fill('#notes', 'Persistent test note');
  await page.click('#save');
  await page.waitForTimeout(200);
  ok((await page.textContent('#saveMessage')).includes('Saved'), 'save message');
  await page.reload();
  await page.waitForSelector('#articles .article');
  await page.locator(`#articles [data-id="${target}"]`).click();
  ok((await page.inputValue('#notes')) === 'Persistent test note' && (await page.inputValue('#readingStatus')) === 'Reading' && (await page.inputValue('#rating')) === '4', 'progress persists after reload');

  // Unsaved draft survives switching tabs/articles
  await page.fill('#notes', 'Draft only');
  await page.click('#watchTab'); await page.click('#readTab');
  await page.locator(`#articles [data-id="${ids[0]}"]`).click();
  await page.locator(`#articles [data-id="${target}"]`).click();
  ok((await page.inputValue('#notes')) === 'Draft only', 'unsaved draft retained');

  // Backup export / restore into a fresh browser profile
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#exportBackup')]);
  const backupPath = await dl.path();
  ok(JSON.parse(fs.readFileSync(backupPath, 'utf8')).progress[target].notes === 'Persistent test note', 'backup contains saved note');
  const ctx2 = await browser.newContext({ viewport });
  await ctx2.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errors.push(e.message));
  await p2.goto(url);
  await p2.waitForSelector('#articles .article');
  await p2.setInputFiles('#importBackup', backupPath);
  await p2.waitForTimeout(300);
  await p2.locator(`#articles [data-id="${target}"]`).click();
  ok((await p2.inputValue('#notes')) === 'Persistent test note', 'backup restores on another device');
  await p2.setInputFiles('#importBackup', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"x":1}') });
  await p2.waitForTimeout(300);
  ok((await p2.textContent('#backupStatus')).includes('Could not restore'), 'invalid backup rejected');
  await ctx2.close();

  // Watch / Listen discovery
  await page.click('#watchTab');
  const q0 = await page.inputValue('#watchQuery');
  ok(q0.length > 0, 'watch query prefilled');
  await page.click('#watchNext');
  ok((await page.inputValue('#watchQuery')) !== q0, 'try another idea (watch)');
  await popupOpens('#watchGo', 'https://www.youtube.com/results?search_query=', 'YouTube search');
  await page.fill('#watchQuery', '   ');
  const before = external.length;
  await page.click('#watchGo', { force: true });
  await page.waitForTimeout(250);
  ok(external.length === before, 'empty search blocked');
  await page.click('#listenTab');
  ok((await page.inputValue('#listenQuery')).length > 0, 'listen query prefilled');
  await popupOpens('#listenGo', 'https://tidal.com/search?q=', 'Tidal search');

  // Focus mode + Escape
  await page.click('#readTab');
  await page.click('#focusToggle');
  ok(await page.evaluate(() => document.body.classList.contains('focus')), 'focus on');
  await page.keyboard.press('Escape');
  ok(!(await page.evaluate(() => document.body.classList.contains('focus'))), 'escape exits focus');

  ok(errors.length === 0, 'no JavaScript errors: ' + errors.join(' | '));
  await ctx.close();
}

async function blockedPopupFallback(browser, url) {
  // Simulates an in-app viewer that blocks new tabs: the link dialog must appear.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.open = () => null; });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await page.goto(url);
  await page.waitForSelector('.rec .rec-link');
  await page.click('.rec .rec-link');
  ok(await page.evaluate(() => document.getElementById('linkDialog').open), 'blocked new tab shows copy-link dialog');
  await ctx.close();
}

async function installableApp(browser, url) {
  // Manifest + icons for "Add to Home Screen", and the service worker keeps the app usable offline.
  console.log('\n=== installable app (PWA)');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector('#articles .article');

  const manifestHref = await page.getAttribute('link[rel="manifest"]', 'href');
  const manifest = await page.evaluate(async (h) => (await fetch(h)).json(), manifestHref);
  ok(manifest.name === 'MBM Reading Intelligence' && manifest.short_name && manifest.display === 'standalone' && manifest.start_url, 'manifest is valid');
  for (const icon of manifest.icons) {
    const size = await page.evaluate((src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i.naturalWidth + 'x' + i.naturalHeight); i.onerror = () => res('missing'); i.src = src; }), icon.src);
    ok(size === icon.sizes, `icon ${icon.src} is ${icon.sizes}`);
  }
  const touch = await page.getAttribute('link[rel="apple-touch-icon"]', 'href');
  ok((await page.evaluate(async (h) => (await fetch(h)).ok, touch)), 'iPhone home screen icon exists');

  const controlled = await page.evaluate(() => Promise.race([
    navigator.serviceWorker.ready.then(() => navigator.serviceWorker.controller || new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }))).then(() => true),
    new Promise((r) => setTimeout(() => r(false), 8000)),
  ]));
  ok(controlled, 'service worker controls the page');

  // Save a note online, then reload without a connection.
  const id = await page.locator('#articles [data-id]').first().getAttribute('data-id');
  await page.locator(`#articles [data-id="${id}"]`).click();
  await page.fill('#notes', 'Offline test note');
  await page.click('#save');
  await page.waitForTimeout(200);
  await ctx.setOffline(true);
  await page.reload().catch(() => {});
  await page.waitForSelector('#articles .article', { timeout: 8000 }).catch(() => {});
  const library = JSON.parse(fs.readFileSync(path.join(DOCS, 'data', 'library.json'), 'utf8'));
  ok((await page.locator('#articles .article').count()) === Object.keys(library).length, 'library opens offline');
  const paperHex = fs.readFileSync(path.join(DOCS, 'css', 'styles.css'), 'utf8').match(/--paper:\s*#([0-9a-f]{6})/i)[1];
  const paperRgb = `rgb(${parseInt(paperHex.slice(0, 2), 16)}, ${parseInt(paperHex.slice(2, 4), 16)}, ${parseInt(paperHex.slice(4, 6), 16)})`;
  ok((await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === paperRgb, 'styles load offline');
  await page.locator(`#articles [data-id="${id}"]`).click();
  ok((await page.inputValue('#notes')) === 'Offline test note', 'notes available offline');
  await page.click('#watchTab');
  ok((await page.locator('#watchPane .media-card').count()) > 0, 'Watch works offline');
  ok(errors.length === 0, 'no JavaScript errors (PWA): ' + errors.join(' | '));
  await ctx.close();
}

// Recipe book (docs/recetas/): list, filters, search, scaling, no errors, no sideways scroll on phones.
async function recipes(browser, url, viewport) {
  console.log(`\n=== recetas · ${viewport.width}px`);
  const ctx = await browser.newContext({ viewport });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(url + 'recetas/');
  await page.waitForSelector('#rows .row', { timeout: 8000 });
  ok((await page.locator('#rows .row').count()) === 16, 'recipe book lists 16 recipes');
  await page.click('.tile[data-f="Cookies"]');
  ok((await page.locator('#rows .row').count()) === 9, 'Cookies filter shows 9');
  await page.click('.tile[data-f="all"]');
  await page.fill('#q', 'pistacho');
  ok((await page.locator('#rows .row').count()) === 1, 'search finds the pistachio cookies');
  await page.fill('#q', '');
  await page.click('#rows .row[data-id="marmoleado"]');
  await page.waitForSelector('#detail .ing');
  ok(/#marmoleado$/.test(page.url()), 'a recipe has its own link');
  await page.click('#detail [data-x="2"]');
  ok((await page.locator('#detail .ing li:not(.sub)').first().innerText()).trim() === '400 g de azúcar', '2x doubles the quantities');
  ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= viewport.width, 'no sideways scroll');
  ok(!(await page.isVisible('#home')), 'no back link when opened directly (shared link)');
  await page.emulateMedia({ colorScheme: 'dark' });
  ok((await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(255, 241, 236)', 'recipe book stays light on a phone in dark mode');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(url);
  await page.waitForSelector('#articles .article', { timeout: 8000 });
  await page.click('#recipesLink');
  await page.waitForSelector('#rows .row', { state: 'attached', timeout: 8000 });
  ok(await page.isVisible('#home'), 'back link to the reading app when coming from it');
  await page.click('#home');
  await page.waitForSelector('#articles .article', { timeout: 8000 });
  ok(true, 'back link returns to the reading app');
  ok(errors.length === 0, 'no JavaScript errors (recetas): ' + errors.join(' | '));
  await ctx.close();
}

(async () => {
  const server = await serve();
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] } : {});
  try {
    for (const vp of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) await suite(browser, url, 'site', vp);
    await blockedPopupFallback(browser, url);
    await installableApp(browser, url);
    for (const vp of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) await recipes(browser, url, vp);
    if (testSingle) {
      if (!fs.existsSync(SINGLE)) throw new Error('Run: python3 tools/build_single_file.py');
      await suite(browser, 'file://' + SINGLE, 'single file', { width: 390, height: 844 });
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
})();
