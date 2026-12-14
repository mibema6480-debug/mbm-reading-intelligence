#!/usr/bin/env python3
"""Build a self-contained single HTML file (works offline, can be sent as an attachment).

Usage:
  python3 tools/build_single_file.py                      # -> dist/MBM_Reading_Intelligence.html
  python3 tools/build_single_file.py --newsletters PATH   # personal copy with newsletter texts
                                                          # (keep that JSON OUT of the repo)
Newsletter JSON format: {"<gmail-id>": {"subject": "...", "date": "...", "text": "...", "articles": ["HBR-001", ...]}}

Inlines docs/css/styles.css, docs/js/store.js, docs/js/app.js and docs/data/*.json.
"""
import argparse
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--newsletters", help="Private newsletters JSON (not stored in the repo)")
    ap.add_argument("--out", default=str(ROOT / "dist" / "MBM_Reading_Intelligence.html"))
    args = ap.parse_args()

    data = {}
    for name in ["collections", "library", "media"]:
        data[name] = json.loads((DOCS / "data" / f"{name}.json").read_text(encoding="utf-8"))
    data["newsletters"] = {}
    if args.newsletters:
        newsletters = json.loads(pathlib.Path(args.newsletters).read_text(encoding="utf-8"))
        # Each newsletter lists the article ids it belongs to: {"<key>": {"subject", "date", "text", "articles": [ids]}}
        for key, item in newsletters.items():
            for article_id in item.get("articles", []):
                if article_id in data["library"]:
                    data["library"][article_id]["newsletterKey"] = key
        data["newsletters"] = {k: {f: v.get(f, "") for f in ("subject", "date", "text")} for k, v in newsletters.items()}

    html = (DOCS / "index.html").read_text(encoding="utf-8")
    css = (DOCS / "css" / "styles.css").read_text(encoding="utf-8")
    store = (DOCS / "js" / "store.js").read_text(encoding="utf-8")
    app = (DOCS / "js" / "app.js").read_text(encoding="utf-8")
    payload = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")

    replacements = {
        '<link rel="stylesheet" href="css/styles.css">': "<style>\n" + css + "\n</style>",
        '<script src="js/store.js"></script>': "<script>window.MBM_EMBEDDED_DATA=" + payload + ";</script>\n<script>\n" + store + "\n</script>",
        '<script src="js/app.js"></script>': "<script>\n" + app + "\n</script>",
        # The recipe book is a separate page of the website.
        'href="recetas/"': 'href="https://mibema6480-debug.github.io/mbm-reading-intelligence/recetas/"',
    }
    # The installable-app tags (manifest, icons) only work on the website, not in a standalone file.
    html, n = re.subn(r"\n?[ \t]*<!-- PWA -->.*?<!-- /PWA -->", "", html, flags=re.S)
    if n != 1:
        raise SystemExit("Expected exactly one <!-- PWA --> block in index.html")
    for old, new in replacements.items():
        if html.count(old) != 1:
            raise SystemExit(f"Expected exactly one occurrence of: {old}")
        html = html.replace(old, new)

    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(f"Wrote {out} ({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
