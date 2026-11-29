import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'
import { ShieldCheck, BadgeCheck, ChevronRight } from 'lucide-react'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Page, Bar, Spinner, NextBtn, Count } from '../components/ui'

export default function Verify() {
  const { refresh } = useApp()
  const [skills, setSkills] = useState([]); const [q, setQ] = useState(null); const [ans, setAns] = useState(''); const [busy, setBusy] = useState(false)
  const [fb, setFb] = useState(null); const [done, setDone] = useState(null)
  const load = () => api.get('/skills/graph').then((r) => setSkills(r.data.skills))
  useEffect(() => { load() }, [])
  const start = async (skill) => {
    setBusy(true); setDone(null); setFb(null); setAns('')
    try { const { data } = await api.post('/skills/verify/start', { skill }); setQ(data) } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  const submit = async () => {
    setBusy(true)
    try {
      const { data } = await api.post('/skills/verify/answer', { skill: q.skill, answer: ans })
      setFb({ score: data.score, text: data.feedback }); setAns('')
      if (data.done) { setDone(data); confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 } }); load(); refresh() } else setQ({ ...q, ...data })
    } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  return (
    <Page title="Verify your skills" subtitle="Answer 3 adaptive questions per skill. Difficulty goes up or down with your answers, so your level is earned, not claimed.">
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 card max-h-[560px] overflow-y-auto space-y-2">
          {skills.map((s) => (
            <button key={s.skill} onClick={() => start(s.skill)} className={`w-full text-left rounded-xl p-3 border transition hover:bg-white/10 ${q?.skill === s.skill ? 'border-cyan-400/60 bg-white/10' : 'border-white/10'}`}>
              <div className="flex items-center justify-between"><span className="font-semibold">{s.skill}</span>
                {s.verified ? <span className="chip !bg-emerald-500/20 gap-1"><BadgeCheck size={13} />{s.level}</span> : <span className="chip">{s.claimed ? 'claimed' : 'missing'}</span>}</div>
              <div className="mt-2"><Bar value={s.level} /></div>
            </button>
          ))}
        </div>
        <div className="lg:col-span-3 card min-h-[360px]">
          {!q && <div className="h-full grid place-items-center text-slate-400 text-center"><div><ShieldCheck className="mx-auto mb-3 text-cyan-400" size={40} />Pick a skill on the left to start the micro-interview.</div></div>}
          {q && !done && (
            <AnimatePresence mode="wait">
              <motion.div key={q.step + q.skill} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
                <div className="flex items-center justify-between mb-3"><span className="chip">{q.skill}</span><span className="chip">Question {q.step}/{q.total} · {q.difficulty}</span></div>
                {fb && <div className="mb-4 rounded-xl bg-white/5 p-3 text-sm"><b>Last answer: {fb.score}/100</b> · {fb.text}</div>}
                <p className="text-lg font-semibold mb-4">{q.question}</p>
                <textarea className="input min-h-[150px]" placeholder="Type your answer like you would in an interview…" value={ans} onChange={(e) => setAns(e.target.value)} />
                <div className="mt-3 flex items-center gap-4"><button className="btn btn-primary" disabled={busy || ans.trim().length < 5} onClick={submit}>Submit answer<ChevronRight size={16} /></button>{busy && <Spinner text="AI is grading…" />}</div>
              </motion.div>
            </AnimatePresence>
          )}
          {done && (
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center py-8">
              <BadgeCheck className="mx-auto text-emerald-400" size={48} />
              <div className="text-sm text-slate-400 mt-2">Verified level for {q.skill}</div>
              <div className="text-7xl font-extrabold gradient-text"><Count value={done.level} /></div>
              {done.previous != null && <div className="text-sm text-slate-400">previously {done.previous}</div>}
              <p className="text-slate-300 mt-3 max-w-md mx-auto">{done.feedback}</p>
              <button className="btn btn-ghost mt-5" onClick={() => { setQ(null); setDone(null) }}>Verify another skill</button>
            </motion.div>
          )}
        </div>
      </div>
      <NextBtn to="/app/graph">See my skill graph</NextBtn>
    </Page>
  )
}
