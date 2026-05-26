import * as fabric from 'fabric'
import { notifyObjectModified } from '../utils/canvasHistory'

interface Props {
  x: number
  y: number
  canvas: fabric.Canvas
  onClose: () => void
}

export default function ContextMenu({ x, y, canvas, onClose }: Props) {
  const obj = canvas.getActiveObject()
  if (!obj) return null

  const objects = canvas.getObjects().filter((o: fabric.FabricObject) => !o.excludeFromExport)
  const idx = objects.indexOf(obj)

  const bringForward = () => { canvas.bringObjectForward(obj); canvas.renderAll(); notifyObjectModified(canvas, obj); onClose() }
  const sendBackward = () => { canvas.sendObjectBackwards(obj); canvas.renderAll(); notifyObjectModified(canvas, obj); onClose() }
  const bringToFront = () => { canvas.bringObjectToFront(obj); canvas.renderAll(); notifyObjectModified(canvas, obj); onClose() }
  const sendToBack = () => { canvas.sendObjectToBack(obj); canvas.renderAll(); notifyObjectModified(canvas, obj); onClose() }
  const deleteObj = () => { canvas.remove(obj); canvas.discardActiveObject(); canvas.renderAll(); onClose() }

  const items = [
    { label: '⬆ 上移一层', action: bringForward, disabled: idx === objects.length - 1, danger: false },
    { label: '⬇ 下移一层', action: sendBackward, disabled: idx === 0, danger: false },
    { label: '⏫ 置顶', action: bringToFront, disabled: idx === objects.length - 1, danger: false },
    { label: '⏬ 置底', action: sendToBack, disabled: idx === 0, danger: false },
    { label: '---', action: () => {}, disabled: false, danger: false },
    { label: '🗑 删除', action: deleteObj, disabled: false, danger: true },
  ]

  return (
    <div
      style={{
        position: 'fixed',
        zIndex: 999,
        background: 'white',
        border: '2.5px solid #0F172A',
        borderRadius: '10px',
        boxShadow: '4px 4px 0 #0F172A',
        padding: '6px 0',
        minWidth: '150px',
        left: x,
        top: y,
        animation: 'bounce-in 0.2s ease',
      }}
      onClick={e => e.stopPropagation()}
    >
      {items.map((item, i) =>
        item.label === '---' ? (
          <div key={i} style={{ height: '1px', background: '#E2E8F0', margin: '4px 8px' }} />
        ) : (
          <button
            key={i}
            onClick={item.action}
            disabled={item.disabled}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '7px 14px',
              fontSize: '0.82rem',
              fontWeight: '600',
              background: 'none',
              border: 'none',
              cursor: item.disabled ? 'not-allowed' : 'pointer',
              opacity: item.disabled ? 0.3 : 1,
              color: item.danger ? '#EF4444' : '#0F172A',
              transition: 'background 0.1s',
            }}
            onMouseEnter={e => { if (!item.disabled) e.currentTarget.style.background = item.danger ? '#FFF0F0' : '#EFF6FF' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none' }}
          >
            {item.label}
          </button>
        ),
      )}
    </div>
  )
}
