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
  const [isAdminView, setIsAdminView] = useState(false);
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
          onCancel={() => setIsAdminView(false)}
        />
      );
    }

    return (
      <AdminDashboard
        user={adminUser}
        onLogout={handleLogout}
        onClose={() => setIsAdminView(false)}
      />
    );
  }

  return (
    <CartProvider>
      <div className="min-h-screen bg-white text-slate-800 flex flex-col selection:bg-royal-600 selection:text-white">
        {/* Top Info Bar with live contact & workshop hours */}
        <TopInfoBar />

        {/* Sticky Navy Navbar */}
        <Navbar 
          onOpenQuoteModal={() => handleRequestQuote(null)} 
          onOpenAdmin={() => setIsAdminView(true)}
        />

        {/* Main Sections */}
        <main className="flex-1">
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

        {/* Deep Navy Footer */}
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
