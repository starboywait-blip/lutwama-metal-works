import WhatsAppIcon from './WhatsAppIcon';
import React, { useState } from 'react';
import { 
  X, 
  ShoppingCart, 

  ShieldCheck, 
  Ruler, 
  Layers, 
  Truck, 
  MapPin, 
  Check, 
  Plus, 
  Minus 
} from 'lucide-react';
import ProductImage from './ProductImage';
import { useCart } from '../context/CartContext';
import { getProductWhatsAppUrl, OFFICIAL_PHONE } from '../utils/whatsapp';

export default function ProductDetailModal({ product, isOpen, onClose, onRequestQuote }) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  if (!isOpen || !product) return null;

  const handleAddToCart = () => {
    addToCart(product, quantity);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleWhatsApp = () => {
    const url = getProductWhatsAppUrl(product);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy-900/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      {/* Click outside backdrop */}
      <div className="fixed inset-0" onClick={onClose}></div>

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-none max-w-3xl w-full overflow-hidden shadow-industrial border border-slate-200 z-10 max-h-[90vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <span className="text-[11px] font-mono uppercase text-royal-600 font-bold tracking-wider">
              {product.category}
            </span>
            <h2 className="text-xl font-extrabold text-navy-800 line-clamp-1">
              {product.name}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-none text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            
            {/* Image display */}
            <div className="rounded-none overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
              <ProductImage eager
                src={product.image}
                alt={product.name}
                fallbackIcon={product.fallbackIcon}
                category={product.category}
                className="h-72 w-full"
              />
              <div className="p-3 bg-slate-50 text-[11px] text-slate-500 border-t border-slate-200 flex items-center justify-between font-mono">
                <span>Location: Kibuye Yard</span>
                <span>Finish: Red Oxide Dip</span>
              </div>
            </div>

            {/* Price & Summary */}
            <div className="space-y-4">
              <div className="bg-forge-50 p-4 rounded-none border border-forge-100">
                <span className="text-xs uppercase font-mono text-royal-700 font-bold block">
                  Kampala Workshop Price
                </span>
                <div className="text-2xl sm:text-3xl font-black text-navy-800 mt-0.5">
                  {product.priceFormatted}
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  Inclusive of red oxide rust-prevention base treatment & standard precision joints.
                </p>
              </div>

              {/* Short description */}
              <p className="text-sm text-slate-700 leading-relaxed">
                {product.shortDescription}
              </p>

              {/* Quantity selector & Add to cart */}
              {!product.isQuoteBased ? (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-bold text-slate-700 uppercase">Quantity:</span>
                    <div className="flex items-center border border-slate-300 rounded-none overflow-hidden bg-white">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-4 py-1.5 font-bold text-sm text-navy-800 min-w-[2.5rem] text-center">
                        {quantity}
                      </span>
                      <button
                        onClick={() => setQuantity(quantity + 1)}
                        className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={handleAddToCart}
                      className="inline-flex items-center justify-center gap-2 bg-royal-500 hover:bg-royal-400 text-navy-950 font-bold text-sm py-3 px-4 rounded-none transition-all shadow-industrial active:scale-95"
                    >
                      {addedNotice ? (
                        <>
                          <Check className="w-4 h-4 text-green-300" />
                          <span>Added to Cart!</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="w-4 h-4" />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleWhatsApp}
                      className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-sm py-3 px-4 rounded-none transition-colors shadow-industrial"
                    >
                      <WhatsAppIcon className="w-4 h-4 fill-current" />
                      <span>WhatsApp Order</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 pt-2">
                  <button
                    onClick={() => {
                      onClose();
                      onRequestQuote(product);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 bg-royal-500 hover:bg-royal-400 text-navy-950 font-bold text-sm py-3 px-4 rounded-none transition-colors shadow-industrial"
                  >
                    <span>Request Custom Site Measurement</span>
                  </button>
                  <button
                    onClick={handleWhatsApp}
                    className="w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-sm py-3 px-4 rounded-none transition-colors shadow-industrial"
                  >
                    <WhatsAppIcon className="w-4 h-4 fill-current" />
                    <span>Inquire Structure via WhatsApp</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Full Technical Specifications */}
          <div className="border-t border-slate-200 pt-6 space-y-4">
            <h3 className="font-extrabold text-navy-800 text-base flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-royal-600" />
              <span>Steel Engineering Specifications</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-none border border-slate-200">
                <span className="text-slate-600 font-mono text-[10px] uppercase block">Material & Gauge</span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">{product.materialGauge}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-none border border-slate-200">
                <span className="text-slate-600 font-mono text-[10px] uppercase block">Dimensions & Spans</span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">{product.dimensions}</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-none border border-slate-200 sm:col-span-2">
                <span className="text-slate-600 font-mono text-[10px] uppercase block">Protective Finish Coating</span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">{product.finish}</span>
              </div>
            </div>

            {product.specifications && (
              <div className="bg-slate-50 rounded-none p-4 border border-slate-200">
                <h4 className="font-bold text-xs uppercase text-slate-700 tracking-wider mb-2 font-mono">
                  Detailed Component Breakdown
                </h4>
                <div className="divide-y divide-slate-200 text-xs">
                  {product.specifications.map((spec, i) => (
                    <div key={i} className="py-2 flex flex-col sm:flex-row justify-between sm:items-center gap-1">
                      <span className="text-slate-600 font-medium">{spec.label}:</span>
                      <span className="font-bold text-slate-900 sm:text-right">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-xs text-slate-600 leading-relaxed bg-slate-100/70 p-4 rounded-none border border-slate-200">
              <h4 className="font-bold text-slate-800 mb-1">Fabricator's Note:</h4>
              <p>{product.fullDescription}</p>
            </div>
          </div>

          {/* Delivery & Pickup Info */}
          <div className="bg-forge-50 p-4 rounded-none border border-forge-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-none bg-forge-100 text-royal-700 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-navy-800">Workshop Pickup: Kibuye–Entebbe Rd, Kampala</p>
                <p className="text-slate-600 text-[11px]">Direct inspection before loading. Site delivery available across Kampala & Wakiso.</p>
              </div>
            </div>
            <a
              href={`tel:+256705311635`}
              className="font-bold text-royal-600 hover:text-royal-800 underline shrink-0"
            >
              Call {OFFICIAL_PHONE}
            </a>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-none text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors"
          >
            Close Details
          </button>
        </div>

      </div>
    </div>
  );
}
