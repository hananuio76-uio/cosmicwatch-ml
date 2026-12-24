
from contextlib import closing
import sqlite3
from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent

DB_PATH = BASE_DIR / "cosmicwatch_pipeline" / "data" / "database" / "cosmicwatch.db"

DATA_PATH = BASE_DIR / "ml" / "data"

DATA_PATH.mkdir(parents=True, exist_ok=True)

with closing(sqlite3.connect(DB_PATH)) as connection:
    df = pd.read_sql_query(
        "SELECT * FROM asteroid_approaches",
        connection
    )

print("\n---------- COSMICWATCH ML PREPROCESSING -----------")

print("\nOriginal Dataset Shape:")
print(df.shape)

df = df.drop(columns=[
    "des",
    "fullname",
    "t_sigma_f",
    "diameter",
    "diameter_sigma",
    "v_inf",
    "jd",
    "orbit_id"
])

df["cd"] = pd.to_datetime(df["cd"], errors="coerce")

df["year"] = df["cd"].dt.year
df["month"] = df["cd"].dt.month
df["day"] = df["cd"].dt.day

df = df.drop(columns=["cd"])

df = df.dropna()

print("\nMissing Values After Preprocessing:")
print(df.isnull().sum())

print("\nPrepared Dataset Shape:")
print(df.shape)

print("\nPrepared Dataset Columns:")
print(df.columns.tolist())

print("\nPrepared Dataset Preview:")
print(df.head())

print("\nFeature Columns:")
print(df.drop(columns=["v_rel"]).columns.tolist())

print("\nTarget Column:")
print("v_rel")

output_path = DATA_PATH / "asteroid_ml_dataset.csv"

df.to_csv(output_path, index=False)

print("\nPrepared Dataset Saved Successfully!")
print("Location:", output_path)

print("\n--------- PREPROCESSING COMPLETED ----------")
