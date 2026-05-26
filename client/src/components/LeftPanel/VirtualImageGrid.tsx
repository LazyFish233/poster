import { useRef, useEffect, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import type { UploadResult } from '../../api/upload'
import { getThumbUrl, canMigrateToOss } from '../../api/upload'

const COLS = 2
const ROW_HEIGHT = 96
const GRID_GAP = 5

const imgGridBtnStyle: React.CSSProperties = {
  aspectRatio: '1',
  borderRadius: '6px',
  overflow: 'hidden',
  border: '2px solid #E2E8F0',
  cursor: 'pointer',
  transition: 'all 0.1s ease',
  boxShadow: '1px 1px 0 #E2E8F0',
  padding: 0,
  background: 'none',
  position: 'relative',
  width: '100%',
}

const imgCoverStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
}

const overlayStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  background: 'rgba(0,0,0,0.45)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: 'white',
  fontSize: '0.65rem',
  fontWeight: '700',
}

const localBadgeStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '2px',
  right: '2px',
  background: 'rgba(15,23,42,0.7)',
  color: 'white',
  fontSize: '0.55rem',
  padding: '1px 4px',
  borderRadius: '3px',
}

const emptyHintStyle: React.CSSProperties = {
  fontSize: '0.7rem',
  color: '#94A3B8',
  padding: '4px 0',
}

const loadingHintStyle: React.CSSProperties = {
  fontSize: '0.68rem',
  color: '#94A3B8',
  textAlign: 'center',
  padding: '6px 0',
}

const containerStyle: React.CSSProperties = {
  maxHeight: '220px',
  overflow: 'auto',
  position: 'relative',
}

const rowStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: `${GRID_GAP}px`,
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
}

export interface VirtualImageGridProps {
  items: UploadResult[]
  hoverColor: string
  emptyHint?: string
  variant?: 'normal' | 'trash'
  hasMore?: boolean
  loading?: boolean
  onLoadMore?: () => void
  onItemClick: (upload: UploadResult) => void
  onItemContextMenu: (e: React.MouseEvent, upload: UploadResult, variant: 'normal' | 'trash') => void
  migratingId?: number | null
  deletingId?: number | null
  restoringId?: number | null
}

export default function VirtualImageGrid({
  items,
  hoverColor,
  emptyHint,
  variant = 'normal',
  hasMore = false,
  loading = false,
  onLoadMore,
  onItemClick,
  onItemContextMenu,
  migratingId = null,
  deletingId = null,
  restoringId = null,
}: VirtualImageGridProps) {
  const parentRef = useRef<HTMLDivElement>(null)
  const rowCount = Math.ceil(items.length / COLS)
  const sentinelCount = hasMore ? 1 : 0
  const virtualCount = rowCount + sentinelCount

  const virtualizer = useVirtualizer({
    count: virtualCount,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 2,
  })

  const handleScroll = useCallback(() => {
    const el = parentRef.current
    if (!el || !hasMore || loading || !onLoadMore) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      onLoadMore()
    }
  }, [hasMore, loading, onLoadMore])

  useEffect(() => {
    const el = parentRef.current
    if (!el) return
    el.addEventListener('scroll', handleScroll, { passive: true })
    return () => el.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  if (items.length === 0 && !loading) {
    return emptyHint ? <div style={emptyHintStyle}>{emptyHint}</div> : null
  }

  const renderCell = (upload: UploadResult) => {
    const busy = migratingId === upload.id || deletingId === upload.id || restoringId === upload.id
    return (
      <button
        key={upload.id}
        onClick={() => onItemClick(upload)}
        onContextMenu={e => onItemContextMenu(e, upload, variant)}
        disabled={busy}
        style={{
          ...imgGridBtnStyle,
          opacity: busy ? 0.5 : 1,
          ...(variant === 'trash' ? { filter: 'grayscale(0.35)' } : {}),
        }}
        onMouseEnter={e => {
          e.currentTarget.style.border = `2px solid ${hoverColor}`
          e.currentTarget.style.boxShadow = `2px 2px 0 ${hoverColor}`
        }}
        onMouseLeave={e => {
          e.currentTarget.style.border = '2px solid #E2E8F0'
          e.currentTarget.style.boxShadow = '1px 1px 0 #E2E8F0'
        }}
      >
        <img
          src={getThumbUrl(upload)}
          alt={upload.filename}
          loading="lazy"
          style={imgCoverStyle}
          crossOrigin="anonymous"
        />
        {migratingId === upload.id && <div style={overlayStyle}>上传中...</div>}
        {deletingId === upload.id && <div style={overlayStyle}>删除中...</div>}
        {restoringId === upload.id && <div style={overlayStyle}>恢复中...</div>}
        {variant === 'normal' && canMigrateToOss(upload.source) && !busy && (
          <div style={localBadgeStyle}>本地</div>
        )}
      </button>
    )
  }

  return (
    <div ref={parentRef} style={containerStyle}>
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
        {virtualizer.getVirtualItems().map(vRow => {
          const isSentinel = vRow.index >= rowCount
          if (isSentinel) {
            return (
              <div
                key="sentinel"
                style={{
                  ...rowStyle,
                  height: `${vRow.size}px`,
                  transform: `translateY(${vRow.start}px)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {loading ? '加载中...' : hasMore ? '继续滚动加载更多' : ''}
              </div>
            )
          }

          const left = items[vRow.index * COLS]
          const right = items[vRow.index * COLS + 1]

          return (
            <div
              key={vRow.key}
              style={{
                ...rowStyle,
                height: `${vRow.size}px`,
                transform: `translateY(${vRow.start}px)`,
              }}
            >
              {left ? renderCell(left) : <div />}
              {right ? renderCell(right) : <div />}
            </div>
          )
        })}
      </div>
      {loading && items.length === 0 && <div style={loadingHintStyle}>加载中...</div>}
    </div>
  )
}
