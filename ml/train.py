
from pathlib import Path
import pandas as pd
import joblib

from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor

from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

from splits import chronological_date_split, boundary_report

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_PATH = BASE_DIR / "ml" / "data" / "asteroid_ml_dataset.csv"
MODEL_PATH = BASE_DIR / "ml" / "models"
REPORT_PATH = BASE_DIR / "ml" / "reports"

MODEL_PATH.mkdir(parents=True, exist_ok=True)
REPORT_PATH.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(DATA_PATH)

print("\n========== COSMICWATCH ML MODEL TRAINING ==========")

df = df.sort_values(
    by=["year", "month", "day"]
).reset_index(drop=True)

X = df.drop(columns=["v_rel"])
y = df["v_rel"]

# Calendar-date-grouped chronological split: the test set is the last ~20% of
# approach dates, with the boundary aligned to a date edge, so no calendar date
# appears on both sides of the split (a row-wise shuffle=False split can split
# same-day records between train and test).
train_idx, test_idx = chronological_date_split(df, test_size=0.2)
X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
y_train, y_test = y.iloc[train_idx], y.iloc[test_idx]

split_info = boundary_report(df, train_idx, test_idx)

print("\nTraining Dataset Shape:", X_train.shape)
print("Testing Dataset Shape:", X_test.shape)
print("Last training date:", split_info["last_train_date"])
print("First testing date:", split_info["first_test_date"])
print("Records straddling the boundary:", split_info["records_straddling"])

models = {
    "Linear Regression": LinearRegression(),
    "Decision Tree": DecisionTreeRegressor(random_state=42),
    "Random Forest": RandomForestRegressor(
        n_estimators=100,
        random_state=42
    ),
    "Gradient Boosting": GradientBoostingRegressor(
        random_state=42
    )
}

results = []

print("\n========== MODEL TRAINING ==========")

for name, model in models.items():

    pipeline = Pipeline([
        ("scaler", StandardScaler()),
        ("model", model)
    ])

    pipeline.fit(X_train, y_train)

    predictions = pipeline.predict(X_test)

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

    model_name = name.lower().replace(" ", "_")

    joblib.dump(
        pipeline,
        MODEL_PATH / f"{model_name}.pkl",
        compress=3
    )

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
    REPORT_PATH / "model_comparison.csv",
    index=False
)

print("\n========== MODEL COMPARISON ==========")
print(results_df.to_string(index=False))

print("\nBest Baseline Model:")
print(results_df.iloc[0]["Model"])

print("\nModel Training Completed Successfully!")
