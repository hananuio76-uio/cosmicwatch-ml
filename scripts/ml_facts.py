"""Compute ML facts for the dashboard from the real ml/ artifacts (no fabrication)."""
import pandas as pd, numpy as np, joblib, sys
from pathlib import Path

BASE = Path("/home/z/my-project")
df = pd.read_csv(BASE / "ml/data/asteroid_ml_dataset.csv")

print("rows:", len(df), "cols:", list(df.columns))
print("missing per column:", df.isna().sum().to_dict())
print("target: v_rel")

FEATURES = ["dist", "dist_min", "dist_max", "h", "year", "month", "day"]
for f in FEATURES:
    s = df[f]
    print(f"{f}: min={s.min():.6g} max={s.max():.6g} mean={s.mean():.6g} median={s.median():.6g}")

# chronological split as in splits.py
sys.path.insert(0, str(BASE / "ml"))
from splits import chronological_date_split, boundary_report

dfs = df.sort_values(by=["year", "month", "day"]).reset_index(drop=True)
tr, te = chronological_date_split(dfs, test_size=0.2)
info = boundary_report(dfs, tr, te)
print("train size:", len(tr), "test size:", len(te))
print("split info:", info)

# load best model and make one sanity prediction
model = joblib.load(BASE / "ml/models/best_model.pkl")
print("best model type:", type(model).__name__, "| steps:", [n for n, _ in model.steps] if hasattr(model, "steps") else "-")
Xnew = pd.DataFrame([{"dist": 0.02, "dist_min": 0.0198, "dist_max": 0.0202, "h": 22.0, "year": 2025, "month": 6, "day": 15}])
print("sanity prediction (km/s):", float(model.predict(Xnew)[0]))

# prediction on first real test row
Xtest = dfs.loc[te, FEATURES]
ytest = dfs.loc[te, "v_rel"]
p = model.predict(Xtest.iloc[:1])
print("first test row actual vs pred:", float(ytest.iloc[0]), float(p[0]))
