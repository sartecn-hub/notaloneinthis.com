"""Download substance use treatment locations near Chicago / Cook County
from SAMHSA's FindTreatment.gov and save a compact JSON file for the site."""
import collections
import json
import time
import urllib.parse
import urllib.request

BASE = "https://findtreatment.gov/locator/exportsAsJson/v2"
# A few centers so the whole county is covered (Chicago, NW, S and W suburbs)
CENTERS = [(41.8781, -87.6298), (42.0334, -88.0834), (41.5061, -87.6356), (41.8500, -87.8800)]
RADIUS_M = 30000
PAGE_SIZE = 200
# Rough Cook County bounding box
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
        s[code] = {"label": item.get("f1"), "values": vals}
    return s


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
            key = (r.get("name1"), r.get("street1"), r.get("zip"))
            if key in seen:
                continue
            seen.add(key)
            s = services(r)
            for c, v in s.items():
                codes[(c, v["label"])] += 1
            text = " | ".join(v for x in s.values() for v in x["values"]).lower()
            clinics.append({
                "name": " ".join(x for x in [r.get("name1"), r.get("name2")] if x),
                "street": ", ".join(x for x in [r.get("street1"), r.get("street2")] if x),
                "city": r.get("city"),
                "zip": r.get("zip"),
                "phone": r.get("intake1") or r.get("phone"),
                "website": r.get("website"),
                "lat": round(la, 5),
                "lng": round(lo, 5),
                "f": {
                    "medicaid": "medicaid" in text,
                    "free": any(w in text for w in ["sliding fee", "payment assistance", "no payment"]),
                    "detox": "detox" in text,
                    "residential": "residential" in text,
                    "outpatient": "outpatient" in text,
                    "mat": any(w in text for w in ["buprenorphine", "methadone", "naltrexone"]),
                    "spanish": "spanish" in text,
                    "youth": "adolescent" in text,
                },
                "services": {v["label"]: v["values"] for v in s.values()},
            })
    clinics.sort(key=lambda c: (c["city"] or "", c["name"] or ""))
    print("service codes seen:")
    for (c, label), n in codes.most_common():
        print(f"  {c}: {label} ({n})")
    with open("data/clinics.json", "w") as f:
        json.dump({"source": "SAMHSA FindTreatment.gov", "updated": time.strftime("%Y-%m-%d"),
                   "count": len(clinics), "clinics": clinics}, f, separators=(",", ":"))
    print(f"saved {len(clinics)} clinics")


if __name__ == "__main__":
    main()
