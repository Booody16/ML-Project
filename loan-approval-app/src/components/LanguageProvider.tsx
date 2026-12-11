"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'en' | 'ar';

const translations = {
  en: {
    // Nav
    applyNow: "Apply Now",
    staffPortal: "Staff Portal",
    trustBank: "Automated Loan Approval System",

    // Steps
    stepPersonal: "Personal",
    stepEmployment: "Employment",
    stepFinancials: "Financials",
    stepDocuments: "Documents",
    stepReview: "Review",
    stepFinalize: "Finalize",

    // Header
    loanApplication: "Loan Application",

    // Step 0: Personal
    personalInfo: "Personal Information",
    personalInfoSub: "Official identification details for credit verification.",
    fullName: "Full Legal Name",
    emailAddress: "Email Address",
    phoneNumber: "Phone Number",
    nationalId: "National ID / Passport Number",
    age: "Age",
    maritalStatus: "Marital Status",
    permAddress: "Permanent Residential Address",
    streetAddress: "Street Address",
    apartment: "Apartment / Suite (Optional)",
    city: "City",
    stateProv: "State / Province",
    zipCode: "ZIP / Postal Code",
    
    // Marital Status Options
    single: "Single",
    married: "Married",
    divorced: "Divorced",
    widowed: "Widowed",

    // Step 1: Employment
    profBackground: "Professional Background",
    profBackgroundSub: "Verify your current employment status and stability.",
    currentEmployer: "Current Employer",
    currentJobTitle: "Current Job Title",
    employmentType: "Employment Type",
    yearsAtJob: "Years at Current Position",
    employmentWarning: "Employment verification may involve contact with your HR department. Please ensure the information provided is accurate.",

    // Employment Options
    salaried: "Salaried",
    selfEmployed: "Self-Employed",
    freelancer: "Freelancer",
    businessOwner: "Business Owner",
    government: "Government",

    // Step 2: Financials
    financialDetails: "Financial & Loan Details",
    financialDetailsSub: "Detailed financial assessment for credit limit determination.",
    grossIncome: "Gross Annual Income ($)",
    monthlyExpenses: "Monthly Fixed Expenses ($)",
    creditScore: "Estimated Credit Score",
    residentialStatus: "Residential Status",
    loanAmountReq: "Loan Amount Requested ($)",
    repaymentTerm: "Repayment Term",
    primaryPurpose: "Primary Purpose of Loan",
    prevDefaults: "History of Defaults?",
    yes: "Yes",
    no: "No",

    // Residential Status Options
    ownedNoMortgage: "Owned (No Mortgage)",
    ownedMortgaged: "Owned (Mortgaged)",
    rented: "Rented",
    withFamily: "With Family",

    // Repayment Term Options
    months12: "12 Months",
    months24: "24 Months",
    months36: "36 Months",
    months48: "48 Months",
    months60: "60 Months",
    months72: "72 Months",
    months84: "84 Months",

    // Purpose Options
    debtConsolidation: "Debt Consolidation",
    homeImprovement: "Home Improvement",
    medicalExpenses: "Medical Expenses",
    educationTuition: "Education/Tuition",
    businessInvestment: "Business Investment",
    majorPurchase: "Major Purchase",

    // Step 3: Documents
    supportDocs: "Supporting Documents",
    supportDocsSub: "Upload mandatory documents for identity and income verification.",
    idDoc: "Identification Document",
    idDocDesc: "National ID card (Front & Back) or Passport Bio Page.",
    proofOfIncome: "Proof of Income",
    proofOfIncomeDesc: "Latest 3 months bank statements or paystubs.",
    uploadedFiles: "Uploaded Files",
    verified: "Verified",

    // Step 4: Review
    appReview: "Application Review",
    appReviewSub: "Verify all provided information before final transmission.",
    loanAmount: "Loan Amount",
    monthlyIncome: "Monthly Income",
    loanPurpose: "Loan Purpose",
    reviewWarning: "Please ensure the information above matches your official documentation. Inaccurate data may lead to automatic rejection by our system.",

    // Step 5: Finalize
    legalAgreements: "Legal Agreements",
    legalAgreementsSub: "Review our legal terms and electronically sign your application.",
    importantDisclosure: "Important Legal Disclosure",
    legal1: "1. By submitting this application, you authorize the Automated Loan Approval System to perform a hard credit inquiry which may affect your credit score.",
    legal2: "2. You certify that all information provided is true and accurate. Provision of false information is a criminal offense under financial regulations.",
    legal3: "3. Your data will be stored and processed in accordance with our Privacy Policy and GDPR/CCPA standards.",
    legal4: "4. This application does not guarantee approval. All loans are subject to final manual verification by our lending officers.",
    legal5: "5. Electronic Signature: By checking the box below, you provide a binding electronic signature equivalent to a physical signature.",
    acceptTerms: "I accept the Terms of Service & Privacy Policy",
    acceptTermsDesc: "I understand that this is a binding financial application and I certify the accuracy of all provided data.",

    // Success Screen
    appTransmitted: "Application Received",
    successMsg: "Your professional loan application has been successfully received and is now entering our multi-stage manual verification process. Our team will review your data and notify you once a decision is made.",
    trackingRef: "Tracking Reference",
    confirmationGen: "A confirmation record has been generated. You can track your real-time status using the reference number above.",
    returnPortal: "Return to Portal",
    statusApproved: "APPROVED",
    statusDenied: "APPLICATION DENIED",
    probConfidence: "Probability / Confidence:",

    // Buttons
    back: "Back",
    submitApp: "Submit Application",
    transmitting: "Transmitting...",
    nextSegment: "Next Segment",

    // Toasts
    errMandatoryDocs: "Please upload mandatory documents",
    uploadSuccess: "uploaded successfully",
    refCopied: "Reference ID copied to clipboard",
    uploadingDocs: "Uploading documents...",
    appSuccess: "Application submitted successfully!",
    sysError: "System Error: Failed to transmit application.",

    // Placeholders
    placeholderFullName: "John Alexander Doe",
    placeholderEmail: "john.doe@financial.com",
    placeholderPhone: "+15550000000",
    placeholderNationalId: "A-00000000",
    placeholderAge: "25",
    placeholderStreet: "123 Main St",
    placeholderApt: "Apt 4B",
    placeholderCity: "New York",
    placeholderState: "NY",
    placeholderZip: "10001",
    placeholderEmployer: "Global Tech Solutions LLC",
    placeholderJobTitle: "Principal Project Manager",
    placeholderYears: "5",
    placeholderIncome: "75000",
    placeholderExpenses: "1500",
    placeholderCreditScore: "720",
    placeholderLoanAmount: "25000",

    // Validation
    valFullName: "Full name must be at least 3 characters",
    valEmail: "Invalid email address",
    valPhone: "Invalid phone number format",
    valAgeMin: "You must be at least 18 years old",
    valAgeMax: "Invalid age",
    valNationalId: "National ID must be at least 8 characters",
    valStreet: "Street address is required",
    valCity: "City is required",
    valState: "State is required",
    valZip: "Valid ZIP code is required",
    valIncome: "Minimum monthly income must be $500",
    valExpenses: "Invalid expenses",
    valCreditMin: "Min score is 300",
    valCreditMax: "Max score is 850",
    valEmployer: "Employer name is required",
    valJobTitle: "Job title is required",
    valYears: "Invalid years",
    valLoanAmount: "Minimum loan amount is $1,000",
    valTerms: "You must agree to the terms to proceed"
  },
  ar: {
    // Nav
    applyNow: "قدم الآن",
    staffPortal: "بوابة الموظفين",
    trustBank: "نظام الموافقة الآلي على القروض",

    // Steps
    stepPersonal: "شخصي",
    stepEmployment: "التوظيف",
    stepFinancials: "المالية",
    stepDocuments: "المستندات",
    stepReview: "مراجعة",
    stepFinalize: "الإنهاء",

    // Header
    loanApplication: "طلب القرض",

    // Step 0: Personal
    personalInfo: "المعلومات الشخصية",
    personalInfoSub: "تفاصيل الهوية الرسمية للتحقق من الائتمان.",
    fullName: "الاسم القانوني الكامل",
    emailAddress: "عنوان البريد الإلكتروني",
    phoneNumber: "رقم الهاتف",
    nationalId: "الرقم القومي / رقم جواز السفر",
    age: "العمر",
    maritalStatus: "الحالة الاجتماعية",
    permAddress: "عنوان السكن الدائم",
    streetAddress: "عنوان الشارع",
    apartment: "شقة / جناح (اختياري)",
    city: "المدينة",
    stateProv: "الولاية / المحافظة",
    zipCode: "الرمز البريدي",
    
    // Marital Status Options
    single: "أعزب / عزباء",
    married: "متزوج / متزوجة",
    divorced: "مطلق / مطلقة",
    widowed: "أرمل / أرملة",

    // Step 1: Employment
    profBackground: "الخلفية المهنية",
    profBackgroundSub: "تحقق من حالة توظيفك الحالية واستقرارك.",
    currentEmployer: "جهة العمل",
    currentJobTitle: "المسمى الوظيفي الحالي",
    employmentType: "نوع التوظيف",
    yearsAtJob: "سنوات في المنصب الحالي",
    employmentWarning: "قد يتضمن التحقق من التوظيف الاتصال بقسم الموارد البشرية لديك. يرجى التأكد من دقة المعلومات المقدمة.",

    // Employment Options
    salaried: "موظف براتب",
    selfEmployed: "عمل حر",
    freelancer: "مستقل",
    businessOwner: "صاحب عمل",
    government: "قطاع حكومي",

    // Step 2: Financials
    financialDetails: "التفاصيل المالية والقرض",
    financialDetailsSub: "تقييم مالي مفصل لتحديد الحد الائتماني.",
    grossIncome: "الدخل السنوي الإجمالي ($)",
    monthlyExpenses: "النفقات الثابتة الشهرية ($)",
    creditScore: "درجة الائتمان المقدرة",
    residentialStatus: "حالة السكن",
    loanAmountReq: "مبلغ القرض المطلوب ($)",
    repaymentTerm: "مدة السداد",
    primaryPurpose: "الغرض الأساسي من القرض",
    prevDefaults: "هل يوجد تاريخ للتعثر المالي؟",
    yes: "نعم",
    no: "لا",

    // Residential Status Options
    ownedNoMortgage: "مملوك (بدون رهن)",
    ownedMortgaged: "مملوك (برهن)",
    rented: "مستأجر",
    withFamily: "مع العائلة",

    // Repayment Term Options
    months12: "12 شهرًا",
    months24: "24 شهرًا",
    months36: "36 شهرًا",
    months48: "48 شهرًا",
    months60: "60 شهرًا",
    months72: "72 شهرًا",
    months84: "84 شهرًا",

    // Purpose Options
    debtConsolidation: "توحيد الديون",
    homeImprovement: "تحسين المنزل",
    medicalExpenses: "نفقات طبية",
    educationTuition: "تعليم / رسوم دراسية",
    businessInvestment: "استثمار تجاري",
    majorPurchase: "عملية شراء كبرى",

    // Step 3: Documents
    supportDocs: "المستندات الداعمة",
    supportDocsSub: "قم بتحميل المستندات الإلزامية للتحقق من الهوية والدخل.",
    idDoc: "وثيقة الهوية",
    idDocDesc: "بطاقة الهوية الوطنية (أمام وخلف) أو صفحة بيانات جواز السفر.",
    proofOfIncome: "إثبات الدخل",
    proofOfIncomeDesc: "كشوف حساب بنكي أو قسائم راتب لآخر 3 أشهر.",
    uploadedFiles: "الملفات المحملة",
    verified: "تم التحقق",

    // Step 4: Review
    appReview: "مراجعة الطلب",
    appReviewSub: "تحقق من جميع المعلومات المقدمة قبل الإرسال النهائي.",
    loanAmount: "مبلغ القرض",
    monthlyIncome: "الدخل الشهري",
    loanPurpose: "غرض القرض",
    reviewWarning: "يرجى التأكد من أن المعلومات المذكورة أعلاه تتطابق مع وثائقك الرسمية. قد تؤدي البيانات غير الدقيقة إلى الرفض التلقائي من قبل نظامنا.",

    // Step 5: Finalize
    legalAgreements: "الاتفاقيات القانونية",
    legalAgreementsSub: "راجع شروطنا القانونية وقم بتوقيع طلبك إلكترونيًا.",
    importantDisclosure: "إفصاح قانوني مهم",
    legal1: "1. من خلال تقديم هذا الطلب، فإنك تفوض نظام الموافقة الآلي على القروض بإجراء استعلام ائتماني قوي قد يؤثر على درجة الائتمان الخاصة بك.",
    legal2: "2. أنت تقر بأن جميع المعلومات المقدمة صحيحة ودقيقة. تقديم معلومات كاذبة يعتبر جريمة جنائية بموجب اللوائح المالية.",
    legal3: "3. سيتم تخزين بياناتك ومعالجتها وفقًا لسياسة الخصوصية الخاصة بنا ومعايير GDPR/CCPA.",
    legal4: "4. هذا الطلب لا يضمن الموافقة. تخضع جميع القروض للتحقق اليدوي النهائي من قبل مسؤولي الإقراض لدينا.",
    legal5: "5. التوقيع الإلكتروني: من خلال تحديد المربع أدناه، فإنك تقدم توقيعًا إلكترونيًا ملزمًا يعادل التوقيع الفعلي.",
    acceptTerms: "أوافق على شروط الخدمة وسياسة الخصوصية",
    acceptTermsDesc: "أدرك أن هذا طلب مالي ملزم وأقر بدقة جميع البيانات المقدمة.",

    // Success Screen
    appTransmitted: "تم استلام الطلب بنجاح",
    successMsg: "لقد تم استلام طلب القرض الاحترافي الخاص بك بنجاح وهو الآن قيد عملية التحقق اليدوي متعددة المراحل. سيقوم فريقنا بمراجعة بياناتك وإخطارك بمجرد اتخاذ القرار.",
    trackingRef: "الرقم المرجعي للتتبع",
    confirmationGen: "تم إنشاء سجل تأكيد. يمكنك تتبع حالتك في الوقت الفعلي باستخدام الرقم المرجعي أعلاه.",
    returnPortal: "العودة إلى البوابة",
    statusApproved: "تمت الموافقة",
    statusDenied: "تم رفض الطلب",
    probConfidence: "نسبة الثقة / الاحتمالية:",

    // Buttons
    back: "رجوع",
    submitApp: "إرسال الطلب",
    transmitting: "جاري الإرسال...",
    nextSegment: "الجزء التالي",

    // Toasts
    errMandatoryDocs: "يرجى تحميل المستندات الإلزامية",
    uploadSuccess: "تم التحميل بنجاح",
    refCopied: "تم نسخ الرقم المرجعي إلى الحافظة",
    uploadingDocs: "جاري تحميل المستندات...",
    appSuccess: "تم تقديم الطلب بنجاح!",
    sysError: "خطأ في النظام: فشل إرسال الطلب.",

    // Placeholders
    placeholderFullName: "أحمد محمد عبد الله",
    placeholderEmail: "ahmed.mohamed@example.com",
    placeholderPhone: "+201000000000",
    placeholderNationalId: "29001010101010",
    placeholderAge: "25",
    placeholderStreet: "123 شارع التحرير",
    placeholderApt: "شقة 4ب",
    placeholderCity: "القاهرة",
    placeholderState: "القاهرة",
    placeholderZip: "11511",
    placeholderEmployer: "الشركة العالمية للحلول التقنية",
    placeholderJobTitle: "مدير مشروع رئيسي",
    placeholderYears: "5",
    placeholderIncome: "75000",
    placeholderExpenses: "1500",
    placeholderCreditScore: "720",
    placeholderLoanAmount: "25000",

    // Validation
    valFullName: "يجب أن يكون الاسم الكامل 3 أحرف على الأقل",
    valEmail: "عنوان البريد الإلكتروني غير صالح",
    valPhone: "تنسيق رقم الهاتف غير صالح",
    valAgeMin: "يجب أن يكون عمرك 18 عامًا على الأقل",
    valAgeMax: "عمر غير صالح",
    valNationalId: "يجب أن يكون الرقم القومي 8 أحرف على الأقل",
    valStreet: "عنوان الشارع مطلوب",
    valCity: "المدينة مطلوبة",
    valState: "الولاية مطلوبة",
    valZip: "رمز بريدي صالح مطلوب",
    valIncome: "الحد الأدنى للدخل الشهري يجب أن يكون 500 دولار",
    valExpenses: "مصروفات غير صالحة",
    valCreditMin: "الحد الأدنى للدرجة هو 300",
    valCreditMax: "الحد الأقصى للدرجة هو 850",
    valEmployer: "اسم جهة العمل مطلوب",
    valJobTitle: "المسمى الوظيفي مطلوب",
    valYears: "سنوات غير صالحة",
    valLoanAmount: "الحد الأدنى لمبلغ القرض هو 1,000 دولار",
    valTerms: "يجب الموافقة على الشروط للمتابعة"
  }
};

type TranslationKey = keyof typeof translations['en'];

interface LanguageContextType {
  language: Language;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>('en');

  useEffect(() => {
    const savedLang = localStorage.getItem('language') as Language;
    if (savedLang && (savedLang === 'en' || savedLang === 'ar')) {
      setLanguage(savedLang);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    localStorage.setItem('language', language);
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'ar' : 'en');
  };

  const t = (key: TranslationKey) => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
