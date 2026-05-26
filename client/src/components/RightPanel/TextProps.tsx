import { useState, useEffect } from 'react'
import * as fabric from 'fabric'
import { notifyObjectModified } from '../../utils/canvasHistory'
import { sectionTitleRowStyle, sectionTitleBarStyle, sectionTitleTextStyle } from '../panelStyles'

const fonts = ['微软雅黑', 'Arial', 'Georgia', 'Courier New', 'ZCOOL KuaiLe', 'Noto Sans SC']

interface Props {
  canvas: fabric.Canvas
  object: fabric.IText
}

function SectionTitle({ children, color = '#2563EB' }: { children: React.ReactNode; color?: string }) {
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
        background: value ? '#2563EB' : '#E2E8F0',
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

const alignIcons = {
  left: <><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="15" y2="12" /><line x1="3" y1="18" x2="18" y2="18" /></>,
  center: <><line x1="3" y1="6" x2="21" y2="6" /><line x1="6" y1="12" x2="18" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /></>,
  right: <><line x1="3" y1="6" x2="21" y2="6" /><line x1="9" y1="12" x2="21" y2="12" /><line x1="6" y1="18" x2="21" y2="18" /></>,
}

export default function TextProps({ canvas, object: obj }: Props) {
  const [, forceUpdate] = useState(0)
  const refresh = () => forceUpdate(n => n + 1)

  useEffect(() => {
    const onChange = () => refresh()
    canvas.on('object:modified', onChange)
    canvas.on('text:changed', onChange)
    return () => { canvas.off('object:modified', onChange); canvas.off('text:changed', onChange) }
  }, [canvas])

  const update = (props: Record<string, any>) => {
    obj.set(props)
    canvas.renderAll()
    notifyObjectModified(canvas, obj)
    refresh()
  }

  const hasShadow = !!obj.shadow
  const toggleShadow = () => {
    obj.shadow = hasShadow ? null : new fabric.Shadow({ color: '#000000', blur: 4, offsetX: 2, offsetY: 2 })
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

  const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '8px' }
  const labelStyle: React.CSSProperties = { fontSize: '0.75rem', color: '#64748B', width: '36px', flexShrink: 0 }
  const numInputStyle: React.CSSProperties = {
    width: '52px', padding: '4px 6px', border: '1.5px solid #0F172A',
    borderRadius: '5px', fontSize: '0.78rem', fontWeight: '600', textAlign: 'center', outline: 'none', background: '#FAFAFA',
  }

  const styleBtnStyle = (active: boolean): React.CSSProperties => ({
    width: '30px', height: '30px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    border: '2px solid #0F172A', borderRadius: '6px',
    background: active ? '#2563EB' : 'white',
    color: active ? 'white' : '#0F172A',
    boxShadow: active ? '2px 2px 0 #0F172A' : '1px 1px 0 #0F172A',
    cursor: 'pointer', fontWeight: '900', fontSize: '0.85rem',
    transition: 'all 0.1s ease',
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Title */}
      <div style={{ fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '1rem', fontWeight: '700', color: '#0F172A' }}>
        文本属性
      </div>

      {/* Font */}
      <div>
        <SectionTitle>文字样式</SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* Font family */}
          <div style={rowStyle}>
            <span style={labelStyle}>字体</span>
            <select
              value={obj.fontFamily || '微软雅黑'}
              onChange={e => update({ fontFamily: e.target.value })}
              style={{
                flex: 1, padding: '5px 8px',
                border: '1.5px solid #0F172A', borderRadius: '6px',
                fontSize: '0.78rem', fontWeight: '600', outline: 'none',
                background: 'white', boxShadow: '1px 1px 0 #0F172A',
              }}
            >
              {fonts.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>

          {/* Font size + color */}
          <div style={rowStyle}>
            <span style={labelStyle}>字号</span>
            <input
              type="number" value={obj.fontSize || 20}
              onChange={e => update({ fontSize: Number(e.target.value) })}
              min={8} max={200}
              style={{ ...numInputStyle, width: '60px' }}
            />
            <span style={labelStyle}>颜色</span>
            <input
              type="color" value={(obj.fill as string) || '#000000'}
              onChange={e => update({ fill: e.target.value })}
              style={{ width: '30px', height: '30px', border: '2px solid #0F172A', borderRadius: '5px', cursor: 'pointer', boxShadow: '1px 1px 0 #0F172A' }}
            />
          </div>

          {/* Style buttons */}
          <div style={rowStyle}>
            <span style={labelStyle}>样式</span>
            <div style={{ display: 'flex', gap: '5px' }}>
              <button style={styleBtnStyle(obj.fontWeight === 'bold')} onClick={() => update({ fontWeight: obj.fontWeight === 'bold' ? 'normal' : 'bold' })}>B</button>
              <button style={{ ...styleBtnStyle(obj.fontStyle === 'italic'), fontStyle: 'italic' }} onClick={() => update({ fontStyle: obj.fontStyle === 'italic' ? 'normal' : 'italic' })}>I</button>
              <button style={{ ...styleBtnStyle(!!obj.underline), textDecoration: 'underline' }} onClick={() => update({ underline: !obj.underline })}>U</button>
              <button style={{ ...styleBtnStyle(!!obj.linethrough), textDecoration: 'line-through' }} onClick={() => update({ linethrough: !obj.linethrough })}>S</button>
            </div>
          </div>

          {/* Text align */}
          <div style={rowStyle}>
            <span style={labelStyle}>对齐</span>
            <div style={{ display: 'flex', gap: '5px' }}>
              {(['left', 'center', 'right'] as const).map(a => (
                <button
                  key={a}
                  onClick={() => update({ textAlign: a })}
                  style={styleBtnStyle(obj.textAlign === a)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {alignIcons[a]}
                  </svg>
                </button>
              ))}
            </div>
          </div>

          {/* Char spacing */}
          <div style={rowStyle}>
            <span style={labelStyle}>字间距</span>
            <input type="range" min={-200} max={800} value={obj.charSpacing || 0} onChange={e => update({ charSpacing: Number(e.target.value) })} style={{ flex: 1 }} />
            <input type="number" value={obj.charSpacing || 0} onChange={e => update({ charSpacing: Number(e.target.value) })} style={numInputStyle} />
          </div>

          {/* Line height */}
          <div style={rowStyle}>
            <span style={labelStyle}>行间距</span>
            <input type="range" min={0.5} max={3} step={0.1} value={obj.lineHeight || 1} onChange={e => update({ lineHeight: Number(e.target.value) })} style={{ flex: 1 }} />
            <input type="number" value={obj.lineHeight || 1} step={0.1} onChange={e => update({ lineHeight: Number(e.target.value) })} style={numInputStyle} />
          </div>

          {/* Opacity */}
          <div style={rowStyle}>
            <span style={labelStyle}>透明度</span>
            <input type="range" min={0} max={100} value={Math.round((obj.opacity ?? 1) * 100)} onChange={e => update({ opacity: Number(e.target.value) / 100 })} style={{ flex: 1 }} />
            <input type="number" value={Math.round((obj.opacity ?? 1) * 100)} onChange={e => update({ opacity: Number(e.target.value) / 100 })} style={numInputStyle} />
          </div>
        </div>
      </div>

      {/* Shadow */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: hasShadow ? '8px' : '0' }}>
          <SectionTitle color='#EC4899'>阴影</SectionTitle>
          <ComicToggle value={hasShadow} onChange={toggleShadow} />
        </div>
        {hasShadow && shadow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
            <div style={rowStyle}>
              <span style={labelStyle}>颜色</span>
              <input type="color" value={shadow.color || '#000000'} onChange={e => { shadow.color = e.target.value; canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ width: '30px', height: '24px', border: '1.5px solid #0F172A', borderRadius: '4px', cursor: 'pointer' }} />
            </div>
            {[
              { label: '水平', key: 'offsetX', min: -20, max: 20, val: shadow.offsetX || 0 },
              { label: '垂直', key: 'offsetY', min: -20, max: 20, val: shadow.offsetY || 0 },
              { label: '模糊', key: 'blur', min: 0, max: 30, val: shadow.blur || 0 },
            ].map(row => (
              <div key={row.key} style={rowStyle}>
                <span style={labelStyle}>{row.label}</span>
                <input type="range" min={row.min} max={row.max} value={row.val} onChange={e => { (shadow as any)[row.key] = Number(e.target.value); canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ flex: 1 }} />
                <span style={{ fontSize: '0.75rem', width: '24px', textAlign: 'center', fontWeight: '600' }}>{row.val}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Layout alignment */}
      <div>
        <SectionTitle color='#10B981'>排版对齐</SectionTitle>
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
              onMouseEnter={e => { e.currentTarget.style.background = '#EFF6FF'; e.currentTarget.style.transform = 'translate(-1px,-1px)' }}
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
