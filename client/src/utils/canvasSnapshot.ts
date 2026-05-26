import type * as fabric from 'fabric'
import { CANVAS_CUSTOM_PROPS } from './canvasOss'

export function serializeCanvas(canvas: fabric.Canvas): string {
  const originalZoom = canvas.getZoom()
  const originalWidth = canvas.getWidth()
  const originalHeight = canvas.getHeight()
  const originalViewport = canvas.viewportTransform
    ? ([...canvas.viewportTransform] as fabric.TMat2D)
    : undefined

  const logicalWidth = originalWidth / originalZoom
  const logicalHeight = originalHeight / originalZoom

  canvas.setZoom(1)
  canvas.setWidth(logicalWidth)
  canvas.setHeight(logicalHeight)
  canvas.setViewportTransform([1, 0, 0, 1, 0, 0])
  canvas.renderAll()

  const json = JSON.stringify(canvas.toObject([...CANVAS_CUSTOM_PROPS]))

  canvas.setZoom(originalZoom)
  canvas.setWidth(originalWidth)
  canvas.setHeight(originalHeight)
  if (originalViewport) canvas.setViewportTransform(originalViewport)
  canvas.renderAll()

  return json
}

export function withLogicalCanvasView<T>(
  canvas: fabric.Canvas,
  fn: () => T,
): T {
  const originalZoom = canvas.getZoom()
  const originalWidth = canvas.getWidth()
  const originalHeight = canvas.getHeight()
  const originalViewport = canvas.viewportTransform
    ? ([...canvas.viewportTransform] as fabric.TMat2D)
    : undefined

  const logicalWidth = originalWidth / originalZoom
  const logicalHeight = originalHeight / originalZoom

  canvas.setZoom(1)
  canvas.setWidth(logicalWidth)
  canvas.setHeight(logicalHeight)
  canvas.setViewportTransform([1, 0, 0, 1, 0, 0])
  canvas.renderAll()

  try {
    return fn()
  } finally {
    canvas.setZoom(originalZoom)
    canvas.setWidth(originalWidth)
    canvas.setHeight(originalHeight)
    if (originalViewport) canvas.setViewportTransform(originalViewport)
    canvas.renderAll()
  }
}
