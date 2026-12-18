// Cấu hình Tailwind CSS theo hệ thống màu biến RGB và phông chữ không CDN
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Ánh xạ màu chính thức qua kênh RGB
      colors: {
        canvas: 'rgb(var(--color-canvas) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--color-surface) / <alpha-value>)',
          dim: 'rgb(var(--color-surface-dim) / <alpha-value>)',
        },
        rule: 'rgb(var(--color-rule) / <alpha-value>)',
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        dim: 'rgb(var(--color-dim) / <alpha-value>)',
        faint: 'rgb(var(--color-faint) / <alpha-value>)',
        'muted-icon': 'rgb(var(--color-muted-icon) / <alpha-value>)',
        brand: {
          DEFAULT: 'rgb(var(--color-brand) / <alpha-value>)',
          dim: 'rgb(var(--color-brand-dim) / <alpha-value>)',
        },
        ok: {
          DEFAULT: 'rgb(var(--color-ok) / <alpha-value>)',
          dim: 'rgb(var(--color-ok-dim) / <alpha-value>)',
        },
        warn: 'rgb(var(--color-warn) / <alpha-value>)',
        bad: 'rgb(var(--color-bad) / <alpha-value>)',
      },
      // Phông chữ hệ thống không dùng CDN ngoài, ưu tiên độ sắc nét trên Windows
      fontFamily: {
        sans: ["'Segoe UI'", 'system-ui', '-apple-system', "'Helvetica Neue'", 'Arial', 'sans-serif'],
        display: ["'Segoe UI'", 'system-ui', '-apple-system', "'Helvetica Neue'", 'Arial', 'sans-serif'],
        mono: ["'SFMono-Regular'", 'Consolas', "'Liberation Mono'", 'Menlo', 'monospace'],
      },
      // Tăng thêm thang kích thước chữ để dễ đọc hơn trên màn hình lớn
      fontSize: {
        xs: ['0.875rem', { lineHeight: '1.3125rem' }],
        sm: ['1rem', { lineHeight: '1.5rem' }],
        base: ['1.125rem', { lineHeight: '1.75rem' }],
        lg: ['1.25rem', { lineHeight: '1.875rem' }],
        xl: ['1.5rem', { lineHeight: '2rem' }],
        '2xl': ['1.75rem', { lineHeight: '2.25rem' }],
        '3xl': ['2.25rem', { lineHeight: '2.5rem' }],
      },
    },
  },
  plugins: [],
}

