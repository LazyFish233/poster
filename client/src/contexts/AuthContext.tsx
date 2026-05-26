import { createContext, useContext, useState, useCallback, type ReactNode } from 'react'
import { login as apiLogin, register as apiRegister } from '../api/auth'

interface User {
  id: number
  username: string
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (username: string, password: string) => Promise<void>
  register: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType>(null!)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('poster-token'))
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('poster-user')
    return stored ? JSON.parse(stored) : null
  })

  const handleAuth = useCallback((data: { token: string; user: User }) => {
    setToken(data.token)
    setUser(data.user)
    localStorage.setItem('poster-token', data.token)
    localStorage.setItem('poster-user', JSON.stringify(data.user))
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    const res = await apiLogin(username, password)
    handleAuth(res.data)
  }, [handleAuth])

  const register = useCallback(async (username: string, password: string) => {
    const res = await apiRegister(username, password)
    handleAuth(res.data)
  }, [handleAuth])

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('poster-token')
    localStorage.removeItem('poster-user')
  }, [])

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
