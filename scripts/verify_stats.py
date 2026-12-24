"""Recompute the authoritative dashboard statistics from the synced dashboard DB."""
from contextlib import closing
from pathlib import Path
import sqlite3, statistics, math

DB_PATH = Path(__file__).resolve().parents[1] / "db" / "cosmicwatch.db"

with closing(sqlite3.connect(DB_PATH)) as con:
    rows = con.execute(
        "SELECT des, cd, dist, v_rel, diameter, fullname FROM asteroid_approaches"
    ).fetchall()

dists = [r[2] for r in rows]
vels = [r[3] for r in rows]
years = {}
for des, cd, dist, v, diam, fn in rows:
    y = str(cd)[:4]
    years[y] = years.get(y, 0) + 1

closest = min(rows, key=lambda r: r[2])
fastest = max(rows, key=lambda r: r[3])

n = len(rows)
md = statistics.mean(dists)
med = statistics.median(dists)
mv = statistics.mean(vels)
mxv = max(vels)

# Pearson correlation dist vs v_rel
md_ = sum(dists) / n
mv_ = sum(vels) / n
cov = sum((d - md_) * (v - mv_) for d, v in zip(dists, vels))
sdd = math.sqrt(sum((d - md_) ** 2 for d in dists))
sdv = math.sqrt(sum((v - mv_) ** 2 for v in vels))
pearson = cov / (sdd * sdv)

# IQR outliers for velocity
q = statistics.quantiles(vels, n=4, method="inclusive")
iqr = q[2] - q[0]
outliers = sum(1 for v in vels if v < q[0] - 1.5 * iqr or v > q[2] + 1.5 * iqr)

diam_avail = sum(1 for r in rows if r[4] is not None)
diam_missing = n - diam_avail

print(f"total records:        {n}")
print(f"yearly counts:        {dict(sorted(years.items()))}  (sum={sum(years.values())})")
print(f"avg distance (AU):    {md:.6f}")
print(f"median distance (AU): {med:.6f}")
print(f"avg velocity (km/s):  {mv:.6f}")
print(f"max velocity (km/s):  {mxv:.6f}")
print(f"closest asteroid:     {closest[5].strip()} / {closest[2]:.6f} AU  (des={closest[0]})")
print(f"fastest asteroid:     {fastest[5].strip()} / {fastest[3]:.6f} km/s (des={fastest[0]})")
print(f"pearson dist-vel:     {pearson:.6f}")
print(f"velocity outliers:    {outliers}")
print(f"diameter available:   {diam_avail}")
print(f"diameter missing:     {diam_missing}  (sum={diam_avail + diam_missing})")
