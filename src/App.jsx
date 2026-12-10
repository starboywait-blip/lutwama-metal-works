import React, { useState, useEffect, lazy, Suspense } from 'react';
import { CartProvider } from './context/CartContext';
import TopInfoBar from './components/TopInfoBar';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import FeaturedShowcase from './components/FeaturedShowcase';
import Catalog from './components/Catalog';
import ProductDetailModal from './components/ProductDetailModal';
import QuoteBuilder from './components/QuoteBuilder';
import ProjectsGallery from './components/ProjectsGallery';
import LocationContact from './components/LocationContact';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const AdminLogin = lazy(() => import('./components/AdminLogin'));
const homeTitle = document.title;
const homeDescription = 'Custom gates, security doors, burglar proofing, metal furniture, roof trusses, car shades and container fabrication in Kampala, Uganda.';
const productPath = id => `/products/${encodeURIComponent(id)}`;

export default function App() {
  const [modalProduct, setModalProduct] = useState(null);
  const [quoteProduct, setQuoteProduct] = useState(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [route, setRoute] = useState(window.location.pathname);
  const [routeError,setRouteError] = useState('');
  const [routeRetry,setRouteRetry] = useState(0);
  useEffect(()=>{const handler=()=>setRoute(window.location.pathname);window.addEventListener('popstate',handler);return()=>window.removeEventListener('popstate',handler);},[]);
  useEffect(()=>{
    const match=route.match(/^\/products\/([^/]+)\/?$/);
    setRouteError('');
    if(!match){setModalProduct(null);if(route!=='/'&&route.replace(/\/+$/,'')!=='/admin')setRouteError('Page not found.');return;}
    const controller=new AbortController();
    fetch(`/api/public-product/${match[1]}`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error(r.status===404?'This product is no longer available.':'Could not load this product.');return r.json();}).then(p=>{if(!controller.signal.aborted)setModalProduct(p);}).catch(e=>{if(!controller.signal.aborted){setModalProduct(null);setRouteError(e.message);}});
    return()=>controller.abort();
  },[route,routeRetry]);
  useEffect(()=>{
    if(route==='/admin')return;
    const title=modalProduct?`${modalProduct.name} | Lutwama Metal Works`:(route==='/'?'Lutwama Metal Works | Metal Fabrication in Kampala, Uganda':homeTitle);
    document.title=title;
    const meta=document.querySelector('meta[name=description]');if(meta)meta.content=modalProduct?.shortDescription||homeDescription;
    const canonical=document.querySelector('link[rel=canonical]');if(canonical)canonical.href=new URL(route,canonical.href).href;
  },[modalProduct,route]);
  // The admin is a private address: yoursite.com/admin (there is no public button for it).
  const [isAdminView, setIsAdminView] = useState(
    () => window.location.pathname.replace(/\/+$/, '') === '/admin'
  );
  const leaveAdmin = () => {
    setIsAdminView(false);
    window.history.replaceState({}, '', '/'); setRoute('/');
  };
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('lutwama_admin_user');
      const token = localStorage.getItem('lutwama_admin_token');
      return (savedUser && token) ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const handleViewDetails = (product) => {
    setModalProduct(product);
    const target=productPath(product.id); if(window.location.pathname!==target){window.history.pushState({},'',target);setRoute(target);}
  };

  const handleCloseModal = () => {
    setModalProduct(null);
    if(window.location.pathname.startsWith('/products/')){window.history.replaceState({},'','/#catalog');setRoute('/');}
  };

  const handleRequestQuote = (product) => {
    setQuoteProduct(product);
    handleCloseModal();
    setQuoteOpen(true);
  };

  // The quote builder is hidden until it is opened from the navigation bar.
  useEffect(() => {
    if (!quoteOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setQuoteOpen(false); };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previous; };
  }, [quoteOpen]);

  // If the server rejects the admin token (expired or invalid), return to the login screen.
  useEffect(() => {
    const onUnauthorized = () => setAdminUser(null);
    window.addEventListener('admin-unauthorized', onUnauthorized);
    return () => window.removeEventListener('admin-unauthorized', onUnauthorized);
  }, []);

  // Anonymous visit counter: once per browser session, never for the admin.
  useEffect(() => {
    if (isAdminView) return;
    try {
      if (sessionStorage.getItem('lutwama_visit_sent')) return;
      sessionStorage.setItem('lutwama_visit_sent', '1');
    } catch {
      /* storage blocked: count this view anyway */
    }
    fetch('/api/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: window.location.pathname, referrer: document.referrer }),
      keepalive: true
    }).catch(() => {});
  }, [isAdminView]);

  const handleLogout = async () => {
    const token = localStorage.getItem('lutwama_admin_token');
    if (token) { try { const response = await fetch('/api/admin/logout', {method:'POST',headers:{Authorization:`Bearer ${token}`}}); if (!response.ok && response.status !== 401) throw Error('Logout failed'); } catch { alert('Server logout could not be confirmed. Try again when connected.'); return; } }
    localStorage.removeItem('lutwama_admin_token');
    localStorage.removeItem('lutwama_admin_user');
    setAdminUser(null);
  };

  // Render Admin Gate
  if (isAdminView) {
    if (!adminUser) {
      return (
        <Suspense fallback={<p role="status">Loading administration…</p>}><AdminLogin
          onLoginSuccess={(user) => setAdminUser(user)}
          onCancel={leaveAdmin}
        /></Suspense>
      );
    }

    return (
      <Suspense fallback={<p role="status">Loading administration…</p>}><AdminDashboard
        user={adminUser}
        onLogout={handleLogout}
        onClose={leaveAdmin}
      /></Suspense>
    );
  }

  return (
    <CartProvider>
      <div className="min-h-screen bg-concrete text-slate-800 flex flex-col">
        {/* Keyboard users can jump past the header */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-royal-600 focus:text-white focus:px-4 focus:py-3 focus:font-display focus:font-bold focus:uppercase"
        >
          Skip to main content
        </a>
        {/* Top Info Bar with live contact & workshop hours */}
        <TopInfoBar />

        {/* Sticky charcoal Navbar */}
        <Navbar 
          onOpenQuoteModal={() => handleRequestQuote(null)} 
        />

        {/* Main Sections */}
        <main id="main" className="flex-1">
          {routeError && <div role="alert" className="bg-white p-4 text-center">{routeError} <button className="underline" onClick={()=>setRouteRetry(n=>n+1)}>Retry</button> <a className="underline" href="/">Return to catalogue</a></div>}
          <Hero />
          <FeaturedShowcase onViewDetails={handleViewDetails} />
          <Catalog 
            onViewDetails={handleViewDetails} 
            onRequestQuote={handleRequestQuote} 
          />
          <ProjectsGallery />
          <LocationContact />
        </main>

        {/* Charcoal Footer */}
        <Footer />

        {/* Slide-Out Shopping Cart Drawer */}
        {quoteOpen && (
          <div
            className="fixed inset-0 z-[70] overflow-y-auto bg-navy-950/85"
            role="dialog"
            aria-modal="true"
            aria-label="Custom quote builder"
            onMouseDown={(e) => { if (e.target === e.currentTarget) setQuoteOpen(false); }}
          >
            <div className="relative mx-auto my-0 sm:my-6 w-full max-w-6xl bg-concrete shadow-2xl">
              <button
                type="button"
                autoFocus
                onClick={() => setQuoteOpen(false)}
                className="absolute top-3 right-3 z-10 min-h-[44px] px-4 inline-flex items-center gap-2 bg-navy-900 hover:bg-navy-700 text-white font-display font-bold uppercase tracking-wider text-sm"
                aria-label="Close the quote builder"
              >
                Close <span aria-hidden="true">✕</span>
              </button>
              <QuoteBuilder preselectedProduct={quoteProduct} />
            </div>
          </div>
        )}

        <CartDrawer />

        {/* Product Details & Specs Modal */}
        {modalProduct && <ProductDetailModal key={modalProduct.id}
          product={modalProduct}
          isOpen={!!modalProduct}
          onClose={handleCloseModal}
          onRequestQuote={handleRequestQuote}
        />}

        {/* Floating WhatsApp Action Button */}
        <FloatingWhatsApp />
      </div>
    </CartProvider>
  );
}
