/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        ivory: 'var(--bg-ivory)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        border: 'var(--border-default)',
        'border-strong': 'var(--border-strong)',
        brand: {
          DEFAULT: 'var(--brand-primary)',
          hover: 'var(--brand-primary-hover)',
          foreground: 'var(--brand-primary-foreground)',
          soft: 'var(--brand-primary-soft)',
        },
        accent: {
          DEFAULT: 'var(--brand-accent)',
          hover: 'var(--brand-accent-hover)',
          foreground: 'var(--brand-accent-foreground)',
          soft: 'var(--brand-accent-soft)',
        },
        success: {
          DEFAULT: 'var(--status-success)',
          soft: 'var(--status-success-soft)',
          foreground: 'var(--status-success-foreground)',
        },
        warning: {
          DEFAULT: 'var(--status-warning)',
          soft: 'var(--status-warning-soft)',
          foreground: 'var(--status-warning-foreground)',
        },
        danger: {
          DEFAULT: 'var(--status-danger)',
          soft: 'var(--status-danger-soft)',
          foreground: 'var(--status-danger-foreground)',
        },
        info: {
          DEFAULT: 'var(--status-info)',
          soft: 'var(--status-info-soft)',
          foreground: 'var(--status-info-foreground)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        manrope: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        fraunces: ['Fraunces', 'Georgia', 'serif'],
        serif: ['Fraunces', 'Playfair Display', 'Georgia', 'serif'],
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.375rem',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(41, 45, 42, 0.05)',
        popover: '0 10px 25px -5px rgba(41, 45, 42, 0.12), 0 4px 10px -6px rgba(41, 45, 42, 0.08)',
      },
    },
  },
  plugins: [],
};
