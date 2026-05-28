import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        landing: ['"Public Sans"', '"DM Sans"', 'system-ui', 'sans-serif'],
        'landing-display': ['"Plus Jakarta Sans"', '"Public Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          DEFAULT: '#0f172a',
          muted: '#64748b',
          faint: '#94a3b8',
        },
        paper: '#f1f5f9',
        surface: '#ffffff',
        line: '#e2e8f0',
        brand: {
          DEFAULT: '#0d9488',
          dark: '#0f766e',
          light: '#99f6e4',
          soft: '#f0fdfa',
          glow: 'rgba(13, 148, 136, 0.35)',
        },
        admin: {
          DEFAULT: '#6366f1',
          dark: '#4f46e5',
          soft: '#eef2ff',
        },
        rust: '#e11d48',
        gold: '#d97706',
        success: '#059669',
        warn: '#ea580c',
      },
      boxShadow: {
        panel: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        card: '0 4px 24px -4px rgba(15, 23, 42, 0.08), 0 2px 8px -2px rgba(15, 23, 42, 0.04)',
        cardHover: '0 20px 40px -12px rgba(13, 148, 136, 0.2), 0 8px 16px -8px rgba(15, 23, 42, 0.1)',
        glow: '0 0 40px -8px var(--tw-shadow-color)',
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        'blob-drift': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(12px, -20px) scale(1.05)' },
          '66%': { transform: 'translate(-8px, 12px) scale(0.98)' },
        },
        'gradient-shift': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% center' },
          '100%': { backgroundPosition: '-200% center' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', opacity: '0.8' },
          '50%': { transform: 'scale(1)', opacity: '0.4' },
          '100%': { transform: 'scale(0.95)', opacity: '0.8' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'fade-in': 'fade-in 0.4s ease-out forwards',
        shimmer: 'shimmer 2.5s linear infinite',
        float: 'float 4s ease-in-out infinite',
        'blob-drift': 'blob-drift 14s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 8s ease infinite',
        marquee: 'marquee 28s linear infinite',
        'shimmer-btn': 'shimmer 3s linear infinite',
        'pulse-ring': 'pulse-ring 2s ease-in-out infinite',
      },
      backgroundImage: {
        'mesh-owner':
          'radial-gradient(at 40% 20%, rgba(13,148,136,0.15) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(99,102,241,0.08) 0px, transparent 50%), radial-gradient(at 0% 50%, rgba(13,148,136,0.1) 0px, transparent 50%)',
        'mesh-login':
          'radial-gradient(ellipse 80% 50% at 20% 40%, rgba(13,148,136,0.4) 0%, transparent 50%), radial-gradient(ellipse 60% 40% at 80% 20%, rgba(99,102,241,0.3) 0%, transparent 50%)',
        'mesh-landing':
          'radial-gradient(ellipse 100% 80% at 0% 0%, rgba(124,58,237,0.12) 0%, transparent 50%), radial-gradient(ellipse 70% 55% at 50% 30%, rgba(244,114,182,0.14) 0%, transparent 50%), radial-gradient(ellipse 80% 60% at 100% 0%, rgba(249,115,22,0.1) 0%, transparent 45%), radial-gradient(ellipse 55% 45% at 85% 80%, rgba(236,72,153,0.1) 0%, transparent 50%)',
        'landing-hero':
          'linear-gradient(135deg, #0f0a1e 0%, #1a1033 40%, #0f172a 100%)',
      },
    },
  },
  plugins: [],
} satisfies Config;
