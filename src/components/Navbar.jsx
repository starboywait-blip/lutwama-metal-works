import React, { useState } from 'react';
import { 
  Wrench, 
  ShoppingCart, 
  Menu, 
  X, 
  Calculator, 
  ShieldCheck, 
  PhoneCall,
  Database
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { OFFICIAL_PHONE_RAW } from '../utils/whatsapp';

export default function Navbar({ onOpenQuoteModal, onOpenAdmin }) {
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
    <header className="sticky top-0 z-40 bg-navy-800 text-white shadow-lg border-b border-navy-700/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Brand Logo */}
          <a href="#home" className="flex items-center gap-3 group focus:outline-none">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-royal-500 to-royal-700 flex items-center justify-center text-white shadow-md shadow-royal-600/30 group-hover:scale-105 transition-transform border border-blue-400/30">
              <Wrench className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-white group-hover:text-blue-300 transition-colors uppercase">
                  Lutwama <span className="text-royal-500 text-blue-400">Metal Works</span>
                </span>
              </div>
              <p className="text-[10px] text-slate-300 font-mono tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-blue-400" />
                PRECISION FABRICATION • KAMPALA
              </p>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="px-3 py-2 text-sm font-medium text-slate-200 hover:text-white hover:bg-navy-700/60 rounded-lg transition-all"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right Action Icons & Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Admin Database Portal Button */}
            <button
              onClick={onOpenAdmin}
              className="p-2.5 rounded-xl bg-navy-900 hover:bg-navy-700 text-blue-300 hover:text-white border border-navy-700 transition-all flex items-center gap-1.5 text-xs font-semibold"
              title="Open Workshop SQLite Database & Orders Admin"
            >
              <Database className="w-4 h-4 text-royal-500" />
              <span className="hidden xl:inline">Admin DB</span>
            </button>

            {/* Shopping Cart Button */}
            <button
              onClick={openCart}
              className="relative p-2.5 rounded-xl bg-navy-900 hover:bg-navy-700 text-slate-200 hover:text-white border border-navy-700 transition-all flex items-center gap-2 group"
              aria-label="View Shopping Cart"
            >
              <ShoppingCart className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
              <span className="hidden sm:inline text-xs font-semibold">Cart</span>
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-royal-600 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-navy-800 animate-pulse">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Request a Quote Button */}
            <a
              href="#quote-builder"
              className="hidden sm:inline-flex items-center gap-2 bg-royal-600 hover:bg-royal-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl transition-all shadow-md shadow-royal-600/25 hover:shadow-lg hover:shadow-royal-600/40 border border-blue-400/30"
            >
              <Calculator className="w-4 h-4" />
              <span>Request a Quote</span>
            </a>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2.5 rounded-xl bg-navy-900 text-slate-200 hover:text-white hover:bg-navy-700 transition-colors border border-navy-700"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-navy-900 border-t border-navy-700 px-4 pt-3 pb-6 space-y-2 animate-fadeIn">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-base font-medium text-slate-200 hover:text-white hover:bg-navy-800 transition-colors"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-3 border-t border-navy-700 flex flex-col gap-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="w-full inline-flex items-center justify-center gap-2 bg-navy-800 hover:bg-navy-700 text-blue-300 text-sm font-semibold py-2.5 rounded-xl border border-navy-700 transition-all"
            >
              <Database className="w-4 h-4 text-royal-500" />
              <span>Workshop Database & Orders Portal</span>
            </button>
            <a
              href="#quote-builder"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 bg-royal-600 hover:bg-royal-700 text-white text-sm font-bold py-3 rounded-xl transition-all"
            >
              <Calculator className="w-4 h-4" />
              <span>Request a Custom Quote</span>
            </a>
            <a
              href={`tel:${OFFICIAL_PHONE_RAW}`}
              className="w-full inline-flex items-center justify-center gap-2 bg-navy-800 hover:bg-navy-700 text-blue-300 text-sm font-semibold py-3 rounded-xl border border-navy-700 transition-all"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Call Workshop: 0705 311 635</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
