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
  Plus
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
        authFetch('/api/stats').then(r => r.json()).catch(() => ({})),
        authFetch('/api/orders').then(r => r.json()).catch(() => []),
        authFetch('/api/quotes').then(r => r.json()).catch(() => []),
        authFetch('/api/products').then(r => r.json()).catch(() => []),
        authFetch('/api/messages').then(r => r.json()).catch(() => []),
        authFetch('/api/media').then(r => r.json()).catch(() => [])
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
      if (res.ok) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
        authFetch('/api/stats').then(r => r.json()).then(s => !s.error && setStats(s));
      }
    } catch (err) {
      console.error('Failed to update order status:', err);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm(`Delete order ${orderId}?`)) return;
    try {
      const res = await authFetch(`/api/orders/${orderId}`, { method: 'DELETE' });
      if (res.ok) {
        setOrders(prev => prev.filter(o => o.id !== orderId));
        authFetch('/api/stats').then(r => r.json()).then(s => !s.error && setStats(s));
      }
    } catch (err) {
      console.error('Failed to delete order:', err);
    }
  };

  const handleUpdateQuoteStatus = async (quoteId, newStatus) => {
    try {
      const res = await authFetch(`/api/quotes/${quoteId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setQuotes(prev => prev.map(q => q.id === quoteId ? { ...q, status: newStatus } : q));
        authFetch('/api/stats').then(r => r.json()).then(s => !s.error && setStats(s));
      }
    } catch (err) {
      console.error('Failed to update quote status:', err);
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

      if (res.ok) {
        setProducts(prev => prev.map(p => p.id === productId ? { ...p, price: numPrice, priceFormatted: formatted } : p));
        setEditingProductId(null);
      }
    } catch (err) {
      console.error('Failed to update product price:', err);
    }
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
        await authFetch(`/api/products/${prodId}/media`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: uploadData.url })
        });

        setProducts(prev => prev.map(p => p.id === prodId ? { ...p, image: uploadData.url } : p));
        setUploadNotice(`Media assigned to product successfully!`);
      } else {
        setUploadNotice(`Media uploaded to library: ${uploadData.filename}`);
      }

      // Refresh media list
      const updatedMedia = await authFetch('/api/media').then(r => r.json());
      setMediaList(Array.isArray(updatedMedia) ? updatedMedia : []);

      setTimeout(() => setUploadNotice(''), 4000);
    } catch (err) {
      console.error('Error during upload:', err);
      alert('Failed to upload file to backend server.');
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

      if (res.ok) {
        setProducts(prev => prev.map(p => p.id === productId ? { ...p, image: mediaUrl } : p));
        setUploadNotice(`Assigned media to product successfully!`);
        setTimeout(() => setUploadNotice(''), 3000);
      }
    } catch (err) {
      console.error('Failed to assign media:', err);
    }
  };

  const handleDeleteMedia = async (filename) => {
    if (!window.confirm(`Delete file ${filename}?`)) return;
    try {
      const res = await authFetch(`/api/media/${filename}`, { method: 'DELETE' });
      if (res.ok) {
        setMediaList(prev => prev.filter(m => m.filename !== filename));
      }
    } catch (err) {
      console.error('Failed to delete media:', err);
    }
  };

  const handleCopyUrl = (url) => {
    navigator.clipboard.writeText(window.location.origin + url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(''), 2500);
  };

  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderFilter === 'All' || o.status === orderFilter;
    const matchesSearch = 
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customer_phone.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      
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
      <header className="bg-navy-900 text-white border-b border-navy-700/80 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-bold border border-navy-700"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Storefront</span>
            </button>
            <div className="border-l border-navy-700 pl-3">
              <h1 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                <span>Lutwama Metal Works</span>
                <span className="text-[10px] uppercase font-mono bg-royal-600 px-2 py-0.5 rounded text-white font-bold">
                  Workshop Admin
                </span>
              </h1>
              <p className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
                <span>SQLite DB & Media Server Active</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user && (
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-800 border border-navy-700 text-xs text-slate-300">
                <UserCheck className="w-3.5 h-3.5 text-royal-400" />
                <span>Manager: <strong className="text-white">{user.name || user.username}</strong></span>
              </div>
            )}

            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-semibold border border-navy-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              onClick={onLogout}
              className="p-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-semibold border border-red-500/30"
              title="Sign out of Workshop Admin"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span>Log Out</span>
            </button>

            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <MessageSquare className="w-3.5 h-3.5 fill-current" />
              <span>WhatsApp</span>
            </a>
          </div>

        </div>
      </header>

      {/* Global Toast Notice */}
      {uploadNotice && (
        <div className="fixed top-20 right-6 z-50 bg-green-600 text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold animate-fadeIn">
          <CheckCircle className="w-4 h-4" />
          <span>{uploadNotice}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-mono uppercase block">Total Orders</span>
              <div className="text-2xl font-black text-navy-800 mt-1">{stats.totalOrders}</div>
              <span className="text-[11px] text-royal-600 font-semibold">{stats.activeOrders} active in fabrication</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-royal-600 flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-mono uppercase block">Recorded Revenue</span>
              <div className="text-xl sm:text-2xl font-black text-navy-800 mt-1 font-mono">
                {formatUGX(stats.totalRevenue)}
              </div>
              <span className="text-[11px] text-green-600 font-semibold">From stored customer orders</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-mono uppercase block">Custom Quotes</span>
              <div className="text-2xl font-black text-navy-800 mt-1">{quotes.length}</div>
              <span className="text-[11px] text-amber-600 font-semibold">{stats.pendingQuotes} pending review</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Calculator className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 font-mono uppercase block">Media & Catalog</span>
              <div className="text-2xl font-black text-navy-800 mt-1">{products.length}</div>
              <span className="text-[11px] text-blue-600 font-semibold">{mediaList.length} uploaded files</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Film className="w-6 h-6" />
            </div>
          </div>

        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
          {[
            { id: 'orders', label: 'Customer Orders', count: orders.length, icon: ShoppingBag },
            { id: 'quotes', label: 'Custom Quotes', count: quotes.length, icon: Calculator },
            { id: 'products', label: 'Product Catalog & Pricing', count: products.length, icon: Layers },
            { id: 'media', label: 'Media & Video Uploads', count: mediaList.length, icon: Film },
            { id: 'messages', label: 'Inquiries', count: messages.length, icon: MessageSquare },
            { id: 'visitors', label: 'Visitors', icon: TrendingUp }
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-navy-800 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-200/80 border border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[11px] px-2 py-0.2 rounded-full font-mono ${
                    isSelected ? 'bg-royal-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            
            {/* Filter bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search order ID, customer name, phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-royal-500/20"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
                <span className="text-xs font-bold text-slate-500 whitespace-nowrap">Filter Status:</span>
                {['All', 'Pending', 'In Fabrication', 'Ready for Pickup / Delivery', 'Completed', 'Cancelled'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                      orderFilter === st
                        ? 'bg-royal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-700">No orders found in database</h4>
                <p className="text-xs text-slate-500 mt-1">Orders placed on the storefront will appear here instantly.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-navy-800 text-sm">
                            {order.id}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(order.created_at).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-600 mt-1">
                          <strong className="text-slate-900 font-bold">{order.customer_name}</strong>
                          <span>•</span>
                          <a
                            href={`tel:${order.customer_phone}`}
                            className="text-royal-600 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{order.customer_phone}</span>
                          </a>
                        </div>
                      </div>

                      {/* Status Selector */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500">Status:</span>
                        <select
                          value={order.status}
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                          className={`text-xs font-bold py-1.5 px-3 rounded-xl border focus:outline-none ${
                            order.status === 'Completed' ? 'bg-green-50 text-green-700 border-green-200' :
                            order.status === 'In Fabrication' ? 'bg-blue-50 text-royal-700 border-blue-200' :
                            order.status === 'Ready for Pickup / Delivery' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                            order.status === 'Cancelled' ? 'bg-red-50 text-red-700 border-red-200' :
                            'bg-slate-100 text-slate-800 border-slate-300'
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
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors"
                          title="Delete order"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Order Details & Items */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      
                      {/* Items */}
                      <div className="md:col-span-2 space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                        <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">
                          Ordered Fabrication Items:
                        </span>
                        {order.items && order.items.length > 0 ? (
                          order.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between items-center text-slate-800 py-0.5">
                              <span>
                                {it.name} <strong className="text-royal-600">x{it.quantity}</strong>
                              </span>
                              <span className="font-mono font-semibold">{formatUGX((it.price || 0) * it.quantity)}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-400 italic">No item list details</span>
                        )}
                        {order.notes && (
                          <div className="pt-2 border-t border-slate-200 text-slate-600 italic">
                            <strong>Client Notes:</strong> {order.notes}
                          </div>
                        )}
                      </div>

                      {/* Payment & Fulfillment Summary */}
                      <div className="space-y-1.5 bg-blue-50/50 p-3 rounded-xl border border-blue-100">
                        <span className="text-[10px] uppercase font-mono text-royal-700 font-bold block">
                          Fulfillment & Payment:
                        </span>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Method:</span>
                          <span className="font-bold text-navy-800 capitalize">{order.fulfillment_type}</span>
                        </div>
                        {order.delivery_address && (
                          <div className="flex justify-between">
                            <span className="text-slate-500">Site Address:</span>
                            <span className="font-semibold text-slate-800 text-right">{order.delivery_address}</span>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-slate-500">Payment:</span>
                          <span className="font-semibold text-slate-800">{order.payment_method}</span>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-blue-200 text-sm">
                          <span className="font-bold text-slate-900">Total UGX:</span>
                          <span className="font-black text-royal-600 font-mono">{formatUGX(order.total_amount)}</span>
                        </div>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* TAB 2: CUSTOM QUOTES */}
        {activeTab === 'quotes' && (
          <div className="space-y-4">
            {quotes.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <Calculator className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-700">No custom quote requests yet</h4>
                <p className="text-xs text-slate-500 mt-1">Quotes submitted by customers in the Quote Builder will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quotes.map((q) => (
                  <div key={q.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div>
                        <span className="text-xs font-mono font-bold text-royal-600">{q.id}</span>
                        <h4 className="font-bold text-slate-900 text-sm mt-0.5">{q.project_type}</h4>
                      </div>
                      <select
                        value={q.status}
                        onChange={(e) => handleUpdateQuoteStatus(q.id, e.target.value)}
                        className="text-xs font-bold py-1 px-2.5 rounded-lg border border-slate-300 bg-slate-50"
                      >
                        <option value="New">New</option>
                        <option value="Contacted">Contacted</option>
                        <option value="Site Visit Scheduled">Site Visit Scheduled</option>
                        <option value="Quoted">Quoted</option>
                        <option value="Declined">Declined</option>
                      </select>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600">
                      <div><strong>Client:</strong> {q.customer_name || 'N/A'} ({q.customer_phone})</div>
                      <div><strong>Material:</strong> {q.metal_type}</div>
                      <div><strong>Dimensions:</strong> {q.dimensions || 'To be measured on site'}</div>
                      <div><strong>Coating:</strong> {q.finish}</div>
                      <div><strong>Location:</strong> {q.location}</div>
                      {q.notes && <div className="italic bg-slate-50 p-2 rounded border border-slate-200">"{q.notes}"</div>}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500 font-mono">Estimate: <strong className="text-navy-800">{q.estimated_price}</strong></span>
                      <a
                        href={`https://wa.me/${q.customer_phone?.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-green-600 hover:text-green-700 flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5 fill-current" />
                        <span>Reply on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS, PRICING & DIRECT MEDIA UPLOAD */}
        {activeTab === 'products' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-navy-800 text-sm">Product Catalog & Live Media Management</h3>
                <p className="text-xs text-slate-500">Edit prices in UGX or upload new photos & videos directly to each product in SQLite.</p>
              </div>
              <span className="text-xs font-mono font-bold bg-blue-100 text-royal-700 px-2.5 py-1 rounded-lg">
                {products.length} Products
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {products.map((p) => {
                const isVideo = p.image && (
                  p.image.endsWith('.mp4') || p.image.endsWith('.webm') || p.image.endsWith('.mov')
                );

                return (
                  <div key={p.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                    
                    {/* Media Thumbnail & Details */}
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl bg-navy-800 overflow-hidden shrink-0 flex items-center justify-center text-white relative">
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
                          <span className="absolute bottom-1 right-1 bg-navy-900/90 text-[8px] font-mono px-1 rounded text-blue-300">
                            VIDEO
                          </span>
                        )}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{p.name}</h4>
                        <p className="text-xs text-slate-500">{p.category} • <span className="font-mono">{p.materialGauge || '14-Gauge'}</span></p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-md">File: {p.image}</p>
                      </div>
                    </div>

                    {/* Actions: Edit Price & Upload Photo/Video */}
                    <div className="flex flex-wrap items-center gap-2 self-end md:self-auto">
                      
                      {/* Upload Photo/Video Button */}
                      <button
                        onClick={() => {
                          setActiveUploadProductId(p.id);
                          productFileRef.current?.click();
                        }}
                        disabled={uploading}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-royal-700 text-xs font-bold border border-blue-200 transition-colors"
                        title="Upload a new photo or video for this product"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Photo/Video</span>
                      </button>

                      {/* Edit Price */}
                      {editingProductId === p.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            placeholder="UGX Price"
                            className="w-32 p-1.5 text-xs border border-royal-500 rounded-lg font-mono focus:outline-none"
                          />
                          <button
                            onClick={() => handleSaveProductPrice(p.id)}
                            className="p-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white"
                            title="Save price"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditingProductId(null)}
                            className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-black text-navy-800 font-mono text-sm">{p.priceFormatted}</span>
                          <button
                            onClick={() => {
                              setEditingProductId(p.id);
                              setEditPrice(p.price.toString());
                            }}
                            className="p-1.5 text-slate-400 hover:text-royal-600 rounded-lg hover:bg-slate-100 transition-colors"
                            title="Edit price"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: MEDIA & VIDEO UPLOADS LIBRARY */}
        {activeTab === 'media' && (
          <div className="space-y-6">
            
            {/* Upload Zone Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm text-center">
              <div className="max-w-md mx-auto space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-royal-600 flex items-center justify-center mx-auto border border-blue-100">
                  <Upload className="w-7 h-7 stroke-[2]" />
                </div>
                <h3 className="text-base font-bold text-navy-800">Upload New Photos or Fabrication Videos</h3>
                <p className="text-xs text-slate-500">
                  Supports JPG, PNG, WEBP, and MP4/WEBM videos up to 100MB. Uploaded files are saved to the server and can be linked to any product or project.
                </p>

                <div className="pt-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-2 bg-royal-600 hover:bg-royal-700 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50"
                  >
                    {uploading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Uploading File...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Select File from Device</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Uploaded Media Gallery */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy-800 text-base">Media Library ({mediaList.length} files)</h3>
                <span className="text-xs text-slate-500 font-mono">Location: /public/uploads/</span>
              </div>

              {mediaList.length === 0 ? (
                <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                  <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <h4 className="font-bold text-slate-700">No media uploaded yet</h4>
                  <p className="text-xs text-slate-500 mt-1">Use the upload box above to upload your workshop photos or videos.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {mediaList.map((item) => (
                    <div
                      key={item.filename}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
                    >
                      {/* Media Preview Box */}
                      <div className="h-48 bg-slate-900 relative flex items-center justify-center overflow-hidden">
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

                        <span className="absolute top-2 left-2 bg-navy-900/90 text-white text-[10px] font-mono px-2 py-0.5 rounded border border-navy-700 uppercase">
                          {item.type}
                        </span>

                        <span className="absolute top-2 right-2 bg-navy-900/90 text-white text-[10px] font-mono px-2 py-0.5 rounded border border-navy-700">
                          {(item.size / (1024 * 1024)).toFixed(1)} MB
                        </span>
                      </div>

                      {/* Content & Actions */}
                      <div className="p-4 space-y-3 text-xs">
                        <div>
                          <p className="font-mono text-xs font-bold text-slate-800 truncate" title={item.filename}>
                            {item.filename}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {new Date(item.createdAt).toLocaleString()}
                          </p>
                        </div>

                        {/* Assign to Product Select */}
                        <div className="pt-2 border-t border-slate-100">
                          <label className="block text-[10px] font-mono uppercase text-slate-500 mb-1 font-bold">
                            Assign as Product Media:
                          </label>
                          <select
                            onChange={(e) => handleAssignMediaToProduct(item.url, e.target.value)}
                            defaultValue=""
                            className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                          >
                            <option value="" disabled>Select product to assign...</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </div>

                        {/* Bottom Buttons: Copy URL & Delete */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <button
                            onClick={() => handleCopyUrl(item.url)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-royal-600 hover:text-royal-700"
                          >
                            {copiedUrl === item.url ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-green-600" />
                                <span className="text-green-600">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy URL</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={() => handleDeleteMedia(item.filename)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

        {activeTab === 'messages' && (
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                <h4 className="font-bold text-slate-700">No contact messages yet</h4>
                <p className="text-xs text-slate-500 mt-1">Customer inquiries submitted through the contact section will appear here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {messages.map((m) => (
                  <div key={m.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{m.name}</h4>
                        <a href={`tel:${m.phone}`} className="text-xs text-royal-600 font-semibold hover:underline">
                          {m.phone}
                        </a>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(m.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider font-mono">
                      Area: {m.service}
                    </div>
                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      {m.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
