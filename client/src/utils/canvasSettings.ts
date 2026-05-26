import * as fabric from 'fabric'
import type { CanvasSettings } from '../pages/Editor'

export function readCanvasSettings(canvas: fabric.Canvas): Pick<CanvasSettings, 'width' | 'height' | 'bgColor' | 'bgImage'> {
  const zoom = canvas.getZoom()
  const width = Math.round(canvas.getWidth() / zoom)
  const height = Math.round(canvas.getHeight() / zoom)
  const bgColor = typeof canvas.backgroundColor === 'string' ? canvas.backgroundColor : '#ffffff'
  const bgImage = canvas.backgroundImage instanceof fabric.FabricImage
    ? ((canvas.backgroundImage as fabric.FabricImage).getSrc?.() || null)
    : null

  return { width, height, bgColor, bgImage }
}
