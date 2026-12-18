// Component hộp thông báo cảnh báo/trạng thái theo chuẩn Swiss Minimalism
import type { ReactNode } from 'react'

export type AlertBannerVariant = 'info' | 'accent' | 'ok' | 'warn' | 'bad' | 'neutral'

interface AlertBannerProps {
  variant?: AlertBannerVariant
  title?: string
  children?: ReactNode
  action?: ReactNode
  onClose?: () => void
  className?: string
}

// Bảng ánh xạ kiểu viền, vạch nhấn trái 2px và màu chữ tương phản WCAG AA
const VARIANT_STYLES: Record<AlertBannerVariant, { container: string; title: string }> = {
  info: {
    container: 'bg-brand/5 border-rule border-l-brand text-ink',
    title: 'text-brand',
  },
  accent: {
    container: 'bg-brand/5 border-rule border-l-brand text-ink',
    title: 'text-brand',
  },
  ok: {
    container: 'bg-ok/5 border-rule border-l-ok text-ink',
    title: 'text-ok',
  },
  warn: {
    container: 'bg-warn/5 border-rule border-l-warn text-ink',
    title: 'text-warn',
  },
  bad: {
    container: 'bg-bad/5 border-rule border-l-bad text-ink',
    title: 'text-bad',
  },
  neutral: {
    container: 'bg-surface border-rule border-l-muted-icon text-ink',
    title: 'text-ink',
  },
}

// Hiển thị khối thông báo viền 1px kết hợp nhấn trái 2px trên nền sáng
export default function AlertBanner({
  variant = 'info',
  title,
  children,
  action,
  onClose,
  className = '',
}: AlertBannerProps) {
  const styles = VARIANT_STYLES[variant]

  return (
    <div
      role={variant === 'bad' || variant === 'warn' ? 'alert' : 'status'}
      className={`border border-l-2 rounded-sm px-3.5 py-2.5 text-xs flex items-start justify-between gap-3 ${styles.container} ${className}`}
    >
      <div className="min-w-0 flex-1 space-y-0.5">
        {title && <div className={`font-semibold leading-snug ${styles.title}`}>{title}</div>}
        {children && <div className="text-dim leading-relaxed">{children}</div>}
      </div>

      {(action || onClose) && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng thông báo"
              className="px-1.5 py-0.5 rounded-sm border border-rule bg-canvas text-dim hover:text-ink text-xs cursor-pointer transition-colors"
            >
              Đóng
            </button>
          )}
        </div>
      )}
    </div>
  )
}
