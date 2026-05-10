"use client";

import React from 'react';
import { useLanguage } from './LanguageProvider';

export function Navbar() {
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass m-4 mt-6 mx-auto max-w-7xl px-6 py-4 flex justify-between items-center border-white/5">
      <div className="flex items-center gap-2 cursor-pointer">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]">T</div>
        <span className="font-bold text-xl tracking-tight">{t("trustBank")} <span className="text-blue-500 font-medium text-sm ml-1">AI</span></span>
      </div>
      <div className="flex gap-4 md:gap-8 items-center font-medium text-sm text-white/70">
        <div className="hidden md:flex gap-8 items-center">
          <a href="/apply" className="hover:text-white transition-colors">{t("applyNow")}</a>
          <a href="/admin" className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 transition-all">{t("staffPortal")}</a>
        </div>
        <button 
          onClick={toggleLanguage}
          className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 rounded-lg border border-blue-500/30 transition-all text-xs font-bold"
        >
          {language === 'en' ? 'عربي' : 'English'}
        </button>
      </div>
    </nav>
  );
}
