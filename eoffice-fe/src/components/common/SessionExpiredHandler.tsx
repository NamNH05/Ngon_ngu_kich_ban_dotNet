import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '../../constants/routes'

/**
 * Lắng nghe sự kiện toàn cục 'auth:session-expired' được phát ra từ Axios response interceptor
 * khi refresh token hết hạn hoặc thất bại.
 *
 * Tính ổn định của tham chiếu navigation:
 * Hook useNavigate() từ react-router-dom đảm bảo tham chiếu 'navigate' ổn định trong suốt vòng đời component,
 * do đó useEffect chỉ khởi tạo listener một lần duy nhất, tránh việc đăng ký lặp lại hoặc rò rỉ bộ nhớ.
 */
export function SessionExpiredHandler() {
  const navigate = useNavigate()

  useEffect(() => {
    const handler = () => {
      navigate(`${ROUTES.login}?sessionExpired=true`, { replace: true })
    }
    window.addEventListener('auth:session-expired', handler)
    return () => {
      window.removeEventListener('auth:session-expired', handler)
    }
  }, [navigate])

  return null
}

export default SessionExpiredHandler

