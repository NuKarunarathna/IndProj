
import joblib
import pandas as pd
import os

BASE_DIR = os.path.dirname(__file__)

# Load the new RiskLens model package
model_package = joblib.load(
    os.path.join(
        BASE_DIR,
        "risklens_kmeans_model.pkl"
    )
)

# Extract trained components
model = model_package["model"]
scaler = model_package["scaler"]
FEATURES = model_package["features"]
CLUSTER_PERSONA = model_package["persona_mapping"]


def classify_persona(
    password_score: float,
    phishing_score: float,
    file_score: float,
    phishing_caught: int = 0,
    phishing_missed: int = 0,
    file_wrong: int = 0,
):
    """
    Classify a player using the trained
    RiskLens K-Means model.

    The three behaviour counters are retained
    for compatibility with existing backend calls.
    """

    # Validate game scores
    scores = [
        password_score,
        phishing_score,
        file_score
    ]

    if any(
        pd.isna(score) or not 0 <= score <= 10
        for score in scores
    ):
        raise ValueError(
            "Game scores must be between 0 and 10."
        )

    # Prepare features in training order
    features = pd.DataFrame([{
        "password_score": password_score,
        "phishing_score": phishing_score,
        "file_score": file_score
    }])[FEATURES]

    # Apply the fitted training scaler
    scaled_features = scaler.transform(features)

    # Predict the cluster
    cluster = int(model.predict(scaled_features)[0])

    # Map cluster to the correct persona
    persona = CLUSTER_PERSONA.get(
        cluster,
        "Unknown"
    )

    return persona
