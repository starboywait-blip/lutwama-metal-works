import React from 'react';
import { 
  Eye, 
  ShoppingCart, 
  MessageSquare, 
  Calculator, 
  CheckCircle, 
  ShieldCheck, 
  Ruler 
} from 'lucide-react';
import ProductImage from './ProductImage';
import { useCart } from '../context/CartContext';
import { getProductWhatsAppUrl } from '../utils/whatsapp';

export default function ProductCard({ product, onViewDetails, onRequestQuote }) {
  const { addToCart } = useCart();

  const handleAddToCart = (e) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleInquireWhatsApp = (e) => {
    e.stopPropagation();
    const url = getProductWhatsAppUrl(product);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div 
      onClick={() => onViewDetails(product)}
      className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer hover:border-royal-500/50"
    >
      <div>
        {/* Product Image Box with Smart Fallback */}
        <div className="relative">
          <ProductImage
            src={product.image}
            alt={product.name}
            fallbackIcon={product.fallbackIcon}
            category={product.category}
            className="h-60 w-full"
          />

          {/* Product Badge */}
          {product.badge && (
            <span className="absolute top-3 left-3 bg-navy-800 text-white text-[11px] font-bold px-2.5 py-1 rounded-md shadow-md border border-navy-700 font-mono tracking-wider">
              {product.badge}
            </span>
          )}

          {/* Quick View Pill on Hover */}
          <div className="absolute inset-0 bg-navy-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <span className="bg-white/95 text-navy-800 text-xs font-bold px-3 py-2 rounded-xl shadow-lg flex items-center gap-1.5 transform translate-y-2 group-hover:translate-y-0 transition-transform">
              <Eye className="w-4 h-4 text-royal-600" />
              <span>Quick Specifications</span>
            </span>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-5">
          {/* Category Tag */}
          <div className="text-[11px] font-bold uppercase tracking-wider text-royal-600 mb-1">
            {product.category}
          </div>

          {/* Product Title */}
          <h3 className="font-extrabold text-slate-900 text-base group-hover:text-royal-600 transition-colors line-clamp-2 min-h-[44px]">
            {product.name}
          </h3>

          {/* Key Specs Pill */}
          <div className="mt-3 space-y-1.5 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <div className="flex items-start gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-royal-600 shrink-0 mt-0.5" />
              <span className="line-clamp-1"><strong>Gauge:</strong> {product.materialGauge}</span>
            </div>
            <div className="flex items-start gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-royal-600 shrink-0 mt-0.5" />
              <span className="line-clamp-1"><strong>Size:</strong> {product.dimensions}</span>
            </div>
          </div>

          {/* Price */}
          <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
            <div>
              <span className="text-[10px] uppercase font-mono text-slate-600 block">Kampala Workshop Price</span>
              <span className="text-lg font-black text-navy-800 tracking-tight">
                {product.priceFormatted}
              </span>
            </div>
            {product.isQuoteBased && (
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                Site Measured
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-5 pt-0 space-y-2">
        {product.isQuoteBased ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRequestQuote(product);
            }}
            className="w-full inline-flex items-center justify-center gap-2 bg-navy-800 hover:bg-navy-900 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-colors shadow-sm"
          >
            <Calculator className="w-3.5 h-3.5 text-royal-500" />
            <span>Request Structure Quote</span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleAddToCart}
              className="inline-flex items-center justify-center gap-1.5 bg-royal-600 hover:bg-royal-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all shadow-sm shadow-royal-600/20 active:scale-95"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add to Cart</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails(product);
              }}
              className="inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2.5 px-3 rounded-xl transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-slate-600" />
              <span>Details</span>
            </button>
          </div>
        )}

        {/* WhatsApp Instant Inquire Button */}
        <button
          onClick={handleInquireWhatsApp}
          className="w-full inline-flex items-center justify-center gap-1.5 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 font-bold text-xs py-2 rounded-xl transition-colors"
          title="Direct WhatsApp chat with Lutwama Metal Works"
        >
          <MessageSquare className="w-3.5 h-3.5 text-green-600 fill-current" />
          <span>Inquire via WhatsApp</span>
        </button>
      </div>
    </div>
  );
}
