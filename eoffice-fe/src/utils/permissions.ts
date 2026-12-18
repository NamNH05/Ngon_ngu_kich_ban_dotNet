import { Role } from '../constants/roles'
import type { TokenUser } from '../api/types'

export interface DocumentOwnershipTarget {
  drafterId?: number | string | null
  createdByUserId?: number | string | null
  drafterUsername?: string | null
  creatorUsername?: string | null
  authorUsername?: string | null
  author?: string | null
  [key: string]: unknown
}

/**
 * Kiểm tra xem người dùng hiện tại có phải là tác giả (người soạn thảo) của văn bản hay không
 */
export function isDocumentOwner(doc: DocumentOwnershipTarget, user?: TokenUser | null): boolean {
  if (!user || !doc) return false

  // So sánh theo ID
  const userId = Number(user.id)
  if (doc.drafterId !== undefined && doc.drafterId !== null && Number(doc.drafterId) === userId) {
    return true
  }
  if (doc.createdByUserId !== undefined && doc.createdByUserId !== null && Number(doc.createdByUserId) === userId) {
    return true
  }

  // So sánh theo Username
  const username = (user.username || '').trim().toLowerCase()
  if (!username) return false

  const docUsernames = [
    doc.drafterUsername,
    doc.creatorUsername,
    doc.authorUsername,
    typeof doc.author === 'string' ? doc.author : undefined,
  ]
    .filter(Boolean)
    .map((u) => String(u).trim().toLowerCase())

  return docUsernames.includes(username)
}

/**
 * Kiểm tra quyền chỉnh sửa dự thảo văn bản:
 * Người tạo văn bản HOẶC Quản trị viên (ADMIN, SYSTEM_ADMIN)
 */
export function canEditDocument(doc: DocumentOwnershipTarget, user?: TokenUser | null): boolean {
  if (!user) return false
  if (user.role === Role.ADMIN || user.role === Role.SYSTEM_ADMIN) return true
  return isDocumentOwner(doc, user)
}

/**
 * Kiểm tra quyền xóa dự thảo văn bản:
 * Chỉ người tạo HOẶC Quản trị viên mới được xóa mềm dự thảo
 */
export function canDeleteDocument(doc: DocumentOwnershipTarget, user?: TokenUser | null): boolean {
  if (!user) return false
  if (user.role === Role.ADMIN || user.role === Role.SYSTEM_ADMIN) return true
  return isDocumentOwner(doc, user)
}

/**
 * Kiểm tra quyền thu hồi yêu cầu duyệt (UC11):
 * Người gửi duyệt (người tạo) HOẶC Quản trị viên
 */
export function canRecallDocument(doc: DocumentOwnershipTarget, user?: TokenUser | null): boolean {
  if (!user) return false
  if (user.role === Role.ADMIN || user.role === Role.SYSTEM_ADMIN) return true
  return isDocumentOwner(doc, user)
}

function hasAnyRole(user: TokenUser | null | undefined, roles: Role[]): boolean {
  if (!user?.role) return false
  return roles.includes(user.role)
}

/**
 * Quyền Ký nháy thể thức (UC13):
 * REVIEWER, LEADER, ADMIN, SYSTEM_ADMIN
 */
export function canInitialSign(user?: TokenUser | null): boolean {
  return hasAnyRole(user, [Role.REVIEWER, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN])
}

/**
 * Quyền Phê duyệt nội dung văn bản (UC12):
 * LEADER, ADMIN, SYSTEM_ADMIN
 */
export function canApproveDocument(user?: TokenUser | null): boolean {
  return hasAnyRole(user, [Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN])
}

/**
 * Quyền Ký số điện tử PKI & Ban hành (UC14):
 * LEADER, ADMIN, SYSTEM_ADMIN
 */
export function canSignAndPublish(user?: TokenUser | null): boolean {
  return hasAnyRole(user, [Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN])
}

/**
 * Quyền Cấp số văn bản từ Sổ (UC07):
 * CLERK, ADMIN, SYSTEM_ADMIN (Bộ phận Văn thư thực hiện cấp số)
 */
export function canAssignDocumentNumber(user?: TokenUser | null): boolean {
  return hasAnyRole(user, [Role.CLERK, Role.ADMIN, Role.SYSTEM_ADMIN])
}

/**
 * Quyền Cấp số & Ban hành văn bản (UC07 & UC14):
 * CLERK, LEADER, ADMIN, SYSTEM_ADMIN
 */
export function canPublishDocument(user?: TokenUser | null): boolean {
  return hasAnyRole(user, [Role.CLERK, Role.LEADER, Role.ADMIN, Role.SYSTEM_ADMIN])
}

/**
 * Quyền Quản lý Sổ văn bản (Tạo, Sửa, Đóng, Mở sổ - UC06):
 * ADMIN, SYSTEM_ADMIN (Quản trị viên khởi tạo và cấu hình sổ danh mục)
 */
export function canManageDocumentBooks(user?: TokenUser | null): boolean {
  return hasAnyRole(user, [Role.ADMIN, Role.SYSTEM_ADMIN])
}

/**
 * Quyền Quản trị hệ thống (Người dùng, Đơn vị, Danh mục, Logs, Storage):
 * ADMIN, SYSTEM_ADMIN
 */
export function canManageSystem(user?: TokenUser | null): boolean {
  return hasAnyRole(user, [Role.ADMIN, Role.SYSTEM_ADMIN])
}

/**
 * Quyền Quản trị tối cao (Chỉ dành cho SYSTEM_ADMIN)
 */
export function isSystemAdmin(user?: TokenUser | null): boolean {
  return user?.role === Role.SYSTEM_ADMIN
}

