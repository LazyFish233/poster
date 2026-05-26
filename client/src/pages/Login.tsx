import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const [isLogin, setIsLogin] = useState(true)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isLogin) {
        await login(username, password)
      } else {
        await register(username, password)
      }
      navigate('/editor', { replace: true })
    } catch (err: any) {
      setError(err.message || '操作失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #EEF2FF 0%, #FDE68A 50%, #FBCFE8 100%)' }}>

      {/* Halftone dots background */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'radial-gradient(circle, #1E293B 1.5px, transparent 1.5px)',
        backgroundSize: '18px 18px',
        opacity: 0.07,
      }} />

      {/* Speed lines overlay */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(37,99,235,0.03) 10px, rgba(37,99,235,0.03) 11px)',
      }} />

      {/* Decorative star bursts */}
      <div className="absolute top-12 left-12 w-16 h-16 opacity-60 animate-float" style={{ animationDelay: '0s' }}>
        <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M30 0L34 22L56 18L40 34L54 52L30 44L6 52L20 34L4 18L26 22Z" fill="#F59E0B" stroke="#0F172A" strokeWidth="2"/>
        </svg>
      </div>
      <div className="absolute bottom-16 right-16 w-12 h-12 opacity-50 animate-float" style={{ animationDelay: '1s' }}>
        <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M30 0L34 22L56 18L40 34L54 52L30 44L6 52L20 34L4 18L26 22Z" fill="#EC4899" stroke="#0F172A" strokeWidth="2"/>
        </svg>
      </div>
      <div className="absolute top-1/3 right-8 w-10 h-10 opacity-40 animate-float" style={{ animationDelay: '2s' }}>
        <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M30 0L34 22L56 18L40 34L54 52L30 44L6 52L20 34L4 18L26 22Z" fill="#2563EB" stroke="#0F172A" strokeWidth="2"/>
        </svg>
      </div>
      <div className="absolute top-1/4 left-1/4 w-8 h-8 opacity-30 animate-float" style={{ animationDelay: '0.5s' }}>
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="20" cy="20" r="18" fill="#10B981" stroke="#0F172A" strokeWidth="2"/>
          <path d="M12 20l5 5 11-11" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
      </div>

      {/* Comic speech bubble decoration */}
      <div className="absolute top-8 right-1/4 hidden md:block" style={{
        background: 'white',
        border: '2.5px solid #0F172A',
        borderRadius: '16px',
        padding: '8px 16px',
        boxShadow: '3px 3px 0 #0F172A',
        fontFamily: "'ZCOOL KuaiLe', cursive",
        fontSize: '14px',
        fontWeight: '700',
        transform: 'rotate(3deg)',
      }}>
        开始创作吧！✨
        <div style={{
          position: 'absolute',
          bottom: '-12px',
          left: '20px',
          width: 0,
          height: 0,
          borderLeft: '8px solid transparent',
          borderRight: '8px solid transparent',
          borderTop: '12px solid #0F172A',
        }}/>
        <div style={{
          position: 'absolute',
          bottom: '-9px',
          left: '22px',
          width: 0,
          height: 0,
          borderLeft: '6px solid transparent',
          borderRight: '6px solid transparent',
          borderTop: '10px solid white',
        }}/>
      </div>

      {/* Main card */}
      <div className="relative w-full max-w-md mx-4 animate-bounce-in">
        {/* Card with strong comic shadow */}
        <div style={{
          background: 'white',
          border: '3px solid #0F172A',
          borderRadius: '16px',
          boxShadow: '7px 7px 0px #0F172A',
          padding: '32px',
        }}>
          {/* Logo area */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center mb-3" style={{
              background: '#2563EB',
              border: '3px solid #0F172A',
              borderRadius: '14px',
              boxShadow: '4px 4px 0 #0F172A',
              width: '60px',
              height: '60px',
            }}>
              <svg width="36" height="36" viewBox="0 0 36 36">
                <text x="18" y="28" fontFamily="Arial Black, Arial" fontSize="24" fontWeight="900" fill="white" textAnchor="middle">P</text>
              </svg>
            </div>
            <h1 style={{
              fontFamily: "'ZCOOL KuaiLe', cursive",
              fontSize: '1.8rem',
              fontWeight: '700',
              color: '#0F172A',
              lineHeight: '1.2',
            }}>在线海报设计</h1>
            <p style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
              登录后内容自动保存到云端 ☁️
            </p>
          </div>

          {/* Comic-style tab switcher */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => { setIsLogin(true); setError('') }}
              style={{
                flex: 1,
                padding: '10px 0',
                border: '2px solid #0F172A',
                borderRadius: '8px',
                fontFamily: "'ZCOOL KuaiLe', cursive",
                fontSize: '1rem',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.1s ease',
                ...(isLogin ? {
                  background: '#2563EB',
                  color: 'white',
                  boxShadow: '3px 3px 0 #0F172A',
                  transform: 'translate(-1px, -1px)',
                } : {
                  background: '#F1F5F9',
                  color: '#64748B',
                  boxShadow: '2px 2px 0 #0F172A',
                }),
              }}
            >
              登 录
            </button>
            <button
              onClick={() => { setIsLogin(false); setError('') }}
              style={{
                flex: 1,
                padding: '10px 0',
                border: '2px solid #0F172A',
                borderRadius: '8px',
                fontFamily: "'ZCOOL KuaiLe', cursive",
                fontSize: '1rem',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.1s ease',
                ...(!isLogin ? {
                  background: '#EC4899',
                  color: 'white',
                  boxShadow: '3px 3px 0 #0F172A',
                  transform: 'translate(-1px, -1px)',
                } : {
                  background: '#F1F5F9',
                  color: '#64748B',
                  boxShadow: '2px 2px 0 #0F172A',
                }),
              }}
            >
              注 册
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username field */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.85rem',
                fontWeight: '700',
                marginBottom: '6px',
                color: '#0F172A',
              }}>
                <span style={{ color: '#EC4899' }}>★</span> 用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
                minLength={3}
                maxLength={50}
                placeholder="请输入用户名（3-50字符）"
                className="comic-input"
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                }}
              />
            </div>

            {/* Password field */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '0.85rem',
                fontWeight: '700',
                marginBottom: '6px',
                color: '#0F172A',
              }}>
                <span style={{ color: '#EC4899' }}>★</span> 密码
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="请输入密码（6位以上）"
                  className="comic-input"
                  style={{
                    width: '100%',
                    padding: '10px 44px 10px 14px',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#64748B',
                    padding: '4px',
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    {showPwd ? (
                      <>
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </>
                    ) : (
                      <>
                        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div style={{
                background: '#FFF0F0',
                border: '2px solid #EF4444',
                borderRadius: '8px',
                padding: '10px 14px',
                boxShadow: '2px 2px 0 #EF4444',
                fontSize: '0.85rem',
                color: '#DC2626',
                fontWeight: '600',
              }}>
                ⚠️ {error}
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="comic-btn-primary"
              style={{
                width: '100%',
                padding: '12px',
                marginTop: '32px',
                borderRadius: '10px',
                fontSize: '1.05rem',
                fontFamily: "'ZCOOL KuaiLe', cursive",
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                border: '2.5px solid #0F172A',
                boxShadow: loading ? '1px 1px 0 #0F172A' : '4px 4px 0 #0F172A',
                transform: loading ? 'translate(2px,2px)' : undefined,
              }}
            >
              {loading ? '⏳ 处理中...' : isLogin ? '🚀 立即登录' : '✨ 注册并开始'}
            </button>
          </form>

          {/* Bottom hint */}
          <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '0.78rem', color: '#94A3B8' }}>
            {isLogin ? '还没有账号？点击上方「注册」' : '已有账号？点击上方「登录」'}
          </p>
        </div>

        {/* Card accent label */}
        <div style={{
          position: 'absolute',
          top: '-14px',
          left: '24px',
          background: '#F59E0B',
          border: '2px solid #0F172A',
          borderRadius: '6px',
          padding: '3px 12px',
          boxShadow: '2px 2px 0 #0F172A',
          fontFamily: "'ZCOOL KuaiLe', cursive",
          fontSize: '0.85rem',
          fontWeight: '700',
          color: '#0F172A',
        }}>
          POSTER STUDIO
        </div>
      </div>
    </div>
  )
}
