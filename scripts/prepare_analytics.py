"""Normalize the bundled international data snapshot for Python/Power BI.
Run from any directory: python scripts/prepare_analytics.py
Only observed values are exported; missing observations are counted separately.
"""
import csv
import json
import math
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "public" / "data"
CATS = ["Theft", "Burglary", "Robbery", "Serious assault", "Kidnapping", "Sexual violence"]
raw = json.loads((DATA / "countries.json").read_text(encoding="utf-8"))
who = json.loads((DATA / "who-mortality.json").read_text(encoding="utf-8"))
countries = [c for c in raw if c.get("numeric") and c["code"] != "ATA"]
assert len({c["code"] for c in countries}) == len(countries), "Duplicate country code"
rows, keys, invalid = [], set(), 0
coverage = Counter()
for c in sorted(countries, key=lambda c: c["code"]):
    for year in range(2000, 2027):
        d = c.get("years", {}).get(str(year), {})
        w = who.get(c["code"], {}).get(str(year), {})
        for metric in ("count", "rate"):
            offences = d.get("offences" if metric == "count" else "offenceRates", {})
            indicators = [(label, offences.get(label), "UNODC recorded offences") for label in CATS]
            indicators += [("Intentional homicide", d.get(metric), "UNODC / OWID"), ("WHO homicide mortality", w.get(metric), "WHO / OWID")]
            for label, value, source in indicators:
                if value is None:
                    continue
                if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
                    invalid += 1
                    continue
                key = (c["code"], year, label, metric)
                assert key not in keys, f"Duplicate observation: {key}"
                keys.add(key)
                rows.append([c["code"], c["name"], c.get("region") or "Unclassified", year, label, metric, value, source])
                coverage[(year, label, metric)] += 1
assert invalid == 0, f"{invalid} invalid values; investigate before publishing"
with (DATA / "analytics-clean.csv").open("w", encoding="utf-8-sig", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["iso3", "country", "region", "year", "indicator", "metric", "value", "source"])
    writer.writerows(rows)
expected = len(countries) * 27 * 8 * 2
audit = {"countries": len(countries), "startYear": 2000, "endYear": 2026, "indicators": 8,
         "observed": len(rows), "possible": expected, "missing": expected-len(rows),
         "duplicateKeys": len(rows)-len(keys), "invalidValues": invalid,
         "latestObservedYear": max(r[3] for r in rows),
         "coverage": [{"year": y, "indicator": i, "metric": m, "reported": coverage[y, i, m]}
                      for y in range(2000, 2027) for i in CATS+["Intentional homicide", "WHO homicide mortality"]
                      for m in ("count", "rate")]}
(DATA / "analytics-audit.json").write_text(json.dumps(audit, separators=(",", ":")), encoding="utf-8")
print(json.dumps({k: v for k, v in audit.items() if k != "coverage"}, indent=2))
