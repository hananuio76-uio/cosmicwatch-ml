
import sqlite3
from pathlib import Path
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent

DB_PATH = BASE_DIR / "db" / "cosmicwatch.db"

connection = sqlite3.connect(DB_PATH)

print("\n------- COSMICWATCH ML DATASET INSPECTION -------")

tables = pd.read_sql_query(
    "SELECT name FROM sqlite_master WHERE type='table'",
    connection
)

print("\nAvailable Tables:")
print(tables)

df = pd.read_sql_query(
    "SELECT * FROM asteroid_approaches",
    connection
)

connection.close()

print("\n------- DATASET OVERVIEW -------")

print("\nFirst Five Records:")
print(df.head())

print("\nDataset Shape:")
print(df.shape)

print("\nDataset Columns:")
print(df.columns.tolist())

print("\nData Types:")
print(df.dtypes)

print("\n------- MISSING VALUE ANALYSIS -------")

print("\nMissing Values:")
print(df.isnull().sum())

missing_percentage = (df.isnull().sum() / len(df)) * 100

print("\nMissing Value Percentage:")
print(missing_percentage.round(2))

print("\n------- DUPLICATE ANALYSIS -------")

print("Duplicate Records:", df.duplicated().sum())

print("\n------- STATISTICAL SUMMARY -------")

print(df.describe())

print("\n------- ASTEROID VELOCITY ANALYSIS -------")

print("Minimum Relative Velocity:", df["v_rel"].min())
print("Maximum Relative Velocity:", df["v_rel"].max())
print("Average Relative Velocity:", df["v_rel"].mean())

print("\n------- ASTEROID DISTANCE ANALYSIS -------")

print("Minimum Distance:", df["dist"].min())
print("Maximum Distance:", df["dist"].max())
print("Average Distance:", df["dist"].mean())

print("\n------- DATASET INSPECTION COMPLETED -------")
