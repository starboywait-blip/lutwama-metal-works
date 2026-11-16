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
    <div className="min-h-screen bg-navy-900 text-white flex flex-col justify-between relative overflow-hidden selection:bg-royal-600 selection:text-white">
      
      {/* Industrial Blueprint Subtle Grid Background */}
      <div 
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#60A5FA 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* Decorative Radial Lighting */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-royal-600/20 blur-[120px] pointer-events-none rounded-full"></div>

      {/* Top Header */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex items-center justify-between">
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-navy-800/80 hover:bg-navy-700 px-3.5 py-2 rounded-xl border border-navy-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Storefront</span>
        </button>

        <div className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-green-400"></span>
          <span>SQLite Database Active</span>
        </div>
      </div>

      {/* Main Login Box */}
      <div className="relative z-10 max-w-md w-full mx-auto px-4 sm:px-6 my-auto">
        <div className="bg-navy-800/90 backdrop-blur-md rounded-3xl p-7 sm:p-9 border border-navy-700 shadow-2xl space-y-6">
          
          {/* Brand Header */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-royal-500 to-royal-700 flex items-center justify-center text-white mx-auto shadow-lg shadow-royal-600/30 border border-blue-400/30">
              <Lock className="w-7 h-7 stroke-[2.2]" />
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-900 border border-navy-700 text-blue-300 text-[10px] font-mono uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Restricted Workshop Portal</span>
            </div>

            <h2 className="text-2xl font-black text-white tracking-tight">
              Workshop Manager Login
            </h2>
            <p className="text-xs text-slate-400">
              Sign in to manage customer orders, custom quotes, and product pricing in SQLite.
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="bg-red-500/10 border border-red-500/30 p-3.5 rounded-xl text-red-300 text-xs flex items-center gap-2.5 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-300 mb-1.5 uppercase font-mono text-[10px] tracking-wider">
                Username / Admin ID
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full pl-10 pr-4 py-3 bg-navy-900 border border-navy-700 rounded-xl text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-royal-500/40 focus:border-royal-500 transition-all placeholder-slate-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-300 mb-1.5 uppercase font-mono text-[10px] tracking-wider">
                Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-3 bg-navy-900 border border-navy-700 rounded-xl text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-royal-500/40 focus:border-royal-500 transition-all placeholder-slate-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-royal-600 hover:bg-royal-700 text-white font-bold text-sm py-3.5 px-4 rounded-xl transition-all shadow-lg shadow-royal-600/30 hover:shadow-royal-600/50 active:scale-95 disabled:opacity-50 border border-blue-400/30 mt-2"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Log In to Dashboard</span>
                </>
              )}
            </button>
          </form>


        </div>
      </div>

      {/* Footer */}
      <div className="relative z-10 py-6 text-center text-xs text-slate-500 font-mono">
        Lutwama Metal Works • Kibuye–Entebbe Road, Kampala, Uganda
      </div>

    </div>
  );
}
