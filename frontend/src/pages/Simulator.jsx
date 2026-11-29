import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import confetti from 'canvas-confetti'
import toast from 'react-hot-toast'
import { Timer, ThumbsUp, TrendingUp } from 'lucide-react'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Page, Gauge, NextBtn, Spinner, Skeletons } from '../components/ui'

export default function Simulator() {
  const { me, refresh } = useApp(); const role = me?.profile?.target_role || 'Full-Stack Developer'
  const [t, setT] = useState(null); const [ans, setAns] = useState(''); const [res, setRes] = useState(null); const [busy, setBusy] = useState(false); const [sec, setSec] = useState(600); 
  useEffect(() => { api.get('/simulator/tasks', { params: { role } }).then((r) => setT(r.data)) }, [role])
  useEffect(() => { if (res) return; const id = setInterval(() => setSec((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(id) }, [res])
  const submit = async () => {
    setBusy(true)
    try { const { data } = await api.post('/simulator/submit', { role, answer: ans }); setRes(data); refresh(); if (data.score >= 70) confetti({ particleCount: 140, spread: 90, origin: { y: 0.6 } }) }
    catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  const mm = String(Math.floor(sec / 60)).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0')
  return (
    <Page title="Career simulator: a day in the life" subtitle={`Try a realistic ${role} practice task adapted to your profile and priority gaps. AI reviews your approach.`}
      actions={<div className={`chip text-base gap-2 ${sec < 60 ? '!bg-rose-500/30' : ''}`}><Timer size={16} />{mm}:{ss}</div>}>
      {!t ? <Skeletons n={2} /> : (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card"><span className="chip !bg-indigo-500/20">{role}</span><h3 className="text-2xl font-bold mt-3">{t.title}</h3><p className="text-slate-300 mt-3 leading-relaxed">{t.brief}</p>
            <p className="text-xs text-slate-500 mt-4">{t.personalization_source === 'llm'
              ? 'Practice scenario personalized with your current profile and skill gaps.'
              : 'Using the role-based sample task because a personalized scenario was unavailable.'}</p>
            {t.last_score != null && <p className="text-xs text-slate-500 mt-4">Your previous score: {t.last_score}</p>}</div>
          <div className="card">
            {!res ? (<>
              <textarea className="input min-h-[260px]" placeholder="Write your approach like you'd explain it to your team lead…" value={ans} onChange={(e) => setAns(e.target.value)} />
              <div className="flex items-center gap-4 mt-3"><button className="btn btn-primary" disabled={busy || ans.trim().length < 20} onClick={submit}>Submit for AI review</button>{busy && <Spinner text="Reviewing your work…" />}</div></>) : (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
                <div className="flex justify-center"><Gauge value={res.score} label="Task score" size={170} /></div>
                <div><div className="font-semibold flex items-center gap-2 text-emerald-400"><ThumbsUp size={16} />Strengths</div><ul className="list-disc ml-6 text-sm text-slate-300">{res.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>
                <div><div className="font-semibold flex items-center gap-2 text-amber-400"><TrendingUp size={16} />Improve</div><ul className="list-disc ml-6 text-sm text-slate-300">{res.improve.map((s) => <li key={s}>{s}</li>)}</ul></div>
                <div className="rounded-xl bg-white/5 p-3 text-sm"><b>Role fit:</b> {res.fit}</div>
                <button className="btn btn-ghost" onClick={() => { setRes(null); setAns(''); setSec(600) }}>Retry</button>
              </motion.div>)}
          </div>
        </div>
      )}
      <NextBtn to="/app/roadmap">Build my roadmap</NextBtn>
    </Page>
  )
}
