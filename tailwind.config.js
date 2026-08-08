/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        app: {
          bg: 'var(--bg-app)',
          surface: 'var(--bg-surface)',
          surfaceHover: 'var(--bg-surface-hover)',
          surfaceElevated: 'var(--bg-surface-elevated)',
          border: 'var(--border-color)',
          text: 'var(--text-primary)',
          textMuted: 'var(--text-secondary)',
          textDim: 'var(--text-muted)',
          accent: 'var(--color-accent)',
          accentHover: 'var(--color-accent-hover)',
          accentText: 'var(--color-accent-text)',
        }
      }
    },
  },
  plugins: [],
}

