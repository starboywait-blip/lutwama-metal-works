import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Calculator,
  Wrench,
  CheckCircle2,
  MapPin,
  Truck
} from 'lucide-react';
import { OFFICIAL_PHONE_RAW } from '../utils/whatsapp';
import ImageSlider from './ImageSlider';

export default function Hero() {
  const [slides, setSlides] = useState([]);
  useEffect(() => {
    let alive = true;
    fetch('/api/hero')
      .then((r) => (r.ok ? r.json() : { slides: [] }))
      .then((d) => { if (alive && Array.isArray(d.slides)) setSlides(d.slides.slice(0, 5)); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <section id="home" className="relative bg-navy-900 steel-dark forge-glow text-white overflow-hidden">
      {/* Slideshow banner at the very top of the home page: up to 5 pictures chosen in the admin
          under "Home Slideshow". Hidden until at least one picture has been uploaded. */}
      {slides.length > 0 && (
        <div className="relative border-b-4 border-royal-500 bg-navy-950">
          <ImageSlider
            images={slides}
            alt="Lutwama Metal Works recent fabrication work"
            interval={5000}
            className="h-[38vh] min-h-[220px] max-h-[520px] w-full"
          />
        </div>
      )}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-28 sm:pt-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">

          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-7">

            {/* Top Badge */}
            <div className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 border-l-4 border-royal-500 bg-navy-800/90 pl-3 pr-4 py-2 stencil text-[11px] text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-royal-500 shrink-0" aria-hidden="true" />
              <span>Kibuye–Entebbe Road, Kampala • Master Metal Fabricators</span>
            </div>

            {/* Headline */}
            <h1 className="font-display font-black text-[3.1rem] sm:text-7xl lg:text-[5.4rem] xl:text-[6.2rem] leading-[0.9] tracking-tight text-white">
              <span className="block">Heavy-Duty Precision</span>
              <span className="block text-royal-500">Metal Fabrication</span>
              <span className="block">Built to Last.</span>
            </h1>

            {/* Subtext */}
            <p className="text-lg sm:text-xl text-slate-300 max-w-2xl leading-relaxed">
              Engineered with thick-gauge structural mild steel, industrial anti-rust red oxide primer, and flawless weld finishes. From residential sliding gates and burglar-proof windows to factory roof trusses and commercial container modifications across Kampala and Wakiso.
            </p>

            {/* Trust Highlights */}
            <ul className="flex flex-wrap gap-3 text-[13px] sm:text-sm font-semibold uppercase tracking-wide text-slate-100">
              <li className="flex items-center gap-2 bg-navy-800/90 px-3 py-2 border border-navy-500">
                <CheckCircle2 className="w-4 h-4 text-royal-500 shrink-0" aria-hidden="true" />
                Anti-Rust Red Oxide Treatment
              </li>
              <li className="flex items-center gap-2 bg-navy-800/90 px-3 py-2 border border-navy-500">
                <CheckCircle2 className="w-4 h-4 text-royal-500 shrink-0" aria-hidden="true" />
                Heavy-Gauge Mild & Galv Steel
              </li>
              <li className="flex items-center gap-2 bg-navy-800/90 px-3 py-2 border border-navy-500">
                <Truck className="w-4 h-4 text-royal-500 shrink-0" aria-hidden="true" />
                On-Site Kampala Installation
              </li>
            </ul>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 pt-1">
              <a
                href="#catalog"
                className="btn-forge cut-corner-sm w-full sm:w-auto text-lg px-8 py-4"
              >
                <span>Explore Catalog</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </a>

              <a
                href="#quote-builder"
                className="btn-steel w-full sm:w-auto text-lg px-8 py-4"
              >
                <Calculator className="w-5 h-5 text-royal-500" aria-hidden="true" />
                <span>Get a Custom Quote</span>
              </a>
            </div>

            {/* Direct Phone Assistance */}
            <p className="text-sm text-slate-400 max-w-xl">
              Need immediate site measurement in Kampala? Call master fabricator directly at{' '}
              <a href={`tel:${OFFICIAL_PHONE_RAW}`} className="text-royal-400 font-bold underline underline-offset-4 hover:text-white">
                0705 311 635
              </a>
            </p>
          </div>

          {/* Right Feature Plate */}
          <div className="lg:col-span-5">
            <div className="relative cut-corner bg-navy-800 steel-panel shadow-2xl">
              <div className="h-1.5 bg-royal-600" aria-hidden="true" />

              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-navy-500 pb-5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 shrink-0 border border-royal-500/60 bg-royal-600/15 flex items-center justify-center text-royal-500">
                      <Wrench className="w-6 h-6 stroke-[2]" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-display font-extrabold uppercase tracking-wide text-2xl leading-none text-white">Workshop Capabilities</h3>
                      <p className="mt-1.5 text-sm text-slate-300">Kibuye–Entebbe Road Fabrication Yard</p>
                    </div>
                  </div>
                  <span className="hidden sm:inline-block shrink-0 bg-royal-500 text-navy-900 stencil text-[10px] font-medium px-2 py-1">
                    Kampala Trusted
                  </span>
                </div>

                {/* Capability Matrix */}
                <div className="grid grid-cols-2 gap-px bg-navy-500 border border-navy-500">
                  <div className="p-4 bg-navy-800">
                    <p className="stencil text-[10px] text-slate-400">Standard Production</p>
                    <p className="font-display font-extrabold uppercase text-xl leading-tight text-white mt-1">Gates & Doors</p>
                    <p className="text-sm font-semibold text-royal-400 mt-1.5">From UGX 950,000</p>
                  </div>
                  <div className="p-4 bg-navy-800">
                    <p className="stencil text-[10px] text-slate-400">Security Bars</p>
                    <p className="font-display font-extrabold uppercase text-xl leading-tight text-white mt-1">Burglar Proofing</p>
                    <p className="text-sm font-semibold text-royal-400 mt-1.5">From UGX 280,000</p>
                  </div>
                  <div className="p-4 bg-navy-800">
                    <p className="stencil text-[10px] text-slate-400">Structural Trusses</p>
                    <p className="font-display font-extrabold uppercase text-xl leading-tight text-white mt-1">High-Span Roofs</p>
                    <p className="text-sm font-semibold text-royal-400 mt-1.5">AWS Certified Welds</p>
                  </div>
                  <div className="p-4 bg-navy-800">
                    <p className="stencil text-[10px] text-slate-400">Containers</p>
                    <p className="font-display font-extrabold uppercase text-xl leading-tight text-white mt-1">Office & Stalls</p>
                    <p className="text-sm font-semibold text-royal-400 mt-1.5">20ft / 40ft Modified</p>
                  </div>
                </div>

                {/* Trust Metrics */}
                <div className="grid grid-cols-3 divide-x divide-navy-500 border border-navy-500 bg-navy-900 text-center">
                  <div className="px-2 py-4">
                    <div className="font-display font-black text-4xl sm:text-5xl leading-none text-white">15+</div>
                    <div className="stencil text-[10px] text-slate-400 mt-2">Years In Kampala</div>
                  </div>
                  <div className="px-2 py-4">
                    <div className="font-display font-black text-4xl sm:text-5xl leading-none text-royal-500">1,200+</div>
                    <div className="stencil text-[10px] text-slate-400 mt-2">Projects Built</div>
                  </div>
                  <div className="px-2 py-4">
                    <div className="font-display font-black text-4xl sm:text-5xl leading-none text-white">100%</div>
                    <div className="stencil text-[10px] text-slate-400 mt-2">Heavy Steel</div>
                  </div>
                </div>

                <a
                  href="#quote-builder"
                  className="group flex items-center justify-between gap-3 min-h-[44px] text-sm text-royal-400 hover:text-white font-semibold transition-colors"
                >
                  <span>Need custom site measurements? Try our Quote Calculator</span>
                  <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Hazard stripe along the bottom edge */}
      <div className="hazard-thin absolute bottom-0 left-0 right-0" aria-hidden="true" />
    </section>
  );
}
