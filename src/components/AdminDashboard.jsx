import WhatsAppIcon from './WhatsAppIcon';
import { HomePhotoPanel, ProductPhotosPanel, ProjectsPanel, AddProductPanel } from './ContentManager';
import React, { useState, useEffect, useRef } from 'react';
import { authFetch } from '../utils/api';
import VisitorsPanel from './VisitorsPanel';
import { 
  Database, 
  ShoppingBag, 
  Calculator, 
  MessageSquare, 
  TrendingUp, 
  Layers, 
  ArrowLeft, 
  RefreshCw, 
  CheckCircle, 
  Clock, 
  Truck, 
  AlertCircle, 
  Trash2, 
  Phone, 
  Edit3, 
  Save, 
  X,
  Search,
  ExternalLink,
  LogOut,
  UserCheck,
  Upload,
  Image as ImageIcon,
  Video,
  Film,
  Copy,
  Check,
  Plus,
  Wrench
} from 'lucide-react';
import { formatUGX } from '../utils/formatCurrency';
import { WHATSAPP_NUMBER } from '../utils/whatsapp';

export default function AdminDashboard({ user, onLogout, onClose }) {
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'quotes', 'products', 'media', 'messages'
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    activeOrders: 0,
    pendingQuotes: 0,
    unreadMessages: 0,
    totalProducts: 0
  });

  const [orders, setOrders] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [products, setProducts] = useState([]);
  const [messages, setMessages] = useState([]);
  const [mediaList, setMediaList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderFilter, setOrderFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Editing product price state
  const [editingProductId, setEditingProductId] = useState(null);
  const [editPrice, setEditPrice] = useState('');

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState('');
  const [copiedUrl, setCopiedUrl] = useState('');
  const fileInputRef = useRef(null);
  const productFileRef = useRef(null);
  const [activeUploadProductId, setActiveUploadProductId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, ordersRes, quotesRes, productsRes, messagesRes, mediaRes] = await Promise.all([
        authFetch('/api/stats').then(async r => { if (!r.ok) throw Error(`Dashboard request failed (${r.status})`); return r.json(); }),
        authFetch('/api/orders').then(async r => { if (!r.ok) throw Error(`Dashboard request failed (${r.status})`); return r.json(); }),
        authFetch('/api/quotes').then(async r => { if (!r.ok) throw Error(`Dashboard request failed (${r.status})`); return r.json(); }),
        authFetch('/api/admin/products').then(async r => { if (!r.ok) throw Error(`Dashboard request failed (${r.status})`); return r.json(); }),
        authFetch('/api/messages').then(async r => { if (!r.ok) throw Error(`Dashboard request failed (${r.status})`); return r.json(); }),
        authFetch('/api/media').then(async r => { if (!r.ok) throw Error(`Dashboard request failed (${r.status})`); return r.json(); })
      ]);

      setStats(statsRes && !statsRes.error ? statsRes : {});
      // If a request was rejected (e.g. session expired) the body is an error object, not a list.
      const list = (v) => (Array.isArray(v) ? v : []);
      setOrders(list(ordersRes));
      setQuotes(list(quotesRes));
      setProducts(list(productsRes));
      setMessages(list(messagesRes));
      setMediaList(list(mediaRes));
    } catch (err) {
      console.error('Failed to load database data:', err);
      alert('Could not refresh dashboard records. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await authFetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw Error((await res.json().catch(()=>({}))).error || `Request failed (${res.status}).`);
      if (res.ok) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
        authFetch('/api/stats').then(r => r.json()).then(s => !s.error && setStats(s));
      }
    } catch (err) {
      console.error('Failed to update order status:', err);
      alert(err.message || 'Operation failed.');
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm(`Delete order ${orderId}?`)) return;
    try {
      const res = await authFetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      if (!res.ok) throw Error((await res.json().catch(()=>({}))).error || `Request failed (${res.status}).`);
      if (res.ok) {
        setOrders(prev => prev.filter(o => o.id !== orderId));
        authFetch('/api/stats').then(r => r.json()).then(s => !s.error && setStats(s));
      }
    } catch (err) {
      console.error('Failed to delete order:', err);
      alert(err.message || 'Operation failed.');
    }
  };

  const handleUpdateQuoteStatus = async (quoteId, newStatus) => {
    try {
      const res = await authFetch(`/api/quotes/${quoteId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw Error((await res.json().catch(()=>({}))).error || `Request failed (${res.status}).`);
      if (res.ok) {
        setQuotes(prev => prev.map(q => q.id === quoteId ? { ...q, status: newStatus } : q));
        authFetch('/api/stats').then(r => r.json()).then(s => !s.error && setStats(s));
      }
    } catch (err) {
      console.error('Failed to update quote status:', err);
      alert(err.message || 'Operation failed.');
    }
  };

  const handleSaveProductPrice = async (productId) => {
    const numPrice = parseInt(editPrice.replace(/[^0-9]/g, ''), 10);
    if (isNaN(numPrice) || numPrice <= 0) {
      alert('Please enter a valid price in UGX');
      return;
    }
    const formatted = formatUGX(numPrice);

    try {
      const res = await authFetch(`/api/products/${productId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: numPrice, priceFormatted: formatted })
      });

      if (!res.ok) throw Error((await res.json().catch(()=>({}))).error || `Request failed (${res.status}).`);
      if (res.ok) {
        setProducts(prev => prev.map(p => p.id === productId ? { ...p, price: numPrice, priceFormatted: formatted } : p));
        setEditingProductId(null);
      }
    } catch (err) {
      console.error('Failed to update product price:', err);
      alert(err.message || 'Operation failed.');
    }
  };

  const toggleVisibility = async (p) => {
    try {
      const next = p.is_active ? 0 : 1;
      const res = await authFetch(`/api/products/${p.id}`, {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({is_active:next})});
      if (!res.ok) throw Error((await res.json().catch(()=>({}))).error || 'Visibility update failed.');
      setProducts(prev=>prev.map(x=>x.id===p.id?{...x,is_active:next}:x));
      authFetch('/api/stats').then(r=>r.json()).then(s=>!s.error&&setStats(s)).catch(()=>{});
    } catch(e){alert(e.message);}
  };

  // General File Upload Handler
  const handleFileUpload = async (e, targetProductId = null) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadNotice('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const uploadRes = await authFetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        alert(uploadData.error || 'Upload failed');
        setUploading(false);
        return;
      }

      // If a specific product was targeted, update its image in SQLite
      const prodId = targetProductId || activeUploadProductId;
      if (prodId) {
        const assignment = await authFetch(`/api/products/${prodId}/media`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: uploadData.url })
        });
        if (!assignment.ok) throw Error((await assignment.json().catch(()=>({}))).error || 'Upload saved, but product assignment failed.');

        setProducts(prev => prev.map(p => p.id === prodId ? { ...p, image: uploadData.url } : p));
        setUploadNotice(`Media assigned to product successfully!`);
      } else {
        setUploadNotice(`Media uploaded to library: ${uploadData.filename}`);
      }

      // Refresh media list
      const updatedMedia = await authFetch('/api/media').then(async r => {if(!r.ok)throw Error('Media was saved but the library could not refresh.');return r.json();});
      setMediaList(Array.isArray(updatedMedia) ? updatedMedia : []);

      setTimeout(() => setUploadNotice(''), 4000);
    } catch (err) {
      console.error('Error during upload:', err);
      alert(err.message || 'Failed to upload file to backend server.');
    } finally {
      setUploading(false);
      setActiveUploadProductId(null);
      if (e.target) e.target.value = '';
    }
  };

  // Assign existing uploaded media to product
  const handleAssignMediaToProduct = async (mediaUrl, productId) => {
    if (!productId) return;
    try {
      const res = await authFetch(`/api/products/${productId}/media`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: mediaUrl })
      });

      if (!res.ok) throw Error((await res.json().catch(()=>({}))).error || `Request failed (${res.status}).`);
      if (res.ok) {
        setProducts(prev => prev.map(p => p.id === productId ? { ...p, image: mediaUrl } : p));
        setUploadNotice(`Assigned media to product successfully!`);
        setTimeout(() => setUploadNotice(''), 3000);
      }
    } catch (err) {
      console.error('Failed to assign media:', err);
      alert(err.message || 'Operation failed.');
    }
  };

  const handleDeleteMedia = async (filename) => {
    if (!window.confirm(`Delete file ${filename}?`)) return;
    try {
      const res = await authFetch(`/api/media/${filename}`, { method: 'DELETE' });
      if (!res.ok) throw Error((await res.json().catch(()=>({}))).error || `Request failed (${res.status}).`);
      if (res.ok) {
        setMediaList(prev => prev.filter(m => m.filename !== filename));
      }
    } catch (err) {
      console.error('Failed to delete media:', err);
      alert(err.message || 'Operation failed.');
    }
  };

  const handleCopyUrl = async (url) => {
    try {await navigator.clipboard.writeText(window.location.origin + url);setCopiedUrl(url);setTimeout(() => setCopiedUrl(''), 2500);} catch {alert('Clipboard unavailable. Please copy the media URL manually.');}
  };

  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderFilter === 'All' || o.status === orderFilter;
    const matchesSearch = 
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customer_phone.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // ---- shared presentation helpers (classes only) ----
  const plate = 'bg-white border border-slate-300 shadow-industrial';
  const emptyPlate = 'bg-white border-2 border-dashed border-slate-300 p-10 sm:p-12 text-center';
  const fieldCls = 'w-full min-h-[44px] px-3 text-sm bg-white border border-slate-400 text-slate-900 focus:outline-none focus:border-royal-600 focus:ring-2 focus:ring-royal-500/30 placeholder-slate-500';
  const iconBtn = 'inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-slate-600 transition-colors';
  const stencilLabel = 'stencil text-slate-600 block';

  return (
    <div className="min-h-screen bg-concrete text-slate-800">

      {/* Hidden Global File Inputs for Uploading */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFileUpload(e, null)}
        accept="image/*,video/*"
        className="hidden"
      />
      <input
        type="file"
        ref={productFileRef}
        onChange={(e) => handleFileUpload(e, activeUploadProductId)}
        accept="image/*,video/*"
        className="hidden"
      />

      {/* Top Admin Header */}
      <header className="bg-navy-900 text-white sticky top-0 z-30 shadow-lg">
        <div className="hazard-thin" aria-hidden="true" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-12 h-12 bg-royal-600 text-white flex items-center justify-center shrink-0 border border-royal-400/60" aria-hidden="true">
              <Wrench className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div className="leading-none min-w-0">
              <h1 className="text-xl sm:text-2xl flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Lutwama Metal Works</span>
                <span className="stencil bg-royal-600 px-2 py-1 text-white font-bold tracking-wider leading-none">
                  Workshop Admin
                </span>
              </h1>
              <p className="stencil text-slate-300 normal-case tracking-wider mt-2 flex items-center gap-2">
                <span className="w-2 h-2 bg-green-400 animate-pulse" aria-hidden="true"></span>
                <span>SQLite DB & Media Server Active</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && (
              <div className="hidden xl:flex items-center gap-2 min-h-[44px] px-3 border border-navy-500 bg-navy-800 text-sm text-slate-200">
                <UserCheck className="w-4 h-4 text-royal-400" aria-hidden="true" />
                <span>Manager: <strong className="text-white">{user.name || user.username}</strong></span>
              </div>
            )}

            <button
              onClick={onClose}
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 border border-navy-500 bg-navy-800 hover:border-royal-500 text-slate-200 hover:text-white font-display font-bold uppercase tracking-wider text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Storefront</span>
            </button>

            <button
              onClick={fetchData}
              disabled={loading}
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 border border-navy-500 bg-navy-800 hover:border-royal-500 text-slate-200 hover:text-white font-display font-bold uppercase tracking-wider text-sm transition-colors disabled:opacity-70"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>

            <button
              onClick={onLogout}
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 border border-red-400/60 bg-red-500/10 hover:bg-red-600 text-red-200 hover:text-white font-display font-bold uppercase tracking-wider text-sm transition-colors"
              title="Sign out of Workshop Admin"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Log Out</span>
            </button>

            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[44px] px-3.5 bg-green-700 hover:bg-green-600 text-white font-display font-bold uppercase tracking-wider text-sm transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>

        </div>
      </header>

      {/* Global Toast Notice */}
      {uploadNotice && (
        <div role="status" className="fixed top-24 right-4 left-4 sm:left-auto sm:right-6 z-50 bg-green-700 text-white border-l-4 border-green-300 px-4 py-3 shadow-xl flex items-center gap-2.5 text-sm font-bold animate-fadeIn">
          <CheckCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{uploadNotice}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">

        {/* KPI Summary Plates */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">

          <div className={`${plate} border-l-4 border-l-royal-600 p-4 sm:p-5 flex items-start justify-between gap-2`}>
            <div className="min-w-0">
              <span className={stencilLabel}>Total Orders</span>
              <div className="font-display font-extrabold text-4xl sm:text-5xl leading-none text-navy-900 mt-2">{stats.totalOrders}</div>
              <span className="block text-xs sm:text-sm text-royal-700 font-semibold mt-2">{stats.activeOrders} active in fabrication</span>
            </div>
            <div className="hidden sm:flex w-11 h-11 bg-navy-900 text-royal-500 items-center justify-center shrink-0" aria-hidden="true">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>

          <div className={`${plate} border-l-4 border-l-royal-600 p-4 sm:p-5 flex items-start justify-between gap-2`}>
            <div className="min-w-0">
              <span className={stencilLabel}>Recorded Order Value (excl. cancelled)</span>
              <div className="font-display font-extrabold text-[1.65rem] sm:text-4xl leading-none text-navy-900 mt-2 break-words">
                {formatUGX(stats.totalRevenue)}
              </div>
              <span className="block text-xs sm:text-sm text-green-800 font-semibold mt-2">From stored customer orders</span>
            </div>
            <div className="hidden sm:flex w-11 h-11 bg-navy-900 text-royal-500 items-center justify-center shrink-0" aria-hidden="true">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          <div className={`${plate} border-l-4 border-l-royal-600 p-4 sm:p-5 flex items-start justify-between gap-2`}>
            <div className="min-w-0">
              <span className={stencilLabel}>Custom Quotes</span>
              <div className="font-display font-extrabold text-4xl sm:text-5xl leading-none text-navy-900 mt-2">{quotes.length}</div>
              <span className="block text-xs sm:text-sm text-amber-800 font-semibold mt-2">{stats.pendingQuotes} pending review</span>
            </div>
            <div className="hidden sm:flex w-11 h-11 bg-navy-900 text-royal-500 items-center justify-center shrink-0" aria-hidden="true">
              <Calculator className="w-5 h-5" />
            </div>
          </div>

          <div className={`${plate} border-l-4 border-l-royal-600 p-4 sm:p-5 flex items-start justify-between gap-2`}>
            <div className="min-w-0">
              <span className={stencilLabel}>Media & Catalog</span>
              <div className="font-display font-extrabold text-4xl sm:text-5xl leading-none text-navy-900 mt-2">{products.length}</div>
              <span className="block text-xs sm:text-sm text-slate-700 font-semibold mt-2">{mediaList.length} uploaded files</span>
            </div>
            <div className="hidden sm:flex w-11 h-11 bg-navy-900 text-royal-500 items-center justify-center shrink-0" aria-hidden="true">
              <Film className="w-5 h-5" />
            </div>
          </div>

        </div>

        {/* Tab Selector: steel bar, scrolls sideways on a phone */}
        <div className="-mx-4 sm:mx-0 bg-navy-900 overflow-x-auto" role="tablist" aria-label="Admin sections">
          <div className="flex min-w-max">
          {[
            { id: 'orders', label: 'Customer Orders', count: orders.length, icon: ShoppingBag },
            { id: 'quotes', label: 'Custom Quotes', count: quotes.length, icon: Calculator },
            { id: 'products', label: 'Product Catalog & Pricing', count: products.length, icon: Layers },
            { id: 'homephoto', label: 'Home Photo', icon: ImageIcon },
            { id: 'photos', label: 'Product Photos', icon: ImageIcon },
            { id: 'projects', label: 'Past Projects', icon: Wrench },
            { id: 'media', label: 'Media & Video Uploads', count: mediaList.length, icon: Film },
            { id: 'messages', label: 'Inquiries', count: messages.length, icon: MessageSquare },
            { id: 'visitors', label: 'Visitors', icon: TrendingUp }
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 sm:px-5 min-h-[52px] font-display font-bold uppercase tracking-wider text-sm sm:text-base flex items-center gap-2.5 whitespace-nowrap transition-colors border-b-4 ${
                  isSelected
                    ? 'bg-navy-700 text-white border-royal-500'
                    : 'text-slate-300 hover:text-white hover:bg-navy-800 border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? 'text-royal-400' : ''}`} aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`font-mono text-xs px-1.5 py-0.5 ${
                    isSelected ? 'bg-royal-600 text-white' : 'bg-navy-600 text-slate-100'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
          </div>
        </div>

        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">

            {/* Filter bar */}
            <div className={`${plate} p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
              <div className="relative w-full lg:w-96 shrink-0">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  type="text"
                  aria-label="Search orders"
                  placeholder="Search order ID, customer name, phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`${fieldCls} pl-9`}
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
                <span className="stencil text-slate-600 whitespace-nowrap pr-1">Filter Status:</span>
                {['All', 'Pending', 'In Fabrication', 'Ready for Pickup / Delivery', 'Completed', 'Cancelled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderFilter(st)}
                    aria-pressed={orderFilter === st}
                    className={`px-3.5 min-h-[44px] text-sm font-display font-bold uppercase tracking-wide whitespace-nowrap transition-colors border ${
                      orderFilter === st
                        ? 'bg-navy-900 text-white border-navy-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-navy-900 hover:text-navy-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
              <div className={emptyPlate}>
                <ShoppingBag className="w-12 h-12 text-slate-400 mx-auto mb-3" aria-hidden="true" />
                <h4 className="text-xl text-navy-900">No orders found in database</h4>
                <p className="text-sm text-slate-600 mt-1">Orders placed on the storefront will appear here instantly.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <article
                    key={order.id}
                    className={`${plate} border-l-4 border-l-royal-600`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50 border-b border-slate-200 px-4 sm:px-5 py-3">
                      <div>
                        <div className="flex flex-wrap items-baseline gap-x-3">
                          <span className="font-display font-extrabold text-2xl tracking-wide text-navy-900">
                            {order.id}
                          </span>
                          <span className="text-xs text-slate-600 font-mono">
                            {new Date(order.created_at).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700 mt-1">
                          <strong className="text-slate-900 font-bold">{order.customer_name}</strong>
                          <span aria-hidden="true">•</span>
                          <a
                            href={`tel:${order.customer_phone}`}
                            className="text-royal-700 hover:underline inline-flex items-center gap-1 font-semibold min-h-[28px]"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{order.customer_phone}</span>
                          </a>
                        </div>
                      </div>

                      {/* Status Selector */}
                      <div className="flex items-center gap-2">
                        <span className="stencil text-slate-600">Status:</span>
                        <select
                          value={order.status}
                          aria-label={`Status of order ${order.id}`}
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                          className={`text-sm font-bold min-h-[44px] px-3 border-2 focus:outline-none ${
                            order.status === 'Completed' ? 'bg-green-100 text-green-900 border-green-700' :
                            order.status === 'In Fabrication' ? 'bg-blue-100 text-royal-800 border-royal-600' :
                            order.status === 'Ready for Pickup / Delivery' ? 'bg-amber-100 text-amber-900 border-amber-600' :
                            order.status === 'Cancelled' ? 'bg-red-100 text-red-900 border-red-700' :
                            'bg-slate-200 text-slate-900 border-slate-500'
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Fabrication">In Fabrication</option>
                          <option value="Ready for Pickup / Delivery">Ready for Pickup / Delivery</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>

                        <button
                          onClick={() => handleDeleteOrder(order.id)}
                          className={`${iconBtn} hover:text-red-700 hover:bg-red-50`}
                          title="Delete order"
                          aria-label={`Delete order ${order.id}`}
                        >
                          <Trash2 className="w-5 h-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Order Details & Items */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 sm:p-5 text-sm">

                      {/* Items */}
                      <div className="md:col-span-2 space-y-1.5 bg-slate-50 p-4 border border-slate-200">
                        <span className={`${stencilLabel} mb-2`}>
                          Ordered Fabrication Items:
                        </span>
                        {order.items && order.items.length > 0 ? (
                          order.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between items-start gap-3 text-slate-800 py-1 border-b border-dashed border-slate-300 last:border-0">
                              <span>
                                {it.name} <strong className="text-royal-700">x{it.quantity}</strong>
                              </span>
                              <span className="font-mono font-semibold whitespace-nowrap">{formatUGX((it.price || 0) * it.quantity)}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-600 italic">No item list details</span>
                        )}
                        {order.notes && (
                          <div className="pt-2 border-t border-slate-300 text-slate-700 italic">
                            <strong>Client Notes:</strong> {order.notes}
                          </div>
                        )}
                      </div>

                      {/* Payment & Fulfillment Summary */}
                      <div className="space-y-2 bg-navy-900 text-slate-100 p-4 border-t-4 border-royal-600">
                        <span className="stencil text-royal-400 block mb-1">
                          Fulfillment & Payment:
                        </span>
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-300">Method:</span>
                          <span className="font-bold text-white capitalize">{order.fulfillment_type}</span>
                        </div>
                        {order.delivery_address && (
                          <div className="flex justify-between gap-3">
                            <span className="text-slate-300">Site Address:</span>
                            <span className="font-semibold text-white text-right">{order.delivery_address}</span>
                          </div>
                        )}
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-300">Payment:</span>
                          <span className="font-semibold text-white text-right">{order.payment_method}</span>
                        </div>
                        <div className="flex justify-between items-baseline gap-3 pt-2 border-t border-navy-500">
                          <span className="font-bold text-white">Total UGX:</span>
                          <span className="font-display font-extrabold text-2xl text-royal-400">{formatUGX(order.total_amount)}</span>
                        </div>
                      </div>

                    </div>
                  </article>
                ))}
              </div>
            )}

          </div>
        )}

        {/* TAB 2: CUSTOM QUOTES */}
        {activeTab === 'quotes' && (
          <div className="space-y-4">
            {quotes.length === 0 ? (
              <div className={emptyPlate}>
                <Calculator className="w-12 h-12 text-slate-400 mx-auto mb-3" aria-hidden="true" />
                <h4 className="text-xl text-navy-900">No custom quote requests yet</h4>
                <p className="text-sm text-slate-600 mt-1">Quotes submitted by customers in the Quote Builder will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quotes.map((q) => (
                  <article key={q.id} className={`${plate} border-t-4 border-t-royal-600 flex flex-col`}>
                    <div className="flex items-start justify-between gap-3 bg-slate-50 border-b border-slate-200 px-4 sm:px-5 py-3">
                      <div className="min-w-0">
                        <span className="stencil text-royal-700">{q.id}</span>
                        <h4 className="font-display font-extrabold uppercase text-xl text-navy-900 leading-tight mt-0.5">{q.project_type}</h4>
                      </div>
                      <select
                        value={q.status}
                        aria-label={`Status of quote ${q.id}`}
                        onChange={(e) => handleUpdateQuoteStatus(q.id, e.target.value)}
                        className={`text-sm font-bold min-h-[44px] px-2.5 border-2 shrink-0 focus:outline-none ${
                          q.status === 'Quoted' ? 'bg-green-100 text-green-900 border-green-700' :
                          q.status === 'Contacted' ? 'bg-blue-100 text-royal-800 border-royal-600' :
                          q.status === 'Site Visit Scheduled' ? 'bg-amber-100 text-amber-900 border-amber-600' :
                          q.status === 'Declined' ? 'bg-red-100 text-red-900 border-red-700' :
                          'bg-slate-200 text-slate-900 border-slate-500'
                        }`}
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Site Visit Scheduled">Site Visit Scheduled</option>
                        <option value="Quoted">Quoted</option>
                        <option value="Declined">Declined</option>
                      </select>
                    </div>

                    <div className="space-y-2 text-sm text-slate-700 p-4 sm:p-5 flex-1">
                      <div><strong className="text-slate-900">Client:</strong> {q.customer_name || 'N/A'} ({q.customer_phone})</div>
                      <div><strong className="text-slate-900">Material:</strong> {q.metal_type}</div>
                      <div><strong className="text-slate-900">Dimensions:</strong> {q.dimensions || 'To be measured on site'}</div>
                      <div><strong className="text-slate-900">Coating:</strong> {q.finish}</div>
                      <div><strong className="text-slate-900">Location:</strong> {q.location}</div>
                      {q.notes && <div className="italic bg-slate-50 p-3 border-l-4 border-slate-300">"{q.notes}"</div>}
                    </div>

                    <div className="px-4 sm:px-5 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm text-slate-600 font-mono">Estimate: <strong className="text-navy-900">{q.estimated_price}</strong></span>
                      <a
                        href={`https://wa.me/${q.customer_phone?.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold text-green-800 hover:text-green-700 inline-flex items-center gap-1.5 min-h-[44px]"
                      >
                        <WhatsAppIcon className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Reply on WhatsApp</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS, PRICING & DIRECT MEDIA UPLOAD */}
        {activeTab === 'products' && (<div className="space-y-5">
          <AddProductPanel onAdded={fetchData} />
          <div className={`${plate} overflow-hidden`}>
            <div className="p-4 sm:p-5 bg-navy-900 text-white border-b-4 border-royal-600 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl sm:text-2xl uppercase font-extrabold">Product Catalog & Live Media Management</h3>
                <p className="text-sm text-slate-300 mt-1">Edit prices in UGX or upload new photos & videos directly to each product in SQLite.</p>
              </div>
              <span className="stencil bg-royal-600 text-white px-3 py-1.5">
                {products.length} Products
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {products.map((p) => {
                const isVideo = p.image && (
                  p.image.endsWith('.mp4') || p.image.endsWith('.webm') || p.image.endsWith('.mov')
                );

                return (
                  <div key={p.id} className="p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">

                    {/* Media Thumbnail & Details */}
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-20 h-20 bg-navy-800 border border-navy-500 overflow-hidden shrink-0 flex items-center justify-center text-white relative">
                        {isVideo ? (
                          <video src={p.image} className="w-full h-full object-cover" autoPlay loop muted playsInline />
                        ) : (
                          <img
                            src={p.image}
                            alt={p.name}
                            onError={(e) => { e.target.style.display = 'none'; }}
                            className="w-full h-full object-cover"
                          />
                        )}
                        {isVideo && (
                          <span className="absolute bottom-1 right-1 bg-navy-900/90 text-[9px] font-mono px-1 text-royal-300">
                            VIDEO
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-display font-extrabold uppercase text-lg sm:text-xl text-navy-900 leading-tight">{p.name}</h4>
                        <p className="text-sm text-slate-600 mt-0.5">{p.category} • <span className="font-mono">{p.materialGauge || '14-Gauge'}</span></p>
                        <p className="text-xs text-slate-500 font-mono mt-1 truncate max-w-md">File: {p.image}</p>
                      </div>
                    </div>

                    {/* Actions: Edit Price & Upload Photo/Video */}
                    <div className="flex flex-wrap items-center gap-3 xl:justify-end">

                      <button type="button" onClick={()=>toggleVisibility(p)} className="min-h-[44px] px-4 border-2 border-slate-300 text-sm font-bold" aria-label={`${p.is_active?'Hide':'Publish'} ${p.name}`}>{p.is_active?'Hide product':'Publish product'}</button>
                      {/* Upload Photo/Video Button */}
                      <button
                        onClick={() => {
                          setActiveUploadProductId(p.id);
                          productFileRef.current?.click();
                        }}
                        disabled={uploading}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 border-2 border-royal-600 text-royal-700 bg-white hover:bg-royal-600 hover:text-white font-display font-bold uppercase tracking-wider text-sm transition-colors disabled:opacity-60"
                        title="Upload a new photo or video for this product"
                      >
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>Upload Photo/Video</span>
                      </button>

                      {/* Edit Price */}
                      {editingProductId === p.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            aria-label={`New price for ${p.name}`}
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            placeholder="UGX Price"
                            className="w-36 min-h-[44px] px-3 text-sm bg-white border-2 border-royal-600 font-mono focus:outline-none focus:ring-2 focus:ring-royal-500/30"
                          />
                          <button
                            onClick={() => handleSaveProductPrice(p.id)}
                            className={`${iconBtn} bg-green-700 hover:bg-green-600 text-white`}
                            title="Save price"
                            aria-label="Save price"
                          >
                            <Save className="w-5 h-5" aria-hidden="true" />
                          </button>
                          <button
                            onClick={() => setEditingProductId(null)}
                            className={`${iconBtn} bg-slate-200 hover:bg-slate-300 text-slate-800`}
                            title="Cancel"
                            aria-label="Cancel"
                          >
                            <X className="w-5 h-5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <span className="font-display font-extrabold text-2xl text-navy-900">{p.priceFormatted}</span>
                          <button
                            onClick={() => {
                              setEditingProductId(p.id);
                              setEditPrice(p.price.toString());
                            }}
                            className={`${iconBtn} hover:text-royal-700 hover:bg-slate-100`}
                            title="Edit price"
                            aria-label={`Edit price of ${p.name}`}
                          >
                            <Edit3 className="w-5 h-5" aria-hidden="true" />
                          </button>
                        </div>
                      )}

                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        </div>)}

        {/* TAB 4: MEDIA & VIDEO UPLOADS LIBRARY */}
        {activeTab === 'media' && (
          <div className="space-y-6">

            {/* Upload Zone Plate */}
            <div className="bg-white border-2 border-dashed border-slate-400 p-6 sm:p-8 text-center">
              <div className="max-w-md mx-auto space-y-3">
                <div className="w-14 h-14 bg-navy-900 text-royal-500 flex items-center justify-center mx-auto" aria-hidden="true">
                  <Upload className="w-7 h-7 stroke-[2]" />
                </div>
                <h3 className="text-2xl uppercase font-extrabold text-navy-900">Upload New Photos or Fabrication Videos</h3>
                <p className="text-sm text-slate-600">
                  Supports JPG, PNG, WEBP, and MP4/WEBM videos up to 100MB. Uploaded files are saved to the server and can be linked to any product or project.
                </p>

                <div className="pt-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="btn-forge disabled:opacity-60"
                  >
                    {uploading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Uploading File...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Select File from Device</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Uploaded Media Gallery */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b-2 border-navy-900">
                <h3 className="text-2xl uppercase font-extrabold text-navy-900">Media Library ({mediaList.length} files)</h3>
                <span className="stencil text-slate-600 normal-case tracking-wider">Location: /public/uploads/</span>
              </div>

              {mediaList.length === 0 ? (
                <div className={emptyPlate}>
                  <ImageIcon className="w-12 h-12 text-slate-400 mx-auto mb-3" aria-hidden="true" />
                  <h4 className="text-xl text-navy-900">No media uploaded yet</h4>
                  <p className="text-sm text-slate-600 mt-1">Use the upload box above to upload your workshop photos or videos.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {mediaList.map((item) => (
                    <div
                      key={item.filename}
                      className={`${plate} overflow-hidden flex flex-col justify-between`}
                    >
                      {/* Media Preview Box */}
                      <div className="h-48 bg-navy-900 relative flex items-center justify-center overflow-hidden">
                        {item.type === 'video' ? (
                          <video
                            src={item.url}
                            controls
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={item.url}
                            alt={item.filename}
                            className="w-full h-full object-cover"
                          />
                        )}

                        <span className="absolute top-2 left-2 bg-navy-900 text-white stencil px-2 py-1 border border-navy-500">
                          {item.type}
                        </span>

                        <span className="absolute top-2 right-2 bg-royal-600 text-white font-mono text-[11px] px-2 py-1">
                          {(item.size / (1024 * 1024)).toFixed(1)} MB
                        </span>
                      </div>

                      {/* Content & Actions */}
                      <div className="p-4 space-y-3 text-sm">
                        <div>
                          <p className="font-mono text-sm font-bold text-slate-900 truncate" title={item.filename}>
                            {item.filename}
                          </p>
                          <p className="text-xs text-slate-600 font-mono mt-0.5">
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>

                        {/* Assign to Product Select */}
                        <div className="pt-3 border-t border-slate-200">
                          <label className={`${stencilLabel} mb-1.5`}>
                            Assign as Product Media:
                          </label>
                          <select
                            onChange={(e) => handleAssignMediaToProduct(item.url, e.target.value)}
                            defaultValue=""
                            className={fieldCls}
                          >
                            <option value="" disabled>Select product to assign...</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Bottom Buttons: Copy URL & Delete */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                          <button
                            onClick={() => handleCopyUrl(item.url)}
                            className="inline-flex items-center gap-1.5 min-h-[44px] pr-3 text-sm font-bold text-royal-700 hover:text-royal-800"
                          >
                            {copiedUrl === item.url ? (
                              <>
                                <Check className="w-4 h-4 text-green-700" aria-hidden="true" />
                                <span className="text-green-800">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" aria-hidden="true" />
                                <span>Copy URL</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={() => handleDeleteMedia(item.filename)}
                            className="inline-flex items-center gap-1.5 min-h-[44px] pl-3 text-sm font-bold text-red-700 hover:text-red-800"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 5: MESSAGES */}
        {activeTab === 'visitors' && <VisitorsPanel />}
        {activeTab === 'homephoto' && <HomePhotoPanel />}
        {activeTab === 'photos' && <ProductPhotosPanel />}
        {activeTab === 'projects' && <ProjectsPanel />}

        {activeTab === 'messages' && (
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className={emptyPlate}>
                <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-3" aria-hidden="true" />
                <h4 className="text-xl text-navy-900">No contact messages yet</h4>
                <p className="text-sm text-slate-600 mt-1">Customer inquiries submitted through the contact section will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {messages.map((m) => (
                  <article key={m.id} className={`${plate} border-t-4 border-t-royal-600 flex flex-col`}>
                    <div className="flex items-start justify-between gap-3 bg-slate-50 border-b border-slate-200 px-4 sm:px-5 py-3">
                      <div className="min-w-0">
                        <h4 className="font-display font-extrabold uppercase text-xl text-navy-900 leading-tight">{m.name}</h4>
                        <a href={`tel:${m.phone}`} className="text-sm text-royal-700 font-semibold hover:underline inline-flex items-center min-h-[28px]">
                          {m.phone}
                        </a>
                      </div>
                      <span className="text-xs font-mono text-slate-600 shrink-0">
                        {new Date(m.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="p-4 sm:p-5 space-y-3">
                      <div className="stencil text-slate-600">
                        Area: {m.service}
                      </div>
                      <p className="text-sm text-slate-800 bg-slate-50 p-4 border-l-4 border-royal-600 leading-relaxed">
                        {m.message}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
