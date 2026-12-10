/** @type {import('tailwindcss').Config} */
// Lutwama Metal Works - "Bold Industrial" design system
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    // Sharper corners everywhere: industrial, not bubbly. (rounded-full stays a circle.)
    borderRadius: {
      none: '0',
      sm: '2px',
      DEFAULT: '2px',
      md: '3px',
      lg: '4px',
      xl: '6px',
      '2xl': '8px',
      '3xl': '10px',
      full: '9999px',
    },
    extend: {
      colors: {
        // Charcoal steel (dark surfaces, text)
        ink: {
          950: '#0A0C0E',
          900: '#101316',
          800: '#171B1F',
          700: '#1F252A',
          600: '#2A3239',
          500: '#3A444D',
          400: '#5A6670',
          300: '#8B96A0',
          200: '#B9C1C8',
          100: '#DDE2E6',
          50: '#F1F3F5',
        },
        // Forge / safety orange (the one accent colour)
        forge: {
          50: '#EEF5FF',
          100: '#D9E9FF',
          300: '#9CCBFF',
          400: '#5AA5FF',
          500: '#2E8BFF',
          600: '#1D6FE0',
          700: '#1555B0',
          800: '#0F3F85',
        },
        // Light "paper" surface for content sections
        paper: '#F2F3F4',
        concrete: '#ECEEF0', // alias used by App.jsx page background

        // ---- Legacy aliases so any leftover old class names still look on-brand ----
        navy: { 950: '#0A0C0E', 900: '#0F1215', 800: '#171B1F', 700: '#1F252A', 600: '#2A3239', 500: '#3A444D' },
        royal: {
          300: '#9CCBFF', 400: '#5AA5FF', 500: '#2E8BFF', 600: '#1D6FE0', 700: '#1555B0', 800: '#0F3F85',
        },
        slate: {
          50: '#F4F5F6', 100: '#E9ECEE', 200: '#D5DADF', 300: '#B9C1C8', 400: '#8B96A0',
          500: '#66717B', 600: '#4A545D', 700: '#323B43', 800: '#1F252A', 900: '#12161A',
        },
        steel: {
          100: '#E9ECEE', 200: '#D5DADF', 300: '#B9C1C8', 400: '#8B96A0', 500: '#66717B', 600: '#4A545D', 700: '#323B43',
        },
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'Impact', '"Arial Narrow"', 'sans-serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      letterSpacing: { stencil: '0.18em' },
      boxShadow: {
        plate: '0 1px 0 rgba(255,255,255,.06) inset, 0 12px 30px -12px rgba(0,0,0,.7)',
        'plate-orange': '0 0 0 1px rgba(46,139,255,.5), 0 14px 32px -12px rgba(46,139,255,.45)',
        industrial: '0 1px 0 rgba(10,12,14,.05), 0 10px 28px -14px rgba(10,12,14,.35)',
        'industrial-hover': '0 0 0 1px #2E8BFF, 0 16px 32px -14px rgba(46,139,255,.5)',
        forge: '0 0 48px rgba(46,139,255,.28)',
      },
      keyframes: {
        rise: { '0%': { opacity: '0', transform: 'translateY(18px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
        spark: { '0%,100%': { opacity: '.55' }, '50%': { opacity: '1' } },
        slideFromRight: { '0%': { opacity: '0', transform: 'translateX(48px)' }, '100%': { opacity: '1', transform: 'translateX(0)' } },
        slideFromLeft: { '0%': { opacity: '0', transform: 'translateX(-48px)' }, '100%': { opacity: '1', transform: 'translateX(0)' } },
        fadeIn: { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        rise: 'rise .7s cubic-bezier(.2,.7,.2,1) both',
        marquee: 'marquee 40s linear infinite',
        spark: 'spark 2.4s ease-in-out infinite',
        fadeIn: 'fadeIn .25s ease-out both',
        slideFromRight: 'slideFromRight .45s ease-out both',
        slideFromLeft: 'slideFromLeft .45s ease-out both',
      },
    },
  },
  plugins: [],
}
