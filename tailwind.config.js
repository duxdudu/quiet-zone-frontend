/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand palette
        navy:    { DEFAULT: '#021024', 600: '#052659' },
        steel:   { DEFAULT: '#5483B3' },
        sky:     { DEFAULT: '#7DA0CA' },
        ice:     { DEFAULT: '#C1E8FF' },
        // Status
        quiet:    '#22c55e',
        moderate: '#eab308',
        loud:     '#f97316',
        critical: '#ef4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':  'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        slideUp: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
};
