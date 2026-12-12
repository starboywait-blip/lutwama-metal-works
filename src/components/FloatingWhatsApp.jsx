import WhatsAppIcon from './WhatsAppIcon';
import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { getWhatsAppInquiryUrl, OFFICIAL_PHONE } from '../utils/whatsapp';

export default function FloatingWhatsApp() {
  const [showTooltip, setShowTooltip] = useState(true);
  // The chat bubble only appears after the visitor has scrolled past the hero,
  // so it never covers the headline, buttons or workshop plate.
  const [pastHero, setPastHero] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > 900);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const defaultGreeting = "Hello Lutwama Metal Works, I would like to inquire about your metal fabrication services.";
  const whatsappUrl = getWhatsAppInquiryUrl(defaultGreeting);

  if (!pastHero) return null;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end pointer-events-none">

      {/* Speech bubble: tablet/desktop only, after the hero, dismissible */}
      {showTooltip && pastHero && (
        <div className="hidden sm:block pointer-events-auto mb-3 bg-navy-900 text-white p-4 pr-10 border-l-4 border-royal-500 shadow-plate max-w-[260px] relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowTooltip(false);
            }}
            className="absolute top-0 right-0 w-10 h-10 flex items-center justify-center text-slate-300 hover:text-white"
            aria-label="Dismiss tooltip"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2 font-display font-bold uppercase tracking-wide text-base mb-1">
            <span className="w-2 h-2 bg-green-400" aria-hidden="true"></span>
            <span>Chat with our workshop</span>
          </div>
          <p className="text-[13px] text-slate-300 leading-snug">
            Need immediate sizing or price for a gate or roof truss? Chat with us directly!
          </p>
        </div>
      )}

      {/* Main WhatsApp Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="pointer-events-auto group inline-flex items-center justify-center gap-2.5 min-w-[52px] min-h-[52px] bg-[#0F7A3F] hover:bg-[#0B6B37] text-white font-display font-bold uppercase tracking-wider text-[15px] px-3.5 lg:px-5 border-2 border-white shadow-[4px_4px_0_0_#0C0E11] transition-all hover:-translate-y-0.5 active:translate-y-0"
        aria-label={`WhatsApp: ${OFFICIAL_PHONE} - chat with Lutwama Metal Works`}
      >
        <WhatsAppIcon className="w-6 h-6 fill-current" aria-hidden="true" />
        <span className="hidden lg:inline">
          WhatsApp: {OFFICIAL_PHONE}
        </span>
      </a>
    </div>
  );
}
