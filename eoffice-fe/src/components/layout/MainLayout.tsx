// Khung bố cục chính chứa Sidebar, Topbar và vùng nội dung định tuyến
import { useEffect, useRef, useState, Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import { pageTitles } from './navigation'
import CompleteProfileModal from '../common/CompleteProfileModal'
import ForceChangePasswordModal from '../common/ForceChangePasswordModal'
import SessionExpiredHandler from '../common/SessionExpiredHandler'
import PageLoadingSpinner from '../common/PageLoadingSpinner'
import ChatWidget from '../chat/ChatWidget'
import { toast } from '../common/toast'

// Render khung giao diện chính và lắng nghe sự kiện báo lỗi phân quyền toàn cục
export default function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()
  const lastForbiddenMsgRef = useRef<{ msg: string; time: number }>({ msg: '', time: 0 })

  // Lắng nghe sự kiện 403 toàn cục và chống spam thông báo trùng lặp trong 2 giây
  useEffect(() => {
    const handleForbidden = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string }>
      const forbiddenMsg = customEvent.detail?.message || 'Bạn không có quyền thực hiện hành động này.'
      const now = Date.now()
      if (
        forbiddenMsg !== lastForbiddenMsgRef.current.msg ||
        now - lastForbiddenMsgRef.current.time > 2000
      ) {
        lastForbiddenMsgRef.current = { msg: forbiddenMsg, time: now }
        toast.warning(forbiddenMsg)
      }
    }
    window.addEventListener('app:forbidden', handleForbidden)
    return () => {
      window.removeEventListener('app:forbidden', handleForbidden)
    }
  }, [])

  // Get path identifier
  const pathKey = location.pathname.replace(/^\//, '') || 'vanBan'
  const camelPathKey = pathKey.replace(/-([a-z])/g, (_, character: string) => character.toUpperCase())
  const title = pageTitles[pathKey] || pageTitles[camelPathKey] || pageTitles.vanBan

  return (
    <div className="flex h-screen w-screen bg-canvas text-ink overflow-hidden">
      <SessionExpiredHandler />
      <Sidebar
        open={sidebarOpen}
      />
      <div className="flex flex-col flex-1 min-w-0 h-screen overflow-hidden">
        <Topbar
          title={title}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
        />
        <main className="flex-1 min-h-0 overflow-y-auto bg-canvas">
          <div key={location.pathname} className="animate-page-enter min-h-full">
            <Suspense fallback={<PageLoadingSpinner />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
      <CompleteProfileModal />
      <ForceChangePasswordModal />
      <ChatWidget />
    </div>
  )
}
