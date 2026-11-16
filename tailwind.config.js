/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0A1C2E',
          800: '#0F2942', // Deep navy blue headers/footers
          700: '#163859',
          600: '#1F4C74',
        },
        royal: {
          500: '#2563EB',
          600: '#1D4ED8', // Vibrant royal blue primary buttons & highlights
          700: '#1E40AF',
          800: '#1E3A8A',
        },
        slate: {
          900: '#0F172A',
          800: '#1E293B', // Dark slate text
          700: '#334155',
          600: '#475569',
          500: '#64748B',
          400: '#94A3B8',
          200: '#E2E8F0',
          100: '#F1F5F9',
          50: '#F8FAFC', // Soft cool-gray section dividers
        },
        steel: {
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'industrial': '0 4px 20px -2px rgba(15, 41, 66, 0.08), 0 2px 6px -1px rgba(15, 41, 66, 0.04)',
        'industrial-hover': '0 10px 25px -3px rgba(29, 78, 216, 0.15), 0 4px 10px -2px rgba(15, 41, 66, 0.08)',
      }
    },
  },
  plugins: [],
}
