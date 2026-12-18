// Component hộp thoại xác nhận thuần Tailwind thay thế Modal.confirm của AntD
import { useEffect, useId, useRef, type ReactNode } from 'react'

export type ConfirmModalVariant = 'primary' | 'danger'

interface ConfirmModalProps {
  open: boolean
  title: string
  description?: ReactNode
  content?: ReactNode
  confirmText?: string
  cancelText?: string
  variant?: ConfirmModalVariant
  loading?: boolean
  onConfirm: () => void | Promise<void>
  onCancel: () => void
}

// Hiển thị hộp thoại xác nhận hỗ trợ phím Escape, click nền ngoài, focus trap và khôi phục focus
export default function ConfirmModal({
  open,
  title,
  description,
  content,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  variant = 'primary',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const titleId = useId()
  const descId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const confirmBtnRef = useRef<HTMLButtonElement>(null)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const bodyContent = description ?? content

  // Lưu phần tử đang focus trước khi mở, tự động focus nút an toàn và trả focus khi đóng
  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const target = variant === 'danger' ? cancelBtnRef.current : confirmBtnRef.current
    target?.focus()

    return () => {
      previousFocusRef.current?.focus()
      previousFocusRef.current = null
    }
  }, [open, variant])

  // Lắng nghe phím Escape để đóng và Tab/Shift+Tab để giữ focus bên trong hộp thoại
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) {
        onCancel()
        return
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusableElements = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        )
        if (focusableElements.length === 0) return

        const firstElement = focusableElements[0]
        const lastElement = focusableElements[focusableElements.length - 1]

        if (event.shiftKey) {
          if (document.activeElement === firstElement || !dialogRef.current.contains(document.activeElement)) {
            event.preventDefault()
            lastElement.focus()
          }
        } else if (document.activeElement === lastElement || !dialogRef.current.contains(document.activeElement)) {
          event.preventDefault()
          firstElement.focus()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, loading, onCancel])

  if (!open) return null

  const confirmButtonClass =
    variant === 'danger'
      ? 'bg-bad hover:bg-bad/90 text-white'
      : 'bg-brand hover:bg-brand-dim text-white'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      onClick={() => {
        if (!loading) onCancel()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyContent ? descId : undefined}
        onClick={(e) => e.stopPropagation()}
        className="bg-canvas border border-rule rounded-sm w-full max-w-md p-6 space-y-4"
      >
        <div className="space-y-1.5">
          <h3 id={titleId} className="font-display font-bold text-ink text-base leading-snug">
            {title}
          </h3>
          {bodyContent && (
            <div id={descId} className="text-dim text-xs leading-relaxed">
              {bodyContent}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-rule">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule rounded-sm text-xs font-medium text-ink disabled:opacity-50 cursor-pointer transition-colors"
          >
            {cancelText}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            disabled={loading}
            onClick={() => void onConfirm()}
            className={`px-4 py-2 rounded-sm text-xs font-medium disabled:opacity-50 cursor-pointer transition-colors ${confirmButtonClass}`}
          >
            {loading ? 'Đang xử lý...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
