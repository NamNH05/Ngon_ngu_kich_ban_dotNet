/**
 * Danh mục mã chức vụ bổ nhiệm (positionCd) theo tài liệu API mục 4.6
 * Sử dụng trong phân hệ bổ nhiệm chức vụ (/position-assignments)
 * và tự động phân giải chức danh ký nháy/ký số (Initial Sign & PKI Sign).
 */

export const POSITION_CODES = {
  HT: 'HT',       // Hiệu trưởng
  PHT: 'PHT',     // Phó Hiệu trưởng
  TK: 'TK',       // Trưởng khoa
  PK: 'PK',       // Phó Trưởng khoa
  TP: 'TP',       // Trưởng phòng
  PP: 'PP',       // Phó Trưởng phòng
  CV: 'CV',       // Chuyên viên
  GV: 'GV',       // Giảng viên
  VT: 'VT',       // Cán bộ văn thư
} as const

export type PositionCode = (typeof POSITION_CODES)[keyof typeof POSITION_CODES]

export const POSITION_LABELS: Record<PositionCode, string> = {
  HT: 'Hiệu trưởng',
  PHT: 'Phó Hiệu trưởng',
  TK: 'Trưởng khoa',
  PK: 'Phó Trưởng khoa',
  TP: 'Trưởng phòng',
  PP: 'Phó Trưởng phòng',
  CV: 'Chuyên viên',
  GV: 'Giảng viên',
  VT: 'Cán bộ văn thư',
}

export const POSITION_OPTIONS: Array<{ code: PositionCode; label: string }> = [
  { code: 'HT', label: 'Hiệu trưởng' },
  { code: 'PHT', label: 'Phó Hiệu trưởng' },
  { code: 'TK', label: 'Trưởng khoa' },
  { code: 'PK', label: 'Phó Trưởng khoa' },
  { code: 'TP', label: 'Trưởng phòng' },
  { code: 'PP', label: 'Phó Trưởng phòng' },
  { code: 'CV', label: 'Chuyên viên' },
  { code: 'GV', label: 'Giảng viên' },
  { code: 'VT', label: 'Cán bộ văn thư' },
]

export function normalizePositionCode(pos?: string): string {
  if (!pos) return ''
  const p = pos.toUpperCase().trim()
  switch (p) {
    case 'HT':
    case 'HIEU_TRUONG':
    case 'RECTOR':
      return 'HT'
    case 'PHT':
    case 'PHO_HIEU_TRUONG':
    case 'VICE_RECTOR':
      return 'PHT'
    case 'TK':
    case 'TRUONG_KHOA':
    case 'DEAN':
      return 'TK'
    case 'PK':
    case 'PHO_KHOA':
    case 'PHO_TRUONG_KHOA':
    case 'VICE_DEAN':
      return 'PK'
    case 'TP':
    case 'TRUONG_PHONG':
    case 'HEAD':
      return 'TP'
    case 'PP':
    case 'PHO_PHONG':
    case 'PHO_TRUONG_PHONG':
    case 'VICE_HEAD':
      return 'PP'
    case 'CV':
    case 'CHUYEN_VIEN':
    case 'SPECIALIST':
      return 'CV'
    case 'GV':
    case 'GIANG_VIEN':
    case 'LECTURER':
      return 'GV'
    case 'VT':
    case 'VAN_THU':
    case 'CLERK':
      return 'VT'
    default:
      return p
  }
}

export function getPositionLabel(positionCd?: string): string {
  if (!positionCd) return 'Chuyên viên'
  const normalized = normalizePositionCode(positionCd) as PositionCode
  return POSITION_LABELS[normalized] || positionCd
}

export default POSITION_CODES
