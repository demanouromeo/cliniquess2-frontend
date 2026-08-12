import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import api, { ensureCsrfCookie } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await api.get('/me')
      setUser(data.data)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUser()
  }, [fetchUser])

  const login = useCallback(async (email, password, remember = false) => {
    await ensureCsrfCookie()
    const { data } = await api.post('/login', { email, password, remember })
    setUser(data.data)
  }, [])

  const logout = useCallback(async () => {
    await api.post('/logout')
    setUser(null)
  }, [])

  const can = useCallback(
    (permission) => Boolean(user?.permissions?.includes(permission)),
    [user],
  )

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, can, refreshUser: fetchUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
