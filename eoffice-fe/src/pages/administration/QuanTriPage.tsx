// Trang quản trị hệ thống gồm tài khoản, cơ cấu đơn vị và hạ tầng Root CA PKI
import { useState } from 'react'
import TaiKhoanTab from '../../components/administration/TaiKhoanTab'
import DonViTab from '../../components/administration/DonViTab'
import AdminPkiCard from '../../components/administration/AdminPkiCard'

export interface QuanTriPageProps {
  tab?: 'tai-khoan' | 'don-vi' | 'pki-ca' | string
}

// Component điều hướng các phân hệ quản trị hệ thống
export default function QuanTriPage({ tab = 'tai-khoan' }: QuanTriPageProps) {
  const [activeTab, setActiveTab] = useState(tab)
  const [prevTab, setPrevTab] = useState(tab)

  if (tab !== prevTab) {
    setPrevTab(tab)
    setActiveTab(tab)
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="font-display font-bold text-ink text-xl">Quản trị hệ thống</h1>
          <p className="text-dim text-sm mt-1">Quản lý tài khoản người dùng, cơ cấu tổ chức đơn vị và hạ tầng Root CA PKI</p>
        </div>
      </div>
      <div className="flex border-b border-rule mb-4 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('tai-khoan')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px cursor-pointer whitespace-nowrap ${
            activeTab === 'tai-khoan' ? 'border-brand text-brand' : 'border-transparent text-dim hover:text-ink'
          }`}
        >
          Quản lý tài khoản
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('don-vi')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px cursor-pointer whitespace-nowrap ${
            activeTab === 'don-vi' ? 'border-brand text-brand' : 'border-transparent text-dim hover:text-ink'
          }`}
        >
          Cơ cấu đơn vị
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pki-ca')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px cursor-pointer whitespace-nowrap ${
            activeTab === 'pki-ca' ? 'border-brand text-brand' : 'border-transparent text-dim hover:text-ink'
          }`}
        >
          Hạ tầng Root CA PKI
        </button>
      </div>
      {activeTab === 'tai-khoan' ? (
        <TaiKhoanTab />
      ) : activeTab === 'don-vi' ? (
        <DonViTab />
      ) : (
        <AdminPkiCard />
      )}
    </div>
  )
}
