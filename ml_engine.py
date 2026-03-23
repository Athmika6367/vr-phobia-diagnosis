import numpy as np
from sklearn.ensemble import IsolationForest
import json
import logging

class MLEngine:
    def __init__(self):
        # IsolationForest uses contamination parameter
        self.model = IsolationForest(contamination=0.05, random_state=42)
        self.is_calibrated = False

    def calibrate(self, data: list):
        """
        Train the model using 120 seconds of resting heart rate data.
        """
        if len(data) < 120:
            logging.warning("Calibration data is less than 120 seconds. Proceeding anyway.")
            
        X = np.array(data).reshape(-1, 1)
        self.model.fit(X)
        self.is_calibrated = True
        logging.info("ML Engine successfully calibrated.")

    def detect_anomaly(self, current_hr: float, trigger_event: str):
        """
        Predict if the live heart rate is an anomaly.
        """
        if not self.is_calibrated:
            raise ValueError("MLEngine must be calibrated before detecting anomalies.")
            
        # Predict: 1 for inliers, -1 for outliers
        prediction = self.model.predict([[current_hr]])[0]
        
        # Calculate anomaly score (lower means more anomalous)
        score = self.model.decision_function([[current_hr]])[0]
        
        if prediction == -1:
            payload = {
                "trigger_name": trigger_event,
                "peak_HR": current_hr,
                "anomaly_score": float(score)
            }
            return json.dumps(payload)
            
        return None
