import { lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'
import MainLayout from '../components/layout/MainLayout'
import { ProtectedRoute, PublicRoute, RequireRole } from './guards'
import { ROUTES } from '../constants/routes'
import { Role } from '../constants/roles'
import { ChangePasswordRoute, ProfileRoute } from './accountRoutes'

// Lazy-loaded pages for optimal initial load bundle size and code-splitting
const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'))
const VanBanPage = lazy(() => import('../pages/documents/VanBanPage'))
const TraCuuPage = lazy(() => import('../pages/documents/TraCuuPage'))
const DuyetPage = lazy(() => import('../pages/workflow/DuyetPage'))
const DanhMucPage = lazy(() => import('../pages/catalog/DanhMucPage'))
const AuditLogPage = lazy(() => import('../pages/administration/AuditLogPage'))
const QuanTriPage = lazy(() => import('../pages/administration/QuanTriPage'))
const DictionaryItemsPage = lazy(() => import('../pages/catalog/DictionaryItemsPage'))
const ChangeHistoryPage = lazy(() => import('../pages/administration/ChangeHistoryPage'))
const DocumentBooksPage = lazy(() => import('../pages/administration/DocumentBooksPage'))
const FileStoragePage = lazy(() => import('../pages/administration/FileStoragePage'))
const DocumentDetailPage = lazy(() => import('../pages/documents/DocumentDetailPage'))
const DocumentWorkflowActionsPage = lazy(() => import('../pages/documents/DocumentWorkflowActionsPage'))
const AdminUserDetailPage = lazy(() => import('../pages/administration/AdminUserDetailPage'))
const SystemHealthPage = lazy(() => import('../pages/administration/SystemHealthPage'))

export const router = createBrowserRouter([
  // Public Routes (Accessible when not logged in)
  {
    element: <PublicRoute />,
    children: [
      { path: ROUTES.login, element: <LoginPage /> },
      { path: ROUTES.forgotPassword, element: <ForgotPasswordPage /> },
      { path: ROUTES.resetPassword, element: <ResetPasswordPage /> },
    ],
  },
  // Protected Business Routes (Accessible after login)
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayout />,
        children: [
          // Common routes accessible by all authenticated users
          { path: '/', element: <Navigate to={ROUTES.vanBan} replace /> },
          { path: '/dashboard', element: <Navigate to={ROUTES.vanBan} replace /> },
          { path: ROUTES.vanBan, element: <VanBanPage /> },
          { path: ROUTES.vanBanDaPhatHanh, element: <Navigate to={ROUTES.traCuu} replace /> },
          { path: ROUTES.traCuu, element: <TraCuuPage /> },
          { path: ROUTES.danhMuc, element: <DanhMucPage tab="loai-van-ban" /> },
          { path: ROUTES.thongBao, element: <Navigate to={ROUTES.vanBan} replace /> },
          { path: '/documents/:id', element: <DocumentDetailPage /> },
          { path: ROUTES.documentWorkflowActions, element: <DocumentWorkflowActionsPage /> },
          { path: ROUTES.profile, element: <ProfileRoute /> },
          { path: ROUTES.changePassword, element: <ChangePasswordRoute /> },

          // Ký nháy thể thức (Reviewer, Leader, Admin, System Admin)
          {
            element: <RequireRole allowedRoles={[Role.REVIEWER, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN]} />,
            children: [
              { path: ROUTES.kyNhay, element: <DuyetPage mode="initial_sign" /> },
            ],
          },

          // Cấp số & Phát hành (Văn thư CLERK, Lãnh đạo LEADER, Admin, System Admin)
          {
            element: <RequireRole allowedRoles={[Role.CLERK, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN]} />,
            children: [
              { path: ROUTES.phatHanh, element: <DuyetPage mode="publish" /> },
              { path: ROUTES.kyPhatHanh, element: <Navigate to={ROUTES.phatHanh} replace /> },
            ],
          },

          // Phê duyệt văn bản Lãnh đạo (Leader, Admin, System Admin)
          {
            element: <RequireRole allowedRoles={[Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN]} />,
            children: [
              { path: ROUTES.duyet, element: <DuyetPage mode="approve" /> },
            ],
          },

          // System Administration routes (Admin, System Admin only)
          {
            element: <RequireRole allowedRoles={[Role.ADMIN, Role.SYSTEM_ADMIN]} />,
            children: [
              { path: ROUTES.documentBooks, element: <DocumentBooksPage /> },
              { path: ROUTES.auditLogs, element: <AuditLogPage /> },
              { path: ROUTES.quanTri, element: <QuanTriPage tab="tai-khoan" /> },
              { path: ROUTES.orgNodes, element: <QuanTriPage tab="don-vi" /> },
              { path: ROUTES.adminUserDetail, element: <AdminUserDetailPage /> },
              { path: ROUTES.dictionaryItems, element: <DictionaryItemsPage /> },
              { path: ROUTES.changeHistory, element: <ChangeHistoryPage /> },
              { path: ROUTES.fileStorage, element: <FileStoragePage /> },
              { path: ROUTES.systemHealth, element: <SystemHealthPage /> },
            ],
          },
        ],
      },
    ],
  },
  // Catch-all
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
])
