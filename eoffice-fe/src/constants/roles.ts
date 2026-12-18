export const Role = {
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
  ADMIN: 'ADMIN',
  LEADER: 'LEADER',
  REVIEWER: 'REVIEWER',
  CLERK: 'CLERK',
  USER: 'USER',
} as const

export type Role = (typeof Role)[keyof typeof Role]

export const ROLE_LABELS: Record<Role, string> = {
  SYSTEM_ADMIN: 'Quản trị hệ thống',
  ADMIN: 'Quản trị viên',
  LEADER: 'Lãnh đạo',
  REVIEWER: 'Chuyên viên thẩm định',
  CLERK: 'Cán bộ văn thư',
  USER: 'Người dùng',
}
