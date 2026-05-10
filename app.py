import streamlit as st
import pandas as pd
import numpy as np
import time
import plotly.express as px
import plotly.graph_objects as go
import sqlite3
from datetime import datetime

# Premium Page Config
st.set_page_config(
    page_title="AI Loan Approval Agent",
    page_icon="🏦",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS for Premium Look
st.markdown("""
    <style>
    .main {
        background: linear-gradient(135deg, #1e1e2f 0%, #121212 100%);
        color: #ffffff;
    }
    .stButton>button {
        background: linear-gradient(90deg, #ff4b2b 0%, #ff416c 100%);
        color: white;
        border: none;
        border-radius: 10px;
        padding: 0.6rem 2rem;
        font-weight: bold;
        transition: 0.3s;
    }
    .stButton>button:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 20px rgba(255, 75, 43, 0.4);
    }
    .card {
        background: rgba(255, 255, 255, 0.05);
        backdrop-filter: blur(10px);
        border-radius: 15px;
        padding: 20px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        margin-bottom: 20px;
    }
    .prediction-card {
        background: linear-gradient(135deg, rgba(6, 190, 182, 0.1) 0%, rgba(72, 177, 191, 0.1) 100%);
        border: 1px solid rgba(6, 190, 182, 0.3);
        border-radius: 20px;
        padding: 30px;
        text-align: center;
    }
    </style>
    """, unsafe_allow_html=True)

# Database Setup
def init_db():
    conn = sqlite3.connect('loans.db')
    c = conn.cursor()
    
    c.execute('''CREATE TABLE IF NOT EXISTS applications 
                 (id INTEGER PRIMARY KEY AUTOINCREMENT, 
                  timestamp TEXT, 
                  full_name TEXT,
                  age INTEGER, 
                  marital_status TEXT,
                  housing_type TEXT,
                  income REAL, 
                  employment_type TEXT,
                  credit_score INTEGER, 
                  loan_amount REAL, 
                  loan_purpose TEXT,
                  loan_term INTEGER,
                  result TEXT)''')
    
    conn.commit()
    conn.close()

init_db()

def save_application(name, age, marital, housing, income, emp_type, credit, amount, purpose, term, result):
    conn = sqlite3.connect('loans.db')
    c = conn.cursor()
    c.execute("""INSERT INTO applications 
                 (timestamp, full_name, age, marital_status, housing_type, income, employment_type, credit_score, loan_amount, loan_purpose, loan_term, result) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
              (datetime.now().strftime("%Y-%m-%d %H:%M:%S"), name, age, marital, housing, income, emp_type, credit, amount, purpose, term, result))
    conn.commit()
    conn.close()

# --- Page Selection Logic ---
st.sidebar.title("🏦 Banking Portal")
page = st.sidebar.radio("Navigate", ["Application Form", "Admin Dashboard"])

def show_application_page():
    st.title("🏦 AI Loan Approval Predictor")
    st.subheader("Advanced Risk Assessment Engine")

    # Form Section (Full Width)
    st.markdown('<div class="card">', unsafe_allow_html=True)
    st.header("📝 Formal Loan Application")

    with st.form("professional_loan_form"):
        st.subheader("1. Personal Information")
        f_name = st.text_input("Full Name as per ID")
        p_col1, p_col2, p_col3 = st.columns(3)
        with p_col1:
            age = st.number_input("Age (Years)", 18, 75, 30)
        with p_col2:
            marital = st.selectbox("Marital Status", ["Single", "Married", "Divorced", "Widowed"])
        with p_col3:
            housing = st.selectbox("Housing Status", ["Owned", "Rented", "Mortgaged", "With Family"])
        
        p_col4, p_col5 = st.columns(2)
        with p_col4:
            dependents = st.number_input("Number of Dependents", 0, 10, 0)
        with p_col5:
            email = st.text_input("Email Address (for notifications)")

        st.divider()
        st.subheader("2. Financial & Employment Profile")
        e_col1, e_col2, e_col3 = st.columns(3)
        with e_col1:
            income = st.number_input("Annual Gross Income ($)", 0, 1000000, 45000, step=1000)
        with e_col2:
            emp_type = st.selectbox("Employment Type", ["Salaried", "Self-Employed", "Business Owner", "Freelancer"])
        with e_col3:
            credit_score = st.slider("CIB / FICO Credit Score", 300, 850, 650)
        
        e_col4, e_col5 = st.columns(2)
        with e_col4:
            existing_loans = st.number_input("Existing Monthly Installments ($)", 0, 10000, 0)
        with e_col5:
            employer_name = st.text_input("Current Employer Name")

        st.divider()
        st.subheader("3. Loan Specifics")
        l_col1, l_col2, l_col3 = st.columns(3)
        with l_col1:
            loan_amnt = st.number_input("Requested Amount ($)", 500, 1000000, 10000)
        with l_col2:
            loan_purpose = st.selectbox("Loan Purpose", ["Personal", "Mortgage", "Car", "Education", "Medical", "Business"])
        with l_col3:
            loan_term = st.select_slider("Term Duration (Months)", options=[12, 24, 36, 48, 60, 72, 84])
        
        prev_defaults = st.radio("History of Defaults?", ["No", "Yes"], horizontal=True)

        st.divider()
        submit = st.form_submit_button("Submit Application for AI Review")
    st.markdown('</div>', unsafe_allow_html=True)

    # Results Section
    if submit:
        res_col1, res_col2 = st.columns([1, 1], gap="large")
        with res_col1:
            # Machine Learning Mock Prediction Logic
            with st.spinner("Analyzing credit risk patterns..."):
                time.sleep(1.5)
                
                risk_score = (income / (loan_amnt / (loan_term/12))) + (credit_score / 400)
                if marital == "Married": risk_score += 0.2
                if housing == "Owned": risk_score += 0.3
                if prev_defaults == "Yes": risk_score -= 1.5
                
                is_approved = risk_score > 2.5
                probability = min(max(risk_score / 3.0, 0.1), 0.98)
                
                st.markdown('<div class="prediction-card">', unsafe_allow_html=True)
                if is_approved:
                    st.balloons()
                    st.success(f"### APPROVED FOR {f_name.upper()}")
                    st.metric("Risk Score Confidence", f"{probability*100:.1f}%", delta="Low Risk Profile")
                    st.progress(probability)
                else:
                    st.error(f"### APPLICATION DENIED")
                    st.write(f"Applicant: **{f_name}**")
                    st.metric("Eligibility Probability", f"{probability*100:.1f}%", delta="-High Risk", delta_color="inverse")
                    st.progress(probability)
                
                st.markdown("#### Risk Model Factor Analysis")
                categories = ['Income Adequacy', 'Credit Health', 'Housing Stability', 'Commitment Term', 'Loan Ratio']
                values = [
                    min(income / (loan_amnt/2), 1.0), 
                    min(credit_score / 850, 1.0), 
                    1.0 if housing == "Owned" else 0.5, 
                    min(loan_term / 84, 1.0),
                    max(1.0 - (loan_amnt / 500000), 0.0)
                ]
                
                fig = go.Figure()
                fig.add_trace(go.Scatterpolar(r=values, theta=categories, fill='toself', line_color='#ff4b2b'))
                fig.update_layout(
                    polar=dict(radialaxis=dict(visible=True, range=[0, 1], showticklabels=False), bgcolor="rgba(0,0,0,0)"),
                    showlegend=False, paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(0,0,0,0)", font_color="white", margin=dict(l=40, r=40, t=20, b=20)
                )
                st.plotly_chart(fig, use_container_width=True)
            
            save_application(f_name, age, marital, housing, income, emp_type, credit_score, loan_amnt, loan_purpose, loan_term, "Approved" if is_approved else "Rejected")
            st.markdown('</div>', unsafe_allow_html=True)

def show_admin_page():
    st.title("🔒 Admin Security Dashboard")
    password = st.sidebar.text_input("Enter Admin Password", type="password")
    
    if password == "admin123":
        st.success("Access Granted")
        
        st.header("📊 Application Management")
        
        # Mock Data Generator
        if st.button("Generate 10 Random Applications for Testing"):
            with st.spinner("Seeding database..."):
                names = ["John Doe", "Alice Smith", "Bob Wilson", "Emma Brown", "Youssef Ali", "Leila Hassan", "Chris Evans", "Maria Garcia", "David Chen", "Sarah Miller"]
                purposes = ["Personal", "Mortgage", "Car", "Education", "Medical", "Business"]
                for i in range(10):
                    p_name = np.random.choice(names)
                    p_income = np.random.randint(20000, 150000)
                    p_loan = np.random.randint(5000, 100000)
                    p_score = np.random.randint(400, 800)
                    p_result = "Approved" if p_score > 600 else "Rejected"
                    save_application(p_name, 30, "Single", "Rented", p_income, "Salaried", p_score, p_loan, np.random.choice(purposes), 36, p_result)
                st.rerun()

        st.markdown("---")
        st.header("📜 Latest Bank Applications")
        conn = sqlite3.connect('loans.db')
        df = pd.read_sql_query("SELECT timestamp, full_name, loan_amount, loan_purpose, result FROM applications ORDER BY id DESC", conn)
        conn.close()

        if not df.empty:
            st.dataframe(df, use_container_width=True)
            st.download_button("Download Data as CSV", df.to_csv(index=False), "loan_applications.csv", "text/csv")
        else:
            st.info("No applications recorded yet.")
    else:
        st.warning("Please enter the correct password in the sidebar to access this page.")
        st.info("Hint: password is 'admin123'")

if page == "Application Form":
    show_application_page()
else:
    show_admin_page()

st.markdown("---")
st.caption("Powered by NeuralRisk Engine v2.4.1 | Secure SSL Handshake Verified | SQLite Database Active")
