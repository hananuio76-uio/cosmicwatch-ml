"""Generate src/lib/cw/ml-reports.json from the REAL ml/ artifacts.

Every number in the dashboard's ML pages comes from this file, which is
produced directly from ml/reports/*.csv, ml/data/asteroid_ml_dataset.csv and
ml/splits.py logic. Nothing is fabricated; re-run this script to refresh.
"""
import csv, json, re
from pathlib import Path
import pandas as pd
import numpy as np
import sys

# BASE = Path("/home/z/my-project")
BASE = Path(__file__).resolve().parents[1]
ML = BASE / "ml"
OUT = BASE / "src/lib/cw/ml-reports.json"

# ---------- model comparison + final evaluation ----------
def read_csv_rows(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))

comparison = [
    {
        "model": r["Model"],
        "mae": float(r["MAE"]),
        "mse": float(r["MSE"]),
        "rmse": float(r["RMSE"]),
        "r2": float(r["R2 Score"]),
    }
    for r in read_csv_rows(ML / "reports/model_comparison.csv")
]
evaluation = [
    {
        "model": r["Model"],
        "mae": float(r["MAE"]),
        "mse": float(r["MSE"]),
        "rmse": float(r["RMSE"]),
        "r2": float(r["R2 Score"]),
    }
    for r in read_csv_rows(ML / "reports/final_evaluation.csv")
]

# ---------- hyperparameter results ----------
hyp_raw = read_csv_rows(ML / "reports/hyperparameter_results.csv")
hyp_rows = []
for r in hyp_raw:
    params = {
        "learning_rate": float(r["param_model__learning_rate"]),
        "max_depth": int(r["param_model__max_depth"]),
        "min_samples_leaf": int(r["param_model__min_samples_leaf"]),
        "min_samples_split": int(r["param_model__min_samples_split"]),
        "n_estimators": int(r["param_model__n_estimators"]),
    }
    hyp_rows.append({
        "params": params,
        "mean_cv_rmse": abs(float(r["mean_test_score"])),
        "std_cv_rmse": float(r["std_test_score"]),
        "rank": int(r["rank_test_score"]),
    })
best = min(hyp_rows, key=lambda r: r["rank"])
top10 = sorted(hyp_rows, key=lambda r: r["rank"])[:10]
cv_rmses = sorted(r["mean_cv_rmse"] for r in hyp_rows)

# ---------- predictions sample (actual vs predicted, test set) ----------
preds = pd.read_csv(ML / "reports/predictions.csv")
# downsample every 5th point for a lightweight interactive chart
sample = preds.iloc[::5]
pred_sample = [
    {
        "actual": round(float(a), 4),
        "baseline": round(float(b), 4),
        "tuned": round(float(t), 4),
    }
    for a, b, t in zip(sample["Actual"], sample["Baseline Gradient Boosting"], sample["Tuned Gradient Boosting"])
]
residuals_tuned = (preds["Actual"] - preds["Tuned Gradient Boosting"]).tolist()
res_sample = [round(v, 4) for v in residuals_tuned[::5]]

# ---------- dataset + split ----------
df = pd.read_csv(ML / "data/asteroid_ml_dataset.csv")
FEATURES = ["dist", "dist_min", "dist_max", "h", "year", "month", "day"]
sys.path.insert(0, str(ML))
from splits import chronological_date_split, boundary_report

dfs = df.sort_values(by=["year", "month", "day"]).reset_index(drop=True)
tr, te = chronological_date_split(dfs, test_size=0.2)
info = boundary_report(dfs, tr, te)

feature_stats = {}
for f in FEATURES + ["v_rel"]:
    s = df[f]
    feature_stats[f] = {
        "min": float(s.min()),
        "max": float(s.max()),
        "mean": float(s.mean()),
        "median": float(s.median()),
        "missing": int(s.isna().sum()),
    }

# first rows of the real dataset for the preview table
preview_cols = ["dist", "dist_min", "dist_max", "h", "year", "month", "day", "v_rel"]
preview = [
    {c: (round(float(df.iloc[i][c]), 6) if c not in ("year", "month", "day") else int(df.iloc[i][c])) for c in preview_cols}
    for i in range(10)
]

out = {
    "dataset": {
        "rows": int(len(df)),
        "featureCount": len(FEATURES),
        "features": FEATURES,
        "target": "v_rel",
        "missingTotal": int(df.isna().sum().sum()),
        "featureStats": feature_stats,
        "preview": preview,
    },
    "split": {
        "method": "chronological date-grouped 80/20 (splits.py)",
        "testSize": 0.2,
        "nTrain": int(info["n_train"]),
        "nTest": int(info["n_test"]),
        "lastTrainDate": info["last_train_date"],
        "firstTestDate": info["first_test_date"],
        "recordsStraddling": int(info["records_straddling"]),
    },
    "comparison": comparison,
    "evaluation": evaluation,
    "hyper": {
        "nCombos": len(hyp_rows),
        "nFolds": 5,
        "nFits": len(hyp_rows) * 5,
        "best": best,
        "top10": top10,
        "cvRmseMin": cv_rmses[0],
        "cvRmseMax": cv_rmses[-1],
    },
    "predictions": {
        "sample": pred_sample,
        "residualsTuned": res_sample,
        "residualMean": float(np.mean(residuals_tuned)),
        "residualStd": float(np.std(residuals_tuned, ddof=1)),
        "nTest": int(len(preds)),
    },
    "provenance": {
        "note": "All values computed from ml/reports/*.csv and ml/data/asteroid_ml_dataset.csv by scripts/gen_ml_reports.py.",
        "datasetNote": "ML pipeline was trained on the 3,457-record extraction current at training time; the ETL dashboard now carries 3,461 records.",
    },
}

OUT.write_text(json.dumps(out, indent=1), encoding="utf-8")
print("wrote", OUT, OUT.stat().st_size, "bytes")
print("rows:", out["dataset"]["rows"], "| train/test:", out["split"]["nTrain"], "/", out["split"]["nTest"])
print("best hyper:", json.dumps(best["params"]), "cv rmse:", round(best["mean_cv_rmse"], 4))
print("tuned:", [e for e in evaluation if "Tuned" in e["model"]])
