import WhatsAppIcon from './WhatsAppIcon';
import React, { useState, useRef } from 'react';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ShoppingBag, 
  ArrowRight, 
  CheckCircle, 

  Truck, 
  MapPin, 
  CreditCard, 
  Phone, 
  ShieldCheck 
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatUGX } from '../utils/formatCurrency';
import { getOrderWhatsAppUrl, OFFICIAL_PHONE } from '../utils/whatsapp';

export default function CartDrawer() {
  const { 
    cartItems, 
    isCartOpen, 
    closeCart, 
    updateQuantity, 
    removeFromCart, 
    clearCart, 
    subtotal 
  } = useCart();

  const [step, setStep] = useState('cart'); // 'cart', 'checkout', 'success'
  const [deliveryOption, setDeliveryOption] = useState('pickup'); // 'pickup' or 'delivery'
  const [paymentMethod, setPaymentMethod] = useState('MTN Mobile Money');
  const [customerData, setCustomerData] = useState({
    name: '',
    phone: '',
    address: '',
    notes: ''
  });
  const [orderRef, setOrderRef] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const pending = useRef(false);
  const request = useRef(null);

  if (!isCartOpen) return null;

  const deliveryFee = deliveryOption === 'delivery' ? 50000 : 0;
  const totalAmount = subtotal + deliveryFee;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setCustomerData(prev => ({ ...prev, [name]: value }));
  };

  // Sends the order to the server. The server looks up the real prices itself,
  // so only product ids and quantities are sent. Returns { orderId, total } or { error }.
  const saveOrderToDatabase = async () => {
    try {
      const payload = {
          customer_name: customerData.name,
          customer_phone: customerData.phone,
          delivery_address: customerData.address,
          fulfillment_type: deliveryOption,
          payment_method: paymentMethod,
          notes: customerData.notes,
          items: cartItems.map(it => ({ id: it.id, quantity: it.quantity }))
      };
      const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload))))).map(x=>x.toString(16).padStart(2,'0')).join('');
      if (!request.current || request.current.fingerprint !== fingerprint) {
        let previous;try{previous=JSON.parse(sessionStorage.getItem('lmw_pending_order'));}catch{}
        request.current = previous?.fingerprint===fingerprint && previous?.key ? previous : { fingerprint, key: crypto.randomUUID() };
        try{sessionStorage.setItem('lmw_pending_order',JSON.stringify(request.current));}catch{}
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, request_id: request.current.key })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: data.error || 'Could not save your order.' };
      }
      return { orderId: data.orderId, total: data.total, items: data.items };
    } catch (err) {
      console.warn('Order could not be saved.');
      return { error: 'Could not reach the server.' };
    }
  };

  const shareReceipt = (saved) => {
    const url = getOrderWhatsAppUrl(saved.items, saved.customer, saved.total,
      saved.delivery, saved.payment, saved.orderId);
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const submitOrder = async (share = false) => {
    if (receipt) { if (share) shareReceipt(receipt); return; }
    if (pending.current) return;
    if (!customerData.name.trim() || !customerData.phone.trim() ||
        (deliveryOption === 'delivery' && !customerData.address.trim())) {
      alert('Enter your name, telephone and delivery address if required.'); return;
    }
    pending.current = true; setIsSubmitting(true);
    try {
      const saved = await saveOrderToDatabase();
      if (!saved.orderId || !Array.isArray(saved.items)) { alert(saved.error || 'Order not confirmed. Please retry.'); return; }
      const record = { ...saved, customer: { ...customerData }, delivery: deliveryOption, payment: paymentMethod };
      setReceipt(record); setOrderRef(saved.orderId); setStep('success'); clearCart();
      try{sessionStorage.removeItem('lmw_pending_order');}catch{}
      if (share) shareReceipt(record);
    } finally { pending.current = false; setIsSubmitting(false); }
  };
  const handleWhatsAppOrder = () => submitOrder(true);
  const handlePlaceOrder = (e) => { e.preventDefault(); return submitOrder(false); };

  const handleReset = () => {
    setReceipt(null); request.current = null;
    setStep('cart');
    closeCart();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fadeIn">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-navy-900/70 backdrop-blur-sm transition-opacity"
        onClick={step === 'success' ? handleReset : closeCart}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-industrial flex flex-col justify-between border-l border-slate-200">
          
          {/* Header */}
          <div className="p-5 border-b border-slate-200 bg-navy-800 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-none bg-royal-600 flex items-center justify-center text-white">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight">
                  {step === 'cart' && 'Your Shopping Cart'}
                  {step === 'checkout' && 'Uganda Checkout'}
                  {step === 'success' && 'Order received'}
                </h2>
                <p className="text-[11px] text-slate-300 font-mono">
                  {step === 'success' ? receipt?.items.length ?? 0 : cartItems.length} product line(s)
                </p>
              </div>
            </div>
            <button
              onClick={step === 'success' ? handleReset : closeCart}
              className="p-2 rounded-none text-slate-300 hover:text-white hover:bg-navy-700 transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            
            {/* STEP 1: CART ITEMS LIST */}
            {step === 'cart' && (
              <>
                {cartItems.length === 0 ? (
                  <div className="text-center py-16 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                      <ShoppingBag className="w-8 h-8" />
                    </div>
                    <h3 className="font-bold text-slate-800 text-base">Your cart is empty</h3>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto">
                      Browse our heavy-duty gates, security doors, burglar bars, and metallic furniture in the catalog.
                    </p>
                    <button
                      onClick={step === 'success' ? handleReset : closeCart}
                      className="bg-royal-500 hover:bg-royal-400 text-navy-950 font-bold text-xs px-5 py-2.5 rounded-none transition-colors"
                    >
                      Browse Products
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 p-3 bg-slate-50 rounded-none border border-slate-200"
                      >
                        {/* Thumbnail */}
                        <div className="w-16 h-16 rounded-none bg-navy-800 overflow-hidden shrink-0 flex items-center justify-center text-white">
                          <img
                            src={item.image}
                            alt={item.name}
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                            className="w-full h-full object-cover"
                          />
                          <span className="text-[9px] font-mono p-1 text-center font-bold">LMW STEEL</span>
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 truncate">
                            {item.name}
                          </h4>
                          <span className="text-xs font-black text-royal-600 font-mono block mt-0.5">
                            {formatUGX(item.price)}
                          </span>

                          {/* Quantity Controls */}
                          <div className="flex items-center gap-3 mt-2">
                            <div className="flex items-center border border-slate-300 rounded-lg bg-white">
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                className="px-2 py-0.5 text-slate-600 hover:bg-slate-100"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 py-0.5 text-xs font-bold text-navy-800">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="px-2 py-0.5 text-slate-600 hover:bg-slate-100"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="text-slate-400 hover:text-red-600 transition-colors"
                              title="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Item Total */}
                        <div className="text-right">
                          <span className="text-xs font-extrabold text-navy-800 block">
                            {formatUGX(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* STEP 2: CHECKOUT DETAILS */}
            {step === 'checkout' && (
              <div className="space-y-5 animate-fadeIn">
                {/* Fulfillment Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 font-mono">
                    1. Choose Fulfillment Method
                  </label>
                  <div className="space-y-2">
                    <label
                      onClick={() => setDeliveryOption('pickup')}
                      className={`flex items-start gap-3 p-3 rounded-none border cursor-pointer transition-all ${
                        deliveryOption === 'pickup'
                          ? 'border-royal-600 bg-forge-50'
                          : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="fulfillment"
                        checked={deliveryOption === 'pickup'}
                        onChange={() => setDeliveryOption('pickup')}
                        className="mt-0.5 text-royal-600"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 font-bold text-xs text-navy-800">
                          <MapPin className="w-3.5 h-3.5 text-royal-600" />
                          <span>Workshop Pickup (Kibuye–Entebbe Rd, Kampala)</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Free. Inspect and load directly at our workshop.
                        </p>
                      </div>
                    </label>

                    <label
                      onClick={() => setDeliveryOption('delivery')}
                      className={`flex items-start gap-3 p-3 rounded-none border cursor-pointer transition-all ${
                        deliveryOption === 'delivery'
                          ? 'border-royal-600 bg-forge-50'
                          : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="fulfillment"
                        checked={deliveryOption === 'delivery'}
                        onChange={() => setDeliveryOption('delivery')}
                        className="mt-0.5 text-royal-600"
                      />
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-bold text-xs text-navy-800">
                            <Truck className="w-3.5 h-3.5 text-royal-600" />
                            <span>Delivery & On-Site Installation (Kampala / Wakiso)</span>
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Flat rate UGX 50,000 for standard truck delivery + anchoring quote.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Customer Details Form */}
                <div className="space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 font-mono">
                    2. Your Contact Information
                  </label>
                  <div>
                    <input
                      type="text"
                      name="name"
                      value={customerData.name}
                      onChange={handleInputChange}
                      placeholder="Your Full Name *"
                      required
                      className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-none text-slate-800 focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                    />
                  </div>
                  <div>
                    <input
                      type="tel"
                      name="phone"
                      value={customerData.phone}
                      onChange={handleInputChange}
                      placeholder="Uganda Phone (e.g. 0705 311 635) *"
                      required
                      className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-none text-slate-800 focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      name="address"
                      value={customerData.address}
                      onChange={handleInputChange}
                      placeholder="Delivery Site / Landmark (e.g., Lubowa, Makindye, Naalya)"
                      className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-none text-slate-800 focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                    />
                  </div>
                  <div>
                    <textarea
                      name="notes"
                      rows="2"
                      value={customerData.notes}
                      onChange={handleInputChange}
                      placeholder="Special instructions (e.g., custom color, left-hand swing door, specific gate rollers)"
                      className="w-full p-2.5 text-xs bg-slate-50 border border-slate-300 rounded-none text-slate-800 focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                    ></textarea>
                  </div>
                </div>

                {/* Payment Method */}
                <p className="text-xs text-slate-600">Payment method is a preference only. No money is collected on this website. The workshop will confirm payment arrangements.</p>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2 font-mono">
                    3. Payment Preference
                  </label>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {['MTN Mobile Money', 'Airtel Money', 'Bank Transfer', 'Cash on Pickup'].map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`p-2.5 rounded-none text-left border font-semibold transition-all ${
                          paymentMethod === method
                            ? 'border-royal-600 bg-forge-50 text-navy-800 ring-1 ring-royal-600'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1.5">
                    Official Mobile Money Merchant: <strong>0705 311 635</strong> (Lutwama Metal Works).
                  </p>
                </div>
              </div>
            )}

            {/* STEP 3: SUCCESS STATE */}
            {step === 'success' && (
              <div className="text-center py-8 space-y-4 animate-fadeIn">
                <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-10 h-10" />
                </div>
                <div>
                  <span className="text-[11px] font-mono font-bold uppercase text-royal-600 bg-forge-50 px-2 py-0.5 rounded border border-forge-100">
                    Order Ref: {orderRef}
                  </span>
                  <h3 className="text-xl font-black text-navy-800 mt-2">
                    Thank You, {receipt?.customer.name || 'Customer'}!
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    Your order has been saved. The workshop will confirm availability, payment and fulfilment.
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-none border border-slate-200 text-xs text-left space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Contact Number:</span>
                    <span className="font-bold text-navy-800">{receipt?.customer.phone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fulfillment:</span>
                    <span className="font-bold text-navy-800">
                      {deliveryOption === 'delivery' ? 'Kampala Site Delivery' : 'Kibuye Workshop Pickup'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment:</span>
                    <span className="font-bold text-navy-800">{paymentMethod}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                    <span className="font-bold text-slate-800">Total UGX:</span>
                    <span className="font-black text-royal-600 font-mono">{formatUGX(receipt?.total ?? totalAmount)}</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={handleWhatsAppOrder}
                    className="w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-xs py-3 px-4 rounded-none transition-colors shadow-industrial"
                  >
                    <WhatsAppIcon className="w-4 h-4 fill-current" />
                    <span>Send Order Copy to WhatsApp</span>
                  </button>

                  <button
                    onClick={handleReset}
                    className="w-full text-slate-600 hover:text-slate-900 text-xs font-bold py-2.5 transition-colors"
                  >
                    Close & Return to Shop
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* Footer Subtotal & Action Bar */}
          {cartItems.length > 0 && step !== 'success' && (
            <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
              {/* Calculations */}
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Items Subtotal:</span>
                  <span className="font-semibold text-slate-800">{formatUGX(subtotal)}</span>
                </div>
                {step === 'checkout' && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Fulfillment Fee:</span>
                    <span className="font-semibold text-slate-800">
                      {deliveryOption === 'delivery' ? formatUGX(deliveryFee) : 'FREE (Pickup)'}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-base font-extrabold text-navy-800 pt-2 border-t border-slate-200">
                  <span>Total Payable:</span>
                  <span className="text-royal-600 font-mono">{formatUGX(totalAmount)}</span>
                </div>
              </div>

              {/* Action Buttons based on Step */}
              {step === 'cart' ? (
                <div className="space-y-2 pt-1">
                  <button
                    onClick={() => setStep('checkout')}
                    className="w-full inline-flex items-center justify-center gap-2 bg-royal-500 hover:bg-royal-400 text-navy-950 font-bold text-sm py-3 px-4 rounded-none transition-all shadow-industrial active:scale-95"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={step === 'success' ? handleReset : closeCart}
                    className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-800 py-1 transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  {/* WhatsApp Order Button */}
                  <button
                    onClick={handleWhatsAppOrder}
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-bold text-sm py-3 px-4 rounded-none transition-all shadow-industrial active:scale-95"
                  >
                    <WhatsAppIcon className="w-4 h-4 fill-current" />
                    <span>Send Order to WhatsApp (0705 311 635)</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setStep('cart')}
                      className="w-1/3 text-xs font-bold text-slate-600 hover:bg-slate-200 py-2.5 rounded-none transition-colors border border-slate-300"
                    >
                      Back to Cart
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={isSubmitting}
                      className="w-2/3 inline-flex items-center justify-center gap-1.5 bg-navy-800 hover:bg-navy-900 text-white font-bold text-xs py-2.5 px-3 rounded-none transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-royal-500" />
                      <span>Confirm & Store Order</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
