import { useState } from 'react'

interface Props {
  zoom: number
  setZoom: (z: number) => void
}

export default function ZoomControls({ zoom, setZoom }: Props) {
  const [inputVal, setInputVal] = useState<string | null>(null)

  const handleZoom = (delta: number) => {
    setZoom(Math.min(200, Math.max(25, zoom + delta)))
  }

  const commitInput = () => {
    if (inputVal !== null) {
      const val = parseInt(inputVal)
      if (!isNaN(val)) setZoom(Math.min(200, Math.max(25, val)))
      setInputVal(null)
    }
  }

  const btnStyle: React.CSSProperties = {
    width: '28px',
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px solid #0F172A',
    borderRadius: '6px',
    background: 'white',
    boxShadow: '2px 2px 0 #0F172A',
    cursor: 'pointer',
    fontWeight: '900',
    fontSize: '1rem',
    color: '#0F172A',
    transition: 'all 0.1s ease',
    flexShrink: 0,
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      padding: '6px 12px',
      background: 'white',
      borderTop: '2px solid #E2E8F0',
    }}>
      <button
        onClick={() => handleZoom(-10)}
        style={btnStyle}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A' }}
        onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '2px 2px 0 #0F172A' }}
        onMouseDown={e => { e.currentTarget.style.transform = 'translate(1px,1px)'; e.currentTarget.style.boxShadow = '1px 1px 0 #0F172A' }}
        onMouseUp={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A' }}
      >
        −
      </button>

      <input
        type="text"
        value={inputVal !== null ? inputVal : `${zoom}`}
        onChange={e => setInputVal(e.target.value.replace(/\D/g, ''))}
        onBlur={commitInput}
        onKeyDown={e => { if (e.key === 'Enter') commitInput() }}
        style={{
          width: '58px',
          height: '28px',
          border: '2px solid #0F172A',
          borderRadius: '6px',
          textAlign: 'center',
          fontSize: '0.82rem',
          fontWeight: '700',
          outline: 'none',
          background: '#F8FAFC',
          boxShadow: '1px 1px 0 #0F172A',
        }}
        onFocus={e => { e.currentTarget.style.boxShadow = '2px 2px 0 #2563EB'; e.currentTarget.style.borderColor = '#2563EB' }}
        onBlurCapture={e => { e.currentTarget.style.boxShadow = '1px 1px 0 #0F172A'; e.currentTarget.style.borderColor = '#0F172A' }}
      />
      <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: '600', marginLeft: '-4px' }}>%</span>

      <button
        onClick={() => handleZoom(10)}
        style={btnStyle}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A' }}
        onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '2px 2px 0 #0F172A' }}
        onMouseDown={e => { e.currentTarget.style.transform = 'translate(1px,1px)'; e.currentTarget.style.boxShadow = '1px 1px 0 #0F172A' }}
        onMouseUp={e => { e.currentTarget.style.transform = 'translate(-1px,-1px)'; e.currentTarget.style.boxShadow = '3px 3px 0 #0F172A' }}
      >
        +
      </button>

      {/* Quick presets */}
      <div style={{ display: 'flex', gap: '4px', marginLeft: '4px' }}>
        {[50, 100, 150].map(v => (
          <button
            key={v}
            onClick={() => setZoom(v)}
            style={{
              padding: '3px 6px',
              border: '1.5px solid #0F172A',
              borderRadius: '4px',
              background: zoom === v ? '#2563EB' : 'white',
              color: zoom === v ? 'white' : '#64748B',
              fontSize: '0.7rem',
              fontWeight: '700',
              cursor: 'pointer',
              boxShadow: zoom === v ? '1px 1px 0 #0F172A' : 'none',
              transition: 'all 0.1s ease',
            }}
          >
            {v}%
          </button>
        ))}
      </div>
    </div>
  )
}
