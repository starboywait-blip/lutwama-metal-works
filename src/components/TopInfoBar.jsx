import React from 'react';
import { MapPin, Phone, Clock, MessageSquare } from 'lucide-react';
import { OFFICIAL_PHONE, OFFICIAL_PHONE_RAW, getWhatsAppInquiryUrl } from '../utils/whatsapp';

export default function TopInfoBar() {
  return (
    <div className="bg-navy-900 text-slate-200 border-b border-navy-700/60 text-xs py-2 px-4 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-center md:text-left">
        {/* Left: Location & Working Hours */}
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
          <div className="flex items-center gap-1.5 text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-royal-500 shrink-0" />
            <span>Workshop: <strong className="text-white font-medium">Kibuye–Entebbe Rd, Kampala</strong></span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-slate-300 border-l border-navy-700 pl-4">
            <Clock className="w-3.5 h-3.5 text-royal-500 shrink-0" />
            <span>Mon–Sat: <span className="text-white font-medium">8:00 AM – 6:00 PM</span> (Sun: Closed)</span>
          </div>
        </div>

        {/* Right: Phone & WhatsApp Links */}
        <div className="flex items-center gap-4">
          <a
            href={`tel:${OFFICIAL_PHONE_RAW}`}
            className="inline-flex items-center gap-1.5 text-white hover:text-blue-300 font-semibold transition-colors group"
          >
            <Phone className="w-3.5 h-3.5 text-royal-500 group-hover:scale-110 transition-transform" />
            <span>Call: {OFFICIAL_PHONE}</span>
          </a>

          <span className="text-navy-700">|</span>

          <a
            href={getWhatsAppInquiryUrl("Hello Lutwama Metal Works, I would like to inquire about your metal fabrication services.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-green-400 hover:text-green-300 font-semibold transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 fill-current" />
            <span>WhatsApp Us</span>
          </a>
        </div>
      </div>
    </div>
  );
}
