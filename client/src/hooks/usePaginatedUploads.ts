import { useState, useCallback, useRef, useEffect } from 'react'
import type { PaginatedUploads, UploadResult } from '../api/upload'

const DEFAULT_PAGE_SIZE = 20

export function usePaginatedUploads(
  fetchPage: (page: number, pageSize: number, signal?: AbortSignal) => Promise<{ data: PaginatedUploads }>,
  pageSize = DEFAULT_PAGE_SIZE,
  enabled = true,
) {
  const [items, setItems] = useState<UploadResult[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const loadingRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)

  const loadPage = useCallback(async (pageNum: number, append: boolean) => {
    if (loadingRef.current) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    loadingRef.current = true
    setLoading(true)
    setError('')
    try {
      const res = await fetchPage(pageNum, pageSize, controller.signal)
      if (controller.signal.aborted) return
      const data = res.data
      setItems(prev => append ? [...prev, ...data.items] : data.items)
      setTotal(data.total)
      setPage(data.page)
      setHasMore(data.hasMore)
    } catch (err: unknown) {
      if (controller.signal.aborted) return
      if (err instanceof Error && (err.name === 'CanceledError' || err.message === 'canceled')) return
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      if (!controller.signal.aborted) {
        loadingRef.current = false
        setLoading(false)
      }
    }
  }, [fetchPage, pageSize])

  const refresh = useCallback(() => loadPage(1, false), [loadPage])

  const loadMore = useCallback(() => {
    if (!hasMore || loadingRef.current) return
    loadPage(page + 1, true)
  }, [hasMore, page, loadPage])

  const prepend = useCallback((upload: UploadResult) => {
    setItems(prev => {
      if (prev.some(u => u.id === upload.id)) {
        return prev.map(u => u.id === upload.id ? upload : u)
      }
      setTotal(t => t + 1)
      return [upload, ...prev]
    })
  }, [])

  const remove = useCallback((id: number) => {
    setItems(prev => prev.filter(u => u.id !== id))
    setTotal(t => Math.max(0, t - 1))
  }, [])

  const update = useCallback((upload: UploadResult) => {
    setItems(prev => prev.map(u => u.id === upload.id ? upload : u))
  }, [])

  useEffect(() => {
    if (!enabled) return
    loadPage(1, false)
    return () => abortRef.current?.abort()
  }, [enabled, loadPage])

  return {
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
  }
}
