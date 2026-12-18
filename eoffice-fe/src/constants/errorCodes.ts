export const ErrorCode = {
  // 401 & 403 & 423 & 429: Auth & Phiên làm việc
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  PASSWORD_EXPIRED: 'PASSWORD_EXPIRED',
  FORBIDDEN: 'FORBIDDEN',
  PROFILE_INCOMPLETE: 'PROFILE_INCOMPLETE',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  RATE_LIMITED: 'RATE_LIMITED',
  UNAUTHORIZED_WORKFLOW_ACTION: 'UNAUTHORIZED_WORKFLOW_ACTION',

  // 400 & 404 & 409: Văn bản & Sổ văn bản
  DOCUMENT_NOT_FOUND: 'DOCUMENT_NOT_FOUND',
  DOCUMENT_BOOK_NOT_FOUND: 'DOCUMENT_BOOK_NOT_FOUND',
  DOCUMENT_INVALID_STATUS: 'DOCUMENT_INVALID_STATUS',
  INVALID_DOCUMENT_STATUS: 'INVALID_DOCUMENT_STATUS',
  DOCUMENT_INCOMPLETE_DOSSIER: 'DOCUMENT_INCOMPLETE_DOSSIER',
  DOCUMENT_CANNOT_RECALL: 'DOCUMENT_CANNOT_RECALL',
  APPROVER_NOT_ELIGIBLE: 'APPROVER_NOT_ELIGIBLE',
  DOCUMENT_BOOK_CLOSED: 'DOCUMENT_BOOK_CLOSED',
  INVALID_NUMBER_PATTERN: 'INVALID_NUMBER_PATTERN',
  DOCUMENT_BOOK_DUPLICATE: 'DOCUMENT_BOOK_DUPLICATE',
  DOCUMENT_BOOK_CODE_EXISTS: 'DOCUMENT_BOOK_CODE_EXISTS',
  DOCUMENT_NUMBER_ALREADY_EXISTS: 'DOCUMENT_NUMBER_ALREADY_EXISTS',
  DOCUMENT_FILE_MISSING: 'DOCUMENT_FILE_MISSING',
  DOCUMENT_PRIMARY_FILE_MISSING: 'DOCUMENT_PRIMARY_FILE_MISSING',
  DOCUMENT_NOT_READY_FOR_PUBLISH: 'DOCUMENT_NOT_READY_FOR_PUBLISH',
  DOCUMENT_VERSION_NOT_FOUND: 'DOCUMENT_VERSION_NOT_FOUND',
  DOCUMENT_ATTACHMENT_NOT_FOUND: 'DOCUMENT_ATTACHMENT_NOT_FOUND',
  WORKFLOW_TRANSITION_NOT_ALLOWED: 'WORKFLOW_TRANSITION_NOT_ALLOWED',
  INVALID_WORKFLOW_STATE: 'INVALID_WORKFLOW_STATE',

  // 400 & 404 & 409: Bổ nhiệm chức vụ (Position Assignments)
  POSITION_ASSIGNMENT_NOT_FOUND: 'POSITION_ASSIGNMENT_NOT_FOUND',
  POSITION_ASSIGNMENT_ALREADY_DISMISSED: 'POSITION_ASSIGNMENT_ALREADY_DISMISSED',
  POSITION_CD_INVALID: 'POSITION_CD_INVALID',
  POSITION_ASSIGNMENT_OVERLAP: 'POSITION_ASSIGNMENT_OVERLAP',

  // 400 & 409: Quên mật khẩu & Đặt lại mật khẩu
  PASSWORD_RESET_TOKEN_INVALID: 'PASSWORD_RESET_TOKEN_INVALID',
  PASSWORD_RESET_TOKEN_EXPIRED: 'PASSWORD_RESET_TOKEN_EXPIRED',

  // 409: Trùng lặp dữ liệu tài khoản & Tổ chức
  USERNAME_ALREADY_EXISTS: 'USERNAME_ALREADY_EXISTS',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  ORG_NODE_NOT_FOUND: 'ORG_NODE_NOT_FOUND',
  ORG_NODE_CODE_EXISTS: 'ORG_NODE_CODE_EXISTS',
  ORG_NODE_HAS_CHILDREN: 'ORG_NODE_HAS_CHILDREN',
  ORG_NODE_CYCLE: 'ORG_NODE_CYCLE',
  ORG_NODE_TYPE_INVALID: 'ORG_NODE_TYPE_INVALID',
  DICTIONARY_ITEM_ALREADY_EXISTS: 'DICTIONARY_ITEM_ALREADY_EXISTS',

  // 400 & 413: Tệp tin & Lưu trữ
  FILE_SIZE_EXCEEDED: 'FILE_SIZE_EXCEEDED',
  FILE_INVALID_FORMAT: 'FILE_INVALID_FORMAT',
  FILE_UNSAFE: 'FILE_UNSAFE',
  STORAGE_ERROR: 'STORAGE_ERROR',
  FILE_STORAGE_ERROR: 'FILE_STORAGE_ERROR',

  // 500: Chữ ký số PKI & Mật mã & Email
  SIGNATURE_PROCESS_ERROR: 'SIGNATURE_PROCESS_ERROR',
  MAIL_SEND_FAILED: 'MAIL_SEND_FAILED',

  // 409 & 503: Quản trị PKI Root CA & Keystore máy chủ
  PKI_CA_ALREADY_EXISTS: 'PKI_CA_ALREADY_EXISTS',
  PKI_CA_RECOVERY_REQUIRED: 'PKI_CA_RECOVERY_REQUIRED',
  PKI_USER_KEYSTORE_INVALID: 'PKI_USER_KEYSTORE_INVALID',
  PKI_CA_NOT_INITIALIZED: 'PKI_CA_NOT_INITIALIZED',
  PKI_CA_EXPIRED: 'PKI_CA_EXPIRED',
  PKI_STORAGE_ERROR: 'PKI_STORAGE_ERROR',
  // 500: Lỗi hệ thống chung
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
} as const

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  UNAUTHORIZED: 'Chưa xác thực danh tính. Vui lòng đăng nhập lại.',
  INVALID_TOKEN: 'Mã xác thực không hợp lệ hoặc đã hết hạn.',
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  PASSWORD_EXPIRED: 'Mật khẩu đã hết hạn. Vui lòng đổi mật khẩu mới.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  PROFILE_INCOMPLETE: 'Bạn cần hoàn thiện thông tin hồ sơ cá nhân trước khi sử dụng hệ thống.',
  ACCOUNT_DISABLED: 'Tài khoản của bạn đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị tạm khóa do nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau 30 phút.',
  RATE_LIMITED: 'Bạn đã thao tác quá nhanh hoặc quá nhiều lần. Vui lòng đợi trong giây lát.',
  UNAUTHORIZED_WORKFLOW_ACTION: 'Bạn không có quyền thực hiện hành động này trên văn bản.',

  DOCUMENT_NOT_FOUND: 'Không tìm thấy thông tin văn bản hoặc văn bản đã bị xóa.',
  DOCUMENT_BOOK_NOT_FOUND: 'Sổ văn bản không tồn tại trên hệ thống.',
  DOCUMENT_INVALID_STATUS: 'Trạng thái văn bản không hợp lệ cho thao tác này.',
  INVALID_DOCUMENT_STATUS: 'Trạng thái văn bản không hợp lệ cho thao tác này.',
  DOCUMENT_INCOMPLETE_DOSSIER: 'Hồ sơ văn bản chưa đầy đủ. Cần có tệp đính kèm chính (.pdf/.docx) hoặc nội dung tóm tắt.',
  DOCUMENT_CANNOT_RECALL: 'Không thể thu hồi văn bản do người duyệt đã bắt đầu xử lý.',
  APPROVER_NOT_ELIGIBLE: 'Người được chọn không có thẩm quyền phê duyệt văn bản này.',
  DOCUMENT_BOOK_CLOSED: 'Sổ văn bản đã đóng, không thể cấp số mới.',
  INVALID_NUMBER_PATTERN: 'Định dạng mẫu số văn bản không hợp lệ. Mẫu phải có dạng {NUM}/[MÃ_LOẠI]-[MÃ_ĐƠN_VỊ].',
  DOCUMENT_BOOK_DUPLICATE: 'Đã tồn tại sổ văn bản cho năm, đơn vị và loại văn bản này.',
  DOCUMENT_BOOK_CODE_EXISTS: 'Mã sổ văn bản đã tồn tại trong hệ thống.',
  DOCUMENT_NUMBER_ALREADY_EXISTS: 'Số hiệu văn bản đã tồn tại trong hệ thống.',
  DOCUMENT_FILE_MISSING: 'Văn bản chưa có tệp đính kèm để ký.',
  DOCUMENT_PRIMARY_FILE_MISSING: 'Văn bản chưa có tệp đính kèm chính dạng PDF để thực hiện ký số.',
  DOCUMENT_NOT_READY_FOR_PUBLISH: 'Văn bản chưa đủ điều kiện để ký phát hành chính thức.',
  DOCUMENT_VERSION_NOT_FOUND: 'Phiên bản văn bản không tồn tại.',
  DOCUMENT_ATTACHMENT_NOT_FOUND: 'Tệp đính kèm không tồn tại hoặc đã bị gỡ bỏ.',
  WORKFLOW_TRANSITION_NOT_ALLOWED: 'Hành động luồng duyệt không được phép với trạng thái hiện tại.',
  INVALID_WORKFLOW_STATE: 'Trạng thái văn bản không hợp lệ trong luồng duyệt.',

  POSITION_ASSIGNMENT_NOT_FOUND: 'Không tìm thấy quyết định bổ nhiệm chức vụ.',
  POSITION_ASSIGNMENT_ALREADY_DISMISSED: 'Quyết định bổ nhiệm này đã được miễn nhiệm trước đó.',
  POSITION_CD_INVALID: 'Mã chức vụ không hợp lệ. Chỉ chấp nhận các mã: HT, PHT, TK, PK, TP, PP, CV, GV, VT.',
  POSITION_ASSIGNMENT_OVERLAP: 'Khoảng thời gian bổ nhiệm bị trùng lắp với quyết định hiện có của nhân sự.',

  PASSWORD_RESET_TOKEN_INVALID: 'Đường dẫn đặt lại mật khẩu không hợp lệ. Vui lòng yêu cầu lại.',
  PASSWORD_RESET_TOKEN_EXPIRED: 'Đường dẫn đặt lại mật khẩu đã hết hạn (quá 15 phút). Vui lòng gửi lại yêu cầu.',

  USERNAME_ALREADY_EXISTS: 'Tên đăng nhập đã tồn tại trong hệ thống.',
  EMAIL_ALREADY_EXISTS: 'Địa chỉ email đã được sử dụng.',
  ORG_NODE_NOT_FOUND: 'Không tìm thấy đơn vị tổ chức tương ứng.',
  ORG_NODE_CODE_EXISTS: 'Mã đơn vị/phòng ban đã tồn tại.',
  ORG_NODE_HAS_CHILDREN: 'Đơn vị vẫn còn các phòng ban/bộ môn trực thuộc, không thể xóa.',
  ORG_NODE_CYCLE: 'Không thể chuyển đơn vị vào chính nó hoặc vào đơn vị con (gây vòng lặp cây tổ chức).',
  ORG_NODE_TYPE_INVALID: 'Loại đơn vị không hợp lệ.',
  DICTIONARY_ITEM_ALREADY_EXISTS: 'Mục từ điển này đã tồn tại trong nhóm.',

  FILE_SIZE_EXCEEDED: 'Dung lượng tệp vượt quá giới hạn cho phép (tối đa 25MB).',
  FILE_INVALID_FORMAT: 'Định dạng tệp không được hỗ trợ. Hệ thống chỉ chấp nhận tệp DOCX hoặc PDF.',
  FILE_UNSAFE: 'Tệp tin không an toàn hoặc chứa nội dung độc hại.',
  STORAGE_ERROR: 'Lỗi trong quá trình lưu trữ tệp tin máy chủ.',
  FILE_STORAGE_ERROR: 'Lỗi trong quá trình đọc/ghi tệp tin.',

  SIGNATURE_PROCESS_ERROR: 'Lỗi trong quá trình xử lý ký số hoặc ký nháy PDF. Vui lòng kiểm tra lại cấu hình Keystore.',
  MAIL_SEND_FAILED: 'Không thể gửi email thông báo từ máy chủ.',

  PKI_CA_ALREADY_EXISTS: 'Root CA đã tồn tại trên máy chủ, không được phép tạo lại hoặc ghi đè.',
  PKI_CA_RECOVERY_REQUIRED: 'Dữ liệu PKI không đồng bộ hoặc lỗi tệp, cần khôi phục bộ khóa hiện có.',
  PKI_USER_KEYSTORE_INVALID: 'Keystore chứng thư của người dùng không hợp lệ, cần kiểm tra lại.',
  PKI_CA_NOT_INITIALIZED: 'Root CA chưa được khởi tạo trên máy chủ. Quản trị viên cần khởi tạo trước.',
  PKI_CA_EXPIRED: 'Chứng thư Root CA trên máy chủ đã hết hạn, cần gia hạn chứng thư.',
  PKI_STORAGE_ERROR: 'Không thể truy cập bộ lưu trữ khóa PKI trên máy chủ.',
  INTERNAL_SERVER_ERROR: 'Lỗi hệ thống máy chủ (500). Vui lòng thử lại hoặc liên hệ quản trị viên.',
}

export function getErrorMessage(errorCode?: unknown, defaultMsg?: string): string {
  if (typeof errorCode === 'string') {
    const code = errorCode.trim().toUpperCase() as ErrorCode
    if (ERROR_MESSAGES[code]) {
      return ERROR_MESSAGES[code]
    }
  }
  return defaultMsg || 'Đã xảy ra lỗi trong quá trình xử lý. Vui lòng thử lại.'
}

export default ErrorCode
