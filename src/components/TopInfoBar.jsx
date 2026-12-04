import WhatsAppIcon from './WhatsAppIcon';
import React from 'react';
import { MapPin, Phone, Clock } from 'lucide-react';
import { OFFICIAL_PHONE, OFFICIAL_PHONE_RAW, getWhatsAppInquiryUrl } from '../utils/whatsapp';

export default function TopInfoBar() {
  return (
    <div className="bg-navy-950 text-slate-300 border-b border-navy-600 px-4 py-2">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-x-6 gap-y-1.5">
        {/* Left: Location & Working Hours */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-1 text-[12px] font-medium tracking-wide">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-royal-500 shrink-0" aria-hidden="true" />
            <span>
              Workshop: <strong className="text-white font-semibold">Kibuye–Entebbe Rd, Kampala</strong>
            </span>
          </div>
          <div className="hidden md:flex items-center gap-2 border-l border-navy-500 pl-5">
            <Clock className="w-3.5 h-3.5 text-royal-500 shrink-0" aria-hidden="true" />
            <span>
              Mon–Sat: <span className="text-white font-semibold">8:00 AM – 6:00 PM</span> (Sun: Closed)
            </span>
          </div>
        </div>

        {/* Right: Phone & WhatsApp Links */}
        <div className="flex items-center gap-5 text-[12px] font-semibold uppercase tracking-wider">
          <a
            href={`tel:${OFFICIAL_PHONE_RAW}`}
            className="inline-flex items-center gap-2 min-h-[28px] text-white hover:text-royal-400 transition-colors group"
          >
            <Phone className="w-3.5 h-3.5 text-royal-500" aria-hidden="true" />
            <span>Call: {OFFICIAL_PHONE}</span>
          </a>

          <span className="h-4 w-px bg-navy-500" aria-hidden="true" />

          <a
            href={getWhatsAppInquiryUrl("Hello Lutwama Metal Works, I would like to inquire about your metal fabrication services.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-h-[28px] text-green-400 hover:text-green-300 transition-colors"
          >
            <WhatsAppIcon className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>WhatsApp Us</span>
          </a>
        </div>
      </div>
    </div>
  );
}
