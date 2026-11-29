import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'
import { Wand2, CheckCircle2, Circle, FolderGit2, ChevronDown, Send } from 'lucide-react'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Page, Bar, Spinner, NextBtn } from '../components/ui'

export default function Roadmap() {
  const { me, refresh } = useApp()
  const [tl, setTl] = useState([]); const [rm, setRm] = useState(null); const [week, setWeek] = useState(1); const [weeks, setWeeks] = useState(6); const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(1); const [sub, setSub] = useState({}); const [review, setReview] = useState({})
  const load = () => api.get('/roadmap').then((r) => { setRm(r.data.roadmap); setTl(r.data.timeline || []); setWeek(r.data.week); setOpen(r.data.week) })
  useEffect(() => { load() }, [])
  useEffect(() => { if (me?.profile?.timeline_weeks) setWeeks(me.profile.timeline_weeks) }, [me])
  const gen = async () => {
    setBusy(true)
    try { const { data } = await api.post('/roadmap/generate', { weeks }); setRm(data.roadmap); setTl(data.timeline || []); setWeek(1); setOpen(1); refresh(); toast.success('Roadmap ready!') }
    catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  const toggle = async (t, w) => {
    const { data } = await api.patch(`/roadmap/task/${t.id}`); setRm(data.roadmap); refresh()
    const wk = data.roadmap.find((x) => x.week === w.week)
    if (wk.tasks.every((x) => x.done)) confetti({ particleCount: 100, spread: 70, origin: { y: 0.7 } })
  }
  const submitProj = async (t) => {
    try { const { data } = await api.post(`/roadmap/task/${t.id}/submit`, { submission: sub[t.id] || '' }); setRm(data.roadmap); setReview({ ...review, [t.id]: data.review }); confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } }); refresh() }
    catch (e) { toast.error(errMsg(e)) }
  }
  if (rm && rm.length === 0) return (
    <Page title="Your project-based roadmap" subtitle="Each week adapts to your profile, available study time, and highest-priority skill gaps.">
      <div className="card text-center py-14"><Wand2 className="mx-auto text-cyan-400 mb-3" size={42} />
        <p className="text-slate-300 mb-4">Let AI design your personal plan.</p>
        <div className="flex justify-center gap-3 items-center"><select className="input !w-40" value={weeks} onChange={(e) => setWeeks(+e.target.value)}>{[4, 6, 8, 10, 12].map((w) => <option key={w} className="text-black" value={w}>{w} weeks</option>)}</select>
          <button className="btn btn-primary" onClick={gen} disabled={busy}>Generate roadmap</button></div>{busy && <div className="flex justify-center mt-4"><Spinner text="Designing your plan…" /></div>}</div>
    </Page>)
  return (
    <Page title="Your project-based roadmap" subtitle="Tick tasks as you go. Submit your project for an AI review that levels up your skill graph."
      actions={<button className="btn btn-ghost" onClick={gen} disabled={busy}><Wand2 size={16} />{busy ? 'Regenerating…' : 'Regenerate'}</button>}>
      {tl.length > 0 && (
        <div className="card mb-6 overflow-x-auto"><h3 className="font-bold mb-3">Your timeline{me?.profile?.hours_per_week ? ` · ${me.profile.hours_per_week} hrs/week` : ''}</h3>
          <table className="w-full text-sm"><thead><tr className="text-left text-slate-400"><th className="py-2 pr-4">Timeline</th><th className="pr-4">Learning focus</th><th>Suggested activity</th></tr></thead>
            <tbody>{tl.map((r) => <tr key={r.range} className="border-t border-white/10 align-top"><td className="py-2 pr-4 font-semibold whitespace-nowrap">{r.range}</td><td className="pr-4">{r.focus}</td><td className="text-slate-300">{r.activity}</td></tr>)}</tbody></table></div>)}
      <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-indigo-500 before:to-cyan-400">
        {(rm || []).map((w) => {
          const done = w.tasks.filter((t) => t.done).length, pct = Math.round((done / w.tasks.length) * 100), cur = w.week === week
          return (
            <motion.div key={w.week} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: w.week * 0.06 }} className={`card relative ${cur ? '!border-cyan-400/60 shadow-cyan-500/20' : ''}`}>
              <span className={`absolute -left-[26px] top-6 w-4 h-4 rounded-full ${pct === 100 ? 'bg-emerald-400' : cur ? 'bg-cyan-400 animate-pulse' : 'bg-indigo-500'}`} />
              <button className="w-full flex items-center justify-between gap-3 text-left" onClick={() => setOpen(open === w.week ? 0 : w.week)}>
                <div><div className="text-xs text-slate-400">Week {w.week} <span className="chip ml-1 !py-0">{w.level}</span> {cur && <span className="text-cyan-400">· current</span>}</div><div className="text-lg font-bold">{w.skill}: {w.goal}</div></div>
                <div className="flex items-center gap-3 shrink-0"><span className="text-sm text-slate-400">{pct}%</span><ChevronDown className={`transition ${open === w.week ? 'rotate-180' : ''}`} /></div>
              </button>
              <div className="mt-3"><Bar value={pct} color={pct === 100 ? 'from-emerald-400 to-emerald-300' : undefined} /></div>
              <AnimatePresence>
                {open === w.week && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="grid md:grid-cols-2 gap-4 mt-4">
                      <div className="rounded-xl bg-white/5 p-4"><div className="font-semibold flex items-center gap-2"><FolderGit2 size={16} className="text-cyan-400" />{w.project.title}</div>
                        <p className="text-sm text-slate-300 mt-2">{w.project.brief}</p>
                        <ul className="list-disc ml-5 text-sm text-slate-400 mt-2">{w.project.criteria.map((c) => <li key={c}>{c}</li>)}</ul>
                        <div className="text-xs text-slate-500 mt-3">Portfolio output: {w.portfolio_output}</div>
                        <div className="flex flex-wrap gap-2 mt-2">{w.resources.map((r) => <a key={r.url} className="chip hover:bg-white/15" target="_blank" rel="noreferrer" href={r.url}>🔗 {r.title}</a>)}</div></div>
                      <div className="space-y-2">
                        {w.tasks.map((t) => (
                          <div key={t.id} className="rounded-xl bg-white/5 p-3">
                            <button className="flex items-center gap-3 text-left w-full" onClick={() => toggle(t, w)}>{t.done ? <CheckCircle2 className="text-emerald-400 shrink-0" /> : <Circle className="text-slate-500 shrink-0" />}<span className={t.done ? 'line-through text-slate-500' : ''}>{t.title}</span></button>
                            {t.project && !t.done && <div className="flex gap-2 mt-2"><input className="input !py-2" placeholder="Paste your GitHub link or describe what you built" value={sub[t.id] || ''} onChange={(e) => setSub({ ...sub, [t.id]: e.target.value })} /><button className="btn btn-primary !px-3" onClick={() => submitProj(t)}><Send size={16} /></button></div>}
                            {review[t.id] && <div className="mt-2 text-sm rounded-lg bg-emerald-500/10 p-2"><b>AI review {review[t.id].score}/100:</b> {review[t.id].feedback}</div>}
                          </div>))}
                      </div>
                    </div>
                  </motion.div>)}
              </AnimatePresence>
            </motion.div>)
        })}
      </div>
      <NextBtn to="/app/projects">Discover portfolio projects</NextBtn>
    </Page>
  )
}
