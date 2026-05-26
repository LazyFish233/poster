import * as fabric from 'fabric'

const SNAP_THRESHOLD = 5

type Bounds = { left: number; top: number; width: number; height: number }

export function setupAlignmentGuides(canvas: fabric.Canvas) {
  const guidePool: fabric.Line[] = []
  let activeGuideCount = 0
  const boundsCache = new WeakMap<fabric.FabricObject, Bounds>()

  let rafId: number | null = null
  let pendingEvent: fabric.BasicTransformEvent | null = null
  let needsRender = false

  function invalidateBounds(obj: fabric.FabricObject) {
    boundsCache.delete(obj)
  }

  function getCachedBounds(obj: fabric.FabricObject, fresh = false): Bounds {
    if (!fresh) {
      const cached = boundsCache.get(obj)
      if (cached) return cached
    }
    const bound = obj.getBoundingRect()
    boundsCache.set(obj, bound)
    return bound
  }

  function hideAllGuides() {
    for (let i = 0; i < activeGuideCount; i++) {
      guidePool[i].set({ visible: false })
    }
    activeGuideCount = 0
  }

  function addGuideLine(x1: number, y1: number, x2: number, y2: number) {
    let line = guidePool[activeGuideCount]
    if (!line) {
      line = new fabric.Line([x1, y1, x2, y2], {
        stroke: '#EF4444',
        strokeWidth: 1,
        strokeDashArray: [4, 4],
        selectable: false,
        evented: false,
        excludeFromExport: true,
        visible: true,
      } as fabric.TOptions<fabric.Line>)
      canvas.add(line)
      guidePool.push(line)
    } else {
      line.set({ x1, y1, x2, y2, visible: true })
      line.setCoords()
    }
    activeGuideCount++
    needsRender = true
  }

  function onMoving(e: any) {
    hideAllGuides()
    const target = e.target as fabric.FabricObject | undefined
    if (!target) return

    const cw = canvas.getWidth() / canvas.getZoom()
    const ch = canvas.getHeight() / canvas.getZoom()
    const bound = getCachedBounds(target, true)
    const objCenterX = bound.left + bound.width / 2
    const objCenterY = bound.top + bound.height / 2

    const canvasCX = cw / 2
    const canvasCY = ch / 2

    if (Math.abs(objCenterX - canvasCX) < SNAP_THRESHOLD) {
      target.set('left', (target.left || 0) + (canvasCX - objCenterX))
      addGuideLine(canvasCX, 0, canvasCX, ch)
    }
    if (Math.abs(objCenterY - canvasCY) < SNAP_THRESHOLD) {
      target.set('top', (target.top || 0) + (canvasCY - objCenterY))
      addGuideLine(0, canvasCY, cw, canvasCY)
    }

    canvas.getObjects().forEach(obj => {
      if (obj === target || (obj as fabric.FabricObject & { excludeFromExport?: boolean }).excludeFromExport) return
      const ob = getCachedBounds(obj)
      const oCX = ob.left + ob.width / 2
      const oCY = ob.top + ob.height / 2

      if (Math.abs(objCenterX - oCX) < SNAP_THRESHOLD) {
        target.set('left', (target.left || 0) + (oCX - objCenterX))
        addGuideLine(oCX, Math.min(bound.top, ob.top), oCX, Math.max(bound.top + bound.height, ob.top + ob.height))
      }
      if (Math.abs(objCenterY - oCY) < SNAP_THRESHOLD) {
        target.set('top', (target.top || 0) + (oCY - objCenterY))
        addGuideLine(Math.min(bound.left, ob.left), oCY, Math.max(bound.left + bound.width, ob.left + ob.width), oCY)
      }
      if (Math.abs(bound.left - ob.left) < SNAP_THRESHOLD) {
        target.set('left', (target.left || 0) + (ob.left - bound.left))
        addGuideLine(ob.left, 0, ob.left, ch)
      }
      if (Math.abs(bound.left + bound.width - (ob.left + ob.width)) < SNAP_THRESHOLD) {
        target.set('left', (target.left || 0) + ((ob.left + ob.width) - (bound.left + bound.width)))
        addGuideLine(ob.left + ob.width, 0, ob.left + ob.width, ch)
      }
      if (Math.abs(bound.top - ob.top) < SNAP_THRESHOLD) {
        target.set('top', (target.top || 0) + (ob.top - bound.top))
        addGuideLine(0, ob.top, cw, ob.top)
      }
      if (Math.abs(bound.top + bound.height - (ob.top + ob.height)) < SNAP_THRESHOLD) {
        target.set('top', (target.top || 0) + ((ob.top + ob.height) - (bound.top + bound.height)))
        addGuideLine(0, ob.top + ob.height, cw, ob.top + ob.height)
      }
    })

    if (needsRender) {
      canvas.requestRenderAll()
      needsRender = false
    }
  }

  function scheduleMoving(e: any) {
    pendingEvent = e
    if (rafId !== null) return
    rafId = requestAnimationFrame(() => {
      rafId = null
      if (pendingEvent) onMoving(pendingEvent)
      pendingEvent = null
    })
  }

  function onModified(e?: { target?: fabric.FabricObject }) {
    if (e?.target) invalidateBounds(e.target)
    hideAllGuides()
    canvas.requestRenderAll()
  }

  const onObjectAdded = (e: { target?: fabric.FabricObject }) => {
    if (e.target) invalidateBounds(e.target)
  }

  const onObjectRemoved = (e: { target?: fabric.FabricObject }) => {
    if (e.target) invalidateBounds(e.target)
  }

  canvas.on('object:moving', scheduleMoving)
  canvas.on('object:modified', onModified)
  canvas.on('mouse:up', onModified)
  canvas.on('object:added', onObjectAdded)
  canvas.on('object:removed', onObjectRemoved)

  return () => {
    if (rafId !== null) cancelAnimationFrame(rafId)
    canvas.off('object:moving', scheduleMoving)
    canvas.off('object:modified', onModified)
    canvas.off('mouse:up', onModified)
    canvas.off('object:added', onObjectAdded)
    canvas.off('object:removed', onObjectRemoved)
    hideAllGuides()
    guidePool.forEach(line => canvas.remove(line))
    guidePool.length = 0
  }
}

export function clearGuides(canvas: fabric.Canvas) {
  const toRemove = canvas.getObjects().filter((o: fabric.FabricObject & { excludeFromExport?: boolean }) => o.excludeFromExport)
  toRemove.forEach(o => canvas.remove(o))
}
