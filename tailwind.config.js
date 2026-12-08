/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B1B33', 800: '#12264A', 700: '#1B3360', 600: '#28467d' },
        canvas: '#F7F8FA',
        teal: { DEFAULT: '#0EA5A4', 50: '#E6F7F7', 600: '#0B8584', 700: '#086A69' },
        risk: { high: '#DC2626', med: '#F59E0B', low: '#16A34A', na: '#94A3B8' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
      },
      boxShadow: { card: '0 1px 2px rgba(11,27,51,.04), 0 4px 16px rgba(11,27,51,.06)' },
    },
  },
  plugins: [],
}
