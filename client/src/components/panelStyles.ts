/** Shared static styles for left/right panel components. */

export const sectionTitleRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  marginBottom: '8px',
}

export const sectionTitleBarStyle = (color: string): React.CSSProperties => ({
  display: 'inline-block',
  width: '3px',
  height: '14px',
  background: color,
  borderRadius: '2px',
  flexShrink: 0,
})

export const sectionTitleTextStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  fontWeight: '700',
  color: '#0F172A',
}

export const hintBoxStyle: React.CSSProperties = {
  marginBottom: '12px',
  padding: '8px 10px',
  background: 'linear-gradient(135deg, #EFF6FF, #F0FDF4)',
  border: '1.5px solid #E2E8F0',
  borderRadius: '8px',
  fontSize: '0.78rem',
  color: '#475569',
  lineHeight: '1.5',
}

export const activeModeHintStyle: React.CSSProperties = {
  background: '#EFF6FF',
  border: '1.5px solid #2563EB',
  borderRadius: '6px',
  padding: '8px',
  fontSize: '0.78rem',
  color: '#1D4ED8',
  fontWeight: '600',
  textAlign: 'center',
  marginBottom: '8px',
}

export const cancelBtnStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 0',
  background: 'white',
  border: '2.5px solid #EF4444',
  borderRadius: '8px',
  color: '#EF4444',
  fontWeight: '700',
  fontSize: '0.88rem',
  fontFamily: "'ZCOOL KuaiLe', cursive",
  cursor: 'pointer',
  boxShadow: '3px 3px 0 #EF4444',
  transition: 'all 0.1s ease',
}

export const primaryActionBtnStyle: React.CSSProperties = {
  width: '100%',
  padding: '11px 0',
  background: '#2563EB',
  border: '2.5px solid #0F172A',
  borderRadius: '10px',
  color: 'white',
  fontWeight: '700',
  fontSize: '0.95rem',
  fontFamily: "'ZCOOL KuaiLe', cursive",
  cursor: 'pointer',
  boxShadow: '3px 3px 0 #0F172A',
  transition: 'all 0.1s ease',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
}

export const categoryTabsRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: '4px',
  marginBottom: '10px',
}

export const shapeGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '6px',
}

export const presetListStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '5px',
}

export const presetBtnBaseStyle: React.CSSProperties = {
  width: '100%',
  padding: '7px 10px',
  background: 'white',
  border: '1.5px solid #E2E8F0',
  borderRadius: '6px',
  cursor: 'pointer',
  transition: 'all 0.1s ease',
  textAlign: 'left',
  boxShadow: '1px 1px 0 #E2E8F0',
}
