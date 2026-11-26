import React, { useState, useEffect, useMemo } from 'react';
import { Search, SlidersHorizontal, Layers, Check, ShieldCheck } from 'lucide-react';
import ProductCard from './ProductCard';
import { CATEGORIES, PRODUCTS as DEFAULT_PRODUCTS } from '../data/products';

export default function Catalog({ onViewDetails, onRequestQuote }) {
  const [productsList, setProductsList] = useState(DEFAULT_PRODUCTS);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setProductsList(data);
        }
      })
      .catch(err => {
        console.warn('Using local catalog products fallback:', err);
      });
  }, []);

  const filteredProducts = useMemo(() => {
    return productsList.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.materialGauge.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    }).sort((a, b) => {
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return 0; // default featured
    });
  }, [productsList, selectedCategory, searchQuery, sortBy]);

  return (
    <section id="catalog" className="bg-white py-16 lg:py-24 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-royal-600 text-xs font-bold uppercase tracking-wider mb-3 border border-blue-100">
            <ShieldCheck className="w-4 h-4 text-royal-600" />
            <span>Heavy-Duty Fabricated Catalog</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-navy-800 tracking-tight">
            Precision Metalwork & Structural Steel
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed">
            All items are fabricated in our workshop along Kibuye–Entebbe Road using certified heavy mild steel and anti-rust red oxide primer. Standard products can be added directly to cart; architectural structures include on-site measurement consultations.
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 mb-8 space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Search Input */}
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search gates, burglar bars, tables, trusses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-600 transition-all text-slate-800 placeholder-slate-400"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-600"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 w-full md:w-auto justify-end">
              <SlidersHorizontal className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-white border border-slate-300 text-xs sm:text-sm text-slate-800 py-2 px-3 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-500/20 focus:border-royal-600 transition-all"
              >
                <option value="featured">Featured / Best Sellers</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Alphabetical</option>
              </select>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-2 no-scrollbar">
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-navy-800 text-white shadow-sm border border-navy-700'
                      : 'bg-white text-slate-700 hover:bg-slate-200/80 border border-slate-200'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 text-blue-400" />}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Count & Notice */}
        <div className="flex items-center justify-between text-xs text-slate-500 mb-6 px-1">
          <span>
            Showing <strong className="text-navy-800 font-bold">{filteredProducts.length}</strong> fabricated item{filteredProducts.length === 1 ? '' : 's'}
          </span>
          <span className="font-mono text-[11px] text-royal-600">
            Kibuye–Entebbe Rd Workshop Stock
          </span>
        </div>

        {/* Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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
          <div className="bg-slate-50 rounded-2xl p-12 text-center border border-dashed border-slate-300">
            <Layers className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No matching fabrication items found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              We fabricate any custom metal structure to your exact specifications. Contact our Kibuye workshop or request a custom quote.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  setSearchQuery("");
                }}
                className="bg-navy-800 text-white text-xs font-bold px-4 py-2 rounded-xl"
              >
                Reset Filters
              </button>
              <a
                href="#quote-builder"
                className="bg-royal-600 text-white text-xs font-bold px-4 py-2 rounded-xl"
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
