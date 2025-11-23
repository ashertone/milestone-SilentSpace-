# app.py — SilentSpace Dashboard using Flask

import os
import joblib
import numpy as np
import pandas as pd
from flask import Flask, render_template

# ----------------------------
# Config paths
# ----------------------------
MODEL_PATH = os.path.join("models", "random_forest_noise.pkl")
DATA_PATH = os.path.join("dataset", "urban_noise_levels.csv")

app = Flask(__name__)

# ----------------------------
# Load trained model + scaler
# ----------------------------
def load_artifacts():
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            f"Model file not found at {MODEL_PATH}. "
            "Run src/model_classification.py first to train and save the model."
        )

    bundle = joblib.load(MODEL_PATH)
    model = bundle["model"]
    scaler = bundle["scaler"]
    features = bundle["features"]

    if os.path.exists(DATA_PATH):
        try:
            df_train = pd.read_csv(DATA_PATH)
            feature_means = df_train[features].mean(numeric_only=True)
        except Exception:
            feature_means = pd.Series(0.0, index=features)
    else:
        feature_means = pd.Series(0.0, index=features)

    idx_to_label = {0: "Quiet", 1: "Moderate", 2: "Noisy"}

    return model, scaler, features, feature_means, idx_to_label

MODEL, SCALER, FEATURES, FEATURE_MEANS, IDX_TO_LABEL = load_artifacts()

# ----------------------------
# Helper: predict label for a single decibel value
# ----------------------------
def predict_single_decibel(decibel_value: float) -> str:
    data = {"decibel_level": [decibel_value]}
    for col in FEATURES:
        if col != "decibel_level":
            data[col] = [FEATURE_MEANS[col]]

    df = pd.DataFrame(data)
    X_scaled = SCALER.transform(df[FEATURES].values)
    pred_idx = MODEL.predict(X_scaled)[0]
    return IDX_TO_LABEL[pred_idx]

# ----------------------------
# Zones + simulation (for demo)
# ----------------------------
ZONE_CONFIG = {
    "Silent Zone": (35, 50),
    "Reading Hall": (45, 60),
    "Group Study Room 1": (50, 70),
    "Group Study Room 2": (50, 70),
    "Open Seating Area": (40, 65),
    "Cafeteria Study Corner": (55, 80),
}

def simulate_zone_readings():
    zone_data = []
    for zone_name, (low, high) in ZONE_CONFIG.items():
        decibel = float(np.random.uniform(low, high))
        status = predict_single_decibel(decibel)
        zone_data.append(
            {
                "zone": zone_name,
                "decibel": round(decibel, 1),
                "status": status,
            }
        )
    return zone_data

# ----------------------------
# Routes
# ----------------------------
@app.route("/")
def dashboard():
    zones = simulate_zone_readings()
    return render_template("dashboard.html", zones=zones)

if __name__ == "__main__":
    app.run(debug=True)
