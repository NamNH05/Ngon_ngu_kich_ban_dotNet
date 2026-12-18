using System.Net;

namespace EOffice.Api.Common;

public sealed record ErrorCodeInfo(string Code, string DefaultMessage, HttpStatusCode Status);

public static class ErrorCodes
{
    public static readonly ErrorCodeInfo InternalServerError = new("INTERNAL_SERVER_ERROR", "Lỗi hệ thống", HttpStatusCode.InternalServerError);
    public static readonly ErrorCodeInfo BadRequest = new("BAD_REQUEST", "Dữ liệu không hợp lệ", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo Unauthorized = new("UNAUTHORIZED", "Chưa xác thực", HttpStatusCode.Unauthorized);
    public static readonly ErrorCodeInfo Forbidden = new("FORBIDDEN", "Không có quyền truy cập", HttpStatusCode.Forbidden);
    public static readonly ErrorCodeInfo NotFound = new("NOT_FOUND", "Không tìm thấy dữ liệu", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo ValidationError = new("VALIDATION_ERROR", "Lỗi validate dữ liệu", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo BusinessError = new("BUSINESS_ERROR", "Lỗi nghiệp vụ", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo InvalidCredentials = new("INVALID_CREDENTIALS", "Tên đăng nhập hoặc mật khẩu không đúng", HttpStatusCode.Unauthorized);
    public static readonly ErrorCodeInfo AccountLocked = new("ACCOUNT_LOCKED", "Tài khoản đã bị khóa", HttpStatusCode.Locked);
    public static readonly ErrorCodeInfo AccountDisabled = new("ACCOUNT_DISABLED", "Tài khoản đã bị vô hiệu hóa", HttpStatusCode.Forbidden);
    public static readonly ErrorCodeInfo InvalidToken = new("INVALID_TOKEN", "Token không hợp lệ hoặc đã hết hạn", HttpStatusCode.Unauthorized);
    public static readonly ErrorCodeInfo SessionExpired = new("SESSION_EXPIRED", "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại", HttpStatusCode.Unauthorized);
    public static readonly ErrorCodeInfo ProfileIncomplete = new("PROFILE_INCOMPLETE", "Bạn cần hoàn thiện profile trước", HttpStatusCode.Forbidden);
    public static readonly ErrorCodeInfo PasswordResetTokenInvalid = new("PASSWORD_RESET_TOKEN_INVALID", "Link đặt lại mật khẩu không hợp lệ", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo PasswordResetTokenExpired = new("PASSWORD_RESET_TOKEN_EXPIRED", "Link đặt lại mật khẩu đã hết hạn", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo UsernameAlreadyExists = new("USERNAME_ALREADY_EXISTS", "Tên đăng nhập đã tồn tại", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo EmailAlreadyExists = new("EMAIL_ALREADY_EXISTS", "Email đã được sử dụng", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo Conflict = new("CONFLICT", "Dữ liệu bị trùng lặp hoặc vi phạm ràng buộc hệ thống", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo OrgNodeCodeExists = new("ORG_NODE_CODE_EXISTS", "Mã đơn vị đã tồn tại", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo OrgNodeNotFound = new("ORG_NODE_NOT_FOUND", "Không tìm thấy đơn vị", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo OrgNodeParentNotFound = new("ORG_NODE_PARENT_NOT_FOUND", "Đơn vị cha không tồn tại", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo OrgNodeHasChildren = new("ORG_NODE_HAS_CHILDREN", "Đơn vị còn đơn vị con, không thể xóa", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo OrgNodeCycle = new("ORG_NODE_CYCLE", "Không thể chuyển đơn vị vào chính nó hoặc đơn vị con", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DictionaryItemAlreadyExists = new("DICTIONARY_ITEM_ALREADY_EXISTS", "Mục từ điển đã tồn tại trong nhóm", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo DocumentBookNotFound = new("DOCUMENT_BOOK_NOT_FOUND", "Sổ văn bản không tồn tại", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo DocumentBookCodeExists = new("DOCUMENT_BOOK_CODE_EXISTS", "Mã sổ văn bản đã tồn tại", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo DocumentBookClosed = new("DOCUMENT_BOOK_CLOSED", "Sổ văn bản đã đóng, không thể cấp số", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DocumentBookDuplicate = new("DOCUMENT_BOOK_DUPLICATE", "Đã tồn tại sổ văn bản cho năm, đơn vị và loại văn bản này", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo DocumentNotFound = new("NOT_FOUND", "Không tìm thấy văn bản", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo DocumentFileMissing = new("DOCUMENT_FILE_MISSING", "Văn bản chưa có tệp đính kèm để ký", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DocumentPrimaryFileMissing = new("DOCUMENT_PRIMARY_FILE_MISSING", "Văn bản chưa có tệp đính kèm chính để ký", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DocumentPdfNotFound = new("DOCUMENT_PDF_NOT_FOUND", "Không tìm thấy bản PDF cần xử lý", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo InvalidWorkflowState = new("INVALID_WORKFLOW_STATE", "Trạng thái văn bản không hợp lệ trong luồng duyệt", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DocumentIncompleteDossier = new("DOCUMENT_INCOMPLETE_DOSSIER", "Hồ sơ văn bản chưa đầy đủ (cần có tệp đính kèm chính hoặc nội dung)", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DocumentCannotRecall = new("DOCUMENT_CANNOT_RECALL", "Không thể thu hồi văn bản do người duyệt đã xử lý", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DocumentVersionNotFound = new("DOCUMENT_VERSION_NOT_FOUND", "Phiên bản văn bản không tồn tại", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo DocumentAttachmentNotFound = new("DOCUMENT_ATTACHMENT_NOT_FOUND", "Tệp đính kèm không tồn tại hoặc đã bị xóa", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo FileInvalidFormat = new("FILE_INVALID_FORMAT", "Định dạng tệp không được hỗ trợ. Chỉ chấp nhận tệp DOCX hoặc PDF", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo FileSizeExceeded = new("FILE_SIZE_EXCEEDED", "Dung lượng tệp vượt quá giới hạn cho phép", HttpStatusCode.RequestEntityTooLarge);
    public static readonly ErrorCodeInfo ApproverNotEligible = new("APPROVER_NOT_ELIGIBLE", "Người được chọn không có thẩm quyền duyệt văn bản này", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo DocumentNumberAlreadyExists = new("DOCUMENT_NUMBER_ALREADY_EXISTS", "Số hiệu văn bản đã tồn tại trong hệ thống", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo PositionAssignmentNotFound = new("POSITION_ASSIGNMENT_NOT_FOUND", "Không tìm thấy quyết định bổ nhiệm", HttpStatusCode.NotFound);
    public static readonly ErrorCodeInfo PositionAssignmentOverlap = new("POSITION_ASSIGNMENT_OVERLAP", "Khoảng thời gian bổ nhiệm bị trùng lặp với quyết định hiện có của cùng tài khoản", HttpStatusCode.Conflict);
    public static readonly ErrorCodeInfo PositionAssignmentAlreadyDismissed = new("POSITION_ASSIGNMENT_ALREADY_DISMISSED", "Quyết định bổ nhiệm đã bị miễn nhiệm", HttpStatusCode.BadRequest);
    public static readonly ErrorCodeInfo PkiCaNotInitialized = new("PKI_CA_NOT_INITIALIZED", "Root CA chưa được khởi tạo", HttpStatusCode.BadRequest);
}
