import requests

url = "https://ssd-api.jpl.nasa.gov/cad.api"

params = {
    "date-min": "2024-01-01",
    "date-max": "2025-12-31",
    "body": "Earth",
    "diameter": "true",
    "fullname": "true",
    "total-only": "true"
}

response = requests.get(url, params=params, timeout=30)

response.raise_for_status()

data = response.json()

print("API Version:", data["signature"]["version"])
print("Total available records:", data["total"])