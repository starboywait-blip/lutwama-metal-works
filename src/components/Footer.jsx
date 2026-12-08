import WhatsAppIcon from './WhatsAppIcon';
import React from 'react';
import {
  Wrench,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,

  ArrowUp,
  Layers,
  Truck,
  ArrowUpRight
} from 'lucide-react';
import { OFFICIAL_PHONE, OFFICIAL_PHONE_RAW, OFFICIAL_PHONE_INTL, getWhatsAppInquiryUrl } from '../utils/whatsapp';

const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Kibuye-Entebbe+Road+Kampala+Uganda';

const footerHeading = "stencil text-[12px] text-white border-l-4 border-royal-500 pl-3 mb-5";
const footerLink = "inline-block py-1 text-[15px] text-slate-300 hover:text-white hover:underline underline-offset-4 decoration-royal-500 decoration-2 transition-colors";

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-navy-950 text-white">
      <div className="hazard-thin" aria-hidden="true" />

      {/* 4 Trust Guarantee Banner */}
      <div className="border-b border-navy-600 bg-navy-900 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { Icon: ShieldCheck, title: 'Anti-Rust Red Oxide Primer', note: 'Applied to all structural base steel' },
              { Icon: Layers, title: 'Heavy-Gauge Certified Steel', note: 'Strictly 14 & 16-gauge mild steel' },
              { Icon: Wrench, title: 'Precision Arc/MIG Welding', note: 'Ground-flush smooth joint seams' },
              { Icon: Truck, title: 'Kampala On-Site Installation', note: 'Anchoring & alignment across Uganda' }
            ].map(({ Icon, title, note }) => (
              <div key={title} className="flex items-center gap-4">
                <div className="w-11 h-11 border border-royal-500/60 bg-royal-600/15 flex items-center justify-center text-royal-500 shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <strong className="block font-display font-bold uppercase tracking-wide text-lg leading-tight text-white">{title}</strong>
                  <span className="text-[13px] text-slate-400">{note}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">

          {/* Brand Info (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white rounded-md overflow-hidden flex items-center justify-center">
                <img src="/images/logo.jpg" alt="" width="89" height="94" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-display font-black text-[28px] leading-none tracking-tight uppercase">
                  Lutwama <span className="text-royal-500">Metal Works</span>
                </h3>
                <p className="mt-1 stencil text-[10px] text-slate-400">
                  Kampala • Uganda
                </p>
              </div>
            </div>

            <p className="text-[15px] text-slate-300 leading-relaxed">
              Uganda's premier metal fabrication workshop specializing in heavy-duty residential security gates, burglar-proof window grills, high-span steel roof trusses, commercial container stalls, and bespoke metallic furniture.
            </p>

            <a
              href={getWhatsAppInquiryUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 min-h-[48px] bg-[#0F7A3F] hover:bg-[#0B6B37] text-white font-display font-bold uppercase tracking-wider text-[16px] px-5 transition-colors"
            >
              <WhatsAppIcon className="w-5 h-5 fill-current" aria-hidden="true" />
              <span>WhatsApp: {OFFICIAL_PHONE}</span>
            </a>
          </div>

          {/* Quick Links (2 cols) */}
          <div className="lg:col-span-2">
            <h4 className={footerHeading}>Navigation</h4>
            <ul>
              <li><a href="#home" className={footerLink}>Home Overview</a></li>
              <li><a href="#catalog" className={footerLink}>Fabrication Catalog</a></li>
              <li><a href="#quote-builder" className={footerLink}>Custom Quote Builder</a></li>
              <li><a href="#projects" className={footerLink}>Past Kampala Projects</a></li>
              <li><a href="#contact" className={footerLink}>Workshop Location</a></li>
            </ul>
          </div>

          {/* Catalog Categories (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className={footerHeading}>Fabrication Specialties</h4>
            <ul>
              <li><a href="#catalog" className={footerLink}>Sliding & Swing Compound Gates</a></li>
              <li><a href="#catalog" className={footerLink}>Reinforced Front Security Doors</a></li>
              <li><a href="#catalog" className={footerLink}>Geometric Window Burglar Proofing</a></li>
              <li><a href="#catalog" className={footerLink}>Structural Steel Roof Trusses</a></li>
              <li><a href="#catalog" className={footerLink}>2-Car & 4-Car Parking Canopies</a></li>
              <li><a href="#catalog" className={footerLink}>Modified Commercial Containers</a></li>
              <li><a href="#catalog" className={footerLink}>Elevated 5,000L Water Tank Towers</a></li>
            </ul>
          </div>

          {/* Workshop Details (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className={footerHeading}>Workshop Contact</h4>
            <div className="space-y-4 text-[15px] text-slate-300">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-royal-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span>Kibuye–Entebbe Road, Kampala, Uganda (near Kibuye Roundabout)</span>
                  <a
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 flex items-center gap-1 min-h-[32px] font-display font-bold uppercase tracking-wider text-[15px] text-royal-400 hover:text-white transition-colors"
                  >
                    Get directions <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-royal-500 shrink-0" aria-hidden="true" />
                <a href={`tel:${OFFICIAL_PHONE_RAW}`} className="py-1 hover:text-white font-bold text-white">
                  {OFFICIAL_PHONE} ({OFFICIAL_PHONE_INTL})
                </a>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-royal-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p>Mon–Sat: 8:00 AM – 6:00 PM</p>
                  <p className="text-slate-400 text-[13px]">Sunday: Closed / Emergency Calls</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Copyright & Back to Top */}
        <div className="mt-12 pt-6 border-t border-navy-600 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-slate-400">
          <div className="text-center sm:text-left">
            © {new Date().getFullYear()} <strong className="text-slate-200">Lutwama Metal Works</strong>. All rights reserved. Kibuye–Entebbe Road, Kampala, Uganda.
          </div>
          <div className="flex items-center gap-5">
            <span className="stencil text-[10px] text-slate-500">Quality Ugandan Craftsmanship</span>
            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-navy-500 hover:border-royal-500 text-slate-200 hover:text-white font-display font-bold uppercase tracking-wider text-[15px] transition-colors"
              aria-label="Back to top"
            >
              <span>Back to top</span>
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
}
