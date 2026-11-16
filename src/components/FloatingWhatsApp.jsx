import React, { useState } from 'react';
import { MessageSquare, X } from 'lucide-react';
import { getWhatsAppInquiryUrl, OFFICIAL_PHONE } from '../utils/whatsapp';

export default function FloatingWhatsApp() {
  const [showTooltip, setShowTooltip] = useState(true);

  const defaultGreeting = "Hello Lutwama Metal Works, I would like to inquire about your metal fabrication services.";
  const whatsappUrl = getWhatsAppInquiryUrl(defaultGreeting);

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end">
      
      {/* Speech Bubble / Tooltip */}
      {showTooltip && (
        <div className="mb-2 bg-white text-navy-800 p-3 rounded-2xl shadow-xl border border-slate-200 max-w-[240px] text-xs relative animate-bounce">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowTooltip(false);
            }}
            className="absolute -top-1.5 -right-1.5 bg-slate-200 hover:bg-slate-300 rounded-full p-0.5 text-slate-600"
            aria-label="Dismiss tooltip"
          >
            <X className="w-3 h-3" />
          </button>
          <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-0.5">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span>Online Fabricator</span>
          </div>
          <p className="text-[11px] text-slate-600 leading-snug">
            Need immediate sizing or price for a gate or roof truss? Chat with us directly!
          </p>
        </div>
      )}

      {/* Main WhatsApp Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex items-center gap-2.5 bg-green-500 hover:bg-green-600 text-white font-bold p-3.5 sm:px-5 sm:py-3.5 rounded-full shadow-2xl shadow-green-600/40 hover:shadow-green-600/60 transition-all hover:scale-105 active:scale-95 border-2 border-white"
        aria-label="Chat with Lutwama Metal Works on WhatsApp"
      >
        <MessageSquare className="w-6 h-6 fill-current" />
        <span className="hidden sm:inline text-xs tracking-wide">
          WhatsApp: {OFFICIAL_PHONE}
        </span>
      </a>
    </div>
  );
}
