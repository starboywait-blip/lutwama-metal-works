import React, { useState } from 'react';
import {
  Lock,
  User,
  KeyRound,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Eye,
  EyeOff,
  Wrench
} from 'lucide-react';

export default function AdminLogin({ onLoginSuccess, onCancel }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || 'Authentication failed. Please check credentials.');
        setLoading(false);
        return;
      }

      // Save token in sessionStorage or localStorage
      localStorage.setItem('lutwama_admin_token', data.token);
      localStorage.setItem('lutwama_admin_user', JSON.stringify(data.user));

      onLoginSuccess(data.user);
    } catch (err) {
      console.error('Login request error:', err);
      setErrorMessage('Unable to connect to the backend server. Ensure Express is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen steel-dark text-white flex flex-col relative overflow-hidden">

      {/* Forge glow behind the plate */}
      <div className="absolute inset-0 forge-glow pointer-events-none" aria-hidden="true" />

      {/* Hazard edge across the top */}
      <div className="hazard-thin relative z-10 w-full" aria-hidden="true" />

      {/* Top Header */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 w-full flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 border border-navy-500 bg-navy-800 text-slate-200 hover:text-white hover:border-royal-500 font-display font-bold uppercase tracking-wider text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return to Storefront</span>
        </button>

        <div className="stencil text-slate-300 flex items-center gap-2">
          <span className="w-2 h-2 bg-green-400" aria-hidden="true"></span>
          <span>SQLite Database Active</span>
        </div>
      </div>

      {/* Main Login Plate */}
      <div className="relative z-10 w-full max-w-md mx-auto px-4 sm:px-6 py-8 my-auto">
        <div className="bg-navy-800 border border-navy-500 cut-corner shadow-2xl">
          <div className="hazard-thin" aria-hidden="true" />

          <div className="p-6 sm:p-9 space-y-6">

            {/* Brand Header */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white rounded-md overflow-hidden flex items-center justify-center shrink-0 border border-royal-400/60">
                  <img src="/images/logo.jpg" alt="" width="89" height="94" className="w-full h-full object-contain" />
                </div>
                <div className="leading-none">
                  <div className="font-display font-extrabold uppercase text-2xl tracking-tight text-white">
                    Lutwama <span className="text-royal-500">Metal Works</span>
                  </div>
                  <div className="stencil text-slate-300 mt-1.5 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-royal-400" aria-hidden="true" />
                    <span>Restricted Workshop Portal</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <h2 className="text-4xl text-white">
                  Workshop Manager Login
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed normal-case">
                  Sign in to manage customer orders, custom quotes, and product pricing in SQLite.
                </p>
              </div>
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div role="alert" className="bg-red-500/10 border border-red-400/50 border-l-4 border-l-red-400 p-3.5 text-red-200 text-sm flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-300 shrink-0 mt-px" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="admin-username" className="block stencil text-slate-200 mb-2">
                  Username / Admin ID
                </label>
                <div className="relative">
                  <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="admin-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Admin ID"
                    className="w-full pl-11 pr-4 min-h-[48px] bg-navy-900 border border-navy-500 text-white text-base focus:outline-none focus:border-royal-500 focus:ring-2 focus:ring-royal-500/40 transition-colors placeholder-slate-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block stencil text-slate-200 mb-2">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-11 pr-12 min-h-[48px] bg-navy-900 border border-navy-500 text-white text-base focus:outline-none focus:border-royal-500 focus:ring-2 focus:ring-royal-500/40 transition-colors placeholder-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-0 top-0 h-full w-12 flex items-center justify-center text-slate-300 hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-forge w-full text-lg py-3.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <Lock className="w-5 h-5" aria-hidden="true" />
                    <span>Log In to Dashboard</span>
                  </>
                )}
              </button>
            </form>

          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 py-6 px-4 text-center stencil text-slate-400 normal-case tracking-wider">
        Lutwama Metal Works • Kibuye–Entebbe Road, Kampala, Uganda
      </div>

    </div>
  );
}
