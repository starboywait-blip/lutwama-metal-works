import WhatsAppIcon from './WhatsAppIcon';
import React from 'react';
import {
  Eye,
  ShoppingCart,
  Calculator,
  CheckCircle
} from 'lucide-react';
import ProductGallery from './ProductGallery';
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
      className="group bg-white border border-slate-300 border-t-4 border-t-navy-900 hover:border-royal-600 hover:border-t-royal-600 hover:shadow-industrial-hover transition-all duration-200 flex flex-col justify-between cursor-pointer"
    >
      <div>
        {/* Product Image Box with Smart Fallback */}
        <div className="relative overflow-hidden">
          <ProductGallery product={product} className="h-56 w-full" />
        </div>

        {/* Content Section */}
        <div className="p-5">
          {/* Category Tag */}
          <div className="font-mono text-[11px] font-medium uppercase tracking-stencil text-royal-600 mb-1.5">
            {product.category}
          </div>

          {/* Product Title */}
          <h3 className="font-display font-bold text-navy-900 text-xl leading-tight group-hover:text-royal-600 transition-colors">
            <a href={`/products/${encodeURIComponent(product.id)}`} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey){e.stopPropagation();return;}e.preventDefault();e.stopPropagation();onViewDetails(product);}}>{product.name}</a>
          </h3>

          {/* Price */}
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-stencil text-slate-600">Kampala Workshop Price</span>
              {product.isQuoteBased && (
                <span className="font-mono text-[10px] font-medium uppercase tracking-stencil text-navy-900 border border-navy-900 px-2 py-0.5">
                  Site Measured
                </span>
              )}
            </div>
            <div className="mt-1 font-display text-3xl font-black leading-none text-navy-900">
              {product.priceFormatted}
            </div>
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
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-navy-900 hover:bg-royal-600 text-white font-display font-bold uppercase tracking-wider text-sm px-3 transition-colors"
          >
            <Calculator className="w-4 h-4 text-royal-400 group-hover:text-white" aria-hidden="true" />
            <span>Request Structure Quote</span>
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleAddToCart}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-royal-600 hover:bg-royal-500 hover:text-navy-900 text-white font-display font-bold uppercase tracking-wider text-sm px-3 transition-colors active:bg-royal-700"
            >
              <ShoppingCart className="w-4 h-4" aria-hidden="true" />
              <span>Add to Cart</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onViewDetails(product);
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 border-2 border-navy-900 text-navy-900 hover:bg-navy-900 hover:text-white font-display font-bold uppercase tracking-wider text-sm px-3 transition-colors"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>Details</span>
            </button>
          </div>
        )}

        {/* WhatsApp Instant Inquire Button */}
        <button
          onClick={handleInquireWhatsApp}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 border-2 border-green-700 text-green-800 hover:bg-green-700 hover:text-white font-display font-bold uppercase tracking-wider text-sm transition-colors"
          title="Direct WhatsApp chat with Lutwama Metal Works"
        >
          <WhatsAppIcon className="w-4 h-4 fill-current" aria-hidden="true" />
          <span>Inquire via WhatsApp</span>
        </button>
      </div>
    </div>
  );
}
