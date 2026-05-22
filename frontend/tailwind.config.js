/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          navy: '#0f172a',
          blue: '#1d4ed8',
          accent: '#2563eb',
          light: '#eff6ff',
        },
        sidebar: {
          bg: '#ffffff',
          active: '#2563eb',
          text: '#1e293b',
          sub: '#64748b',
        },
        page: '#f8fafc',
        card: '#ffffff',
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.07), 0 1px 2px rgba(0,0,0,0.05)',
        'card-hover': '0 4px 12px rgba(0,0,0,0.10)',
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
}
