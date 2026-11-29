"""Download substance use treatment locations near Chicago / Cook County
from SAMHSA's FindTreatment.gov and save a compact JSON file for the site."""
import collections
import html
import re
import sys
import urllib.parse as _up
import json
import time
import urllib.parse
import urllib.request

BASE = "https://findtreatment.gov/locator/exportsAsJson/v2"
# A few centers so the whole county is covered (Chicago, NW, S and W suburbs)
CENTERS = [(41.8781, -87.6298), (42.0334, -88.0834), (41.5061, -87.6356), (41.8500, -87.8800)]
RADIUS_M = 30000
PAGE_SIZE = 200
# Rough Cook County bounding box (non-Cook towns are dropped below)
LAT_MIN, LAT_MAX, LNG_MIN, LNG_MAX = 41.46, 42.16, -88.27, -87.52


def fetch(lat, lng):
    out, page = [], 1
    while True:
        q = urllib.parse.urlencode({"sAddr": f"{lat},{lng}", "limitType": 2, "limitValue": RADIUS_M,
                                    "sType": "SA", "pageSize": PAGE_SIZE, "page": page})
        req = urllib.request.Request(f"{BASE}?{q}", headers={"User-Agent": "clinic-directory-builder"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.load(r)
        rows = data.get("rows") or []
        out += rows
        print(f"center {lat},{lng} page {page}: {len(rows)} rows (keys: {list(data.keys())})")
        if len(rows) < PAGE_SIZE or page >= 50:
            break
        page += 1
        time.sleep(1)
    return out


def services(row):
    s = {}
    for item in row.get("services") or []:
        code = item.get("f2") or item.get("f1")
        vals = [v.strip() for v in (item.get("f3") or "").split(";") if v.strip()]
        s[(item.get("f1") or code).strip()] = vals
    return s


# Towns inside the bounding box that are not in Cook County (DuPage, Lake, Will, Kane, Indiana)
NOT_COOK = {c.lower() for c in """Addison|Wheaton|Naperville|Lombard|Downers Grove|Glen Ellyn|Elmhurst|Villa Park|Westmont|Lisle|Woodridge|Bolingbrook|Oak Brook|Oakbrook Terrace|Bloomingdale|Carol Stream|Glendale Heights|Itasca|Wood Dale|Darien|Willowbrook|Clarendon Hills|Winfield|West Chicago|Warrenville|Lake Zurich|Deerfield|Highland Park|Lake Forest|Lake Bluff|Highwood|Waukegan|Vernon Hills|Libertyville|Mundelein|Lincolnshire|Long Grove|Joliet|New Lenox|Frankfort|Mokena|Lockport|Plainfield|Romeoville|Homer Glen|Crete|Monee|Peotone|University Park|Elgin|South Elgin|Saint Charles|St. Charles|Geneva|Batavia|Aurora|Hammond|Gary|Munster|Highland|Dyer|Schererville|East Chicago|Whiting|Merrillville|Crown Point|Hobart|Lansing IN""".split("|")}


def vals(s, label):
    return " | ".join(s.get(label, [])).lower()


def flags(s):
    setting = vals(s, "Service Setting")
    pay = vals(s, "Payment/Insurance/Funding Accepted")
    assist = vals(s, "Payment Assistance Available")
    meds = vals(s, "Opioid Medications used in Treatment") + " " + vals(s, "Pharmacotherapies") + " " + vals(s, "Type of Opioid Treatment")
    return {
        "medicaid": "medicaid" in pay,
        "free": "sliding fee" in assist or "payment assistance" in assist or "no payment" in pay,
        "detox": "detox" in setting or bool(s.get("Detoxification (medical withdrawal) Services")),
        "residential": "residential" in setting or "hospital inpatient" in setting,
        "outpatient": "outpatient" in setting,
        "mat": any(w in meds for w in ["buprenorphine", "methadone", "naltrexone"]),
        "spanish": "spanish" in vals(s, "Language Services").replace("excluding spanish", ""),
        "youth": "adolescent" in vals(s, "Age Groups Accepted"),
    }


LABELS_ES = [("medicaid", "Medicaid"), ("free", "Tarifa según ingresos / ayuda para pagar"), ("detox", "Desintoxicación"),
             ("residential", "Residencial"), ("outpatient", "Ambulatorio"), ("mat", "Medicamentos (MAT)"),
             ("spanish", "En español"), ("youth", "Adolescentes")]
LABELS = [("medicaid", "Medicaid"), ("free", "Sliding scale / payment help"), ("detox", "Detox"),
          ("residential", "Residential"), ("outpatient", "Outpatient"), ("mat", "Medication (MAT)"),
          ("spanish", "Spanish"), ("youth", "Teens")]


def tel_href(phone):
    parts = re.split(r"\s*(?:x|ext\.?|extension)\s*", phone or "", maxsplit=1, flags=re.I)
    num = re.sub(r"[^0-9+]", "", parts[0])
    ext = re.sub(r"[^0-9]", "", parts[1]) if len(parts) > 1 else ""
    return "tel:" + num + ("," + ext if ext else "")


def web_href(w):
    w = (w or "").strip()
    if not w:
        return ""
    if not re.match(r"^https?://", w, re.I):
        w = "https://" + w
    return w if re.match(r"^https?://[^\s\"<>]+$", w, re.I) else ""


def card(c, es=False):
    e = html.escape
    addr = ", ".join(x for x in [c.get("street"), c.get("city"), "IL " + (c.get("zip") or "")] if x)
    maps = "https://www.google.com/maps/search/?api=1&query=" + _up.quote(f"{c.get('name')} {addr}")
    tags = "".join(f'<span class="cf-tag">{lbl}</span>' for k, lbl in (LABELS_ES if es else LABELS) if c["f"].get(k))
    web = web_href(c.get("website"))
    actions = ""
    if c.get("phone"):
        actions += f'<a class="cf-call" href="{e(tel_href(c["phone"]))}">{"Llamar al" if es else "Call"} {e(c["phone"])}</a>'
    if web:
        actions += f'<a class="cf-web" href="{e(web)}" target="_blank" rel="noopener">{"Sitio web" if es else "Website"}</a>'
    return (f'<li class="cf-card"><h2>{e(c.get("name") or "")}</h2>'
            f'<p class="cf-addr"><a href="{e(maps)}" target="_blank" rel="noopener">{e(addr)}</a></p>'
            + (f'<div class="cf-tags">{tags}</div>' if tags else "")
            + f'<div class="cf-actions">{actions}</div></li>')


def render_html(clinics, page="clinics.html", es=False):
    """Write the full list into the page so it works without JavaScript and search engines can read it."""
    ordered = sorted(clinics, key=lambda c: (c.get("city") != "Chicago", c.get("city") or "", c.get("name") or ""))
    body = "\n" + "\n".join(card(c, es) for c in ordered) + "\n"
    with open(page) as f:
        s = f.read()
    s = re.sub(r"<!--CLINICS-START-->.*?<!--CLINICS-END-->", lambda m: "<!--CLINICS-START-->" + body + "<!--CLINICS-END-->", s, flags=re.S)
    with open(page, "w") as f:
        f.write(s)
    print(f"wrote {len(ordered)} clinics into {page}")


def main():
    seen, clinics, codes = set(), [], collections.Counter()
    for lat, lng in CENTERS:
        for r in fetch(lat, lng):
            try:
                la, lo = float(r.get("latitude")), float(r.get("longitude"))
            except (TypeError, ValueError):
                continue
            if not (LAT_MIN <= la <= LAT_MAX and LNG_MIN <= lo <= LNG_MAX):
                continue
            if (r.get("city") or "").strip().lower() in NOT_COOK:
                continue
            key = (r.get("name1"), r.get("street1"), r.get("zip"))
            if key in seen:
                continue
            seen.add(key)
            s = services(r)
            for label in s:
                codes[label] += 1
            clinics.append({
                "name": " ".join(x for x in [r.get("name1"), r.get("name2")] if x),
                "street": ", ".join(x for x in [r.get("street1"), r.get("street2")] if x),
                "city": r.get("city"),
                "zip": r.get("zip"),
                "phone": r.get("intake1") or r.get("phone"),
                "website": r.get("website"),
                "lat": round(la, 5),
                "lng": round(lo, 5),
                "f": flags(s),
            })
    clinics.sort(key=lambda c: (c["city"] or "", c["name"] or ""))
    print("service codes seen:")
    for label, n in codes.most_common():
        print(f"  {label} ({n})")
    with open("data/clinics.json", "w") as f:
        json.dump({"source": "SAMHSA FindTreatment.gov", "updated": time.strftime("%Y-%m-%d"),
                   "count": len(clinics), "clinics": clinics}, f, separators=(",", ":"))
    print(f"saved {len(clinics)} clinics")
    render_html(clinics)
    render_html(clinics, "es/clinics.html", es=True)


if __name__ == "__main__":
    if "--html-only" in sys.argv:
        with open("data/clinics.json") as f:
            data = json.load(f)["clinics"]
        render_html(data)
        render_html(data, "es/clinics.html", es=True)
    else:
        main()
