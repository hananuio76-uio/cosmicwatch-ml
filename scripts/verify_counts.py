"""Verify record counts in pipeline outputs and dashboard data sources."""
from contextlib import closing
from pathlib import Path
import csv, hashlib, sqlite3

BASE = Path(__file__).resolve().parents[1]


def count_db(path):
    with closing(sqlite3.connect(path)) as con:
        tables = [r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")]
        out = {"tables": {}}
        for t in tables:
            try:
                out["tables"][t] = con.execute(f"SELECT COUNT(*) FROM [{t}]").fetchone()[0]
            except Exception as e:
                out["tables"][t] = f"ERR {e}"
        main = next((t for t in tables if "asteroid" in t.lower()), None)
        if main:
            cols = [r[1] for r in con.execute(f"PRAGMA table_info([{main}])")]
            out["main"] = main
            out["columns"] = cols
            date_col = "cd" if "cd" in cols else "close_approach_date" if "close_approach_date" in cols else None
            out["years"] = (
                con.execute(f"SELECT substr([{date_col}],1,4), COUNT(*) FROM [{main}] GROUP BY 1").fetchall()
                if date_col
                else None
            )
    return out


def count_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.reader(f))
    return {"rows_incl_header": len(rows), "header": rows[0][:15] if rows else None}


def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


for label, path in [
    ("PIPELINE DB", BASE / "cosmicwatch_pipeline/data/database/cosmicwatch.db"),
    ("DASHBOARD DB", BASE / "db/cosmicwatch.db"),
]:
    print(f"== {label} ==")
    for k, v in count_db(path).items():
        print(f"  {k}: {v}")

for label, path in [
    ("PIPELINE CSV (asteroids_clean.csv)", BASE / "cosmicwatch_pipeline/data/processed/asteroids_clean.csv"),
    ("PIPELINE CSV (asteroids_cleaned.csv)", BASE / "cosmicwatch_pipeline/data/processed/asteroids_cleaned.csv"),
    ("DASHBOARD CSV", BASE / "db/asteroids_clean.csv"),
]:
    print(f"== {label} ==")
    for k, v in count_csv(path).items():
        print(f"  {k}: {v}")

print("MD5 pipeline db:", md5(BASE / "cosmicwatch_pipeline/data/database/cosmicwatch.db"))
print("MD5 dashboard db:", md5(BASE / "db/cosmicwatch.db"))
print("MD5 pipeline csv:", md5(BASE / "cosmicwatch_pipeline/data/processed/asteroids_clean.csv"))
print("MD5 dashboard csv:", md5(BASE / "db/asteroids_clean.csv"))
