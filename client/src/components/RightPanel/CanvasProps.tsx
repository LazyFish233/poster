import { useState, useRef } from 'react'
import * as fabric from 'fabric'
import type { CanvasSettings } from '../../pages/Editor'
import { sectionTitleRowStyle, sectionTitleBarStyle, sectionTitleTextStyle } from '../panelStyles'

const recommendedColors = [
  '#FFFFFF', '#EF4444', '#F59E0B', '#EC4899', '#A855F7', '#6366F1',
  '#64748B', '#22C55E', '#065F46', '#1E40AF', '#312E81', '#1E293B',
  '#9CA3AF', '#8B5CF6', '#06B6D4', '#10B981', '#4F46E5', '#000000',
]

interface Props {
  canvas: fabric.Canvas | null
  settings: CanvasSettings
  setSettings: React.Dispatch<React.SetStateAction<CanvasSettings>>
  autoSave: () => void
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={sectionTitleRowStyle}>
      <span style={sectionTitleBarStyle('#2563EB')} />
      <span style={sectionTitleTextStyle}>{children}</span>
    </div>
  )
}

export default function CanvasProps({ canvas: _canvas, settings, setSettings, autoSave }: Props) {
  const [bgMode, setBgMode] = useState<'color' | 'image'>(settings.bgImage ? 'image' : 'color')
  const fileRef = useRef<HTMLInputElement>(null)

  const commitChange = () => {
    autoSave()
  }

  const updateSize = (key: 'width' | 'height', val: number) => {
    if (val < 50 || val > 4000) return
    if (settings.lockRatio) {
      const ratio = settings.width / settings.height
      if (key === 'width') {
        setSettings(s => ({ ...s, width: val, height: Math.round(val / ratio) }))
      } else {
        setSettings(s => ({ ...s, width: Math.round(val * ratio), height: val }))
      }
    } else {
      setSettings(s => ({ ...s, [key]: val }))
    }
    commitChange()
  }

  const setBgColor = (color: string) => {
    setSettings(s => ({ ...s, bgColor: color, bgImage: null }))
    setBgMode('color')
    commitChange()
  }

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setSettings(s => ({ ...s, bgImage: reader.result as string }))
      setBgMode('image')
      commitChange()
    }
    reader.readAsDataURL(file)
  }

  const resetBg = () => {
    setSettings(s => ({ ...s, bgColor: '#ffffff', bgImage: null }))
    setBgMode('color')
    commitChange()
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '6px 8px',
    border: '2px solid #0F172A',
    borderRadius: '6px',
    background: '#FAFAFA',
    fontSize: '0.8rem',
    fontWeight: '600',
    textAlign: 'center',
    outline: 'none',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Title */}
      <div style={{ fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '1rem', fontWeight: '700', color: '#0F172A' }}>
        画布设置
      </div>

      {/* Canvas size */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <SectionTitle>画布尺寸</SectionTitle>
          <button
            onClick={() => setSettings(s => ({ ...s, lockRatio: !s.lockRatio }))}
            title={settings.lockRatio ? '解除比例锁定' : '锁定宽高比'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 8px',
              border: '1.5px solid #0F172A',
              borderRadius: '5px',
              background: settings.lockRatio ? '#EFF6FF' : 'white',
              color: settings.lockRatio ? '#2563EB' : '#64748B',
              fontSize: '0.72rem',
              fontWeight: '700',
              cursor: 'pointer',
              boxShadow: '1px 1px 0 #0F172A',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              {settings.lockRatio ? (
                <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" /></>
              ) : (
                <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 019.9-1" /></>
              )}
            </svg>
            {settings.lockRatio ? '已锁定' : '锁定比'}
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ flex: 1 }}>
            <input
              type="number"
              value={settings.width}
              onChange={e => updateSize('width', Number(e.target.value))}
              style={inputStyle}
            />
            <span style={{ display: 'block', fontSize: '0.68rem', color: '#94A3B8', textAlign: 'center', marginTop: '2px' }}>宽 (px)</span>
          </div>
          <span style={{ color: '#CBD5E1', fontWeight: '700', fontSize: '1rem' }}>×</span>
          <div style={{ flex: 1 }}>
            <input
              type="number"
              value={settings.height}
              onChange={e => updateSize('height', Number(e.target.value))}
              style={inputStyle}
            />
            <span style={{ display: 'block', fontSize: '0.68rem', color: '#94A3B8', textAlign: 'center', marginTop: '2px' }}>高 (px)</span>
          </div>
        </div>
      </div>

      {/* Background */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <SectionTitle>画布背景</SectionTitle>
          <button
            onClick={resetBg}
            style={{
              fontSize: '0.72rem',
              fontWeight: '700',
              color: '#2563EB',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '2px 6px',
              borderRadius: '4px',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#EFF6FF'}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}
          >
            重置背景
          </button>
        </div>

        {/* Mode tabs */}
        <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
          {(['color', 'image'] as const).map(m => (
            <button
              key={m}
              onClick={() => setBgMode(m)}
              style={{
                flex: 1,
                padding: '5px 0',
                border: '1.5px solid #0F172A',
                borderRadius: '5px',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.1s ease',
                ...(bgMode === m ? {
                  background: '#2563EB',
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
              {m === 'color' ? '纯色' : '贴图'}
            </button>
          ))}
        </div>

        {bgMode === 'color' ? (
          <>
            <div style={{ marginBottom: '10px' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '6px' }}>当前背景色</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input
                  type="color"
                  value={settings.bgColor}
                  onChange={e => setBgColor(e.target.value)}
                  style={{
                    width: '34px',
                    height: '34px',
                    border: '2px solid #0F172A',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    boxShadow: '2px 2px 0 #0F172A',
                    padding: '2px',
                  }}
                />
                <input
                  type="text"
                  value={settings.bgColor}
                  onChange={e => setBgColor(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    border: '1.5px solid #0F172A',
                    borderRadius: '6px',
                    fontSize: '0.82rem',
                    fontFamily: 'monospace',
                    fontWeight: '600',
                    outline: 'none',
                  }}
                />
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: '6px' }}>推荐颜色</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                {recommendedColors.map(c => (
                  <button
                    key={c}
                    onClick={() => setBgColor(c)}
                    title={c}
                    style={{
                      width: '22px',
                      height: '22px',
                      border: settings.bgColor === c ? '2.5px solid #2563EB' : '1.5px solid #0F172A',
                      borderRadius: '4px',
                      background: c,
                      cursor: 'pointer',
                      boxShadow: settings.bgColor === c ? '1px 1px 0 #2563EB' : '1px 1px 0 #0F172A',
                      transition: 'all 0.1s ease',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.15)' }}
                    onMouseLeave={e => { e.currentTarget.style.transform = '' }}
                  />
                ))}
              </div>
            </div>
          </>
        ) : (
          <div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleBgImageUpload} style={{ display: 'none' }} />
            <button
              onClick={() => fileRef.current?.click()}
              style={{
                width: '100%',
                padding: '10px',
                border: '2px dashed #0F172A',
                borderRadius: '8px',
                background: '#FAFAFA',
                color: '#64748B',
                fontSize: '0.82rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.1s ease',
              }}
              onMouseEnter={e => { e.currentTarget.style.border = '2px dashed #2563EB'; e.currentTarget.style.color = '#2563EB' }}
              onMouseLeave={e => { e.currentTarget.style.border = '2px dashed #0F172A'; e.currentTarget.style.color = '#64748B' }}
            >
              点击上传背景图片
            </button>
            {settings.bgImage && (
              <div style={{
                marginTop: '8px',
                border: '2px solid #0F172A',
                borderRadius: '6px',
                overflow: 'hidden',
                boxShadow: '2px 2px 0 #0F172A',
              }}>
                <img src={settings.bgImage} alt="bg" style={{ width: '100%', height: '80px', objectFit: 'cover' }} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
