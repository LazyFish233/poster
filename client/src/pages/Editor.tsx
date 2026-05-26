import { useState, useCallback, useRef, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import * as fabric from 'fabric'
import Toolbar from '../components/Toolbar'
import LeftPanel from '../components/LeftPanel/index'
import CanvasArea from '../components/Canvas/CanvasArea'
import RightPanel from '../components/RightPanel/index'
import ContextMenu from '../components/ContextMenu'
import { useHistory } from '../hooks/useHistory'
import { getPosters, getPoster, createPoster, updatePoster, type Poster } from '../api/poster'
import { refreshOssUrlsInCanvasJSON } from '../utils/canvasOss'
import { serializeCanvas } from '../utils/canvasSnapshot'
import { readCanvasSettings } from '../utils/canvasSettings'

export type EditorMode = 'select' | 'text' | 'shape'
export type ActivePanel = 'text' | 'shape' | 'image'

export interface CanvasSettings {
  width: number
  height: number
  bgColor: string
  bgImage: string | null
  lockRatio: boolean
}

export default function Editor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [canvas, setCanvas] = useState<fabric.Canvas | null>(null)
  const [selectedObject, setSelectedObject] = useState<fabric.FabricObject | null>(null)
  const [mode, setMode] = useState<EditorMode>('select')
  const [activePanel, setActivePanel] = useState<ActivePanel>('text')
  const [zoom, setZoom] = useState(100)
  const [settings, setSettings] = useState<CanvasSettings>({
    width: 600, height: 800, bgColor: '#ffffff', bgImage: null, lockRatio: false,
  })
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null)
  const [posterId, setPosterId] = useState<number | null>(id ? Number(id) : null)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>(null)
  const isLoadingPosterRef = useRef(false)
  const settingsHistoryEnabledRef = useRef(false)

  const { pushState, flushPushState, undo, redo, resetHistory, isRestoringRef, canUndo, canRedo } = useHistory(canvas)

  const syncSettingsFromCanvas = useCallback(() => {
    if (!canvas) return
    const next = readCanvasSettings(canvas)
    setSettings(s => ({ ...s, ...next }))
  }, [canvas])

  const handleCanvasReady = useCallback((c: fabric.Canvas) => {
    setCanvas(c)
  }, [])

  const syncSettingsFromPoster = useCallback((poster: Poster) => {
    if (!canvas) return
    const fromCanvas = readCanvasSettings(canvas)
    setSettings(s => ({
      ...s,
      width: fromCanvas.width || poster.width,
      height: fromCanvas.height || poster.height,
      bgColor: fromCanvas.bgColor,
      bgImage: fromCanvas.bgImage,
    }))
  }, [canvas])

  // Load URL poster, fallback to latest poster, or create a new one.
  useEffect(() => {
    if (!canvas) return
    let cancelled = false
    const requestedId = id ? Number(id) : null

    if (id && (!Number.isInteger(requestedId) || Number(requestedId) <= 0)) {
      navigate('/editor', { replace: true })
      return
    }

    const loadPoster = async () => {
      isLoadingPosterRef.current = true
      settingsHistoryEnabledRef.current = false
      try {
        let poster: Poster | null = null

        if (requestedId) {
          const res = await getPoster(requestedId)
          poster = res.data
        } else {
          const { data: posters } = await getPosters()
          if (posters.length > 0) {
            poster = posters[0]
          } else {
            const { data: newPoster } = await createPoster({ title: '未命名海报', width: 600, height: 800 })
            poster = newPoster
          }
        }

        if (cancelled || !poster) return
        setPosterId(poster.id)

        if (poster.canvasJSON) {
          const refreshedJSON = await refreshOssUrlsInCanvasJSON(poster.canvasJSON)
          await canvas.loadFromJSON(refreshedJSON)
        } else {
          canvas.clear()
          canvas.backgroundColor = '#ffffff'
        }
        canvas.renderAll()
        syncSettingsFromPoster(poster)
        resetHistory()
        settingsHistoryEnabledRef.current = true

        if (!requestedId || requestedId !== poster.id) {
          navigate(`/editor/${poster.id}`, { replace: true })
        }
      } catch (e) {
        console.error('Failed to load poster:', e)
        navigate('/editor', { replace: true })
        resetHistory()
      } finally {
        isLoadingPosterRef.current = false
      }
    }

    loadPoster()
    return () => {
      cancelled = true
    }
  }, [canvas, id, navigate, resetHistory, syncSettingsFromPoster])

  // Auto save
  const autoSave = useCallback(() => {
    if (!canvas || !posterId) return
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      try {
        const json = serializeCanvas(canvas)
        await updatePoster(posterId, { canvasJSON: json, width: settings.width, height: settings.height })
      } catch (e) {
        console.error('Auto save failed:', e)
      }
    }, 2000)
  }, [canvas, posterId, settings.width, settings.height])

  const handleUndo = useCallback(async () => {
    await undo(refreshOssUrlsInCanvasJSON)
    syncSettingsFromCanvas()
    autoSave()
  }, [undo, syncSettingsFromCanvas, autoSave])

  const handleRedo = useCallback(async () => {
    await redo(refreshOssUrlsInCanvasJSON)
    syncSettingsFromCanvas()
    autoSave()
  }, [redo, syncSettingsFromCanvas, autoSave])

  const handleSettingsApplied = useCallback(() => {
    if (!settingsHistoryEnabledRef.current || isLoadingPosterRef.current || isRestoringRef.current) return
    flushPushState()
    autoSave()
  }, [flushPushState, autoSave, isRestoringRef])

  // Listen for canvas changes to trigger auto save
  useEffect(() => {
    if (!canvas) return
    const onChange = () => {
      if (isLoadingPosterRef.current || isRestoringRef.current) return
      pushState()
      autoSave()
    }
    canvas.on('object:modified', onChange)
    canvas.on('object:added', onChange)
    canvas.on('object:removed', onChange)
    return () => {
      canvas.off('object:modified', onChange)
      canvas.off('object:added', onChange)
      canvas.off('object:removed', onChange)
    }
  }, [canvas, pushState, autoSave, isRestoringRef])

  // Keyboard shortcuts match toolbar hints.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const isEditingField = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable
      if (isEditingField || (!e.ctrlKey && !e.metaKey)) return

      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault()
        handleRedo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleUndo, handleRedo])

  // Selection events
  useEffect(() => {
    if (!canvas) return
    const onSelect = () => setSelectedObject(canvas.getActiveObject() || null)
    const onDeselect = () => setSelectedObject(null)
    canvas.on('selection:created', onSelect)
    canvas.on('selection:updated', onSelect)
    canvas.on('selection:cleared', onDeselect)
    return () => {
      canvas.off('selection:created', onSelect)
      canvas.off('selection:updated', onSelect)
      canvas.off('selection:cleared', onDeselect)
    }
  }, [canvas])

  // Context menu
  useEffect(() => {
    if (!canvas) return
    const el = canvas.getSelectionElement()
    const onCtxMenu = (e: MouseEvent) => {
      e.preventDefault()
      if (canvas.getActiveObject()) {
        setContextMenu({ x: e.clientX, y: e.clientY })
      }
    }
    el.addEventListener('contextmenu', onCtxMenu)
    const dismiss = () => setContextMenu(null)
    window.addEventListener('click', dismiss)
    return () => {
      el.removeEventListener('contextmenu', onCtxMenu)
      window.removeEventListener('click', dismiss)
    }
  }, [canvas])

  return (
    <div className="h-screen flex flex-col bg-[var(--color-bg)] overflow-hidden">
      <Toolbar
        canvas={canvas}
        settings={settings}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      <div className="flex flex-1 overflow-hidden">
        <LeftPanel
          canvas={canvas}
          activePanel={activePanel}
          setActivePanel={setActivePanel}
          mode={mode}
          setMode={setMode}
        />

        <CanvasArea
          canvas={canvas}
          onCanvasReady={handleCanvasReady}
          settings={settings}
          zoom={zoom}
          setZoom={setZoom}
          mode={mode}
          setMode={setMode}
          onSettingsApplied={handleSettingsApplied}
        />

        <RightPanel
          canvas={canvas}
          selectedObject={selectedObject}
          settings={settings}
          setSettings={setSettings}
          autoSave={autoSave}
        />
      </div>

      {contextMenu && canvas && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          canvas={canvas}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  )
}
