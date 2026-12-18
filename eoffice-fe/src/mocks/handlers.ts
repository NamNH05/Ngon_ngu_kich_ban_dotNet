import { http, HttpResponse } from 'msw'

interface MockUser {
  id: number
  username: string
  displayName: string
  fullName?: string
  email: string
  role: string
  profileCompleted: boolean
  [key: string]: unknown
}

const mockUsers: Record<string, MockUser> = {
  admin: {
    id: 1001,
    username: 'admin',
    displayName: 'Nguyễn Văn Quản Trị',
    fullName: 'Nguyễn Văn Quản Trị',
    email: 'admin@epu.edu.vn',
    role: 'ADMIN',
    profileCompleted: true,
  },
  systemadmin: {
    id: 1000,
    username: 'systemadmin',
    displayName: 'Quản trị viên tối cao',
    fullName: 'Quản trị viên tối cao',
    email: 'systemadmin@epu.edu.vn',
    role: 'SYSTEM_ADMIN',
    profileCompleted: true,
  },
  'cv.soanthao': {
    id: 1005,
    username: 'cv.soanthao',
    displayName: 'Lê Văn Chuyên Viên',
    fullName: 'Lê Văn Chuyên Viên',
    email: 'cv.soanthao@epu.edu.vn',
    role: 'USER',
    profileCompleted: true,
    academicTitle: 'Chuyên viên',
  },
  'cb.thamdinh': {
    id: 1002,
    username: 'cb.thamdinh',
    displayName: 'Trần Thị Thẩm Định',
    fullName: 'Trần Thị Thẩm Định',
    email: 'cb.thamdinh@epu.edu.vn',
    role: 'REVIEWER',
    profileCompleted: true,
    academicTitle: 'Trưởng phòng Đào tạo',
  },
  'ht.nguyen': {
    id: 1003,
    username: 'ht.nguyen',
    displayName: 'GS.TS. Nguyễn Văn Hiệu Trưởng',
    fullName: 'Nguyễn Văn Hiệu Trưởng',
    email: 'ht.nguyen@epu.edu.vn',
    role: 'LEADER',
    profileCompleted: true,
    academicTitle: 'Hiệu trưởng',
  },
  user: {
    id: 1004,
    username: 'user',
    displayName: 'Nguyễn Văn Người Dùng',
    fullName: 'Nguyễn Văn Người Dùng',
    email: 'user@epu.edu.vn',
    role: 'USER',
    profileCompleted: true,
  },
}

const user: MockUser = mockUsers.admin

const session = {
  accessToken: 'mock-access-token',
  expiresIn: 3600,
  user,
}

let activeMockUser: MockUser = user
const mockCredentials = new Map([
  ['admin', 'Admin@1234'],
  ['admin2', 'Admin@1234'],
  ['systemadmin', 'Admin@1234'],
  ['cv.soanthao', 'MatKhau@123'],
  ['cb.thamdinh', 'MatKhau@123'],
  ['ht.nguyen', 'MatKhau@123'],
  ['user', 'Admin@1234'],
])

const response = <T>(data: T, message = 'Thành công') =>
  HttpResponse.json({
    code: 'OK',
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  })

const errorResponse = (status: number, errorCode: string, message: string) =>
  HttpResponse.json(
    {
      code: errorCode,
      success: false,
      data: null,
      message,
      errorCode,
      timestamp: new Date().toISOString(),
    },
    { status },
  )

const mockRole = (request: Request) => request.headers.get('x-mock-role') || 'SYSTEM_ADMIN'
const requireAdmin = (request: Request) => ['ADMIN', 'SYSTEM_ADMIN'].includes(mockRole(request))

// 1. Dữ liệu Văn bản phong phú (8+ bản ghi)
let documents: Record<string, unknown>[] = [
  {
    id: 'D-2026-001',
    ref: '01/2026/QĐ-EPU',
    docCode: '01/2026/QĐ-EPU',
    title: 'Quyết định ban hành Quy chế Quản lý Khoa học & Công nghệ năm 2026',
    summary: 'Ban hành quy định chi tiết về quản lý các đề tài nghiên cứu khoa học cấp Trường và cấp Bộ năm 2026.',
    status: 'PENDING_REVIEW',
    statusCd: 'PENDING_REVIEW',
    type: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'URGENT',
    files: ['Quy-che-NCKH-2026.pdf', 'Phu-luc-bieu-mau.docx'],
    unit: 'Phòng Quản lý Khoa học',
    issuingDeptName: 'Phòng Quản lý Khoa học',
    author: 'TS. Nguyễn Văn Hùng',
    creatorName: 'TS. Nguyễn Văn Hùng',
    pages: 18,
    createdDate: '2026-09-18T08:30:00Z',
  },
  {
    id: 'D-2026-002',
    ref: '15/2026/TB-EPU',
    docCode: '15/2026/TB-EPU',
    title: 'Thông báo tổ chức Lễ Khai giảng và Trao bằng Tốt nghiệp năm học 2026-2027',
    summary: 'Thông báo thời gian, địa điểm và danh sách sinh viên tham dự Lễ tốt nghiệp đợt 2 năm 2026.',
    status: 'PUBLISHED',
    statusCd: 'PUBLISHED',
    type: 'Thông báo',
    documentTypeCd: 'THONG_BAO',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'HIGH',
    files: ['Thong-bao-khai-giang.pdf'],
    unit: 'Phòng Hành chính - Tổng hợp',
    issuingDeptName: 'Phòng Hành chính - Tổng hợp',
    author: 'Nguyễn Thị Hồng',
    creatorName: 'Nguyễn Thị Hồng',
    pages: 3,
    signedBy: 'GS.TS. Phạm Văn An (Hiệu trưởng)',
    publishedAt: '2026-09-15T14:00:00Z',
    createdDate: '2026-09-15T09:00:00Z',
    scope: 'Toàn trường (Cán bộ & Sinh viên)',
    recipients: 5200,
  },
  {
    id: 'D-2026-003',
    ref: '08/2026/TTr-CNTT',
    docCode: '08/2026/TTr-CNTT',
    title: 'Tờ trình phê duyệt kinh phí nâng cấp Phòng Thí nghiệm Công nghệ Bán dẫn',
    summary: 'Kính trình Ban Giám hiệu phê duyệt dự toán kinh phí đầu tư máy tính cấu hình cao và thiết bị vi mạch.',
    status: 'PENDING_REVIEW',
    statusCd: 'PENDING_REVIEW',
    type: 'Tờ trình',
    documentTypeCd: 'TO_TRINH',
    securityLevelCd: 'CONFIDENTIAL',
    urgencyLevelCd: 'URGENT',
    files: ['To-trinh-PTN-Ban-dan.pdf', 'Du-toan-chi-tiet.xlsx'],
    unit: 'Khoa Công nghệ Thông tin',
    issuingDeptName: 'Khoa Công nghệ Thông tin',
    author: 'TS. Trần Minh Khoa',
    creatorName: 'TS. Trần Minh Khoa',
    pages: 6,
    createdDate: '2026-09-17T10:15:00Z',
  },
  {
    id: 'D-2026-004',
    ref: '22/2026/KH-EPU',
    docCode: '22/2026/KH-EPU',
    title: 'Kế hoạch công tác Kiểm định chất lượng giáo dục đại học chu kỳ 2026-2031',
    summary: 'Chi tiết phân công nhiệm vụ cho các Phòng, Khoa chuẩn bị báo cáo tự đánh giá kiểm định chất lượng.',
    status: 'DRAFT',
    statusCd: 'DRAFT',
    type: 'Kế hoạch',
    documentTypeCd: 'KE_HOACH',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'NORMAL',
    files: ['Ke-hoach-kiem-dinh.pdf'],
    unit: 'Phòng Đảm bảo Chất lượng',
    issuingDeptName: 'Phòng Đảm bảo Chất lượng',
    author: 'Lê Hoàng Nam',
    creatorName: 'Lê Hoàng Nam',
    pages: 12,
    createdDate: '2026-09-19T01:00:00Z',
  },
  {
    id: 'D-2026-005',
    ref: '102/2026/CV-EPU',
    docCode: '102/2026/CV-EPU',
    title: 'Công văn gửi Bộ GD&ĐT về việc đăng ký chỉ tiêu tuyển sinh năm học 2027',
    summary: 'Báo cáo chỉ tiêu tuyển sinh hệ Đại học chính quy và Thạc sĩ năm học 2027 theo quy định mới.',
    status: 'PENDING_SIGN',
    statusCd: 'PENDING_SIGN',
    type: 'Công văn',
    documentTypeCd: 'CONG_VAN',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'HIGH',
    files: ['Cong-van-gui-Bo-GD.pdf'],
    unit: 'Phòng Đào tạo',
    issuingDeptName: 'Phòng Đào tạo',
    author: 'Phạm Thị Thảo',
    creatorName: 'Phạm Thị Thảo',
    pages: 4,
    createdDate: '2026-09-16T15:45:00Z',
  },
  {
    id: 'D-2026-007',
    ref: '25/2026/QĐ-EPU',
    docCode: '25/2026/QĐ-EPU',
    title: 'Quyết định công nhận kết quả trúng tuyển các chương trình liên kết quốc tế năm 2026',
    summary: 'Công nhận danh sách 48 thí sinh đủ điều kiện trúng tuyển chương trình liên kết với ĐH Grenoble Alpes.',
    status: 'PENDING_SIGN',
    statusCd: 'PENDING_SIGN',
    type: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'NORMAL',
    files: ['Quyet-dinh-trung-tuyen-LKQT.pdf', 'Danh-sach-thi-sinh.xlsx'],
    unit: 'Viện Đào tạo Quốc tế',
    issuingDeptName: 'Viện Đào tạo Quốc tế',
    author: 'ThS. Hoàng Mai Anh',
    creatorName: 'ThS. Hoàng Mai Anh',
    pages: 8,
    createdDate: '2026-09-17T11:20:00Z',
  },
  {
    id: 'D-2026-008',
    ref: '19/2026/TB-EPU',
    docCode: '19/2026/TB-EPU',
    title: 'Thông báo triển khai kế hoạch thực tập doanh nghiệp cho sinh viên K17 năm 2026',
    summary: 'Hướng dẫn quy trình đăng ký đơn vị thực tập tốt nghiệp và nộp nhật ký thực tập học kỳ I.',
    status: 'PENDING_SIGN',
    statusCd: 'PENDING_SIGN',
    type: 'Thông báo',
    documentTypeCd: 'THONG_BAO',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'URGENT',
    files: ['Thong-bao-thuc-tap-K17.pdf'],
    unit: 'Khoa Công nghệ Thông tin',
    issuingDeptName: 'Khoa Công nghệ Thông tin',
    author: 'TS. Trần Minh Khoa',
    creatorName: 'TS. Trần Minh Khoa',
    pages: 5,
    createdDate: '2026-09-18T14:10:00Z',
  },
  {
    id: 'D-2026-009',
    ref: '16/2026/QĐ-EPU',
    documentNumber: '16/2026/QĐ-EPU',
    docCode: '16/2026/QĐ-EPU',
    title: 'Quyết định thành lập Hội đồng nghiệm thu đề tài NCKH cấp Trường năm 2026',
    summary: 'Thành lập Hội đồng đánh giá nghiệm thu đề tài NCKH mã số DT-2025-018 do Khoa Điện lực chủ trì.',
    status: 'INITIAL_SIGNED',
    statusCd: 'INITIAL_SIGNED',
    type: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'NORMAL',
    files: ['Quyet-dinh-nghiem-thu-NCKH.pdf'],
    unit: 'Phòng Quản lý Khoa học',
    issuingDeptName: 'Phòng Quản lý Khoa học',
    author: 'TS. Nguyễn Văn Hùng',
    creatorName: 'TS. Nguyễn Văn Hùng',
    signedBy: 'GS.TS. Phạm Văn An (Hiệu trưởng)',
    pages: 3,
    createdDate: '2026-09-17T09:00:00Z',
  },
  {
    id: 'D-2026-010',
    ref: '29/2026/TB-EPU',
    documentNumber: '29/2026/TB-EPU',
    docCode: '29/2026/TB-EPU',
    title: 'Thông báo lịch phát văn bằng và chứng chỉ chuyên ngành đợt 3 năm 2026',
    summary: 'Chi tiết thời gian, thủ tục nhận bằng tốt nghiệp tại Bộ phận Một cửa - Phòng HCTH.',
    status: 'INITIAL_SIGNED',
    statusCd: 'INITIAL_SIGNED',
    type: 'Thông báo',
    documentTypeCd: 'THONG_BAO',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'URGENT',
    files: ['Thong-bao-phat-van-bang.pdf'],
    unit: 'Phòng Hành chính - Tổng hợp',
    issuingDeptName: 'Phòng Hành chính - Tổng hợp',
    author: 'Nguyễn Thị Hồng',
    creatorName: 'Nguyễn Thị Hồng',
    signedBy: 'PGS.TS. Vũ Đình Tiến (Phó Hiệu trưởng)',
    pages: 2,
    createdDate: '2026-09-16T16:30:00Z',
  },
  {
    id: 'D-2026-011',
    ref: '15/2026/KH-EPU',
    documentNumber: '15/2026/KH-EPU',
    docCode: '15/2026/KH-EPU',
    title: 'Kế hoạch tổ chức Hội thao và Giao lưu văn nghệ chào mừng Ngày Nhà giáo Việt Nam 20/11',
    summary: 'Kế hoạch liên tịch giữa Công đoàn và Đoàn Thanh niên tổ chức giải bóng đá, cầu lông toàn trường.',
    status: 'INITIAL_SIGNED',
    statusCd: 'INITIAL_SIGNED',
    type: 'Kế hoạch',
    documentTypeCd: 'KE_HOACH',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'NORMAL',
    files: ['Ke-hoach-20-11.pdf'],
    unit: 'Công đoàn Trường',
    issuingDeptName: 'Công đoàn Trường',
    author: 'Lê Hoàng Nam',
    creatorName: 'Lê Hoàng Nam',
    signedBy: 'GS.TS. Phạm Văn An (Hiệu trưởng)',
    pages: 6,
    createdDate: '2026-09-18T10:15:00Z',
  },
  {
    id: 'D-2026-006',
    ref: '04/2026/QĐ-EPU',
    docCode: '04/2026/QĐ-EPU',
    title: 'Quyết định khen thưởng Sinh viên đạt giải Nhất Olympic Tin học Sinh viên Toàn quốc',
    summary: 'Tuyên dương và trao học bổng khen thưởng cho nhóm sinh viên Khoa CNTT đạt giải cao.',
    status: 'PUBLISHED',
    statusCd: 'PUBLISHED',
    type: 'Quyết định',
    documentTypeCd: 'QUYET_DINH',
    securityLevelCd: 'NORMAL',
    urgencyLevelCd: 'NORMAL',
    files: ['Quyet-dinh-khen-thuong.pdf'],
    unit: 'Phòng Công tác Sinh viên',
    issuingDeptName: 'Phòng Công tác Sinh viên',
    author: 'Đỗ Thu Trang',
    creatorName: 'Đỗ Thu Trang',
    pages: 2,
    signedBy: 'PGS.TS. Vũ Đình Tiến (Phó Hiệu trưởng)',
    publishedAt: '2026-09-10T09:30:00Z',
    createdDate: '2026-09-10T08:00:00Z',
    scope: 'Toàn trường',
    recipients: 4500,
  },
]

// 2. Dữ liệu Người dùng Quản trị (6 bản ghi)
const users: Record<string, unknown>[] = [
  {
    id: 1001,
    username: 'admin',
    email: 'admin@epu.edu.vn',
    fullName: 'Nguyễn Văn Quản Trị',
    role: 'ADMIN',
    userStatusCd: 'ACTIVE',
    mustChangePassword: false,
    profileCompleted: true,
  },
  {
    id: 1002,
    username: 'vanthu',
    email: 'vanthu@epu.edu.vn',
    fullName: 'Nguyễn Thị Hồng',
    role: 'USER',
    userStatusCd: 'ACTIVE',
    mustChangePassword: false,
    profileCompleted: true,
  },
  {
    id: 1003,
    username: 'hieutruong',
    email: 'hieutruong@epu.edu.vn',
    fullName: 'GS.TS. Phạm Văn An',
    role: 'ADMIN',
    userStatusCd: 'ACTIVE',
    mustChangePassword: false,
    profileCompleted: true,
  },
  {
    id: 1004,
    username: 'truongkhoacntt',
    email: 'khoacntt@epu.edu.vn',
    fullName: 'TS. Trần Minh Khoa',
    role: 'USER',
    userStatusCd: 'ACTIVE',
    mustChangePassword: false,
    profileCompleted: true,
  },
  {
    id: 1005,
    username: 'chuyenvienhcth',
    email: 'namlh@epu.edu.vn',
    fullName: 'Lê Hoàng Nam',
    role: 'USER',
    userStatusCd: 'LOCKED',
    mustChangePassword: true,
    profileCompleted: false,
  },
  {
    id: 1006,
    username: 'giangvien_trang',
    email: 'trangdt@epu.edu.vn',
    fullName: 'Đỗ Thu Trang',
    role: 'USER',
    userStatusCd: 'ACTIVE',
    mustChangePassword: false,
    profileCompleted: true,
  },
]

// 3. Dữ liệu Từ điển Hệ thống (6 bản ghi)
let dictionaryItems = [
  {
    id: 1001,
    groupCd: 'USER_STATUS_CD',
    itemCd: 'ACTIVE',
    nameVn: 'Đang hoạt động',
    nameEn: 'Active',
    displayOrder: 1,
    activeFlg: true,
    createdDate: '2026-08-10T03:00:00Z',
    updatedDate: '2026-08-20T08:30:15Z',
  },
  {
    id: 1002,
    groupCd: 'USER_STATUS_CD',
    itemCd: 'LOCKED',
    nameVn: 'Bị khoá tạm thời',
    nameEn: 'Locked',
    displayOrder: 2,
    activeFlg: true,
    createdDate: '2026-08-10T03:00:00Z',
    updatedDate: '2026-08-20T08:30:15Z',
  },
  {
    id: 1003,
    groupCd: 'SECURITY_LEVEL_CD',
    itemCd: 'NORMAL',
    nameVn: 'Văn bản Thường',
    nameEn: 'Normal',
    displayOrder: 1,
    activeFlg: true,
    createdDate: '2026-08-10T03:00:00Z',
    updatedDate: '2026-08-20T08:30:15Z',
  },
  {
    id: 1004,
    groupCd: 'SECURITY_LEVEL_CD',
    itemCd: 'CONFIDENTIAL',
    nameVn: 'Văn bản Mật',
    nameEn: 'Confidential',
    displayOrder: 2,
    activeFlg: true,
    createdDate: '2026-08-10T03:00:00Z',
    updatedDate: '2026-08-20T08:30:15Z',
  },
  {
    id: 1005,
    groupCd: 'URGENCY_LEVEL_CD',
    itemCd: 'HIGH',
    nameVn: 'Thượng khẩn',
    nameEn: 'High Urgency',
    displayOrder: 1,
    activeFlg: true,
    createdDate: '2026-08-10T03:00:00Z',
    updatedDate: '2026-08-20T08:30:15Z',
  },
  {
    id: 1006,
    groupCd: 'URGENCY_LEVEL_CD',
    itemCd: 'URGENT',
    nameVn: 'Khẩn',
    nameEn: 'Urgent',
    displayOrder: 2,
    activeFlg: true,
    createdDate: '2026-08-10T03:00:00Z',
    updatedDate: '2026-08-20T08:30:15Z',
  },
]

// 4. Dự thảo văn bản mẫu
let documentDrafts: Record<string, unknown>[] = documents.map((doc, idx) => ({
  id: 2000 + idx + 1,
  draftCode: `DT-2026-000${idx + 1}`,
  title: doc.title,
  summary: doc.summary,
  content: `Nội dung chi tiết dự thảo của văn bản ${doc.title}. Quy định rõ trách nhiệm của các bên liên quan và thời hạn thực hiện.`,
  documentTypeCd: doc.documentTypeCd,
  documentTypeName: doc.type,
  issuingOrgNodeId: 1,
  issuingOrgNodeName: 'Trường Đại học Điện lực',
  creatorUserId: user.id,
  creatorUsername: user.username,
  creatorFullName: doc.author,
  status: doc.statusCd,
  statusDescription: doc.status === 'PUBLISHED' ? 'Đã phát hành' : doc.status === 'PENDING_REVIEW' ? 'Chờ duyệt' : 'Bản nháp',
  currentVersion: 1,
  securityLevel: doc.securityLevelCd,
  urgencyLevel: doc.urgencyLevelCd,
  submittedAt: doc.createdDate,
  createdDate: doc.createdDate,
  updatedDate: doc.createdDate,
  officialNumber: doc.ref,
  issueDate: doc.createdDate,
  effectiveDate: doc.createdDate,
  officialFilePath: (doc.files as string[])?.[0] || 'mock-file.pdf',
  officialHash: 'mock-sha256-hash-signature',
}))

const documentVersions = [
  {
    id: 3001,
    documentId: documentDrafts[0].id,
    versionNumber: 1,
    title: documentDrafts[0].title,
    summary: documentDrafts[0].summary,
    content: documentDrafts[0].content,
    changeSummary: 'Khởi tạo bản thảo ban đầu',
    createdByUserId: user.id,
    createdByUsername: user.username,
    createdDate: documentDrafts[0].createdDate,
  },
  {
    id: 3002,
    documentId: documentDrafts[0].id,
    versionNumber: 2,
    title: documentDrafts[0].title,
    summary: documentDrafts[0].summary,
    content: documentDrafts[0].content + ' (Đã tiếp thu ý kiến chỉnh sửa của BGH)',
    changeSummary: 'Cập nhật theo góp ý của Trưởng phòng HCTH',
    createdByUserId: user.id,
    createdByUsername: user.username,
    createdDate: '2026-09-18T14:20:00Z',
  },
]

// 5. Dữ liệu Sổ văn bản (5 bản ghi)
let documentBooks = [
  {
    id: 1001,
    bookCode: 'SVD-QD-EPU-2026',
    bookName: 'Sổ Quyết định cấp Trường năm 2026',
    year: 2026,
    bookLevel: 1,
    documentTypeId: 3001,
    documentTypeName: 'Quyết định',
    documentTypeCd: 'QD',
    orgNodeId: 1,
    orgNodeName: 'Trường Đại học Điện lực',
    orgNodeCode: 'EPU',
    currentNumber: 15,
    numberPattern: '{NUM}/2026/QĐ-EPU',
    isClosed: false,
    createdDate: '2026-01-01T08:00:00Z',
    updatedDate: '2026-09-18T08:00:00Z',
    createdBy: 'admin',
    updatedBy: 'vanthu',
  },
  {
    id: 1002,
    bookCode: 'SVD-TB-EPU-2026',
    bookName: 'Sổ Thông báo cấp Trường năm 2026',
    year: 2026,
    bookLevel: 1,
    documentTypeId: 3002,
    documentTypeName: 'Thông báo',
    documentTypeCd: 'TB',
    orgNodeId: 1,
    orgNodeName: 'Trường Đại học Điện lực',
    orgNodeCode: 'EPU',
    currentNumber: 28,
    numberPattern: '{NUM}/2026/TB-EPU',
    isClosed: false,
    createdDate: '2026-01-01T08:00:00Z',
    updatedDate: '2026-09-15T14:00:00Z',
    createdBy: 'admin',
    updatedBy: 'vanthu',
  },
  {
    id: 1003,
    bookCode: 'SVD-CV-EPU-2026',
    bookName: 'Sổ Công văn đi cấp Trường năm 2026',
    year: 2026,
    bookLevel: 1,
    documentTypeId: 3003,
    documentTypeName: 'Công văn',
    documentTypeCd: 'CV',
    orgNodeId: 1,
    orgNodeName: 'Trường Đại học Điện lực',
    orgNodeCode: 'EPU',
    currentNumber: 102,
    numberPattern: '{NUM}/2026/CV-EPU',
    isClosed: false,
    createdDate: '2026-01-01T08:00:00Z',
    updatedDate: '2026-09-16T15:45:00Z',
    createdBy: 'admin',
    updatedBy: 'vanthu',
  },
  {
    id: 1004,
    bookCode: 'SVD-TB-CNTT-2026',
    bookName: 'Sổ Thông báo Khoa CNTT năm 2026',
    year: 2026,
    bookLevel: 2,
    documentTypeId: 3002,
    documentTypeName: 'Thông báo',
    documentTypeCd: 'TB',
    orgNodeId: 5,
    orgNodeName: 'Khoa Công nghệ Thông tin',
    orgNodeCode: 'CNTT',
    currentNumber: 9,
    numberPattern: '{NUM}/2026/TB-CNTT',
    isClosed: false,
    createdDate: '2026-01-10T08:00:00Z',
    updatedDate: '2026-09-12T09:00:00Z',
    createdBy: 'truongkhoacntt',
    updatedBy: 'truongkhoacntt',
  },
  {
    id: 1005,
    bookCode: 'SVD-TTR-HCTH-2026',
    bookName: 'Sổ Tờ trình Phòng Hành chính - Tổng hợp 2026',
    year: 2026,
    bookLevel: 2,
    documentTypeId: 3004,
    documentTypeName: 'Tờ trình',
    documentTypeCd: 'TTr',
    orgNodeId: 3,
    orgNodeName: 'Phòng Hành chính - Tổng hợp',
    orgNodeCode: 'HCTH',
    currentNumber: 14,
    numberPattern: '{NUM}/2026/TTr-HCTH',
    isClosed: false,
    createdDate: '2026-01-05T08:00:00Z',
    updatedDate: '2026-09-17T10:15:00Z',
    createdBy: 'admin',
    updatedBy: 'chuyenvienhcth',
  },
]

// 5b. Danh sách văn bản đã được cấp số vào sổ
const assignedBookDocuments: Record<string, unknown>[] = [
  {
    id: 'D-2026-0085',
    documentNumber: '15/2026/QĐ-EPU',
    title: 'Quyết định ban hành Quy chế chi tiêu nội bộ năm 2026',
    bookId: 1001,
    bookName: 'Sổ Quyết định cấp Trường năm 2026',
    bookCode: 'SVD-QD-EPU-2026',
    effectiveDate: '2026-09-15',
    signer: 'GS.TS Nguyễn Văn Nam (Hiệu trưởng)',
    department: 'Ban Giám hiệu',
    status: 'Đã cấp số & Sẵn sàng ban hành',
    createdDate: '2026-09-15T08:30:00Z',
  },
  {
    id: 'D-2026-0082',
    documentNumber: '28/2026/TB-EPU',
    title: 'Thông báo về việc tổ chức Tuần sinh hoạt công dân sinh viên đầu khóa',
    bookId: 1002,
    bookName: 'Sổ Thông báo cấp Trường năm 2026',
    bookCode: 'SVD-TB-EPU-2026',
    effectiveDate: '2026-09-14',
    signer: 'PGS.TS Trần Hoài An (Phó Hiệu trưởng)',
    department: 'Phòng Công tác sinh viên',
    status: 'Đã cấp số & Sẵn sàng ban hành',
    createdDate: '2026-09-14T09:00:00Z',
  },
  {
    id: 'D-2026-0078',
    documentNumber: '42/2026/CV-EPU',
    title: 'Công văn phối hợp khảo sát việc làm của sinh viên tốt nghiệp năm 2026',
    bookId: 1003,
    bookName: 'Sổ Công văn đi năm 2026',
    bookCode: 'SVD-CV-EPU-2026',
    effectiveDate: '2026-09-10',
    signer: 'ThS. Lê Hoàng Long (Trưởng phòng Đào tạo)',
    department: 'Phòng Đào tạo',
    status: 'Đã cấp số & Sẵn sàng ban hành',
    createdDate: '2026-09-10T11:15:00Z',
  },
  {
    id: 'D-2026-0075',
    documentNumber: '09/2026/TB-CNTT',
    title: 'Thông báo phân công giảng viên hướng dẫn Đồ án tốt nghiệp học kỳ 1',
    bookId: 1004,
    bookName: 'Sổ Thông báo Khoa Công nghệ Thông tin 2026',
    bookCode: 'SVD-TB-CNTT-2026',
    effectiveDate: '2026-09-08',
    signer: 'TS. Vũ Minh Tuấn (Trưởng khoa CNTT)',
    department: 'Khoa Công nghệ Thông tin',
    status: 'Đã cấp số & Sẵn sàng ban hành',
    createdDate: '2026-09-08T15:45:00Z',
  },
  {
    id: 'D-2026-0071',
    documentNumber: '14/2026/TTr-HCTH',
    title: 'Tờ trình về việc mua sắm trang thiết bị phòng thí nghiệm chuyên đề IoT',
    bookId: 1005,
    bookName: 'Sổ Tờ trình Phòng Hành chính - Tổng hợp 2026',
    bookCode: 'SVD-TTR-HCTH-2026',
    effectiveDate: '2026-09-05',
    signer: 'ThS. Nguyễn Đăng Khoa (Trưởng phòng HCTH)',
    department: 'Phòng Hành chính - Tổng hợp',
    status: 'Đã cấp số & Sẵn sàng ban hành',
    createdDate: '2026-09-05T10:00:00Z',
  },
]


const page = <T>(content: T[]) => ({
  totalElements: content.length,
  totalPages: content.length ? 1 : 0,
  pageable: { paged: true, pageNumber: 0, pageSize: content.length || 20, offset: 0, sort: { sorted: false, empty: true, unsorted: true }, unpaged: false },
  size: content.length || 20,
  content,
  number: 0,
  sort: { sorted: false, empty: true, unsorted: true },
  numberOfElements: content.length,
  first: true,
  last: true,
  empty: content.length === 0,
})

// 6. Dữ liệu Đơn vị cây phòng ban (30 bản ghi đa cấp đầy đủ)
let orgNodesList: Record<string, unknown>[] = [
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

const getOrgNodesTree = () => {
  const map = new Map<number | string, Record<string, unknown>>()
  orgNodesList.forEach((n) => {
    map.set(n.id as number, { ...n, children: [] })
  })
  const roots: Record<string, unknown>[] = []
  orgNodesList.forEach((n) => {
    const node = map.get(n.id as number)!
    if (n.parentId && map.has(n.parentId as number)) {
      (map.get(n.parentId as number)!.children as Record<string, unknown>[]).push(node)
    } else {
      roots.push(node)
    }
  })
  return roots
}

// 7. Dữ liệu Thông báo hệ thống (5 bản ghi phong phú)
const notifications = [
  {
    id: 'notif-2026-001',
    type: 'workflow',
    title: 'Văn bản trình duyệt mới',
    body: 'Bạn có văn bản "Quyết định ban hành Quy chế Quản lý NCKH" cần duyệt từ Phòng Quản lý Khoa học.',
    time: '10 phút trước',
    read: false,
  },
  {
    id: 'notif-2026-002',
    type: 'publish',
    title: 'Văn bản phát hành thành công',
    body: 'Văn bản "Thông báo tổ chức Lễ Khai giảng" đã được phát hành chính thức tới 5,200 người nhận.',
    time: '2 giờ trước',
    read: false,
  },
  {
    id: 'notif-2026-003',
    type: 'system',
    title: 'Cảnh báo thời gian chờ tự động duyệt',
    body: 'Tờ trình số 08/2026/TTr-CNTT sắp hết 24 giờ chờ trình duyệt tự động.',
    time: '5 giờ trước',
    read: true,
  },
  {
    id: 'notif-2026-004',
    type: 'workflow',
    title: 'Đã hoàn tất ký số',
    body: 'Hiệu trưởng GS.TS. Phạm Văn An đã ký số thành công văn bản 15/2026/TB-EPU.',
    time: '1 ngày trước',
    read: true,
  },
  {
    id: 'notif-2026-005',
    type: 'system',
    title: 'Bảo trì hệ thống định kỳ',
    body: 'Hệ thống eOffice sẽ tiến hành nâng cấp hạ tầng vào lúc 23:00 tối thứ Bảy tuần này.',
    time: '2 ngày trước',
    read: true,
  },
]

// 8. Dữ liệu Nhật ký Hoạt động Audit Logs (5 bản ghi)
const mockAuditLogs = [
  {
    id: 'LOG-20260918-0001',
    createdDate: '2026-09-18T14:30:00Z',
    username: 'admin',
    requestUri: '/api/v1/documents/D-2026-001/workflow/approve',
    methodName: 'APPROVE_DOCUMENT',
    clientIp: '192.168.1.45',
    paramContent: { documentId: 'D-2026-001', action: 'APPROVE', comment: 'Đồng ý phê duyệt quy chế' },
  },
  {
    id: 'LOG-20260918-0002',
    createdDate: '2026-09-18T11:15:10Z',
    username: 'vanthu',
    requestUri: '/api/v1/documents/D-2026-002/publish',
    methodName: 'PUBLISH_DOCUMENT',
    clientIp: '192.168.1.18',
    paramContent: { documentId: 'D-2026-002', issueDate: '2026-09-15', bookId: 1002 },
  },
  {
    id: 'LOG-20260917-0003',
    createdDate: '2026-09-17T16:20:45Z',
    username: 'hieutruong',
    requestUri: '/api/v1/documents/D-2026-005/workflow/initial-sign',
    methodName: 'SIGN_DOCUMENT',
    clientIp: '192.168.1.10',
    paramContent: { documentId: 'D-2026-005', signatureType: 'CA_DIGITAL_SIGN' },
  },
  {
    id: 'LOG-20260917-0004',
    createdDate: '2026-09-17T09:05:00Z',
    username: 'truongkhoacntt',
    requestUri: '/api/v1/documents/drafts',
    methodName: 'CREATE_DRAFT',
    clientIp: '192.168.1.88',
    paramContent: { title: 'Tờ trình phê duyệt kinh phí nâng cấp Phòng Thí nghiệm' },
  },
  {
    id: 'LOG-20260916-0005',
    createdDate: '2026-09-16T10:00:00Z',
    username: 'admin',
    requestUri: '/api/v1/admin/users/1005/lock',
    methodName: 'LOCK_USER_ACCOUNT',
    clientIp: '192.168.1.45',
    paramContent: { userId: 1005, reason: 'Chuyển công tác đơn vị ngoài' },
  },
]

// 8b. Dữ liệu Hoạt động gần đây (Recent Activities cho Dashboard)
const mockActivities = [
  {
    user: 'NA',
    name: 'GS.TS Nguyễn Văn Nam',
    action: 'đã ký duyệt ban hành văn bản',
    target: '15/2026/QĐ-EPU',
    time: '15 phút trước',
    color: 'bg-brand/20 text-brand',
  },
  {
    user: 'TH',
    name: 'Nguyễn Thị Hồng (Văn thư)',
    action: 'đã cấp số và phát hành',
    target: '28/2026/TB-EPU',
    time: '42 phút trước',
    color: 'bg-ok/20 text-ok',
  },
  {
    user: 'TK',
    name: 'TS. Trần Minh Khoa',
    action: 'đã khởi tạo dự thảo',
    target: 'D-2026-003',
    time: '2 giờ trước',
    color: 'bg-warn/20 text-warn',
  },
  {
    user: 'HL',
    name: 'ThS. Lê Hoàng Long',
    action: 'đã gửi trình ký văn bản',
    target: '42/2026/CV-EPU',
    time: '3 giờ trước',
    color: 'bg-cyan/20 text-cyan',
  },
  {
    user: 'QT',
    name: 'Nguyễn Văn Quản Trị',
    action: 'đã cấu hình Sổ văn bản',
    target: 'SVD-QD-EPU-2026',
    time: '5 giờ trước',
    color: 'bg-bad/20 text-bad',
  },
]

// 9. Dữ liệu Lịch sử thay đổi (5 bản ghi)
const mockChangeHistoryLogs = [
  {
    id: 'CHG-20260918-0001',
    tableName: 'documents',
    objectId: 'D-2026-001',
    action: 'UPDATE',
    changedBy: 'admin',
    changedAt: '2026-09-18T14:30:00Z',
    changedFields: ['status', 'updatedDate'],
    beforeData: { status: 'DRAFT' },
    afterData: { status: 'PENDING_REVIEW' },
  },
  {
    id: 'CHG-20260918-0002',
    tableName: 'documents',
    objectId: 'D-2026-002',
    action: 'PUBLISH',
    changedBy: 'vanthu',
    changedAt: '2026-09-15T14:00:00Z',
    changedFields: ['status', 'publishedAt', 'signedBy'],
    beforeData: { status: 'PENDING_SIGN' },
    afterData: { status: 'PUBLISHED', signedBy: 'GS.TS. Phạm Văn An' },
  },
  {
    id: 'CHG-20260917-0003',
    tableName: 'users',
    objectId: '1005',
    action: 'LOCK',
    changedBy: 'admin',
    changedAt: '2026-09-16T10:00:00Z',
    changedFields: ['userStatusCd'],
    beforeData: { userStatusCd: 'ACTIVE' },
    afterData: { userStatusCd: 'LOCKED' },
  },
  {
    id: 'CHG-20260916-0004',
    tableName: 'document_books',
    objectId: '1001',
    action: 'UPDATE',
    changedBy: 'vanthu',
    changedAt: '2026-09-16T08:00:00Z',
    changedFields: ['currentNumber'],
    beforeData: { currentNumber: 14 },
    afterData: { currentNumber: 15 },
  },
  {
    id: 'CHG-20260915-0005',
    tableName: 'auto_approval_config',
    objectId: 'CFG-01',
    action: 'UPDATE_CONFIG',
    changedBy: 'admin',
    changedAt: '2026-09-15T09:00:00Z',
    changedFields: ['maxWaitHours', 'documentTypes'],
    beforeData: { maxWaitHours: 48 },
    afterData: { maxWaitHours: 24 },
  },
]

// 10. Danh mục Loại văn bản (5 bản ghi)
const catalogDocumentTypes = [
  { code: 'QĐ', name: 'Quyết định', prefix: 'QĐ-EPU', count: 89, status: 'Đang dùng' },
  { code: 'TB', name: 'Thông báo', prefix: 'TB-EPU', count: 124, status: 'Đang dùng' },
  { code: 'CV', name: 'Công văn', prefix: 'CV-EPU', count: 67, status: 'Đang dùng' },
  { code: 'KH', name: 'Kế hoạch', prefix: 'KH-EPU', count: 23, status: 'Đang dùng' },
  { code: 'TT', name: 'Tờ trình', prefix: 'TTr-EPU', count: 18, status: 'Đang dùng' },
]

// 11. Sổ văn bản danh mục (5 bản ghi)
export const catalogRegisters = [
  { id: 1, name: 'Sổ Quyết định cấp Trường 2026', type: 'Quyết định', year: 2026, level: 1, owner: 'Trường Đại học Điện lực', currentNum: 15, maxNum: 500, status: 'Đang dùng' },
  { id: 2, name: 'Sổ Thông báo cấp Trường 2026', type: 'Thông báo', year: 2026, level: 1, owner: 'Trường Đại học Điện lực', currentNum: 28, maxNum: 1000, status: 'Đang dùng' },
  { id: 3, name: 'Sổ Công văn đi 2026', type: 'Công văn', year: 2026, level: 1, owner: 'Trường Đại học Điện lực', currentNum: 102, maxNum: 500, status: 'Đang dùng' },
  { id: 4, name: 'Sổ Thông báo Khoa CNTT 2026', type: 'Thông báo', year: 2026, level: 2, owner: 'Khoa Công nghệ Thông tin', currentNum: 9, maxNum: 200, status: 'Đang dùng' },
  { id: 5, name: 'Sổ Tờ trình Phòng HCTH 2026', type: 'Tờ trình', year: 2026, level: 2, owner: 'Phòng Hành chính - Tổng hợp', currentNum: 14, maxNum: 300, status: 'Đang dùng' },
]

// 12. Quản lý Tệp Lưu trữ File Storage (Bản ghi phong phú)
let fileStorageList: Record<string, unknown>[] = [
  { id: 'FILE-001', originalFileName: 'Quy-che-NCKH-2026.pdf', contentType: 'application/pdf', sizeBytes: 2450000, provider: 'filesystem', storagePath: '/uploads/files/2026/09/Quy-che-NCKH-2026.pdf', uploadDate: '2026-09-18T08:30:00Z', uploadedBy: 'TS. Nguyễn Văn Hùng', metadata: { category: 'Quy chế', dept: 'QLKH', provider: 'filesystem' } },
  { id: 'FILE-002', originalFileName: 'Phu-luc-bieu-mau.docx', contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', sizeBytes: 520000, provider: 'telegram', storagePath: 'telegram://msg/987123/file_12.docx', uploadDate: '2026-09-18T08:32:00Z', uploadedBy: 'TS. Nguyễn Văn Hùng', metadata: { category: 'Biểu mẫu', provider: 'telegram' } },
  { id: 'FILE-003', originalFileName: 'Thong-bao-khai-giang.pdf', contentType: 'application/pdf', sizeBytes: 1180000, provider: 'filesystem', storagePath: '/uploads/files/2026/09/Thong-bao-khai-giang.pdf', uploadDate: '2026-09-15T09:00:00Z', uploadedBy: 'Nguyễn Thị Hồng', metadata: { category: 'Thông báo', provider: 'filesystem' } },
  { id: 'FILE-004', originalFileName: 'Du-toan-chi-tiet.xlsx', contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', sizeBytes: 890000, provider: 'telegram', storagePath: 'telegram://msg/987124/file_13.xlsx', uploadDate: '2026-09-17T10:15:00Z', uploadedBy: 'TS. Trần Minh Khoa', metadata: { category: 'Tài chính', provider: 'telegram' } },
  { id: 'FILE-005', originalFileName: 'Minh-chung-kiem-dinh.zip', contentType: 'application/zip', sizeBytes: 15400000, provider: 'filesystem', storagePath: '/uploads/files/2026/09/Minh-chung-kiem-dinh.zip', uploadDate: '2026-09-19T01:00:00Z', uploadedBy: 'Lê Hoàng Nam', metadata: { category: 'Kiểm định', provider: 'filesystem' } },
]

const uploadedFileBlobs = new Map<string, Blob | string>()

export const handlers = [
  // Auth APIs
  http.post('/api/v1/auth/login', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as { username?: string; password?: string }
    const expectedPassword = body.username ? mockCredentials.get(body.username) : undefined
    if (expectedPassword && body.password === expectedPassword) {
      activeMockUser = mockUsers[body.username!] || {
        ...user,
        username: body.username!,
        displayName: body.username === 'user' ? 'Người dùng mẫu' : body.username!,
      }
      return response({ ...session, user: activeMockUser }, 'Đăng nhập thành công')
    }
    return HttpResponse.json(
      {
        code: 'INVALID_CREDENTIALS',
        success: false,
        message: 'Tên đăng nhập hoặc mật khẩu không chính xác',
        errorCode: 'INVALID_CREDENTIALS',
        timestamp: new Date().toISOString(),
      },
      { status: 401 },
    )
  }),
  http.post('/api/v1/auth/register', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as { username?: string; email?: string; password?: string }
    if (!body.username || !body.email || !body.password) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Thiếu thông tin đăng ký.')
    }
    mockCredentials.set(body.username, body.password)
    activeMockUser = {
      ...user,
      username: body.username,
      displayName: body.username,
      email: body.email,
      profileCompleted: false,
    }
    return response({ ...session, user: activeMockUser }, 'Mock registration successful')
  }),
  http.post('/api/v1/auth/refresh', () => response(session, 'Mock token refreshed')),
  http.post('/api/v1/auth/logout', () => response(null, 'Mock logout successful')),
  http.get('/api/v1/auth/me', () => response(activeMockUser)),
  http.put('/api/v1/profile/me', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
    if (!body.fullName) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Họ và tên là bắt buộc.')
    }
    activeMockUser = {
      ...activeMockUser,
      ...body,
      displayName: (body.fullName as string) || activeMockUser.displayName,
      fullName: (body.fullName as string) || activeMockUser.fullName,
      profileCompleted: true,
    }
    const rotatedSession = {
      accessToken: 'mock-access-token-rotated-completed-' + Date.now(),
      expiresIn: 3600,
      profile: activeMockUser,
    }
    return response(rotatedSession, 'Hoàn thiện hồ sơ cán bộ thành công')
  }),
  http.post('/api/v1/auth/forgot-password', () => response('Mock reset email queued')),
  http.post('/api/v1/auth/reset-password', () => response('Mock password reset successful')),

  // Dashboard APIs
  http.get('/api/v1/dashboard/summary', () => {
    const published = documents.filter((d) => d.status === 'PUBLISHED').length
    const pendingReview = documents.filter((d) => d.status === 'PENDING_REVIEW').length
    const pendingSign = documents.filter((d) => d.status === 'PENDING_SIGN').length
    const pendingPublish = documents.filter((d) => d.status === 'INITIAL_SIGNED' || d.status === 'ISSUED').length
    const drafts = documentDrafts.length
    return response({
      published,
      pendingReview,
      pendingSign,
      pendingPublish,
      drafts,
      needsRevision: documents.filter((d) => d.status === 'NEEDS_REVISION' || d.status === 'DRAFT').length,
      overdue: 0,
    })
  }),
  http.get('/api/v1/dashboard/recent-documents', () => response(documents)),
  http.get('/api/v1/dashboard/activity', () => response(mockActivities)),

  // Document APIs
  http.get('/api/v1/documents', ({ request }) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status') || url.searchParams.get('statusCd')
    if (status) {
      return response(page(documents.filter(d => String(d.status).toUpperCase() === status.toUpperCase())))
    }
    return response(page(documents))
  }),
  http.get('/api/v1/documents/drafts', () => response(page(documentDrafts))),
  http.get('/api/v1/documents/:id/versions/compare', () =>
    response({
      fromVersionNumber: 1,
      toVersionNumber: 2,
      titleChanged: false,
      oldTitle: documentDrafts[0]?.title || '',
      newTitle: documentDrafts[0]?.title || '',
      summaryChanged: true,
      oldSummary: documentDrafts[0]?.summary || '',
      newSummary: (documentDrafts[0]?.summary || '') + ' (Đã cập nhật)',
      contentChanged: true,
      oldContent: documentDrafts[0]?.content || '',
      newContent: (documentDrafts[0]?.content || '') + ' (Đã tiếp thu ý kiến chỉnh sửa của BGH)',
    }),
  ),
  http.get('/api/v1/documents/:id/versions', () => response(documentVersions)),
  http.get('/api/v1/documents/:id/eligible-approvers', () =>
    response([
      { userId: 1003, username: 'hieutruong', fullName: 'GS.TS. Phạm Văn An', email: 'hieutruong@epu.edu.vn', positionCd: 'HT', positionName: 'Hiệu trưởng', orgNodeId: 1, orgNodeName: 'Ban Giám hiệu' },
      { userId: 1001, username: 'admin', fullName: 'Nguyễn Văn Quản Trị', email: 'admin@epu.edu.vn', positionCd: 'ADMIN', positionName: 'Quản trị hệ thống', orgNodeId: 3, orgNodeName: 'Phòng HCTH' },
      { userId: 1004, username: 'truongkhoacntt', fullName: 'TS. Trần Minh Khoa', email: 'khoacntt@epu.edu.vn', positionCd: 'TK', positionName: 'Trưởng khoa CNTT', orgNodeId: 5, orgNodeName: 'Khoa CNTT' },
      { userId: 1002, username: 'cb.thamdinh', fullName: 'Trần Thị Thẩm Định', email: 'cb.thamdinh@epu.edu.vn', positionCd: 'TP', positionName: 'Trưởng phòng Đào tạo', orgNodeId: 2, orgNodeName: 'Phòng Đào tạo' },
    ]),
  ),
  http.get('/api/v1/documents/:id/submission-options', () =>
    response({
      selectionMode: 'SELECT',
      routes: [
        {
          route: 'REVIEW',
          nextStatus: 'IN_REVIEW',
          approvers: [
            { userId: 1004, username: 'truongkhoacntt', fullName: 'TS. Trần Minh Khoa', email: 'khoacntt@epu.edu.vn', positionCd: 'TK', positionName: 'Trưởng khoa CNTT', orgNodeId: 5, orgNodeName: 'Khoa CNTT' },
            { userId: 1002, username: 'cb.thamdinh', fullName: 'Trần Thị Thẩm Định', email: 'cb.thamdinh@epu.edu.vn', positionCd: 'TP', positionName: 'Trưởng phòng Đào tạo', orgNodeId: 2, orgNodeName: 'Phòng Đào tạo' },
          ],
        },
        {
          route: 'LEADER_APPROVAL',
          nextStatus: 'PENDING_APPROVAL',
          approvers: [
            { userId: 1003, username: 'hieutruong', fullName: 'GS.TS. Phạm Văn An', email: 'hieutruong@epu.edu.vn', positionCd: 'HT', positionName: 'Hiệu trưởng', orgNodeId: 1, orgNodeName: 'Ban Giám hiệu' },
          ],
        },
        {
          route: 'CLERK_QUEUE',
          nextStatus: 'APPROVED',
          approvers: [],
        },
      ],
    }),
  ),
  http.get('/api/v1/documents/:id/workflow-logs', () => response(page(mockAuditLogs))),
  http.get('/api/v1/documents/:id/timeline', () => response([
    { step: 1, actionName: 'Soạn thảo dự thảo', actorName: 'TS. Nguyễn Văn Hùng', timestamp: '2026-09-18T08:30:00Z', status: 'COMPLETED' },
    { step: 2, actionName: 'Trình duyệt cấp Phòng', actorName: 'Nguyễn Thị Hồng', timestamp: '2026-09-18T10:00:00Z', status: 'COMPLETED' },
    { step: 3, actionName: 'Ban Giám hiệu phê duyệt', actorName: 'GS.TS. Phạm Văn An', timestamp: '2026-09-18T14:30:00Z', status: 'IN_PROGRESS' },
  ])),
  http.get('/api/v1/documents/pending-review', () =>
    response(page(documents.filter((d) => ['SUBMITTED', 'IN_REVIEW', 'LEADER_REVIEW', 'PENDING_REVIEW', 'PENDING_APPROVAL', 'WAITING_APPROVAL'].includes(String(d.status))))),
  ),
  http.get('/api/v1/documents/pending-sign', () =>
    response(page(documents.filter((d) => ['APPROVED', 'PENDING_SIGN', 'INITIAL_SIGNED'].includes(String(d.status))))),
  ),
  http.get('/api/v1/documents/pending-publish', () =>
    response(page(documents.filter((d) => ['INITIAL_SIGNED', 'ISSUED'].includes(String(d.status))))),
  ),
  http.get('/api/v1/documents/published', () => response(documents.filter(d => d.status === 'PUBLISHED'))),
  http.get('/api/v1/documents/:id/verify-integrity', ({ params }) =>
    HttpResponse.json({
      valid: true,
      documentId: Number(params.id) || 1,
      officialNumber: documents[0]?.ref || '01/2026/QĐ-EPU',
      hashStored: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      hashComputed: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      verifiedAt: new Date().toISOString(),
    }),
  ),
  http.get('/api/v1/documents/:id/signatures/verify', ({ params }) =>
    response({
      documentId: Number(params.id) || 1,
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
    }),
  ),
  http.get('/api/v1/documents/:id/download', () => new HttpResponse('mock document content', {
    headers: { 'Content-Type': 'application/pdf' },
  })),
  http.get('/api/v1/documents/:id/attachments/:attachmentId/download', () => new HttpResponse('mock attachment file content', {
    headers: { 'Content-Type': 'application/octet-stream' },
  })),
  http.get('/api/v1/documents/:id/details', ({ params }) => {
    const found = documentDrafts.find(d => String(d.id) === String(params.id)) ||
      documents.find(d => String(d.id) === String(params.id)) ||
      documentDrafts[0]
    return response(found)
  }),
  http.get('/api/v1/documents/:id', ({ params }) =>
    response(documents.find((item) => String(item.id) === String(params.id)) ?? documentDrafts.find((d) => String(d.id) === String(params.id)) ?? documents[0]),
  ),
  http.post('/api/v1/documents', async ({ request }) => response(await request.json())),
  http.post('/api/v1/documents/drafts', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    const newId = Date.now()
    const newDraft = {
      ...(documentDrafts[0] || {}),
      ...body,
      id: newId,
      draftCode: `DT-${newId}`,
      status: 'DRAFT',
      statusDescription: 'Bản nháp',
      currentVersion: 1,
      creatorUserId: user.id,
      creatorUsername: user.username,
      creatorFullName: user.displayName,
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    }
    documentDrafts.unshift(newDraft)
    documents.unshift({
      ...newDraft,
      statusCd: 'DRAFT',
      ref: `DT-${newId}`,
      docCode: `DT-${newId}`,
    })
    return response(newDraft)
  }),
  http.put('/api/v1/documents/:id', async ({ request, params }) => {
    const body = await request.json() as Record<string, unknown>
    const idStr = String(params.id)
    const idxDraft = documentDrafts.findIndex(d => String(d.id) === idStr)
    if (idxDraft !== -1) {
      documentDrafts[idxDraft] = { ...documentDrafts[idxDraft], ...body, updatedDate: new Date().toISOString() }
    }
    const idxDoc = documents.findIndex(d => String(d.id) === idStr)
    if (idxDoc !== -1) {
      documents[idxDoc] = { ...documents[idxDoc], ...body, updatedDate: new Date().toISOString() }
    }
    return response(idxDraft !== -1 ? documentDrafts[idxDraft] : body)
  }),
  http.delete('/api/v1/documents/:id', ({ params }) => {
    const idStr = String(params.id)
    documentDrafts = documentDrafts.filter(d => String(d.id) !== idStr)
    documents = documents.filter(d => String(d.id) !== idStr)
    return response('Xóa văn bản thành công')
  }),
  http.delete('/api/v1/documents/drafts/:id', ({ params }) => {
    const idStr = String(params.id)
    documentDrafts = documentDrafts.filter(d => String(d.id) !== idStr)
    documents = documents.filter(d => String(d.id) !== idStr)
    return response('Xóa văn bản thành công')
  }),
  http.delete('/api/v1/documents/:id/attachments/:attachmentId', () => response(null)),
  http.post('/api/v1/documents/:id/versions/:versionNumber/restore', () => response(documentDrafts[0])),
  http.post('/api/v1/documents/:id/submit-approval', ({ params }) => {
    const idStr = String(params.id)
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'SUBMITTED'
      draft.statusDescription = 'Đã gửi duyệt'
    }
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'SUBMITTED'
      doc.statusCd = 'SUBMITTED'
    }
    return response({ ...(draft || doc || documentDrafts[0]), status: 'SUBMITTED' })
  }),
  http.post('/api/v1/documents/:id/recall-approval', ({ params }) => {
    const idStr = String(params.id)
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'DRAFT'
      draft.statusDescription = 'Bản nháp'
    }
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'NEEDS_REVISION'
      doc.statusCd = 'NEEDS_REVISION'
    }
    return response(draft || doc || documentDrafts[0])
  }),
  http.post('/api/v1/documents/:id/attachments', () => response({
    id: 4001,
    documentId: documentDrafts[0]?.id || 1,
    documentVersionId: documentVersions[0]?.id || 1,
    originalFileName: 'File-dinh-kem-bo-sung.pdf',
    fileExtension: 'pdf',
    mimeType: 'application/pdf',
    fileSizeBytes: 2048500,
    sha256Checksum: 'mock-checksum-sha256',
    uploadedByUserId: user.id,
    uploadedByUsername: user.username,
    createdDate: new Date().toISOString(),
    isMainDocument: false,
  })),
  http.post('/api/v1/documents/:id/workflow/sign-and-publish', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'PUBLISHED'
      doc.statusCd = 'PUBLISHED'
      doc.publishedAt = new Date().toISOString()
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'PUBLISHED'
      draft.statusCd = 'PUBLISHED'
    }
    return response({ success: true, message: 'Ký và phát hành văn bản thành công' })
  }),
  http.post('/api/v1/documents/:id/workflow/request-revision', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'DRAFT'
      doc.statusCd = 'DRAFT'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'NEEDS_REVISION'
      draft.statusCd = 'NEEDS_REVISION'
    }
    return response({ success: true, message: 'Yêu cầu hiệu chỉnh văn bản' })
  }),
  http.post('/api/v1/documents/:id/workflow/reject', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'REJECTED'
      doc.statusCd = 'REJECTED'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'REJECTED'
      draft.statusCd = 'REJECTED'
    }
    return response({ success: true, message: 'Từ chối văn bản thành công' })
  }),
  http.post('/api/v1/documents/:id/workflow/revoke', async ({ params, request }) => {
    const idStr = String(params.id)
    const body = (await request.json().catch(() => ({}))) as { comment?: string }
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'REVOKED'
      doc.statusCd = 'REVOKED'
      doc.revokeReason = body.comment || 'Thu hồi văn bản'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'REVOKED'
      draft.statusCd = 'REVOKED'
      draft.revokeReason = body.comment || 'Thu hồi văn bản'
    }
    return response({ success: true, message: 'Thu hồi văn bản đã ban hành thành công' })
  }),
  http.post('/api/v1/documents/:id/workflow/initial-sign', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'INITIAL_SIGNED'
      doc.statusCd = 'INITIAL_SIGNED'
      doc.signedBy = 'GS.TS. Phạm Văn An (Hiệu trưởng)'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'INITIAL_SIGNED'
      draft.statusCd = 'INITIAL_SIGNED'
    }
    return response({ success: true, message: 'Ký duyệt văn bản thành công' })
  }),
  http.post('/api/v1/documents/:id/workflow/approve', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'APPROVED'
      doc.statusCd = 'APPROVED'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'APPROVED'
      draft.statusCd = 'APPROVED'
    }
    return response({ success: true, message: 'Phê duyệt văn bản thành công' })
  }),
  http.post('/api/v1/documents/:id/publish', async ({ request, params }) => {
    let body: Record<string, unknown> = {}
    try { body = await request.json() as Record<string, unknown> } catch { /* ignore empty */ }
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'PUBLISHED'
      doc.statusCd = 'PUBLISHED'
      doc.publishedAt = new Date().toISOString()
      if (body.scope && Array.isArray(body.scope)) {
        doc.scope = body.scope.join(', ')
      }
      if (body.register) {
        const book = documentBooks.find(b => b.bookName === body.register || String(b.id) === String(body.registerId)) || documentBooks[0]
        if (!doc.documentNumber || doc.documentNumber === '—') {
          book.currentNumber = (book.currentNumber ?? 0) + 1
          const pattern = book.numberPattern || '{NUM}/2026/QĐ-EPU'
          const docNumber = pattern.includes('{NUM}')
            ? pattern.replace('{NUM}', String(book.currentNumber))
            : `${book.currentNumber}/${book.year || 2026}/${book.bookCode || 'VB'}`
          doc.documentNumber = docNumber
          doc.ref = docNumber
          doc.docCode = docNumber
        }
        doc.bookName = book.bookName
        doc.bookId = book.id
      }
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'PUBLISHED'
      draft.statusCd = 'PUBLISHED'
    }
    return response({ success: true, message: 'Phát hành văn bản thành công', document: doc })
  }),

  // Workflow APIs
  http.get('/api/v1/workflow/pending-review', () =>
    response(page(documents.filter((d) => ['SUBMITTED', 'IN_REVIEW', 'LEADER_REVIEW', 'PENDING_REVIEW', 'PENDING_APPROVAL', 'WAITING_APPROVAL'].includes(String(d.status))))),
  ),
  http.get('/api/v1/workflow/pending-sign', () =>
    response(page(documents.filter((d) => ['APPROVED', 'PENDING_SIGN', 'INITIAL_SIGNED'].includes(String(d.status))))),
  ),
  http.get('/api/v1/workflow/pending-publish', () => response(page(documents.filter(d => d.status === 'INITIAL_SIGNED' || d.status === 'ISSUED')))),
  http.post('/api/v1/workflow/:id/approve', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'APPROVED'
      doc.statusCd = 'APPROVED'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'APPROVED'
      draft.statusCd = 'APPROVED'
    }
    return response({ success: true, message: 'Phê duyệt văn bản thành công' })
  }),
  http.post('/api/v1/workflow/:id/sign', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'INITIAL_SIGNED'
      doc.statusCd = 'INITIAL_SIGNED'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'INITIAL_SIGNED'
      draft.statusCd = 'INITIAL_SIGNED'
    }
    return response({ success: true, message: 'Ký duyệt văn bản thành công' })
  }),
  http.post('/api/v1/workflow/:id/reject', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'REJECTED'
      doc.statusCd = 'REJECTED'
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'REJECTED'
      draft.statusCd = 'REJECTED'
    }
    return response({ success: true, message: 'Từ chối văn bản thành công' })
  }),
  http.post('/api/v1/workflow/:id/publish', ({ params }) => {
    const idStr = String(params.id)
    const doc = documents.find(d => String(d.id) === idStr)
    if (doc) {
      doc.status = 'PUBLISHED'
      doc.statusCd = 'PUBLISHED'
      doc.publishedAt = new Date().toISOString()
    }
    const draft = documentDrafts.find(d => String(d.id) === idStr)
    if (draft) {
      draft.status = 'PUBLISHED'
      draft.statusCd = 'PUBLISHED'
    }
    return response({ success: true, message: 'Phát hành văn bản thành công' })
  }),

  // Catalog & Auto approval APIs
  http.get('/api/v1/catalogs/document-types', () => response(catalogDocumentTypes)),
  http.get('/api/v1/catalogs/registers', () => response(
    documentBooks.map((b) => ({
      id: b.id,
      name: b.bookName,
      type: b.bookCode || 'Sổ',
      bookCode: b.bookCode,
      numberPattern: b.numberPattern,
      year: b.year || 2026,
      level: b.bookLevel || 1,
      owner: b.orgNodeName || 'Trường Đại học Điện lực',
      currentNum: b.currentNumber || 0,
      maxNum: 1000,
      status: b.isClosed ? 'Đã đóng' : 'Đang dùng',
    }))
  )),
  http.get('/api/v1/catalogs/units', () => response(orgNodesList)),
  http.get('/api/v1/auto-approval/config', () => response({ enabled: true, documentTypes: ['QUYET_DINH', 'THONG_BAO', 'CONG_VAN'], maxWaitHours: 24 })),
  http.get('/api/v1/auto-approval/queue', () => response([
    {
      id: 'D-2026-0088',
      ref: '01/2026/QĐ-EPU',
      title: 'Quyết định ban hành Quy chế Quản lý Khoa học & Công nghệ',
      type: 'Quyết định',
      documentTypeCd: 'QUYET_DINH',
      author: 'TS. Nguyễn Văn Hùng',
      unit: 'Phòng Quản lý Khoa học',
      sentAt: '2026-09-18T08:30:00Z',
      maxWaitMinutes: 1440,
    },
    {
      id: 'D-2026-0089',
      ref: '15/2026/TB-EPU',
      title: 'Thông báo tổ chức Lễ Khai giảng và Trao bằng Tốt nghiệp',
      type: 'Thông báo',
      documentTypeCd: 'THONG_BAO',
      author: 'Nguyễn Thị Hồng',
      unit: 'Phòng Hành chính - Tổng hợp',
      sentAt: '2026-09-18T10:00:00Z',
      maxWaitMinutes: 1440,
    },
    {
      id: 'D-2026-0090',
      ref: '08/2026/TTr-CNTT',
      title: 'Tờ trình phê duyệt kinh phí nâng cấp Phòng Thí nghiệm',
      type: 'Tờ trình',
      documentTypeCd: 'TO_TRINH',
      author: 'TS. Trần Minh Khoa',
      unit: 'Khoa Công nghệ Thông tin',
      sentAt: '2026-09-18T11:15:00Z',
      maxWaitMinutes: 1440,
    },
    {
      id: 'D-2026-0091',
      ref: '22/2026/KH-EPU',
      title: 'Kế hoạch công tác Kiểm định chất lượng giáo dục đại học',
      type: 'Kế hoạch',
      documentTypeCd: 'KE_HOACH',
      author: 'Lê Hoàng Nam',
      unit: 'Phòng Đảm bảo Chất lượng',
      sentAt: '2026-09-19T01:00:00Z',
      maxWaitMinutes: 1440,
    },
    {
      id: 'D-2026-0092',
      ref: '102/2026/CV-EPU',
      title: 'Công văn gửi Bộ GD&ĐT về việc đăng ký chỉ tiêu tuyển sinh',
      type: 'Công văn',
      documentTypeCd: 'CONG_VAN',
      author: 'Phạm Thị Thảo',
      unit: 'Phòng Đào tạo',
      sentAt: '2026-09-19T02:00:00Z',
      maxWaitMinutes: 1440,
    },
  ])),
  http.get('/api/v1/auto-approval/history', () => response([
    {
      id: 'LOG-AUTO-001',
      docId: 'D-2026-0070',
      title: 'Thông báo nghỉ lễ Quốc khánh 2/9 năm 2026',
      type: 'Thông báo',
      author: 'Nguyễn Thị Hồng',
      unit: 'Phòng Hành chính - Tổng hợp',
      approvedAt: '2026-09-02T10:00:00Z',
      result: 'Tự động duyệt thành công',
    },
    {
      id: 'LOG-AUTO-002',
      docId: 'D-2026-0065',
      title: 'Quyết định công nhận kết quả thi Olympic Tiếng Anh',
      type: 'Quyết định',
      author: 'Đỗ Thu Trang',
      unit: 'Phòng Công tác Sinh viên',
      approvedAt: '2026-08-28T14:30:00Z',
      result: 'Tự động duyệt thành công',
    },
    {
      id: 'LOG-AUTO-003',
      docId: 'D-2026-0052',
      title: 'Công văn phối hợp tổ chức Hội thảo Năng lượng tái tạo',
      type: 'Công văn',
      author: 'TS. Trần Minh Khoa',
      unit: 'Khoa Điện lực',
      approvedAt: '2026-08-15T09:15:00Z',
      result: 'Tự động duyệt thành công',
    },
    {
      id: 'LOG-AUTO-004',
      docId: 'D-2026-0041',
      title: 'Kế hoạch phân công giảng dạy Học kỳ 1 năm học 2026-2027',
      type: 'Kế hoạch',
      author: 'Phạm Thị Thảo',
      unit: 'Phòng Đào tạo',
      approvedAt: '2026-08-01T16:00:00Z',
      result: 'Tự động duyệt thành công',
    },
    {
      id: 'LOG-AUTO-005',
      docId: 'D-2026-0033',
      title: 'Thông báo lịch thu học phí Kỳ 1 cho Sinh viên Khóa K18',
      type: 'Thông báo',
      author: 'Lê Hoàng Nam',
      unit: 'Phòng Kế hoạch - Tài chính',
      approvedAt: '2026-07-20T11:00:00Z',
      result: 'Tự động duyệt thành công',
    },
  ])),
  http.put('/api/v1/auto-approval/config', async ({ request }) => response(await request.json())),

  // Notifications APIs
  http.get('/api/v1/notifications', () => response(notifications)),
  http.post('/api/v1/notifications/:id/read', () => response(null)),
  http.post('/api/v1/notifications/mark-all-read', () => response(null)),

  // Audit Logs APIs
  http.get('/api/v1/audit-logs', ({ request }) => {
    const url = new URL(request.url)
    const username = url.searchParams.get('username')?.toLowerCase()
    const requestUri = url.searchParams.get('requestUri')?.toLowerCase()
    const methodName = url.searchParams.get('methodName')?.toLowerCase()
    const httpMethod = url.searchParams.get('httpMethod')?.toLowerCase()
    const clientIp = url.searchParams.get('clientIp')?.toLowerCase()
    const createdFrom = url.searchParams.get('createdFrom')
    const createdTo = url.searchParams.get('createdTo')

    let filtered = [...mockAuditLogs]
    if (username) {
      filtered = filtered.filter((l) => String(l.username || '').toLowerCase().includes(username))
    }
    if (requestUri) {
      filtered = filtered.filter((l) => String(l.requestUri || '').toLowerCase().includes(requestUri))
    }
    if (methodName) {
      filtered = filtered.filter((l) => String(l.methodName || '').toLowerCase().includes(methodName))
    }
    if (httpMethod) {
      filtered = filtered.filter((l) => {
        const m = String(l.methodName || '').toUpperCase()
        if (httpMethod === 'get') return m.includes('GET') || m.includes('FIND') || m.includes('LIST')
        if (httpMethod === 'post') return m.includes('POST') || m.includes('CREATE') || m.includes('APPROVE') || m.includes('PUBLISH') || m.includes('SIGN')
        if (httpMethod === 'put') return m.includes('PUT') || m.includes('UPDATE') || m.includes('LOCK')
        if (httpMethod === 'delete') return m.includes('DELETE') || m.includes('REMOVE')
        return false
      })
    }
    if (clientIp) {
      filtered = filtered.filter((l) => String(l.clientIp || '').toLowerCase().includes(clientIp))
    }
    if (createdFrom) {
      const fromTime = new Date(createdFrom).getTime()
      if (!isNaN(fromTime)) {
        filtered = filtered.filter((l) => new Date(l.createdDate).getTime() >= fromTime)
      }
    }
    if (createdTo) {
      const toTime = new Date(createdTo).getTime()
      if (!isNaN(toTime)) {
        filtered = filtered.filter((l) => new Date(l.createdDate).getTime() <= toTime)
      }
    }
    return response(page(filtered))
  }),

  // Admin APIs
  http.get('/api/v1/admin/users', ({ request }) => {
    const url = new URL(request.url)
    const keyword = url.searchParams.get('keyword')?.toLowerCase()
    const role = url.searchParams.get('role')
    const userStatusCd = url.searchParams.get('userStatusCd')
    const deleted = url.searchParams.get('deleted')

    let filtered = [...users]
    if (keyword) {
      filtered = filtered.filter(
        (u) =>
          String(u.username || '').toLowerCase().includes(keyword) ||
          String(u.email || '').toLowerCase().includes(keyword) ||
          String(u.fullName || '').toLowerCase().includes(keyword),
      )
    }
    if (role) {
      filtered = filtered.filter((u) => u.role === role)
    }
    if (userStatusCd) {
      filtered = filtered.filter((u) => u.userStatusCd === userStatusCd)
    }
    if (deleted !== null && deleted !== undefined && deleted !== '') {
      const isDeleted = deleted === 'true'
      filtered = filtered.filter((u) => Boolean(u.deleted) === isDeleted)
    }

    return response({
      totalPages: 1,
      totalElements: filtered.length,
      size: filtered.length,
      content: filtered,
      number: 0,
      numberOfElements: filtered.length,
      first: true,
      last: true,
      empty: filtered.length === 0,
    })
  }),
  http.get('/api/v1/admin/users/:id', ({ params }) =>
    response(users.find((item) => String(item.id) === params.id) ?? users[0]),
  ),
  http.post('/api/v1/admin/users', async ({ request }) => {
    let body: Record<string, unknown> = {}
    try { body = await request.json() as Record<string, unknown> } catch { /* ignore empty */ }
    
    const rawEmail = String(body.email || '').trim()
    const email = rawEmail ? (rawEmail.includes('@') ? rawEmail : `${rawEmail}@epu.edu.vn`) : `user_${Date.now()}@epu.edu.vn`
    const rawUsername = String(body.username || '').trim()
    const username = rawUsername || email.split('@')[0]
    const fullName = String(body.fullName || body.name || username).trim()
    const rawRole = String(body.role || 'USER').toUpperCase()
    const role = ['ADMIN', 'SYSTEM_ADMIN'].includes(rawRole) ? 'ADMIN' : 'USER'

    const existing = users.find((u) => u.username === username)
    if (existing && username === 'admin') {
      return errorResponse(409, 'DUPLICATE_USERNAME', 'Tên đăng nhập "admin" đã tồn tại.')
    }

    const newUser = {
      id: Date.now(),
      username,
      email,
      fullName,
      role,
      userStatusCd: 'ACTIVE',
      mustChangePassword: Boolean(body.mustChangePassword ?? true),
      deleted: false,
      profileCompleted: true,
      createdDate: new Date().toISOString(),
    }
    users.unshift(newUser)
    return response(newUser)
  }),
  http.put('/api/v1/admin/users/:id', async ({ request, params }) => {
    const body = await request.json() as Record<string, unknown>
    const idx = users.findIndex((item) => String(item.id) === String(params.id))
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...body, updatedDate: new Date().toISOString() }
      return response(users[idx])
    }
    return response({ id: Number(params.id), ...body })
  }),
  http.post('/api/v1/admin/users/:id/role', async ({ request }) => {
    if (!requireAdmin(request)) return errorResponse(403, 'FORBIDDEN', 'Bạn không có quyền phân quyền.')
    const body = await request.json() as { role?: string }
    if (!body.role || !['USER', 'ADMIN', 'SYSTEM_ADMIN'].includes(body.role)) return errorResponse(400, 'VALIDATION_ERROR', 'Vai trò không hợp lệ.')
    return response(body)
  }),
  http.post('/api/v1/admin/users/:id/lock', ({ params }) => {
    const target = users.find((u) => String(u.id) === String(params.id))
    if (target) {
      target.userStatusCd = 'LOCKED'
      target.updatedDate = new Date().toISOString()
      return response('Khóa tài khoản thành công')
    }
    return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy người dùng.')
  }),
  http.post('/api/v1/admin/users/:id/unlock', ({ params }) => {
    const target = users.find((u) => String(u.id) === String(params.id))
    if (target) {
      target.userStatusCd = 'ACTIVE'
      target.updatedDate = new Date().toISOString()
      return response('Mở khóa tài khoản thành công')
    }
    return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy người dùng.')
  }),
  http.post('/api/v1/admin/users/:id/ban', ({ params }) => {
    const target = users.find((u) => String(u.id) === String(params.id))
    if (target) {
      target.userStatusCd = 'BANNED'
      target.updatedDate = new Date().toISOString()
      return response('Cấm tài khoản thành công')
    }
    return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy người dùng.')
  }),
  http.post('/api/v1/admin/users/:id/activate', ({ params }) => {
    const target = users.find((u) => String(u.id) === String(params.id))
    if (target) {
      target.userStatusCd = 'ACTIVE'
      target.updatedDate = new Date().toISOString()
      return response('Kích hoạt tài khoản thành công')
    }
    return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy người dùng.')
  }),
  http.delete('/api/v1/admin/users/:id', ({ params }) => {
    const target = users.find((u) => String(u.id) === String(params.id))
    if (target) {
      target.deleted = true
      target.updatedDate = new Date().toISOString()
      return response('Xóa mềm tài khoản thành công')
    }
    return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy người dùng.')
  }),
  http.post('/api/v1/admin/users/:id/restore', ({ params }) => {
    const target = users.find((u) => String(u.id) === String(params.id))
    if (target) {
      target.deleted = false
      target.updatedDate = new Date().toISOString()
      return response('Khôi phục tài khoản thành công')
    }
    return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy người dùng.')
  }),

  // Org nodes APIs
  http.get('/api/v1/org-nodes', () => response(orgNodesList)),
  http.get('/api/v1/org-nodes/roots', () => response(getOrgNodesTree())),
  http.get('/api/v1/org-nodes/:id/children', ({ params }) => {
    const found = orgNodesList.filter(c => String(c.parentId) === String(params.id))
    return response(found)
  }),
  http.get('/api/v1/org-nodes/:id', ({ params }) => response(
    orgNodesList.find((item) => String(item.id) === String(params.id)) ?? orgNodesList[0],
  )),
  http.post('/api/v1/org-nodes', async ({ request }) => {
    let body: Record<string, unknown> = {}
    try { body = await request.json() as Record<string, unknown> } catch { /* ignore empty */ }
    const newNode = {
      id: Date.now(),
      parentId: body.parentId ? Number(body.parentId) : null,
      code: String(body.code || `UNIT_${Date.now()}`),
      nameVn: String(body.nameVn || 'Đơn vị mới'),
      nameEn: body.nameEn ? String(body.nameEn) : '',
      typeCd: String(body.typeCd || 'phong'),
      orgOrder: Number(body.orgOrder ?? orgNodesList.length + 1),
    }
    orgNodesList.push(newNode)
    return response(newNode)
  }),
  http.put('/api/v1/org-nodes/:id', async ({ request, params }) => {
    let body: Record<string, unknown> = {}
    try { body = await request.json() as Record<string, unknown> } catch { /* ignore empty */ }
    const idx = orgNodesList.findIndex((item) => String(item.id) === String(params.id))
    if (idx !== -1) {
      orgNodesList[idx] = {
        ...orgNodesList[idx],
        ...body,
        parentId: body.parentId !== undefined ? (body.parentId ? Number(body.parentId) : null) : orgNodesList[idx].parentId,
      }
      return response(orgNodesList[idx])
    }
    return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy đơn vị.')
  }),
  http.delete('/api/v1/org-nodes/:id', ({ params }) => {
    const targetId = String(params.id)
    const idsToDelete = new Set<string>([targetId])
    let foundMore = true
    while (foundMore) {
      foundMore = false
      orgNodesList.forEach((n) => {
        if (n.parentId && idsToDelete.has(String(n.parentId)) && !idsToDelete.has(String(n.id))) {
          idsToDelete.add(String(n.id))
          foundMore = true
        }
      })
    }
    orgNodesList = orgNodesList.filter((n) => !idsToDelete.has(String(n.id)))
    return response('Xóa đơn vị phòng ban thành công')
  }),

  // Dictionary APIs
  http.get('/api/v1/dictionary-items', () => response(page(dictionaryItems))),
  http.get('/api/v1/dictionary-items/lookup-by-groups', () => response(dictionaryItems)),
  http.get('/api/v1/dictionary-items/:id', ({ params }) => response(
    dictionaryItems.find((item) => String(item.id) === params.id) ?? dictionaryItems[0],
  )),
  http.post('/api/v1/dictionary-items', async ({ request }) => {
    const body = await request.json() as Record<string, unknown>
    const newItem = {
      id: Date.now(),
      ...body,
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
    }
    dictionaryItems.push(newItem as (typeof dictionaryItems)[number])
    return response(newItem)
  }),
  http.put('/api/v1/dictionary-items/:id', async ({ request, params }) => {
    const body = await request.json() as Record<string, unknown>
    const idx = dictionaryItems.findIndex((item) => String(item.id) === String(params.id))
    if (idx !== -1) {
      dictionaryItems[idx] = { ...dictionaryItems[idx], ...body, updatedDate: new Date().toISOString() }
      return response(dictionaryItems[idx])
    }
    return response({ ...dictionaryItems[0], ...body, updatedDate: new Date().toISOString() })
  }),
  http.delete('/api/v1/dictionary-items/:id', ({ params }) => {
    dictionaryItems = dictionaryItems.filter((item) => String(item.id) !== String(params.id))
    return response('Xóa mục từ điển thành công')
  }),
  http.post('/api/v1/dictionary-items/batch-delete', async ({ request }) => {
    const body = await request.json() as { ids?: number[] }
    return response(body.ids?.length ?? 0)
  }),

  // Document books APIs
  http.get('/api/v1/document-books', () => response({
    content: documentBooks,
    page: 1,
    size: documentBooks.length,
    totalElements: documentBooks.length,
    totalPages: 1,
    first: true,
    last: true,
  })),
  http.get('/api/v1/document-books/:id', ({ params }) => response(
    documentBooks.find((item) => String(item.id) === params.id) ?? documentBooks[0],
  )),
  http.post('/api/v1/document-books', async ({ request }) => {
    let body: Record<string, unknown> = {}
    try { body = await request.json() as Record<string, unknown> } catch { /* ignore empty */ }
    const newBook = {
      id: Date.now(),
      ...body,
      bookCode: String(body.bookCode || `SO-${Date.now()}`),
      bookName: String(body.bookName || 'Sổ mới'),
      year: Number(body.year || 2026),
      bookLevel: Number(body.bookLevel || 1),
      currentNumber: 0,
      isClosed: false,
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString(),
      createdBy: user.displayName || user.username || 'admin',
    }
    documentBooks.unshift(newBook as (typeof documentBooks)[number])
    return response(newBook)
  }),
  http.get('/api/v1/document-books/assigned-documents', () => response({
    content: assignedBookDocuments,
    page: 1,
    size: assignedBookDocuments.length,
    totalElements: assignedBookDocuments.length,
    totalPages: 1,
    first: true,
    last: true,
  })),
  http.post('/api/v1/document-books/assign-number', async ({ request }) => {
    const body = (await request.json()) as { bookId?: number | string; effectiveDate?: string; documentId?: number | string }
    const book = documentBooks.find((b) => String(b.id) === String(body.bookId)) ?? documentBooks[0]
    if (book?.isClosed) {
      return errorResponse(400, 'DOCUMENT_BOOK_CLOSED', 'Sổ văn bản đã đóng, không thể cấp số.')
    }
    book.currentNumber = (book.currentNumber ?? 0) + 1
    const pattern = book.numberPattern || '{NUM}/2026/QĐ-EPU'
    const docNumber = pattern.includes('{NUM}')
      ? pattern.replace('{NUM}', String(book.currentNumber))
      : `${book.currentNumber}/${book.year || 2026}/${book.bookCode || 'VB'}`

    const targetDoc = documents.find((d) => String(d.id) === String(body.documentId))
    const targetDraft = documentDrafts.find((d) => String(d.id) === String(body.documentId))
    const docTitle = targetDoc?.title || targetDraft?.title || 'Văn bản hành chính cấp Trường'
    const signer = targetDoc?.signedBy || targetDraft?.creatorFullName || user.displayName || 'GS.TS Nguyễn Văn Nam (Hiệu trưởng)'
    const department = book.orgNodeName || 'Trường Đại học Điện lực'

    const assignedItem = {
      id: body.documentId ? String(body.documentId) : `D-2026-${String(Date.now()).slice(-4)}`,
      documentNumber: docNumber,
      title: docTitle,
      bookId: book.id,
      bookName: book.bookName,
      bookCode: book.bookCode,
      effectiveDate: body.effectiveDate ?? new Date().toISOString().slice(0, 10),
      signer,
      department,
      status: 'Đã cấp số & Sẵn sàng ban hành',
      createdDate: new Date().toISOString(),
    }
    assignedBookDocuments.unshift(assignedItem)

    // Update original document status to ISSUED (Đã cấp số)
    if (targetDoc) {
      targetDoc.status = 'ISSUED'
      targetDoc.statusCd = 'ISSUED'
      targetDoc.ref = docNumber
    }
    if (targetDraft) {
      targetDraft.status = 'ISSUED'
      targetDraft.statusCd = 'ISSUED'
      targetDraft.officialNumber = docNumber
    }

    return response({
      ...assignedItem,
      currentNumber: book.currentNumber,
    })
  }),
  http.put('/api/v1/document-books/:id/reopen', ({ params }) => {
    let idx = documentBooks.findIndex((item) => String(item.id) === String(params.id))
    if (idx === -1) {
      idx = documentBooks.findIndex((_, i) => String(i + 1) === String(params.id))
    }
    if (idx !== -1) {
      documentBooks[idx] = { ...documentBooks[idx], isClosed: false, updatedDate: new Date().toISOString() }
      return response(documentBooks[idx])
    }
    return response({ success: true, message: 'Mở lại sổ văn bản thành công' })
  }),
  http.put('/api/v1/document-books/:id/close', ({ params }) => {
    let idx = documentBooks.findIndex((item) => String(item.id) === String(params.id))
    if (idx === -1) {
      idx = documentBooks.findIndex((_, i) => String(i + 1) === String(params.id))
    }
    if (idx !== -1) {
      documentBooks[idx] = { ...documentBooks[idx], isClosed: true, updatedDate: new Date().toISOString() }
      return response(documentBooks[idx])
    }
    return response({ success: true, message: 'Đóng sổ văn bản thành công' })
  }),
  http.put('/api/v1/document-books/:id', async ({ request, params }) => {
    const body = await request.json() as Record<string, unknown>
    const idx = documentBooks.findIndex((item) => String(item.id) === String(params.id))
    if (idx !== -1) {
      documentBooks[idx] = { ...documentBooks[idx], ...body, updatedDate: new Date().toISOString() }
      return response(documentBooks[idx])
    }
    return response({ ...documentBooks[0], ...body })
  }),
  http.delete('/api/v1/document-books/:id', ({ params }) => {
    documentBooks = documentBooks.filter((item) => String(item.id) !== String(params.id))
    return response(null)
  }),

  // Change History & File Storage APIs
  http.get('/api/v1/change-history-logs', () => response(page(mockChangeHistoryLogs))),
  http.get('/api/v1/file-storage', ({ request }) => {
    const url = new URL(request.url)
    const provider = url.searchParams.get('provider')
    const list = provider && provider !== 'ALL'
      ? fileStorageList.filter(f => {
          const p = (f.provider || (f.metadata as Record<string, unknown>)?.provider || '').toString().toLowerCase()
          return p === provider.toLowerCase()
        })
      : fileStorageList
    return response(page(list))
  }),
  http.get('/api/v1/file-storage/:fileId', ({ params }) => response(
    fileStorageList.find(f => String(f.id) === String(params.fileId)) ?? fileStorageList[0],
  )),
  http.get('/api/v1/file-storage/:fileId/detail', ({ params }) => response(
    fileStorageList.find(f => String(f.id) === String(params.fileId)) ?? fileStorageList[0],
  )),
  http.get('/api/v1/file-storage/:fileId/download', ({ params }) => {
    const found = fileStorageList.find(f => String(f.id) === String(params.fileId))
    const fileName = (found?.originalFileName as string) || (found?.name as string) || 'tep-tin.pdf'
    const contentType = (found?.contentType as string) || (found?.mimeType as string) || 'application/pdf'
    const storedBlob = uploadedFileBlobs.get(fileName) || uploadedFileBlobs.get(String(params.fileId))

    const content = storedBlob || `Nội dung tệp tài liệu: ${fileName}\nĐược tải về từ Kho lưu trữ điện tử E-Office - Trường Đại học Điện lực (EPU).\nThời gian tải: ${new Date().toLocaleString('vi-VN')}`
    
    return new HttpResponse(content, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(fileName)}"`,
      },
    })
  }),
  http.post('/api/v1/file-storage/upload', async ({ request }) => {
    let fileName = `Tai-lieu-${Date.now()}.pdf`
    let contentType = 'application/pdf'
    let sizeBytes = 1048576
    let parsedMetadata: Record<string, unknown> = {}
    let chosenProvider = 'filesystem'

    const url = new URL(request.url)
    const queryProvider = url.searchParams.get('provider')

    try {
      const formData = await request.formData()
      const bodyProvider = formData.get('provider') as string | null
      if (queryProvider || bodyProvider) {
        chosenProvider = (queryProvider || bodyProvider || 'filesystem').trim().toLowerCase()
      }

      const fileEntry = formData.get('file')
      if (fileEntry && typeof fileEntry === 'object' && 'name' in fileEntry) {
        const f = fileEntry as File
        fileName = f.name || fileName
        contentType = f.type || 'application/octet-stream'
        sizeBytes = f.size || sizeBytes
        const arrayBuf = await f.arrayBuffer()
        const blob = new Blob([arrayBuf], { type: contentType })
        uploadedFileBlobs.set(fileName, blob)
      }
      const rawMeta = formData.get('metadata')
      if (typeof rawMeta === 'string') {
        try { parsedMetadata = JSON.parse(rawMeta) } catch { /* ignore parse error */ }
      }
    } catch { /* ignore form data error */ }

    const fileId = `FILE-${String(Date.now()).slice(-6)}`
    const storagePath = chosenProvider === 'telegram'
      ? `telegram://msg/${Date.now().toString().slice(-6)}/${fileName}`
      : `/uploads/files/2026/10/${fileName}`

    const newFile = {
      id: fileId,
      originalFileName: fileName,
      contentType,
      sizeBytes,
      provider: chosenProvider,
      storagePath,
      uploadDate: new Date().toISOString(),
      uploadedBy: user.displayName || user.username || 'Quản trị viên',
      metadata: {
        ...parsedMetadata,
        storagePath,
        provider: chosenProvider,
      },
    }
    uploadedFileBlobs.set(fileId, uploadedFileBlobs.get(fileName) || new Blob([`Tệp ${fileName}`], { type: contentType }))
    fileStorageList.unshift(newFile)
    return response(newFile)
  }),
  http.put('/api/v1/file-storage/:fileId', async ({ request, params }) => {
    const body = (await request.json()) as Record<string, unknown>
    const idx = fileStorageList.findIndex(f => String(f.id) === String(params.fileId))
    if (idx !== -1) {
      fileStorageList[idx] = { ...fileStorageList[idx], ...body, updatedDate: new Date().toISOString() }
      return response(fileStorageList[idx])
    }
    return response({ id: String(params.fileId), ...body })
  }),
  http.delete('/api/v1/file-storage/batch', async ({ request }) => {
    let ids: string[] = []
    try {
      ids = (await request.json()) as string[]
    } catch { /* ignore invalid body */ }
    if (Array.isArray(ids) && ids.length > 0) {
      const idSet = new Set(ids.map(String))
      fileStorageList = fileStorageList.filter(f => !idSet.has(String(f.id)))
    }
    return response(true)
  }),
  http.delete('/api/v1/file-storage/:fileId', ({ params }) => {
    fileStorageList = fileStorageList.filter(f => String(f.id) !== String(params.fileId))
    return response(true)
  }),

  // Fallback Catch-all
  http.all('/api/v1/*', () => {
    return HttpResponse.json(
      {
        success: true,
        data: [],
        content: [],
        items: [],
        totalElements: 0,
        totalPages: 0,
        message: 'Mock fallback endpoint response',
        timestamp: new Date().toISOString(),
      },
      { status: 200 },
    )
  }),
]

