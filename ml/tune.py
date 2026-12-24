
from pathlib import Path
import pandas as pd
import joblib

from sklearn.model_selection import GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import GradientBoostingRegressor

import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

from splits import chronological_date_split, DateTimeSeriesSplit

BASE_DIR = Path(__file__).resolve().parent.parent

DATA_PATH = BASE_DIR / "ml" / "data" / "asteroid_ml_dataset.csv"
MODEL_PATH = BASE_DIR / "ml" / "models"
REPORT_PATH = BASE_DIR / "ml" / "reports"

MODEL_PATH.mkdir(parents=True, exist_ok=True)
REPORT_PATH.mkdir(parents=True, exist_ok=True)

df = pd.read_csv(DATA_PATH)

df = df.sort_values(
    by=["year", "month", "day"]
).reset_index(drop=True)

X = df.drop(columns=["v_rel"])
y = df["v_rel"]

# Same calendar-date-grouped chronological split as train.py / evaluate.py
train_idx, _ = chronological_date_split(df, test_size=0.2)
X_train = X.iloc[train_idx]
y_train = y.iloc[train_idx]

print("\n========== COSMICWATCH ML HYPERPARAMETER TUNING ==========")

print("\nTraining Dataset Shape:", X_train.shape)

pipeline = Pipeline([
    ("scaler", StandardScaler()),
    ("model", GradientBoostingRegressor(random_state=42))
])

param_grid = {
    "model__n_estimators": [100, 200, 300],
    "model__learning_rate": [0.01, 0.05, 0.1],
    "model__max_depth": [2, 3, 4],
    "model__min_samples_split": [2, 5],
    "model__min_samples_leaf": [1, 2]
}

# Date-grouped expanding-window CV: folds slice by calendar date, never by row,
# so a single day's records cannot appear in both a fold's train and test side.
cv = DateTimeSeriesSplit(n_splits=5)

grid_search = GridSearchCV(
    estimator=pipeline,
    param_grid=param_grid,
    scoring="neg_root_mean_squared_error",
    cv=cv,
    n_jobs=-1,
    verbose=1
)

print("\nStarting GridSearchCV...")

grid_search.fit(X_train, y_train)

best_model = grid_search.best_estimator_

print("\n========== BEST MODEL RESULTS ==========")

print("\nBest Parameters:")
print(grid_search.best_params_)

print("\nBest Cross Validation RMSE:")
print(-grid_search.best_score_)

joblib.dump(
    best_model,
    MODEL_PATH / "best_model.pkl",
    compress=3
)

results = pd.DataFrame(grid_search.cv_results_)

results = results.sort_values(
    by="rank_test_score"
)

results.to_csv(
    REPORT_PATH / "hyperparameter_results.csv",
    index=False
)

print("\nBest Model Saved Successfully!")
print("Location:", MODEL_PATH / "best_model.pkl")

print("\nHyperparameter Results Saved Successfully!")

print("\n========== HYPERPARAMETER TUNING COMPLETED ==========")
