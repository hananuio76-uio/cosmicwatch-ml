"""Verify record counts in pipeline outputs and dashboard data sources."""
import sqlite3, csv, os

BASE = "/home/z/my-project"  # live project root

def count_db(path):
    con = sqlite3.connect(path)
    tables = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")]
    out = {"tables": {}}
    for t in tables:
        try:
            out["tables"][t] = con.execute(f"SELECT COUNT(*) FROM [{t}]").fetchone()[0]
        except Exception as e:
            out["tables"][t] = f"ERR {e}"
    # columns of main table
    main = None
    for t in tables:
        if "asteroid" in t.lower():
            main = t
    if main:
        cols = [r[1] for r in con.execute(f"PRAGMA table_info([{main}])")]
        out["main"] = main
        out["columns"] = cols
        years = con.execute(f"SELECT substr(close_approach_date,1,4), COUNT(*) FROM [{main}] GROUP BY 1").fetchall() if "close_approach_date" in cols else None
        out["years"] = years
    con.close()
    return out

def count_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.reader(f))
    return {"rows_incl_header": len(rows), "header": rows[0][:15] if rows else None}

for label, path in [
    ("PIPELINE DB", f"{BASE}/cosmicwatch_pipeline/data/database/cosmicwatch.db"),
    ("DASHBOARD DB", f"{BASE}/db/cosmicwatch.db"),
]:
    print(f"== {label} ==")
    for k, v in count_db(path).items():
        print(f"  {k}: {v}")

for label, path in [
    ("PIPELINE CSV (asteroids_clean.csv)", f"{BASE}/cosmicwatch_pipeline/data/processed/asteroids_clean.csv"),
    ("PIPELINE CSV (asteroids_cleaned.csv)", f"{BASE}/cosmicwatch_pipeline/data/processed/asteroids_cleaned.csv"),
    ("DASHBOARD CSV", f"{BASE}/db/asteroids_clean.csv"),
]:
    print(f"== {label} ==")
    for k, v in count_csv(path).items():
        print(f"  {k}: {v}")

# md5 of pipeline db vs dashboard db
import hashlib
def md5(p):
    h = hashlib.md5()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()
print("MD5 pipeline db:", md5(f"{BASE}/cosmicwatch_pipeline/data/database/cosmicwatch.db"))
print("MD5 dashboard db:", md5(f"{BASE}/db/cosmicwatch.db"))
print("MD5 pipeline csv:", md5(f"{BASE}/cosmicwatch_pipeline/data/processed/asteroids_clean.csv"))
print("MD5 dashboard csv:", md5(f"{BASE}/db/asteroids_clean.csv"))
