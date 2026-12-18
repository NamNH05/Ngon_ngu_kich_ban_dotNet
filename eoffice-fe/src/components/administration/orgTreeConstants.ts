// Hằng số cấu hình kiểu nút và nhãn phân loại cho cây cơ cấu tổ chức
import type { StatusBadgeVariant } from '../common/StatusBadge'

export interface OrgRoleGroup {
  group: string
  positions: string[]
}

export interface OrgTreeNodeData {
  id: number | string
  code: string
  name: string
  nameEn?: string
  orgOrder?: number
  type: string
  level: number
  userCount?: number
  status?: string
  parentId?: number | null
  roles?: OrgRoleGroup[]
  children?: OrgTreeNodeData[]
}

// Chuẩn hóa mã loại đơn vị từ backend sang khóa thống nhất trên giao diện
export function normalizeTypeCd(type?: string): string {
  if (!type) return 'phong'
  const t = type.toLowerCase().replace(/_/g, '-')
  if (t === 'university') return 'truong'
  if (t === 'board') return 'bgh'
  if (t === 'department') return 'phong'
  if (t === 'faculty') return 'khoa'
  if (t === 'center') return 'trung-tam'
  if (t === 'team') return 'to'
  if (t === 'major') return 'nganh'
  return t
}

// Bảng ánh xạ màu đơn sắc và semantic cho từng loại đơn vị
export const NODE_TYPE_COLORS: Record<string, string> = {
  truong: 'text-brand border-brand/30 bg-brand/5',
  university: 'text-brand border-brand/30 bg-brand/5',
  bgh: 'text-ink border-rule bg-surface',
  board: 'text-ink border-rule bg-surface',
  phong: 'text-brand border-brand/30 bg-brand/5',
  department: 'text-brand border-brand/30 bg-brand/5',
  khoa: 'text-ink border-rule bg-surface',
  faculty: 'text-ink border-rule bg-surface',
  'trung-tam': 'text-warn border-warn/30 bg-warn/5',
  center: 'text-warn border-warn/30 bg-warn/5',
  nganh: 'text-ok border-ok/30 bg-ok/5',
  major: 'text-ok border-ok/30 bg-ok/5',
  to: 'text-dim border-rule bg-surface',
  team: 'text-dim border-rule bg-surface',
}

// Bảng ánh xạ biến thể StatusBadge cho từng loại đơn vị
export const NODE_TYPE_VARIANTS: Record<string, StatusBadgeVariant> = {
  truong: 'accent',
  university: 'accent',
  bgh: 'neutral',
  board: 'neutral',
  phong: 'accent',
  department: 'accent',
  khoa: 'neutral',
  faculty: 'neutral',
  'trung-tam': 'warn',
  center: 'warn',
  nganh: 'ok',
  major: 'ok',
  to: 'neutral',
  team: 'neutral',
}

export const NODE_TYPE_LABELS: Record<string, string> = {
  truong: 'Trường',
  university: 'Trường',
  bgh: 'Ban Giám hiệu',
  board: 'Ban Giám hiệu',
  phong: 'Phòng ban',
  department: 'Phòng ban',
  khoa: 'Khoa đào tạo',
  faculty: 'Khoa đào tạo',
  'trung-tam': 'Trung tâm',
  center: 'Trung tâm',
  nganh: 'Ngành',
  major: 'Ngành',
  to: 'Tổ / Ban',
  team: 'Tổ / Ban',
}

export const TREE_INDENT = 40

