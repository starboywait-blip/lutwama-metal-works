import React from 'react';
import { 
  Wrench, 
  Phone, 
  MapPin, 
  Clock, 
  ShieldCheck, 
  MessageSquare, 
  ArrowUp, 
  Layers, 
  Truck,
  CheckCircle2
} from 'lucide-react';
import { OFFICIAL_PHONE, OFFICIAL_PHONE_RAW, OFFICIAL_PHONE_INTL, getWhatsAppInquiryUrl } from '../utils/whatsapp';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-navy-800 text-white border-t border-navy-700/80">
      
      {/* 4 Trust Guarantee Banner */}
      <div className="border-b border-navy-700/80 bg-navy-900/60 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-royal-600/20 border border-royal-500/40 flex items-center justify-center text-blue-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <strong className="text-white block font-bold">Anti-Rust Red Oxide Primer</strong>
                <span className="text-slate-400 text-[11px]">Applied to all structural base steel</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-royal-600/20 border border-royal-500/40 flex items-center justify-center text-blue-400 shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <strong className="text-white block font-bold">Heavy-Gauge Certified Steel</strong>
                <span className="text-slate-400 text-[11px]">Strictly 14 & 16-gauge mild steel</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-royal-600/20 border border-royal-500/40 flex items-center justify-center text-blue-400 shrink-0">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <strong className="text-white block font-bold">Precision Arc/MIG Welding</strong>
                <span className="text-slate-400 text-[11px]">Ground-flush smooth joint seams</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-royal-600/20 border border-royal-500/40 flex items-center justify-center text-blue-400 shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <strong className="text-white block font-bold">Kampala On-Site Installation</strong>
                <span className="text-slate-400 text-[11px]">Anchoring & alignment across Uganda</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          
          {/* Brand Info (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-royal-600 flex items-center justify-center text-white shadow-md">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-lg tracking-tight uppercase">
                  Lutwama <span className="text-blue-400">Metal Works</span>
                </h3>
                <p className="text-[10px] text-slate-400 font-mono">
                  KAMPALA • UGANDA
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Uganda's premier metal fabrication workshop specializing in heavy-duty residential security gates, burglar-proof window grills, high-span steel roof trusses, commercial container stalls, and bespoke metallic furniture.
            </p>

            <div className="pt-2">
              <a
                href={getWhatsAppInquiryUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors shadow-sm"
              >
                <MessageSquare className="w-4 h-4 fill-current" />
                <span>WhatsApp: {OFFICIAL_PHONE}</span>
              </a>
            </div>
          </div>

          {/* Quick Links (2 cols) */}
          <div className="lg:col-span-2 space-y-3 text-xs">
            <h4 className="font-bold text-white uppercase tracking-wider font-mono text-[11px] border-b border-navy-700 pb-2">
              Navigation
            </h4>
            <ul className="space-y-2 text-slate-300">
              <li><a href="#home" className="hover:text-white transition-colors">Home Overview</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">Fabrication Catalog</a></li>
              <li><a href="#quote-builder" className="hover:text-white transition-colors">Custom Quote Builder</a></li>
              <li><a href="#projects" className="hover:text-white transition-colors">Past Kampala Projects</a></li>
              <li><a href="#contact" className="hover:text-white transition-colors">Workshop Location</a></li>
            </ul>
          </div>

          {/* Catalog Categories (3 cols) */}
          <div className="lg:col-span-3 space-y-3 text-xs">
            <h4 className="font-bold text-white uppercase tracking-wider font-mono text-[11px] border-b border-navy-700 pb-2">
              Fabrication Specialties
            </h4>
            <ul className="space-y-2 text-slate-300">
              <li><a href="#catalog" className="hover:text-white transition-colors">Sliding & Swing Compound Gates</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">Reinforced Front Security Doors</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">Geometric Window Burglar Proofing</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">Structural Steel Roof Trusses</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">2-Car & 4-Car Parking Canopies</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">Modified Commercial Containers</a></li>
              <li><a href="#catalog" className="hover:text-white transition-colors">Elevated 5,000L Water Tank Towers</a></li>
            </ul>
          </div>

          {/* Workshop Details (3 cols) */}
          <div className="lg:col-span-3 space-y-3 text-xs">
            <h4 className="font-bold text-white uppercase tracking-wider font-mono text-[11px] border-b border-navy-700 pb-2">
              Workshop Contact
            </h4>
            <div className="space-y-2.5 text-slate-300">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-royal-500 shrink-0 mt-0.5" />
                <span>Kibuye–Entebbe Road, Kampala, Uganda (near Kibuye Roundabout)</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-royal-500 shrink-0" />
                <a href={`tel:${OFFICIAL_PHONE_RAW}`} className="hover:text-white font-bold">
                  {OFFICIAL_PHONE} ({OFFICIAL_PHONE_INTL})
                </a>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-royal-500 shrink-0 mt-0.5" />
                <div>
                  <p>Mon–Sat: 8:00 AM – 6:00 PM</p>
                  <p className="text-slate-400 text-[11px]">Sunday: Closed / Emergency Calls</p>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Copyright & Back to Top */}
        <div className="mt-12 pt-6 border-t border-navy-700 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            © {new Date().getFullYear()} <strong>Lutwama Metal Works</strong>. All rights reserved. Kibuye–Entebbe Road, Kampala, Uganda.
          </div>
          <div className="flex items-center gap-4">
            <span className="text-[11px] text-slate-500">Quality Ugandan Craftsmanship</span>
            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white font-bold p-1 rounded transition-colors"
              aria-label="Back to top"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>
    </footer>
  );
}
