/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        /* Piscina - Committed pool blue */
        pool: {
          DEFAULT: '#0284c7',      /* Pool water saturation */
          50: '#e0f7fa',           /* Background tile accents */
          100: '#b2ebf2',          /* Reflection highlights */
          200: '#80deea',
          300: '#4dd0e1',
          400: '#26c4da',
          500: '#00bcd4',          /* Primary accent: 50% surface */
          600: '#00acc1',
          700: '#0097a7',
          800: '#00838f',
          900: '#006064',
        },
        /* Competition yellow - lane marks */
        yellow: {
          DEFAULT: '#eab308',
          100: '#fef08a',
          500: '#eab308',
        },
        /* Lane red 1/8 - lane markers */
        lane: {
          red: {
            DEFAULT: '#ef4444',
            dark: '#dc2626',
          },
        },
        /* Dark pool tiles */
        tile: {
          dark: '#030712',
          base: '#1e293b',
        },
        navy: {
          950: '#040b16',
          900: '#071326',
          800: '#0c203e',
          700: '#13315c',
        },
        cyan: {
          400: '#22d3ee',
          500: '#06b6d4',
        },
      },
      fontFamily: {
        display: ['"Chakra Petch"', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      animation: {
        'water-ripple': 'waterRipple 0.4s ease-out',
      },
      keyframe: {
        waterRipple: {
          '0%': { transform: 'scale(0.95)', opacity: 0.4 },
          '50%': { transform: 'scale(1.05)', opacity: 0.6 },
          '100%': { transform: 'scale(1)', opacity: 0.3 },
        },
      },
    },
  },
  plugins: [],
};
