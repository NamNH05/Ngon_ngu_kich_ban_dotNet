// Component nhãn trạng thái tối giản theo chuẩn Swiss Minimalism
import type { ReactNode } from 'react'

export type StatusBadgeVariant = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad'

interface StatusBadgeProps {
  variant?: StatusBadgeVariant
  children: ReactNode
  showDot?: boolean
  className?: string
}

// Bảng ánh xạ màu viền, nền và chữ theo từng variant
const VARIANT_STYLES: Record<StatusBadgeVariant, { container: string }> = {
  neutral: {
    container: 'bg-surface text-dim border-rule',
  },
  accent: {
    container: 'bg-brand/5 text-brand border-brand/30',
  },
  ok: {
    container: 'bg-ok/5 text-ok border-ok/30',
  },
  warn: {
    container: 'bg-warn/5 text-warn border-warn/30',
  },
  bad: {
    container: 'bg-bad/5 text-bad border-bad/30',
  },
}

// Hiển thị nhãn trạng thái với viền 1px, bo góc 2px (không dùng chấm tròn ở đầu)
export default function StatusBadge({
  variant = 'neutral',
  children,
  className = '',
}: StatusBadgeProps) {
  const styles = VARIANT_STYLES[variant]

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-xs font-medium leading-tight ${styles.container} ${className}`}
    >
      <span>{children}</span>
    </span>
  )
}
