// Tiện ích phát sự kiện thông báo toast dùng chung ngoài cây React component
export type ToastVariant = 'info' | 'success' | 'warning' | 'error'

export interface ToastItem {
  id: number
  variant: ToastVariant
  message: string
  duration: number
}

export type ToastListener = (item: ToastItem) => void

let nextToastId = 1
const listeners = new Set<ToastListener>()

// Phát sự kiện tạo toast mới tới các ToastContainer đang lắng nghe
function emitToast(variant: ToastVariant, message: string, duration = 4000) {
  const item: ToastItem = {
    id: nextToastId++,
    variant,
    message,
    duration,
  }
  listeners.forEach((listener) => listener(item))
}

// Đăng ký listener nhận thông báo mới và trả về hàm hủy đăng ký
export function subscribeToast(listener: ToastListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// API gọi thông báo nhanh từ bất kỳ component hoặc module nào
export const toast = {
  info: (message: string, duration?: number) => emitToast('info', message, duration),
  success: (message: string, duration?: number) => emitToast('success', message, duration),
  warning: (message: string, duration?: number) => emitToast('warning', message, duration),
  error: (message: string, duration?: number) => emitToast('error', message, duration),
}
