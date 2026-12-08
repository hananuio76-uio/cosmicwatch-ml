
import sqlite3
from pathlib import Path
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

BASE_DIR = Path(__file__).resolve().parent.parent

DB_PATH = BASE_DIR / "cosmicwatch_pipeline" / "data" / "database" / "cosmicwatch.db"

REPORT_PATH = BASE_DIR / "ml" / "reports"

REPORT_PATH.mkdir(parents=True, exist_ok=True)

connection = sqlite3.connect(DB_PATH)

df = pd.read_sql_query(
    "SELECT * FROM asteroid_approaches",
    connection
)

connection.close()

print("\n------- COSMICWATCH ML - EDA -------")

print("\nDataset Shape:")
print(df.shape)

print("\nNumerical Columns:")
print(df.select_dtypes(include="number").columns.tolist())

print("\nMissing Values:")
print(df.isnull().sum())

print("\nStatistical Summary:")
print(df.describe())

numeric_df = df.select_dtypes(include="number")

plt.figure(figsize=(12, 8))
sns.heatmap(numeric_df.corr(), annot=True, cmap="coolwarm", fmt=".2f")
plt.title("Asteroid Feature Correlation")
plt.tight_layout()
plt.savefig(REPORT_PATH / "correlation_matrix.png")
plt.show()

numeric_df.hist(figsize=(16, 12), bins=30, edgecolor="black")
plt.suptitle("Asteroid Feature Distributions")
plt.tight_layout()
plt.savefig(REPORT_PATH / "feature_distributions.png")
plt.show()

plt.figure(figsize=(10, 6))
sns.boxplot(x=df["v_rel"])
plt.title("Asteroid Relative Velocity - Outlier Analysis")
plt.xlabel("Relative Velocity (km/s)")
plt.tight_layout()
plt.savefig(REPORT_PATH / "velocity_outliers.png")
plt.show()

plt.figure(figsize=(10, 6))
sns.histplot(df["v_rel"], bins=30, kde=True)
plt.title("Asteroid Relative Velocity Distribution")
plt.xlabel("Relative Velocity (km/s)")
plt.ylabel("Frequency")
plt.tight_layout()
plt.savefig(REPORT_PATH / "velocity_distribution.png")
plt.show()

plt.figure(figsize=(10, 6))
sns.histplot(df["dist"], bins=30, kde=True)
plt.title("Asteroid Close Approach Distance Distribution")
plt.xlabel("Distance (AU)")
plt.ylabel("Frequency")
plt.tight_layout()
plt.savefig(REPORT_PATH / "distance_distribution.png")
plt.show()

print("\n------- EDA COMPLETED ---------")
print("Reports saved in:", REPORT_PATH)
