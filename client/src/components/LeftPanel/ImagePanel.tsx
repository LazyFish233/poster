import { useState, useRef, useEffect, useCallback, memo } from 'react'
import * as fabric from 'fabric'
import {
  uploadImage, uploadImageToOss, migrateUploadToOss, deleteUpload, permanentDeleteUpload, restoreUpload,
  getObjectKeyForUpload, isLocalUpload, isOssUpload, isLocalAiImage, isOssAiImage, canMigrateToOss,
  type UploadResult,
} from '../../api/upload'
import { generateImage } from '../../api/ai'
import { presetImages } from '../../data/presetImages'
import PaginatedUploadSection, { type UploadSectionHandle } from './PaginatedUploadSection'

interface Props {
  canvas: fabric.Canvas | null
}

interface ContextMenuState {
  x: number
  y: number
  upload: UploadResult
  variant: 'normal' | 'trash'
}

const STYLES = ['不限', '摄影', '插画', '水彩', '3D', '像素', '油画', '海报']
const SIZES = ['1:1', '4:3', '3:4', '16:9', '9:16']

const panelRootStyle: React.CSSProperties = { position: 'relative' }
const tabSwitcherStyle: React.CSSProperties = { display: 'flex', gap: '4px', marginBottom: '10px' }
const hiddenInputStyle: React.CSSProperties = { display: 'none' }
const errorBoxStyle: React.CSSProperties = {
  marginTop: '8px', padding: '8px 10px', background: '#FFF0F0',
  border: '1.5px solid #EF4444', borderRadius: '6px',
  fontSize: '0.75rem', color: '#DC2626', fontWeight: '600',
}
const sectionHeaderStyle: React.CSSProperties = {
  fontSize: '0.72rem', color: '#64748B', fontWeight: '700', marginBottom: '6px',
}
const imgGridBtnStyle: React.CSSProperties = {
  aspectRatio: '1', borderRadius: '6px', overflow: 'hidden',
  border: '2px solid #E2E8F0', cursor: 'pointer', transition: 'all 0.1s ease',
  boxShadow: '1px 1px 0 #E2E8F0', padding: 0, background: 'none', position: 'relative',
}
const imgCoverStyle: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover' }
const gridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }
const trashSectionStyle: React.CSSProperties = {
  marginTop: '16px', borderTop: '2px solid #E2E8F0', paddingTop: '12px',
}
const contextMenuStyle: React.CSSProperties = {
  position: 'absolute', zIndex: 100, background: 'white',
  border: '2px solid #0F172A', borderRadius: '8px',
  boxShadow: '3px 3px 0 #0F172A', minWidth: '140px', overflow: 'hidden',
}
const contextMenuBtnStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: 'none', background: 'white',
  textAlign: 'left', cursor: 'pointer', fontSize: '0.78rem', fontWeight: '600', color: '#0F172A',
}
const deleteOverlayStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(15,23,42,0.45)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px',
}
const deleteDialogStyle: React.CSSProperties = {
  background: 'white', border: '2.5px solid #0F172A', borderRadius: '12px',
  boxShadow: '4px 4px 0 #0F172A', padding: '20px', width: '100%', maxWidth: '280px',
}

function tabBtnStyle(active: boolean, color: string): React.CSSProperties {
  return {
    flex: 1, padding: '6px 0', border: '2px solid #0F172A', borderRadius: '6px',
    fontSize: '0.78rem', fontWeight: '700', fontFamily: "'ZCOOL KuaiLe', cursive",
    cursor: 'pointer', transition: 'all 0.1s ease',
    ...(active ? {
      background: color, color: 'white', boxShadow: '2px 2px 0 #0F172A', transform: 'translate(-1px,-1px)',
    } : {
      background: 'white', color: '#64748B', boxShadow: '1px 1px 0 #0F172A',
    }),
  }
}

const AiGeneratePanel = memo(function AiGeneratePanel({
  onGenerated,
  onError,
}: {
  onGenerated: (result: { url: string; upload?: UploadResult }) => void
  onError: (msg: string) => void
}) {
  const [prompt, setPrompt] = useState('')
  const [style, setStyle] = useState('不限')
  const [size, setSize] = useState('1:1')
  const [generating, setGenerating] = useState(false)
  const [aiError, setAiError] = useState('')

  const handleGenerate = async () => {
    if (!prompt.trim()) return
    setGenerating(true)
    setAiError('')
    try {
      const res = await generateImage({ prompt, style, size })
      if (res.data.url) {
        onGenerated({ url: res.data.url, upload: res.data.upload })
      } else {
        const msg = 'AI 未返回图片，请重试'
        setAiError(msg)
        onError(msg)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI 生成失败，请检查百炼 API 配置'
      setAiError(msg)
      onError(msg)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <textarea
        value={prompt}
        onChange={e => setPrompt(e.target.value)}
        placeholder="描述你想生成的图片内容，例如：一只可爱的熊猫坐在竹林里..."
        style={{
          width: '100%', height: '72px', fontSize: '0.78rem', padding: '8px 10px',
          border: '2px solid #0F172A', borderRadius: '8px', resize: 'none', outline: 'none',
          background: '#FAFAFA', boxShadow: '2px 2px 0 #0F172A', fontFamily: 'inherit',
        }}
      />
      <div>
        <div style={sectionHeaderStyle}>风格</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {STYLES.map(s => (
            <button key={s} onClick={() => setStyle(s)} style={{
              padding: '3px 8px', border: '1.5px solid #0F172A', borderRadius: '5px',
              fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer',
              ...(style === s ? { background: '#A855F7', color: 'white', boxShadow: '1px 1px 0 #0F172A' } : { background: 'white', color: '#475569' }),
            }}>{s}</button>
          ))}
        </div>
      </div>
      <div>
        <div style={sectionHeaderStyle}>尺寸</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {SIZES.map(s => (
            <button key={s} onClick={() => setSize(s)} style={{
              padding: '3px 8px', border: '1.5px solid #0F172A', borderRadius: '5px',
              fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer',
              ...(size === s ? { background: '#6366F1', color: 'white', boxShadow: '1px 1px 0 #0F172A' } : { background: 'white', color: '#475569' }),
            }}>{s}</button>
          ))}
        </div>
      </div>
      <button
        onClick={handleGenerate}
        disabled={generating || !prompt.trim()}
        style={{
          width: '100%', padding: '9px 0',
          background: generating || !prompt.trim() ? '#E2E8F0' : '#A855F7',
          border: '2.5px solid #0F172A', borderRadius: '8px',
          color: generating || !prompt.trim() ? '#94A3B8' : 'white',
          fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '0.9rem', fontWeight: '700',
          cursor: generating || !prompt.trim() ? 'not-allowed' : 'pointer',
          boxShadow: generating || !prompt.trim() ? 'none' : '3px 3px 0 #0F172A',
        }}
      >
        {generating ? '✨ 生成中...' : '🎨 生成图片'}
      </button>
      {aiError && <div style={errorBoxStyle}>⚠️ {aiError}</div>}
    </div>
  )
})

function getSectionForUpload(upload: UploadResult) {
  if (isLocalUpload(upload.source)) return 'local'
  if (isOssUpload(upload.source)) return 'oss'
  if (isLocalAiImage(upload.source)) return 'aiLocal'
  if (isOssAiImage(upload.source)) return 'aiOss'
  return null
}

function ImagePanel({ canvas }: Props) {
  const [tab, setTab] = useState<'upload' | 'ai'>('upload')
  const [trashExpanded, setTrashExpanded] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [aiTabError, setAiTabError] = useState('')
  const [migratingId, setMigratingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [restoringId, setRestoringId] = useState<number | null>(null)
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{ upload: UploadResult; mode: 'soft' | 'permanent' } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const localSectionRef = useRef<UploadSectionHandle>(null)
  const ossSectionRef = useRef<UploadSectionHandle>(null)
  const aiLocalSectionRef = useRef<UploadSectionHandle>(null)
  const aiOssSectionRef = useRef<UploadSectionHandle>(null)
  const trashSectionRef = useRef<UploadSectionHandle>(null)

  const sectionRefs = {
    local: localSectionRef,
    oss: ossSectionRef,
    aiLocal: aiLocalSectionRef,
    aiOss: aiOssSectionRef,
  }

  const prependToSection = useCallback((upload: UploadResult) => {
    const key = getSectionForUpload(upload)
    if (key) sectionRefs[key].current?.prepend(upload)
  }, [])

  const removeFromSection = useCallback((upload: UploadResult) => {
    const key = getSectionForUpload(upload)
    if (key) sectionRefs[key].current?.remove(upload.id)
  }, [])

  useEffect(() => {
    const closeMenu = () => setContextMenu(null)
    window.addEventListener('click', closeMenu)
    window.addEventListener('scroll', closeMenu, true)
    return () => {
      window.removeEventListener('click', closeMenu)
      window.removeEventListener('scroll', closeMenu, true)
    }
  }, [])

  const addImageToCanvas = useCallback((upload: UploadResult, onFail?: (msg: string) => void) => {
    if (!canvas) return
    const imgEl = new Image()
    imgEl.crossOrigin = 'anonymous'
    imgEl.onload = () => {
      if (!mountedRef.current || !canvas) return
      const img = new fabric.FabricImage(imgEl, {
        left: 100, top: 100,
        scaleX: Math.min(200 / imgEl.width, 1),
        scaleY: Math.min(200 / imgEl.height, 1),
      })
      const objectKey = getObjectKeyForUpload(upload)
      if (objectKey) img.set('ossObjectKey', objectKey)
      canvas.add(img)
      canvas.setActiveObject(img)
      canvas.renderAll()
    }
    imgEl.onerror = () => {
      if (!mountedRef.current) return
      const msg = '图片加载失败，请检查 OSS 跨域配置或签名是否过期'
      if (onFail) onFail(msg)
      else setUploadError(msg)
    }
    imgEl.src = upload.url
  }, [canvas])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadError('')
    try {
      let res: { data: UploadResult }
      try {
        res = await uploadImageToOss(file)
      } catch (ossErr) {
        console.warn('OSS upload failed, fallback to local upload:', ossErr)
        setUploadError('OSS 未配置或直传失败，已自动改用本地上传')
        res = await uploadImage(file)
      }
      prependToSection(res.data)
      addImageToCanvas(res.data)
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : '上传失败，请检查网络或服务配置')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleMigrateToOss = async (upload: UploadResult) => {
    setContextMenu(null)
    setMigratingId(upload.id)
    try {
      const res = await migrateUploadToOss(upload.id)
      removeFromSection(upload)
      prependToSection(res.data)
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : '上传到 OSS 失败')
    } finally {
      setMigratingId(null)
    }
  }

  const handleImageContextMenu = (e: React.MouseEvent, upload: UploadResult, variant: 'normal' | 'trash' = 'normal') => {
    e.preventDefault()
    e.stopPropagation()
    const rect = panelRef.current?.getBoundingClientRect()
    setContextMenu({
      x: rect ? e.clientX - rect.left : e.clientX,
      y: rect ? e.clientY - rect.top : e.clientY,
      upload,
      variant,
    })
  }

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return
    const { upload: target, mode } = deleteConfirm
    setDeletingId(target.id)
    setDeleteConfirm(null)
    try {
      if (mode === 'permanent') {
        await permanentDeleteUpload(target.id)
        trashSectionRef.current?.remove(target.id)
      } else {
        await deleteUpload(target.id)
        removeFromSection(target)
        trashSectionRef.current?.refresh()
        setTrashExpanded(true)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : (mode === 'permanent' ? '彻底删除失败' : '删除失败')
      if (tab === 'ai') setAiTabError(msg)
      else setUploadError(msg)
    } finally {
      setDeletingId(null)
    }
  }

  const handleAiGenerated = useCallback(({ upload }: { url: string; upload?: UploadResult }) => {
    if (upload?.id) {
      prependToSection(upload)
      addImageToCanvas(upload, msg => setAiTabError(msg))
    } else {
      aiLocalSectionRef.current?.refresh()
      aiOssSectionRef.current?.refresh()
    }
  }, [addImageToCanvas, prependToSection])

  const handleRestore = async (upload: UploadResult) => {
    setContextMenu(null)
    setRestoringId(upload.id)
    try {
      const res = await restoreUpload(upload.id)
      trashSectionRef.current?.remove(upload.id)
      prependToSection(res.data)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '恢复失败'
      if (tab === 'ai') setAiTabError(msg)
      else setUploadError(msg)
    } finally {
      setRestoringId(null)
    }
  }

  const uploadBtnStyle: React.CSSProperties = {
    width: '100%', padding: '9px 0',
    background: uploading ? '#E2E8F0' : '#10B981',
    border: '2.5px solid #0F172A', borderRadius: '8px', color: 'white',
    fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '0.9rem', fontWeight: '700',
    cursor: uploading ? 'not-allowed' : 'pointer',
    boxShadow: uploading ? 'none' : '3px 3px 0 #0F172A',
  }

  return (
    <div ref={panelRef} style={panelRootStyle}>
      <div style={tabSwitcherStyle}>
        <button style={tabBtnStyle(tab === 'upload', '#10B981')} onClick={() => setTab('upload')}>上传</button>
        <button style={tabBtnStyle(tab === 'ai', '#A855F7')} onClick={() => setTab('ai')}>AI 生图</button>
      </div>

      <div style={{ display: tab === 'upload' ? 'block' : 'none' }}>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} style={hiddenInputStyle} />
        <button onClick={() => fileRef.current?.click()} disabled={uploading} style={uploadBtnStyle}>
          {uploading ? '⏳ 上传中...' : '📷 上传图片'}
        </button>
        {uploadError && <div style={errorBoxStyle}>⚠️ {uploadError}</div>}

        <div style={{ marginTop: '12px' }}>
          <div style={sectionHeaderStyle}>我的上传</div>
          <PaginatedUploadSection
            ref={localSectionRef}
            source="local"
            title="本地图片"
            dotColor="#F59E0B"
            hoverColor="#F59E0B"
            emptyHint="暂无本地图片"
            onItemClick={addImageToCanvas}
            onItemContextMenu={handleImageContextMenu}
            migratingId={migratingId}
            deletingId={deletingId}
          />
          <PaginatedUploadSection
            ref={ossSectionRef}
            source="oss"
            title="OSS 图片"
            dotColor="#10B981"
            hoverColor="#10B981"
            emptyHint="暂无 OSS 图片"
            onItemClick={addImageToCanvas}
            onItemContextMenu={handleImageContextMenu}
            migratingId={migratingId}
            deletingId={deletingId}
          />
        </div>

        <div style={{ marginTop: '12px' }}>
          <div style={sectionHeaderStyle}>素材图库</div>
          <div style={gridStyle}>
            {presetImages.map((img, i) => (
              <button
                key={i}
                onClick={() => addImageToCanvas({ id: -i, url: img.url, filename: img.name, source: 'preset' })}
                style={imgGridBtnStyle}
                onMouseEnter={e => { e.currentTarget.style.border = '2px solid #2563EB'; e.currentTarget.style.boxShadow = '2px 2px 0 #2563EB' }}
                onMouseLeave={e => { e.currentTarget.style.border = '2px solid #E2E8F0'; e.currentTarget.style.boxShadow = '1px 1px 0 #E2E8F0' }}
              >
                <img src={img.thumb} alt={img.name} loading="lazy" style={imgCoverStyle} crossOrigin="anonymous" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: tab === 'ai' ? 'block' : 'none' }}>
        <AiGeneratePanel onGenerated={handleAiGenerated} onError={setAiTabError} />
        {aiTabError && <div style={{ ...errorBoxStyle, marginTop: '8px' }}>⚠️ {aiTabError}</div>}
        <div style={{ marginTop: '12px' }}>
          <div style={sectionHeaderStyle}>AI 生成</div>
          <PaginatedUploadSection
            ref={aiLocalSectionRef}
            source="ai-local"
            title="本地 AI 图片"
            dotColor="#F59E0B"
            hoverColor="#A855F7"
            emptyHint="暂无本地 AI 图片"
            onItemClick={addImageToCanvas}
            onItemContextMenu={handleImageContextMenu}
            deletingId={deletingId}
          />
          <PaginatedUploadSection
            ref={aiOssSectionRef}
            source="ai-oss"
            title="OSS AI 图片"
            dotColor="#6366F1"
            hoverColor="#6366F1"
            emptyHint="暂无 OSS AI 图片"
            onItemClick={addImageToCanvas}
            onItemContextMenu={handleImageContextMenu}
            deletingId={deletingId}
          />
        </div>
      </div>

      <div style={trashSectionStyle}>
        <button
          type="button"
          onClick={() => setTrashExpanded(v => !v)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '8px 10px', border: '2px solid #0F172A', borderRadius: '8px',
            background: trashExpanded ? '#F1F5F9' : 'white', cursor: 'pointer',
            fontSize: '0.78rem', fontWeight: '700', color: '#475569',
            boxShadow: trashExpanded ? '2px 2px 0 #0F172A' : '1px 1px 0 #0F172A',
          }}
        >
          <span>🗑️ 回收站</span>
        </button>
        {trashExpanded && (
          <div style={{ marginTop: '8px' }}>
            <PaginatedUploadSection
              ref={trashSectionRef}
              trash
              enabled={trashExpanded}
              hoverColor="#64748B"
              emptyHint="回收站为空"
              variant="trash"
              onItemClick={addImageToCanvas}
              onItemContextMenu={handleImageContextMenu}
              restoringId={restoringId}
              deletingId={deletingId}
            />
          </div>
        )}
      </div>

      {contextMenu?.variant === 'normal' && (
        <div style={{ ...contextMenuStyle, left: contextMenu.x, top: contextMenu.y }} onClick={e => e.stopPropagation()}>
          {canMigrateToOss(contextMenu.upload.source) && (
            <button onClick={() => handleMigrateToOss(contextMenu.upload)} style={contextMenuBtnStyle}>☁️ 上传到 OSS</button>
          )}
          <button
            onClick={() => { addImageToCanvas(contextMenu.upload); setContextMenu(null) }}
            style={{ ...contextMenuBtnStyle, borderTop: canMigrateToOss(contextMenu.upload.source) ? '1px solid #E2E8F0' : 'none' }}
          >🖼️ 添加到画布</button>
          <button
            onClick={() => { setContextMenu(null); setDeleteConfirm({ upload: contextMenu.upload, mode: 'soft' }) }}
            style={{ ...contextMenuBtnStyle, borderTop: '1px solid #E2E8F0', color: '#DC2626' }}
          >🗑️ 删除</button>
        </div>
      )}

      {contextMenu?.variant === 'trash' && (
        <div style={{ ...contextMenuStyle, left: contextMenu.x, top: contextMenu.y }} onClick={e => e.stopPropagation()}>
          <button onClick={() => handleRestore(contextMenu.upload)} style={{ ...contextMenuBtnStyle, color: '#059669' }}>♻️ 恢复</button>
          <button
            onClick={() => { addImageToCanvas(contextMenu.upload); setContextMenu(null) }}
            style={{ ...contextMenuBtnStyle, borderTop: '1px solid #E2E8F0' }}
          >🖼️ 添加到画布</button>
          <button
            onClick={() => { setContextMenu(null); setDeleteConfirm({ upload: contextMenu.upload, mode: 'permanent' }) }}
            style={{ ...contextMenuBtnStyle, borderTop: '1px solid #E2E8F0', color: '#DC2626' }}
          >🗑️ 彻底删除</button>
        </div>
      )}

      {deleteConfirm && (
        <div style={deleteOverlayStyle} onClick={() => setDeleteConfirm(null)}>
          <div style={deleteDialogStyle} onClick={e => e.stopPropagation()}>
            <div style={{ fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '1rem', fontWeight: '700', marginBottom: '8px' }}>
              {deleteConfirm.mode === 'permanent' ? '确认彻底删除？' : '确认删除？'}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#64748B', lineHeight: 1.5, marginBottom: '16px' }}>
              {deleteConfirm.mode === 'permanent'
                ? `确定要永久删除「${deleteConfirm.upload.filename || '该图片'}」吗？此操作不可恢复。`
                : `确定要将「${deleteConfirm.upload.filename || '该图片'}」移入回收站吗？`}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button onClick={() => setDeleteConfirm(null)} style={{ flex: 1, padding: '8px 0', border: '2px solid #0F172A', borderRadius: '8px', background: 'white' }}>取消</button>
              <button onClick={handleConfirmDelete} style={{ flex: 1, padding: '8px 0', border: '2px solid #0F172A', borderRadius: '8px', background: '#EF4444', color: 'white' }}>
                {deleteConfirm.mode === 'permanent' ? '确认彻底删除' : '确认删除'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default memo(ImagePanel)
