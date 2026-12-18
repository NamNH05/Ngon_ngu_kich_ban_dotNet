import { useMemo } from 'react'
import { useAuthStore } from '../store/authStore'
import { Role } from '../constants/roles'
import {
  isDocumentOwner,
  canEditDocument,
  canDeleteDocument,
  canRecallDocument,
  canInitialSign,
  canApproveDocument,
  canSignAndPublish,
  canAssignDocumentNumber,
  canPublishDocument,
  canManageDocumentBooks,
  canManageSystem,
  isSystemAdmin,
  type DocumentOwnershipTarget,
} from '../utils/permissions'

export function usePermissions() {
  const user = useAuthStore((s) => s.user)

  return useMemo(() => {
    return {
      user,
      role: user?.role,
      isUser: user?.role === Role.USER,
      isReviewer: user?.role === Role.REVIEWER,
      isLeader: user?.role === Role.LEADER,
      isClerk: user?.role === Role.CLERK,
      isAdmin: user?.role === Role.ADMIN,
      isSystemAdmin: isSystemAdmin(user),

      // Các quyền tổng quát
      canInitialSign: canInitialSign(user),
      canApproveDocument: canApproveDocument(user),
      canSignAndPublish: canSignAndPublish(user),
      canAssignDocumentNumber: canAssignDocumentNumber(user),
      canPublishDocument: canPublishDocument(user),
      canManageDocumentBooks: canManageDocumentBooks(user),
      canManageSystem: canManageSystem(user),

      // Các hàm kiểm tra theo đối tượng văn bản cụ thể
      isOwner: (doc: DocumentOwnershipTarget) => isDocumentOwner(doc, user),
      canEdit: (doc: DocumentOwnershipTarget) => canEditDocument(doc, user),
      canDelete: (doc: DocumentOwnershipTarget) => canDeleteDocument(doc, user),
      canRecall: (doc: DocumentOwnershipTarget) => canRecallDocument(doc, user),

      // Kiểm tra danh sách vai trò cho phép bất kỳ
      hasAnyRole: (roles: Role[]) => (user?.role ? roles.includes(user.role) : false),
    }
  }, [user])
}
