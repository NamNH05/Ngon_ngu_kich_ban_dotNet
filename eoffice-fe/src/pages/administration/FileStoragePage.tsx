// Trang quản lý kho lưu trữ tệp tin và xem trước tài liệu
import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import fileStorageApi from '../../api/fileStorage.api'
import FilePreviewPanel from '../../components/administration/FilePreviewPanel'
import ConfirmModal from '../../components/common/ConfirmModal'
import StatusBadge from '../../components/common/StatusBadge'
import { toast } from '../../components/common/toast'
import type { ApiQuery, StoredFileItem } from '../../api/types'

export type { StoredFileItem }

function getDisplayName(file?: StoredFileItem | null): string {
  if (!file) return ''
  return file.originalFileName || file.fileName || file.name || String(file.id || '')
}

function formatBytes(bytes: number | string | undefined): string {
  const num = Number(bytes)
  if (!num || isNaN(num)) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(num) / Math.log(k))
  return `${parseFloat((num / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function getFileExtension(filename?: string, storagePath?: string): string {
  const target = filename || storagePath || ''
  if (!target || !target.includes('.')) return ''
  const clean = target.split('?')[0].split('#')[0]
  return clean.split('.').pop()?.toLowerCase() || ''
}

// Kiểm tra định dạng tệp Office hoặc nhị phân không hỗ trợ xem trước
function isOfficeOrUnsupportedFormat(ext: string, mime: string): boolean {
  const officeAndUnsupportedExts = [
    'docx', 'doc', 'docm', 'dot', 'dotx',
    'pptx', 'ppt', 'pptm', 'pot', 'potx', 'pps', 'ppsx',
    'xlsx', 'xls', 'xlsm', 'xlsb', 'xlt', 'xltx',
    'odt', 'ods', 'odp', 'ott', 'ots', 'otp', 'rtf',
    'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'cab', 'iso',
    'exe', 'bin', 'dll', 'dmg', 'apk', 'msi', 'dat', 'bat', 'cmd', 'sh',
    'psd', 'ai', 'eps', 'sketch', 'cad', 'dwg', 'dxf'
  ]
  if (officeAndUnsupportedExts.includes(ext)) return true
  if (
    mime.includes('word') ||
    mime.includes('officedocument') ||
    mime.includes('msword') ||
    mime.includes('sheet') ||
    mime.includes('excel') ||
    mime.includes('ms-excel') ||
    mime.includes('presentation') ||
    mime.includes('powerpoint') ||
    mime.includes('ms-powerpoint') ||
    mime.includes('opendocument') ||
    mime.includes('zip') ||
    mime.includes('x-rar') ||
    mime.includes('x-7z') ||
    mime.includes('tar') ||
    (mime.includes('octet-stream') && !['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'pdf', 'txt'].includes(ext))
  ) {
    return true
  }
  return false
}

// Component trang kho lưu trữ tệp
export default function FileStoragePage() {
  const [files, setFiles] = useState<StoredFileItem[]>([])
  const [selected, setSelected] = useState<StoredFileItem | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [replacing, setReplacing] = useState(false)
  const [filterKeyword, setFilterKeyword] = useState('')
  const [selectedProvider, setSelectedProvider] = useState<string>('')
  const [uploadProvider, setUploadProvider] = useState<string>('')
  const [confirmState, setConfirmState] = useState<{ mode: 'single'; file: StoredFileItem } | { mode: 'batch' } | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Trạng thái xem trước tệp
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewType, setPreviewType] = useState<'pdf' | 'image' | 'text' | 'audio' | 'video' | 'unsupported'>('unsupported')
  const [previewText, setPreviewText] = useState('')
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewAvailable, setPreviewAvailable] = useState(false)
  const [previewNotice, setPreviewNotice] = useState('')
  const [activeDetailTab, setActiveDetailTab] = useState<'preview' | 'info'>('preview')

  // Nạp danh sách tệp từ kho lưu trữ
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params: ApiQuery = { size: 100 }
      if (selectedProvider) {
        params.provider = selectedProvider
      }
      const result = await fileStorageApi.list(params)
      const list = Array.isArray(result) ? result : result?.content ?? []
      setFiles(list)
    } catch {
      toast.error('Không thể tải danh sách tệp từ kho lưu trữ.')
    } finally {
      setLoading(false)
    }
  }, [selectedProvider])

  useEffect(() => {
    void load()
  }, [load])

  // Giải phóng URL blob khi đóng hoặc đổi tệp xem trước
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  // Tải tệp mới lên hệ thống
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const MAX_SIZE = 25 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      toast.error(`Dung lượng tệp vượt quá giới hạn 25MB (kích thước tệp: ${formatBytes(file.size)}).`)
      event.target.value = ''
      return
    }

    setUploading(true)
    try {
      const targetProv = uploadProvider || selectedProvider || undefined
      const newFile = await fileStorageApi.upload(file, undefined, targetProv)
      if (newFile) {
        setFiles(prev => [newFile, ...prev.filter(f => f.id !== newFile.id)])
      }
      toast.success(`Đã tải lên tệp "${file.name}" thành công.`)
      try {
        await load()
      } catch {
        // Giữ tệp mới tải lên trong danh sách
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg ? `Tải tệp lên thất bại: ${msg}` : 'Tải tệp lên thất bại. Vui lòng kiểm tra lại kết nối hoặc định dạng tệp.')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  // Chọn tệp để xem chi tiết và nạp luồng xem trước
  const selectFile = async (file: StoredFileItem) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
    setPreviewText('')
    setPreviewNotice('')
    setPreviewAvailable(false)
    setPreviewLoading(true)
    setActiveDetailTab('preview')

    const prov = (file.provider || (file.metadata as Record<string, unknown>)?.provider) as string | undefined

    try {
      const detail = (await fileStorageApi.detail(String(file.id), prov)) as StoredFileItem
      setSelected(detail || file)
    } catch {
      setSelected(file)
    }

    const displayName = getDisplayName(file)
    const mime = (file.contentType || file.mimeType || '').toLowerCase()
    const ext = getFileExtension(displayName, file.storagePath)

    if (isOfficeOrUnsupportedFormat(ext, mime)) {
      setPreviewAvailable(false)
      setPreviewType('unsupported')
      const formatLabel = ext ? ext.toUpperCase() : 'Office / Nhị phân'
      setPreviewNotice(`Định dạng tệp ${formatLabel} không hỗ trợ hiển thị trực tiếp trên trình duyệt. Vui lòng tải xuống tệp để xem toàn bộ nội dung.`)
      setPreviewLoading(false)
      return
    }

    try {
      const rawData = await fileStorageApi.download(String(file.id), prov)
      const blob = rawData instanceof Blob ? rawData : new Blob([rawData as BlobPart], { type: mime || 'application/octet-stream' })
      const url = URL.createObjectURL(blob)
      setPreviewUrl(url)

      if (mime.includes('pdf') || ext === 'pdf') {
        setPreviewType('pdf')
        setPreviewAvailable(true)
      } else if (mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'ico'].includes(ext)) {
        setPreviewType('image')
        setPreviewAvailable(true)
      } else if (mime.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) {
        setPreviewType('audio')
        setPreviewAvailable(true)
      } else if (mime.startsWith('video/') || ['mp4', 'webm', 'ogv'].includes(ext)) {
        setPreviewType('video')
        setPreviewAvailable(true)
      } else if (
        mime.includes('text') ||
        mime.includes('json') ||
        mime.includes('xml') ||
        mime.includes('csv') ||
        ['txt', 'json', 'csv', 'md', 'log', 'xml', 'html', 'js', 'ts', 'css'].includes(ext)
      ) {
        const text = await blob.text()
        const isBinary = Array.from(text.slice(0, 1000)).some((ch) => {
          const code = ch.charCodeAt(0)
          return code <= 8 || (code >= 14 && code <= 31)
        })
        if (isBinary) {
          setPreviewType('unsupported')
          setPreviewAvailable(false)
          setPreviewNotice('Tệp chứa định dạng dữ liệu nhị phân không thể giải mã thành văn bản.')
        } else {
          setPreviewType('text')
          setPreviewText(text.slice(0, 8000))
          setPreviewAvailable(true)
        }
      } else {
        setPreviewType('unsupported')
        setPreviewAvailable(false)
        setPreviewNotice(`Định dạng tệp (${ext ? ext.toUpperCase() : 'nhị phân'}) chưa được hỗ trợ xem trước trên trình duyệt.`)
      }
    } catch {
      setPreviewAvailable(false)
      setPreviewType('unsupported')
      setPreviewNotice('Không thể nạp dữ liệu từ máy chủ lưu trữ hoặc tệp tin bị lỗi.')
    } finally {
      setPreviewLoading(false)
    }
  }

  // Ghi đè nội dung tệp đang chọn
  const replaceFileContent = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !selected) return

    const MAX_SIZE = 25 * 1024 * 1024
    if (file.size > MAX_SIZE) {
      toast.error(`Dung lượng tệp vượt quá giới hạn 25MB (kích thước tệp: ${formatBytes(file.size)}).`)
      event.target.value = ''
      return
    }

    setReplacing(true)
    try {
      const prov = (selected.provider || (selected.metadata as Record<string, unknown>)?.provider) as string | undefined
      await fileStorageApi.update(String(selected.id), file, undefined, prov)
      toast.success(`Đã cập nhật nội dung tệp bằng "${file.name}" thành công.`)
      await selectFile(selected)
      await load()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg ? `Cập nhật tệp thất bại: ${msg}` : 'Cập nhật nội dung tệp thất bại. Vui lòng kiểm tra lại kết nối.')
    } finally {
      setReplacing(false)
      event.target.value = ''
    }
  }

  // Tải xuống tệp tin về máy
  const download = async (file: StoredFileItem) => {
    try {
      const prov = (file.provider || (file.metadata as Record<string, unknown>)?.provider) as string | undefined
      const rawData = await fileStorageApi.download(String(file.id), prov)
      const mime = file.contentType || file.mimeType || 'application/octet-stream'
      const blob = rawData instanceof Blob ? rawData : new Blob([rawData as BlobPart], { type: mime })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = getDisplayName(file) || `tep-tin-${file.id}`
      document.body.appendChild(link)
      link.click()
      setTimeout(() => {
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      }, 300)
      toast.info(`Đang tải xuống tệp: "${link.download}"`)
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg ? `Không thể tải xuống tệp: ${msg}` : 'Không thể tải xuống tệp này.')
    }
  }

  // Xử lý xác nhận xóa đơn lẻ hoặc xóa hàng loạt
  const handleConfirmDelete = async () => {
    if (!confirmState) return
    setDeleting(true)
    try {
      if (confirmState.mode === 'single') {
        const file = confirmState.file
        const fileName = getDisplayName(file)
        const prov = (file.provider || (file.metadata as Record<string, unknown>)?.provider) as string | undefined
        await fileStorageApi.delete(String(file.id), prov)
        setFiles(prev => prev.filter(f => String(f.id) !== String(file.id)))
        if (selected?.id === file.id) {
          setSelected(null)
          if (previewUrl) {
            URL.revokeObjectURL(previewUrl)
            setPreviewUrl(null)
          }
        }
        toast.success(`Đã xóa tệp "${fileName}" thành công.`)
      } else {
        await fileStorageApi.batchDelete(selectedIds, selectedProvider || undefined)
        setFiles(prev => prev.filter(f => !selectedIds.includes(String(f.id))))
        setSelectedIds([])
        setSelected(null)
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl)
          setPreviewUrl(null)
        }
        toast.success('Đã xóa các tệp đã chọn thành công.')
      }
      setConfirmState(null)
      await load()
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg ? `Xóa tệp thất bại: ${msg}` : 'Xóa tệp thất bại.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="p-6 space-y-4 max-w-7xl mx-auto">
      {/* Tiêu đề trang */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display font-bold text-ink text-lg">Kho lưu trữ file</h1>
          <p className="text-dim text-xs mt-0.5">
            Quản lý kho tệp đính kèm văn bản, hồ sơ số hóa, chứng thư và xem trước trực tiếp tài liệu
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmState({ mode: 'batch' })}
              className="bg-bad hover:bg-bad/90 text-white text-xs px-3.5 py-2 rounded-sm font-medium cursor-pointer transition-colors flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>Xóa {selectedIds.length} tệp đã chọn</span>
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <select
              value={uploadProvider}
              onChange={(e) => setUploadProvider(e.target.value)}
              className="bg-surface border border-rule rounded-sm px-2.5 py-2 text-xs text-ink cursor-pointer"
              title="Chọn nhà cung cấp lưu trữ đích khi tải tệp lên"
            >
              <option value="">Lưu trữ mặc định</option>
              <option value="telegram">Telegram Storage</option>
              <option value="filesystem">Hệ thống tệp (Filesystem)</option>
            </select>
            <label className={`bg-brand hover:bg-brand-dim text-white text-xs px-3.5 py-2 rounded-sm font-medium cursor-pointer transition-colors flex items-center gap-1.5 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span>{uploading ? 'Đang tải lên...' : 'Tải file lên'}</span>
              <input type="file" onChange={upload} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* Thanh tìm kiếm và lọc kho lưu trữ */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-canvas border border-rule p-3 rounded-sm">
        <div className="flex items-center gap-2 flex-1 min-w-[260px]">
          <input
            type="text"
            placeholder="Tìm kiếm tệp theo tên hoặc ID..."
            value={filterKeyword}
            onChange={(e) => setFilterKeyword(e.target.value)}
            className="w-full max-w-xs bg-surface border border-rule rounded-sm px-3 py-1.5 text-xs text-ink focus:border-brand"
          />
          {filterKeyword && (
            <button
              type="button"
              onClick={() => setFilterKeyword('')}
              className="text-xs text-dim hover:text-ink px-2 py-1 cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-surface border border-rule rounded-sm px-2.5 py-1 text-dim text-xs">
            <span className="text-xs font-medium">Kho lưu trữ:</span>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="bg-transparent text-ink font-medium text-xs cursor-pointer"
            >
              <option value="">Tất cả nhà cung cấp</option>
              <option value="telegram">Telegram Storage</option>
              <option value="filesystem">Filesystem (Cục bộ)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bố cục chính: Danh sách tệp và Ngăn xem trước */}
      <section className={`grid gap-4 ${selected ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        <div className={selected ? 'lg:col-span-7' : 'w-full'}>
          <div className="bg-canvas border border-rule rounded-sm overflow-hidden">
            <div className="overflow-x-auto">
              {loading ? (
                <p className="p-10 text-center text-faint text-xs">Đang tải danh sách tệp lưu trữ...</p>
              ) : (() => {
                const filteredFiles = files.filter((f) => {
                  if (filterKeyword.trim()) {
                    const q = filterKeyword.trim().toLowerCase()
                    const name = getDisplayName(f).toLowerCase()
                    const fid = String(f.id).toLowerCase()
                    if (!name.includes(q) && !fid.includes(q)) return false
                  }
                  return true
                })

                if (filteredFiles.length === 0) {
                  return (
                    <p className="p-10 text-center text-faint text-xs">
                      {files.length === 0 ? 'Kho lưu trữ tệp hiện đang trống.' : 'Không có tệp nào phù hợp với bộ lọc.'}
                    </p>
                  )
                }

                return (
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="bg-surface border-b border-rule text-dim font-medium">
                      <tr>
                        <th className="w-10 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={filteredFiles.length > 0 && filteredFiles.every(file => selectedIds.includes(String(file.id)))}
                            onChange={event => setSelectedIds(event.target.checked ? filteredFiles.map(file => String(file.id)) : [])}
                            className="rounded-sm border-rule"
                          />
                        </th>
                        <th className="px-4 py-3">Tên tệp tin</th>
                        <th className="px-4 py-3 w-28">Kho lưu trữ</th>
                        <th className="px-4 py-3 w-28">Định dạng</th>
                        <th className="px-4 py-3 w-24 text-right">Dung lượng</th>
                        <th className="px-4 py-3 w-28 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rule/60">
                      {filteredFiles.map(file => {
                        const id = String(file.id)
                        const isSelected = selected?.id === file.id
                        const fileName = getDisplayName(file)
                        const ext = getFileExtension(fileName, file.storagePath)
                        const provider = String(file.provider || (file.metadata as Record<string, unknown>)?.provider || 'filesystem')
                        return (
                          <tr
                            key={id}
                            onClick={() => void selectFile(file)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-brand/5 font-medium' : 'hover:bg-surface/60'
                            }`}
                          >
                            <td className="px-4 py-3" onClick={event => event.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(id)}
                                onChange={() =>
                                  setSelectedIds(current =>
                                    current.includes(id) ? current.filter(v => v !== id) : [...current, id]
                                  )
                                }
                                className="rounded-sm border-rule"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-7 h-7 rounded-sm bg-surface border border-rule flex items-center justify-center font-bold font-mono text-xs text-brand shrink-0">
                                  {ext ? ext.toUpperCase().slice(0, 4) : 'TỆP'}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-ink font-medium truncate max-w-xs sm:max-w-sm">
                                    {fileName}
                                  </div>
                                  <div className="text-dim text-xs font-mono tabular-nums">
                                    ID: {id} {file.uploadedBy ? `· ${file.uploadedBy}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge variant={provider === 'telegram' ? 'accent' : 'neutral'} showDot={false} className="font-mono">
                                {provider}
                              </StatusBadge>
                            </td>
                            <td className="px-4 py-3 text-dim font-mono text-xs truncate max-w-[120px]">
                              {file.contentType ?? file.mimeType ?? '-'}
                            </td>
                            <td className="px-4 py-3 text-dim text-right font-mono tabular-nums text-xs">
                              {formatBytes(file.sizeBytes ?? file.fileSizeBytes)}
                            </td>
                            <td className="px-4 py-3" onClick={event => event.stopPropagation()}>
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void download(file)}
                                  className="text-brand hover:underline font-medium text-xs cursor-pointer"
                                  title="Tải tệp xuống máy"
                                >
                                  Tải về
                                </button>
                                <span className="text-rule">|</span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmState({ mode: 'single', file })}
                                  className="text-bad hover:underline font-medium text-xs cursor-pointer"
                                  title="Xóa tệp"
                                >
                                  Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                )
              })()}
            </div>
          </div>

          <div className="flex items-center justify-between mt-3 px-1">
            <span className="text-dim text-xs tabular-nums">{selectedIds.length} tệp được chọn</span>
            <button
              type="button"
              disabled={!selectedIds.length}
              onClick={() => setConfirmState({ mode: 'batch' })}
              className="text-bad hover:bg-bad/5 border border-bad/30 disabled:opacity-30 disabled:border-transparent text-xs px-3 py-1.5 rounded-sm transition-colors cursor-pointer font-medium"
            >
              Xóa các tệp đã chọn ({selectedIds.length})
            </button>
          </div>
        </div>

        {/* Ngăn chi tiết và xem trước tệp */}
        {selected && (
          <aside className="lg:col-span-5 bg-canvas border border-rule rounded-sm p-5 space-y-4 self-start">
            <div className="flex items-start justify-between border-b border-rule pb-3 gap-2">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-brand">Thông tin tệp</span>
                <h2 className="text-ink text-sm font-semibold truncate leading-tight mt-0.5" title={getDisplayName(selected)}>
                  {getDisplayName(selected)}
                </h2>
                <p className="text-dim text-xs mt-0.5 font-mono tabular-nums">Mã ID: {selected.id}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelected(null)
                  if (previewUrl) {
                    URL.revokeObjectURL(previewUrl)
                    setPreviewUrl(null)
                  }
                }}
                className="text-dim hover:text-ink text-xs font-medium cursor-pointer p-1.5 rounded-sm hover:bg-surface"
                title="Đóng chi tiết"
                aria-label="Đóng chi tiết"
              >
                Đóng
              </button>
            </div>

            <div className="flex items-center border-b border-rule pb-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setActiveDetailTab('preview')}
                className={`px-3 py-1.5 rounded-sm font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeDetailTab === 'preview'
                    ? 'bg-brand text-white'
                    : 'text-dim hover:text-ink bg-surface border border-rule'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <span>Bản xem trước</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveDetailTab('info')}
                className={`px-3 py-1.5 rounded-sm font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                  activeDetailTab === 'info'
                    ? 'bg-brand text-white'
                    : 'text-dim hover:text-ink bg-surface border border-rule'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Thông tin chi tiết</span>
              </button>
            </div>

            {activeDetailTab === 'preview' && (
              <FilePreviewPanel
                selected={selected}
                previewLoading={previewLoading}
                previewAvailable={previewAvailable}
                previewNotice={previewNotice}
                previewType={previewType}
                previewUrl={previewUrl}
                previewText={previewText}
                getDisplayName={getDisplayName}
                onDownload={download}
                onPreviewError={(notice) => {
                  setPreviewAvailable(false)
                  setPreviewType('unsupported')
                  setPreviewNotice(notice)
                }}
              />
            )}

            {activeDetailTab === 'info' && (
              <div className="space-y-3">
                <div className="text-xs text-dim space-y-2 bg-surface p-3.5 rounded-sm border border-rule">
                  <div>
                    <span className="text-dim text-xs block">Định dạng MIME:</span>
                    <span className="font-mono text-ink text-xs">{selected.contentType ?? selected.mimeType ?? '-'}</span>
                  </div>
                  <div>
                    <span className="text-dim text-xs block">Dung lượng tệp:</span>
                    <span className="font-mono tabular-nums text-ink text-xs">{formatBytes(selected.sizeBytes ?? selected.fileSizeBytes)}</span>
                  </div>
                  <div>
                    <span className="text-dim text-xs block">Hạ tầng lưu trữ:</span>
                    <span className="text-ink font-medium text-xs">Hệ thống (Mặc định)</span>
                  </div>
                  {selected.uploadedBy && (
                    <div>
                      <span className="text-dim text-xs block">Người tải lên:</span>
                      <span className="text-ink">{selected.uploadedBy}</span>
                    </div>
                  )}
                  {selected.uploadDate && (
                    <div>
                      <span className="text-dim text-xs block">Thời gian lưu trữ:</span>
                      <span className="text-ink font-mono tabular-nums text-xs">{new Date(selected.uploadDate).toLocaleString('vi-VN')}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-rule space-y-1.5">
                  <label className="block text-dim text-xs font-medium">
                    Cập nhật / Ghi đè nội dung tệp
                  </label>
                  <label className={`w-full bg-surface hover:bg-surface-dim border border-rule hover:border-brand text-ink text-xs font-semibold py-2.5 px-3 rounded-sm transition-colors cursor-pointer flex items-center justify-center gap-2 ${replacing ? 'opacity-50 pointer-events-none' : ''}`}>
                    <svg className="w-4 h-4 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    <span>{replacing ? 'Đang cập nhật tệp...' : 'Tải tệp mới để ghi đè nội dung'}</span>
                    <input type="file" onChange={replaceFileContent} className="hidden" />
                  </label>
                  <p className="text-xs text-dim">
                    Tải tệp mới từ máy để cập nhật nội dung nhị phân (giữ nguyên ID tệp trong hệ thống).
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-rule">
              <button
                type="button"
                onClick={() => void download(selected)}
                className="w-full bg-surface border border-rule hover:border-brand text-ink text-xs font-medium py-2 rounded-sm transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5 text-brand" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                <span>Tải xuống tệp này</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmState({ mode: 'single', file: selected })}
                className="w-full bg-bad/5 hover:bg-bad/10 text-bad border border-bad/30 text-xs font-medium py-1.5 rounded-sm transition-colors cursor-pointer"
              >
                Xóa tệp khỏi kho lưu trữ
              </button>
            </div>
          </aside>
        )}
      </section>

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.mode === 'batch' ? 'Xác nhận xóa hàng loạt' : 'Xác nhận xóa tệp'}
        content={
          confirmState?.mode === 'batch'
            ? `Bạn có chắc muốn xóa ${selectedIds.length} tệp đã chọn?`
            : confirmState?.mode === 'single'
              ? `Bạn có chắc chắn muốn xóa tệp "${getDisplayName(confirmState.file)}"?`
              : ''
        }
        confirmText="Xác nhận xóa"
        cancelText="Hủy"
        variant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  )
}
