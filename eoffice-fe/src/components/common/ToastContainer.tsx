// Hệ thống thông báo toast tối giản thay thế message của Ant Design
import { useCallback, useEffect, useRef, useState } from 'react'
import { subscribeToast, type ToastItem, type ToastListener, type ToastVariant } from './toast'

// Bảng ánh xạ vạch nhấn trái và nhãn phân loại cho từng mức độ thông báo
const VARIANT_STYLES: Record<ToastVariant, { border: string; label: string; labelColor: string }> = {
  info: {
    border: 'border-l-brand',
    label: 'Thông tin',
    labelColor: 'text-brand',
  },
  success: {
    border: 'border-l-ok',
    label: 'Thành công',
    labelColor: 'text-ok',
  },
  warning: {
    border: 'border-l-warn',
    label: 'Cảnh báo',
    labelColor: 'text-warn',
  },
  error: {
    border: 'border-l-bad',
    label: 'Lỗi',
    labelColor: 'text-bad',
  },
}

// Component container hiển thị danh sách toast ở góc trên bên phải
export default function ToastContainer() {
  const [items, setItems] = useState<ToastItem[]>([])
  const timeoutsRef = useRef<Map<number, number>>(new Map())

  // Xóa toast theo id và hủy bộ đếm thời gian tương ứng nếu còn tồn tại
  const dismissToast = useCallback((id: number) => {
    const timerId = timeoutsRef.current.get(id)
    if (timerId !== undefined) {
      window.clearTimeout(timerId)
      timeoutsRef.current.delete(id)
    }
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  // Đăng ký lắng nghe sự kiện toast và dọn dẹp toàn bộ timer khi unmount
  useEffect(() => {
    const timeoutsMap = timeoutsRef.current
    const handleNewToast: ToastListener = (newItem) => {
      setItems((prev) => [...prev, newItem])
      const timerId = window.setTimeout(() => {
        timeoutsMap.delete(newItem.id)
        setItems((prev) => prev.filter((item) => item.id !== newItem.id))
      }, newItem.duration)
      timeoutsMap.set(newItem.id, timerId)
    }

    const unsubscribe = subscribeToast(handleNewToast)
    return () => {
      unsubscribe()
      timeoutsMap.forEach((timerId) => window.clearTimeout(timerId))
      timeoutsMap.clear()
    }
  }, [])

  if (items.length === 0) return null

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed top-4 left-4 right-4 sm:left-auto sm:w-full sm:max-w-sm z-[60] flex flex-col gap-2 pointer-events-none"
    >
      {items.map((item) => {
        const style = VARIANT_STYLES[item.variant]
        return (
          <div
            key={item.id}
            role={item.variant === 'error' || item.variant === 'warning' ? 'alert' : 'status'}
            className={`pointer-events-auto bg-canvas border border-rule border-l-2 ${style.border} rounded-sm px-3.5 py-2.5 text-xs flex items-start justify-between gap-3`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className={`font-semibold leading-none ${style.labelColor}`}>{style.label}</div>
              <p className="text-ink leading-relaxed break-words">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Đóng thông báo"
              className="px-1.5 py-0.5 rounded-sm border border-rule bg-surface text-dim hover:text-ink text-[11px] cursor-pointer shrink-0 transition-colors"
            >
              Đóng
            </button>
          </div>
        )
      })}
    </div>
  )
}
