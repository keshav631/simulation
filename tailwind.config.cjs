/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff7ff',
          100: '#dff0ff',
          200: '#bfe1ff',
          300: '#9fd2ff',
          400: '#6fbaff',
          500: '#3fa3ff',
          600: '#2a82db',
          700: '#2066af',
          800: '#174a82',
          900: '#0e2e55',
        },
        eco: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b'
        }
      }
    },
  },
  plugins: [],
}


