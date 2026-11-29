import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Compass } from 'lucide-react'
import api, { errMsg } from '../api'
import { Aurora } from '../components/ui'
import { useApp } from '../store'

export default function Auth() {
  const nav = useNavigate(); const { login } = useApp()
  const [mode, setMode] = useState('signup'); const [f, setF] = useState({ name: '', email: '', password: '' }); const [busy, setBusy] = useState(false)
  useEffect(() => { if (location.search.includes('expired')) toast('Session expired (the free server restarts when idle). Sign in again or use the demo.', { icon: '⏳', duration: 6000 }) }, [])
  const go = async (path, body, dest) => {
    setBusy(true)
    try { const { data } = await api.post(path, body); localStorage.removeItem('ct_seen'); await login(data.token); nav(dest) }
    catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  const submit = (e) => { e.preventDefault(); go(mode === 'signup' ? '/auth/signup' : '/auth/login', f, mode === 'signup' ? '/app/onboarding' : '/app/dashboard') }
  return (
    <div className="min-h-screen grid place-items-center px-4 relative"><Aurora />
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="card w-full max-w-md relative z-10 glow-ring">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold mb-5"><Compass className="text-cyan-400" /><span className="gradient-text">AVEORA</span></Link>
        <div className="grid grid-cols-2 gap-2 mb-5">
          {['signup', 'login'].map((m) => <button key={m} onClick={() => setMode(m)} className={`btn ${mode === m ? 'btn-primary' : 'btn-ghost'}`}>{m === 'signup' ? 'Sign up' : 'Log in'}</button>)}
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && <input className="input" placeholder="Your name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />}
          <input className="input" type="email" placeholder="Email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
          <input className="input" type="password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={4} />
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}</button>
        </form>
        <div className="flex items-center gap-3 my-4 text-xs text-slate-500"><div className="h-px flex-1 bg-white/10" />or<div className="h-px flex-1 bg-white/10" /></div>
        <button className="btn btn-ghost w-full" disabled={busy} onClick={() => go('/auth/demo', {}, '/app/dashboard')}>Continue as Demo User (pre-filled)</button>
      </motion.div>
    </div>
  )
}
