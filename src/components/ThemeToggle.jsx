import React, { useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ className = '' }) {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('lutwama_theme', next ? 'dark' : 'light'); } catch { /* storage blocked */ }
    setDark(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className={`min-w-[40px] sm:min-w-[44px] min-h-[44px] inline-flex items-center justify-center bg-navy-800 hover:bg-navy-700 text-slate-100 border border-navy-500 hover:border-royal-500 transition-colors ${className}`}
    >
      {dark ? <Sun className="w-5 h-5 text-royal-400" aria-hidden="true" /> : <Moon className="w-5 h-5 text-royal-400" aria-hidden="true" />}
    </button>
  );
}
