
from pathlib import Path
import pandas as pd
import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

from splits import chronological_date_split

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_PATH = BASE_DIR / "ml" / "data" / "asteroid_ml_dataset.csv"
MODEL_PATH = BASE_DIR / "ml" / "models"
REPORT_PATH = BASE_DIR / "ml" / "reports"

REPORT_PATH.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(DATA_PATH)

df = df.sort_values(
    by=["year", "month", "day"]
).reset_index(drop=True)

X = df.drop(columns=["v_rel"])
y = df["v_rel"]

# Same calendar-date-grouped chronological split as train.py / tune.py
train_idx, test_idx = chronological_date_split(df, test_size=0.2)
X_test = X.iloc[test_idx]
y_test = y.iloc[test_idx]

baseline_model = joblib.load(
    MODEL_PATH / "gradient_boosting.pkl"
)

best_model = joblib.load(
    MODEL_PATH / "best_model.pkl"
)

models = {
    "Baseline Gradient Boosting": baseline_model,
    "Tuned Gradient Boosting": best_model
}

results = []
predictions_data = pd.DataFrame({
    "Actual": y_test.reset_index(drop=True)
})

print("\n------- COSMICWATCH ML MODEL EVALUATION -------")

for name, model in models.items():

    predictions = model.predict(X_test)

    mae = mean_absolute_error(y_test, predictions)
    mse = mean_squared_error(y_test, predictions)
    rmse = mse ** 0.5
    r2 = r2_score(y_test, predictions)

    results.append({
        "Model": name,
        "MAE": mae,
        "MSE": mse,
        "RMSE": rmse,
        "R2 Score": r2
    })

    predictions_data[name] = predictions

    print(f"\n{name}")
    print("MAE:", round(mae, 4))
    print("MSE:", round(mse, 4))
    print("RMSE:", round(rmse, 4))
    print("R2 Score:", round(r2, 4))

results_df = pd.DataFrame(results)

results_df = results_df.sort_values(
    by="RMSE"
).reset_index(drop=True)

results_df.to_csv(
    REPORT_PATH / "final_evaluation.csv",
    index=False
)

predictions_data.to_csv(
    REPORT_PATH / "predictions.csv",
    index=False
)

print("\n------- FINAL MODEL COMPARISON -------")
print(results_df.to_string(index=False))

best_result = results_df.iloc[0]

print("\nBest Model:", best_result["Model"])
print("Best Test RMSE:", round(best_result["RMSE"], 4))

plt.figure(figsize=(10, 6))

plt.scatter(
    predictions_data["Actual"],
    predictions_data["Tuned Gradient Boosting"],
    alpha=0.6
)

plt.xlabel("Actual Relative Velocity (km/s)")
plt.ylabel("Predicted Relative Velocity (km/s)")
plt.title("Actual vs Predicted Asteroid Velocity")

plt.tight_layout()
plt.savefig(REPORT_PATH / "actual_vs_predicted.png")
plt.close()

residuals = (
    predictions_data["Actual"]
    - predictions_data["Tuned Gradient Boosting"]
)

plt.figure(figsize=(10, 6))

plt.scatter(
    predictions_data["Tuned Gradient Boosting"],
    residuals,
    alpha=0.6
)

plt.axhline(y=0, linestyle="--")

plt.xlabel("Predicted Relative Velocity (km/s)")
plt.ylabel("Prediction Error (km/s)")
plt.title("Residual Analysis - Tuned Model")

plt.tight_layout()
plt.savefig(REPORT_PATH / "residual_analysis.png")
plt.close()

print("\nEvaluation Reports Saved Successfully!")
print("\n------- EVALUATION COMPLETED -------")
