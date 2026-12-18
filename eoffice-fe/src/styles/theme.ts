// Cấu hình theme Ant Design theo phong cách Swiss Minimalism nền sáng
import { theme as antdTheme, type ThemeConfig } from 'antd'
import { SWISS_TOKENS } from './tokens'

// Áp dụng thuật toán nền sáng, bo góc 2px và loại bỏ đổ bóng
export const theme: ThemeConfig = {
  algorithm: antdTheme.defaultAlgorithm,
  token: {
    colorPrimary: SWISS_TOKENS.colors.brand,
    colorSuccess: SWISS_TOKENS.colors.ok,
    colorWarning: SWISS_TOKENS.colors.warn,
    colorError: SWISS_TOKENS.colors.bad,
    colorTextBase: SWISS_TOKENS.colors.ink,
    colorBgBase: SWISS_TOKENS.colors.canvas,
    colorBgContainer: SWISS_TOKENS.colors.canvas,
    colorBgLayout: SWISS_TOKENS.colors.surface,
    colorBorder: SWISS_TOKENS.colors.rule,
    colorBorderSecondary: SWISS_TOKENS.colors.rule,
    borderRadius: SWISS_TOKENS.borderRadius,
    fontFamily: SWISS_TOKENS.fonts.sans,
    fontFamilyCode: SWISS_TOKENS.fonts.mono,
    fontSize: 17,
    boxShadow: 'none',
    boxShadowSecondary: 'none',
  },
  components: {
    Layout: {
      headerBg: SWISS_TOKENS.colors.canvas,
      siderBg: SWISS_TOKENS.colors.surface,
      bodyBg: SWISS_TOKENS.colors.canvas,
    },
  },
}
