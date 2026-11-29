import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Gloria Harpa luxury palette
        gold: {
          50: '#FEFBF7',
          100: '#FCF5EB',
          200: '#F5E6D3',
          300: '#E8D7BB',
          400: '#D4B896',
          500: '#B89968', // Primary gold
          600: '#A68452',
          700: '#8A6B3F',
          800: '#6E532F',
          900: '#513820',
        },
        cream: {
          50: '#FFFBF8',
          100: '#F5F1EB', // Background cream
          200: '#EBE5DE',
          300: '#E1D9D0',
          400: '#D7CCC2',
          500: '#CCC0B4',
          600: '#B5A9A1',
        },
        brown: {
          50: '#F7F5F3',
          100: '#EFEAE6',
          200: '#E5D9D1',
          300: '#D9CABC',
          400: '#C9B3A0',
          500: '#B39584',
          600: '#9B7D6C',
          700: '#7A6150',
          800: '#5A483A',
          900: '#3E3E3E', // Deep espresso (text)
        },
      },
      fontFamily: {
        display: ['Playfair Display', 'serif'],
        body: ['Lora', 'serif'],
        sans: ['-apple-system', 'BlinkMacSystemFont', 'segoe-ui', 'roboto', 'sans-serif'],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      fontSize: {
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['14px', { lineHeight: '20px' }],
        base: ['16px', { lineHeight: '24px' }],
        lg: ['18px', { lineHeight: '28px' }],
        xl: ['20px', { lineHeight: '28px' }],
        '2xl': ['24px', { lineHeight: '32px' }],
        '3xl': ['30px', { lineHeight: '36px' }],
        '4xl': ['36px', { lineHeight: '44px' }],
        '5xl': ['48px', { lineHeight: '56px' }],
        '6xl': ['60px', { lineHeight: '68px' }],
        '7xl': ['72px', { lineHeight: '80px' }],
      },
    },
  },
  plugins: [],
}
export default config
