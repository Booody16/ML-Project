import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import joblib

print("Generating synthetic historical loan data...")

# Generate 5000 records of synthetic loan data
np.random.seed(42)
n_samples = 5000

# Features:
# income, loan_amount, loan_term, credit_score, marital_status, housing_status, previous_defaults, job_years

income = np.random.normal(60000, 20000, n_samples)
income = np.clip(income, 15000, 200000)

loan_amount = np.random.normal(20000, 10000, n_samples)
loan_amount = np.clip(loan_amount, 1000, 100000)

loan_term = np.random.choice([12, 24, 36, 48, 60, 72, 84], n_samples)

credit_score = np.random.normal(650, 80, n_samples)
credit_score = np.clip(credit_score, 300, 850)

marital_status = np.random.choice(['Single', 'Married', 'Divorced', 'Widowed'], n_samples)
housing_status = np.random.choice(['Owned (No Mortgage)', 'Owned (Mortgaged)', 'Rented', 'Living with Family'], n_samples)
previous_defaults = np.random.choice(['No', 'Yes'], n_samples, p=[0.85, 0.15])
job_years = np.random.randint(0, 30, n_samples)

# Create a DataFrame
data = pd.DataFrame({
    'income': income,
    'loan_amount': loan_amount,
    'loan_term': loan_term,
    'credit_score': credit_score,
    'job_years': job_years,
    'marital_status': marital_status,
    'housing_status': housing_status,
    'previous_defaults': previous_defaults
})

# Calculate a pseudo risk score to generate realistic labels
# A higher risk score here means BETTER chance of approval to match the logic (or we can just calculate raw probability of default)

# Good factors: high income, low loan, high credit score, married, owned housing, no defaults, high job years
prob = (
    (data['income'] / 100000) * 0.2 +
    (data['credit_score'] / 850) * 0.4 +
    (data['job_years'] / 30) * 0.1 -
    (data['loan_amount'] / (data['income'] + 1)) * 0.3 # High DTI reduces prob
)

# Boosts
prob += np.where(data['marital_status'] == 'Married', 0.05, 0)
prob += np.where(data['housing_status'].str.contains('Owned'), 0.1, 0)
prob -= np.where(data['previous_defaults'] == 'Yes', 0.4, 0)

# Normalize probability
prob = np.clip(prob, 0.05, 0.95)

# Generate target (1 = Approved, 0 = Denied)
# Using binomial to add some noise
data['approved'] = np.random.binomial(1, prob)

print(f"Generated {n_samples} records. Approval rate: {data['approved'].mean():.2%}")

# Preprocessing
print("Preprocessing data...")
# We need to save the label encoders to decode incoming API requests later, or we can use dummy variables.
# Let's use get_dummies for simplicity and save the feature columns.
X = data.drop('approved', axis=1)
y = data['approved']

# Convert categorical to numerical
X_encoded = pd.get_dummies(X)

# Train test split
X_train, X_test, y_train, y_test = train_test_split(X_encoded, y, test_size=0.2, random_state=42)

# Train Random Forest
print("Training Random Forest Classifier...")
rf = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42)
rf.fit(X_train, y_train)

# Evaluate
accuracy = rf.score(X_test, y_test)
print(f"Model Accuracy on test set: {accuracy:.2%}")

# Save the model and feature columns
print("Saving model to disk...")
model_data = {
    'model': rf,
    'features': X_encoded.columns.tolist()
}

joblib.dump(model_data, 'loan_model.joblib')
print("Model saved to 'loan_model.joblib' successfully!")
