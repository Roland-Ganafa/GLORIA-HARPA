import type { Config } from 'tailwindcss'

// Mocha + Blush — Gloria Harpa Website Design Book v1, page 3.
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        mocha: '#3B2418', // all text, buttons, icons
        cream: '#FBF4EC', // page background
        blush: '#F4C6CC', // heroes, highlights (background only)
        softblush: '#F9E1E4', // cards, chips, panels
        rose: '#9E3149', // small labels
        muted: '#6E5546', // secondary text (never on blush)
        gold: '#8A6424', // wordmark only
        line: '#E2BFC3', // borders
        paper: '#FFFAF5', // raised surfaces on cream
        ok: '#2F5D3A',
        warn: '#7A4A00',
        danger: '#9B1C1C',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '22px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(59,36,24,0.06), 0 8px 24px -12px rgba(59,36,24,0.18)',
        lift: '0 2px 4px rgba(59,36,24,0.08), 0 16px 40px -16px rgba(59,36,24,0.28)',
      },
      maxWidth: {
        shop: '72rem',
      },
    },
  },
  plugins: [],
}

export default config
