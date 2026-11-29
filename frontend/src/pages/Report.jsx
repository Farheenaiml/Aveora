import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Printer, Copy, BadgeCheck } from 'lucide-react'
import api from '../api'
import { Page, Gauge, Bar, Skeletons } from '../components/ui'

export default function Report() {
  const [r, setR] = useState(null)
  useEffect(() => { api.get('/report').then((x) => setR(x.data)) }, [])
  if (!r) return <Page title="Career readiness report"><Skeletons /></Page>
  const copy = () => { navigator.clipboard.writeText(location.href); toast.success('Link copied') }
  return (
    <Page title="Career readiness report" subtitle={`${r.profile.name} · target: ${r.profile.target_role || '-'}`}
      actions={<div className="flex gap-2 print:hidden"><button className="btn btn-ghost" onClick={copy}><Copy size={16} />Copy share link</button><button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} />Print / Save PDF</button></div>}>
      <div className="grid md:grid-cols-3 gap-4">
        <div className="card flex justify-center"><Gauge value={r.readiness.score} /></div>
        <div className="card md:col-span-2 space-y-2"><h3 className="font-bold">Verified skills</h3>
          {r.skills.length === 0 && <p className="text-slate-500 text-sm">No verified skills yet.</p>}
          {r.skills.map((s) => <div key={s.skill}><div className="flex justify-between text-sm"><span className="flex items-center gap-1"><BadgeCheck size={14} className="text-emerald-400" />{s.skill}</span><b>{s.level}</b></div><Bar value={s.level} /></div>)}</div>
        <div className="card"><h3 className="font-bold mb-2">Projects shipped</h3>{r.projects.length ? <ul className="text-sm space-y-1">{r.projects.map((p) => <li key={p.title}>Week {p.week}: {p.title}</li>)}</ul> : <p className="text-slate-500 text-sm">None yet.</p>}</div>
        <div className="card"><h3 className="font-bold mb-2">Simulator</h3>{Object.entries(r.simulator).map(([k, v]) => <div key={k} className="text-sm">{k}: <b>{v}</b>/100</div>)}{!Object.keys(r.simulator).length && <p className="text-slate-500 text-sm">Not taken yet.</p>}</div>
        <div className="card"><h3 className="font-bold mb-2">Next focus</h3><div className="flex flex-wrap gap-2">{r.gaps.map((g) => <span key={g} className="chip !bg-rose-500/15">{g}</span>)}</div></div>
      </div>
    </Page>
  )
}
