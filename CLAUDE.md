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

## Design (V5.3, based on Canva's font-pairing guide)
- Fonts: Source Serif 4 for reading content and headlines; Source Sans 3 for interface (buttons, labels, metadata).
- One accent color (`--accent: #d6336c`) on navy (`--navy: #1b2a4a`) and paper background (`--paper: #f7f4ee`); flat backgrounds, no images.
- Minimal text; clear hierarchy by size and weight.
