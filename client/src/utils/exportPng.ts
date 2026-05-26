import type * as fabric from 'fabric'
import { withLogicalCanvasView } from './canvasSnapshot'

export function exportCanvasToPng(canvas: fabric.Canvas, options?: { filename?: string; width?: number; height?: number; multiplier?: number }) {
  withLogicalCanvasView(canvas, () => {
    const exportWidth = options?.width ?? canvas.getWidth()
    const exportHeight = options?.height ?? canvas.getHeight()
    if (options?.width != null) canvas.setWidth(exportWidth)
    if (options?.height != null) canvas.setHeight(exportHeight)
    canvas.renderAll()

    const dataUrl = canvas.toDataURL({
      format: 'png',
      multiplier: options?.multiplier ?? 2,
      quality: 1,
    } as Parameters<fabric.Canvas['toDataURL']>[0])

    const link = document.createElement('a')
    link.download = options?.filename || `poster-${Date.now()}.png`
    link.href = dataUrl
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  })
}
