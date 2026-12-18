// Hộp thoại yêu cầu cán bộ hoàn thiện thông tin hồ sơ nhân sự
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { profileApi } from '../../api/profile.api'
import type { CompleteProfileRequest, TokenUser } from '../../api/types'
import { useAuthStore } from '../../store/authStore'
import { emitDocumentChange } from '../../utils/documentEvents'
import AlertBanner from './AlertBanner'
import StatusBadge from './StatusBadge'

// Hiển thị modal hoàn thiện hồ sơ khi người dùng chưa bổ sung đầy đủ thông tin bắt buộc
export default function CompleteProfileModal() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const user = useAuthStore((s) => s.user)

  // State các trường biểu mẫu hồ sơ cán bộ
  const [fullName, setFullName] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState('Nam')
  const [nationalIdNumber, setNationalIdNumber] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [address, setAddress] = useState('')
  const [employeeCode, setEmployeeCode] = useState('')
  const [academicTitle, setAcademicTitle] = useState('')
  const [academicDegree, setAcademicDegree] = useState('')
  const [partyMembershipDate, setPartyMembershipDate] = useState('')
  const [employmentStatusCd, setEmploymentStatusCd] = useState('ACTIVE')
  const [joinOrgDate, setJoinOrgDate] = useState('')

  // Dọn dẹp bộ đếm thời gian tự động đóng modal khi component unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  // Điền sẵn dữ liệu hiện có của người dùng vào các trường biểu mẫu
  const populateFields = (userData: TokenUser | null) => {
    if (!userData) return
    setFullName(userData.fullName || userData.displayName || userData.username || '')
    if (userData.dateOfBirth) setDateOfBirth(userData.dateOfBirth)
    if (userData.gender) {
      setGender(
        userData.gender === 'FEMALE' || userData.gender === 'Nữ'
          ? 'Nữ'
          : userData.gender === 'OTHER' || userData.gender === 'Khác'
            ? 'Khác'
            : 'Nam',
      )
    }
    if (userData.nationalIdNumber) setNationalIdNumber(userData.nationalIdNumber)
    if (userData.contactPhone) setContactPhone(userData.contactPhone)
    setContactEmail(userData.contactEmail || userData.email || '')
    if (userData.address) setAddress(userData.address)
    if (userData.employeeCode) setEmployeeCode(userData.employeeCode)
    if (userData.academicTitle) setAcademicTitle(userData.academicTitle)
    if (userData.academicDegree) setAcademicDegree(userData.academicDegree)
    if (userData.partyMembershipDate) setPartyMembershipDate(userData.partyMembershipDate)
    if (userData.employmentStatusCd) setEmploymentStatusCd(userData.employmentStatusCd)
    if (userData.joinOrgDate) setJoinOrgDate(userData.joinOrgDate)
  }

  // Tự động mở modal khi hồ sơ chưa hoàn thiện và chưa bị người dùng ẩn tạm
  useEffect(() => {
    if (user && user.profileCompleted === false) {
      if (sessionStorage.getItem('profile_modal_dismissed') !== 'true') {
        populateFields(user)
        setOpen(true)
      }
    }
  }, [user])

  // Lắng nghe sự kiện mở modal thủ công hoặc từ lỗi 403 PROFILE_INCOMPLETE
  useEffect(() => {
    const handleOpen = (e?: Event) => {
      const detail = (e as CustomEvent)?.detail
      const isManual = Boolean(detail?.manual)
      const isForce = Boolean(detail?.force)
      if (!isManual && !isForce && sessionStorage.getItem('profile_modal_dismissed') === 'true') {
        return
      }
      populateFields(user)
      setError('')
      setMessage('')
      setOpen(true)
    }

    window.addEventListener('open-complete-profile-modal', handleOpen)
    return () => {
      window.removeEventListener('open-complete-profile-modal', handleOpen)
    }
  }, [user])

  // Đóng modal, lưu trạng thái đã ẩn tạm trong phiên và khôi phục lại dữ liệu gốc
  const handleClose = () => {
    sessionStorage.setItem('profile_modal_dismissed', 'true')
    setOpen(false)
    setError('')
    setMessage('')
    populateFields(user)
  }

  if (!open) return null

  // Kiểm tra dữ liệu đầu vào và gửi yêu cầu cập nhật hồ sơ lên máy chủ
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmedFullName = fullName.trim()
    const trimmedId = nationalIdNumber.trim()
    const trimmedPhone = contactPhone.trim()

    if (!trimmedFullName || !trimmedId || !trimmedPhone) {
      setError('Vui lòng điền đầy đủ Họ và tên, Số CCCD/CMND và Số điện thoại liên hệ.')
      return
    }

    const phoneRegex = /^(0[3-9][0-9]{8}|84[0-9]{9})$/
    if (!phoneRegex.test(trimmedPhone)) {
      setError('Số điện thoại không đúng định dạng (phải có 10 chữ số bắt đầu bằng 03, 05, 07, 08, 09 hoặc 84...).')
      return
    }

    const idRegex = /^[0-9]{9}$|^[0-9]{12}$/
    if (!idRegex.test(trimmedId)) {
      setError('Số CCCD/CMND không đúng định dạng (phải có 9 hoặc 12 chữ số).')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')

    try {
      const payload: CompleteProfileRequest = {
        fullName: trimmedFullName,
        dateOfBirth: dateOfBirth || undefined,
        gender: gender || 'Nam',
        nationalIdNumber: trimmedId,
        contactPhone: trimmedPhone,
        contactEmail: contactEmail.trim() || user?.email || undefined,
        address: address.trim() || undefined,
        employeeCode: employeeCode.trim() || undefined,
        academicTitle: academicTitle.trim() || undefined,
        academicDegree: academicDegree.trim() || undefined,
        partyMembershipDate: partyMembershipDate || undefined,
        employmentStatusCd: employmentStatusCd || 'ACTIVE',
        joinOrgDate: joinOrgDate || undefined,
      }

      // 1. Call Backend API PUT /profile/me
      const response = await profileApi.completeProfile(payload)
      const data = response.data?.data

      const newAccessToken = data?.accessToken
      const updatedProfile: TokenUser = {
        ...(user || {}),
        ...(data?.profile || {}),
        ...payload,
        displayName: payload.fullName,
        fullName: payload.fullName,
        profileCompleted: true,
      } as TokenUser

      // 2. Token Rotation: Update store and session immediately
      if (newAccessToken) {
        useAuthStore.getState().updateProfileCompleted(newAccessToken, updatedProfile)
      } else {
        useAuthStore.getState().setUser(updatedProfile)
      }

      // 3. Notify listeners across app
      sessionStorage.setItem('profile_modal_dismissed', 'true')
      emitDocumentChange()
      window.dispatchEvent(new CustomEvent('profile-completed', { detail: updatedProfile }))

      setMessage('Đã lưu thông tin hồ sơ cán bộ thành công! Bạn có thể tiếp tục mọi nghiệp vụ.')
      timerRef.current = setTimeout(() => {
        handleClose()
      }, 1000)
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string; errorCode?: string } } }
      const serverMessage =
        errObj.response?.data?.message ||
        'Không thể cập nhật hồ sơ cán bộ. Vui lòng kiểm tra lại thông tin và thử lại.'
      setError(serverMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="complete-profile-title"
        className="bg-canvas border border-rule rounded-sm w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between border-b border-rule pb-3">
          <div>
            <h3 id="complete-profile-title" className="font-display font-bold text-ink text-base flex items-center gap-2">
              <span>Hoàn thiện hồ sơ cán bộ</span>
              <StatusBadge variant="accent" showDot={false}>Bắt buộc</StatusBadge>
            </h3>
            <p className="text-dim text-xs mt-0.5">
              Hệ thống yêu cầu cán bộ hoàn tất thông tin nhân sự trước khi thực hiện các nghiệp vụ soạn thảo, ký nháy và phát hành văn bản.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="px-2.5 py-1 rounded-sm border border-rule bg-surface text-dim hover:text-ink hover:bg-surface-dim text-xs font-medium cursor-pointer transition-colors"
            title="Đóng"
          >
            Đóng
          </button>
        </div>

        {error && <AlertBanner variant="bad">{error}</AlertBanner>}

        {message && <AlertBanner variant="ok">{message}</AlertBanner>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Phần 1: Thông tin định danh cơ bản */}
          <div>
            <div className="text-xs font-semibold text-ink mb-2">1. Thông tin định danh cơ bản</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">
                  Họ và tên cán bộ <span className="text-bad">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">
                  Số CCCD / CMND <span className="text-bad">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nationalIdNumber}
                  onChange={(e) => setNationalIdNumber(e.target.value)}
                  placeholder="Ví dụ: 038090001234"
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink font-mono tabular-nums focus:border-brand"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Ngày sinh</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-2.5 py-2 text-xs text-ink tabular-nums focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Giới tính</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-2.5 py-2 text-xs text-ink focus:border-brand"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Mã định danh cán bộ</label>
                <input
                  type="text"
                  value={employeeCode}
                  onChange={(e) => setEmployeeCode(e.target.value)}
                  placeholder="Ví dụ: CB2026 hoặc GV001"
                  className="w-full bg-canvas border border-rule rounded-sm px-2.5 py-2 text-xs text-ink font-mono focus:border-brand"
                />
              </div>
            </div>
          </div>

          {/* Phần 2: Thông tin liên hệ */}
          <div>
            <div className="text-xs font-semibold text-ink mb-2">2. Thông tin liên hệ</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">
                  Số điện thoại di động <span className="text-bad">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Ví dụ: 0912345678"
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink font-mono tabular-nums focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Email liên hệ công việc</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="canbo@epu.edu.vn"
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="block text-[11px] font-medium text-dim mb-1">Địa chỉ thường trú / Cư trú</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Số 235 Hoàng Quốc Việt, Cổ Nhuế 1, Bắc Từ Liêm, Hà Nội"
                className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
              />
            </div>
          </div>

          {/* Phần 3: Học hàm, học vị và quá trình công tác */}
          <div>
            <div className="text-xs font-semibold text-ink mb-2">3. Học hàm, học vị & Quá trình công tác</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Học hàm (Chức danh)</label>
                <input
                  type="text"
                  value={academicTitle}
                  onChange={(e) => setAcademicTitle(e.target.value)}
                  placeholder="Giáo sư, Phó giáo sư, Giảng viên..."
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Học vị cao nhất</label>
                <input
                  type="text"
                  value={academicDegree}
                  onChange={(e) => setAcademicDegree(e.target.value)}
                  placeholder="Tiến sĩ, Thạc sĩ, Cử nhân, Kỹ sư..."
                  className="w-full bg-canvas border border-rule rounded-sm px-3 py-2 text-xs text-ink focus:border-brand"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Ngày vào cơ quan</label>
                <input
                  type="date"
                  value={joinOrgDate}
                  onChange={(e) => setJoinOrgDate(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-2.5 py-2 text-xs text-ink tabular-nums focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Ngày kết nạp Đảng</label>
                <input
                  type="date"
                  value={partyMembershipDate}
                  onChange={(e) => setPartyMembershipDate(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-2.5 py-2 text-xs text-ink tabular-nums focus:border-brand"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-dim mb-1">Trạng thái công tác</label>
                <select
                  value={employmentStatusCd}
                  onChange={(e) => setEmploymentStatusCd(e.target.value)}
                  className="w-full bg-canvas border border-rule rounded-sm px-2.5 py-2 text-xs text-ink focus:border-brand"
                >
                  <option value="ACTIVE">Đang công tác (ACTIVE)</option>
                  <option value="ON_LEAVE">Nghỉ phép / Thai sản (ON_LEAVE)</option>
                  <option value="RETIRED">Nghỉ hưu (RETIRED)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Các nút thao tác biểu mẫu */}
          <div className="flex justify-end gap-2 pt-4 border-t border-rule">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 bg-surface hover:bg-surface-dim border border-rule rounded-sm text-xs font-medium text-ink cursor-pointer transition-colors"
            >
              Để sau
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-brand hover:bg-brand-dim disabled:opacity-50 text-white rounded-sm text-xs font-medium cursor-pointer transition-colors"
            >
              {loading ? 'Đang lưu hồ sơ...' : 'Lưu & Hoàn thiện hồ sơ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
