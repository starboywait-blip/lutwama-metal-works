import React, { useState, useEffect, useMemo } from 'react';
import { Search, SlidersHorizontal, Layers, Check, ShieldCheck } from 'lucide-react';
import ProductCard from './ProductCard';
import { CATEGORIES } from '../data/products';

export default function Catalog({ onViewDetails, onRequestQuote }) {
  const [productsList, setProductsList] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  const [loadState, setLoadState] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoadState('loading');
    fetch('/api/products', { signal: controller.signal })
      .then(res => { if (!res.ok) throw Error('Catalogue unavailable'); return res.json(); })
      .then(data => {
        if (!Array.isArray(data)) throw Error('Invalid catalogue');
        if (!controller.signal.aborted) { setProductsList(data); setLoadState('ready'); }
      })
      .catch(() => { if (!controller.signal.aborted) { setProductsList([]); setLoadState('error'); } });
    return () => controller.abort();
  }, [attempt]);

  const filteredProducts = useMemo(() => {
    return productsList.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.shortDescription||'').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.materialGauge||'').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    }).sort((a, b) => {
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return 0; // default featured
    });
  }, [productsList, selectedCategory, searchQuery, sortBy]);

  return (
    <section id="catalog" className="bg-concrete py-16 lg:py-24 border-b border-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Section Header */}
        <div className="max-w-3xl mb-10 lg:mb-12">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-stencil text-royal-600 mb-4">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Heavy-Duty Fabricated Catalog</span>
          </div>
          <h2 className="text-4xl sm:text-5xl lg:text-6xl text-navy-900">
            Precision Metalwork <span className="text-royal-600">&</span> Structural Steel
          </h2>
          <div className="hazard-thin w-28 mt-5" aria-hidden="true" />
          <p className="mt-5 text-slate-700 text-base sm:text-lg leading-relaxed">
            All items are fabricated in our workshop along Kibuye–Entebbe Road using certified heavy mild steel and anti-rust red oxide primer. Standard products can be added directly to cart; architectural structures include on-site measurement consultations.
          </p>
        </div>

        {/* Search & Filter Control Bar */}
        <div className="bg-navy-900 border-t-4 border-royal-600 p-4 sm:p-5 mb-8 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

            {/* Search Input */}
            <div className="relative w-full md:max-w-md">
              <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input
                type="text"
                aria-label="Search the catalogue"
                placeholder="Search gates, burglar bars, tables, trusses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] pl-11 pr-16 py-2.5 text-base bg-navy-800 border border-navy-500 text-white placeholder-slate-400 focus:outline-none focus:border-royal-500 focus:ring-2 focus:ring-royal-500/40 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[44px] px-3 font-mono text-[11px] font-medium uppercase tracking-stencil text-royal-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-3 w-full md:w-auto">
              <SlidersHorizontal className="w-5 h-5 text-royal-400 shrink-0" aria-hidden="true" />
              <label htmlFor="catalog-sort" className="font-mono text-[11px] font-medium uppercase tracking-stencil text-slate-300 whitespace-nowrap">
                Sort By:
              </label>
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex-1 md:flex-none min-h-[44px] bg-navy-800 border border-navy-500 text-base text-white py-2 px-3 focus:outline-none focus:border-royal-500 focus:ring-2 focus:ring-royal-500/40 transition-colors"
              >
                <option value="featured">Featured / Best Sellers</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
          </div>

          {/* Category Chips: wrap onto several lines so every label stays fully readable */}
          <div className="flex flex-wrap items-stretch gap-2" role="group" aria-label="Filter by category">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] px-4 py-2 border-2 font-display font-bold uppercase tracking-wider text-sm text-left transition-colors flex items-center gap-2 max-w-full ${
                    isSelected
                      ? 'bg-royal-600 border-royal-600 text-white'
                      : 'bg-transparent border-navy-500 text-slate-200 hover:border-royal-500 hover:text-white'
                  }`}
                >
                  {isSelected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Count & Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700 mb-6">
          <span>
            Showing <strong className="font-display text-xl font-black text-navy-900 px-0.5">{filteredProducts.length}</strong> fabricated item{filteredProducts.length === 1 ? '' : 's'}
          </span>
          <span className="font-mono text-[11px] font-medium uppercase tracking-stencil text-royal-600">
            Kibuye–Entebbe Rd Workshop Stock
          </span>
        </div>

        {/* Product Grid */}
        {loadState !== 'ready' ? (<div role="status" className="bg-white p-6 text-center">{loadState === 'loading' ? 'Loading catalogue…' : <><p>Catalogue unavailable. Please try again.</p><button className="underline mt-2" onClick={() => setAttempt(v => v + 1)}>Retry</button></>}</div>) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onViewDetails={onViewDetails}
                onRequestQuote={onRequestQuote}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white p-10 sm:p-14 text-center border-2 border-dashed border-slate-400">
            <div className="w-16 h-16 mx-auto mb-4 bg-navy-900 border-2 border-royal-500 flex items-center justify-center">
              <Layers className="w-8 h-8 text-royal-400" aria-hidden="true" />
            </div>
            <h3 className="font-display text-2xl font-bold uppercase text-navy-900">No matching fabrication items found</h3>
            <p className="text-sm sm:text-base text-slate-700 mt-2 max-w-md mx-auto">
              We fabricate any custom metal structure to your exact specifications. Contact our Kibuye workshop or request a custom quote.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="min-h-[44px] bg-navy-900 hover:bg-navy-700 text-white font-display font-bold uppercase tracking-wider text-sm px-5 transition-colors"
              >
                Reset Filters
              </button>
              <a
                href="#quote-builder"
                className="min-h-[44px] inline-flex items-center bg-royal-600 hover:bg-royal-500 hover:text-navy-900 text-white font-display font-bold uppercase tracking-wider text-sm px-5 transition-colors"
              >
                Custom Quote
              </a>
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
