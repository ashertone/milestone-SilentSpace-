# src/model_classification.py

import os
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report, confusion_matrix, accuracy_score
from sklearn.preprocessing import StandardScaler
import matplotlib.pyplot as plt
import seaborn as sns

# -----------------------------------
# CONFIG
# -----------------------------------
DATA_PATH = os.path.join("dataset", "urban_noise_levels.csv")   # make sure filename matches your CSV
MODEL_OUT = os.path.join("models", "random_forest_noise.pkl")
RANDOM_STATE = 42
TEST_SIZE = 0.2

# -----------------------------------
# LOAD DATA
# -----------------------------------
df = pd.read_csv(os.path.join("..", DATA_PATH)) if not os.path.exists(DATA_PATH) else pd.read_csv(DATA_PATH)
print("Loaded dataset:", df.shape)

# Find decibel column
candidate_cols = [c for c in df.columns if "decibel" in c.lower() or c.lower() == "db"]
if "decibel_level" in df.columns:
    decibel_col = "decibel_level"
elif candidate_cols:
    decibel_col = candidate_cols[0]
else:
    decibel_col = df.select_dtypes(include=[np.number]).columns[0]

print("Using decibel column:", decibel_col)

# -----------------------------------
# PREPROCESSING
# -----------------------------------
numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
if decibel_col in numeric_cols:
    numeric_cols.remove(decibel_col)

features = [decibel_col] + numeric_cols

df = df.dropna(subset=[decibel_col])
df[features] = df[features].fillna(df[features].median())

# -----------------------------------
# LABEL CREATION
# Quiet < 50 dB
# Moderate = 50–65 dB
# Noisy > 65 dB
# -----------------------------------
decibel_values = df[decibel_col].astype(float)

df["label"] = pd.cut(
    decibel_values,
    bins=[-1e9, 50, 65, 1e9],
    labels=["Quiet", "Moderate", "Noisy"]
)

df = df.dropna(subset=["label"])
print("Label distribution:\n", df["label"].value_counts())

# -----------------------------------
# TRAIN-TEST SPLIT
# -----------------------------------
X = df[features]
y = df["label"].map({"Quiet": 0, "Moderate": 1, "Noisy": 2})

X_train, X_test, y_train, y_test = train_test_split(
    X, y,
    test_size=TEST_SIZE,
    random_state=RANDOM_STATE,
    stratify=y
)

# Scale features
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# -----------------------------------
# MODEL TRAINING
# -----------------------------------
clf = RandomForestClassifier(
    n_estimators=200,
    random_state=RANDOM_STATE,
    n_jobs=-1
)

clf.fit(X_train_scaled, y_train)

# -----------------------------------
# EVALUATION
# -----------------------------------
y_pred = clf.predict(X_test_scaled)

accuracy = accuracy_score(y_test, y_pred)
print("Accuracy:", accuracy)

print("\nClassification report:\n")
print(classification_report(
    y_test,
    y_pred,
    target_names=["Quiet", "Moderate", "Noisy"]
))

cm = confusion_matrix(y_test, y_pred)
print("Confusion matrix:\n", cm)

# Save confusion matrix image
plt.figure(figsize=(6,5))
sns.heatmap(
    cm,
    annot=True,
    fmt="d",
    xticklabels=["Quiet", "Moderate", "Noisy"],
    yticklabels=["Quiet", "Moderate", "Noisy"]
)
plt.title("Confusion Matrix")
plt.tight_layout()
plt.savefig("confusion_matrix.png")
plt.close()

# Save model folder
os.makedirs("models", exist_ok=True)

joblib.dump(
    {"model": clf, "scaler": scaler, "features": features},
    MODEL_OUT
)

print("\nModel saved to:", MODEL_OUT)
print("Confusion matrix saved as: confusion_matrix.png")
