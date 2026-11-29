import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import api from './api'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

export function AppProvider({ children }) {
  const [me, setMe] = useState(null)
  const [readiness, setReadiness] = useState(null)
  const [light, setLight] = useState(() => localStorage.getItem('ct_theme') === 'light')

  const refresh = useCallback(async () => {
    if (!localStorage.getItem('ct_token')) return
    try {
      const [m, r] = await Promise.all([api.get('/auth/me'), api.get('/readiness')])
      setMe(m.data); setReadiness(r.data)
    } catch { /* handled by interceptor */ }
  }, [])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => {
    document.documentElement.classList.toggle('light', light)
    localStorage.setItem('ct_theme', light ? 'light' : 'dark')
  }, [light])

  const login = (token) => { localStorage.setItem('ct_token', token); return refresh() }
  const logout = () => { localStorage.removeItem('ct_token'); setMe(null); setReadiness(null); location.href = '/' }

  return <Ctx.Provider value={{ me, readiness, setReadiness, refresh, login, logout, light, setLight }}>{children}</Ctx.Provider>
}
