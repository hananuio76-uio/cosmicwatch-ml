
import sqlite3
from pathlib import Path

import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns


BASE_DIR = Path(__file__).resolve().parent

DB_PATH = BASE_DIR / "data" / "database" / "cosmicwatch.db"
PROCESSED_DIR = BASE_DIR / "data" / "processed"
VISUALIZATION_DIR = BASE_DIR / "data" / "visualizations"

PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
VISUALIZATION_DIR.mkdir(parents=True, exist_ok=True)

if not DB_PATH.exists():
    raise FileNotFoundError(f"Database not found: {DB_PATH}")

with sqlite3.connect(DB_PATH) as connection:
    df = pd.read_sql_query(
        "SELECT * FROM asteroid_approaches",
        connection
    )

if df.empty:
    raise ValueError("Database contains no records!")

df["cd"] = pd.to_datetime(df["cd"], errors="coerce")

print("\n---------- DATA OVERVIEW ----------")

print(df.head())
print("\nShape:", df.shape)
print("\nColumns:", df.columns.tolist())

print("\nDataFrame Information:")
df.info()

print("\n---------- MISSING VALUE ANALYSIS ----------")

missing_values = df.isnull().sum()
missing_percentage = (missing_values / len(df)) * 100

print(missing_values)
print("\nMissing Value Percentage:")
print(missing_percentage.round(2))

print("\n---------- STATISTICAL SUMMARY ----------")

print(df.describe())

print("\nDistance Statistics:")
print(df["dist"].describe())

print("\nVelocity Statistics:")
print(df["v_rel"].describe())

print("\n---------- EXTREME APPROACHES ----------")

closest = df.loc[df["dist"].idxmin()]

print("\nClosest Asteroid:")
print(closest[["des", "cd", "dist", "v_rel"]])

fastest = df.loc[df["v_rel"].idxmax()]

print("\nFastest Asteroid:")
print(fastest[["des", "cd", "dist", "v_rel"]])

df["year"] = df["cd"].dt.year

yearly_counts = df.groupby("year").size()

print("\n---------- YEARLY APPROACHES ----------")
print(yearly_counts)

yearly_analysis = df.groupby("year").agg({
    "dist": "mean",
    "v_rel": "mean"
})

print("\nYearly Average Distance and Velocity:")
print(yearly_analysis)

print("\n---------- TOP 10 CLOSEST ----------")

closest_10 = df.nsmallest(10, "dist")

print(
    closest_10[["des", "cd", "dist", "v_rel"]]
    .to_string(index=False)
)

print("\n---------- TOP 10 FASTEST ----------")

fastest_10 = df.nlargest(10, "v_rel")

print(
    fastest_10[["des", "cd", "dist", "v_rel"]]
    .to_string(index=False)
)

print("\n---------- VELOCITY OUTLIERS ----------")

Q1 = df["v_rel"].quantile(0.25)
Q3 = df["v_rel"].quantile(0.75)

IQR = Q3 - Q1

lower_bound = Q1 - 1.5 * IQR
upper_bound = Q3 + 1.5 * IQR

outliers = df[
    (df["v_rel"] < lower_bound)
    | (df["v_rel"] > upper_bound)
]

print("Lower Bound:", lower_bound)
print("Upper Bound:", upper_bound)
print("Total Outliers:", len(outliers))

print(
    outliers[["des", "cd", "v_rel"]]
    .to_string(index=False)
)

print("\n---------- CORRELATION ANALYSIS ----------")

correlation = df["dist"].corr(df["v_rel"])

print("Distance vs Velocity:", correlation)

correlation_columns = [
    "dist",
    "dist_min",
    "dist_max",
    "v_rel",
    "v_inf",
    "h"
]

correlation_matrix = df[correlation_columns].corr()

print("\nCorrelation Matrix:")
print(correlation_matrix)

print("\n---------- DATA QUALITY CHECKS ----------")

print("Duplicate Records:", df.duplicated().sum())

print("\nAvailable Diameter Measurements:")

print(
    df[["des", "diameter", "diameter_sigma"]]
    .dropna(subset=["diameter"])
    .to_string(index=False)
)

print("\n---------- DATA VALIDATION ----------")

invalid_des = (
    df["des"].isna()
    | (df["des"].astype("string").str.strip() == "")
)

invalid_dates = (
    df["cd"].isna()
    | ~df["cd"].between(
        pd.Timestamp("2024-01-01"),
        pd.Timestamp("2025-12-31 23:59:59")
    )
)

invalid_dist = df["dist"].isna() | (df["dist"] <= 0)

invalid_v_rel = df["v_rel"].isna() | (df["v_rel"] <= 0)

invalid_orbit = df["orbit_id"].isna() | (df["orbit_id"] <= 0)

print("Invalid designations:", invalid_des.sum())
print("Invalid dates:", invalid_dates.sum())
print("Invalid distances:", invalid_dist.sum())
print("Invalid velocities:", invalid_v_rel.sum())
print("Invalid orbit IDs:", invalid_orbit.sum())

invalid_essential = (
    invalid_des
    | invalid_dates
    | invalid_dist
    | invalid_v_rel
)

clean_df = df.loc[~invalid_essential].copy()

clean_df = clean_df.drop_duplicates().reset_index(drop=True)

print("\n---------- CLEANED DATASET ----------")

print("Original Records:", len(df))
print("Cleaned Records:", len(clean_df))
print("Removed Records:", len(df) - len(clean_df))

print("\nRemaining Missing Values:")
print(clean_df.isnull().sum())

clean_df.to_csv(
    PROCESSED_DIR / "asteroids_cleaned.csv",
    index=False
)

print("\nCleaned CSV exported successfully.")

df = clean_df.copy()

yearly_counts = df.groupby("year").size()

yearly_analysis = df.groupby("year").agg({
    "dist": "mean",
    "v_rel": "mean"
})

Q1 = df["v_rel"].quantile(0.25)
Q3 = df["v_rel"].quantile(0.75)

IQR = Q3 - Q1

lower_bound = Q1 - 1.5 * IQR
upper_bound = Q3 + 1.5 * IQR

outliers = df[
    (df["v_rel"] < lower_bound)
    | (df["v_rel"] > upper_bound)
]

correlation = df["dist"].corr(df["v_rel"])

correlation_matrix = df[correlation_columns].corr()

closest = df.loc[df["dist"].idxmin()]
fastest = df.loc[df["v_rel"].idxmax()]

print("\n---------- GENERATING VISUALIZATIONS ----------")

ax = yearly_counts.plot(kind="bar", figsize=(8, 5))

plt.title("Asteroid Close Approaches Per Year")
plt.xlabel("Year")
plt.ylabel("Number of Approaches")
plt.xticks(rotation=0)

for i, value in enumerate(yearly_counts):
    ax.text(i, value + 20, str(value), ha="center")

plt.tight_layout()
plt.savefig(VISUALIZATION_DIR / "yearly_approaches.png", dpi=300)
plt.show()
plt.close()

plt.figure(figsize=(8, 5))
plt.hist(df["dist"], bins=20, edgecolor="black")
plt.title("Distribution of Asteroid Distances")
plt.xlabel("Distance (AU)")
plt.ylabel("Number of Asteroids")
plt.tight_layout()
plt.savefig(VISUALIZATION_DIR / "distance_distribution.png", dpi=300)
plt.show()
plt.close()

plt.figure(figsize=(8, 5))
plt.hist(df["v_rel"], bins=20, edgecolor="black")
plt.title("Distribution of Relative Velocities")
plt.xlabel("Relative Velocity (km/s)")
plt.ylabel("Number of Asteroids")
plt.tight_layout()
plt.savefig(VISUALIZATION_DIR / "velocity_distribution.png", dpi=300)
plt.show()
plt.close()

plt.figure(figsize=(8, 5))
plt.scatter(df["dist"], df["v_rel"], alpha=0.5)
plt.title("Asteroid Distance vs Relative Velocity")
plt.xlabel("Distance (AU)")
plt.ylabel("Relative Velocity (km/s)")
plt.tight_layout()
plt.savefig(VISUALIZATION_DIR / "distance_vs_velocity.png", dpi=300)
plt.show()
plt.close()

yearly_analysis["v_rel"].plot(kind="bar", figsize=(8, 5))
plt.title("Average Asteroid Velocity Per Year")
plt.xlabel("Year")
plt.ylabel("Average Velocity (km/s)")
plt.xticks(rotation=0)
plt.tight_layout()
plt.savefig(VISUALIZATION_DIR / "yearly_velocity.png", dpi=300)
plt.show()
plt.close()

plt.figure(figsize=(8, 5))
plt.boxplot(df["v_rel"])
plt.title("Asteroid Relative Velocity Outliers")
plt.ylabel("Relative Velocity (km/s)")
plt.tight_layout()
plt.savefig(VISUALIZATION_DIR / "velocity_boxplot.png", dpi=300)
plt.show()
plt.close()

plt.figure(figsize=(10, 7))
sns.heatmap(
    correlation_matrix,
    annot=True,
    cmap="coolwarm",
    fmt=".2f"
)
plt.title("Asteroid Data Correlation Heatmap")
plt.tight_layout()
plt.savefig(VISUALIZATION_DIR / "correlation_heatmap.png", dpi=300)
plt.show()
plt.close()

print("\n---------- GENERATING EDA FINDINGS REPORT ----------")

findings = [
    "COSMICWATCH - EDA FINDINGS REPORT",
    "===================================",
    "",
    f"Total records analyzed: {len(df)}",
    f"Database columns: {len(df.columns) - 1}",
    f"Analysis columns: {len(df.columns)}",
    f"First close approach: {df['cd'].min()}",
    f"Last close approach: {df['cd'].max()}",
    "",
    "MISSING DATA",
    "------------",
    f"Diameter missing: {df['diameter'].isna().sum()} ({df['diameter'].isna().mean() * 100:.2f}%)",
    f"Diameter sigma missing: {df['diameter_sigma'].isna().sum()} ({df['diameter_sigma'].isna().mean() * 100:.2f}%)",
    "",
    "DISTANCE ANALYSIS",
    "-----------------",
    f"Mean distance: {df['dist'].mean():.6f} AU",
    f"Minimum distance: {df['dist'].min():.6f} AU",
    f"Maximum distance: {df['dist'].max():.6f} AU",
    "",
    "VELOCITY ANALYSIS",
    "-----------------",
    f"Mean relative velocity: {df['v_rel'].mean():.6f} km/s",
    f"Maximum relative velocity: {df['v_rel'].max():.6f} km/s",
    "",
    "EXTREME APPROACHES",
    "------------------",
    f"Closest asteroid: {closest['des']}",
    f"Closest approach date: {closest['cd']}",
    f"Closest distance: {closest['dist']:.6f} AU",
    f"Velocity at closest approach: {closest['v_rel']:.6f} km/s",
    "",
    f"Fastest asteroid: {fastest['des']}",
    f"Fastest approach date: {fastest['cd']}",
    f"Fastest velocity: {fastest['v_rel']:.6f} km/s",
    f"Distance of fastest approach: {fastest['dist']:.6f} AU",
    "",
    "YEARLY APPROACH COUNTS",
    "----------------------",
    yearly_counts.to_string(),
    "",
    "YEARLY AVERAGES",
    "---------------",
    yearly_analysis.to_string(),
    "",
    "VELOCITY OUTLIERS",
    "-----------------",
    f"IQR lower bound: {lower_bound:.6f}",
    f"IQR upper bound: {upper_bound:.6f}",
    f"Number of velocity outliers: {len(outliers)}",
    "",
    "CORRELATION ANALYSIS",
    "--------------------",
    f"Distance vs relative velocity: {correlation:.6f}",
    "",
    "DATA QUALITY",
    "------------",
    f"Duplicate records: {df.duplicated().sum()}",
    f"Invalid designations: {invalid_des.sum()}",
    f"Invalid dates: {invalid_dates.sum()}",
    f"Invalid distances: {invalid_dist.sum()}",
    f"Invalid relative velocities: {invalid_v_rel.sum()}",
    f"Invalid orbit IDs: {invalid_orbit.sum()}",
    "",
    f"Cleaned dataset records: {len(df)}",
    "Visualizations generated: 7"
]

report_path = PROCESSED_DIR / "eda_findings.txt"

with open(report_path, "w", encoding="utf-8") as file:
    file.write("\n".join(findings))

print("EDA findings report saved:", report_path)

print("\n---------- EDA PROCESS COMPLETED ----------")
print("Total Records Analyzed:", len(df))
print("Cleaned Records:", len(clean_df))
print("Visualizations Saved: 7")
print("EDA execution completed successfully.")
