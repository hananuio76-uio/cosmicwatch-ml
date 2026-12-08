
import json
import sys
from pathlib import Path

import pandas as pd
from pydantic import ValidationError


BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from validation import AsteroidRecord


input_file = BASE_DIR / "data" / "raw" / "asteroids_raw.json"

with open(input_file, "r", encoding="utf-8") as file:
    data = json.load(file)

print("========== RAW DATA VERIFICATION ==========")

print("Total records:", len(data["data"]))
print("API count:", data["count"])

print("\nNumber of fields:", len(data["fields"]))
print("Field names:", data["fields"])

record_lengths = set(len(row) for row in data["data"])

print("\nRecord lengths:", record_lengths)

df = pd.DataFrame(data["data"], columns=data["fields"])

df["cd"] = pd.to_datetime(
    df["cd"],
    format="%Y-%b-%d %H:%M",
    errors="coerce"
)

print("\nFirst approach:", df["cd"].min())
print("Last approach:", df["cd"].max())

print("\nDuplicate rows:", df.duplicated().sum())

print("\n========== PYDANTIC VALIDATION ==========")

valid_records = 0
invalid_records = 0

for record in data["data"]:

    record_dict = dict(zip(data["fields"], record))

    for key, value in record_dict.items():

        if value == "":
            record_dict[key] = None

    try:
        record_dict["jd"] = float(record_dict["jd"])

        for column in [
            "orbit_id",
            "dist",
            "dist_min",
            "dist_max",
            "v_rel",
            "v_inf",
            "h",
            "diameter",
            "diameter_sigma"
        ]:
            if record_dict.get(column) is not None:
                record_dict[column] = float(record_dict[column])

        record_dict["cd"] = pd.to_datetime(
            record_dict["cd"],
            format="%Y-%b-%d %H:%M",
            errors="raise"
        ).to_pydatetime()

        AsteroidRecord.model_validate(record_dict)
        valid_records += 1

    except (ValidationError, ValueError, TypeError, KeyError):
        invalid_records += 1

print("Records checked:", valid_records + invalid_records)
print("Valid records:", valid_records)
print("Invalid records:", invalid_records)

print("\n========== FINAL VERIFICATION ==========")

if (
    len(data["data"]) == data["count"]
    and len(record_lengths) == 1
    and next(iter(record_lengths)) == len(data["fields"])
    and df["cd"].notna().all()
    and df.duplicated().sum() == 0
    and invalid_records == 0
):
    print("All verification checks passed!")

else:
    print("Some verification checks failed. Review the results above.")

print("\nVerification complete!")
