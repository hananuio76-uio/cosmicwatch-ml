"""Pydantic validation tests for the ETL's AsteroidRecord model."""

import sys
from datetime import datetime
from pathlib import Path

import pytest
from pydantic import ValidationError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from cosmicwatch_pipeline.validation import AsteroidRecord

VALID_RECORD = {
    "des": "2025 AB",
    "orbit_id": 1,
    "jd": 2460000.5,
    "cd": datetime(2025, 1, 15, 12, 30),
    "dist": 0.025,
    "dist_min": 0.020,
    "dist_max": 0.030,
    "v_rel": 12.5,
    "v_inf": 11.2,
    "t_sigma_f": "0",
    "h": 22.5,
    "diameter": None,
    "diameter_sigma": None,
    "fullname": "Asteroid 2025 AB",
}


def test_valid_record_is_accepted():
    asteroid = AsteroidRecord.model_validate(VALID_RECORD)
    assert asteroid.des == "2025 AB"
    assert asteroid.dist == 0.025


@pytest.mark.parametrize(
    "field,value",
    [
        ("dist", -0.025),
        ("dist_min", -0.001),
        ("dist_max", 0.0),
        ("v_rel", 0.0),
        ("v_rel", -1.0),
    ],
)
def test_non_positive_values_are_rejected(field, value):
    record = {**VALID_RECORD, field: value}
    with pytest.raises(ValidationError):
        AsteroidRecord.model_validate(record)


def test_empty_designation_is_rejected():
    with pytest.raises(ValidationError):
        AsteroidRecord.model_validate({**VALID_RECORD, "des": "   "})


@pytest.mark.parametrize("value", [datetime(2023, 12, 31), datetime(2026, 1, 1)])
def test_dates_outside_window_are_rejected(value):
    with pytest.raises(ValidationError):
        AsteroidRecord.model_validate({**VALID_RECORD, "cd": value})


@pytest.mark.parametrize(
    "overrides",
    [
        {"dist_min": 0.026},
        {"dist_max": 0.024},
    ],
)
def test_inconsistent_distance_bounds_are_rejected(overrides):
    with pytest.raises(ValidationError):
        AsteroidRecord.model_validate({**VALID_RECORD, **overrides})
