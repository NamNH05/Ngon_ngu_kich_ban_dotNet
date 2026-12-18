// Component bắt lỗi runtime của React và hiển thị màn hình khôi phục tối giản
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error?: Error
}

// Bắt lỗi render từ các component con và cung cấp nút tải lại hoặc về trang chủ
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.warn('[ErrorBoundary]', error, info.componentStack)
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="min-h-screen flex items-center justify-center p-6 bg-canvas">
            <div className="bg-canvas border border-rule rounded-sm p-8 max-w-md w-full text-center space-y-4">
              <div className="w-12 h-12 rounded-sm bg-bad/5 border border-bad/30 text-bad mx-auto flex items-center justify-center text-xs font-semibold">
                Lỗi
              </div>
              <h2 className="font-display font-bold text-ink text-lg">Đã xảy ra lỗi</h2>
              <p className="text-dim text-xs leading-relaxed">
                Ứng dụng gặp sự cố không mong muốn trong quá trình xử lý giao diện.
                {this.state.error?.message && (
                  <span className="block mt-2 font-mono text-[11px] text-bad bg-bad/5 p-2 rounded-sm border border-bad/30 text-left overflow-x-auto">
                    {this.state.error.message}
                  </span>
                )}
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center justify-center px-4 py-2 bg-brand text-white rounded-sm text-xs font-medium hover:bg-brand-dim transition-colors cursor-pointer"
                >
                  Tải lại trang
                </button>
                <button
                  type="button"
                  onClick={() => {
                    this.setState({ hasError: false, error: undefined })
                    window.location.href = '/'
                  }}
                  className="inline-flex items-center justify-center px-4 py-2 bg-surface border border-rule text-ink hover:bg-surface-dim rounded-sm text-xs font-medium transition-colors cursor-pointer"
                >
                  Về trang chủ
                </button>
              </div>
            </div>
          </div>
        )
      )
    }
    return this.props.children
  }
}

export default ErrorBoundary

