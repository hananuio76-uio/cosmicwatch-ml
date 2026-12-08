import requests
import json
from pathlib import Path
import pandas as pd

# api endpoint
url = "https://ssd-api.jpl.nasa.gov/cad.api"

# request parameters
params = {

    "date-min" : "2024-01-01",
    "date-max" : "2025-12-31",
    "body" : "Earth",
    "diameter" : "true",
    "fullname" : "true",
    "limit" : 500,
    "sort" : "date"
}

# send request
response = requests.get(url, params=params, timeout=30)

# check response
response.raise_for_status()

# convert json into python dictionary
data = response.json()

# inspect response
print("API Version: ", data["signature"]["version"])
print("Total records returned", data["count"])
print("Available fields:", data["fields"])

# save response
output_dir = Path("data/raw")
output_dir.mkdir(parents=True, exist_ok=True)

output_file = output_dir / "asteroids_raw.json"

with open(output_file, "w", encoding="utf-8") as file:
    json.dump(data, file, indent=4)

print("\nRaw data saved successfully!")
print("File Location: ", output_file)

# convert API records into dataframes
df = pd.DataFrame(data["data"], columns=data["fields"])

# inspect dataframes
print("\nFirst 5 records: ")
print(df.head())

print("\nLast 5 records: ")
print(df.tail())

print("\nDataframe dimensions: ")
print(df.shape) # here shape -> returns a tuple

print("\nColumn information: ")
print(df.info())

# Convert numeric columns
numeric_columns = [

    "jd",
    "dist",
    "dist_min",
    "dist_max",
    "v_rel",
    "v_inf",
    "h"
]

for column in numeric_columns:
    df[column] = pd.to_numeric(df[column], errors="coerce")

# inspect updated data types
print("\nUpdated column information: ")
df.info()

print("\nFirst 5 records after conversion: ")
print(df.head())


print("\nMissing values in each column:")
print(df.isnull().sum())

print("\nMissing value percentages: ")
print((df.isnull().sum() / len(df)) * 100)

print("\nOriginal t_sigma_f values:")
print([row[data["fields"].index("t_sigma_f")] for row in data["data"][:10]])

df["cd"] = pd.to_datetime(
    df["cd"],
    format="%Y-%b-%d %H:%M",
    errors="coerce"
)

print("\nDate column information:")
print(df["cd"].dtype)

print("\nFirst five dates:")
print(df["cd"].head())

print("\nData types:")
print(df.dtypes)

print("\nDuplicate records:")
print(df.duplicated().sum())

print("\nMissing values:")
print(df.isnull().sum())

print("\nStatistical summary:")
print(df.describe())