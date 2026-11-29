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


if __name__ == "__main__":
    main()
