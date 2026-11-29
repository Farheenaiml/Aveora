import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Compass, User, Sparkles, ShieldCheck, Network, Target, FlaskConical, Map, LayoutDashboard, FileText, Lightbulb, Briefcase, ScanSearch, Check, MessageCircle, X, Send, Sun, Moon, LogOut, Bot } from 'lucide-react'
import toast from 'react-hot-toast'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Aurora } from './ui'

export const STEPS = [
  { to: '/app/onboarding', label: 'Profile', icon: User },
  { to: '/app/discover', label: 'Career Discovery', icon: Sparkles },
  { to: '/app/verify', label: 'Verify Skills', icon: ShieldCheck },
  { to: '/app/graph', label: 'Skill Graph', icon: Network },
  { to: '/app/gap', label: 'Skill Priorities', icon: Target },
  { to: '/app/simulator', label: 'Simulator', icon: FlaskConical },
  { to: '/app/roadmap', label: 'Roadmap', icon: Map },
  { to: '/app/projects', label: 'Projects', icon: Lightbulb },
  { to: '/app/interview', label: 'Interview Prep', icon: Briefcase },
  { to: '/app/jobmatch', label: 'Job Match', icon: ScanSearch },
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/report', label: 'Report', icon: FileText },
]

function Coach({ open, onClose }) {
  const [msgs, setMsgs] = useState([{ r: 'ai', t: "Hi! I'm your career coach. Ask me: “What should I do this week?” or “Why is my score low?”" }])
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const end = useRef()
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])
  const send = async (m) => {
    const q = (m ?? text).trim(); if (!q) return
    setMsgs((x) => [...x, { r: 'me', t: q }]); setText(''); setBusy(true)
    try { const { data } = await api.post('/coach/chat', { message: q }); setMsgs((x) => [...x, { r: 'ai', t: data.reply }]) }
    catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  return (
    <AnimatePresence>
      {open && (
        <motion.aside initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }} transition={{ type: 'spring', damping: 28 }}
          className="fixed right-0 top-0 h-full w-full sm:w-96 z-50 bg-[#0b0d24]/95 backdrop-blur-xl border-l border-white/10 flex flex-col">
          <div className="p-4 flex items-center justify-between border-b border-white/10">
            <div className="flex items-center gap-2 font-bold"><Bot className="text-cyan-400" />AI Career Coach</div>
            <button onClick={onClose}><X /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {msgs.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.r === 'me' ? 'ml-auto bg-indigo-500' : 'bg-white/10'}`}>{m.t}</motion.div>
            ))}
            {busy && <div className="bg-white/10 rounded-2xl px-4 py-2.5 text-sm w-20 animate-pulse">…</div>}
            <div ref={end} />
          </div>
          <div className="px-4 flex gap-2 flex-wrap pb-2">
            {['What should I do this week?', 'Why is my score low?', 'What are my skill gaps?'].map((s) => <button key={s} onClick={() => send(s)} className="chip hover:bg-white/15">{s}</button>)}
          </div>
          <div className="p-4 border-t border-white/10 flex gap-2">
            <input className="input" placeholder="Ask your coach…" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
            <button className="btn btn-primary !px-3" onClick={() => send()}><Send size={18} /></button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

export default function Layout() {
  const { me, light, setLight, logout, readiness } = useApp()
  const [coach, setCoach] = useState(false)
  const loc = useLocation()
  const [seen, setSeen] = useState(() => JSON.parse(localStorage.getItem('ct_seen') || '[]'))
  useEffect(() => {
    if (!seen.includes(loc.pathname)) { const n = [...seen, loc.pathname]; setSeen(n); localStorage.setItem('ct_seen', JSON.stringify(n)) }
  }, [loc.pathname])

  return (
    <div className="min-h-screen flex relative"><Aurora />
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-white/10 p-4 sticky top-0 h-screen relative z-10 bg-[#070815]/50 backdrop-blur-xl">
        <NavLink to="/" className="flex items-center gap-2 text-xl font-extrabold mb-6"><Compass className="text-cyan-400" /><span className="gradient-text">AVEORA</span></NavLink>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {STEPS.map((s, i) => {
            const done = seen.includes(s.to) && loc.pathname !== s.to
            return (
              <NavLink key={s.to} to={s.to} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-gradient-to-r from-indigo-500/30 to-cyan-500/20 text-white border border-white/10' : 'text-slate-400 hover:bg-white/5'}`}>
                <span className={`grid place-items-center w-7 h-7 rounded-lg ${done ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5'}`}>{done ? <Check size={15} /> : <s.icon size={15} />}</span>
                {i + 1}. {s.label}
              </NavLink>
            )
          })}
        </nav>
        <div className="card !p-3 text-xs text-slate-400 mb-3">
          <div className="font-semibold text-slate-200 truncate">{me?.profile?.name || 'Student'}</div>
          <div>Target: {me?.profile?.target_role || 'not set'}</div>
          <div>Readiness: <b className="text-cyan-400">{readiness?.score ?? '–'}</b>/100</div>
          <div className="mt-1">AI: <b className={me?.ai === 'live' ? 'text-emerald-400' : 'text-amber-400'}>{me?.ai === 'live' ? 'live' : 'demo mode'}</b></div>
        </div>
        <div className="flex gap-2">
          <button aria-label={`Switch to ${light ? 'dark' : 'light'} theme`} title={`Switch to ${light ? 'dark' : 'light'} theme`} className="btn btn-ghost !px-3 flex-1" onClick={() => setLight(!light)}>{light ? <Moon size={16} /> : <Sun size={16} />}</button>
          <button className="btn btn-ghost !px-3 flex-1" onClick={logout}><LogOut size={16} /></button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 relative z-10">
        <div className="md:hidden flex items-center gap-2 p-2 border-b border-white/10 sticky top-0 z-30 bg-[#070815]/90 backdrop-blur">
          <nav className="flex-1 flex gap-1 overflow-x-auto">
            {STEPS.map((s) => <NavLink key={s.to} to={s.to} className={({ isActive }) => `chip whitespace-nowrap ${isActive ? '!bg-indigo-500' : ''}`}>{s.label}</NavLink>)}
          </nav>
          <button aria-label={`Switch to ${light ? 'dark' : 'light'} theme`} title={`Switch to ${light ? 'dark' : 'light'} theme`} onClick={() => setLight(!light)} className="btn btn-ghost shrink-0 !p-2">
            {light ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
        <AnimatePresence mode="wait"><Outlet key={loc.pathname} /></AnimatePresence>
      </main>
      <button onClick={() => setCoach(true)} className="fixed bottom-6 right-6 z-40 btn btn-primary !rounded-full !p-4 shadow-2xl"><MessageCircle /></button>
      <Coach open={coach} onClose={() => setCoach(false)} />
    </div>
  )
}
