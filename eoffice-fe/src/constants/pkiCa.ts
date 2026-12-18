/**
 * Trạng thái Root CA trên máy chủ theo tài liệu API mục 4.7 & 5.12
 * Sử dụng trong phân hệ quản trị PKI (/admin/pki/ca).
 */

export const PKI_CA_STATES = {
  NOT_INITIALIZED: 'NOT_INITIALIZED', // Root CA chưa được khởi tạo (canInitialize = true)
  READY: 'READY',                     // Root CA đã được khởi tạo và sẵn sàng ký phát hành
  EXPIRED: 'EXPIRED',                 // Root CA đã hết hạn chứng thư
  RECOVERY_REQUIRED: 'RECOVERY_REQUIRED', // Dữ liệu PKI không đồng bộ hoặc lỗi tệp, cần khôi phục
} as const

export type PkiCaState = (typeof PKI_CA_STATES)[keyof typeof PKI_CA_STATES]

export const PKI_CA_STATE_LABELS: Record<PkiCaState, string> = {
  NOT_INITIALIZED: 'Chưa khởi tạo',
  READY: 'Sẵn sàng hoạt động',
  EXPIRED: 'Chứng thư đã hết hạn',
  RECOVERY_REQUIRED: 'Cần khôi phục bộ khóa',
}

// Bảng màu badge trạng thái Root CA dùng token semantic chuẩn
export const PKI_CA_STATE_BADGES: Record<
  PkiCaState,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  READY: {
    label: 'Sẵn sàng hoạt động',
    bg: 'bg-ok/5',
    text: 'text-ok',
    border: 'border-ok/30',
    dot: 'bg-ok',
  },
  NOT_INITIALIZED: {
    label: 'Chưa khởi tạo',
    bg: 'bg-warn/5',
    text: 'text-warn',
    border: 'border-warn/30',
    dot: 'bg-warn',
  },
  EXPIRED: {
    label: 'Chứng thư đã hết hạn',
    bg: 'bg-bad/5',
    text: 'text-bad',
    border: 'border-bad/30',
    dot: 'bg-bad',
  },
  RECOVERY_REQUIRED: {
    label: 'Cần khôi phục bộ khóa',
    bg: 'bg-bad/5',
    text: 'text-bad',
    border: 'border-bad/30',
    dot: 'bg-bad',
  },
}

export default PKI_CA_STATES
