import { useState, useRef } from 'react'
import * as fabric from 'fabric'
import { notifyObjectModified } from '../../utils/canvasHistory'
import ObjectSizeControls from './ObjectSizeControls'
import { sectionTitleRowStyle, sectionTitleBarStyle, sectionTitleTextStyle } from '../panelStyles'

interface Props {
  canvas: fabric.Canvas
  object: fabric.FabricImage
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={sectionTitleRowStyle}>
      <span style={sectionTitleBarStyle('#10B981')} />
      <span style={sectionTitleTextStyle}>{children}</span>
    </div>
  )
}

function ComicToggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div
      onClick={() => onChange(!value)}
      style={{
        width: '40px',
        height: '20px',
        border: '2px solid #0F172A',
        borderRadius: '12px',
        background: value ? '#2563EB' : '#E2E8F0',
        cursor: 'pointer',
        position: 'relative',
        transition: 'background 0.2s',
        flexShrink: 0,
      }}
    >
      <div style={{
        position: 'absolute',
        top: '1px',
        left: value ? '19px' : '1px',
        width: '14px',
        height: '14px',
        background: 'white',
        border: '1.5px solid #0F172A',
        borderRadius: '50%',
        transition: 'left 0.15s',
        boxShadow: '1px 1px 0 #0F172A',
      }} />
    </div>
  )
}

export default function ImageProps({ canvas, object: obj }: Props) {
  const [, forceUpdate] = useState(0)
  const refresh = () => forceUpdate(n => n + 1)
  const fileRef = useRef<HTMLInputElement>(null)

  const replaceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const imgEl = new Image()
      imgEl.onload = () => {
        obj.setElement(imgEl)
        obj.set({
          scaleX: (obj.width! * (obj.scaleX || 1)) / imgEl.width,
          scaleY: (obj.height! * (obj.scaleY || 1)) / imgEl.height,
        })
        canvas.renderAll()
        notifyObjectModified(canvas, obj)
        refresh()
      }
      imgEl.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }

  const flipH = () => { obj.set('flipX', !obj.flipX); canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }
  const flipV = () => { obj.set('flipY', !obj.flipY); canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }

  const hasStroke = !!obj.stroke && obj.stroke !== 'transparent'
  const toggleStroke = () => {
    if (hasStroke) {
      obj.set({ stroke: undefined, strokeWidth: 0 })
    } else {
      obj.set({ stroke: '#000000', strokeWidth: 2 })
    }
    canvas.renderAll(); notifyObjectModified(canvas, obj); refresh()
  }

  const hasShadow = !!obj.shadow
  const toggleShadow = () => {
    if (hasShadow) {
      obj.shadow = null
    } else {
      obj.shadow = new fabric.Shadow({ color: 'rgba(0,0,0,0.4)', blur: 8, offsetX: 4, offsetY: 4 })
    }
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

  const thumbSrc = (obj.getElement() as HTMLImageElement)?.src || ''

  const smallBtnStyle: React.CSSProperties = {
    flex: 1,
    padding: '5px 0',
    background: 'white',
    border: '2px solid #0F172A',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '2px 2px 0 #0F172A',
    transition: 'all 0.1s ease',
    color: '#0F172A',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Title */}
      <div style={{ fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '1rem', fontWeight: '700', color: '#0F172A' }}>
        图片属性
      </div>

      <ObjectSizeControls canvas={canvas} object={obj} titleColor="#10B981" />

      {/* Thumbnail */}
      {thumbSrc && (
        <div style={{
          border: '2px solid #0F172A',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '2px 2px 0 #0F172A',
        }}>
          <img src={thumbSrc} alt="" style={{ width: '100%', height: '80px', objectFit: 'contain', background: '#F8FAFC' }} />
        </div>
      )}

      {/* Replace */}
      <input ref={fileRef} type="file" accept="image/*" onChange={replaceImage} style={{ display: 'none' }} />
      <button
        onClick={() => fileRef.current?.click()}
        style={{
          width: '100%',
          padding: '7px',
          background: '#EFF6FF',
          border: '2px solid #2563EB',
          borderRadius: '8px',
          color: '#2563EB',
          fontSize: '0.82rem',
          fontWeight: '700',
          cursor: 'pointer',
          boxShadow: '2px 2px 0 #2563EB',
          transition: 'all 0.1s ease',
        }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '3px 3px 0 #2563EB' }}
        onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '2px 2px 0 #2563EB' }}
      >
        🔄 替换图片
      </button>

      {/* Flip - Fixed labels: 水平翻转 and 垂直翻转 */}
      <div>
        <SectionTitle>翻转</SectionTitle>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={flipH}
            style={{ ...smallBtnStyle }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A' }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '2px 2px 0 #0F172A' }}
          >
            水平翻转
          </button>
          <button
            onClick={flipV}
            style={{ ...smallBtnStyle }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A' }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '2px 2px 0 #0F172A' }}
          >
            垂直翻转
          </button>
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
              <span style={{ fontSize: '0.75rem', color: '#0F172A', fontWeight: '600' }}>{obj.stroke as string || '#000000'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', width: '32px' }}>粗细</span>
              <input type="range" min={1} max={20} value={obj.strokeWidth || 1} onChange={e => { obj.set('strokeWidth', Number(e.target.value)); canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ flex: 1 }} />
              <span style={{ fontSize: '0.75rem', width: '24px', textAlign: 'center', fontWeight: '600' }}>{obj.strokeWidth || 1}</span>
            </div>
          </div>
        )}
      </div>

      {/* Shadow */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: hasShadow ? '8px' : '0' }}>
          <SectionTitle>阴影</SectionTitle>
          <ComicToggle value={hasShadow} onChange={toggleShadow} />
        </div>
        {hasShadow && shadow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '8px', background: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', width: '32px' }}>颜色</span>
              <input type="color" value={shadow.color?.startsWith('rgba') ? '#000000' : (shadow.color || '#000000')} onChange={e => { shadow.color = e.target.value; canvas.renderAll(); notifyObjectModified(canvas, obj); refresh() }} style={{ width: '30px', height: '24px', border: '1.5px solid #0F172A', borderRadius: '4px', cursor: 'pointer' }} />
            </div>
            {[
              { label: '水平', key: 'offsetX', min: -20, max: 20, val: shadow.offsetX },
              { label: '垂直', key: 'offsetY', min: -20, max: 20, val: shadow.offsetY },
              { label: '模糊', key: 'blur', min: 0, max: 30, val: shadow.blur },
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

      {/* Layout alignment */}
      <div>
        <SectionTitle>排版对齐</SectionTitle>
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
              key={a.type}
              onClick={() => alignOnCanvas(a.type)}
              title={a.title}
              style={{
                width: '28px',
                height: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #0F172A',
                borderRadius: '5px',
                background: 'white',
                boxShadow: '1px 1px 0 #0F172A',
                cursor: 'pointer',
                transition: 'all 0.1s ease',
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
