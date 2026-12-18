// Fallback Mock Data for when MSW or backend server is unavailable

export let FALLBACK_DOCUMENTS: Record<string, unknown>[] = [
  {
    id: 'D-2026-001',
    ref: '01/2026/QĐ-EPU',
    docCode: '01/2026/QĐ-EPU',
    draftCode: 'DT-2026-001',
    title: 'Quyết định ban hành Quy chế Quản lý Khoa học & Công nghệ năm 2026',
    summary: 'Ban hành quy định chi tiết về quản lý các đề tài nghiên cứu khoa học cấp Trường và cấp Bộ năm 2026.',
    status: 'PUBLISHED',
    statusCd: 'PUBLISHED',
    department: 'Phòng Quản lý Khoa học & Hợp tác Quốc tế',
    issuingOrgNodeName: 'Phòng QLKH & HTQT',
    unit: 'Phòng QLKH & HTQT',
    type: 'Quyết định',
    documentTypeName: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    createdDate: '2026-09-18T08:30:00Z',
    author: 'TS. Nguyễn Văn Hùng',
    signedBy: 'GS.TS. Phạm Văn An',
    officialNumber: '01/2026/QĐ-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['Quy-che-NCKH-2026.pdf'],
    pages: 15,
    publishedAt: '2026-09-18T10:00:00Z',
    scope: 'Toàn trường',
    recipients: 150,
  },
  {
    id: 'D-2026-002',
    ref: '15/2026/TB-EPU',
    docCode: '15/2026/TB-EPU',
    draftCode: 'DT-2026-002',
    title: 'Thông báo về việc tổ chức Hội nghị Khoa học Cán bộ - Giảng viên',
    summary: 'Kế hoạch chi tiết và phân công nhiệm vụ chuẩn bị Hội nghị KHCN toàn trường lần thứ XV.',
    status: 'PENDING_REVIEW',
    statusCd: 'PENDING_REVIEW',
    department: 'Phòng Quản lý Khoa học & Hợp tác Quốc tế',
    issuingOrgNodeName: 'Phòng QLKH & HTQT',
    unit: 'Phòng QLKH & HTQT',
    type: 'Thông báo',
    documentTypeName: 'Thông báo',
    documentTypeCd: 'THONG_BAO',
    createdDate: '2026-09-17T09:15:00Z',
    author: 'ThS. Lê Hoàng Long',
    signedBy: 'TS. Trần Minh Khoa',
    officialNumber: '15/2026/TB-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Khẩn',
    urgencyLevelCd: 'URGENT',
    files: ['Thong-bao-HN-KHCN.pdf'],
    pages: 4,
    scope: 'Toàn trường',
    recipients: 80,
  },
  {
    id: 'D-2026-003',
    ref: '08/2026/KH-EPU',
    docCode: '08/2026/KH-EPU',
    draftCode: 'DT-2026-003',
    title: 'Kế hoạch triển khai Đề tài NCKH trọng điểm cấp Bộ năm 2026-2027',
    summary: 'Đề cương chi tiết và dự toán kinh phí triển khai 03 đề tài trọng điểm thuộc chương trình Chuyển đổi số.',
    status: 'PENDING_SIGN',
    statusCd: 'PENDING_SIGN',
    department: 'Khoa Công nghệ Thông tin',
    issuingOrgNodeName: 'Khoa CNTT',
    unit: 'Khoa CNTT',
    type: 'Kế hoạch',
    documentTypeName: 'Kế hoạch',
    documentTypeCd: 'KE_HOACH',
    createdDate: '2026-09-16T14:00:00Z',
    author: 'TS. Trần Minh Khoa',
    signedBy: 'GS.TS. Phạm Văn An',
    officialNumber: '08/2026/KH-EPU',
    securityLevel: 'Mật',
    securityLevelCd: 'CONFIDENTIAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['Ke-hoach-De-tai-Bo.pdf'],
    pages: 28,
    scope: 'Đơn vị',
    recipients: 25,
  },
  {
    id: 'D-2026-004',
    ref: '29/2026/TTr-EPU',
    docCode: '29/2026/TTr-EPU',
    draftCode: 'DT-2026-004',
    title: 'Tờ trình phê duyệt kinh phí mua sắm trang thiết bị phòng thí nghiệm',
    summary: 'Kính trình Ban Giám hiệu xem xét, phê duyệt dự toán đầu tư phòng LAB AI và IoT phục vụ đào tạo.',
    status: 'PENDING_PUBLISH',
    statusCd: 'PENDING_PUBLISH',
    department: 'Phòng Hành chính - Tổng hợp',
    issuingOrgNodeName: 'Phòng HCTH',
    unit: 'Phòng HCTH',
    type: 'Tờ trình',
    documentTypeName: 'Tờ trình',
    documentTypeCd: 'TO_TRINH',
    createdDate: '2026-09-15T10:45:00Z',
    author: 'Nguyễn Thị Hồng',
    signedBy: 'GS.TS. Phạm Văn An',
    officialNumber: '29/2026/TTr-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Thượng khẩn',
    urgencyLevelCd: 'URGENT',
    files: ['To-trinh-mua-sam-lab.pdf'],
    pages: 6,
    scope: 'Ban Giám hiệu',
    recipients: 10,
  },
  {
    id: 'D-2026-005',
    ref: '03/2026/QĐ-EPU',
    docCode: '03/2026/QĐ-EPU',
    draftCode: 'DT-2026-005',
    title: 'Quyết định kiện toàn Hội đồng Khoa học và Đào tạo nhiệm kỳ 2025-2030',
    summary: 'Công nhận danh sách thành viên Hội đồng KH&ĐT Trường Đại học Điện Lực nhiệm kỳ mới.',
    status: 'PUBLISHED',
    statusCd: 'PUBLISHED',
    department: 'Ban Giám hiệu',
    issuingOrgNodeName: 'Ban Giám hiệu',
    unit: 'Ban Giám hiệu',
    type: 'Quyết định',
    documentTypeName: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    createdDate: '2026-09-14T16:20:00Z',
    author: 'GS.TS. Phạm Văn An',
    signedBy: 'GS.TS. Phạm Văn An',
    officialNumber: '03/2026/QĐ-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['QD-Kien-toan-Hoi-dong.pdf'],
    pages: 5,
    publishedAt: '2026-09-14T17:00:00Z',
    scope: 'Toàn trường',
    recipients: 200,
  },
  {
    id: 'D-2026-006',
    ref: '16/2026/QĐ-EPU',
    docCode: '16/2026/QĐ-EPU',
    draftCode: 'DT-2026-006',
    title: 'Quyết định khen thưởng đột xuất các cá nhân có bài báo công bố Quốc tế Q1',
    summary: 'Tặng thưởng Giấy khen của Hiệu trưởng kèm tiền thưởng cho 05 giảng viên có thành tích xuất sắc.',
    status: 'PENDING_PUBLISH',
    statusCd: 'PENDING_PUBLISH',
    department: 'Phòng Quản lý Khoa học & Hợp tác Quốc tế',
    issuingOrgNodeName: 'Phòng QLKH & HTQT',
    unit: 'Phòng QLKH & HTQT',
    type: 'Quyết định',
    documentTypeName: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    createdDate: '2026-09-19T08:00:00Z',
    author: 'TS. Nguyễn Văn Hùng',
    signedBy: 'GS.TS Nguyễn Văn Nam',
    officialNumber: '16/2026/QĐ-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['QD-Khen-thuong-Q1.pdf'],
    pages: 3,
    scope: 'Toàn trường',
    recipients: 50,
  },
  {
    id: 'D-2026-007',
    ref: '22/2026/QĐ-EPU',
    docCode: '22/2026/QĐ-EPU',
    draftCode: 'DT-2026-007',
    title: 'Quyết định phê duyệt danh sách sinh viên nhận học bổng khuyến khích học tập kỳ 1',
    summary: 'Công nhận và cấp học bổng cho 180 sinh viên đạt thành tích xuất sắc trong học tập và rèn luyện.',
    status: 'PENDING_REVIEW',
    statusCd: 'PENDING_REVIEW',
    department: 'Phòng Công tác Sinh viên',
    issuingOrgNodeName: 'Phòng CTSV',
    unit: 'Phòng CTSV',
    type: 'Quyết định',
    documentTypeName: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    createdDate: '2026-09-20T11:00:00Z',
    author: 'Đỗ Thị Lan',
    signedBy: 'TS. Trần Minh Khoa',
    officialNumber: '22/2026/QĐ-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['Danh-sach-Hoc-bong.pdf'],
    pages: 12,
    scope: 'Toàn trường',
    recipients: 350,
  },
  {
    id: 'D-2026-008',
    ref: '05/2026/QĐ-EPU',
    docCode: '05/2026/QĐ-EPU',
    draftCode: 'DT-2026-008',
    title: 'Quy định quản lý và giảng dạy trực tuyến năm học 2026-2027',
    summary: 'Quy chuẩn hệ thống E-Learning, giám sát kiểm tra và đánh giá học phần online.',
    status: 'PENDING_SIGN',
    statusCd: 'PENDING_SIGN',
    department: 'Phòng Đào tạo',
    issuingOrgNodeName: 'Phòng Đào tạo',
    unit: 'Phòng Đào tạo',
    type: 'Quy định',
    documentTypeName: 'Quy định',
    documentTypeCd: 'QUYET_DINH',
    createdDate: '2026-09-21T09:30:00Z',
    author: 'ThS. Lê Văn Bách',
    signedBy: 'GS.TS. Phạm Văn An',
    officialNumber: '05/2026/QĐ-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Khẩn',
    urgencyLevelCd: 'URGENT',
    files: ['Quy-dinh-Giang-day-Online.pdf'],
    pages: 20,
    scope: 'Toàn trường',
    recipients: 400,
  },
  {
    id: 'D-2026-009',
    ref: '31/2026/TB-EPU',
    docCode: '31/2026/TB-EPU',
    draftCode: 'DT-2026-009',
    title: 'Thông báo lịch thi chuẩn đầu ra Ngoại ngữ và Tin học đợt 2 năm 2026',
    summary: 'Thời gian đăng ký, lệ phí và địa điểm tổ chức đánh giá năng lực ngoại ngữ chuẩn quốc tế.',
    status: 'PUBLISHED',
    statusCd: 'PUBLISHED',
    department: 'Trung tâm Ngoại ngữ - Tin học',
    issuingOrgNodeName: 'Trung tâm NN-TH',
    unit: 'Trung tâm NN-TH',
    type: 'Thông báo',
    documentTypeName: 'Thông báo',
    documentTypeCd: 'THONG_BAO',
    createdDate: '2026-09-22T08:15:00Z',
    author: 'Vũ Thị Mai',
    signedBy: 'TS. Nguyễn Văn Hùng',
    officialNumber: '31/2026/TB-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['Lich-thi-CDR-Dot-2.pdf'],
    pages: 2,
    publishedAt: '2026-09-22T09:00:00Z',
    scope: 'Toàn trường',
    recipients: 500,
  },
  {
    id: 'D-2026-010',
    ref: '12/2026/KH-EPU',
    docCode: '12/2026/KH-EPU',
    draftCode: 'DT-2026-010',
    title: 'Kế hoạch tổ chức Tuần sinh hoạt công dân - sinh viên đầu khóa năm 2026',
    summary: 'Chương trình định hướng tân sinh viên khóa D19 làm quen môi trường đại học.',
    status: 'PENDING_SIGN',
    statusCd: 'PENDING_SIGN',
    department: 'Phòng Công tác Sinh viên',
    issuingOrgNodeName: 'Phòng CTSV',
    unit: 'Phòng CTSV',
    type: 'Kế hoạch',
    documentTypeName: 'Kế hoạch',
    documentTypeCd: 'KE_HOACH',
    createdDate: '2026-09-23T14:45:00Z',
    author: 'Đỗ Thị Lan',
    signedBy: 'GS.TS Nguyễn Văn Nam',
    officialNumber: '12/2026/KH-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['Ke-hoach-Tuan-CD-SV.pdf'],
    pages: 9,
    scope: 'Toàn trường',
    recipients: 300,
  },
  {
    id: 'D-2026-011',
    ref: '18/2026/TTr-EPU',
    docCode: '18/2026/TTr-EPU',
    draftCode: 'DT-2026-011',
    title: 'Tờ trình xin chủ trương mở ngành đào tạo mới: Kỹ thuật Vi mạch bán dẫn',
    summary: 'Báo cáo khảo sát nhu cầu nhân lực bán dẫn và đề án xây dựng chương trình đào tạo kỹ sư vi mạch.',
    status: 'PENDING_REVIEW',
    statusCd: 'PENDING_REVIEW',
    department: 'Khoa Điện tử - Viễn thông',
    issuingOrgNodeName: 'Khoa ĐTVT',
    unit: 'Khoa ĐTVT',
    type: 'Tờ trình',
    documentTypeName: 'Tờ trình',
    documentTypeCd: 'TO_TRINH',
    createdDate: '2026-09-24T10:10:00Z',
    author: 'PGS.TS Hoàng Văn Quý',
    signedBy: 'TS. Trần Minh Khoa',
    officialNumber: '18/2026/TTr-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Khẩn',
    urgencyLevelCd: 'URGENT',
    files: ['De-an-Mo-nganh-Ban-dan.pdf'],
    pages: 45,
    scope: 'Ban Giám hiệu',
    recipients: 15,
  },
  {
    id: 'D-2026-012',
    ref: '45/2026/CV-EPU',
    docCode: '45/2026/CV-EPU',
    draftCode: 'DT-2026-012',
    title: 'Công văn phúc đáp Bộ Công thương về báo cáo thống kê năng lượng sạch',
    summary: 'Tổng hợp số liệu nghiên cứu, mô hình thử nghiệm điện mặt trời áp mái và giải pháp lưới điện thông minh.',
    status: 'PENDING_PUBLISH',
    statusCd: 'PENDING_PUBLISH',
    department: 'Viện Năng lượng Tái tạo',
    issuingOrgNodeName: 'Viện NLTT',
    unit: 'Viện NLTT',
    type: 'Công văn',
    documentTypeName: 'Công văn',
    documentTypeCd: 'CONG_VAN',
    createdDate: '2026-09-25T08:30:00Z',
    author: 'TS. Lê Đức Anh',
    signedBy: 'GS.TS. Phạm Văn An',
    officialNumber: '45/2026/CV-EPU',
    securityLevel: 'Bình thường',
    securityLevelCd: 'NORMAL',
    urgencyLevel: 'Bình thường',
    urgencyLevelCd: 'NORMAL',
    files: ['Bao-cao-Nang-luong-sach-BCT.pdf'],
    pages: 18,
    scope: 'Cơ quan ngoài',
    recipients: 5,
  },
]

export const FALLBACK_ACTIVITIES = [
  {
    user: 'NA',
    name: 'GS.TS Nguyễn Văn Nam',
    action: 'đã ký duyệt ban hành văn bản',
    target: '15/2026/QĐ-EPU',
    time: '12 phút trước',
    color: 'bg-brand/20 text-brand',
  },
  {
    user: 'TH',
    name: 'Nguyễn Thị Hồng',
    action: 'đã cấp số và phát hành',
    target: '28/2026/TB-EPU',
    time: '35 phút trước',
    color: 'bg-ok/20 text-ok',
  },
  {
    user: 'TK',
    name: 'TS. Trần Minh Khoa',
    action: 'đã khởi tạo dự thảo',
    target: 'D-2026-003',
    time: '1 giờ trước',
    color: 'bg-warn/20 text-warn',
  },
  {
    user: 'HL',
    name: 'ThS. Lê Hoàng Long',
    action: 'đã gửi trình ký văn bản',
    target: '42/2026/CV-EPU',
    time: '2 giờ trước',
    color: 'bg-cyan/20 text-cyan',
  },
  {
    user: 'QT',
    name: 'Nguyễn Văn Quản Trị',
    action: 'đã cập nhật cấu hình Sổ văn bản',
    target: 'SVD-QD-EPU-2026',
    time: '4 giờ trước',
    color: 'bg-bad/20 text-bad',
  },
]

export function getMockFallback(url?: string, method = 'GET', params?: unknown): unknown {
  if (!url) return undefined
  const cleanUrl = url.split('?')[0]
  const m = method.toUpperCase()

  // Mutations
  if (m === 'POST' && cleanUrl.endsWith('/documents/drafts')) {
    const p = (params || {}) as Record<string, unknown>
    const newId = `D-2026-${String(Date.now()).slice(-4)}`
    const newDoc = {
      ...FALLBACK_DOCUMENTS[0],
      ...p,
      id: newId,
      ref: `DT-${newId}`,
      docCode: `DT-${newId}`,
      draftCode: `DT-${newId}`,
      status: 'DRAFT',
      statusCd: 'DRAFT',
      createdDate: new Date().toISOString(),
    }
    FALLBACK_DOCUMENTS.unshift(newDoc)
    return newDoc
  }

  if (m === 'PUT' && cleanUrl.includes('/documents/')) {
    const id = cleanUrl.split('/documents/')[1]?.split('/')[0]
    const p = (params || {}) as Record<string, unknown>
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      Object.assign(doc, p, { updatedDate: new Date().toISOString() })
      return doc
    }
  }

  if (m === 'DELETE' && (cleanUrl.includes('/documents/drafts/') || cleanUrl.includes('/documents/'))) {
    const documentPath = cleanUrl.split('/documents/')[1] || ''
    const id = documentPath.startsWith('drafts/') ? documentPath.split('/')[1] : documentPath.split('/')[0]
    FALLBACK_DOCUMENTS = FALLBACK_DOCUMENTS.filter(d => String(d.id) !== String(id))
    return { success: true, message: 'Xóa thành công' }
  }

  if (m === 'POST' && cleanUrl.includes('/submit-approval')) {
    const id = cleanUrl.split('/documents/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'PENDING_REVIEW'
      doc.statusCd = 'PENDING_REVIEW'
    }
    return { success: true, message: 'Trình duyệt thành công' }
  }

  if (m === 'POST' && cleanUrl.includes('/recall-approval')) {
    const id = cleanUrl.split('/documents/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'DRAFT'
      doc.statusCd = 'DRAFT'
    }
    return { success: true, message: 'Thu hồi thành công' }
  }

  if (m === 'POST' && (cleanUrl.includes('/workflow/approve') || cleanUrl.endsWith('/workflow/approve'))) {
    const id = cleanUrl.includes('/documents/') ? cleanUrl.split('/documents/')[1]?.split('/')[0] : cleanUrl.split('/workflow/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'APPROVED'
      doc.statusCd = 'APPROVED'
    }
    return { success: true, message: 'Phê duyệt thành công' }
  }

  if (m === 'POST' && cleanUrl.includes('/workflow/request-revision')) {
    const id = cleanUrl.split('/documents/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'NEEDS_REVISION'
      doc.statusCd = 'NEEDS_REVISION'
    }
    return { success: true, message: 'Yêu cầu sửa đổi thành công' }
  }

  if (m === 'POST' && cleanUrl.includes('/workflow/reject')) {
    const id = cleanUrl.split('/documents/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'REJECTED'
      doc.statusCd = 'REJECTED'
    }
    return { success: true, message: 'Từ chối thành công' }
  }

  if (m === 'POST' && cleanUrl.includes('/workflow/sign-and-publish')) {
    const id = cleanUrl.split('/documents/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'PUBLISHED'
      doc.statusCd = 'PUBLISHED'
      doc.publishedAt = new Date().toISOString()
    }
    return { success: true, message: 'Ký phát hành thành công' }
  }

  if (m === 'POST' && (cleanUrl.includes('/workflow/initial-sign') || cleanUrl.endsWith('/workflow/sign'))) {
    const id = cleanUrl.includes('/documents/') ? cleanUrl.split('/documents/')[1]?.split('/')[0] : cleanUrl.split('/workflow/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'PENDING_PUBLISH'
      doc.statusCd = 'PENDING_PUBLISH'
    }
    return { success: true, message: 'Ký duyệt thành công' }
  }

  if (m === 'POST' && (cleanUrl.includes('/publish') || cleanUrl.endsWith('/publish'))) {
    const id = cleanUrl.includes('/documents/') ? cleanUrl.split('/documents/')[1]?.split('/')[0] : cleanUrl.split('/workflow/')[1]?.split('/')[0]
    const doc = FALLBACK_DOCUMENTS.find(d => String(d.id) === String(id))
    if (doc) {
      doc.status = 'PUBLISHED'
      doc.statusCd = 'PUBLISHED'
      doc.publishedAt = new Date().toISOString()
    }
    return { success: true, message: 'Phát hành thành công' }
  }

  // Dashboard
  if (cleanUrl.endsWith('/dashboard/summary')) {
    const published = FALLBACK_DOCUMENTS.filter(d => d.status === 'PUBLISHED').length
    const pendingReview = FALLBACK_DOCUMENTS.filter(d => d.status === 'PENDING_REVIEW').length
    const pendingSign = FALLBACK_DOCUMENTS.filter(d => d.status === 'PENDING_SIGN').length
    const pendingPublish = FALLBACK_DOCUMENTS.filter(d => d.status === 'PENDING_PUBLISH').length
    return { published, pendingReview, pendingSign, pendingPublish, overdue: 0 }
  }
  if (cleanUrl.endsWith('/dashboard/recent-documents')) {
    return FALLBACK_DOCUMENTS
  }
  if (cleanUrl.endsWith('/dashboard/activity')) {
    return FALLBACK_ACTIVITIES
  }

  // Documents
  if (cleanUrl.endsWith('/documents/pending-review')) {
    const list = FALLBACK_DOCUMENTS.filter(d => d.status === 'PENDING_REVIEW')
    return { content: list, totalElements: list.length, totalPages: 1, number: 0, size: 20 }
  }
  if (cleanUrl.endsWith('/documents/pending-sign')) {
    const list = FALLBACK_DOCUMENTS.filter(d => d.status === 'PENDING_SIGN')
    return { content: list, totalElements: list.length, totalPages: 1, number: 0, size: 20 }
  }
  if (cleanUrl.endsWith('/documents/pending-publish')) {
    const list = FALLBACK_DOCUMENTS.filter(d => d.status === 'PENDING_PUBLISH')
    return { content: list, totalElements: list.length, totalPages: 1, number: 0, size: 20 }
  }
  if (cleanUrl.endsWith('/documents/published')) {
    return FALLBACK_DOCUMENTS.filter(d => d.status === 'PUBLISHED')
  }
  if (cleanUrl.endsWith('/documents/drafts')) {
    return { content: FALLBACK_DOCUMENTS, totalElements: FALLBACK_DOCUMENTS.length, totalPages: 1, number: 0, size: 20 }
  }
  if (cleanUrl.endsWith('/documents')) {
    const p = params as { status?: string; statusCd?: string } | undefined
    const status = (p?.status || p?.statusCd || '').toUpperCase()
    let list = FALLBACK_DOCUMENTS
    if (status) {
      list = FALLBACK_DOCUMENTS.filter(d => d.status === status || d.statusCd === status)
    }
    return { content: list, totalElements: list.length, totalPages: 1, number: 0, size: 20 }
  }
  if (cleanUrl.endsWith('/workflow/pending-publish')) {
    return FALLBACK_DOCUMENTS.filter(d => d.status === 'PENDING_PUBLISH')
  }

  // Signatures verify & Integrity verify
  if (cleanUrl.includes('/signatures/verify')) {
    return {
      documentId: 1,
      documentTitle: 'Văn bản đã ban hành',
      overallStatus: 'VALID',
      overallStatusDesc: 'Tài liệu hợp lệ 100%, chữ ký số nguyên vẹn',
      totalSignatures: 1,
      signatures: [
        {
          index: 1,
          fieldName: 'sig_user_1001',
          signerName: 'Nguyễn Văn Hiệu Trưởng',
          signerTitle: 'Hiệu trưởng',
          organizationUnit: 'Ban Giám hiệu',
          serialHex: '7A3F8B12C45E',
          signDate: '2026-09-10T14:30:00Z',
          integrityPass: true,
          chainPass: true,
          validityPass: true,
          keyUsagePass: true,
          revocationPass: true,
          coveragePass: true,
          identityPass: true,
          fullyValid: true,
        },
      ],
      warningsOrErrors: [],
      summaryMessage: 'Kiểm tra thành công toàn bộ chữ ký',
    }
  }

  if (cleanUrl.includes('/verify-integrity')) {
    return {
      valid: true,
      documentId: 1,
      officialNumber: '01/2026/QĐ-EPU',
    }
  }

  if (cleanUrl.includes('/workflow/revoke')) {
    return {
      success: true,
      message: 'Thu hồi văn bản đã ban hành thành công',
    }
  }

  // Org Nodes
  if (cleanUrl.includes('/org-nodes')) {
    return [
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
  }

  // Document Books
  if (cleanUrl.endsWith('/document-books')) {
    return {
      content: [
        { id: 1, bookCode: 'SVD-QD-2026', bookName: 'Sổ Quyết định 2026', year: 2026, bookLevel: 1, currentNumber: 15, isClosed: false },
        { id: 2, bookCode: 'SVD-TB-2026', bookName: 'Sổ Thông báo 2026', year: 2026, bookLevel: 1, currentNumber: 28, isClosed: false },
        { id: 3, bookCode: 'SVD-KH-2026', bookName: 'Sổ Kế hoạch 2026', year: 2026, bookLevel: 1, currentNumber: 8, isClosed: false },
        { id: 4, bookCode: 'SVD-TTr-2026', bookName: 'Sổ Tờ trình 2026', year: 2026, bookLevel: 2, currentNumber: 29, isClosed: false },
      ],
      totalElements: 4,
      totalPages: 1,
    }
  }

  // Profile
  if (cleanUrl.endsWith('/profile/me') || cleanUrl.endsWith('/auth/profile')) {
    if (m === 'PUT') {
      const body = (params as Record<string, unknown>) || {}
      return {
        accessToken: 'mock-access-token-rotated-completed-' + Date.now(),
        expiresIn: 3600,
        profile: {
          id: 1002,
          username: 'user',
          displayName: (body.fullName as string) || 'Nguyễn Văn A',
          fullName: (body.fullName as string) || 'Nguyễn Văn A',
          email: (body.contactEmail as string) || 'user@epu.edu.vn',
          role: 'USER',
          profileCompleted: true,
          ...body,
        },
      }
    }
    return {
      id: 1,
      username: 'admin',
      fullName: 'Quản trị viên',
      email: 'admin@epu.edu.vn',
      roles: ['SYSTEM_ADMIN'],
      profileCompleted: true,
    }
  }

  return undefined
}
