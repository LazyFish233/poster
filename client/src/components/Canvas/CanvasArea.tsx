import { useRef, useEffect, memo } from 'react'
import * as fabric from 'fabric'
import type { EditorMode, CanvasSettings } from '../../pages/Editor'
import ZoomControls from './ZoomControls'
import { setupAlignmentGuides } from '../../utils/bindCanvasEvents'

interface Props {
  canvas: fabric.Canvas | null
  onCanvasReady: (c: fabric.Canvas) => void
  settings: CanvasSettings
  zoom: number
  setZoom: (z: number) => void
  mode: EditorMode
  setMode: (m: EditorMode) => void
  onSettingsApplied?: () => void
}

const rootStyle: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
  position: 'relative',
  background: 'linear-gradient(135deg, #EEF2FF 0%, #F0F9FF 100%)',
}

const halftoneStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  backgroundImage: 'radial-gradient(circle, #94A3B8 1px, transparent 1px)',
  backgroundSize: '20px 20px',
  opacity: 0.15,
}

const modeHintStyle: React.CSSProperties = {
  position: 'absolute',
  top: '12px',
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 10,
  background: '#0F172A',
  color: 'white',
  fontSize: '0.78rem',
  fontWeight: '700',
  padding: '6px 16px',
  borderRadius: '20px',
  border: '2px solid #0F172A',
  boxShadow: '3px 3px 0 rgba(0,0,0,0.3)',
  whiteSpace: 'nowrap',
  fontFamily: "'ZCOOL KuaiLe', cursive",
}

const containerStyle: React.CSSProperties = {
  flex: 1,
  overflow: 'auto',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '32px',
}

const canvasFrameStyle: React.CSSProperties = {
  lineHeight: 0,
  border: '3px solid #0F172A',
  boxShadow: '8px 8px 0 #0F172A',
  borderRadius: '2px',
}

function CanvasArea({ canvas, onCanvasReady, settings, zoom, setZoom, mode, setMode, onSettingsApplied }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasElRef = useRef<HTMLCanvasElement>(null)
  const isDrawingRef = useRef(false)
  const drawStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  useEffect(() => {
    if (!canvasElRef.current || canvas) return
    const c = new fabric.Canvas(canvasElRef.current, {
      width: settings.width,
      height: settings.height,
      backgroundColor: settings.bgColor,
      selection: true,
      preserveObjectStacking: true,
    })
    c.selectionColor = 'rgba(59,130,246,0.08)'
    c.selectionBorderColor = '#3B82F6'
    c.selectionLineWidth = 1

    onCanvasReady(c)
    return () => { c.dispose() }
  }, [])

  useEffect(() => {
    if (!canvas) return
    const scale = zoom / 100
    canvas.setZoom(scale)
    canvas.setWidth(settings.width * scale)
    canvas.setHeight(settings.height * scale)
    canvas.renderAll()
  }, [canvas, zoom, settings.width, settings.height])

  const prevSizeRef = useRef({ width: settings.width, height: settings.height })
  useEffect(() => {
    if (!canvas) return
    const prev = prevSizeRef.current
    if (prev.width === settings.width && prev.height === settings.height) return
    prevSizeRef.current = { width: settings.width, height: settings.height }
    onSettingsApplied?.()
  }, [canvas, settings.width, settings.height, onSettingsApplied])

  useEffect(() => {
    if (!canvas) return
    let cancelled = false
    if (settings.bgImage) {
      const imgEl = new Image()
      imgEl.crossOrigin = 'anonymous'
      imgEl.onload = () => {
        if (cancelled) return
        const bgImg = new fabric.FabricImage(imgEl, {
          scaleX: settings.width / imgEl.width,
          scaleY: settings.height / imgEl.height,
        })
        canvas.backgroundImage = bgImg
        canvas.renderAll()
        onSettingsApplied?.()
      }
      imgEl.onerror = () => {
        if (!cancelled) console.warn('Background image failed to load:', settings.bgImage)
      }
      imgEl.src = settings.bgImage
    } else {
      canvas.backgroundImage = undefined
      canvas.backgroundColor = settings.bgColor
      canvas.renderAll()
      onSettingsApplied?.()
    }
    return () => { cancelled = true }
  }, [canvas, settings.bgColor, settings.bgImage, settings.width, settings.height, onSettingsApplied])

  useEffect(() => {
    if (!canvas) return
    const cleanup = setupAlignmentGuides(canvas)
    return cleanup
  }, [canvas])

  useEffect(() => {
    if (!canvas) return
    if (mode !== 'text') return

    const handleMouseDown = (opt: fabric.TEvent<MouseEvent>) => {
      if (canvas.getActiveObject()) return
      const pointer = canvas.getScenePoint(opt.e)
      isDrawingRef.current = true
      drawStartRef.current = { x: pointer.x, y: pointer.y }
    }

    const handleMouseUp = (opt: fabric.TEvent<MouseEvent>) => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      const pointer = canvas.getScenePoint(opt.e)
      const w = Math.abs(pointer.x - drawStartRef.current.x)
      const h = Math.abs(pointer.y - drawStartRef.current.y)
      const x = Math.min(pointer.x, drawStartRef.current.x)
      const y = Math.min(pointer.y, drawStartRef.current.y)

      const text = new fabric.IText('编辑文字', {
        left: w > 10 ? x : pointer.x - 60,
        top: h > 10 ? y : pointer.y - 12,
        width: w > 10 ? w : 160,
        fontSize: 20,
        fontFamily: '微软雅黑',
        fill: '#000000',
        editable: true,
      })
      canvas.add(text)
      canvas.setActiveObject(text)
      canvas.renderAll()
      setMode('select')
    }

    canvas.on('mouse:down', handleMouseDown as any)
    canvas.on('mouse:up', handleMouseUp as any)
    return () => {
      canvas.off('mouse:down', handleMouseDown as any)
      canvas.off('mouse:up', handleMouseUp as any)
    }
  }, [canvas, mode, setMode])

  useEffect(() => {
    if (!canvas) return
    if (mode !== 'shape') return

    const handleMouseDown = (opt: fabric.TEvent<MouseEvent>) => {
      if (canvas.getActiveObject()) return
      const pending = (canvas as fabric.Canvas & { __pendingShape?: { svg: string } }).__pendingShape
      if (!pending) return

      const pointer = canvas.getScenePoint(opt.e)
      isDrawingRef.current = true
      drawStartRef.current = { x: pointer.x, y: pointer.y }
    }

    const handleMouseUp = (opt: fabric.TEvent<MouseEvent>) => {
      if (!isDrawingRef.current) return
      isDrawingRef.current = false
      const pending = (canvas as fabric.Canvas & { __pendingShape?: { svg: string } }).__pendingShape
      if (!pending) return

      const pointer = canvas.getScenePoint(opt.e)
      const w = Math.abs(pointer.x - drawStartRef.current.x)
      const h = Math.abs(pointer.y - drawStartRef.current.y)
      const placementSize = Math.max(w, h, 80)
      const x = w > 10 ? Math.min(pointer.x, drawStartRef.current.x) : pointer.x - placementSize / 2
      const y = h > 10 ? Math.min(pointer.y, drawStartRef.current.y) : pointer.y - placementSize / 2

      fabric.loadSVGFromString(pending.svg).then((result) => {
        const group = fabric.util.groupSVGElements(result.objects.filter(Boolean) as fabric.FabricObject[], result.options)
        group.set({
          left: x,
          top: y,
          scaleX: placementSize / (group.width || 100),
          scaleY: placementSize / (group.height || 100),
        })
        canvas.add(group)
        canvas.setActiveObject(group)
        canvas.renderAll()
        setMode('select');
        (canvas as fabric.Canvas & { __pendingShape?: null }).__pendingShape = null
      })
    }

    canvas.on('mouse:down', handleMouseDown as any)
    canvas.on('mouse:up', handleMouseUp as any)
    return () => {
      canvas.off('mouse:down', handleMouseDown as any)
      canvas.off('mouse:up', handleMouseUp as any)
    }
  }, [canvas, mode, setMode])

  useEffect(() => {
    if (!canvas) return
    canvas.defaultCursor = mode === 'select' ? 'default' : 'crosshair'
  }, [canvas, mode])

  return (
    <div style={rootStyle}>
      <div style={halftoneStyle} />

      {mode !== 'select' && (
        <div style={modeHintStyle}>
          ✏️ 在画布上单击或拖拽进行绘制
        </div>
      )}

      <div ref={containerRef} style={containerStyle}>
        <div style={canvasFrameStyle}>
          <canvas ref={canvasElRef} />
        </div>
      </div>

      <ZoomControls zoom={zoom} setZoom={setZoom} />
    </div>
  )
}

export default memo(CanvasArea)
