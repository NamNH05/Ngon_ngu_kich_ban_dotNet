// Component hiển thị trạng thái đang tải trang theo chuẩn Swiss Minimalism
export function PageLoadingSpinner() {
  return (
    <div className="flex h-[60vh] w-full items-center justify-center bg-canvas select-none">
      <div className="flex flex-col items-center gap-3">
        <div className="w-7 h-7 border-2 border-brand border-t-transparent rounded-full animate-spin" />
        <span className="text-faint text-xs font-medium">Đang tải trang...</span>
      </div>
    </div>
  )
}

export default PageLoadingSpinner

