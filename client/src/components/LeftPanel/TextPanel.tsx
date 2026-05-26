import * as fabric from 'fabric'
import type { EditorMode } from '../../pages/Editor'
import {
  hintBoxStyle,
  activeModeHintStyle,
  cancelBtnStyle,
  primaryActionBtnStyle,
  sectionTitleBarStyle,
  presetListStyle,
  presetBtnBaseStyle,
} from '../panelStyles'

interface Props {
  canvas: fabric.Canvas | null
  mode: EditorMode
  setMode: (m: EditorMode) => void
}

const presetsSectionStyle: React.CSSProperties = {
  marginTop: '16px',
}

const presetsHeaderStyle: React.CSSProperties = {
  fontSize: '0.75rem',
  fontWeight: '700',
  color: '#64748B',
  marginBottom: '8px',
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
}

const textPresets = [
  { label: '标题文字', style: { fontSize: '1.2rem', fontWeight: '900', color: '#0F172A' } },
  { label: '副标题', style: { fontSize: '0.95rem', fontWeight: '600', color: '#475569' } },
  { label: '正文内容', style: { fontSize: '0.8rem', fontWeight: '400', color: '#64748B' } },
]

export default function TextPanel({ canvas: _canvas, mode, setMode }: Props) {
  const addText = () => {
    if (mode === 'text') {
      setMode('select')
      return
    }
    setMode('text')
  }

  return (
    <div>
      <div style={hintBoxStyle}>
        点击按钮进入文字绘制模式，然后在画布上单击或拖拽添加文本框
      </div>

      {mode === 'text' ? (
        <div>
          <div style={activeModeHintStyle}>
            ✏️ 在画布上单击或拖拽绘制
          </div>
          <button
            onClick={() => setMode('select')}
            style={cancelBtnStyle}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '4px 4px 0 #EF4444' }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '3px 3px 0 #EF4444' }}
          >
            ✕ 取消绘制
          </button>
        </div>
      ) : (
        <button
          onClick={addText}
          style={primaryActionBtnStyle}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '4px 4px 0 #0F172A'; e.currentTarget.style.background = '#1D4ED8' }}
          onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A'; e.currentTarget.style.background = '#2563EB' }}
          onMouseDown={e => { e.currentTarget.style.transform = 'translate(2px,2px)'; e.currentTarget.style.boxShadow = '1px 1px 0 #0F172A' }}
          onMouseUp={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '4px 4px 0 #0F172A' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 7V4h16v3" /><line x1="12" y1="4" x2="12" y2="20" /><line x1="8" y1="20" x2="16" y2="20" /></svg>
          添加文本
        </button>
      )}

      <div style={presetsSectionStyle}>
        <div style={presetsHeaderStyle}>
          <span style={sectionTitleBarStyle('#2563EB')} />
          快速样式
        </div>
        <div style={presetListStyle}>
          {textPresets.map((preset, i) => (
            <button
              key={i}
              onClick={addText}
              style={{ ...presetBtnBaseStyle, ...preset.style }}
              onMouseEnter={e => { e.currentTarget.style.border = '1.5px solid #2563EB'; e.currentTarget.style.boxShadow = '2px 2px 0 #2563EB' }}
              onMouseLeave={e => { e.currentTarget.style.border = '1.5px solid #E2E8F0'; e.currentTarget.style.boxShadow = '1px 1px 0 #E2E8F0' }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
