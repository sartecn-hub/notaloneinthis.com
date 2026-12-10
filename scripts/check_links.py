#!/usr/bin/env python3
"""Check every page for broken links and phone numbers that look wrong.

What it checks:
  * Links to other sites: does the page still load? (404, gone, server errors)
  * Links between our own pages: does the page, and the #section, exist?
  * Phone links (tel:): is the number a sensible length, and does the number
    shown on the page match the number that gets dialled?
  * The clinic list (data/clinics.json): was it refreshed in the last 3 weeks?

Run it from the repository root:

    python scripts/check_links.py              # everything
    python scripts/check_links.py --offline    # skip the web requests

It prints a Markdown report (also saved to link-report.md) and exits 1 if it
found a problem. A GitHub Action (.github/workflows/check-links.yml) runs it
every month and opens an issue with the report when something needs fixing.
"""

import argparse
import concurrent.futures
import datetime
import html
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_PAGES = {"google8839f1fc91ec2c09.html"}
# Hosts that are fine but refuse automated checks, or are assets, not links.
SKIP_HOSTS = {
    "fonts.googleapis.com", "fonts.gstatic.com", "images.unsplash.com",
    "notaloneinthis.com", "www.notaloneinthis.com", "schema.org",
    "www.w3.org", "www.sitemaps.org",
}
# Status codes that usually mean "this site blocks robots", not "this link is broken".
BLOCKED_CODES = {401, 403, 405, 406, 429, 999}
USER_AGENT = "Mozilla/5.0 (compatible; notaloneinthis-link-check/1.0)"
CLINIC_DATA_MAX_AGE_DAYS = 21


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.links = []          # (href, line)
        self.phones = []         # (href, visible text, line)
        self._tel = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "a" and a.get("name"):
            self.ids.add(a["name"])
        href = a.get("href") or (a.get("src") if tag in ("img", "script", "iframe") else None)
        if not href:
            return
        line = self.getpos()[0]
        if href.startswith("tel:") and tag == "a":
            self._tel = [href, "", line]
        else:
            self.links.append((href, line))

    def handle_data(self, data):
        if self._tel is not None:
            self._tel[1] += data

    def handle_endtag(self, tag):
        if tag == "a" and self._tel is not None:
            self.phones.append(tuple(self._tel))
            self._tel = None


def site_pages():
    pages = [p for p in ROOT.glob("*.html") if p.name not in SKIP_PAGES]
    pages += list((ROOT / "es").glob("*.html"))
    return sorted(pages)


def parse(page, cache={}):
    if page not in cache:
        parser = PageParser()
        parser.feed(page.read_text(encoding="utf-8"))
        cache[page] = parser
    return cache[page]


def resolve_internal(page, href):
    """Return (file path, fragment) for a link to one of our own pages, or None."""
    parsed = urllib.parse.urlparse(href)
    if parsed.scheme in ("http", "https"):
        if parsed.hostname not in ("notaloneinthis.com", "www.notaloneinthis.com"):
            return None
        path = parsed.path
        target = ROOT / path.lstrip("/")
    elif parsed.scheme or href.startswith("//"):
        return None
    else:
        path = parsed.path
        if not path:
            return page, parsed.fragment
        target = (ROOT / path.lstrip("/")) if path.startswith("/") else (page.parent / path)
    target = Path(urllib.parse.unquote(str(target)))
    if path.endswith("/") or target.is_dir():
        target = target / "index.html"
    return target.resolve(), parsed.fragment


def check_internal(pages):
    problems = []
    for page in pages:
        for href, line in parse(page).links:
            res = resolve_internal(page, href)
            if res is None:
                continue
            target, fragment = res
            where = f"{page.relative_to(ROOT)}:{line}"
            if not target.exists():
                problems.append(f"`{where}` links to `{href}`, but that file doesn't exist")
            elif fragment and target.suffix == ".html" and fragment not in parse(target).ids:
                problems.append(f"`{where}` links to `{href}`, but there's no `#{fragment}` section on that page")
    return problems


def check_phones(pages):
    problems = []
    for page in pages:
        for href, text, line in parse(page).phones:
            where = f"{page.relative_to(ROOT)}:{line}"
            # Anything after "," or ";" is an extension (dialled after a pause): fine.
            number = re.split(r"[,;pw]", urllib.parse.unquote(href[4:]), maxsplit=1)[0]
            dialled = re.sub(r"\D", "", number)
            if dialled.startswith("1") and len(dialled) == 11:
                dialled = dialled[1:]
            if len(dialled) not in (3, 10):
                problems.append(f"`{where}`: `{href}` has {len(dialled)} digits (expected a 3-digit line like 988 or a 10-digit number)")
                continue
            if len(dialled) == 10 and dialled[0] in "01":
                problems.append(f"`{where}`: `{href}` isn't a valid US number (area code can't start with {dialled[0]})")
            text = " ".join(html.unescape(text).split())
            # Compare with the first written-out phone number in the link text, if any.
            m = re.search(r"(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}", text)
            shown = re.sub(r"\D", "", m.group(0))[-10:] if m else ""
            if len(shown) == 10 and shown != dialled:
                problems.append(f"`{where}`: the page shows `{text.strip()}` but the link dials `{href}`")
    return problems


def fetch_status(url):
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": USER_AGENT, "Accept": "*/*"})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.status, r.geturl()
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (400, 403, 404, 405, 429, 500, 501, 503):
                continue  # some servers only answer GET properly
            return e.code, url
        except Exception as e:  # DNS failure, timeout, TLS problem...
            if method == "HEAD":
                continue
            return f"no response ({type(e).__name__})", url
    return "no response", url


def check_external(pages):
    where = {}
    for page in pages:
        for href, line in parse(page).links:
            p = urllib.parse.urlparse(href)
            if p.scheme in ("http", "https") and p.hostname and p.hostname not in SKIP_HOSTS:
                url = href.split("#")[0]
                where.setdefault(url, []).append(f"{page.relative_to(ROOT)}:{line}")
    broken, unverified = [], []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        results = dict(zip(where, pool.map(fetch_status, where)))
    for url, (status, _final) in sorted(results.items()):
        pages_txt = ", ".join(f"`{w}`" for w in where[url][:3]) + (" …" if len(where[url]) > 3 else "")
        if isinstance(status, int) and status < 400:
            continue
        if status in BLOCKED_CODES:
            unverified.append(f"{url} ({status}) on {pages_txt}")
        else:
            broken.append(f"{url} → **{status}** on {pages_txt}")
    return broken, unverified, len(where)


def check_clinic_data():
    path = ROOT / "data" / "clinics.json"
    try:
        updated = json.loads(path.read_text(encoding="utf-8")).get("updated", "")
        day = datetime.date.fromisoformat(str(updated)[:10])
    except (OSError, ValueError, AttributeError):
        return [f"Couldn't read the `updated` date in `data/clinics.json`"]
    age = (datetime.date.today() - day).days
    if age > CLINIC_DATA_MAX_AGE_DAYS:
        return [f"The clinic list was last refreshed {age} days ago ({day}). The weekly “Update clinic list” action may be failing."]
    return []


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--offline", action="store_true", help="skip checking links to other websites")
    args = ap.parse_args()

    pages = site_pages()
    sections = []
    total = 0

    def section(title, items, note=""):
        nonlocal total
        total += len(items)
        body = "\n".join(f"- {i}" for i in items) if items else "- ✅ Nothing to fix"
        sections.append(f"## {title}\n\n{note}{body}\n")

    section("Links between our pages", check_internal(pages))
    section("Phone numbers", check_phones(pages))
    section("Clinic list freshness", check_clinic_data())
    unverified = []
    if not args.offline:
        broken, unverified, checked = check_external(pages)
        section("Links to other websites", broken, f"Checked {checked} links.\n\n")

    report = [f"# Link check, {datetime.date.today()}\n",
              f"Checked {len(pages)} pages. **{total} problem(s) found.**\n"]
    report += sections
    if unverified:
        report.append("## Couldn't verify (the site blocks automated checks)\n\n"
                      "These are probably fine. Open them by hand if you want to be sure.\n\n"
                      + "\n".join(f"- {u}" for u in unverified) + "\n")
    text = "\n".join(report)
    (ROOT / "link-report.md").write_text(text, encoding="utf-8")
    print(text)
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    main()
