/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        magizh: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#22C55E',
          600: '#16A34A',
          700: '#15803D',
          800: '#166534',
          900: '#14532D',
          950: '#052E16',
        },
        mg: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
          800: '#9A3412',
          900: '#7C2D12',
          950: '#431407',
        },
        cream: {
          50: '#FFFFFA',
          100: '#FDFBF7',
          200: '#FAF5EE',
          300: '#F3ECE0',
          400: '#E7DEC8',
        },
        darkbrown: {
          500: '#78350F',
          700: '#5A2508',
          800: '#451A03',
          900: '#38220F',
          950: '#241205',
        }
      },
    },
  },
  plugins: [],
}
