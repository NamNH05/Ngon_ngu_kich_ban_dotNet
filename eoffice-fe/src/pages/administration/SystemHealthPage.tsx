// Trang kiểm tra sức khỏe kết nối backend và trạng thái Root CA PKI
import { useCallback, useEffect, useState } from 'react'
import healthApi, { type HealthResult } from '../../api/health.api'
import AdminPkiCard from '../../components/administration/AdminPkiCard'
import StatusBadge from '../../components/common/StatusBadge'

// Hiển thị thông tin kết nối backend và thẻ quản trị Root CA
export default function SystemHealthPage() {
  const [health, setHealth] = useState<HealthResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [checkedAt, setCheckedAt] = useState<Date | null>(null)
  const [responseTime, setResponseTime] = useState<number | null>(null)

  // Gọi API kiểm tra trạng thái backend và đo thời gian phản hồi
  const checkHealth = useCallback(async () => {
    setLoading(true)
    setError('')
    const startedAt = performance.now()
    try {
      const result = await healthApi.check()
      setHealth(result)
      setResponseTime(Math.round(performance.now() - startedAt))
      setCheckedAt(new Date())
    } catch (requestError: unknown) {
      const message = (requestError as { response?: { data?: { message?: string } } })?.response?.data?.message
      setHealth(null)
      setResponseTime(Math.round(performance.now() - startedAt))
      setCheckedAt(new Date())
      setError(message || 'Không thể kết nối tới backend health check.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void checkHealth()
  }, [checkHealth])

  const isUp = String(health?.status || '').toUpperCase() === 'UP'

  return (
    <div className="p-6 space-y-4 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-ink text-xl">Sức khỏe hệ thống</h1>
          <p className="text-dim text-sm mt-1">Kiểm tra kết nối frontend tới backend E-Office</p>
        </div>
        <button
          type="button"
          onClick={() => void checkHealth()}
          disabled={loading}
          className="bg-brand hover:bg-brand-dim text-white text-sm font-medium px-4 py-2 rounded-sm disabled:opacity-50 cursor-pointer transition-colors"
        >
          {loading ? 'Đang kiểm tra...' : 'Kiểm tra lại'}
        </button>
      </div>

      {error && <div className="p-3.5 rounded-sm bg-bad/5 border border-bad/30 text-bad text-sm">{error}</div>}

      <section className="bg-canvas border border-rule rounded-sm p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-ink font-semibold text-base">
              {loading ? 'Đang kiểm tra backend' : isUp ? 'Backend đang hoạt động' : 'Backend không sẵn sàng'}
            </h2>
            <p className="text-dim text-sm mt-0.5">
              Trạng thái: <span className="font-mono text-ink">{health?.status || 'UNKNOWN'}</span>
            </p>
          </div>
          <StatusBadge variant={loading ? 'warn' : isUp ? 'ok' : 'bad'}>
            {loading ? 'Đang kiểm tra' : isUp ? 'Sẵn sàng (UP)' : 'Ngừng kết nối'}
          </StatusBadge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-surface border border-rule rounded-sm p-3.5">
            <div className="text-dim text-xs font-medium">Thời gian phản hồi</div>
            <div className="text-ink text-sm font-mono tabular-nums mt-1">{responseTime === null ? '—' : `${responseTime} ms`}</div>
          </div>
          <div className="bg-surface border border-rule rounded-sm p-3.5">
            <div className="text-dim text-xs font-medium">Lần kiểm tra gần nhất</div>
            <div className="text-ink text-sm tabular-nums mt-1">{checkedAt ? checkedAt.toLocaleString('vi-VN') : '—'}</div>
          </div>
        </div>
      </section>

      {/* Quản trị Root CA PKI */}
      <AdminPkiCard />
    </div>
  )
}
