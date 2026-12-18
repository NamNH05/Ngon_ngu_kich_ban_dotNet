import type { OrgNode } from '../api/types'

export interface FlatOrgNodeOption extends OrgNode {
  level: number
  prefix: string
  displayName: string
}

export const DEFAULT_COMPLETE_ORG_NODES: OrgNode[] = [
  { id: 1, parentId: null, code: 'EPU', nameVn: 'Trường Đại học Điện lực', nameEn: 'Electric Power University', typeCd: 'truong', orgOrder: 1 },
  { id: 2, parentId: 1, code: 'BGH', nameVn: 'Ban Giám hiệu', nameEn: 'Board of Rectors', typeCd: 'bgh', orgOrder: 1 },
  { id: 3, parentId: 1, code: 'HCTH', nameVn: 'Phòng Hành chính - Tổng hợp', nameEn: 'Administration Department', typeCd: 'phong', orgOrder: 2 },
  { id: 4, parentId: 3, code: 'HCTH-VT', nameVn: 'Tổ Văn thư - Lưu trữ', nameEn: 'Clerical & Archives Section', typeCd: 'to', orgOrder: 1 },
  { id: 5, parentId: 3, code: 'HCTH-MC', nameVn: 'Tổ Tiếp nhận hồ sơ & Một cửa', nameEn: 'One-stop Services Section', typeCd: 'to', orgOrder: 2 },
  { id: 6, parentId: 3, code: 'HCTH-KT', nameVn: 'Tổ Xe & Khánh tiết', nameEn: 'Logistics & Vehicles Section', typeCd: 'to', orgOrder: 3 },
  { id: 7, parentId: 1, code: 'PDT', nameVn: 'Phòng Đào tạo', nameEn: 'Academic Affairs Department', typeCd: 'phong', orgOrder: 3 },
  { id: 8, parentId: 7, code: 'PDT-DH', nameVn: 'Tổ Quản lý Đào tạo Đại học', nameEn: 'Undergraduate Affairs Section', typeCd: 'to', orgOrder: 1 },
  { id: 9, parentId: 7, code: 'PDT-SDH', nameVn: 'Tổ Đào tạo Sau Đại học', nameEn: 'Postgraduate Affairs Section', typeCd: 'to', orgOrder: 2 },
  { id: 10, parentId: 7, code: 'PDT-KTCL', nameVn: 'Tổ Khảo thí & Đảm bảo Chất lượng', nameEn: 'Testing & Quality Assurance Section', typeCd: 'to', orgOrder: 3 },
  { id: 11, parentId: 1, code: 'QLKH', nameVn: 'Phòng Quản lý Khoa học & Hợp tác Quốc tế', nameEn: 'Science & International Relations Dept', typeCd: 'phong', orgOrder: 4 },
  { id: 12, parentId: 11, code: 'QLKH-NC', nameVn: 'Bộ phận Nghiên cứu & Chuyển giao công nghệ', nameEn: 'R&D & Tech Transfer Section', typeCd: 'to', orgOrder: 1 },
  { id: 13, parentId: 11, code: 'QLKH-HTQT', nameVn: 'Bộ phận Hợp tác Quốc tế', nameEn: 'International Cooperation Section', typeCd: 'to', orgOrder: 2 },
  { id: 14, parentId: 1, code: 'KHTC', nameVn: 'Phòng Kế hoạch - Tài chính', nameEn: 'Planning & Finance Department', typeCd: 'phong', orgOrder: 5 },
  { id: 15, parentId: 14, code: 'KHTC-KT', nameVn: 'Tổ Kế toán', nameEn: 'Accounting Section', typeCd: 'to', orgOrder: 1 },
  { id: 16, parentId: 14, code: 'KHTC-KH', nameVn: 'Tổ Kế hoạch & Mua sắm', nameEn: 'Planning & Procurement Section', typeCd: 'to', orgOrder: 2 },
  { id: 17, parentId: 1, code: 'CTSV', nameVn: 'Phòng Công tác Sinh viên', nameEn: 'Student Affairs Department', typeCd: 'phong', orgOrder: 6 },
  { id: 18, parentId: 17, code: 'CTSV-KTX', nameVn: 'Tổ Quản lý Ký túc xá', nameEn: 'Dormitory Management Section', typeCd: 'to', orgOrder: 1 },
  { id: 19, parentId: 1, code: 'CNTT', nameVn: 'Khoa Công nghệ Thông tin', nameEn: 'Faculty of Information Technology', typeCd: 'khoa', orgOrder: 7 },
  { id: 20, parentId: 19, code: 'CNTT-CNPM', nameVn: 'Ngành Công nghệ Phần mềm', nameEn: 'Department of Software Engineering', typeCd: 'nganh', orgOrder: 1 },
  { id: 21, parentId: 19, code: 'CNTT-HTTT', nameVn: 'Ngành Hệ thống Thông tin', nameEn: 'Department of Information Systems', typeCd: 'nganh', orgOrder: 2 },
  { id: 22, parentId: 19, code: 'CNTT-MMT', nameVn: 'Ngành Mạng & An toàn Thông tin', nameEn: 'Department of Network & Security', typeCd: 'nganh', orgOrder: 3 },
  { id: 23, parentId: 1, code: 'HTD', nameVn: 'Khoa Hệ thống Điện', nameEn: 'Faculty of Electric Power Systems', typeCd: 'khoa', orgOrder: 8 },
  { id: 24, parentId: 23, code: 'HTD-HTD', nameVn: 'Ngành Hệ thống Điện', nameEn: 'Department of Power Systems', typeCd: 'nganh', orgOrder: 1 },
  { id: 25, parentId: 23, code: 'HTD-TDH', nameVn: 'Ngành Tự động hóa Xí nghiệp', nameEn: 'Department of Industrial Automation', typeCd: 'nganh', orgOrder: 2 },
  { id: 26, parentId: 1, code: 'KTQL', nameVn: 'Khoa Kinh tế và Quản lý', nameEn: 'Faculty of Economics & Management', typeCd: 'khoa', orgOrder: 9 },
  { id: 27, parentId: 26, code: 'KTQL-QTKD', nameVn: 'Ngành Quản trị Kinh doanh', nameEn: 'Department of Business Administration', typeCd: 'nganh', orgOrder: 1 },
  { id: 28, parentId: 26, code: 'KTQL-TCNH', nameVn: 'Ngành Tài chính - Ngân hàng', nameEn: 'Department of Finance & Banking', typeCd: 'nganh', orgOrder: 2 },
  { id: 29, parentId: 1, code: 'TTTH', nameVn: 'Trung tâm Tin học & Ngoại ngữ', nameEn: 'Center of IT & Foreign Languages', typeCd: 'trung-tam', orgOrder: 10 },
  { id: 30, parentId: 1, code: 'TTTV', nameVn: 'Trung tâm Thông tin - Thư viện', nameEn: 'Information & Library Center', typeCd: 'trung-tam', orgOrder: 11 },
]

/**
 * Làm phẳng cây đơn vị (hỗ trợ cả dữ liệu mảng lồng children lẫn mảng phẳng có parentId)
 * Trả về danh sách đơn vị có thêm thuộc tính level, prefix ('— ') và displayName trực quan.
 */
export function flattenOrgNodes(nodes: OrgNode[], baseLevel = 0): FlatOrgNodeOption[] {
  if (!Array.isArray(nodes) || nodes.length === 0) return []

  // Trường hợp 1: Dữ liệu đã có lồng children (cây phân cấp từ API roots hoặc backend)
  const hasNestedChildren = nodes.some((n) => Array.isArray(n.children) && n.children.length > 0)
  if (hasNestedChildren) {
    const flat: FlatOrgNodeOption[] = []
    const traverse = (items: OrgNode[], currentLevel: number) => {
      items.forEach((item) => {
        const prefix = currentLevel === 0 ? '' : `${'— '.repeat(currentLevel)}`
        flat.push({
          ...item,
          level: currentLevel,
          prefix,
          displayName: `${prefix}${item.nameVn || item.name || item.code} (${item.code})`,
        })
        if (Array.isArray(item.children) && item.children.length > 0) {
          traverse(item.children, currentLevel + 1)
        }
      })
    }
    traverse(nodes, baseLevel)
    return flat
  }

  // Trường hợp 2: Dữ liệu là danh sách phẳng có parentId (xếp cha trước, các con thụt lề liền kề phía sau)
  const map = new Map<number | string, OrgNode & { children: OrgNode[] }>()
  const rootItems: (OrgNode & { children: OrgNode[] })[] = []

  nodes.forEach((n) => {
    map.set(n.id, { ...n, children: [] })
  })

  nodes.forEach((n) => {
    const current = map.get(n.id)!
    if (n.parentId && map.has(n.parentId)) {
      map.get(n.parentId)!.children.push(current)
    } else {
      rootItems.push(current)
    }
  })

  if (rootItems.length > 0) {
    const flat: FlatOrgNodeOption[] = []
    const traverse = (items: (OrgNode & { children: OrgNode[] })[], currentLevel: number) => {
      items.forEach((item) => {
        const prefix = currentLevel === 0 ? '' : `${'— '.repeat(currentLevel)}`
        flat.push({
          ...item,
          level: currentLevel,
          prefix,
          displayName: `${prefix}${item.nameVn || item.name || item.code} (${item.code})`,
        })
        if (item.children.length > 0) {
          traverse(item.children as (OrgNode & { children: OrgNode[] })[], currentLevel + 1)
        }
      })
    }
    traverse(rootItems, 0)
    return flat
  }

  // Trường hợp 3: Danh sách phẳng thông thường không có quan hệ cha - con
  return nodes.map((n) => ({
    ...n,
    level: 0,
    prefix: '',
    displayName: `${n.nameVn || n.name || n.code} (${n.code})`,
  }))
}
