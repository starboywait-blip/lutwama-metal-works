import React from 'react';
import { 
  ArrowRight, 
  Calculator, 
  ShieldCheck, 
  Wrench, 
  CheckCircle2, 
  Sparkles,
  MapPin,
  Truck
} from 'lucide-react';
import { OFFICIAL_PHONE_RAW } from '../utils/whatsapp';

export default function Hero() {
  return (
    <section id="home" className="relative bg-navy-800 text-white overflow-hidden border-b border-navy-700/80">
      {/* Industrial Blueprint & Subtle Grid Overlay */}
      <div 
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#60A5FA 1px, transparent 1px), radial-gradient(#60A5FA 1px, #0F2942 1px)',
          backgroundSize: '32px 32px',
          backgroundPosition: '0 0, 16px 16px'
        }}
      />

      {/* Decorative Radial Lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-royal-600/20 blur-[120px] pointer-events-none rounded-full"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            
            {/* Top Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-navy-900/90 border border-royal-500/40 text-blue-300 text-xs font-semibold tracking-wide shadow-sm">
              <span className="w-2 h-2 rounded-full bg-royal-500 animate-ping"></span>
              <MapPin className="w-3.5 h-3.5 text-royal-500" />
              <span>Kibuye–Entebbe Road, Kampala • Master Metal Fabricators</span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.1]">
              Heavy-Duty Precision <br className="hidden sm:inline" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-blue-400 to-royal-500">
                Metal Fabrication
              </span> <br />
              Built to Last.
            </h1>

            {/* Subtext */}
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed mx-auto lg:mx-0">
              Engineered with thick-gauge structural mild steel, industrial anti-rust red oxide primer, and flawless weld finishes. From residential sliding gates and burglar-proof windows to factory roof trusses and commercial container modifications across Kampala and Wakiso.
            </p>

            {/* Trust Highlights */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2 text-xs sm:text-sm text-slate-200">
              <span className="flex items-center gap-1.5 bg-navy-900/60 px-3 py-1.5 rounded-lg border border-navy-700">
                <CheckCircle2 className="w-4 h-4 text-blue-400" />
                Anti-Rust Red Oxide Treatment
              </span>
              <span className="flex items-center gap-1.5 bg-navy-900/60 px-3 py-1.5 rounded-lg border border-navy-700">
                <CheckCircle2 className="w-4 h-4 text-blue-400" />
                Heavy-Gauge Mild & Galv Steel
              </span>
              <span className="flex items-center gap-1.5 bg-navy-900/60 px-3 py-1.5 rounded-lg border border-navy-700">
                <Truck className="w-4 h-4 text-blue-400" />
                On-Site Kampala Installation
              </span>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
              <a
                href="#catalog"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-royal-600 hover:bg-royal-700 text-white font-bold px-7 py-4 rounded-xl text-base transition-all shadow-lg shadow-royal-600/30 hover:shadow-royal-600/50 hover:scale-[1.02] border border-blue-400/40"
              >
                <span>Explore Catalog</span>
                <ArrowRight className="w-5 h-5" />
              </a>

              <a
                href="#quote-builder"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-white hover:bg-slate-100 text-navy-800 font-bold px-7 py-4 rounded-xl text-base transition-all shadow-md hover:scale-[1.02]"
              >
                <Calculator className="w-5 h-5 text-royal-600" />
                <span>Get a Custom Quote</span>
              </a>
            </div>

            {/* Direct Phone Assistance */}
            <div className="pt-2 text-xs text-slate-400">
              Need immediate site measurement in Kampala? Call master fabricator directly at{' '}
              <a href={`tel:${OFFICIAL_PHONE_RAW}`} className="text-blue-300 font-bold underline hover:text-white">
                0705 311 635
              </a>
            </div>
          </div>

          {/* Right Feature Card / Visual Display */}
          <div className="lg:col-span-5">
            <div className="relative bg-gradient-to-b from-navy-900 to-navy-800 rounded-3xl p-6 sm:p-8 border border-navy-700 shadow-2xl shadow-navy-900/50">
              
              {/* Corner Badge */}
              <div className="absolute -top-3.5 right-6 bg-royal-600 text-white text-xs font-bold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-md border border-blue-300/40 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Kampala Trusted
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-3 border-b border-navy-700/80 pb-4">
                  <div className="w-12 h-12 rounded-xl bg-royal-600/20 border border-royal-500/40 flex items-center justify-center text-blue-400">
                    <Wrench className="w-6 h-6 stroke-[2]" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-lg">Workshop Capabilities</h3>
                    <p className="text-xs text-slate-300">Kibuye–Entebbe Road Fabrication Yard</p>
                  </div>
                </div>

                {/* Capability Matrix */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-navy-800/80 border border-navy-700">
                    <p className="text-slate-400">Standard Production</p>
                    <p className="font-bold text-white text-sm mt-0.5">Gates & Doors</p>
                    <p className="text-[11px] text-blue-400 mt-1">From UGX 950,000</p>
                  </div>
                  <div className="p-3 rounded-xl bg-navy-800/80 border border-navy-700">
                    <p className="text-slate-400">Security Bars</p>
                    <p className="font-bold text-white text-sm mt-0.5">Burglar Proofing</p>
                    <p className="text-[11px] text-blue-400 mt-1">From UGX 280,000</p>
                  </div>
                  <div className="p-3 rounded-xl bg-navy-800/80 border border-navy-700">
                    <p className="text-slate-400">Structural Trusses</p>
                    <p className="font-bold text-white text-sm mt-0.5">High-Span Roofs</p>
                    <p className="text-[11px] text-blue-400 mt-1">AWS Certified Welds</p>
                  </div>
                  <div className="p-3 rounded-xl bg-navy-800/80 border border-navy-700">
                    <p className="text-slate-400">Containers</p>
                    <p className="font-bold text-white text-sm mt-0.5">Office & Stalls</p>
                    <p className="text-[11px] text-blue-400 mt-1">20ft / 40ft Modified</p>
                  </div>
                </div>

                {/* Trust Metrics */}
                <div className="bg-navy-900/90 rounded-2xl p-4 border border-navy-700 flex items-center justify-around text-center divide-x divide-navy-700">
                  <div className="px-2">
                    <div className="text-2xl font-black text-white">15+</div>
                    <div className="text-[10px] text-slate-400 font-mono uppercase">Years In Kampala</div>
                  </div>
                  <div className="px-2">
                    <div className="text-2xl font-black text-blue-400">1,200+</div>
                    <div className="text-[10px] text-slate-400 font-mono uppercase">Projects Built</div>
                  </div>
                  <div className="px-2">
                    <div className="text-2xl font-black text-white">100%</div>
                    <div className="text-[10px] text-slate-400 font-mono uppercase">Heavy Steel</div>
                  </div>
                </div>

                <div className="text-center">
                  <a
                    href="#quote-builder"
                    className="text-xs text-blue-300 hover:text-white font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Need custom site measurements? Try our Quote Calculator</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
