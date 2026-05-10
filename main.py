from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import joblib
import os
from fuzzy_logic import FuzzyRiskEngine

app = FastAPI(title="Loan Approval ML API", description="Hybrid Random Forest & Fuzzy Logic API")

# Initialize Fuzzy Engine
fuzzy_engine = FuzzyRiskEngine()

# Enable CORS for the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "*"], # Allow Next.js frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the trained model
MODEL_PATH = "loan_model.joblib"
model_data = None

if os.path.exists(MODEL_PATH):
    model_data = joblib.load(MODEL_PATH)
    print("Model loaded successfully!")
else:
    print(f"Warning: {MODEL_PATH} not found. Please run train_model.py first.")

class LoanApplication(BaseModel):
    income: float
    loanAmount: float
    loanTerm: int
    creditScore: int
    yearsAtJob: int
    maritalStatus: str
    housingStatus: str
    prevDefaults: str

@app.post("/predict")
def predict_loan(app_data: LoanApplication):
    if not model_data:
        raise HTTPException(status_code=500, detail="ML Model not loaded.")
    
    # Extract model and expected feature names
    model = model_data["model"]
    features = model_data["features"]
    
    # Create a DataFrame from the request (matching the training format)
    input_df = pd.DataFrame([{
        "income": app_data.income,
        "loan_amount": app_data.loanAmount,
        "loan_term": app_data.loanTerm,
        "credit_score": app_data.creditScore,
        "job_years": app_data.yearsAtJob,
        "marital_status": app_data.maritalStatus,
        "housing_status": app_data.housingStatus,
        "previous_defaults": app_data.prevDefaults
    }])
    
    # Apply One-Hot Encoding just like the training script
    input_encoded = pd.get_dummies(input_df)
    
    # Reindex the DataFrame to match the exact columns the model expects
    # Missing columns (categories not in this request) will be filled with 0 (False)
    input_encoded = input_encoded.reindex(columns=features, fill_value=0)
    
    # Predict probabilities
    probability = float(model.predict_proba(input_encoded)[0][1]) # Probability of class 1 (Approved)
    
    # --- Fuzzy Logic Integration ---
    # Calculate Income to Loan Ratio (Higher is safer)
    # Using 12 months as a baseline for annual income vs loan amount
    income_to_loan = app_data.income / (app_data.loanAmount / (app_data.loanTerm / 12)) if app_data.loanAmount > 0 else 0
    
    fuzzy_score, fuzzy_label = fuzzy_engine.evaluate(
        ml_prob=probability,
        credit_score=app_data.creditScore,
        income_loan_ratio=min(income_to_loan, 10.0) # Cap at 10 for FIS
    )
    
    # Prediction (1 = Approved, 0 = Denied)
    is_approved = bool(model.predict(input_encoded)[0] == 1)
    
    return {
        "approved": is_approved,
        "probability": probability,
        "fuzzy_score": fuzzy_score,
        "fuzzy_label": fuzzy_label,
        "message": fuzzy_label # Use fuzzy label as primary message
    }

@app.get("/health")
def health_check():
    return {"status": "ok", "model_loaded": model_data is not None}
