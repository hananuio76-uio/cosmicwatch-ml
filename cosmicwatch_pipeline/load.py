
import sqlite3
from pathlib import Path

import pandas as pd


BASE_DIR = Path(__file__).resolve().parent

input_file = BASE_DIR / "data" / "processed" / "asteroids_clean.csv"

if not input_file.exists():
    raise FileNotFoundError(f"Processed CSV not found: {input_file}")

df = pd.read_csv(input_file)

df["cd"] = pd.to_datetime(df["cd"], errors="coerce")

print("Records loaded from CSV:", len(df))

db_dir = BASE_DIR / "data" / "database"
db_dir.mkdir(parents=True, exist_ok=True)

db_path = db_dir / "cosmicwatch.db"

with sqlite3.connect(db_path) as connection:

    df.to_sql(
        "asteroid_approaches",
        connection,
        if_exists="replace",
        index=False
    )

    cursor = connection.cursor()

    cursor.execute(
        "SELECT COUNT(*) FROM asteroid_approaches"
    )

    total_records = cursor.fetchone()[0]

    cursor.execute(
        "PRAGMA table_info(asteroid_approaches)"
    )

    columns = cursor.fetchall()
    column_names = [column[1] for column in columns]

    cursor.execute("""
        SELECT COUNT(*) FROM (
            SELECT des, cd, dist, v_rel
            FROM asteroid_approaches
            GROUP BY des, cd, dist, v_rel
            HAVING COUNT(*) > 1
        )
    """)

    duplicate_groups = cursor.fetchone()[0]

    cursor.execute("""
        SELECT COUNT(*)
        FROM asteroid_approaches
        WHERE des IS NULL
           OR TRIM(des) = ''
           OR cd IS NULL
           OR dist IS NULL
           OR dist <= 0
           OR v_rel IS NULL
           OR v_rel <= 0
    """)

    missing_essential = cursor.fetchone()[0]

records_match = len(df) == total_records
columns_match = column_names == list(df.columns)
no_duplicates = duplicate_groups == 0
no_missing_essential = missing_essential == 0

print("\n----- DATABASE LOADING REPORT -----")

print("CSV records:", len(df))
print("Database records:", total_records)
print("Records match:", records_match)

print("\nDatabase columns:", len(column_names))
print(column_names)
print("Columns match:", columns_match)

print("\nDuplicate groups:", duplicate_groups)
print("Missing or invalid essential values:", missing_essential)

print("\nDatabase location:", db_path)

if (
    records_match
    and columns_match
    and no_duplicates
    and no_missing_essential
):

    print("\nDATABASE LOADING COMPLETED SUCCESSFULLY!")

else:

    raise ValueError("DATABASE VERIFICATION FAILED!")
