import WhatsAppIcon from './WhatsAppIcon';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, Calculator, ChevronUp, ChevronDown, Flame, MessageSquare } from 'lucide-react';
import { OFFICIAL_PHONE_RAW, getWhatsAppInquiryUrl } from '../utils/whatsapp';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/products';

/* The four product families, with a short weld note for each. Edit the notes here if your
   workshop practice differs. */
const FAMILIES = [
  {
    category: 'Gates & Security Doors',
    label: 'Gates & Doors',
    word: 'GATES',
    weld: 'Every frame joint is welded along its full length, ground flush and sealed with red oxide primer before the topcoat goes on.'
  },
  {
    category: 'Windows & Burglar Proofing',
    label: 'Burglar Proofing',
    word: 'BARS',
    weld: 'Each bar crossing is fused solid, then ground smooth so there are no sharp edges and nothing for a crowbar to bite on.'
  },
  {
    category: 'Metallic Furniture (Chairs, Dining Tables & Desks)',
    label: 'Furniture',
    word: 'FRAMES',
    weld: 'Clean, even weld seams on every leg and rail, ground back so the paint sits flat and the frame stays strong for years.'
  },
  {
    category: 'Structural & Commercial (Roof Trusses, Car Shades & Containers)',
    label: 'Structural',
    word: 'STEEL',
    weld: 'Heavy structural joints welded through the full section, so the truss or frame carries its load without flexing.'
  }
];

const shortName = (n = '') => n.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
const firstPart = (t = '', max = 60, cutAtParen = true) => {
  const re = cutAtParen ? /\s+(?:with|\+|&)\s+|\s*[;,]\s*|\s+\(/i : /\s+(?:with|\+|&)\s+|\s*[;,]\s*/i;
  const s = t.split(re)[0].trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
};
const pad = (n) => String(n).padStart(2, '0');

const reducedMotion = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

export default function FeaturedShowcase({ onViewDetails }) {
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [familyIdx, setFamilyIdx] = useState(0);
  const [itemIdx, setItemIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [broken, setBroken] = useState({});
  const timer = useRef(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/products')
      .then((r) => r.json())
      .then((d) => { if (alive && Array.isArray(d) && d.length) setProducts(d); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const family = FAMILIES[familyIdx];
  const items = useMemo(
    () => products.filter((p) => p.category === family.category).slice(0, 5),
    [products, family]
  );
  const count = items.length;
  const item = items[count ? itemIdx % count : 0];

  const go = (d) => setItemIdx((i) => (count ? (i + d + count) % count : 0));
  const pickFamily = (i) => { setFamilyIdx(i); setItemIdx(0); };

  // Gentle auto-advance; stops on hover, with reduced motion, or when the tab is hidden.
  useEffect(() => {
    clearInterval(timer.current);
    if (count < 2 || paused || reducedMotion()) return undefined;
    timer.current = setInterval(() => {
      if (!document.hidden) setItemIdx((i) => (i + 1) % count);
    }, 7000);
    return () => clearInterval(timer.current);
  }, [count, paused, itemIdx, familyIdx]);

  const photo = item ? (Array.isArray(item.images) && item.images[0]) || item.image : null;
  const hasPhoto = photo && !broken[photo] && !/\.(mp4|webm|mov)$/i.test(photo);
  const price = item ? (item.isQuoteBased ? 'On quote' : item.priceFormatted) : '';

  return (
    <section
      id="featured"
      className="relative bg-navy-950 steel-dark forge-glow text-white overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Section heading */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-9 sm:pt-12">
        <div className="eyebrow eyebrow-dark">Featured fabrication</div>
        <h2 className="mt-2 font-display font-black text-3xl sm:text-5xl leading-[1.02] text-white">
          Built strong, <span className="text-royal-500">welded to last</span>
        </h2>
      </div>

      <div className="relative lg:min-h-[580px]">
        {/* Huge faded word behind everything */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-[34%] lg:top-[22%] text-center font-display font-black uppercase leading-none text-white/[0.045] text-[28vw] lg:text-[17vw] whitespace-nowrap"
        >
          {family.word}
        </div>

        {/* Product picture: behind the text on large screens */}
        <div className="relative h-60 sm:h-72 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[62%]">
          <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_60%_45%,rgba(53,96,230,.28),transparent_70%)]" aria-hidden="true" />
          {item && hasPhoto ? (
            <img
              key={photo}
              src={photo}
              alt={shortName(item.name)}
              onError={() => setBroken((b) => ({ ...b, [photo]: true }))}
              className="absolute inset-0 h-full w-full object-contain object-center animate-fadeIn drop-shadow-[0_30px_40px_rgba(0,0,0,.6)]"
              style={{
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 22%)',
                maskImage: 'linear-gradient(to right, transparent 0%, #000 22%)'
              }}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Flame className="w-24 h-24 lg:w-40 lg:h-40 text-royal-500/60 stroke-[1.2]" aria-hidden="true" />
              <span className="stencil text-[11px]">Photo coming soon</span>
            </div>
          )}
        </div>

        {/* Text layer */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 lg:absolute lg:inset-0 lg:left-1/2 lg:-translate-x-1/2 lg:w-full lg:pointer-events-none">
          <div className="lg:h-full flex flex-col lg:flex-row gap-6 lg:gap-10 py-6 lg:py-12">

            {/* Family selector */}
            <div className="lg:w-44 shrink-0 lg:pointer-events-auto">
              <p className="font-display font-black text-xl leading-tight text-white hidden lg:block">Fabrication<br />type</p>
              <div className="mt-0 lg:mt-5 flex lg:flex-col gap-2 lg:gap-1 overflow-x-auto lg:overflow-visible pb-1" role="tablist" aria-label="Product families">
                {FAMILIES.map((f, i) => (
                  <button
                    key={f.label}
                    role="tab"
                    aria-selected={i === familyIdx}
                    onClick={() => pickFamily(i)}
                    className={`whitespace-nowrap text-left px-3 py-2 lg:px-0 lg:py-1.5 min-h-[40px] font-display font-black uppercase tracking-wider text-[14px] transition-colors border lg:border-0 ${
                      i === familyIdx
                        ? 'text-white border-royal-500 bg-royal-500/15 lg:bg-transparent lg:before:content-[""] lg:before:inline-block lg:before:w-5 lg:before:h-[2px] lg:before:bg-royal-500 lg:before:align-middle lg:before:mr-2'
                        : 'text-slate-400 border-navy-500 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Number, title, weld explanation, CTAs */}
            <div className="flex-1 lg:pointer-events-auto lg:max-w-[560px]" aria-live="polite">
              {item && (
                <div key={item.id} className="animate-fadeIn">
                  <div className="font-display font-black text-5xl sm:text-6xl lg:text-[4.5rem] leading-[0.9] text-white">
                    {pad((count ? itemIdx % count : 0) + 1)}
                  </div>
                  <p className="mt-3 stencil text-[11px] font-bold text-royal-400">{item.category.split('(')[0].trim()}{item.badge ? ` · ${item.badge}` : ''}</p>
                  <h2 className="mt-2 font-display font-black text-3xl sm:text-4xl lg:text-[3.1rem] leading-[1.02] text-white normal-case [text-shadow:0_2px_18px_rgba(0,0,0,.85)]">
                    {shortName(item.name)}
                  </h2>

                  <div className="mt-4 border-l-4 border-royal-500 bg-navy-900/70 pl-4 pr-3 py-3 max-w-md">
                    <p className="stencil text-[10px] text-royal-400 inline-flex items-center gap-1.5"><Flame className="w-3.5 h-3.5" aria-hidden="true" /> How it is welded</p>
                    <p className="mt-1 text-[15px] font-bold text-white leading-relaxed">{family.weld}</p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button type="button" onClick={() => onViewDetails?.(item)} className="btn-forge cut-corner-sm px-6 py-3.5">
                      <span>View details</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <a href="#quote-builder" className="btn-steel px-6 py-3.5">
                      <Calculator className="w-4 h-4 text-royal-500" aria-hidden="true" />
                      <span>Custom quote</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Index 01–05 on the right edge (large screens) */}
          {count > 1 && (
            <ol className="hidden lg:flex flex-col items-end gap-3 absolute right-8 top-1/2 -translate-y-1/2 pointer-events-auto" aria-label="Choose product">
              {items.map((p, i) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setItemIdx(i)}
                    aria-label={`Show ${shortName(p.name)}`}
                    aria-current={i === itemIdx % count}
                    className={`font-display font-bold text-lg tracking-wider transition-colors ${i === itemIdx % count ? 'text-white' : 'text-slate-500 hover:text-slate-200'}`}
                  >
                    {pad(i + 1)}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Spec bar */}
      <div className="relative z-20 border-t border-white/10 bg-navy-950/85 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 md:grid-cols-5 lg:grid-cols-[1fr_1.6fr_1.6fr_1.4fr_auto] gap-x-6 gap-y-4 items-center">
          <div>
            <p className="stencil text-[10px] text-royal-400">From</p>
            <p className="mt-1 font-display font-black text-xl sm:text-2xl text-white leading-tight">{price}</p>
          </div>
          <div className="md:border-l md:border-white/10 md:pl-6">
            <p className="stencil text-[10px] text-slate-400">Material</p>
            <p className="mt-1 font-display font-extrabold text-base sm:text-lg text-white leading-tight line-clamp-2">{firstPart(item?.materialGauge, 52, false)}</p>
          </div>
          <div className="md:border-l md:border-white/10 md:pl-6">
            <p className="stencil text-[10px] text-slate-400">Size</p>
            <p className="mt-1 font-display font-extrabold text-base sm:text-lg text-white leading-tight line-clamp-2">{firstPart(item?.dimensions, 48)}</p>
          </div>
          <div className="md:border-l md:border-white/10 md:pl-6">
            <p className="stencil text-[10px] text-slate-400">Finish</p>
            <p className="mt-1 font-display font-extrabold text-base sm:text-lg text-white leading-tight line-clamp-2">{firstPart(item?.finish, 40)}</p>
          </div>
          <div className="col-span-2 md:col-span-5 lg:col-span-1 flex items-center gap-2 justify-between lg:justify-end">
            <a
              href={getWhatsAppInquiryUrl(item ? `Hello Lutwama Metal Works, I would like a quote for: ${shortName(item.name)}.` : 'Hello Lutwama Metal Works, I would like a quote.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp btn-sm min-h-[44px]"
            >
              <WhatsAppIcon className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
            {count > 1 && (
              <span className="flex gap-1">
                <button type="button" onClick={() => go(-1)} aria-label="Previous product" className="h-11 w-11 inline-flex items-center justify-center border border-white/20 hover:border-royal-500 hover:text-royal-400"><ChevronUp className="w-5 h-5 hidden lg:block" /><ArrowLeft className="w-5 h-5 lg:hidden" /></button>
                <button type="button" onClick={() => go(1)} aria-label="Next product" className="h-11 w-11 inline-flex items-center justify-center border border-white/20 hover:border-royal-500 hover:text-royal-400"><ChevronDown className="w-5 h-5 hidden lg:block" /><ArrowRight className="w-5 h-5 lg:hidden" /></button>
              </span>
            )}
          </div>
        </div>
        <p className="sr-only">Call the master fabricator on {OFFICIAL_PHONE_RAW}</p>
      </div>

      <div className="hazard-thin" aria-hidden="true" />
    </section>
  );
}
