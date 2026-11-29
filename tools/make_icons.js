// Generates the app icons in docs/icons/ (run once after changing the design: node tools/make_icons.js).
// Design: navy square, "MBM" in Source Serif 4, one accent line. Content stays inside the
// central 60% so the same image also works as a "maskable" icon (Android crops it to a circle).
const path = require('path');
const { chromium } = require('playwright');

const OUT = path.join(__dirname, '..', 'docs', 'icons');
const SIZES = { 'icon-512.png': 512, 'icon-192.png': 192, 'apple-touch-icon.png': 180, 'favicon-32.png': 32 };

const page = (size) => `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,600&display=block" rel="stylesheet">
<style>
  html,body{margin:0}
  .icon{width:${size}px;height:${size}px;background:#1b2a4a;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .txt{font:600 ${Math.round(size * 0.25)}px/1 "Source Serif 4",Georgia,serif;color:#fff;letter-spacing:.02em}
  .bar{width:${Math.round(size * 0.34)}px;height:${Math.max(2, Math.round(size * 0.035))}px;background:#d6336c;margin-top:${Math.round(size * 0.07)}px;border-radius:${size}px}
</style></head><body><div class="icon"><div class="txt">MBM</div>${size >= 64 ? '<div class="bar"></div>' : ''}</div></body></html>`;

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  for (const [file, size] of Object.entries(SIZES)) {
    const p = await browser.newPage({ viewport: { width: size, height: size } });
    await p.setContent(page(size), { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.locator('.icon').screenshot({ path: path.join(OUT, file) });
    await p.close();
    console.log('Wrote docs/icons/' + file);
  }
  await browser.close();
})();
