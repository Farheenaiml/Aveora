import { useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { ScanSearch, Copy, Wand2 } from 'lucide-react'
import api, { errMsg } from '../api'
import { Page, Gauge, Bar, Spinner, NextBtn, Stagger, Item } from '../components/ui'

const SAMPLE = `Junior Full-Stack Developer. We build SaaS products. You will build features with React and TypeScript, design REST APIs in Node.js, work with SQL databases, and ship via Docker. Requirements: strong JavaScript, Git, experience writing tests, understanding of authentication and system design basics.`
const ST = { verified: ['!bg-emerald-500/20', 'verified'], weak: ['!bg-amber-500/20', 'weak'], missing: ['!bg-rose-500/20', 'missing'] }

export default function JobMatch() {
  const [text, setText] = useState(''); const [r, setR] = useState(null); const [busy, setBusy] = useState(false)
  const run = async () => {
    setBusy(true); setR(null)
    try { const { data } = await api.post('/jobs/match', { text }); setR(data) } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  const copy = (t) => { navigator.clipboard.writeText(t); toast.success('Copied') }
  return (
    <Page title="Job Match scanner" subtitle="Paste any job description. AVEORA compares it with your verified skills, shows what is missing and drafts resume bullets you can honestly use.">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <textarea className="input min-h-[280px]" placeholder="Paste the job description here…" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex flex-wrap items-center gap-3 mt-3">
            <button className="btn btn-primary" disabled={busy || text.trim().length < 30} onClick={run}><ScanSearch size={16} />Analyse match</button>
            <button className="btn btn-ghost" onClick={() => setText(SAMPLE)}><Wand2 size={16} />Load sample</button>{busy && <Spinner text="Scanning the job post…" />}
          </div>
        </div>
        <div className="card min-h-[280px]">
          {!r ? <div className="h-full grid place-items-center text-center text-slate-400"><div><ScanSearch className="mx-auto mb-3 text-cyan-400" size={42} />Your match score and gaps appear here.</div></div> : (
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="flex items-center gap-5"><Gauge value={r.match} size={140} label="Match" /><div><div className="text-lg font-bold">{r.verdict}</div><p className="text-sm text-slate-300 mt-1">{r.summary}</p></div></div>
              <div className="mt-4 space-y-2">{r.skills.map((s) => <div key={s.skill}><div className="flex justify-between text-sm"><span>{s.skill}</span><span className={`chip ${ST[s.status][0]}`}>{ST[s.status][1]}</span></div><Bar value={s.level} /></div>)}</div>
            </motion.div>)}
        </div>
      </div>
      {r && (
        <Stagger className="grid md:grid-cols-2 gap-6 mt-6">
          <Item><div className="card h-full"><h3 className="font-bold mb-3">Resume bullet ideas (edit the [placeholders])</h3>
            {r.resume_bullets.map((b) => <div key={b} className="flex gap-2 items-start rounded-xl bg-white/5 p-3 mb-2 text-sm"><span className="flex-1">{b}</span><button onClick={() => copy(b)} className="text-slate-400 hover:text-white"><Copy size={15} /></button></div>)}</div></Item>
          <Item><div className="card h-full"><h3 className="font-bold mb-3">Prepare for the interview</h3><div className="flex flex-wrap gap-2">{r.interview_focus.map((s) => <span key={s} className="chip !bg-indigo-500/20">{s}</span>)}</div>
            {r.missing.length > 0 && <><h3 className="font-bold mt-5 mb-2">Close these gaps first</h3><div className="flex flex-wrap gap-2">{r.missing.map((s) => <span key={s} className="chip !bg-rose-500/20">{s}</span>)}</div></>}</div></Item>
        </Stagger>)}
      <NextBtn to="/app/dashboard">Back to dashboard</NextBtn>
    </Page>
  )
}
