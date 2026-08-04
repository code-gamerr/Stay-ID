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
          DEFAULT: 'var(--color-ink)',
          muted: 'var(--color-ink-muted)',
          faint: 'var(--color-ink-faint)',
        },
        paper: 'var(--color-paper)',
        surface: {
          DEFAULT: 'var(--color-surface)',
          raised: 'var(--color-surface-raised)',
        },
        line: 'var(--color-line)',
        brand: {
          DEFAULT: 'var(--color-brand)',
          dark: 'var(--color-brand-dark)',
          light: 'var(--color-brand-light)',
          soft: 'var(--color-brand-soft)',
          glow: 'var(--color-brand-glow)',
        },
        admin: {
          DEFAULT: 'var(--color-admin)',
          dark: 'var(--color-admin-dark)',
          soft: 'var(--color-admin-soft)',
        },
        rust: 'var(--color-danger)',
        gold: 'var(--color-warn)',
        success: 'var(--color-success)',
        warn: 'var(--color-warn)',
        danger: 'var(--color-danger)',
      },
      boxShadow: {
        panel: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        card: '0 4px 24px -4px rgba(15, 23, 42, 0.08), 0 2px 8px -2px rgba(15, 23, 42, 0.04)',
        cardHover: '0 20px 40px -12px rgba(13, 148, 136, 0.18), 0 8px 16px -8px rgba(15, 23, 42, 0.08)',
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
          '0%': { backgroundPosition: '200% center' },
          '100%': { backgroundPosition: '-200% center' },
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
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', opacity: '0.8' },
          '50%': { transform: 'scale(1)', opacity: '0.4' },
          '100%': { transform: 'scale(0.95)', opacity: '0.8' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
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
        'toast-in': 'toast-in 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards',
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
