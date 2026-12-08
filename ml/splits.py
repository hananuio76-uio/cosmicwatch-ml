"""
Chronological, calendar-date-grouped splitting for the CosmicWatch ML pipeline.

Records are ordered by (year, month, day). Both the 80/20 train-test split and
every cross-validation fold keep ALL records from the same calendar date together,
so same-day observations can never straddle a boundary. This is stricter than a
row-wise split (train_test_split(shuffle=False) / TimeSeriesSplit, which cut by
row index) and makes the time-based evaluation leakage-free at day granularity.
"""

import numpy as np
import pandas as pd

DATE_COLUMNS = ["year", "month", "day"]


def date_group_ids(df_or_X: pd.DataFrame) -> np.ndarray:
    """Integer group id per row; identical calendar date = identical id.

    Requires the date columns to be present. The frame must already be sorted by
    (year, month, day), so group ids are monotone non-decreasing along the rows.
    """
    missing = set(DATE_COLUMNS) - set(df_or_X.columns)
    if missing:
        raise ValueError(f"date_group_ids requires columns {DATE_COLUMNS}; missing {missing}")
    keys = df_or_X[DATE_COLUMNS].to_numpy()
    _, inverse = np.unique(keys, axis=0, return_inverse=True)
    return inverse


def chronological_date_split(df: pd.DataFrame, test_size: float = 0.2):
    """Date-grouped chronological 80/20 split.

    The test set is the LAST `test_size` fraction of calendar dates; the boundary
    is aligned to the nearest date edge so no date is split across train/test.
    Returns (train_idx, test_idx) positional index arrays.
    """
    groups = date_group_ids(df)
    n_groups = int(groups.max()) + 1
    n_test_groups = max(1, int(round(n_groups * test_size)))
    cutoff = n_groups - n_test_groups  # dates with id >= cutoff go to test

    train_idx = np.flatnonzero(groups < cutoff)
    test_idx = np.flatnonzero(groups >= cutoff)
    return train_idx, test_idx


def boundary_report(df: pd.DataFrame, train_idx, test_idx) -> dict:
    """Dates around the split boundary — used to verify no date straddles it."""
    keys = df[DATE_COLUMNS].apply(tuple, axis=1)
    last_train_date = keys.iloc[train_idx[-1]]
    first_test_date = keys.iloc[test_idx[0]]
    straddling = int((keys.iloc[train_idx] == first_test_date).sum()) + int(
        (keys.iloc[test_idx] == last_train_date).sum()
    )
    return {
        "last_train_date": "-".join(str(p) for p in last_train_date),
        "first_test_date": "-".join(str(p) for p in first_test_date),
        "records_straddling": straddling,
        "n_train": len(train_idx),
        "n_test": len(test_idx),
    }


class DateTimeSeriesSplit:
    """Expanding-window cross-validation over calendar-date groups.

    sklearn's TimeSeriesSplit cuts by row index, which can place records of the
    same date in both a fold's train and test side. This splitter instead slices
    by unique calendar dates, mimicking TimeSeriesSplit's expanding window.
    """

    def __init__(self, n_splits: int = 5):
        self.n_splits = n_splits

    def get_n_splits(self, X=None, y=None, groups=None) -> int:
        return self.n_splits

    def split(self, X, y=None, groups=None):
        if not isinstance(X, pd.DataFrame):
            raise ValueError("DateTimeSeriesSplit expects a DataFrame with date columns")
        g = date_group_ids(X)
        n_groups = int(g.max()) + 1

        # Same block arithmetic as sklearn.TimeSeriesSplit, but in date units:
        # n_splits + 1 equal blocks; the first block (plus the remainder) is
        # train-only, then every fold tests on the next full block.
        block = n_groups // (self.n_splits + 1)
        rem = n_groups % (self.n_splits + 1)
        start = block + rem

        rows = np.arange(len(X))
        for _ in range(self.n_splits):
            cutoff = start + block
            train_idx = rows[g < start]
            test_idx = rows[(g >= start) & (g < cutoff)]
            if len(train_idx) and len(test_idx):
                yield train_idx, test_idx
            start = cutoff
