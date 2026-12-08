import React, { useEffect, useState } from 'react';
import { ArrowRight, Calculator, MapPin } from 'lucide-react';
import { OFFICIAL_PHONE_RAW } from '../utils/whatsapp';

const STATS = [
  { value: '15+', label: 'Years in Kampala' },
  { value: '1,200+', label: 'Projects built' },
  { value: '100%', label: 'Heavy-gauge steel' }
];

export default function Hero() {
  // One big photo behind the headline, chosen in the admin under "Home Photo".
  const [photo, setPhoto] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/hero')
      .then((r) => (r.ok ? r.json() : {}))
      .then((d) => { if (alive && d && typeof d.image === 'string') setPhoto(d.image); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  return (
    <section id="home" className="relative bg-navy-950 steel-dark forge-glow text-white overflow-hidden">
      {photo && (
        <img
          src={photo}
          alt=""
          aria-hidden="true"
          fetchpriority="high"
          onError={() => setPhoto(null)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      )}
      {/* Darkening so the headline stays readable over any photo */}
      <div className="absolute inset-0 bg-gradient-to-r from-navy-950/90 via-navy-950/60 to-navy-950/10" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/30 to-transparent" aria-hidden="true" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 lg:pt-16">
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2 stencil text-[11px] font-bold text-slate-200">
            <MapPin className="w-3.5 h-3.5 text-royal-500 shrink-0" aria-hidden="true" />
            <span>Kibuye–Entebbe Road, Kampala • Master Metal Fabricators</span>
          </div>

          <h1 className="mt-4 font-display font-black text-[2.6rem] sm:text-6xl lg:text-[4.6rem] leading-[0.95] text-white [text-shadow:0_2px_24px_rgba(0,0,0,.6)]">
            Heavy-Duty Metalwork <span className="text-royal-500">You Can Count On,</span> Weld to Finish.
          </h1>

          <p className="mt-5 text-lg sm:text-xl font-medium text-slate-100 max-w-2xl leading-relaxed [text-shadow:0_1px_12px_rgba(0,0,0,.7)]">
            Gates, security doors, burglar proofing, furniture and roof trusses, made from thick-gauge steel, welded solid
            and primed against rust in our Kibuye workshop.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4">
            <a href="#catalog" className="btn-forge cut-corner-sm text-lg px-8 py-4">
              <span>Explore Catalog</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </a>
            <a
              href="#quote-builder"
              className="inline-flex items-center gap-2 min-h-[44px] font-display font-extrabold uppercase tracking-wider text-lg text-white hover:text-royal-400 transition-colors"
            >
              <Calculator className="w-5 h-5 text-royal-500" aria-hidden="true" />
              <span>Get a Custom Quote</span>
            </a>
          </div>

          <p className="mt-4 text-sm font-semibold text-slate-200">
            Need a site measurement? Call the master fabricator on{' '}
            <a href={`tel:${OFFICIAL_PHONE_RAW}`} className="text-royal-400 underline underline-offset-4 hover:text-white">0705 311 635</a>
          </p>
        </div>

        {/* Big numbers */}
        <dl className="mt-9 sm:mt-12 grid grid-cols-3 gap-4 sm:gap-10 pb-8 sm:pb-10 border-t border-white/15 pt-6">
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="mt-2 text-xs sm:text-base font-semibold text-slate-200">{s.label}</dt>
              <dd className="font-display font-black text-4xl sm:text-6xl lg:text-6xl leading-none text-white">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="hazard-thin" aria-hidden="true" />
    </section>
  );
}
