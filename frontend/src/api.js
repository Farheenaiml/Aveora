import axios from 'axios'
export const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const api = axios.create({ baseURL: API + '/api', timeout: 90000 })
api.interceptors.request.use((c) => {
  const t = localStorage.getItem('ct_token')
  if (t) c.headers.Authorization = 'Bearer ' + t
  return c
})
api.interceptors.response.use((r) => r, (e) => {
  if (e.response?.status === 401 && !location.pathname.startsWith('/auth') && location.pathname !== '/') {
    localStorage.removeItem('ct_token'); location.href = '/auth?expired=1'
  }
  return Promise.reject(e)
})
export const errMsg = (e) => e?.response?.data?.detail || (e?.code === 'ERR_NETWORK' ? 'Cannot reach the backend. Is it running / waking up?' : 'Something went wrong')
export default api
