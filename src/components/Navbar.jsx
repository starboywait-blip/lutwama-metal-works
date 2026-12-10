import React, { useState } from 'react';
import {
  Wrench,
  ShoppingCart,
  Menu,
  X,
  Calculator,
  PhoneCall,
  ArrowUpRight
} from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useCart } from '../context/CartContext';
import { OFFICIAL_PHONE_RAW } from '../utils/whatsapp';

export default function Navbar({ onOpenQuoteModal }) {
  const openQuote = (e) => { e.preventDefault(); setMobileMenuOpen(false); onOpenQuoteModal?.(); };
  const { totalItems, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: "Home", href: "#home" },
    { label: "Shop Catalog", href: "#catalog" },
    { label: "Custom Structures", href: "#quote-builder" },
    { label: "Past Projects", href: "#projects" },
    { label: "Workshop & Contact", href: "#contact" }
  ];

  return (
    <header className="sticky top-0 z-40 bg-navy-900 text-white border-b-2 border-royal-600 shadow-[0_6px_20px_-8px_rgba(0,0,0,0.6)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[68px] sm:h-[76px] gap-2 sm:gap-3">

          {/* Brand Logo */}
          <a href="#home" className="flex items-center gap-2 sm:gap-3 group shrink-0" aria-label="Lutwama Metal Works, home">
            <div className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 bg-white rounded-md overflow-hidden flex items-center justify-center border border-royal-400/40">
              <img src="/images/logo.jpg" alt="" width="89" height="94" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <span className="block font-display font-black text-[18px] min-[400px]:text-[22px] sm:text-[28px] leading-none tracking-tight uppercase text-white whitespace-nowrap">
                Lutwama <span className="text-royal-500">Metal Works</span>
              </span>
              <p className="hidden xl:block mt-1 stencil text-[10px] text-slate-400 whitespace-nowrap">
                Precision Fabrication • Kampala
              </p>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-0 xl:gap-2" aria-label="Main">
            {navLinks.filter((l) => l.label !== "Home").map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={link.href === '#quote-builder' ? openQuote : undefined}
                className="relative whitespace-nowrap px-2 xl:px-3 py-2 font-display font-semibold uppercase tracking-wider text-[15px] xl:text-[16px] text-slate-200 hover:text-white transition-colors after:absolute after:left-2 after:right-2 after:-bottom-0.5 after:h-0.5 after:bg-royal-500 after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Action Icons & Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">

            <ThemeToggle />

            {/* Shopping Cart Button */}
            <button
              onClick={openCart}
              className="relative min-w-[40px] sm:min-w-[44px] min-h-[44px] px-2.5 sm:px-3 bg-navy-800 hover:bg-navy-700 text-slate-100 border border-navy-500 hover:border-royal-500 transition-colors inline-flex items-center justify-center gap-2 group"
              aria-label="View Shopping Cart"
            >
              <ShoppingCart className="w-5 h-5 text-royal-500" aria-hidden="true" />
              <span className="hidden sm:inline font-display font-bold uppercase tracking-wider text-[15px]">Cart</span>
              {totalItems > 0 && (
                <span className="absolute -top-2 -right-2 bg-royal-500 text-navy-900 text-[12px] font-black min-w-[22px] h-[22px] px-1 flex items-center justify-center border-2 border-navy-900">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Request a Quote Button */}
            <a
              href="#quote-builder"
              onClick={openQuote}
              className="hidden sm:inline-flex whitespace-nowrap items-center gap-2 min-h-[44px] bg-royal-600 hover:bg-royal-500 text-white hover:text-navy-900 font-display font-bold uppercase tracking-wider text-[16px] px-5 transition-colors"
            >
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>Request a Quote</span>
            </a>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden min-w-[40px] sm:min-w-[44px] min-h-[44px] inline-flex items-center justify-center bg-navy-800 text-slate-100 hover:text-white hover:bg-navy-700 transition-colors border border-navy-500"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-navy-950 border-t border-navy-600 px-4 pt-2 pb-6 max-h-[calc(100vh-68px)] overflow-y-auto">
          <nav aria-label="Mobile">
            {navLinks.map((link, i) => (
              <a
                key={link.label}
                href={link.href}
                onClick={link.href === '#quote-builder' ? openQuote : () => setMobileMenuOpen(false)}
                className="flex items-center justify-between gap-3 min-h-[52px] border-b border-navy-600 font-display font-bold uppercase tracking-wide text-[22px] text-slate-100 hover:text-royal-400 transition-colors"
              >
                <span className="flex items-baseline gap-3">
                  <span className="font-mono text-[11px] text-royal-500 tracking-stencil" aria-hidden="true">0{i + 1}</span>
                  {link.label}
                </span>
                <ArrowUpRight className="w-5 h-5 text-slate-500" aria-hidden="true" />
              </a>
            ))}
          </nav>
          <div className="pt-5 flex flex-col gap-3">
            <a
              href="#quote-builder"
              onClick={openQuote}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] bg-royal-600 hover:bg-royal-500 hover:text-navy-900 text-white font-display font-bold uppercase tracking-wider text-[17px] transition-colors"
            >
              <Calculator className="w-5 h-5" aria-hidden="true" />
              <span>Request a Custom Quote</span>
            </a>
            <a
              href={`tel:${OFFICIAL_PHONE_RAW}`}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[48px] border-2 border-slate-500 hover:border-white text-white font-display font-bold uppercase tracking-wider text-[17px] transition-colors"
            >
              <PhoneCall className="w-5 h-5 text-royal-500" aria-hidden="true" />
              <span>Call Workshop: 0705 311 635</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
