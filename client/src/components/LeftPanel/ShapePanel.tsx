import { useState, useEffect } from 'react'
import * as fabric from 'fabric'
import type { EditorMode } from '../../pages/Editor'
import { basicShapes, festivalShapes, otherShapes, type ShapeItem } from '../../data/shapes'
import { activeModeHintStyle, categoryTabsRowStyle, shapeGridStyle } from '../panelStyles'

const categories = [
  { key: 'basic', label: '基础', shapes: basicShapes },
  { key: 'festival', label: '节日', shapes: festivalShapes },
  { key: 'other', label: '其它', shapes: otherShapes },
] as const

const catColors = ['#2563EB', '#EC4899', '#10B981']

const drawHintWrapStyle: React.CSSProperties = {
  marginBottom: '10px',
}

const compactActiveHintStyle: React.CSSProperties = {
  ...activeModeHintStyle,
  padding: '6px 10px',
  fontSize: '0.75rem',
  marginBottom: '6px',
}

const compactCancelBtnStyle: React.CSSProperties = {
  width: '100%',
  padding: '5px 0',
  background: 'white',
  border: '2px solid #EF4444',
  borderRadius: '6px',
  color: '#EF4444',
  fontSize: '0.75rem',
  fontWeight: '700',
  cursor: 'pointer',
  boxShadow: '2px 2px 0 #EF4444',
  transition: 'all 0.1s ease',
}

const shapeBtnBaseStyle: React.CSSProperties = {
  aspectRatio: '1',
  borderRadius: '8px',
  padding: '8px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'all 0.1s ease',
}

const shapeIconWrapStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
}

interface Props {
  canvas: fabric.Canvas | null
  mode: EditorMode
  setMode: (m: EditorMode) => void
}

export default function ShapePanel({ canvas, mode, setMode }: Props) {
  const [category, setCategory] = useState<string>('basic')
  const [drawShape, setDrawShape] = useState<ShapeItem | null>(null)

  const activeShapes = categories.find(c => c.key === category)?.shapes || basicShapes

  useEffect(() => {
    if (canvas) {
      (canvas as any).__pendingShape = drawShape
    }
  }, [canvas, drawShape])

  const handleSelectShape = (shape: ShapeItem) => {
    if (!canvas) return
    setDrawShape(shape)
    setMode('shape')
  }

  const cancelDraw = () => {
    setDrawShape(null)
    setMode('select')
    if (canvas) (canvas as any).__pendingShape = null
  }

  return (
    <div>
      <div style={categoryTabsRowStyle}>
        {categories.map((cat, i) => (
          <button
            key={cat.key}
            onClick={() => setCategory(cat.key)}
            style={{
              flex: 1,
              padding: '5px 0',
              border: '2px solid #0F172A',
              borderRadius: '6px',
              fontSize: '0.75rem',
              fontWeight: '700',
              fontFamily: "'ZCOOL KuaiLe', cursive",
              cursor: 'pointer',
              transition: 'all 0.1s ease',
              ...(category === cat.key ? {
                background: catColors[i],
                color: 'white',
                boxShadow: '2px 2px 0 #0F172A',
                transform: 'translate(-1px,-1px)',
              } : {
                background: 'white',
                color: '#64748B',
                boxShadow: '1px 1px 0 #0F172A',
              }),
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {mode === 'shape' && drawShape && (
        <div style={drawHintWrapStyle}>
          <div style={compactActiveHintStyle}>
            在画布上单击或拖拽放置
          </div>
          <button onClick={cancelDraw} style={compactCancelBtnStyle}>
            ✕ 取消
          </button>
        </div>
      )}

      <div style={shapeGridStyle}>
        {activeShapes.map((shape, i) => {
          const isSelected = drawShape === shape && mode === 'shape'
          return (
            <button
              key={i}
              onClick={() => handleSelectShape(shape)}
              title={shape.name}
              style={{
                ...shapeBtnBaseStyle,
                border: isSelected ? '2.5px solid #2563EB' : '2px solid #E2E8F0',
                background: isSelected ? '#EFF6FF' : 'white',
                boxShadow: isSelected ? '2px 2px 0 #2563EB' : '1px 1px 0 #E2E8F0',
              }}
              onMouseEnter={e => {
                if (!isSelected) {
                  e.currentTarget.style.border = '2px solid #2563EB'
                  e.currentTarget.style.transform = 'translate(-1px,-1px) scale(1.04)'
                  e.currentTarget.style.boxShadow = '2px 2px 0 #2563EB'
                }
              }}
              onMouseLeave={e => {
                if (!isSelected) {
                  e.currentTarget.style.border = '2px solid #E2E8F0'
                  e.currentTarget.style.transform = ''
                  e.currentTarget.style.boxShadow = '1px 1px 0 #E2E8F0'
                }
              }}
            >
              <div
                style={shapeIconWrapStyle}
                dangerouslySetInnerHTML={{ __html: shape.svg }}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
