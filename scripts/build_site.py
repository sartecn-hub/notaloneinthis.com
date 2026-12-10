#!/usr/bin/env python3
"""Keep the shared parts of every page in sync, and rebuild sitemap.xml.

The top menu, the mobile menu and the footer are written once per language in
partials/en/ and partials/es/. This script copies them into every page, fills
in the small bits that differ per page (the EN/ES switch link, the highlighted
menu item, "#start" vs "index.html#start" on the home page), and then rebuilds
sitemap.xml with each page's last-changed date and its English/Spanish pair.

Run it from the repository root:

    python scripts/build_site.py           # update the pages and the sitemap
    python scripts/build_site.py --check   # only report pages that are out of date

A GitHub Action (.github/workflows/build-site.yml) runs it on every push to
main, so editing a partial and pushing is enough.
"""

import argparse
import datetime
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://notaloneinthis.com"
LANGS = ("en", "es")
# Pages that are not part of the site itself.
SKIP = {"google8839f1fc91ec2c09.html"}
# Commits made by this script don't count as a content change in the sitemap.
BUILD_COMMIT_MESSAGE = "Sync shared header, footer and sitemap"

# Each shared block: partial file name and a regex that finds it in a page.
BLOCKS = [
    ("nav.html", re.compile(r'^[ \t]*<nav class="nav"[^>]*>.*?</nav>\n', re.S | re.M)),
    ("mobile-menu.html", re.compile(r'^[ \t]*<div class="mobile-menu"[^>]*>.*?</div>\n', re.S | re.M)),
    ("footer.html", re.compile(r"^[ \t]*<footer>.*?</footer>\n", re.S | re.M)),
]

LANG_LABEL = {
    # (language of the page, does this page exist in the other language?)
    ("en", True): "Leer esta página en español",
    ("en", False): "Ver el sitio en español",
    ("es", True): "Read this page in English",
    ("es", False): "View the site in English",
}


def pages(lang):
    folder = ROOT if lang == "en" else ROOT / "es"
    return sorted(p for p in folder.glob("*.html") if p.name not in SKIP)


def counterpart(page, lang):
    """The same page in the other language, or None."""
    other = (ROOT / "es" / page.name) if lang == "en" else (ROOT / page.name)
    return other if other.exists() else None


def lang_href(page, lang):
    other = counterpart(page, lang)
    if lang == "en":
        return "es/" if other is None or page.name == "index.html" else f"es/{page.name}"
    return "../" if other is None or page.name == "index.html" else f"../{page.name}"


def render(partial, name, page, lang):
    other = counterpart(page, lang)
    out = partial.replace("{{LANG_HREF}}", lang_href(page, lang))
    out = out.replace("{{LANG_LABEL}}", LANG_LABEL[(lang, other is not None)])
    if name == "footer.html":
        return out
    if page.name == "index.html":
        # On the home page, menu links to its own sections stay on the page.
        out = out.replace('href="index.html#', 'href="#')
    else:
        # Highlight the current page in the top menu.
        out = out.replace(
            f'<li><a href="{page.name}">', f'<li><a href="{page.name}" class="active">'
        )
    return out


# The splash-green look and small touches, loaded last in every page's <head>.
SPLASH_TAGS = (
    '  <link rel="stylesheet" href="{p}assets/splash.css" />\n'
    '  <script src="{p}assets/splash.js" defer></script>\n'
)


def add_splash(html, lang):
    if "assets/splash.css" in html:
        return html
    tags = SPLASH_TAGS.format(p="" if lang == "en" else "../")
    return html.replace("</head>", tags + "</head>", 1)


def sync_page(page, lang, partials, write):
    html = page.read_text(encoding="utf-8")
    new = add_splash(html, lang)
    for name, pattern in BLOCKS:
        found = pattern.findall(new)
        if len(found) != 1:
            print(f"  ! {page.relative_to(ROOT)}: expected one {name} block, found {len(found)}; skipped")
            continue
        block = render(partials[name], name, page, lang)
        new = pattern.sub(lambda m: block, new, count=1)
    if new != html:
        if write:
            page.write_text(new, encoding="utf-8")
        return True
    return False


def last_changed(path):
    """Date of the last commit that changed this file (ignoring this script's own commits)."""
    try:
        out = subprocess.run(
            ["git", "log", "-1", "--format=%cs", "--invert-grep",
             f"--grep=^{BUILD_COMMIT_MESSAGE}", "--", str(path.relative_to(ROOT))],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        out = ""
    return out or datetime.date.today().isoformat()


def url_for(page, lang):
    prefix = "/" if lang == "en" else "/es/"
    return SITE + prefix + ("" if page.name == "index.html" else page.name)


def build_sitemap():
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ]
    for lang in LANGS:
        for page in pages(lang):
            # Home page first is nice but not required; keep a stable order.
            lines.append("  <url>")
            lines.append(f"    <loc>{url_for(page, lang)}</loc>")
            lines.append(f"    <lastmod>{last_changed(page)}</lastmod>")
            other = counterpart(page, lang)
            if other is not None:
                en, es = (page, other) if lang == "en" else (other, page)
                lines.append(f'    <xhtml:link rel="alternate" hreflang="en" href="{url_for(en, "en")}" />')
                lines.append(f'    <xhtml:link rel="alternate" hreflang="es" href="{url_for(es, "es")}" />')
                lines.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{url_for(en, "en")}" />')
            lines.append("  </url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--check", action="store_true", help="report out-of-date pages and exit 1; change nothing")
    args = ap.parse_args()
    write = not args.check

    changed = []
    for lang in LANGS:
        partials = {name: (ROOT / "partials" / lang / name).read_text(encoding="utf-8") for name, _ in BLOCKS}
        for page in pages(lang):
            if sync_page(page, lang, partials, write):
                changed.append(str(page.relative_to(ROOT)))

    sitemap = ROOT / "sitemap.xml"
    new_sitemap = build_sitemap()
    if sitemap.read_text(encoding="utf-8") != new_sitemap:
        changed.append("sitemap.xml")
        if write:
            sitemap.write_text(new_sitemap, encoding="utf-8")

    verb = "Out of date" if args.check else "Updated"
    if changed:
        print(f"{verb}: " + ", ".join(changed))
    else:
        print("Everything is already in sync.")
    if args.check and changed:
        sys.exit(1)


if __name__ == "__main__":
    main()
