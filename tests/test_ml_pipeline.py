"""Regression tests for the chronological split, saved pipeline, CV results and holdout score."""

from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import pytest
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from ml.splits import (
    DateTimeSeriesSplit,
    boundary_report,
    chronological_date_split,
)

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "ml" / "data" / "asteroid_ml_dataset.csv"
MODEL_PATH = ROOT / "ml" / "models" / "best_model.pkl"
REPORTS = ROOT / "ml" / "reports"


@pytest.fixture(scope="module")
def dataset():
    return (
        pd.read_csv(DATA_PATH)
        .sort_values(["year", "month", "day"], kind="stable")
        .reset_index(drop=True)
    )


def _date_keys(df: pd.DataFrame) -> pd.Series:
    return df[["year", "month", "day"]].apply(tuple, axis=1)


def test_chronological_split_matches_dataset(dataset):
    train_idx, test_idx = chronological_date_split(dataset, test_size=0.2)

    assert len(train_idx) == 2564
    assert len(test_idx) == 897
    assert len(set(train_idx) & set(test_idx)) == 0
    assert len(train_idx) + len(test_idx) == len(dataset) == 3461

    report = boundary_report(dataset, train_idx, test_idx)
    assert report == {
        "last_train_date": "2025-8-10",
        "first_test_date": "2025-8-11",
        "records_straddling": 0,
        "n_train": 2564,
        "n_test": 897,
    }

    dates = _date_keys(dataset)
    train_dates = set(dates.iloc[train_idx])
    test_dates = set(dates.iloc[test_idx])
    assert train_dates.isdisjoint(test_dates)
    assert max(train_dates) < min(test_dates)


def test_date_time_series_split_has_five_leak_free_expanding_folds(dataset):
    splitter = DateTimeSeriesSplit(n_splits=5)
    assert splitter.get_n_splits() == 5

    dates = _date_keys(dataset)
    folds = list(splitter.split(dataset))
    assert len(folds) == 5

    previous_train_size = 0
    for train_idx, test_idx in folds:
        train_dates = set(dates.iloc[train_idx])
        test_dates = set(dates.iloc[test_idx])
        assert train_dates.isdisjoint(test_dates)
        assert max(train_dates) < min(test_dates)
        assert len(train_idx) > previous_train_size
        previous_train_size = len(train_idx)


def test_saved_best_model_is_single_pipeline_and_reloads():
    first = joblib.load(MODEL_PATH)
    second = joblib.load(MODEL_PATH)

    assert isinstance(first, Pipeline)
    assert list(first.named_steps) == ["scaler", "model"]
    assert isinstance(first.named_steps["scaler"], StandardScaler)
    assert isinstance(first.named_steps["model"], GradientBoostingRegressor)
    assert first.n_features_in_ == 7

    estimator = first.named_steps["model"]
    assert estimator.learning_rate == pytest.approx(0.05)
    assert estimator.max_depth == 2
    assert estimator.min_samples_leaf == 2
    assert estimator.min_samples_split == 2
    assert estimator.n_estimators == 100

    probe = pd.read_csv(DATA_PATH).drop(columns=["v_rel"]).iloc[:5]
    np.testing.assert_allclose(first.predict(probe), second.predict(probe))


def test_every_saved_baseline_model_reloads(dataset):
    """Baseline comparison artifacts must also load with the installed scikit-learn."""
    for name in ["linear_regression", "decision_tree", "random_forest", "gradient_boosting"]:
        model = joblib.load(ROOT / "ml" / "models" / f"{name}.pkl")
        assert isinstance(model, Pipeline)
        assert list(model.named_steps) == ["scaler", "model"]
        prediction = model.predict(dataset.iloc[[0]].drop(columns=["v_rel"]))
        assert prediction.shape == (1,)
        assert np.isfinite(prediction[0])


def test_tuned_model_holdout_score_matches_reports(dataset):
    train_idx, test_idx = chronological_date_split(dataset, test_size=0.2)
    X = dataset.drop(columns=["v_rel"])
    y = dataset["v_rel"]

    model = joblib.load(MODEL_PATH)
    predictions = model.predict(X.iloc[test_idx])

    mae = mean_absolute_error(y.iloc[test_idx], predictions)
    mse = mean_squared_error(y.iloc[test_idx], predictions)
    rmse = mse**0.5
    r2 = r2_score(y.iloc[test_idx], predictions)

    final_eval = pd.read_csv(REPORTS / "final_evaluation.csv").set_index("Model")
    tuned = final_eval.loc["Tuned Gradient Boosting"]
    assert mae == pytest.approx(tuned["MAE"], abs=1e-9)
    assert mse == pytest.approx(tuned["MSE"], abs=1e-9)
    assert rmse == pytest.approx(tuned["RMSE"], abs=1e-9)
    assert r2 == pytest.approx(tuned["R2 Score"], abs=1e-12)

    assert mae == pytest.approx(3.3296398317580995, abs=1e-9)
    assert rmse == pytest.approx(4.359449963868576, abs=1e-9)
    assert r2 == pytest.approx(0.14018500377052556, abs=1e-12)

    stored = pd.read_csv(REPORTS / "predictions.csv")
    assert len(stored) == 897
    np.testing.assert_allclose(
        stored["Actual"], y.iloc[test_idx].to_numpy(), rtol=0, atol=1e-9
    )
    np.testing.assert_allclose(
        stored["Tuned Gradient Boosting"], predictions, rtol=0, atol=1e-9
    )


def test_hyperparameter_results_record_five_fold_cv():
    cv = pd.read_csv(REPORTS / "hyperparameter_results.csv")
    split_columns = [f"split{i}_test_score" for i in range(5)]
    param_columns = [
        "param_model__learning_rate",
        "param_model__max_depth",
        "param_model__min_samples_leaf",
        "param_model__min_samples_split",
        "param_model__n_estimators",
    ]

    assert len(cv) == 108
    assert len(cv[param_columns].drop_duplicates()) == 108
    assert all(column in cv.columns for column in split_columns)

    # Each GridSearchCV mean_test_score is the average of its five fold scores.
    np.testing.assert_allclose(
        cv["mean_test_score"],
        cv[split_columns].mean(axis=1),
        rtol=0,
        atol=1e-12,
    )

    best = cv.loc[cv["rank_test_score"].idxmin()]
    assert best["rank_test_score"] == 1
    assert best["param_model__learning_rate"] == pytest.approx(0.05)
    assert best["param_model__max_depth"] == 2
    assert best["param_model__min_samples_leaf"] == 2
    assert best["param_model__min_samples_split"] == 2
    assert best["param_model__n_estimators"] == 100
    assert -best["mean_test_score"] == pytest.approx(4.616703764068851, abs=1e-9)
    assert -cv["mean_test_score"].max() == pytest.approx(
        -best["mean_test_score"], abs=1e-12
    )
