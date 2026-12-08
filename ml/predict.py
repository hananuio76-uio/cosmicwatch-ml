
from pathlib import Path
import joblib
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "ml" / "models" / "best_model.pkl"

model = joblib.load(MODEL_PATH)

print("\n------- COSMICWATCH ML ASTEROID PREDICTION --------")

dist = float(input("\nEnter asteroid distance (AU): "))
dist_min = float(input("Enter minimum distance (AU): "))
dist_max = float(input("Enter maximum distance (AU): "))
h = float(input("Enter absolute magnitude (H): "))
year = int(input("Enter approach year: "))
month = int(input("Enter approach month: "))
day = int(input("Enter approach day: "))

asteroid_data = pd.DataFrame([{
    "dist": dist,
    "dist_min": dist_min,
    "dist_max": dist_max,
    "h": h,
    "year": year,
    "month": month,
    "day": day
}])

prediction = model.predict(asteroid_data)

print("\n--------- PREDICTION RESULT ----------")

print("Predicted Relative Velocity:", round(prediction[0], 4), "km/s")

print("\nPrediction Completed!")
