import { api } from './axios'
import type { BaseResponse, PkiCaStatusResponse } from './types'

/**
 * Phân hệ 12: Quản trị Root CA & Khởi tạo PKI máy chủ (/admin/pki/ca)
 * Quyền hạn truy cập: SYSTEM_ADMIN (Quản trị viên hệ thống tối cao).
 * Mục đích: Giám sát tình trạng hoạt động của Root CA nội bộ và kích hoạt khởi tạo
 * Root CA trên máy chủ E-Office EPU.
 */
export const adminPkiApi = {
  /**
   * Kiểm tra trạng thái và thông tin chứng thư công khai của Root CA
   * Trả về: state (NOT_INITIALIZED | READY | EXPIRED | RECOVERY_REQUIRED),
   * canInitialize, subject, fingerprintSha256, notBefore, notAfter.
   */
  status: async (): Promise<PkiCaStatusResponse> => {
    const response = await api.get<BaseResponse<PkiCaStatusResponse>>('/admin/pki/ca/status')
    return (response.data?.data ?? response.data) as PkiCaStatusResponse
  },

  /**
   * Khởi tạo Root CA trên máy chủ theo cấu hình hệ thống
   * Sinh cặp khóa RSA 4096-bit của Root CA, tạo chứng thư tự ký X.509 v3
   * Trả về PkiCaStatusResponse với state = READY (HTTP 201 Created).
   */
  initialize: async (): Promise<PkiCaStatusResponse> => {
    const response = await api.post<BaseResponse<PkiCaStatusResponse>>('/admin/pki/ca/initialize')
    return (response.data?.data ?? response.data) as PkiCaStatusResponse
  },
}

export default adminPkiApi
