import { useState, useEffect } from 'react'
import request from '../../api/request'

interface SettingsResponse {
  settings: Record<string, string>
  writable: boolean
}

export default function OssSettings({ onClose }: { onClose: () => void }) {
  const [settings, setSettings] = useState<Record<string, string>>({
    oss_region: '',
    oss_sts_region: '',
    oss_bucket: '',
    oss_access_key: '',
    oss_access_secret: '',
    oss_sts_role_arn: '',
    bailian_api_key: '',
  })
  const [writable, setWritable] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    request.get('/settings').then((res: { data: SettingsResponse }) => {
      if (res.data?.settings) setSettings(s => ({ ...s, ...res.data.settings }))
      setWritable(Boolean(res.data?.writable))
    }).catch(() => {})
  }, [])

  const handleSave = async () => {
    if (!writable) return
    setSaving(true)
    setMsg('')
    try {
      const payload: Record<string, string> = {}
      for (const [key, value] of Object.entries(settings)) {
        const trimmed = value.trim()
        if (!trimmed) continue
        if ((key === 'oss_access_secret' || key === 'oss_access_key' || key === 'bailian_api_key') && trimmed.includes('***')) {
          continue
        }
        payload[key] = trimmed
      }
      await request.put('/settings', payload)
      setMsg('✅ 设置已保存')
    } catch (err: unknown) {
      setMsg('❌ ' + (err instanceof Error ? err.message : '保存失败'))
    } finally {
      setSaving(false)
    }
  }

  const fields = [
    { key: 'oss_region', label: 'OSS Region', placeholder: 'oss-cn-hangzhou' },
    { key: 'oss_sts_region', label: 'STS Region', placeholder: 'cn-hangzhou（可选）' },
    { key: 'oss_bucket', label: 'Bucket 名称', placeholder: 'my-poster-bucket' },
    { key: 'oss_access_key', label: 'AccessKey ID', placeholder: '修改时请输入完整 AccessKey' },
    { key: 'oss_access_secret', label: 'AccessKey Secret', placeholder: '修改时请输入完整 Secret（勿保存脱敏值）', type: 'password' },
    { key: 'oss_sts_role_arn', label: 'STS Role ARN', placeholder: 'acs:ram::...' },
    { key: 'bailian_api_key', label: '百炼 API Key', placeholder: 'sk-...', type: 'password' },
  ]

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '7px 10px',
    border: '2px solid #0F172A', borderRadius: '6px',
    background: writable ? '#FAFAFA' : '#F1F5F9',
    fontSize: '0.82rem',
    fontFamily: 'monospace', fontWeight: '500',
    outline: 'none', boxShadow: '1px 1px 0 #0F172A',
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.4)',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'white',
          border: '3px solid #0F172A',
          borderRadius: '16px',
          boxShadow: '7px 7px 0 #0F172A',
          width: '100%', maxWidth: '460px',
          margin: '0 16px',
          maxHeight: '90vh',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'bounce-in 0.25s ease',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '2px solid #E2E8F0',
          background: 'linear-gradient(135deg, #EFF6FF, #FEF3C7)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px', height: '32px',
              background: '#2563EB', border: '2px solid #0F172A',
              borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '2px 2px 0 #0F172A',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
              </svg>
            </div>
            <span style={{ fontFamily: "'ZCOOL KuaiLe', cursive", fontSize: '1.1rem', fontWeight: '700', color: '#0F172A' }}>
              服务配置
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              width: '28px', height: '28px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2px solid #0F172A', borderRadius: '6px',
              background: 'white', cursor: 'pointer',
              boxShadow: '2px 2px 0 #0F172A', fontWeight: '900', fontSize: '0.9rem',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
          {!writable && (
            <div style={{
              marginBottom: '12px', padding: '10px 12px',
              background: '#EFF6FF', border: '1.5px solid #2563EB',
              borderRadius: '8px', fontSize: '0.78rem', color: '#1E40AF', lineHeight: 1.6,
            }}>
              当前配置通过环境变量管理，此处为只读展示。如需通过 API 修改，请设置 `ALLOW_SETTINGS_WRITE=true`。
            </div>
          )}

          <div style={{
            marginBottom: '16px',
            padding: '4px 10px',
            background: '#EFF6FF', border: '1.5px solid #2563EB',
            borderRadius: '6px', fontSize: '0.8rem', fontWeight: '700', color: '#1D4ED8',
          }}>
            ☁️ 阿里云 OSS（前端直传）
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
            {fields.slice(0, 6).map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  {f.label}
                </label>
                <input
                  type={f.type || 'text'}
                  value={settings[f.key] || ''}
                  onChange={e => setSettings(s => ({ ...s, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  readOnly={!writable}
                  style={inputStyle}
                />
              </div>
            ))}
          </div>

          <div style={{
            marginBottom: '16px',
            padding: '4px 10px',
            background: '#FFF0FB', border: '1.5px solid #A855F7',
            borderRadius: '6px', fontSize: '0.8rem', fontWeight: '700', color: '#7C3AED',
          }}>
            🤖 AI 图片生成（百炼）
          </div>
          <div style={{ marginBottom: '10px' }}>
            {fields.slice(6).map(f => (
              <div key={f.key}>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#475569', marginBottom: '4px' }}>
                  {f.label}
                </label>
                <input
                  type={f.type || 'text'}
                  value={settings[f.key] || ''}
                  onChange={e => setSettings(s => ({ ...s, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  readOnly={!writable}
                  style={inputStyle}
                />
              </div>
            ))}
          </div>
        </div>

        <div style={{
          padding: '12px 20px',
          borderTop: '2px solid #E2E8F0',
          display: 'flex', flexDirection: 'column', gap: '8px',
        }}>
          {msg && (
            <div style={{
              padding: '6px 10px',
              background: msg.includes('✅') ? '#F0FDF4' : '#FFF0F0',
              border: `1.5px solid ${msg.includes('✅') ? '#10B981' : '#EF4444'}`,
              borderRadius: '6px', fontSize: '0.8rem', fontWeight: '600',
              color: msg.includes('✅') ? '#065F46' : '#DC2626',
            }}>
              {msg}
            </div>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={onClose}
              style={{
                flex: 1, padding: '8px',
                border: '2px solid #0F172A', borderRadius: '8px',
                background: 'white', color: '#0F172A',
                fontSize: '0.88rem', fontWeight: '700', cursor: 'pointer',
                boxShadow: '2px 2px 0 #0F172A', transition: 'all 0.1s ease',
              }}
            >
              关闭
            </button>
            {writable && (
              <button
                onClick={handleSave}
                disabled={saving}
                style={{
                  flex: 1, padding: '8px',
                  border: '2.5px solid #0F172A', borderRadius: '8px',
                  background: saving ? '#E2E8F0' : '#2563EB',
                  color: saving ? '#94A3B8' : 'white',
                  fontSize: '0.88rem', fontFamily: "'ZCOOL KuaiLe', cursive", fontWeight: '700',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  boxShadow: saving ? 'none' : '3px 3px 0 #0F172A',
                  transition: 'all 0.1s ease',
                }}
              >
                {saving ? '⏳ 保存中...' : '💾 保存设置'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
