import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#0f172a', muted: '#64748b', faint: '#94a3b8' },
        paper: '#f1f5f9',
        surface: '#ffffff',
        line: '#e2e8f0',
        brand: {
          DEFAULT: '#0d9488',
          dark: '#0f766e',
          light: '#99f6e4',
          soft: '#f0fdfa',
        },
        rust: '#e11d48',
        danger: '#e11d48',
        success: '#059669',
        warn: '#ea580c',
      },
      boxShadow: {
        card: '0 4px 24px -4px rgba(15, 23, 42, 0.08)',
      },
      keyframes: {
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'toast-in': 'toast-in 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
    },
  },
  plugins: [],
} satisfies Config;
