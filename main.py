from typing import Optional
import os

import pandas as pd
import xgboost as xgb
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from fuzzy_logic import FuzzyRiskEngine

app = FastAPI(
    title="Automated Loan Approval System API",
    description="Hybrid XGBoost & Fuzzy Logic Risk Assessment API",
)

# Initialize Fuzzy Engine
fuzzy_engine = FuzzyRiskEngine()

# Enable CORS for the Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exact categorical levels encoded inside XGmodel.json
GENDER_CATEGORIES = ["female", "male"]
EDUCATION_CATEGORIES = ["Associate", "Bachelor", "Doctorate", "High School", "Master"]
HOME_OWNERSHIP_CATEGORIES = ["MORTGAGE", "OTHER", "OWN", "RENT"]
LOAN_INTENT_CATEGORIES = [
    "DEBTCONSOLIDATION",
    "EDUCATION",
    "HOMEIMPROVEMENT",
    "MEDICAL",
    "PERSONAL",
    "VENTURE",
]
PREV_DEFAULTS_CATEGORIES = ["No", "Yes"]

FEATURE_COLUMNS = [
    "person_age",
    "person_gender",
    "person_education",
    "person_income",
    "person_emp_exp",
    "person_home_ownership",
    "loan_amnt",
    "loan_intent",
    "loan_int_rate",
    "loan_percent_income",
    "cb_person_cred_hist_length",
    "credit_score",
    "previous_loan_defaults_on_file",
]

MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "XGmodel.json")
model: Optional[xgb.XGBClassifier] = None

if os.path.exists(MODEL_PATH):
    loaded_model = xgb.XGBClassifier()
    loaded_model.load_model(MODEL_PATH)
    model = loaded_model
    print(f"XGBoost model loaded successfully from {MODEL_PATH}!")
else:
    print(f"Warning: {MODEL_PATH} not found.")


class LoanApplication(BaseModel):
    income: float
    loanAmount: float
    loanTerm: int
    creditScore: float
    yearsAtJob: int
    maritalStatus: str = "Single"
    housingStatus: str
    prevDefaults: str
    age: Optional[float] = 30.0
    loanPurpose: Optional[str] = "Personal"
    monthlyExpenses: Optional[float] = 0.0
    gender: Optional[str] = None
    education: Optional[str] = None
    credHistLength: Optional[float] = None
    interestRate: Optional[float] = None


def _map_home_ownership(housing_status: str) -> str:
    normalized = housing_status.strip().lower()
    mapping = {
        "owned (no mortgage)": "OWN",
        "own": "OWN",
        "owned (mortgaged)": "MORTGAGE",
        "mortgage": "MORTGAGE",
        "rented": "RENT",
        "rent": "RENT",
        "living with family": "OTHER",
        "with family": "OTHER",
        "other": "OTHER",
    }
    return mapping.get(normalized, "OTHER")


def _map_loan_intent(loan_purpose: Optional[str]) -> str:
    if not loan_purpose:
        return "PERSONAL"
    normalized = loan_purpose.strip().lower()
    mapping = {
        "debt consolidation": "DEBTCONSOLIDATION",
        "debtconsolidation": "DEBTCONSOLIDATION",
        "education/tuition": "EDUCATION",
        "education": "EDUCATION",
        "home improvement": "HOMEIMPROVEMENT",
        "homeimprovement": "HOMEIMPROVEMENT",
        "medical expenses": "MEDICAL",
        "medical": "MEDICAL",
        "business investment": "VENTURE",
        "venture": "VENTURE",
        "major purchase": "PERSONAL",
        "personal": "PERSONAL",
    }
    return mapping.get(normalized, "PERSONAL")


def _map_gender(gender: Optional[str]) -> str:
    if gender and gender.strip().lower() in GENDER_CATEGORIES:
        return gender.strip().lower()
    return "male"


def _map_education(education: Optional[str]) -> str:
    if education:
        for cat in EDUCATION_CATEGORIES:
            if education.strip().lower() == cat.lower():
                return cat
    return "Bachelor"


def _normalize_credit_score(raw_credit_score: float) -> int:
    # Support both 0-100 percentage scale and 300-850 FICO scale
    if raw_credit_score <= 100:
        score = 300.0 + (max(0.0, raw_credit_score) / 100.0) * 550.0
    else:
        score = raw_credit_score
    return int(max(300, min(850, round(score))))


def _build_model_dataframe(app_data: LoanApplication) -> tuple[pd.DataFrame, int]:
    person_age = float(app_data.age if app_data.age is not None else 30.0)
    person_income = float(max(0.0, app_data.income))
    person_emp_exp = int(max(0, app_data.yearsAtJob))
    loan_amnt = float(max(0.0, app_data.loanAmount))
    credit_score_850 = _normalize_credit_score(app_data.creditScore)

    # Derive missing features consistently with training schema
    loan_percent_income = round(loan_amnt / person_income, 4) if person_income > 0 else 1.0
    if app_data.interestRate is not None:
        loan_int_rate = float(app_data.interestRate)
    else:
        # Derive an APR estimate (8% - 18%) inversely proportional to credit score
        loan_int_rate = round(
            max(5.5, min(20.0, 18.0 - ((credit_score_850 - 300) / 550.0) * 10.0)),
            2,
        )

    if app_data.credHistLength is not None:
        cred_hist_length = float(max(0.0, app_data.credHistLength))
    else:
        cred_hist_length = float(max(2, min(person_emp_exp + 2, max(2, int(person_age) - 18))))

    prev_defaults = (
        "Yes"
        if app_data.prevDefaults.strip().lower() in {"yes", "نعم", "true", "1"}
        else "No"
    )

    row = {
        "person_age": pd.Series([person_age], dtype="float64"),
        "person_gender": pd.Categorical([_map_gender(app_data.gender)], categories=GENDER_CATEGORIES),
        "person_education": pd.Categorical(
            [_map_education(app_data.education)], categories=EDUCATION_CATEGORIES
        ),
        "person_income": pd.Series([person_income], dtype="float64"),
        "person_emp_exp": pd.Series([person_emp_exp], dtype="int64"),
        "person_home_ownership": pd.Categorical(
            [_map_home_ownership(app_data.housingStatus)],
            categories=HOME_OWNERSHIP_CATEGORIES,
        ),
        "loan_amnt": pd.Series([loan_amnt], dtype="float64"),
        "loan_intent": pd.Categorical(
            [_map_loan_intent(app_data.loanPurpose)],
            categories=LOAN_INTENT_CATEGORIES,
        ),
        "loan_int_rate": pd.Series([loan_int_rate], dtype="float64"),
        "loan_percent_income": pd.Series([loan_percent_income], dtype="float64"),
        "cb_person_cred_hist_length": pd.Series([cred_hist_length], dtype="float64"),
        "credit_score": pd.Series([credit_score_850], dtype="int64"),
        "previous_loan_defaults_on_file": pd.Categorical(
            [prev_defaults], categories=PREV_DEFAULTS_CATEGORIES
        ),
    }
    return pd.DataFrame(row)[FEATURE_COLUMNS], credit_score_850


@app.post("/predict")
def predict_loan(app_data: LoanApplication):
    if model is None:
        raise HTTPException(status_code=500, detail="XGBoost ML Model not loaded.")

    input_df, credit_score_850 = _build_model_dataframe(app_data)

    # Predict probability of class 1 (Approved) and class label
    probability = float(model.predict_proba(input_df)[0][1])
    is_approved = bool(model.predict(input_df)[0] == 1)

    # Fuzzy Logic Integration
    term_years = max(app_data.loanTerm, 1) / 12.0
    annual_loan_burden = app_data.loanAmount / term_years if term_years > 0 else app_data.loanAmount
    income_to_loan = (app_data.income / annual_loan_burden) if annual_loan_burden > 0 else 10.0

    fuzzy_score, fuzzy_label = fuzzy_engine.evaluate(
        ml_prob=probability,
        credit_score=credit_score_850,
        income_loan_ratio=min(income_to_loan, 10.0),
    )

    return {
        "approved": is_approved,
        "probability": probability,
        "fuzzy_score": fuzzy_score,
        "fuzzy_label": fuzzy_label,
        "message": fuzzy_label,
        "model_type": "XGBoost",
        "credit_score_used": credit_score_850,
    }


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "model_type": "XGBoost",
        "model_path": MODEL_PATH,
    }
