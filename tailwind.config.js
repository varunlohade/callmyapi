/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces — a quiet, paper-white system.
        bg: '#ffffff', // primary canvas
        panel: '#fbfbfd', // chrome bars (header, tab bar)
        panel2: '#f5f5f7', // input fills, hover states (Apple light gray)
        border: '#e6e6eb', // hairline borders
        // Ink
        text: '#1d1d1f', // near-black, like Apple
        muted: '#86868b', // secondary gray
        faint: '#aeaeb2', // tertiary / placeholders
        // Brand — yellow is a *fill*, never body text.
        accent: '#ffd60a', // system yellow
        'accent-hover': '#f2c200',
        'accent-tint': '#fffae0', // pale wash for highlights
        // Method / status hues, tuned to read on white.
        get: '#1a7f37',
        post: '#bf6a02',
        put: '#0a66c2',
        patch: '#7c3aed',
        delete: '#c9252c',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Text',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SF Mono',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'monospace',
        ],
      },
      boxShadow: {
        // Restrained, Apple-grade elevation.
        card: '0 1px 2px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
        pop: '0 8px 40px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
        focus: '0 0 0 3.5px rgba(255,214,10,0.35)',
      },
      borderRadius: {
        '2xl': '16px',
      },
    },
  },
  plugins: [],
};
