import { useState } from 'react'
import * as fabric from 'fabric'
import { notifyObjectModified } from '../../utils/canvasHistory'
import ObjectSizeControls from './ObjectSizeControls'
import { sectionTitleRowStyle, sectionTitleBarStyle, sectionTitleTextStyle } from '../panelStyles'

const recommendedColors = [
  '#FFFFFF', '#EF4444', '#F59E0B', '#EC4899', '#A855F7', '#6366F1',
  '#64748B', '#22C55E', '#065F46', '#1E40AF', '#312E81', '#1E293B',
  '#9CA3AF', '#8B5CF6', '#06B6D4', '#10B981', '#4F46E5', '#000000',
]

interface Props {
  canvas: fabric.Canvas
  object: fabric.FabricObject
}

function SectionTitle({ children, color = '#EC4899' }: { children: React.ReactNode; color?: string }) {
  return (
    <div style={sectionTitleRowStyle}>
      <span style={sectionTitleBarStyle(color)} />
      <span style={sectionTitleTextStyle}>{children}</span>
    </div>
  )
}

function ComicToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div
      onClick={() => onChange(!value)}
      style={{
        width: '40px', height: '20px',
        border: '2px solid #0F172A', borderRadius: '12px',
        background: value ? '#EC4899' : '#E2E8F0',
        cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute', top: '1px', left: value ? '19px' : '1px',
        width: '14px', height: '14px',
        background: 'white', border: '1.5px solid #0F172A', borderRadius: '50%',
        transition: 'left 0.15s', boxShadow: '1px 1px 0 #0F172A',
      }} />
    </div>
  )
}

export default function ShapeProps({ canvas, object: obj }: Props) {
  const [, forceUpdate] = useState(0)
  const refresh = () => forceUpdate(n => n + 1)

  const getFill = (): string => {
    if (obj instanceof fabric.Group) {
      const first = obj.getObjects()[0]
      return (first?.fill as string) || '#3B82F6'
    }
    return (obj.fill as string) || '#3B82F6'
  }

  const setFill = (color: string) => {
    if (obj instanceof fabric.Group) {
      obj.getObjects().forEach(o => {
        if (o.fill && o.fill !== 'none' && o.fill !== 'transparent') {
          o.set('fill', color)
        }
      })
    } else {
      obj.set('fill', color)
    }
    canvas.renderAll(); notifyObjectModified(canvas, obj); refresh()
  }

  const hasStroke = !!obj.stroke && obj.stroke !== 'transparent'
  const toggleStroke = () => {
    obj.set(hasStroke ? { stroke: undefined, strokeWidth: 0 } : { stroke: '#000000', strokeWidth: 2 })
    canvas.renderAll(); notifyObjectModified(canvas, obj); refresh()
  }

  const hasShadow = !!obj.shadow
  const toggleShadow = () => {
    obj.shadow = hasShadow ? null : new fabric.Shadow({ color: '#000000', blur: 4, offsetX: 3, offsetY: 3 })
    canvas.renderAll(); notifyObjectModified(canvas, obj); refresh()
  }
  const shadow = obj.shadow as fabric.Shadow | null

  const alignOnCanvas = (type: string) => {
    const cw = canvas.getWidth() / canvas.getZoom()
    const ch = canvas.getHeight() / canvas.getZoom()
    const bound = obj.getBoundingRect()
    switch (type) {
      case 'h-left': obj.set('left', 0); break
      case 'h-center': obj.set('left', (cw - bound.width) / 2); break
      case 'h-right': obj.set('left', cw - bound.width); break
      case 'v-top': obj.set('top', 0); break
      case 'v-center': obj.set('top', (ch - bound.height) / 2); break
      case 'v-bottom': obj.set('top', ch - bound.height); break
    }
    canvas.renderAll(); notifyObjectModified(canvas, obj); refresh()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '1rem', fontWeight: '700', color: '#0F172A' }}>
        图形属性
      </div>

      <ObjectSizeControls canvas={canvas} object={obj} titleColor="#EC4899" />

      {/* Fill color */}
      <div>
        <SectionTitle>填充颜色</SectionTitle>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <input
            type="color" value={getFill()} onChange={e => setFill(e.target.value)}
            style={{ width: '34px', height: '34px', border: '2px solid #0F172A', borderRadius: '6px', cursor: 'pointer', boxShadow: '2px 2px 0 #0F172A', padding: '2px' }}
          />
          <input
            type="text" value={getFill()} onChange={e => setFill(e.target.value)}
            style={{ flex: 1, padding: '6px 8px', border: '1.5px solid #0F172A', borderRadius: '6px', fontSize: '0.82rem', fontFamily: 'monospace', fontWeight: '600', outline: 'none' }}
          />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
          {recommendedColors.map(c => (
            <button
              key={c} onClick={() => setFill(c)} title={c}
              style={{
                width: '22px', height: '22px',
                border: getFill() === c ? '2.5px solid #EC4899' : '1.5px solid #0F172A',
                borderRadius: '4px', background: c, cursor: 'pointer',
                boxShadow: getFill() === c ? '1px 1px 0 #EC4899' : '1px 1px 0 #0F172A',
                transition: 'all 0.1s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.15)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = '' }}
            />
          ))}
        </div>
      </div>

      {/* Stroke */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: hasStroke ? '8px' : '0' }}>
          <SectionTitle>描边</SectionTitle>
          <ComicToggle value={hasStroke} onChange={toggleStroke} />
        </div>
        {hasStroke && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', width: '32px' }}>颜色</span>
              <input type="color" value={(obj.stroke as string) || '#000000'} onChange={e => { obj.set('stroke', e.target.value); canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ width: '30px', height: '24px', border: '1.5px solid #0F172A', borderRadius: '4px', cursor: 'pointer' }} />
              <span style={{ fontSize: '0.75rem', fontWeight: '600' }}>{obj.stroke as string || '#000000'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', width: '32px' }}>粗细</span>
              <input type="range" min={1} max={20} value={obj.strokeWidth || 2} onChange={e => { obj.set('strokeWidth', Number(e.target.value)); canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ flex: 1 }} />
              <span style={{ fontSize: '0.75rem', width: '24px', textAlign: 'center', fontWeight: '600' }}>{obj.strokeWidth || 2}</span>
            </div>
          </div>
        )}
      </div>

      {/* Shadow */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: hasShadow ? '8px' : '0' }}>
          <SectionTitle color='#F59E0B'>阴影</SectionTitle>
          <ComicToggle value={hasShadow} onChange={toggleShadow} />
        </div>
        {hasShadow && shadow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', width: '32px' }}>颜色</span>
              <input type="color" value={shadow.color || '#000000'} onChange={e => { shadow.color = e.target.value; canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ width: '30px', height: '24px', border: '1.5px solid #0F172A', borderRadius: '4px', cursor: 'pointer' }} />
            </div>
            {[
              { label: '水平', key: 'offsetX', min: -20, max: 20, val: shadow.offsetX || 0 },
              { label: '垂直', key: 'offsetY', min: -20, max: 20, val: shadow.offsetY || 0 },
              { label: '模糊', key: 'blur', min: 0, max: 30, val: shadow.blur || 0 },
            ].map(row => (
              <div key={row.key} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748B', width: '32px' }}>{row.label}</span>
                <input type="range" min={row.min} max={row.max} value={row.val} onChange={e => { (shadow as any)[row.key] = Number(e.target.value); canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ flex: 1 }} />
                <span style={{ fontSize: '0.75rem', width: '24px', textAlign: 'center', fontWeight: '600' }}>{row.val}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Layout */}
      <div>
        <SectionTitle color='#2563EB'>排版对齐</SectionTitle>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {[
            { type: 'h-left', title: '左对齐', path: 'M3 3v18M7 12h14M7 6h10M7 18h10' },
            { type: 'h-center', title: '水平居中', path: 'M12 3v18M4 12h16M6 6h12M6 18h12' },
            { type: 'h-right', title: '右对齐', path: 'M21 3v18M3 12h14M7 6h10M3 18h14' },
            { type: 'v-top', title: '顶部对齐', path: 'M3 3h18M12 7v14M6 7v10M18 7v10' },
            { type: 'v-center', title: '垂直居中', path: 'M3 12h18M12 4v16M6 6v12M18 6v12' },
            { type: 'v-bottom', title: '底部对齐', path: 'M3 21h18M12 3v14M6 7v10M18 7v10' },
          ].map(a => (
            <button
              key={a.type} onClick={() => alignOnCanvas(a.type)} title={a.title}
              style={{
                width: '28px', height: '28px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '1.5px solid #0F172A', borderRadius: '5px',
                background: 'white', boxShadow: '1px 1px 0 #0F172A',
                cursor: 'pointer', transition: 'all 0.1s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = '#FFF0F9'; e.currentTarget.style.transform = 'translate(-1px,-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'white'; e.currentTarget.style.transform = '' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d={a.path} />
              </svg>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
