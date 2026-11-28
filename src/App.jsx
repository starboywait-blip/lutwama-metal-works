import React, { useState, useEffect } from 'react';
import { CartProvider } from './context/CartContext';
import TopInfoBar from './components/TopInfoBar';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TrustBadges from './components/TrustBadges';
import Catalog from './components/Catalog';
import ProductDetailModal from './components/ProductDetailModal';
import QuoteBuilder from './components/QuoteBuilder';
import ProjectsGallery from './components/ProjectsGallery';
import LocationContact from './components/LocationContact';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import AdminDashboard from './components/AdminDashboard';
import AdminLogin from './components/AdminLogin';

export default function App() {
  const [modalProduct, setModalProduct] = useState(null);
  const [quoteProduct, setQuoteProduct] = useState(null);
  // The admin is a private address: yoursite.com/admin (there is no public button for it).
  const [isAdminView, setIsAdminView] = useState(
    () => window.location.pathname.replace(/\/+$/, '') === '/admin'
  );
  const leaveAdmin = () => {
    setIsAdminView(false);
    window.history.replaceState({}, '', '/');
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
  };

  const handleCloseModal = () => {
    setModalProduct(null);
  };

  const handleRequestQuote = (product) => {
    setQuoteProduct(product);
    const element = document.getElementById('quote-builder');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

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

  const handleLogout = () => {
    localStorage.removeItem('lutwama_admin_token');
    localStorage.removeItem('lutwama_admin_user');
    setAdminUser(null);
  };

  // Render Admin Gate
  if (isAdminView) {
    if (!adminUser) {
      return (
        <AdminLogin
          onLoginSuccess={(user) => setAdminUser(user)}
          onCancel={leaveAdmin}
        />
      );
    }

    return (
      <AdminDashboard
        user={adminUser}
        onLogout={handleLogout}
        onClose={leaveAdmin}
      />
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
          <Hero />
          <TrustBadges />
          <Catalog 
            onViewDetails={handleViewDetails} 
            onRequestQuote={handleRequestQuote} 
          />
          <QuoteBuilder preselectedProduct={quoteProduct} />
          <ProjectsGallery />
          <LocationContact />
        </main>

        {/* Charcoal Footer */}
        <Footer />

        {/* Slide-Out Shopping Cart Drawer */}
        <CartDrawer />

        {/* Product Details & Specs Modal */}
        <ProductDetailModal
          product={modalProduct}
          isOpen={!!modalProduct}
          onClose={handleCloseModal}
          onRequestQuote={handleRequestQuote}
        />

        {/* Floating WhatsApp Action Button */}
        <FloatingWhatsApp />
      </div>
    </CartProvider>
  );
}
