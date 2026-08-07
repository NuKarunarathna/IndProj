import joblib
import pandas as pd
import os


BASE_DIR = os.path.dirname(__file__)


# Load trained K-Means model
model = joblib.load(
    os.path.join(
        BASE_DIR,
        "cipher_city_kmeans.pkl"
    )
)


# Load scaler
scaler = joblib.load(
    os.path.join(
        BASE_DIR,
        "feature_scaler.pkl"
    )
)


# Manual cluster to persona mapping
CLUSTER_PERSONA = {

    0: "Vault Master",

    1: "Cautious Novice",

    2: "Careless Clicker",

    3: "Negligent Insider",

    4: "Social Engineering Victim"

}


def classify_persona(
    password_score: float,
    phishing_score: float,
    file_score: float,
    phishing_caught: int,
    phishing_missed: int,
    file_wrong: int,
):


    # Same feature order as Colab training
    features = pd.DataFrame([{

        "password_score": password_score,

        "phishing_score": phishing_score,

        "file_score": file_score,

        "phishing_caught": phishing_caught,

        "phishing_missed": phishing_missed,

        "file_wrong": file_wrong

    }])


    # Scale input
    scaled_features = scaler.transform(
        features
    )


    # Predict cluster
    cluster = model.predict(
        scaled_features
    )[0]


    # Convert cluster into persona
    persona = CLUSTER_PERSONA.get(
        cluster,
        "Unknown"
    )


    return persona