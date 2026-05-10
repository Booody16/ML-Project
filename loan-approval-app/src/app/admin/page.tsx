"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { db } from "@/lib/firebase";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { CheckCircle2, XCircle, Clock, Trash2, ShieldAlert, BarChart, Users, DollarSign, Eye, X, Briefcase, User, MapPin, Phone } from "lucide-react";
import { format } from "date-fns";

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<any>(null);

  useEffect(() => {
    if (!isAuthenticated) return;

    const q = query(collection(db, "applications"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApplications(apps);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isAuthenticated]);

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, "applications", id), { status });
      if (selectedApp?.id === id) {
        setSelectedApp({ ...selectedApp, status });
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this application?")) {
      try {
        await deleteDoc(doc(db, "applications", id));
        if (selectedApp?.id === id) setSelectedApp(null);
      } catch (error) {
        console.error("Error deleting application:", error);
      }
    }
  };

  const generateTestData = async () => {
    try {
      const names = ["John Doe", "Alice Smith", "Bob Wilson", "Emma Brown", "Youssef Ali", "Leila Hassan", "Chris Evans", "Maria Garcia", "David Chen", "Sarah Miller"];
      const cities = ["New York", "Los Angeles", "Chicago", "Houston", "Miami"];
      const states = ["NY", "CA", "IL", "TX", "FL"];
      const purposes = ["Debt Consolidation", "Home Improvement", "Medical Expenses", "Business Investment", "Major Purchase"];
      
      const testApps = [];
      
      for (let i = 0; i < 15; i++) {
        const riskProfile = Math.random(); // Distribute between low, med, high risk
        
        let income, loanAmount, creditScore, prevDefaults, housingStatus, employment, status, probability;
        
        if (riskProfile > 0.6) {
          // Low Risk (Approved)
          income = Math.floor(Math.random() * (150000 - 80000) + 80000);
          loanAmount = Math.floor(Math.random() * (30000 - 5000) + 5000);
          creditScore = Math.floor(Math.random() * (850 - 720) + 720);
          prevDefaults = "No";
          housingStatus = "Owned (No Mortgage)";
          employment = "Salaried";
          status = "Approved";
          probability = Math.random() * (0.98 - 0.85) + 0.85; // 85% to 98%
        } else if (riskProfile > 0.3) {
          // Medium Risk
          income = Math.floor(Math.random() * (80000 - 45000) + 45000);
          loanAmount = Math.floor(Math.random() * (50000 - 20000) + 20000);
          creditScore = Math.floor(Math.random() * (719 - 600) + 600);
          prevDefaults = Math.random() > 0.8 ? "Yes" : "No";
          housingStatus = "Rented";
          employment = "Self-Employed";
          
          if (creditScore > 650 && prevDefaults === "No") {
            status = "Approved";
            probability = Math.random() * (0.84 - 0.55) + 0.55;
          } else {
            status = "Rejected";
            probability = Math.random() * (0.49 - 0.30) + 0.30;
          }
        } else {
          // High Risk (Rejected)
          income = Math.floor(Math.random() * (45000 - 20000) + 20000);
          loanAmount = Math.floor(Math.random() * (100000 - 50000) + 50000);
          creditScore = Math.floor(Math.random() * (599 - 300) + 300);
          prevDefaults = "Yes";
          housingStatus = "Living with Family";
          employment = "Freelance";
          status = "Rejected";
          probability = Math.random() * (0.29 - 0.05) + 0.05; // 5% to 29%
        }

        const name = names[Math.floor(Math.random() * names.length)];
        
        testApps.push({
          fullName: name,
          email: `${name.split(' ')[0].toLowerCase()}@example.com`,
          phone: `+1555${Math.floor(Math.random() * 9000000) + 1000000}`,
          nationalId: `A-${Math.floor(Math.random() * 90000000) + 10000000}`,
          age: Math.floor(Math.random() * (65 - 18) + 18),
          maritalStatus: Math.random() > 0.5 ? "Single" : "Married",
          streetAddress: `${Math.floor(Math.random() * 9999)} Main St`,
          city: cities[Math.floor(Math.random() * cities.length)],
          state: states[Math.floor(Math.random() * states.length)],
          zipCode: `${Math.floor(Math.random() * 90000) + 10000}`,
          housingStatus: housingStatus,
          monthlyExpenses: Math.floor(income * (Math.random() * 0.4 + 0.1) / 12),
          employment: employment,
          jobTitle: "General Employee",
          yearsAtJob: Math.floor(Math.random() * 15),
          loanTerm: ["12", "24", "36", "48", "60"][Math.floor(Math.random() * 5)],
          prevDefaults: prevDefaults,
          loanAmount: loanAmount,
          loanPurpose: purposes[Math.floor(Math.random() * purposes.length)],
          employerName: "Corp Inc",
          income: income,
          creditScore: creditScore,
          status: status,
          probability: probability,
          riskScore: probability * 10,
          referenceId: `LN-TS${Math.floor(Math.random() * 9999)}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      for (const app of testApps) {
        await addDoc(collection(db, "applications"), app);
      }
      alert("Test data successfully generated! (High, Medium, and Low Risk)");
    } catch (error) {
      console.error("Error generating test data:", error);
      alert("Failed to generate test data.");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass p-8 max-w-md w-full border-white/10 text-center">
          <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-500 mx-auto mb-6">
            <ShieldAlert size={32} />
          </div>
          <h1 className="text-2xl font-bold mb-2">Staff Authentication</h1>
          <p className="text-white/40 text-sm mb-8">Access restricted to authorized personnel only.</p>
          <input type="password" placeholder="Enter Staff PIN" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 mb-4 focus:outline-none focus:border-blue-500 text-center tracking-widest font-bold" />
          <button onClick={() => password === "admin123" ? setIsAuthenticated(true) : alert("Invalid PIN")} className="w-full py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold transition-all shadow-[0_10px_20px_rgba(37,99,235,0.3)]">Access Portal</button>
          <p className="mt-4 text-[10px] text-white/20 uppercase tracking-tighter italic text-center">Hint: admin123</p>
        </motion.div>
      </div>
    );
  }

  const stats = {
    total: applications.length,
    pending: applications.filter(a => a.status?.toLowerCase() === "pending").length,
    approved: applications.filter(a => a.status?.toLowerCase() === "approved").length,
    rejected: applications.filter(a => a.status?.toLowerCase() === "rejected").length,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex justify-between items-end mb-12">
        <div>
          <h1 className="text-4xl font-bold mb-2 tracking-tight">Staff <span className="text-blue-500">Verification</span> Portal</h1>
          <p className="text-white/40">Reviewing and managing loan applications with enhanced customer profiles.</p>
        </div>
        <button 
          onClick={generateTestData}
          className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl font-bold text-xs uppercase tracking-widest text-white/60 hover:text-white transition-all border border-white/10"
        >
          Seed Test Data
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
        {[
          { label: "Total Apps", value: stats.total, icon: Users, color: "blue", trend: "+12% this week" },
          { label: "Pending", value: stats.pending, icon: Clock, color: "amber", trend: "Requires Action" },
          { label: "Approved", value: stats.approved, icon: CheckCircle2, color: "emerald", trend: "High Conversion" },
          { label: "Rejected", value: stats.rejected, icon: XCircle, color: "rose", trend: "Risk Mitigated" },
        ].map((stat, i) => (
          <div key={i} className="glass p-6 border-white/5 relative overflow-hidden group">
            <div className={`absolute top-0 right-0 w-24 h-24 bg-${stat.color}-500/5 blur-2xl rounded-full -mr-12 -mt-12 transition-all group-hover:scale-150`} />
            <div className="flex justify-between items-start mb-4">
              <stat.icon className={`text-${stat.color}-500`} size={24} />
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded bg-${stat.color}-500/10 text-${stat.color}-400 uppercase`}>{stat.trend}</span>
            </div>
            <div className="text-3xl font-bold">{stat.value}</div>
            <div className="text-xs text-white/40 uppercase tracking-widest font-bold">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Applications Table */}
      <div className="glass overflow-hidden border-white/5 shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5 bg-white/[0.02]">
                <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase">Ref / Applicant</th>
                <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase">Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase">Verification</th>
                <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase">Risk Level</th>
                <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-white/40 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-white/40 italic">Loading applications...</td></tr>
              ) : applications.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-white/40 italic">No applications found.</td></tr>
              ) : (
                applications.map((app) => {
                  const displayScore = Number(app.creditScore) > 100 
                    ? Math.max(0, Math.round(((Number(app.creditScore) - 300) / 550) * 100)) 
                    : Number(app.creditScore);

                  return (
                  <tr key={app.id} className="border-b border-white/5 hover:bg-white/[0.01] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="text-[10px] font-mono text-blue-500 font-bold mb-1">{app.referenceId || "NO-REF"}</div>
                      <div className="font-bold">{app.fullName}</div>
                      <div className="text-[10px] text-white/40 uppercase tracking-tight">{app.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-mono text-white font-bold">${Number(app.loanAmount).toLocaleString()}</div>
                      <div className="text-[10px] text-white/40 uppercase">{app.loanPurpose}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium">{app.employerName || "N/A"}</div>
                      <div className="text-[10px] text-white/40 uppercase tracking-tighter">Income: ${Number(app.income).toLocaleString()}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[8px] font-black uppercase text-white/40">
                          <span>Risk Index</span>
                          <span>{displayScore}%</span>
                        </div>
                        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full ${displayScore > 75 ? 'bg-emerald-500' : displayScore > 50 ? 'bg-blue-500' : 'bg-rose-500'}`} style={{ width: `${Math.min(displayScore, 100)}%` }} />
                        </div>
                        <span className={`text-[9px] font-black uppercase tracking-widest ${displayScore > 75 ? 'text-emerald-500' : displayScore > 50 ? 'text-blue-500' : 'text-rose-500'}`}>
                          {displayScore > 75 ? 'Low Risk' : displayScore > 50 ? 'Medium Risk' : 'High Risk'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border ${
                        app.status?.toLowerCase() === "approved" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-500" :
                        app.status?.toLowerCase() === "rejected" ? "border-rose-500/20 bg-rose-500/10 text-rose-500" :
                        "border-amber-500/20 bg-amber-500/10 text-amber-500"
                      }`}>
                        {app.status || "PENDING"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button onClick={() => setSelectedApp(app)} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-blue-400 transition-all">
                          <Eye size={16} />
                        </button>
                        <button onClick={() => handleDelete(app.id)} className="p-2 bg-white/5 hover:bg-rose-500/20 rounded-lg text-white/20 hover:text-rose-500 transition-all">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedApp && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelectedApp(null)} className="absolute inset-0 bg-black/60 backdrop-blur-md" />
            <motion.div initial={{ opacity: 0, y: 50, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 50, scale: 0.95 }} className="relative glass w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border-white/10 shadow-[0_30px_60px_rgba(0,0,0,0.5)]">
              {/* Header */}
              <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center font-bold text-xl">{selectedApp.fullName.charAt(0)}</div>
                  <div>
                    <h2 className="text-2xl font-bold">{selectedApp.fullName}</h2>
                    <p className="text-xs text-white/40 uppercase tracking-widest">Application ID: {selectedApp.id}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedApp(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={24} /></button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-8 grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                {/* Section 1: Identity */}
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-blue-500 uppercase tracking-widest flex items-center gap-2"><User size={14}/> Identity & Demographics</h3>
                  <div className="space-y-4">
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Email</label><p className="text-sm">{selectedApp.email}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Phone</label><p className="text-sm">{selectedApp.phone || "N/A"}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">National ID</label><p className="text-sm font-mono">{selectedApp.nationalId || "N/A"}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Age</label><p className="text-sm">{selectedApp.age || "N/A"} Years</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Marital Status</label><p className="text-sm capitalize">{selectedApp.maritalStatus || "N/A"}</p></div>
                  </div>
                </div>

                {/* Section 2: Address & Housing */}
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2"><MapPin size={14}/> Contact & Housing</h3>
                  <div className="space-y-4">
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Street Address</label><p className="text-sm">{selectedApp.streetAddress || selectedApp.address || "N/A"}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">City / State / ZIP</label><p className="text-sm">{selectedApp.city || "N/A"}, {selectedApp.state || "N/A"} {selectedApp.zipCode || ""}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Housing Status</label><p className="text-sm capitalize">{selectedApp.housingStatus || "N/A"}</p></div>
                  </div>
                </div>

                {/* Section 3: Financials & Employment */}
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-emerald-500 uppercase tracking-widest flex items-center gap-2"><Briefcase size={14}/> Financial Profile</h3>
                  <div className="space-y-4">
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Annual Income</label><p className="text-sm font-bold text-emerald-400">${Number(selectedApp.income).toLocaleString()}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Monthly Expenses</label><p className="text-sm font-bold text-rose-400">${Number(selectedApp.monthlyExpenses || 0).toLocaleString()}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Employer</label><p className="text-sm">{selectedApp.employerName} ({selectedApp.employment})</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Job Title</label><p className="text-sm">{selectedApp.jobTitle} - {selectedApp.yearsAtJob} Years</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Credit Score</label><p className="text-sm font-bold">{Number(selectedApp.creditScore) > 100 ? Math.max(0, Math.round(((Number(selectedApp.creditScore) - 300) / 550) * 100)) : selectedApp.creditScore}%</p></div>
                  </div>
                </div>

                {/* Section 4: Loan Request */}
                <div className="space-y-6">
                  <h3 className="text-xs font-bold text-rose-500 uppercase tracking-widest flex items-center gap-2"><DollarSign size={14}/> Loan Details</h3>
                  <div className="space-y-4">
                    <div className="bg-rose-500/10 p-4 rounded-xl border border-rose-500/20">
                      <label className="text-[10px] text-rose-500/60 uppercase font-bold">Amount Requested</label>
                      <p className="text-2xl font-bold text-rose-500">${Number(selectedApp.loanAmount).toLocaleString()}</p>
                    </div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Purpose</label><p className="text-sm">{selectedApp.loanPurpose}</p></div>
                    <div><label className="text-[10px] text-white/20 uppercase font-bold">Term</label><p className="text-sm">{selectedApp.loanTerm} Months</p></div>
                    <div>
                      <label className="text-[10px] text-white/20 uppercase font-bold">Previous Defaults</label>
                      <p className={`text-sm font-bold ${selectedApp.prevDefaults === 'Yes' || selectedApp.prevDefaults === 'نعم' ? 'text-rose-500' : 'text-emerald-500'}`}>{selectedApp.prevDefaults || "No"}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-6 border-t border-white/10 bg-white/[0.02] flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white/40 uppercase">Current Status:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${
                    selectedApp.status === "approved" ? "bg-emerald-500/10 text-emerald-500" :
                    selectedApp.status === "rejected" ? "bg-rose-500/10 text-rose-500" :
                    "bg-amber-500/10 text-amber-500"
                  }`}>
                    {selectedApp.status}
                  </span>
                </div>
                <div className="flex gap-4">
                  {selectedApp.status === "pending" && (
                    <>
                      <button onClick={() => handleStatusUpdate(selectedApp.id, "rejected")} className="px-6 py-2 bg-rose-600/10 hover:bg-rose-600 text-rose-500 hover:text-white rounded-xl font-bold transition-all border border-rose-500/20">Reject Application</button>
                      <button onClick={() => handleStatusUpdate(selectedApp.id, "approved")} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold transition-all shadow-[0_10px_20px_rgba(16,185,129,0.3)]">Approve Loan</button>
                    </>
                  )}
                  {selectedApp.status !== "pending" && (
                    <button onClick={() => handleStatusUpdate(selectedApp.id, "pending")} className="px-6 py-2 bg-white/5 hover:bg-white/10 rounded-xl font-bold transition-all">Move to Pending</button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
