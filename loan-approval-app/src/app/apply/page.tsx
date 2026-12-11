"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { 
  CheckCircle2, User, Landmark, Wallet, Send, Loader2, 
  Briefcase, FileText, ShieldCheck, Upload, AlertCircle, Info,
  ChevronRight, ChevronLeft, Copy, Check, X
} from "lucide-react";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

const getLoanSchema = (t: any) => z.object({
  fullName: z.string().min(3, t("valFullName")),
  email: z.string().email(t("valEmail")),
  phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, t("valPhone")),
  age: z.coerce.number().min(18, t("valAgeMin")).max(100, t("valAgeMax")),
  nationalId: z.string().min(8, t("valNationalId")),
  streetAddress: z.string().min(5, t("valStreet")),
  apartment: z.string().optional(),
  city: z.string().min(2, t("valCity")),
  state: z.string().min(2, t("valState")),
  zipCode: z.string().min(5, t("valZip")),
  maritalStatus: z.string(),
  income: z.coerce.number().min(500, t("valIncome")),
  monthlyExpenses: z.coerce.number().min(0, t("valExpenses")),
  employment: z.string(),
  creditScore: z.coerce.number().min(300, t("valCreditMin")).max(850, t("valCreditMax")),
  housingStatus: z.string(),
  employerName: z.string().min(2, t("valEmployer")),
  jobTitle: z.string().min(2, t("valJobTitle")),
  yearsAtJob: z.coerce.number().min(0, t("valYears")),
  loanAmount: z.coerce.number().min(1000, t("valLoanAmount")),
  loanPurpose: z.string(),
  loanTerm: z.string(),
  prevDefaults: z.string(),
  agreedToTerms: z.boolean().refine(val => val === true, {
    message: t("valTerms")
  }),
});

type LoanFormData = z.infer<ReturnType<typeof getLoanSchema>>;

export default function ApplyPage() {
  const { t, language } = useLanguage();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [generatedRefId, setGeneratedRefId] = useState("");
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'info'} | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<{file: File, category: string}[]>([]);
  const [appStatus, setAppStatus] = useState<{approved: boolean, probability: number} | null>(null);
  
  const STEPS = [
    { title: t("stepPersonal"), icon: User },
    { title: t("stepEmployment"), icon: Briefcase },
    { title: t("stepFinancials"), icon: Wallet },
    { title: t("stepDocuments"), icon: Upload },
    { title: t("stepReview"), icon: FileText },
    { title: t("stepFinalize"), icon: ShieldCheck },
  ];

  const {
    register,
    handleSubmit,
    trigger,
    setValue,
    formState: { errors, isValid },
    watch,
  } = useForm<LoanFormData>({
    resolver: zodResolver(getLoanSchema(t)) as any,
    mode: "onChange",
    defaultValues: {
      fullName: "John Alexander Doe",
      email: "john.doe@financial.com",
      phone: "+15550000000",
      nationalId: "A-00000000",
      age: 30,
      streetAddress: "123 Main St",
      city: "New York",
      state: "NY",
      zipCode: "10001",
      maritalStatus: t("single"),
      employment: t("salaried"),
      employerName: "Global Tech Solutions LLC",
      jobTitle: "Senior Developer",
      yearsAtJob: 5,
      income: 85000,
      monthlyExpenses: 2000,
      creditScore: 690,
      housingStatus: t("rented"),
      loanAmount: 25000,
      loanPurpose: t("debtConsolidation"),
      loanTerm: t("months36"),
      prevDefaults: t("no"),
      agreedToTerms: false,
    }
  });

  const formData = watch();

  useEffect(() => {
    let score = 500;
    
    const income = Number(formData.income) || 0;
    const expenses = Number(formData.monthlyExpenses) || 0;
    if (income > 0) {
      const dti = expenses / income;
      if (dti < 0.2) score += 100;
      else if (dti < 0.3) score += 70;
      else if (dti < 0.4) score += 40;
      else if (dti > 0.5) score -= 50;
    }

    const years = Number(formData.yearsAtJob) || 0;
    if (years >= 10) score += 80;
    else if (years >= 5) score += 50;
    else if (years >= 2) score += 20;

    const age = Number(formData.age) || 0;
    if (age >= 40) score += 50;
    else if (age >= 30) score += 30;
    else if (age >= 18) score += 10;

    const housing = formData.housingStatus;
    if (housing === t("ownedNoMortgage")) score += 70;
    else if (housing === t("ownedMortgaged")) score += 40;
    else if (housing === t("rented")) score += 10;
    else if (housing === t("withFamily")) score -= 10;

    let rawScore = Math.min(Math.max(Math.round(score), 300), 850);
    
    if (formData.creditScore !== rawScore) {
      setValue("creditScore", rawScore, { shouldValidate: true });
    }
  }, [formData.income, formData.monthlyExpenses, formData.yearsAtJob, formData.housingStatus, formData.age, formData.creditScore, setValue, t]);

  const nextStep = async () => {
    const fieldsByStep: (keyof LoanFormData)[][] = [
      ["fullName", "email", "phone", "nationalId", "age", "maritalStatus", "streetAddress", "apartment", "city", "state", "zipCode"],
      ["employerName", "jobTitle", "employment", "yearsAtJob"],
      ["income", "monthlyExpenses", "creditScore", "housingStatus", "loanAmount", "loanTerm", "loanPurpose", "prevDefaults"],
      [], // Document step
      [], // Review step
      ["agreedToTerms"],
    ];

    const fieldsToValidate = fieldsByStep[currentStep];
    let isStepValid = true;
    
    if (fieldsToValidate.length > 0) {
      isStepValid = await trigger(fieldsToValidate);
    } else if (currentStep === 3) {
      if (selectedFiles.length < 2) {
        showToast(t("errMandatoryDocs"), "error");
        isStepValid = false;
      }
    }

    if (isStepValid) {
      setCurrentStep((prev) => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 0));

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, category: string) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(f => ({ file: f, category }));
      setSelectedFiles(prev => [...prev, ...newFiles]);
      showToast(`${category} ${t("uploadSuccess")}`, 'success');
    }
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    showToast(t("refCopied"), "success");
    setTimeout(() => setIsCopied(false), 2000);
  };

  const uploadFiles = async (refId: string) => {
    try {
      const uploadPromises = selectedFiles.map(async ({ file, category }) => {
        const fileRef = ref(storage, `applications/${refId}/${category}_${Date.now()}_${file.name}`);
        const uploadTask = uploadBytes(fileRef, file);
        const timeoutPromise = new Promise<never>((_, reject) => 
          setTimeout(() => reject(new Error('Storage upload timeout')), 5000)
        );
        
        await Promise.race([uploadTask, timeoutPromise]);
        return await getDownloadURL(fileRef);
      });
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.warn("Upload failed (bucket may not exist). Using mock URLs.", error);
      return selectedFiles.map(f => `https://mock-storage.com/${refId}/${f.file.name}`);
    }
  };

  const onSubmit = async (data: LoanFormData) => {
    setIsSubmitting(true);
    try {
      const refId = `LN-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
      
      let fileUrls: string[] = [];
      if (selectedFiles.length > 0) {
        showToast(t("uploadingDocs"), "info");
        fileUrls = await uploadFiles(refId);
      }

      // Real ML Model Prediction via FastAPI Backend
      const loanTermNum = parseInt(data.loanTerm.match(/\d+/)?.[0] || "36", 10);
      
      const getEnglishMarital = (val: string) => {
        if (val === t("single")) return "Single";
        if (val === t("married")) return "Married";
        if (val === t("divorced")) return "Divorced";
        return "Widowed";
      };

      const getEnglishHousing = (val: string) => {
        if (val === t("ownedNoMortgage")) return "Owned (No Mortgage)";
        if (val === t("ownedMortgaged")) return "Owned (Mortgaged)";
        if (val === t("rented")) return "Rented";
        return "Living with Family";
      };

      const getEnglishDefaults = (val: string) => val === t("yes") ? "Yes" : "No";

      const getEnglishPurpose = (val: string) => {
        if (val === t("debtConsolidation")) return "Debt Consolidation";
        if (val === t("homeImprovement")) return "Home Improvement";
        if (val === t("medicalExpenses")) return "Medical Expenses";
        if (val === t("educationTuition")) return "Education/Tuition";
        if (val === t("businessInvestment")) return "Business Investment";
        return "Major Purchase";
      };

      let isApproved = false;
      let probability = 0.5;
      let riskScore = 0; // Keeping this for database backwards compatibility
      let fuzzyScore = 0.5;
      let fuzzyLabel = "Moderate Risk";
      let modelType = "XGBoost";

      try {
        const mlResponse = await fetch("http://localhost:8000/predict", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            income: Number(data.income),
            loanAmount: Number(data.loanAmount),
            loanTerm: loanTermNum,
            creditScore: Number(data.creditScore),
            yearsAtJob: Number(data.yearsAtJob),
            maritalStatus: getEnglishMarital(data.maritalStatus),
            housingStatus: getEnglishHousing(data.housingStatus),
            prevDefaults: getEnglishDefaults(data.prevDefaults),
            age: Number(data.age),
            loanPurpose: getEnglishPurpose(data.loanPurpose),
            monthlyExpenses: Number(data.monthlyExpenses)
          })
        });

        if (mlResponse.ok) {
          const mlResult = await mlResponse.json();
          isApproved = mlResult.approved;
          probability = mlResult.probability;
          fuzzyScore = typeof mlResult.fuzzy_score === "number" ? mlResult.fuzzy_score : 0.5;
          fuzzyLabel = mlResult.fuzzy_label || "Moderate Risk";
          modelType = mlResult.model_type || "XGBoost";
          riskScore = isApproved ? 3.0 : 1.0; // Mock score for DB backwards compatibility
        } else {
          console.warn("ML API Error, falling back to rule-based.");
          throw new Error("ML API Error");
        }
      } catch (err) {
        // Fallback rule-based logic if Python backend is offline
        const income = Number(data.income);
        const loanAmnt = Number(data.loanAmount);
        const creditScore = Number(data.creditScore);
        const normalizedCredit = creditScore > 100 ? (creditScore - 300) / 550 : creditScore / 100;
        
        riskScore = (income / (loanAmnt / (loanTermNum / 12))) + (normalizedCredit * 2.5);
        if (data.maritalStatus === t("married")) riskScore += 0.2;
        if (data.housingStatus === t("ownedNoMortgage") || data.housingStatus === t("ownedMortgaged")) riskScore += 0.3;
        if (data.prevDefaults === t("yes")) riskScore -= 1.5;
        
        isApproved = riskScore > 2.5;
        probability = Math.min(Math.max(riskScore / 3.0, 0.1), 0.98);
        fuzzyScore = 1 - probability;
        fuzzyLabel = isApproved ? "Low Risk" : "High Risk";
        modelType = "Rule-Based Fallback";
      }

      await addDoc(collection(db, "applications"), {
        ...data,
        fileUrls,
        fileNames: selectedFiles.map(f => f.file.name),
        status: "pending",
        riskScore: riskScore,
        probability: probability,
        aiApproved: isApproved,
        fuzzyScore: fuzzyScore,
        fuzzyLabel: fuzzyLabel,
        modelType: modelType,
        referenceId: refId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setGeneratedRefId(refId);
      setAppStatus({ approved: isApproved, probability });
      setIsSuccess(true);
      showToast(t("appSuccess"), "success");
    } catch (error) {
      console.error("Error submitting application:", error);
      showToast(t("sysError"), "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-extrabold tracking-tight mb-2"
        >
          {t("loanApplication")}
        </motion.h1>
      </div>

      <div className="flex justify-between mb-16 relative px-4">
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/10 -translate-y-1/2 z-0" />
        {STEPS.map((step, i) => (
          <div key={i} className="relative z-10 flex flex-col items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 ${
              i < currentStep ? "bg-emerald-500 text-white" : 
              i === currentStep ? "bg-blue-600 text-white shadow-[0_0_30px_rgba(37,99,235,0.4)] scale-110" : 
              "bg-zinc-900 text-white/30 border border-white/5"
            }`}>
              {i < currentStep ? <CheckCircle2 size={24} /> : <step.icon size={20} />}
            </div>
            <span className={`text-[10px] uppercase tracking-[0.2em] font-black ${
              i <= currentStep ? "text-blue-500" : "text-white/20"
            }`}>{step.title}</span>
          </div>
        ))}
      </div>

      <div className="glass p-8 md:p-14 min-h-[600px] flex flex-col border-white/5 shadow-[0_40px_80px_rgba(0,0,0,0.5)] relative overflow-hidden">
        <div className={`absolute top-0 ${language === 'ar' ? 'right-0' : 'left-0'} h-1 bg-blue-600 transition-all duration-700`} style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }} />

        <AnimatePresence mode="wait">
          {!isSuccess ? (
            <motion.div key={currentStep} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="flex-1">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                {currentStep === 0 && (
                  <div className="space-y-8">
                    <SectionHeader icon={<User />} title={t("personalInfo")} subtitle={t("personalInfoSub")} color="blue" />
                    <div className="grid md:grid-cols-2 gap-8">
                      <InputField label={t("fullName")} {...register("fullName")} error={errors.fullName?.message} placeholder={t("placeholderFullName")} />
                      <InputField label={t("emailAddress")} type="email" {...register("email")} error={errors.email?.message} placeholder={t("placeholderEmail")} />
                      <InputField label={t("phoneNumber")} type="tel" {...register("phone")} error={errors.phone?.message} placeholder={t("placeholderPhone")} />
                      <InputField label={t("nationalId")} {...register("nationalId")} error={errors.nationalId?.message} placeholder={t("placeholderNationalId")} />
                      <InputField label={t("age")} type="number" {...register("age")} error={errors.age?.message} placeholder={t("placeholderAge")} />
                      <SelectField label={t("maritalStatus")} {...register("maritalStatus")} options={[t("single"), t("married"), t("divorced"), t("widowed")]} />
                      <div className="md:col-span-2 space-y-4">
                        <label className="text-[10px] font-black text-white/40 uppercase tracking-widest block">{t("permAddress")}</label>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="md:col-span-2">
                            <InputField label={t("streetAddress")} {...register("streetAddress")} error={errors.streetAddress?.message} placeholder={t("placeholderStreet")} />
                          </div>
                          <InputField label={t("apartment")} {...register("apartment")} error={errors.apartment?.message} placeholder={t("placeholderApt")} />
                          <InputField label={t("city")} {...register("city")} error={errors.city?.message} placeholder={t("placeholderCity")} />
                          <InputField label={t("stateProv")} {...register("state")} error={errors.state?.message} placeholder={t("placeholderState")} />
                          <InputField label={t("zipCode")} {...register("zipCode")} error={errors.zipCode?.message} placeholder={t("placeholderZip")} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 1 && (
                  <div className="space-y-8">
                    <SectionHeader icon={<Briefcase />} title={t("profBackground")} subtitle={t("profBackgroundSub")} color="amber" />
                    <div className="grid md:grid-cols-2 gap-8">
                      <InputField label={t("currentEmployer")} {...register("employerName")} error={errors.employerName?.message} placeholder={t("placeholderEmployer")} />
                      <InputField label={t("currentJobTitle")} {...register("jobTitle")} error={errors.jobTitle?.message} placeholder={t("placeholderJobTitle")} />
                      <SelectField label={t("employmentType")} {...register("employment")} options={[t("salaried"), t("selfEmployed"), t("freelancer"), t("businessOwner"), t("government")]} />
                      <InputField label={t("yearsAtJob")} type="number" {...register("yearsAtJob")} error={errors.yearsAtJob?.message} placeholder={t("placeholderYears")} />
                    </div>
                    <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex gap-3">
                      <Info size={18} className="text-blue-500 shrink-0" />
                      <p className="text-xs text-white/40 leading-relaxed italic">{t("employmentWarning")}</p>
                    </div>
                  </div>
                )}

                {currentStep === 2 && (
                  <div className="space-y-8">
                    <SectionHeader icon={<Landmark />} title={t("financialDetails")} subtitle={t("financialDetailsSub")} color="rose" />
                    <div className="grid md:grid-cols-2 gap-8">
                      <InputField label={t("grossIncome")} type="number" {...register("income")} error={errors.income?.message} placeholder={t("placeholderIncome")} />
                      <InputField label={t("monthlyExpenses")} type="number" {...register("monthlyExpenses")} error={errors.monthlyExpenses?.message} placeholder={t("placeholderExpenses")} />
                      <div className="md:col-span-2">
                        <SelectField label={t("residentialStatus")} {...register("housingStatus")} options={[t("ownedNoMortgage"), t("ownedMortgaged"), t("rented"), t("withFamily")]} />
                      </div>
                      <div className="md:col-span-2 h-[1px] bg-white/5 my-2" />
                      <InputField label={t("loanAmountReq")} type="number" {...register("loanAmount")} error={errors.loanAmount?.message} placeholder={t("placeholderLoanAmount")} />
                      <SelectField label={t("repaymentTerm")} {...register("loanTerm")} options={[t("months12"), t("months24"), t("months36"), t("months48"), t("months60"), t("months72"), t("months84")]} />
                      <div className="md:col-span-2">
                        <SelectField label={t("primaryPurpose")} {...register("loanPurpose")} options={[t("debtConsolidation"), t("homeImprovement"), t("medicalExpenses"), t("educationTuition"), t("businessInvestment"), t("majorPurchase")]} />
                      </div>
                      <div className="md:col-span-2">
                        <SelectField label={t("prevDefaults")} {...register("prevDefaults")} options={[t("no"), t("yes")]} />
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 3 && (
                  <div className="space-y-8">
                    <SectionHeader icon={<Upload />} title={t("supportDocs")} subtitle={t("supportDocsSub")} color="emerald" />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <UploadCard title={t("idDoc")} desc={t("idDocDesc")} onFile={(e: any) => handleFileUpload(e, "Identity")} />
                      <UploadCard title={t("proofOfIncome")} desc={t("proofOfIncomeDesc")} onFile={(e: any) => handleFileUpload(e, "Income")} />
                    </div>

                    {selectedFiles.length > 0 && (
                      <div className="space-y-3">
                        <h3 className="text-xs font-black text-white/40 uppercase tracking-widest">{t("uploadedFiles")} ({selectedFiles.length})</h3>
                        <div className="grid gap-2">
                          {selectedFiles.map((f, i) => (
                            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} key={i} className="px-4 py-3 bg-white/5 border border-white/5 rounded-xl flex items-center justify-between text-sm">
                              <div className="flex items-center gap-3">
                                <FileText size={16} className="text-blue-500" />
                                <div className="flex flex-col">
                                  <span className="font-medium">{f.file.name}</span>
                                  <span className="text-[10px] text-white/20 uppercase font-bold">{f.category}</span>
                                </div>
                              </div>
                              <span className="text-[10px] uppercase font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-md">{t("verified")}</span>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {currentStep === 4 && (
                  <div className="space-y-8">
                    <SectionHeader icon={<FileText />} title={t("appReview")} subtitle={t("appReviewSub")} color="blue" />
                    <div className="grid md:grid-cols-2 gap-x-12 gap-y-6">
                      <ReviewItem label={t("fullName")} value={formData.fullName} />
                      <ReviewItem label={t("emailAddress")} value={formData.email} />
                      <ReviewItem label={t("phoneNumber")} value={formData.phone} />
                      <ReviewItem label={t("loanAmount")} value={`$${Number(formData.loanAmount || 0).toLocaleString()}`} />
                      <ReviewItem label={t("currentEmployer")} value={formData.employerName} />
                      <ReviewItem label={t("monthlyIncome")} value={`$${Number(formData.income || 0).toLocaleString()}`} />
                      <ReviewItem label={t("creditScore")} value={formData.creditScore} />
                      <ReviewItem label={t("repaymentTerm")} value={formData.loanTerm} />
                      <ReviewItem label={t("loanPurpose")} value={formData.loanPurpose} />
                      <div className="md:col-span-2 p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                        <p className="text-xs text-blue-400/80 font-medium leading-relaxed italic">
                          {t("reviewWarning")}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {currentStep === 5 && (
                  <div className="space-y-8">
                    <SectionHeader icon={<ShieldCheck />} title={t("legalAgreements")} subtitle={t("legalAgreementsSub")} color="blue" />

                    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 h-[250px] overflow-y-auto text-xs text-white/40 space-y-4 font-medium leading-relaxed custom-scrollbar">
                      <p className="text-white/80 font-bold uppercase underline">{t("importantDisclosure")}</p>
                      <p>{t("legal1")}</p>
                      <p>{t("legal2")}</p>
                      <p>{t("legal3")}</p>
                      <p>{t("legal4")}</p>
                      <p>{t("legal5")}</p>
                    </div>

                    <label className={`flex items-start gap-4 cursor-pointer group p-6 rounded-2xl border transition-all ${errors.agreedToTerms ? 'border-red-500/30 bg-red-500/5' : 'bg-white/[0.02] border-white/5 hover:border-blue-500/30'}`}>
                      <input 
                        type="checkbox" 
                        {...register("agreedToTerms")}
                        className={`w-5 h-5 rounded border-white/10 bg-white/5 checked:bg-blue-600 transition-all mt-1 ${language === 'ar' ? 'ml-4' : 'mr-4'}`} 
                      />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-white/80 group-hover:text-white transition-colors">{t("acceptTerms")}</p>
                        <p className="text-xs text-white/40">{t("acceptTermsDesc")}</p>
                        {errors.agreedToTerms && <p className="text-[10px] text-red-500 font-bold uppercase mt-2">{errors.agreedToTerms.message as string}</p>}
                      </div>
                    </label>
                  </div>
                )}
              </form>
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <div className="w-24 h-24 rounded-full flex items-center justify-center mb-8 bg-blue-500/20 text-blue-500 shadow-[0_0_50px_rgba(37,99,235,0.2)]">
                <CheckCircle2 size={56} />
              </div>
              <h2 className="text-4xl font-black mb-6 tracking-tight uppercase text-blue-500">
                {t("appTransmitted")}
              </h2>
              <p className="text-white/60 max-w-lg mb-8 text-lg">
                {t("successMsg")}
              </p>
              <div className="bg-white/5 px-8 py-5 rounded-2xl border border-white/5 mb-10 flex flex-col items-center gap-1 group relative">
                <span className="text-[10px] uppercase font-black text-white/20 tracking-[0.3em]">{t("trackingRef")}</span>
                <div className="flex items-center gap-4">
                  <span className="text-3xl font-mono font-black text-blue-500 tracking-tighter">{generatedRefId}</span>
                  <button 
                    onClick={() => copyToClipboard(generatedRefId)}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all text-white/40 hover:text-white"
                  >
                    {isCopied ? <Check size={18} className="text-emerald-500" /> : <Copy size={18} />}
                  </button>
                </div>
              </div>
              <p className="text-xs text-white/30 max-w-md mb-12">
                {t("confirmationGen")}
              </p>
              <Link href="/" className="px-10 py-4 bg-blue-600 hover:bg-blue-500 rounded-2xl transition-all font-black text-xs uppercase tracking-widest text-white shadow-xl">
                {t("returnPortal")}
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        {!isSuccess && (
          <div className="flex justify-between mt-12 pt-10 border-t border-white/5">
            <button 
              type="button"
              onClick={prevStep} 
              disabled={currentStep === 0} 
              className={`flex items-center gap-2 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
                currentStep === 0 ? "opacity-0 pointer-events-none" : "bg-white/5 hover:bg-white/10 border border-white/10"
              }`}
            >
              {language === 'ar' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />} {t("back")}
            </button>
            
            {currentStep === 5 ? (
              <button 
                type="button"
                onClick={handleSubmit(onSubmit)} 
                disabled={isSubmitting || !isValid} 
                className="px-10 py-4 bg-emerald-600 hover:bg-emerald-500 rounded-2xl font-black text-xs uppercase tracking-widest text-white transition-all shadow-[0_20px_40px_rgba(16,185,129,0.3)] flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                {isSubmitting ? t("transmitting") : t("submitApp")}
              </button>
            ) : (
              <button 
                type="button"
                onClick={nextStep} 
                className={`flex items-center gap-2 px-10 py-4 bg-white/5 hover:bg-white/10 rounded-2xl font-black text-xs uppercase tracking-widest border border-white/10 transition-all text-blue-500 hover:text-blue-400 ${language === 'ar' ? 'flex-row-reverse' : ''}`}
              >
                {t("nextSegment")} {language === 'ar' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>
            )}
          </div>
        )}
      </div>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

function SectionHeader({ icon, title, subtitle, color }: any) {
  const colorMap: any = {
    blue: "bg-blue-500/10 text-blue-500",
    amber: "bg-amber-500/10 text-amber-500",
    rose: "bg-rose-500/10 text-rose-500",
    emerald: "bg-emerald-500/10 text-emerald-500",
  };

  return (
    <div className="flex items-center gap-4 border-b border-white/5 pb-4">
      <div className={`p-3 rounded-xl ${colorMap[color]}`}>{icon}</div>
      <div>
        <h2 className="text-2xl font-bold text-white">{title}</h2>
        <p className="text-sm text-white/40 font-medium">{subtitle}</p>
      </div>
    </div>
  );
}

const InputField = ({ label, error, ...props }: any) => {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">{label}</label>
      <input 
        {...props} 
        suppressHydrationWarning
        className={`w-full bg-white/[0.03] border ${error ? 'border-red-500/50' : 'border-white/10'} rounded-2xl px-6 py-4 focus:outline-none focus:border-blue-500 transition-all text-sm font-medium`} 
      />
      {error && <p className="text-[10px] text-red-500 font-bold uppercase">{error}</p>}
    </div>
  );
};

const SelectField = ({ label, options, error, ...props }: any) => {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black text-white/40 uppercase tracking-widest">{label}</label>
      <select 
        {...props} 
        className={`w-full bg-white/[0.03] border ${error ? 'border-red-500/50' : 'border-white/10'} rounded-2xl px-6 py-4 focus:outline-none focus:border-blue-500 transition-all text-sm font-medium`}
      >
        {options.map((opt: string) => (
          <option key={opt} value={opt} className="bg-[#121212]">{opt}</option>
        ))}
      </select>
      {error && <p className="text-[10px] text-red-500 font-bold uppercase">{error}</p>}
    </div>
  );
};

function UploadCard({ title, desc, onFile }: any) {
  return (
    <label className="flex flex-col items-center justify-center p-8 bg-white/[0.02] border-2 border-dashed border-white/5 rounded-3xl hover:border-blue-500/40 hover:bg-white/[0.04] transition-all cursor-pointer group">
      <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
        <Upload size={24} className="text-white/40 group-hover:text-blue-500" />
      </div>
      <h3 className="text-sm font-bold mb-1">{title}</h3>
      <p className="text-[10px] text-white/20 text-center max-w-[180px] font-medium">{desc}</p>
      <input type="file" multiple className="hidden" onChange={onFile} />
    </label>
  );
}

function ReviewItem({ label, value }: { label: string, value: any }) {
  return (
    <div className="space-y-1">
      <span className="text-[10px] uppercase font-black text-white/20 tracking-widest">{label}</span>
      <p className="text-sm font-bold text-white/90">{value || "—"}</p>
    </div>
  );
}

function Toast({ toast, onClose }: { toast: any, onClose: () => void }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div 
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="fixed bottom-8 right-8 z-[100]"
        >
          <div className={`flex items-center gap-4 px-6 py-4 glass border-white/10 shadow-2xl min-w-[300px] ${
            toast.type === 'success' ? 'border-emerald-500/20' : 
            toast.type === 'error' ? 'border-red-500/20' : 'border-blue-500/20'
          }`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              toast.type === 'success' ? 'bg-emerald-500/20 text-emerald-500' : 
              toast.type === 'error' ? 'bg-red-500/20 text-red-500' : 'bg-blue-500/20 text-blue-500'
            }`}>
              {toast.type === 'success' ? <Check size={18} /> : 
               toast.type === 'error' ? <AlertCircle size={18} /> : <Info size={18} />}
            </div>
            <p className="text-xs font-bold text-white flex-1">{toast.message}</p>
            <button type="button" onClick={onClose} className="text-white/20 hover:text-white transition-colors">
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
