/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        clay: {
          50: '#FAF8F5',
          100: '#F4EFEA',
          200: '#E6DCD3',
          300: '#D5C4B4',
          400: '#B89F88',
          500: '#8C735B', // Core warm clay tone
          600: '#755F49',
          700: '#5C4A38',
          800: '#433629',
          900: '#2D241C',
        },
        terracotta: {
          500: '#C85A32',
          600: '#B04B26',
        },
        slateCustom: {
          850: '#17202E',
          900: '#0F172A',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'serif']
      }
    },
  },
  plugins: [],
}
