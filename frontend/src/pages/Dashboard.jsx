import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line, Legend, ReferenceLine } from 'recharts'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'
import { Flame, FastForward, Bell, Zap, Link as LinkIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Page, Gauge, Bar, Stagger, Item, Spinner } from '../components/ui'

export default function Dashboard() {
  const { me, readiness, refresh } = useApp()
  const [fc, setFc] = useState(null); const [bd, setBd] = useState(null); const [hist, setHist] = useState([]); const [notes, setNotes] = useState([]); const [rm, setRm] = useState([]); const [week, setWeek] = useState(1); const [busy, setBusy] = useState(false); const [fresh, setFresh] = useState(null)
  const load = async () => {
    const [h, n, r, f, b] = await Promise.all([api.get('/readiness/history'), api.get('/notifications'), api.get('/roadmap'), api.get('/forecast'), api.get('/badges')])
    setHist(h.data.history.map((x) => ({ name: `W${x.week}`, score: x.score }))); setNotes(n.data.notifications); setRm(r.data.roadmap); setWeek(r.data.week); setFc(f.data); setBd(b.data)
  }
  useEffect(() => { load().catch(() => {}) }, [])
  const simulate = async () => {
    setBusy(true)
    try { const { data } = await api.post('/automation/simulate-week'); setFresh(data.message); confetti({ particleCount: 90, spread: 70, origin: { y: 0.3 } }); await refresh(); await load() }
    catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  const cur = rm.find((w) => w.week === week); const c = readiness?.components || {}
  const streak = rm.filter((w) => w.week < week && w.tasks.every((t) => t.done)).length
  return (
    <Page title={`Hi ${me?.profile?.name?.split(' ')[0] || 'there'}, here's your AVEORA`} subtitle={`Target role: ${me?.profile?.target_role || 'not chosen yet'} · Week ${week}`}
      actions={<button className="btn btn-primary" onClick={simulate} disabled={busy || !rm.length}><FastForward size={16} />{busy ? 'n8n is re-planning…' : 'Simulate next week'}</button>}>
      <AnimatePresence>{fresh && <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card mb-6 !border-cyan-400/50 flex gap-3 items-start"><Zap className="text-cyan-400 shrink-0" /><div><b>Coach message from the weekly loop</b><p className="text-slate-300 text-sm mt-1">{fresh}</p></div></motion.div>}</AnimatePresence>
      <Stagger className="grid lg:grid-cols-3 gap-4">
        <Item><div className="card flex flex-col items-center"><Gauge value={readiness?.score || 0} /><div className="text-sm text-slate-400 mt-3 text-center">Next best move: <b className="text-slate-200">{readiness?.next_best}</b></div>
          <div className="flex items-center gap-2 mt-3 chip !bg-orange-500/20"><Flame size={14} className="text-orange-400" />{streak} week streak</div></div></Item>
        <Item className="lg:col-span-2"><div className="card h-full space-y-3"><h3 className="font-bold">Readiness breakdown</h3>
          {[['Verified skills', c.skills, '45%'], ['Projects shipped', c.projects, '25%'], ['Consistency', c.consistency, '15%'], ['Simulator', c.simulator, '15%']].map(([l, v, w]) => (
            <div key={l}><div className="flex justify-between text-sm mb-1"><span>{l} <span className="text-slate-500">(weight {w})</span></span><b>{v ?? 0}</b></div><Bar value={v || 0} /></div>))}</div></Item>
        <Item className="lg:col-span-2"><div className="card h-72"><h3 className="font-bold mb-2">Progress timeline</h3>
          <ResponsiveContainer width="100%" height="88%"><AreaChart data={hist}><defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.6} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid stroke="rgba(255,255,255,.06)" /><XAxis dataKey="name" tick={{ fill: '#94a3b8' }} /><YAxis domain={[0, 100]} tick={{ fill: '#94a3b8' }} /><Tooltip contentStyle={{ background: '#1e1b4b', border: 'none', borderRadius: 12 }} />
            <Area type="monotone" dataKey="score" stroke="#22d3ee" strokeWidth={3} fill="url(#ar)" /></AreaChart></ResponsiveContainer></div></Item>
        <Item><div className="card h-72 overflow-y-auto"><h3 className="font-bold mb-2 flex items-center gap-2"><Bell size={16} />Coach feed</h3>
          {notes.length === 0 && <p className="text-sm text-slate-500">Messages from your weekly n8n loop appear here.</p>}
          {notes.map((n) => <motion.div key={n.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm rounded-xl bg-white/5 p-3 mb-2">{n.message}</motion.div>)}</div></Item>
        <Item className="lg:col-span-2"><div className="card h-[340px]"><div className="flex items-center justify-between flex-wrap gap-2"><h3 className="font-bold">Career Forecast: when will you be apply-ready?</h3>
          {fc?.has_roadmap && <div className="flex gap-2 flex-wrap">{Object.entries(fc.ready_week).map(([k, v]) => <span key={k} className="chip">{k}: {v ? `week ${v}` : 'beyond plan'}</span>)}</div>}</div>
          {!fc?.has_roadmap ? <p className="text-slate-400 text-sm mt-6">Generate a roadmap to unlock your forecast.</p> : (
            <ResponsiveContainer width="100%" height="82%"><LineChart data={fc.series}><CartesianGrid stroke="rgba(255,255,255,.06)" /><XAxis dataKey="label" tick={{ fill: '#94a3b8' }} /><YAxis domain={[0, 100]} tick={{ fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ background: '#1e1b4b', border: 'none', borderRadius: 12 }} /><Legend /><ReferenceLine y={65} stroke="#34d399" strokeDasharray="5 5" label={{ value: 'Apply-ready', fill: '#34d399', fontSize: 11 }} />
              <Line type="monotone" dataKey="Current pace" stroke="#f59e0b" strokeWidth={3} dot={false} /><Line type="monotone" dataKey="Full plan" stroke="#22d3ee" strokeWidth={3} dot={false} /><Line type="monotone" dataKey="Push harder" stroke="#a78bfa" strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer>)}</div></Item>
        <Item><div className="card h-[340px] overflow-y-auto"><div className="flex items-center justify-between"><h3 className="font-bold">Level {bd?.level} · {bd?.title}</h3><span className="chip">{bd?.xp} XP</span></div>
          <div className="my-3"><Bar value={bd ? (bd.xp_into / bd.xp_next) * 100 : 0} /></div>
          <div className="grid grid-cols-3 gap-2">{bd?.badges.map((b, i) => <motion.div key={b.id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05, type: 'spring' }} title={b.desc} className={`rounded-xl border p-2 text-center ${b.earned ? 'border-cyan-400/40 bg-cyan-500/10' : 'border-white/10 opacity-40 grayscale'}`}><div className="text-2xl">{b.icon}</div><div className="text-[10px] font-semibold leading-tight mt-1">{b.title}</div></motion.div>)}</div>
          <p className="text-xs text-slate-500 mt-3">{bd?.earned}/{bd?.badges.length} badges earned. Hover a badge for how to unlock it.</p></div></Item>
        <Item className="lg:col-span-3"><div className="card"><h3 className="font-bold mb-3">This week{cur ? `: ${cur.skill}` : ''}</h3>
          {!cur ? <p className="text-slate-400">No roadmap yet. <Link to="/app/roadmap" className="text-cyan-400 underline">Generate one</Link>.</p> : (
            <div className="grid md:grid-cols-3 gap-3">{cur.tasks.map((t) => <div key={t.id} className={`rounded-xl p-4 border ${t.done ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-white/10 bg-white/5'}`}><div className="text-sm">{t.done ? '✅' : '⬜'} {t.title}</div></div>)}</div>)}
          <div className="flex gap-3 mt-4 flex-wrap"><Link to="/app/roadmap" className="btn btn-ghost">Open roadmap</Link><Link to="/app/simulator" className="btn btn-ghost">Retake simulator</Link><Link to="/app/projects" className="btn btn-ghost">Project ideas</Link><Link to="/app/interview" className="btn btn-ghost">Interview prep</Link><Link to="/app/report" className="btn btn-ghost"><LinkIcon size={16} />Readiness report</Link></div></div></Item>
      </Stagger>
    </Page>
  )
}
