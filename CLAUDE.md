# Instructions for Claude working on this repository

## Owner and communication
- Owner: MBM (Miguel). Talk to him in **Spanish**. Keep explanations short, logical and simple.
- Everything in the app UI stays in **English** (labels, buttons, messages, data).
- He often works from his phone: prefer changes he can review through the live site link.
- Do not claim something is done, deployed or working unless you verified it (tests pass, page checked).

## What this is
A static site (no framework, no backend) served by GitHub Pages from `docs/`. Read README.md first.

## Workflow for every change
1. Read the relevant files before editing; keep changes minimal and focused.
2. Run `npm test` (and `npm run test:single` when touching store.js, index.html or the build tool). All checks must pass.
3. When changing visuals, take before/after screenshots with Playwright at 390px and 1366px and look at them.
4. Commit with a clear message and push your branch; open a pull request with a short Spanish summary. GitHub Pages republishes `docs/` once the change is on `main` (MBM merges the PR, or merge it yourself only if he asks).
5. Tell MBM in Spanish what changed, how to merge if needed, and give the live link.

## Hard rules
- The repo and site are **public**: never commit notes, backups, emails, newsletter texts, personal data or secrets. Newsletters exist only in private files outside the repo.
- External links must be `https://`. Keep the link fallback (copy-link dialog) working: some in-app viewers block new tabs.
- Preserve the user's localStorage key `mbm.reading.progress.v1` and the backup format (`{app, version, exported, progress}`), so existing notes and backups keep working.
- New collections: verify that every article URL exists and points to the specific article; YouTube links must be `watch?v=` videos; never invent URLs.
- Keep it light: no frameworks or build steps unless MBM agrees.

## Design (V6.2, same look as MBM's "Morning Mining Digest")
- Fonts: Source Serif 4 (600/700) for headlines and titles; IBM Plex Sans (400/600) for reading text and interface.
- Sizes: body 16px/1.55; main title clamp(32px, 4.6vw, 50px); section and article titles clamp(24px, 3vw, 32px); list titles 19px; labels 13px.
- Colors (tokens in docs/css/styles.css): paper #fff1ec, band/cards #ffe3dc, ink #1a1817, muted #5b524d, rules #e9c8bd, teal #0d7680 for links and actions, claret #990f3d for the point that matters. Dark theme: #1c1512 / #2a1f1a / #f3ebe6, teal #4fc1c9, claret #ff7a9c.
- Shapes: 2px ink rules over sections, 1px rules between rows, 4px radius; flat backgrounds, no images. Minimal text.
