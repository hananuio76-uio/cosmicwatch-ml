
import requests
import json
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parents[2]

url = "https://ssd-api.jpl.nasa.gov/cad.api"

params = {
    "date-min": "2024-01-01",
    "date-max": "2025-12-31",
    "body": "Earth",
    "diameter": "true",
    "fullname": "true",
    "sort": "date"
}

limit = 500
offset = 0

all_records = []
fields = None
total_records = None
signature = None

while True:

    params["limit"] = limit
    params["limit-from"] = offset

    response = requests.get(url, params=params, timeout=30)
    response.raise_for_status()

    batch_data = response.json()

    if total_records is None:
        total_records = int(batch_data["total"])
        fields = batch_data["fields"]
        signature = batch_data["signature"]

        print("Total records available:", total_records)

    batch = batch_data["data"]

    if not batch:
        break

    all_records.extend(batch)

    print(
        f"Retrieved {len(batch)} records. "
        f"Total collected: {len(all_records)}"
    )

    offset += len(batch)

    if len(all_records) >= total_records:
        break

if len(all_records) != total_records:
    raise ValueError(
        f"Extraction incomplete! Expected {total_records}, "
        f"but collected {len(all_records)}."
    )

complete_data = {
    "signature": signature,
    "count": len(all_records),
    "fields": fields,
    "data": all_records
}

output_dir = BASE_DIR / "data" / "raw"
output_dir.mkdir(parents=True, exist_ok=True)

output_file = output_dir / "asteroids_raw.json"

with open(output_file, "w", encoding="utf-8") as file:
    json.dump(complete_data, file, indent=4)

print("\n========== EXTRACTION SUMMARY ==========")
print("Expected records:", total_records)
print("Collected records:", len(all_records))
print("Records match:", len(all_records) == total_records)
print("Saved file:", output_file)
print("\nExtraction completed successfully!")
