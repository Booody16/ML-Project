"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Info, Landmark, Percent, Calendar } from "lucide-react";

export default function LoanCalculator() {
  const [amount, setAmount] = useState(50000);
  const [months, setMonths] = useState(24);
  const [rate, setRate] = useState(5.5);
  const [monthlyPayment, setMonthlyPayment] = useState(0);
  const [totalRepayment, setTotalRepayment] = useState(0);

  useEffect(() => {
    const monthlyRate = rate / 100 / 12;
    const payment = (amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
    setMonthlyPayment(payment);
    setTotalRepayment(payment * months);
  }, [amount, months, rate]);

  return (
    <div id="calculator" className="w-full max-w-4xl mx-auto py-12 px-4">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold mb-4">Loan <span className="gradient-text">Estimator</span></h2>
        <p className="text-white/50">Configure your loan parameters to see estimated monthly repayments.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-start">
        <div className="glass p-8 space-y-8 border-white/10">
          {/* Amount Slider */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-white/70 flex items-center gap-2">
                <Landmark size={16} className="text-blue-500" />
                Loan Amount
              </label>
              <span className="text-xl font-bold text-blue-400">${amount.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min="1000"
              max="500000"
              step="1000"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <div className="flex justify-between text-[10px] text-white/30 uppercase tracking-widest font-bold">
              <span>$1,000</span>
              <span>$500,000</span>
            </div>
          </div>

          {/* Duration Slider */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-white/70 flex items-center gap-2">
                <Calendar size={16} className="text-rose-500" />
                Loan Term
              </label>
              <span className="text-xl font-bold text-rose-400">{months} Months</span>
            </div>
            <input
              type="range"
              min="6"
              max="120"
              step="6"
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-rose-500"
            />
            <div className="flex justify-between text-[10px] text-white/30 uppercase tracking-widest font-bold">
              <span>6 MONTHS</span>
              <span>10 YEARS</span>
            </div>
          </div>

          {/* Interest Rate (Fixed for demo or adjustable) */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-white/70 flex items-center gap-2">
                <Percent size={16} className="text-emerald-500" />
                Interest Rate (APR)
              </label>
              <span className="text-xl font-bold text-emerald-400">{rate}%</span>
            </div>
            <input
              type="range"
              min="1"
              max="15"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass p-8 border-blue-500/20 bg-blue-500/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <Landmark size={80} />
            </div>
            
            <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-widest mb-6">Estimated Monthly Payment</h3>
            <div className="text-5xl font-bold mb-2">
              ${monthlyPayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-white/40 text-sm mb-8">Total Repayment: ${totalRepayment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            
            <div className="pt-6 border-t border-white/5 space-y-4">
              <div className="flex items-start gap-3 text-xs text-white/50 bg-white/5 p-4 rounded-xl">
                <Info size={16} className="text-blue-400 shrink-0 mt-0.5" />
                <p>This is an estimate for illustrative purposes only. Final rates and terms are subject to credit approval and verification.</p>
              </div>
              
              <button 
                onClick={() => window.location.href = '/apply'}
                className="w-full py-4 bg-white text-black font-bold rounded-xl hover:bg-blue-50 transition-all shadow-xl active:scale-[0.98]"
              >
                Apply for this Loan
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="glass p-4 border-white/5 flex flex-col items-center text-center">
              <span className="text-[10px] text-white/30 uppercase font-bold mb-1">Processing Fee</span>
              <span className="font-bold text-emerald-400">$0.00</span>
            </div>
            <div className="glass p-4 border-white/5 flex flex-col items-center text-center">
              <span className="text-[10px] text-white/30 uppercase font-bold mb-1">Prepayment Fee</span>
              <span className="font-bold text-rose-400">NONE</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
