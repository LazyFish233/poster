import { useState, useEffect, useCallback, memo } from 'react'
import * as fabric from 'fabric'
import { notifyObjectModified } from '../../utils/canvasHistory'
import { sectionTitleRowStyle, sectionTitleBarStyle, sectionTitleTextStyle } from '../panelStyles'

interface Props {
  canvas: fabric.Canvas
  object: fabric.FabricObject
  titleColor?: string
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '6px 8px',
  border: '1.5px solid #0F172A',
  borderRadius: '6px',
  fontSize: '0.82rem',
  fontWeight: '600',
  textAlign: 'center',
  outline: 'none',
}

const sizeRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
}

const sizeFieldStyle: React.CSSProperties = {
  flex: 1,
}

const sizeLabelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.68rem',
  color: '#94A3B8',
  textAlign: 'center',
  marginTop: '2px',
}

const sizeSeparatorStyle: React.CSSProperties = {
  color: '#CBD5E1',
  fontWeight: '700',
  fontSize: '1rem',
  paddingTop: '4px',
}

function SectionTitle({ children, color = '#6366F1' }: { children: React.ReactNode; color?: string }) {
  return (
    <div style={sectionTitleRowStyle}>
      <span style={sectionTitleBarStyle(color)} />
      <span style={sectionTitleTextStyle}>{children}</span>
    </div>
  )
}

function readDisplaySize(object: fabric.FabricObject) {
  return {
    width: Math.max(1, Math.round(object.getScaledWidth())),
    height: Math.max(1, Math.round(object.getScaledHeight())),
  }
}

function ObjectSizeControls({ canvas, object, titleColor = '#6366F1' }: Props) {
  const [, forceUpdate] = useState(0)
  const refresh = () => forceUpdate(n => n + 1)

  const [widthText, setWidthText] = useState('')
  const [heightText, setHeightText] = useState('')
  const [editingWidth, setEditingWidth] = useState(false)
  const [editingHeight, setEditingHeight] = useState(false)

  const { width: displayWidth, height: displayHeight } = readDisplaySize(object)

  useEffect(() => {
    const onChange = () => refresh()
    canvas.on('object:modified', onChange)
    return () => {
      canvas.off('object:modified', onChange)
    }
  }, [canvas, object])

  const applySize = useCallback((axis: 'width' | 'height', val: number) => {
    if (!Number.isFinite(val) || val < 1) return false
    const clamped = Math.min(4000, Math.round(val))
    const baseW = object.width || 1
    const baseH = object.height || 1
    if (axis === 'width') {
      const sign = (object.scaleX || 1) < 0 ? -1 : 1
      object.set('scaleX', sign * (clamped / baseW))
    } else {
      const sign = (object.scaleY || 1) < 0 ? -1 : 1
      object.set('scaleY', sign * (clamped / baseH))
    }
    object.setCoords()
    canvas.renderAll()
    notifyObjectModified(canvas, object)
    refresh()
    return true
  }, [canvas, object])

  const commitWidth = useCallback(() => {
    const val = Number(widthText)
    if (!Number.isFinite(val) || val < 1) {
      setWidthText(String(displayWidth))
    } else {
      applySize('width', val)
      setWidthText(String(readDisplaySize(object).width))
    }
    setEditingWidth(false)
  }, [widthText, displayWidth, applySize, object])

  const commitHeight = useCallback(() => {
    const val = Number(heightText)
    if (!Number.isFinite(val) || val < 1) {
      setHeightText(String(displayHeight))
    } else {
      applySize('height', val)
      setHeightText(String(readDisplaySize(object).height))
    }
    setEditingHeight(false)
  }, [heightText, displayHeight, applySize, object])

  return (
    <div>
      <SectionTitle color={titleColor}>尺寸</SectionTitle>
      <div style={sizeRowStyle}>
        <div style={sizeFieldStyle}>
          <input
            type="text"
            inputMode="numeric"
            value={editingWidth ? widthText : String(displayWidth)}
            onFocus={() => {
              setWidthText(String(displayWidth))
              setEditingWidth(true)
            }}
            onChange={e => setWidthText(e.target.value.replace(/[^\d]/g, ''))}
            onBlur={commitWidth}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.currentTarget.blur()
              }
            }}
            style={inputStyle}
          />
          <span style={sizeLabelStyle}>宽 (px)</span>
        </div>
        <span style={sizeSeparatorStyle}>×</span>
        <div style={sizeFieldStyle}>
          <input
            type="text"
            inputMode="numeric"
            value={editingHeight ? heightText : String(displayHeight)}
            onFocus={() => {
              setHeightText(String(displayHeight))
              setEditingHeight(true)
            }}
            onChange={e => setHeightText(e.target.value.replace(/[^\d]/g, ''))}
            onBlur={commitHeight}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.currentTarget.blur()
              }
            }}
            style={inputStyle}
          />
          <span style={sizeLabelStyle}>高 (px)</span>
        </div>
      </div>
    </div>
  )
}

export default memo(ObjectSizeControls)
