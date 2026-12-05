// Ce fichier relie Tailwind CSS aux variables de src/styles/variables.css.
// MODIFIER ICI : ajoutez une couleur dans variables.css puis exposez-la ici.
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'primary-deep': 'var(--color-primary-deep)',
        'primary-strong': 'var(--color-primary-strong)',
        'primary-soft': 'var(--color-primary-soft)',
        'primary-muted': 'var(--color-primary-muted)',
        accent: 'var(--color-accent)',
        'accent-strong': 'var(--color-accent-strong)',
        'accent-soft': 'var(--color-accent-soft)',
        'on-accent': 'var(--color-on-accent)',
        success: 'var(--color-success)',
        'success-soft': 'var(--color-success-soft)',
        danger: 'var(--color-danger)',
        'danger-soft': 'var(--color-danger-soft)',
        warning: 'var(--color-warning)',
        'warning-soft': 'var(--color-warning-soft)',
        info: 'var(--color-info)',
        'info-soft': 'var(--color-info-soft)',
        bg: 'var(--color-bg)',
        surface: 'rgb(var(--rgb-surface) / <alpha-value>)',
        'surface-2': 'rgb(var(--rgb-surface-2) / <alpha-value>)',
        'surface-3': 'rgb(var(--rgb-surface-3) / <alpha-value>)',
        line: 'var(--color-border)',
        'line-strong': 'var(--color-border-strong)',
        text: 'var(--color-text)',
        muted: 'var(--color-muted)',
        'text-soft': 'var(--color-text-soft)',
        'on-primary': 'var(--color-on-primary)',
      },
      fontFamily: {
        title: ['var(--font-title)'],
        body: ['var(--font-body)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        card: 'var(--radius-card)',
        soft: 'var(--radius-soft)',
        pill: 'var(--radius-pill)',
      },
      boxShadow: {
        soft: 'var(--shadow-card)',
        lift: 'var(--shadow-lift)',
        glow: 'var(--shadow-glow)',
      },
      spacing: {
        1: 'var(--space-1)',
        2: 'var(--space-2)',
        3: 'var(--space-3)',
        4: 'var(--space-4)',
      },
      backgroundImage: {
        'hero-glow': 'var(--gradient-hero)',
        'primary-gradient': 'var(--gradient-primary)',
        'accent-gradient': 'var(--gradient-accent)',
      },
    },
  },
  plugins: [],
}
