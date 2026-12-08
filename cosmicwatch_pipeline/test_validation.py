
from validation import AsteroidRecord
from datetime import datetime
from pydantic import ValidationError

record = {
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
    "fullname": "Asteroid 2025 AB"
}

try:
    asteroid = AsteroidRecord.model_validate(record)
    print("VALID RECORD ACCEPTED")
    print(asteroid)

except ValidationError as error:
    print("VALIDATION FAILED")
    print(error)


print("-----")

invalid_record = record.copy()
invalid_record["dist"] = -0.025

try:
    asteroid = AsteroidRecord.model_validate(invalid_record)
    print("INVALID RECORD ACCEPTED")

except ValidationError:
    print("INVALID RECORD REJECTED CORRECTLY")
