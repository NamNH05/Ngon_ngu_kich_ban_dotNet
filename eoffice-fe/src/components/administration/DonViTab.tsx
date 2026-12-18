// Tab quản lý cơ cấu tổ chức đơn vị dạng bảng và sơ đồ cây
import { useCallback, useEffect, useState, useMemo } from 'react'
import orgNodesApi from '../../api/orgNodes.api'
import type { OrgNode } from '../../api/types'
import { DEFAULT_COMPLETE_ORG_NODES } from '../../utils/orgNodes'
import StatusBadge from '../common/StatusBadge'
import { toast } from '../common/toast'
import OrgTreeNodeItem from './OrgTreeNodeItem'
import {
  type OrgTreeNodeData,
  normalizeTypeCd,
  NODE_TYPE_LABELS,
  NODE_TYPE_VARIANTS,
} from './orgTreeConstants'
import UnitModal from './UnitModal'
import DeleteUnitModal from './DeleteUnitModal'
import OrgTreeHeaderToolbar from './OrgTreeHeaderToolbar'
import OrgNodeDetailPanel from './OrgNodeDetailPanel'

// Chuyển đổi dữ liệu OrgNode lồng nhau sang cấu trúc cây UI
function orgNodeToTreeNode(node: OrgNode, level: number = 1): OrgTreeNodeData {
  return {
    id: node.id,
    code: node.code,
    name: node.nameVn,
    nameEn: node.nameEn,
    type: node.typeCd?.toLowerCase() || 'phong',
    level,
    orgOrder: node.orgOrder,
    parentId: node.parentId,
    roles: [],
    children: node.children && node.children.length > 0
      ? node.children.map(c => orgNodeToTreeNode(c, level + 1))
      : [],
  }
}

// Dựng cây phân cấp từ danh sách phẳng các đơn vị
function buildTreeFromFlatNodes(nodes: OrgNode[]): OrgTreeNodeData[] {
  const map = new Map<number | string, OrgTreeNodeData>()
  const roots: OrgTreeNodeData[] = []

  nodes.forEach(n => {
    const item: OrgTreeNodeData = {
      id: n.id,
      code: n.code,
      name: n.nameVn,
      nameEn: n.nameEn,
      type: normalizeTypeCd(n.typeCd),
      level: 1,
      orgOrder: n.orgOrder,
      parentId: n.parentId,
      roles: [],
      children: [],
    }
    map.set(n.id, item)
    map.set(String(n.id), item)
    map.set(Number(n.id), item)
  })

  nodes.forEach(n => {
    const item = map.get(n.id)!
    const pId = n.parentId
    if (pId !== null && pId !== undefined && (map.has(pId) || map.has(Number(pId)) || map.has(String(pId)))) {
      const parent = map.get(pId) || map.get(Number(pId)) || map.get(String(pId))!
      if (parent && parent !== item) {
        item.level = (parent.level || 1) + 1
        parent.children = parent.children || []
        if (!parent.children.some(c => c.id === item.id)) {
          parent.children.push(item)
        }
        return
      }
    }
    if (!roots.some(r => r.id === item.id)) {
      roots.push(item)
    }
  })

  const sortFn = (a: OrgTreeNodeData, b: OrgTreeNodeData) => (a.orgOrder ?? 0) - (b.orgOrder ?? 0)
  roots.sort(sortFn)
  map.forEach(item => {
    if (item.children && item.children.length > 0) {
      item.children.sort(sortFn)
    }
  })

  return roots
}

const DEFAULT_TREE: OrgTreeNodeData = buildTreeFromFlatNodes(DEFAULT_COMPLETE_ORG_NODES)[0] || {
  id: 1,
  code: 'EPU',
  name: 'Trường Đại học Điện Lực',
  type: 'truong',
  level: 1,
  children: [],
}

// Component quản lý cơ cấu đơn vị
export default function DonViTab() {
  const [viewMode, setViewMode] = useState<'table' | 'tree'>('table')
  const [rawNodes, setRawNodes] = useState<OrgNode[]>([])
  const [tree, setTree] = useState<OrgTreeNodeData>(DEFAULT_TREE)
  const [selectedNode, setSelectedNode] = useState<OrgTreeNodeData | OrgNode | null>(null)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [levelFilter, setLevelFilter] = useState<'all' | '1' | '2' | '3'>('all')
  const [loading, setLoading] = useState(true)

  const [unitModalOpen, setUnitModalOpen] = useState(false)
  const [modalUnit, setModalUnit] = useState<OrgNode | OrgTreeNodeData | null>(null)
  const [modalParentId, setModalParentId] = useState<number | null>(null)
  const [deletingNode, setDeletingNode] = useState<{ node: OrgNode | OrgTreeNodeData; childCount: number } | null>(null)
  const [deleting, setDeleting] = useState(false)

  const parentMap = useMemo(() => {
    const map = new Map<number | string, string>()
    rawNodes.forEach(n => {
      map.set(n.id, n.nameVn)
      map.set(String(n.id), n.nameVn)
      map.set(Number(n.id), n.nameVn)
    })
    return map
  }, [rawNodes])

  // Tải cây tổ chức từ backend (kèm fallback sang roots hoặc dữ liệu mặc định)
  const loadOrgTree = useCallback(async () => {
    setLoading(true)
    try {
      const allRes = await orgNodesApi.list().catch(() => [])
      const rawList = Array.isArray(allRes) ? allRes : (allRes as { content?: OrgNode[] })?.content ?? []

      const extractFlatNodes = (items: (OrgNode & { children?: unknown[] })[], parentId: number | null = null): OrgNode[] => {
        const out: OrgNode[] = []
        items.forEach(it => {
          const { children, ...nodeProps } = it
          const currentParentId = (nodeProps.parentId !== undefined && nodeProps.parentId !== null) ? nodeProps.parentId : parentId
          const cleanNode: OrgNode = {
            id: it.id,
            parentId: currentParentId,
            code: it.code,
            nameVn: it.nameVn,
            nameEn: it.nameEn,
            typeCd: it.typeCd,
            orgOrder: it.orgOrder,
          }
          out.push(cleanNode)
          if (Array.isArray(children) && children.length > 0) {
            out.push(...extractFlatNodes(children as (OrgNode & { children?: unknown[] })[], typeof it.id === 'number' ? it.id : null))
          }
        })
        return out
      }

      const allItems = extractFlatNodes(rawList)
      if (allItems.length > 0) {
        setRawNodes(allItems)
        const built = buildTreeFromFlatNodes(allItems)
        if (built.length === 1) {
          setTree(built[0])
        } else if (built.length > 1) {
          setTree({
            id: 0,
            code: 'DHDL',
            name: 'Cơ cấu tổ chức nhà trường',
            type: 'truong',
            level: 1,
            children: built,
          })
        }
      } else {
        const rootRes = await orgNodesApi.roots().catch(() => [])
        const rootItems: OrgNode[] = Array.isArray(rootRes) ? rootRes : []
        if (rootItems.length > 0) {
          setRawNodes(rootItems)
          if (rootItems.length === 1) {
            setTree(orgNodeToTreeNode(rootItems[0], 1))
          } else {
            setTree({
              id: 0,
              code: 'DHDL',
              name: 'Cơ cấu tổ chức nhà trường',
              type: 'truong',
              level: 1,
              children: rootItems.map(r => orgNodeToTreeNode(r, 2)),
            })
          }
        } else {
          setRawNodes(DEFAULT_COMPLETE_ORG_NODES)
          setTree(DEFAULT_TREE)
        }
      }
    } catch {
      // Giữ dữ liệu fallback
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadOrgTree()
  }, [loadOrgTree])

  const filteredFlatList = useMemo(() => {
    return rawNodes.filter(node => {
      const q = search.trim().toLowerCase()
      const matchSearch = !q || node.nameVn?.toLowerCase().includes(q) || node.code?.toLowerCase().includes(q) || (node.nameEn && node.nameEn.toLowerCase().includes(q))
      const normType = normalizeTypeCd(node.typeCd)
      const matchType = typeFilter === 'all' || normType === typeFilter || node.typeCd?.toLowerCase() === typeFilter
      const isRoot = !node.parentId
      const matchLevel = levelFilter === 'all'
        ? true
        : levelFilter === '1'
        ? isRoot
        : levelFilter === '2'
        ? Boolean(node.parentId && rawNodes.some(p => p.id === node.parentId && !p.parentId))
        : Boolean(node.parentId && !rawNodes.some(p => p.id === node.parentId && !p.parentId))

      return matchSearch && matchType && matchLevel
    }).sort((a, b) => (a.orgOrder ?? 0) - (b.orgOrder ?? 0))
  }, [rawNodes, search, typeFilter, levelFilter])

  const [page, setPage] = useState(1)
  const pageSize = 10
  const totalPages = Math.ceil(filteredFlatList.length / pageSize) || 1
  const pagedFlatList = useMemo(() => {
    return filteredFlatList.slice((page - 1) * pageSize, page * pageSize)
  }, [filteredFlatList, page])

  const handleStartCreateRoot = () => {
    setModalUnit(null)
    setModalParentId(null)
    setUnitModalOpen(true)
  }

  const handleStartAddChild = (parent: OrgNode | OrgTreeNodeData) => {
    setModalUnit(null)
    setModalParentId(typeof parent.id === 'number' ? parent.id : null)
    setUnitModalOpen(true)
  }

  const handleStartEdit = (unit: OrgNode | OrgTreeNodeData) => {
    setModalUnit(unit)
    setUnitModalOpen(true)
  }

  const promptDelete = (node: OrgNode | OrgTreeNodeData) => {
    const childCount = rawNodes.filter(n => n.parentId === node.id).length
    setDeletingNode({ node, childCount })
  }

  // Xác nhận xóa đơn vị được chọn
  const handleDeleteConfirm = async () => {
    if (!deletingNode) return
    setDeleting(true)
    try {
      if (typeof deletingNode.node.id === 'number' || typeof deletingNode.node.id === 'string') {
        await orgNodesApi.delete(deletingNode.node.id)
      }
      toast.success('Đã xóa đơn vị thành công.')
      if (selectedNode?.id === deletingNode.node.id) {
        setSelectedNode(null)
      }
      setDeletingNode(null)
      await loadOrgTree()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg ? `Lỗi xóa đơn vị: ${msg}` : 'Không thể xóa đơn vị này.')
    } finally {
      setDeleting(false)
    }
  }

  // Lưu thông tin thêm mới hoặc cập nhật đơn vị
  const handleSaveUnitModal = async (form: {
    code: string
    nameVn: string
    nameEn?: string
    typeCd: string
    parentId: number | null
    orgOrder: number
  }) => {
    if (modalUnit) {
      await orgNodesApi.update(modalUnit.id, {
        nameVn: form.nameVn,
        nameEn: form.nameEn,
        parentId: form.parentId ? Number(form.parentId) : null,
        orgOrder: form.orgOrder || 0,
      })
      toast.success(`Đã cập nhật đơn vị "${form.nameVn}".`)
    } else {
      await orgNodesApi.create({
        code: form.code,
        nameVn: form.nameVn,
        nameEn: form.nameEn,
        typeCd: form.typeCd,
        parentId: form.parentId ? Number(form.parentId) : null,
        orgOrder: form.orgOrder || 0,
      })
      toast.success(`Đã thêm mới đơn vị "${form.nameVn}".`)
    }
    await loadOrgTree()
  }

  return (
    <div className="space-y-4">
      <OrgTreeHeaderToolbar
        rawNodes={rawNodes}
        search={search}
        setSearch={setSearch}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        levelFilter={levelFilter}
        setLevelFilter={setLevelFilter}
        viewMode={viewMode}
        setViewMode={setViewMode}
        loading={loading}
        onReload={() => void loadOrgTree()}
        onAddRoot={handleStartCreateRoot}
        onResetPage={() => setPage(1)}
      />

      <div className={`grid gap-4 ${selectedNode ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1'}`}>
        <div className={selectedNode ? 'lg:col-span-2' : ''}>
          {viewMode === 'table' ? (
            <div className="bg-canvas border border-rule rounded-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[780px]">
                  <thead className="bg-surface border-b border-rule text-dim font-medium">
                    <tr>
                      <th className="px-3.5 py-3 w-16 text-center">STT</th>
                      <th className="px-3.5 py-3 w-28">Mã đơn vị</th>
                      <th className="px-3.5 py-3">Tên đơn vị cơ cấu</th>
                      <th className="px-3.5 py-3 w-32">Loại đơn vị</th>
                      <th className="px-3.5 py-3 w-40">Đơn vị cấp trên</th>
                      <th className="px-3.5 py-3 w-16 text-center">Thứ tự</th>
                      <th className="px-3.5 py-3 w-28 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule/60">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-faint">
                          Đang tải cơ cấu tổ chức đơn vị...
                        </td>
                      </tr>
                    ) : filteredFlatList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-12 text-center text-faint">
                          {search ? 'Không tìm thấy đơn vị nào khớp với điều kiện lọc.' : 'Chưa có dữ liệu cơ cấu đơn vị trong hệ thống.'}
                        </td>
                      </tr>
                    ) : (
                      pagedFlatList.map((node, idx) => {
                        const isSelected = selectedNode?.id === node.id
                        const normType = normalizeTypeCd(node.typeCd)
                        const badgeVariant = NODE_TYPE_VARIANTS[normType] || 'neutral'
                        const typeLabel = NODE_TYPE_LABELS[normType] || node.typeCd || 'Đơn vị'
                        const parentName = node.parentId ? parentMap.get(node.parentId) : null
                        const globalIdx = (page - 1) * pageSize + idx + 1

                        return (
                          <tr
                            key={node.id}
                            onClick={() => setSelectedNode(prev => (prev?.id === node.id ? null : node))}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-brand/5 font-medium' : 'hover:bg-surface/60'
                            }`}
                          >
                            <td className="px-3.5 py-3 text-center">
                              <span className="font-mono tabular-nums text-dim text-xs bg-surface px-2 py-0.5 rounded-sm border border-rule">
                                {globalIdx}
                              </span>
                            </td>

                            <td className="px-3.5 py-3">
                              <span className="font-mono text-ink font-semibold bg-surface border border-rule px-2 py-0.5 rounded-sm text-xs">
                                {node.code}
                              </span>
                            </td>

                            <td className="px-3.5 py-3">
                              <div className="min-w-0">
                                <div className="text-ink font-semibold text-xs truncate">
                                  {node.nameVn}
                                </div>
                                {node.nameEn && (
                                  <div className="text-dim text-xs italic truncate max-w-sm">
                                    {node.nameEn}
                                  </div>
                                )}
                              </div>
                            </td>

                            <td className="px-3.5 py-3">
                              <StatusBadge variant={badgeVariant} showDot={false} className="font-mono font-bold">
                                {typeLabel}
                              </StatusBadge>
                            </td>

                            <td className="px-3.5 py-3 text-dim truncate max-w-[180px]">
                              {parentName ? (
                                <span title={parentName} className="text-ink font-medium text-xs truncate block">
                                  {parentName}
                                </span>
                              ) : (
                                <span className="text-dim italic text-xs">— (Đơn vị cấp gốc)</span>
                              )}
                            </td>

                            <td className="px-3.5 py-3 text-center text-dim font-mono tabular-nums text-xs">
                              {node.orgOrder ?? 0}
                            </td>

                            <td className="px-3.5 py-3 text-right" onClick={e => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={() => handleStartAddChild(node)}
                                  className="text-ok hover:underline font-medium text-xs cursor-pointer"
                                  title="Thêm đơn vị con trực thuộc"
                                >
                                  + Con
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(node)}
                                  className="text-brand hover:underline font-medium text-xs cursor-pointer"
                                  title="Chỉnh sửa thông tin đơn vị"
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => promptDelete(node)}
                                  className="text-bad hover:underline font-medium text-xs cursor-pointer"
                                  title="Xóa đơn vị"
                                >
                                  Xóa
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-2.5 bg-surface border-t border-rule flex items-center justify-between text-dim text-xs">
                <span className="tabular-nums">
                  Hiển thị {filteredFlatList.length === 0 ? 0 : (page - 1) * pageSize + 1} - {Math.min(page * pageSize, filteredFlatList.length)} trong tổng số {filteredFlatList.length} đơn vị
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-ink disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-dim transition-colors cursor-pointer text-xs font-medium"
                  >
                    Trước
                  </button>
                  <span className="font-mono tabular-nums px-1.5 text-xs text-dim">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded-sm border border-rule bg-canvas text-ink disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-dim transition-colors cursor-pointer text-xs font-medium"
                  >
                    Sau
                  </button>
                  {search && (
                    <button type="button" onClick={() => { setSearch(''); setPage(1) }} className="text-brand hover:underline ml-2 cursor-pointer">
                      Xóa tìm kiếm
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-canvas rounded-sm border border-rule p-4">
              <OrgTreeNodeItem
                node={tree}
                onSelect={n => setSelectedNode(prev => (prev?.id === n.id ? null : n))}
                selected={selectedNode?.id || null}
                onEdit={handleStartEdit}
                onAddChild={handleStartAddChild}
                onDelete={promptDelete}
              />
            </div>
          )}
        </div>

        {selectedNode && (
          <OrgNodeDetailPanel
            selectedNode={selectedNode}
            rawNodes={rawNodes}
            parentMap={parentMap}
            onSelectNode={(node) => setSelectedNode(node)}
            onAddChild={(node) => handleStartAddChild(node)}
            onEdit={(node) => handleStartEdit(node)}
            onDelete={(node) => promptDelete(node)}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </div>

      {unitModalOpen && (
        <UnitModal
          unit={modalUnit}
          parentId={modalParentId}
          allUnits={rawNodes}
          onClose={() => {
            setUnitModalOpen(false)
            setModalUnit(null)
            setModalParentId(null)
          }}
          onSave={handleSaveUnitModal}
        />
      )}

      {deletingNode && (
        <DeleteUnitModal
          unit={deletingNode.node}
          childCount={deletingNode.childCount}
          loading={deleting}
          onClose={() => setDeletingNode(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  )
}
