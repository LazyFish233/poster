import { useCallback, useImperativeHandle, forwardRef } from 'react'
import {
  getUserUploads,
  getTrashedUploads,
  type UploadResult,
  type UploadSourceFilter,
} from '../../api/upload'
import { usePaginatedUploads } from '../../hooks/usePaginatedUploads'
import VirtualImageGrid from './VirtualImageGrid'

export interface UploadSectionHandle {
  refresh: () => void
  prepend: (upload: UploadResult) => void
  remove: (id: number) => void
  update: (upload: UploadResult) => void
}

interface Props {
  source?: UploadSourceFilter
  trash?: boolean
  enabled?: boolean
  hoverColor: string
  emptyHint?: string
  variant?: 'normal' | 'trash'
  title?: string
  dotColor?: string
  onItemClick: (upload: UploadResult) => void
  onItemContextMenu: (e: React.MouseEvent, upload: UploadResult, variant: 'normal' | 'trash') => void
  migratingId?: number | null
  deletingId?: number | null
  restoringId?: number | null
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: '0.72rem',
  color: '#64748B',
  fontWeight: '700',
  marginBottom: '6px',
  marginTop: '10px',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
}

const PaginatedUploadSection = forwardRef<UploadSectionHandle, Props>(function PaginatedUploadSection({
  source,
  trash = false,
  enabled = true,
  hoverColor,
  emptyHint,
  variant = 'normal',
  title,
  dotColor,
  onItemClick,
  onItemContextMenu,
  migratingId,
  deletingId,
  restoringId,
}, ref) {
  const fetchPage = useCallback((page: number, pageSize: number, signal?: AbortSignal) => {
    if (trash) {
      return getTrashedUploads({ page, pageSize }, signal)
    }
    return getUserUploads({ page, pageSize, source }, signal)
  }, [source, trash])

  const {
    items,
    total,
    hasMore,
    loading,
    error,
    refresh,
    loadMore,
    prepend,
    remove,
    update,
  } = usePaginatedUploads(fetchPage, 20, enabled)

  useImperativeHandle(ref, () => ({ refresh, prepend, remove, update }), [refresh, prepend, remove, update])

  const showHeader = title !== undefined

  return (
    <div>
      {showHeader && (
        <div style={sectionTitleStyle}>
          {dotColor && (
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: dotColor,
              display: 'inline-block',
            }} />
          )}
          {title} ({total})
        </div>
      )}
      {error && (
        <div style={{
          marginBottom: '6px', padding: '6px 8px', background: '#FFF0F0',
          border: '1.5px solid #EF4444', borderRadius: '6px',
          fontSize: '0.72rem', color: '#DC2626', fontWeight: '600',
        }}>
          ⚠️ {error}
        </div>
      )}
      <VirtualImageGrid
        items={items}
        hoverColor={hoverColor}
        emptyHint={emptyHint}
        variant={variant}
        hasMore={hasMore}
        loading={loading}
        onLoadMore={loadMore}
        onItemClick={onItemClick}
        onItemContextMenu={onItemContextMenu}
        migratingId={migratingId}
        deletingId={deletingId}
        restoringId={restoringId}
      />
    </div>
  )
})

export default PaginatedUploadSection
