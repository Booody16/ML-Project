import numpy as np

class FuzzyRiskEngine:
    def __init__(self):
        # Define ranges for inputs
        self.ml_range = np.linspace(0, 1, 100)
        self.credit_range = np.linspace(300, 850, 100)
        self.ratio_range = np.linspace(0, 10, 100) # Income to Loan ratio
        self.risk_range = np.linspace(0, 1, 100)

    def trimf(self, x, abc):
        """Triangular membership function"""
        a, b, c = abc
        left = (x - a) / (b - a) if b != a else np.where(x >= b, 1.0, 0.0)
        right = (c - x) / (c - b) if c != b else np.where(x <= b, 1.0, 0.0)
        return np.maximum(0.0, np.minimum(left, right))

    def trapmf(self, x, abcd):
        """Trapezoidal membership function"""
        a, b, c, d = abcd
        left = (x - a) / (b - a) if b != a else np.where(x >= a, 1.0, 0.0)
        right = (d - x) / (d - c) if d != c else np.where(x <= d, 1.0, 0.0)
        return np.maximum(0.0, np.minimum(np.minimum(left, 1.0), right))

    # --- Membership Functions ---
    def get_ml_membership(self, val):
        return {
            "Low": self.trapmf(val, [0, 0, 0.2, 0.4]),
            "Medium": self.trimf(val, [0.3, 0.5, 0.7]),
            "High": self.trapmf(val, [0.6, 0.8, 1, 1])
        }

    def get_credit_membership(self, val):
        return {
            "Poor": self.trapmf(val, [300, 300, 450, 550]),
            "Fair": self.trimf(val, [500, 600, 700]),
            "Good": self.trimf(val, [650, 750, 800]),
            "Excellent": self.trapmf(val, [750, 820, 850, 850])
        }

    def get_ratio_membership(self, val):
        # Higher is better (Income / Loan)
        return {
            "Risky": self.trapmf(val, [0, 0, 1, 2]),
            "Moderate": self.trimf(val, [1.5, 3, 5]),
            "Stable": self.trapmf(val, [4, 7, 10, 10])
        }

    def evaluate(self, ml_prob, credit_score, income_loan_ratio):
        ml = self.get_ml_membership(ml_prob)
        credit = self.get_credit_membership(credit_score)
        ratio = self.get_ratio_membership(income_loan_ratio)

        # Fuzzy Rules (Simplified Mamdani Inference)
        # Risk categories: VeryLow, Low, Moderate, High, VeryHigh
        rules = []
        
        # Rule 1: High ML Confidence + Excellent Credit = Very Low Risk
        rules.append(("VeryLow", min(ml["High"], credit["Excellent"])))
        
        # Rule 2: Low ML Confidence + Poor Credit = Very High Risk
        rules.append(("VeryHigh", min(ml["Low"], credit["Poor"])))
        
        # Rule 3: Moderate Ratio + Good Credit = Low Risk
        rules.append(("Low", min(ratio["Moderate"], credit["Good"])))
        
        # Rule 4: Risky Ratio + Fair Credit = High Risk
        rules.append(("High", min(ratio["Risky"], credit["Fair"])))
        
        # Rule 5: Stable Ratio + High ML = Very Low Risk
        rules.append(("VeryLow", min(ratio["Stable"], ml["High"])))

        # Aggregation (Max-Min)
        risk_output = {
            "VeryLow": 0, "Low": 0, "Moderate": 0, "High": 0, "VeryHigh": 0
        }
        for category, strength in rules:
            risk_output[category] = max(risk_output[category], strength)

        # Defuzzification (Centroid Method)
        # Define membership functions for the output Risk
        risk_mfs = {
            "VeryLow": self.trapmf(self.risk_range, [0, 0, 0.1, 0.3]),
            "Low": self.trimf(self.risk_range, [0.2, 0.35, 0.5]),
            "Moderate": self.trimf(self.risk_range, [0.4, 0.6, 0.8]),
            "High": self.trimf(self.risk_range, [0.7, 0.85, 0.95]),
            "VeryHigh": self.trapmf(self.risk_range, [0.9, 0.95, 1, 1])
        }

        # Apply rule strengths to output MFs
        aggregated_mf = np.zeros_like(self.risk_range)
        for category, strength in risk_output.items():
            aggregated_mf = np.maximum(aggregated_mf, np.minimum(strength, risk_mfs[category]))

        # Calculate Centroid
        if np.sum(aggregated_mf) == 0:
            return 0.5, "Moderate" # Fallback
            
        centroid = np.sum(self.risk_range * aggregated_mf) / np.sum(aggregated_mf)
        
        # Linguistic mapping
        label = "Moderate"
        if centroid < 0.2: label = "Very Low Risk"
        elif centroid < 0.4: label = "Low Risk"
        elif centroid < 0.7: label = "Moderate Risk"
        elif centroid < 0.9: label = "High Risk"
        else: label = "Critical Risk"

        return float(centroid), label

# Example Usage Test
if __name__ == "__main__":
    engine = FuzzyRiskEngine()
    score, label = engine.evaluate(0.9, 800, 5.0)
    print(f"Fuzzy Score: {score:.2f} ({label})")
