import { memo } from 'react'
import * as fabric from 'fabric'
import type { EditorMode, ActivePanel } from '../../pages/Editor'
import TextPanel from './TextPanel'
import ShapePanel from './ShapePanel'
import ImagePanel from './ImagePanel'

const tabs: { key: ActivePanel; label: string; icon: React.ReactNode }[] = [
  {
    key: 'text', label: '文本',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 7V4h16v3" /><line x1="12" y1="4" x2="12" y2="20" /><line x1="8" y1="20" x2="16" y2="20" /></svg>,
  },
  {
    key: 'shape', label: '形状',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>,
  },
  {
    key: 'image', label: '图片',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" /></svg>,
  },
]

const tabColors: Record<string, { active: string }> = {
  text: { active: '#2563EB' },
  shape: { active: '#EC4899' },
  image: { active: '#10B981' },
}

const rootStyle: React.CSSProperties = {
  display: 'flex',
  flexShrink: 0,
  height: '100%',
}

const tabBarStyle: React.CSSProperties = {
  width: '56px',
  background: '#F8FAFC',
  borderRight: '2px solid #E2E8F0',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  paddingTop: '12px',
  gap: '6px',
}

const tabButtonBaseStyle: React.CSSProperties = {
  width: '44px',
  height: '52px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '3px',
  border: '2px solid #0F172A',
  borderRadius: '10px',
  cursor: 'pointer',
  transition: 'all 0.1s ease',
  fontFamily: "'ZCOOL KuaiLe', cursive",
  fontSize: '0.7rem',
  fontWeight: '700',
}

const tabButtonInactiveStyle: React.CSSProperties = {
  background: 'white',
  color: '#64748B',
  boxShadow: '1px 1px 0 #0F172A',
}

const panelContentStyle: React.CSSProperties = {
  width: '210px',
  background: '#FAFBFF',
  borderRight: '2px solid #E2E8F0',
  overflowY: 'auto',
  padding: '12px',
}

interface Props {
  canvas: fabric.Canvas | null
  activePanel: ActivePanel
  setActivePanel: (p: ActivePanel) => void
  mode: EditorMode
  setMode: (m: EditorMode) => void
}

function LeftPanel({ canvas, activePanel, setActivePanel, mode, setMode }: Props) {
  return (
    <div style={rootStyle}>
      <div style={tabBarStyle}>
        {tabs.map(tab => {
          const isActive = activePanel === tab.key
          const colors = tabColors[tab.key]
          return (
            <button
              key={tab.key}
              onClick={() => setActivePanel(tab.key)}
              title={tab.label}
              style={{
                ...tabButtonBaseStyle,
                ...(isActive ? {
                  background: colors.active,
                  color: 'white',
                  boxShadow: '2px 2px 0 #0F172A',
                  transform: 'translate(-1px,-1px)',
                } : tabButtonInactiveStyle),
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          )
        })}
      </div>

      <div style={panelContentStyle}>
        <div style={{ display: activePanel === 'text' ? 'block' : 'none' }}>
          <TextPanel canvas={canvas} mode={mode} setMode={setMode} />
        </div>
        <div style={{ display: activePanel === 'shape' ? 'block' : 'none' }}>
          <ShapePanel canvas={canvas} mode={mode} setMode={setMode} />
        </div>
        <div style={{ display: activePanel === 'image' ? 'block' : 'none' }}>
          {activePanel === 'image' && <ImagePanel canvas={canvas} />}
        </div>
      </div>
    </div>
  )
}

export default memo(LeftPanel)
