// Tập trung các design token theo phong cách Swiss Minimalism dùng chung cho JS và AntD

// Bộ token chuẩn hóa màu sắc, phông chữ và bo góc mặc định
export const SWISS_TOKENS = {
  // Bo góc mặc định 2px
  borderRadius: 2,
  // Bảng màu chính thức và alias chuyển tiếp
  colors: {
    canvas: '#FAFAFA',
    surface: '#F4F4F2',
    surfaceDim: '#EAEAE6',
    rule: '#E0E0DC',
    ink: '#0A0A0A',
    dim: '#262626',
    faint: '#404040',
    mutedIcon: '#8C8C8C',
    brand: '#0047AB',
    brandDim: '#003580',
    ok: '#15803D',
    okDim: '#166534',
    warn: '#92400E',
    bad: '#B91C1C',
    cyan: '#0369A1',
  },
  // Phông chữ hệ thống không phụ thuộc CDN
  fonts: {
    sans: "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif",
    mono: "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
  },
} as const

export type SwissTokens = typeof SWISS_TOKENS
