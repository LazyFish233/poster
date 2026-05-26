import { useState } from 'react'
import * as fabric from 'fabric'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import OssSettings from './Settings/OssSettings'
import { exportCanvasToPng } from '../utils/exportPng'
import type { CanvasSettings } from '../pages/Editor'

interface Props {
  canvas: fabric.Canvas | null
  settings: CanvasSettings
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

export default function Toolbar({ canvas, settings, canUndo, canRedo, onUndo, onRedo }: Props) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [showSettings, setShowSettings] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const handleDownload = () => {
    if (!canvas) return
    exportCanvasToPng(canvas, {
      filename: `poster-${Date.now()}.png`,
      width: settings.width,
      height: settings.height,
      multiplier: 2,
    })
  }

  const toolbarBtnStyle = (disabled?: boolean): React.CSSProperties => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '34px',
    height: '34px',
    border: '2px solid #0F172A',
    borderRadius: '8px',
    background: disabled ? '#F1F5F9' : 'white',
    boxShadow: disabled ? 'none' : '2px 2px 0 #0F172A',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.35 : 1,
    transition: 'all 0.1s ease',
    color: '#0F172A',
    flexShrink: 0,
  })

  return (
    <header style={{
      height: '52px',
      background: 'white',
      borderBottom: '2.5px solid #0F172A',
      display: 'flex',
      alignItems: 'center',
      padding: '0 16px',
      gap: '10px',
      flexShrink: 0,
      zIndex: 50,
      boxShadow: '0 2px 0 #0F172A',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '8px' }}>
        <div style={{
          background: '#2563EB',
          border: '2.5px solid #0F172A',
          borderRadius: '8px',
          boxShadow: '2px 2px 0 #0F172A',
          width: '34px',
          height: '34px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}>
          <svg width="22" height="22" viewBox="0 0 36 36">
            <text x="18" y="27" fontFamily="Arial Black, Arial" fontSize="22" fontWeight="900" fill="white" textAnchor="middle">P</text>
          </svg>
        </div>
        <span style={{
          fontFamily: "'ZCOOL KuaiLe', cursive",
          fontSize: '1.1rem',
          fontWeight: '700',
          color: '#0F172A',
          whiteSpace: 'nowrap',
        }}>在线海报设计</span>
        <span style={{
          background: '#F59E0B',
          border: '1.5px solid #0F172A',
          borderRadius: '4px',
          padding: '1px 6px',
          fontSize: '0.65rem',
          fontWeight: '700',
          color: '#0F172A',
          boxShadow: '1px 1px 0 #0F172A',
          letterSpacing: '0.05em',
        }}>BETA</span>
      </div>

      {/* Divider */}
      <div style={{ width: '1px', height: '24px', background: '#E2E8F0', flexShrink: 0 }} />

      {/* Undo */}
      <button
        onClick={onUndo}
        disabled={!canUndo}
        title="撤销 (Ctrl+Z)"
        style={toolbarBtnStyle(!canUndo)}
        onMouseEnter={e => { if (canUndo) { (e.target as HTMLElement).closest('button')!.style.transform = 'translate(-1px,-1px)'; (e.target as HTMLElement).closest('button')!.style.boxShadow = '3px 3px 0 #0F172A' } }}
        onMouseLeave={e => { (e.target as HTMLElement).closest('button')!.style.transform = ''; (e.target as HTMLElement).closest('button')!.style.boxShadow = canUndo ? '2px 2px 0 #0F172A' : 'none' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 14 4 9 9 4" /><path d="M20 20v-7a4 4 0 00-4-4H4" />
        </svg>
      </button>

      {/* Redo */}
      <button
        onClick={onRedo}
        disabled={!canRedo}
        title="重做 (Ctrl+Y)"
        style={toolbarBtnStyle(!canRedo)}
        onMouseEnter={e => { if (canRedo) { (e.target as HTMLElement).closest('button')!.style.transform = 'translate(-1px,-1px)'; (e.target as HTMLElement).closest('button')!.style.boxShadow = '3px 3px 0 #0F172A' } }}
        onMouseLeave={e => { (e.target as HTMLElement).closest('button')!.style.transform = ''; (e.target as HTMLElement).closest('button')!.style.boxShadow = canRedo ? '2px 2px 0 #0F172A' : 'none' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 14 20 9 15 4" /><path d="M4 20v-7a4 4 0 014-4h12" />
        </svg>
      </button>

      <div style={{ flex: 1 }} />

      {/* Settings button */}
      <button
        onClick={() => setShowSettings(true)}
        title="服务配置"
        style={{
          ...toolbarBtnStyle(),
          background: '#F8FAFC',
        }}
        onMouseEnter={e => { (e.target as HTMLElement).closest('button')!.style.transform = 'translate(-1px,-1px)'; (e.target as HTMLElement).closest('button')!.style.boxShadow = '3px 3px 0 #0F172A' }}
        onMouseLeave={e => { (e.target as HTMLElement).closest('button')!.style.transform = ''; (e.target as HTMLElement).closest('button')!.style.boxShadow = '2px 2px 0 #0F172A' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
        </svg>
      </button>

      {/* Logout */}
      <button
        onClick={handleLogout}
        style={{
          padding: '6px 12px',
          border: '2px solid #0F172A',
          borderRadius: '8px',
          background: 'white',
          boxShadow: '2px 2px 0 #0F172A',
          fontSize: '0.82rem',
          fontWeight: '700',
          color: '#0F172A',
          cursor: 'pointer',
          transition: 'all 0.1s ease',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => { (e.currentTarget.style.transform = 'translate(-1px,-1px)'); e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A' }}
        onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '2px 2px 0 #0F172A' }}
      >
        退出登录
      </button>

      {/* Download button */}
      <button
        onClick={handleDownload}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 16px',
          background: '#2563EB',
          border: '2.5px solid #0F172A',
          borderRadius: '8px',
          boxShadow: '3px 3px 0 #0F172A',
          color: 'white',
          fontFamily: "'ZCOOL KuaiLe', cursive",
          fontSize: '0.95rem',
          fontWeight: '700',
          cursor: 'pointer',
          transition: 'all 0.1s ease',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '4px 4px 0 #0F172A'; e.currentTarget.style.background = '#1D4ED8' }}
        onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A'; e.currentTarget.style.background = '#2563EB' }}
        onMouseDown={e => { e.currentTarget.style.transform = 'translate(2px,2px)'; e.currentTarget.style.boxShadow = '1px 1px 0 #0F172A' }}
        onMouseUp={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '4px 4px 0 #0F172A' }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        下载 PNG
      </button>

      {showSettings && <OssSettings onClose={() => setShowSettings(false)} />}
    </header>
  )
}
