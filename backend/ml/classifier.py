import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans

PERSONAS = [
    "Vault Master",
    "Cautious Novice",
    "Careless Clicker",
    "Social Engineering Victim",
    "Negligent Insider",
]

# Synthetic training data — each row is:
# [password_score, phishing_score, file_score,
#  phishing_caught, phishing_missed, file_wrong]
TRAINING_DATA = np.array([
    # Vault Master — high everything
    [95, 100, 100, 3, 0, 0],
    [90, 90,  100, 3, 0, 0],
    [88, 95,   80, 3, 0, 1],
    [100, 100, 100, 3, 0, 0],
    [85, 90,   90, 3, 0, 0],

    # Cautious Novice — medium scores, tries hard
    [60, 70, 60, 2, 1, 2],
    [55, 65, 70, 2, 1, 1],
    [70, 60, 65, 2, 1, 2],
    [65, 75, 55, 2, 1, 2],
    [50, 70, 60, 2, 1, 2],

    # Careless Clicker — weak password, misses phishing
    [10, 10, 60, 0, 3, 1],
    [20, 20, 50, 1, 2, 2],
    [0,  10, 55, 0, 3, 1],
    [15, 15, 60, 0, 3, 2],
    [20, 10, 40, 0, 3, 1],

    # Social Engineering Victim — good password, bad phishing
    [90, 10, 80, 0, 3, 0],
    [85, 20, 90, 1, 2, 0],
    [88, 15, 85, 0, 3, 1],
    [80, 10, 75, 0, 3, 0],
    [95, 20, 80, 1, 2, 0],

    # Negligent Insider — ok elsewhere but terrible file handling
    [70, 75, 10, 2, 1, 4],
    [65, 80,  0, 3, 0, 5],
    [75, 70, 20, 2, 1, 4],
    [60, 65,  0, 2, 1, 5],
    [80, 75, 10, 3, 0, 4],
])

TRAINING_LABELS = (
    [0] * 5 +  # Vault Master
    [1] * 5 +  # Cautious Novice
    [2] * 5 +  # Careless Clicker
    [3] * 5 +  # Social Engineering Victim
    [4] * 5    # Negligent Insider
)

scaler = StandardScaler()
X_scaled = scaler.fit_transform(TRAINING_DATA)

kmeans = KMeans(n_clusters=5, random_state=42, n_init=10)
kmeans.fit(X_scaled)

# Map each cluster to a persona by majority vote
cluster_to_persona = {}
for cluster_id in range(5):
    indices = [i for i, c in enumerate(kmeans.labels_) if c == cluster_id]
    labels_in_cluster = [TRAINING_LABELS[i] for i in indices]
    majority = max(set(labels_in_cluster), key=labels_in_cluster.count)
    cluster_to_persona[cluster_id] = PERSONAS[majority]


def classify_persona(
    password_score: float,
    phishing_score: float,
    file_score: float,
    phishing_caught: int,
    phishing_missed: int,
    file_wrong: int,
) -> str:
    features = np.array([[
        password_score,
        phishing_score,
        file_score,
        phishing_caught,
        phishing_missed,
        file_wrong,
    ]])
    scaled = scaler.transform(features)
    cluster = kmeans.predict(scaled)[0]
    return cluster_to_persona[cluster]