/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F1F2F5',
          100: '#E2E4EA',
          200: '#C5C9D5',
          500: '#767F9E', // Primary Slate Blue
          600: '#646C89',
          700: '#525870',
        },
        accent: {
          50: '#FEF9F3',
          100: '#FDF0DF',
          500: '#E8A34A', // Warm Amber
          600: '#D58F37',
        },
        gold: {
          500: '#E4C77D', // Soft Gold
        },
        cream: {
          500: '#EFE5C3', // Cream
        },
        success: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e', // secondary green accent
          600: '#16a34a',
        },
        neutral: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        premium: '0 4px 20px -2px rgba(0, 0, 0, 0.05), 0 2px 8px -1px rgba(0, 0, 0, 0.03)',
      }
    },
  },
  plugins: [],
}
