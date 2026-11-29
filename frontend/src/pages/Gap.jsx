import { useEffect, useState } from 'react'
import { BarChart, Bar as RBar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Target } from 'lucide-react'
import api from '../api'
import { useApp } from '../store'
import { Page, NextBtn, Skeletons, Count, Stagger, Item } from '../components/ui'

export default function Gap() {
  const { me } = useApp(); const [roles, setRoles] = useState([]); const [role, setRole] = useState(''); const [d, setD] = useState(null)
  useEffect(() => { api.get('/market/roles').then((r) => setRoles(r.data.roles)) }, [])
  useEffect(() => { setD(null); api.get('/market/gap', { params: role ? { role } : {} }).then((r) => setD(r.data)) }, [role, me])
  return (
    <Page title="Personalized skill priorities" subtitle="An estimate based on your profile, resume, and skill evidence—not live job-market data."
      actions={<select className="input !w-64" value={role} onChange={(e) => setRole(e.target.value)}><option value="">My target role</option>{roles.map((r) => <option key={r} className="text-black">{r}</option>)}</select>}>
      {!d ? <Skeletons n={4} /> : (
        <>
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div className="card"><div className="text-sm text-slate-400">Role</div><div className="text-xl font-bold">{d.role}</div><div className="text-5xl font-extrabold gradient-text mt-2"><Count value={d.coverage} />%</div><div className="text-sm text-slate-400">weighted skill coverage</div></div>
            <div className="card md:col-span-2"><div className="text-sm text-slate-400 flex items-center gap-1"><Target size={14} />Prioritize these skills</div>
              <div className="flex flex-wrap gap-3 mt-3">{d.top3.map((s, i) => <div key={s} className="rounded-2xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 border border-white/10 px-5 py-3"><div className="text-xs text-slate-400">#{i + 1}</div><div className="text-lg font-bold">{s}</div></div>)}</div>
              <div className="text-xs text-slate-500 mt-4">{d.priority_source === 'llm'
                ? 'AI-personalized priority estimate · not a live market measurement'
                : 'Sample fallback priorities · personalized estimates are unavailable right now'}</div></div>
          </div>
          {d.insight && (
            <div className="grid md:grid-cols-3 gap-4 mb-6">{[['Existing skills', d.insight.existing, 'text-emerald-400'], ['Identified gap', d.insight.gap, 'text-rose-400'], ['Recommended next step', d.insight.next_step, 'text-cyan-400']].map(([t, v, c]) => <div key={t} className="card"><div className={`text-xs font-bold uppercase tracking-wide ${c}`}>{t}</div><p className="mt-2 text-sm">{v}</p></div>)}</div>)}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="card h-[420px]"><h3 className="font-bold mb-2">Gap score by skill</h3>
              <ResponsiveContainer width="100%" height="92%"><BarChart data={d.gaps} layout="vertical" margin={{ left: 30 }}><XAxis type="number" hide /><YAxis type="category" dataKey="skill" width={110} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#1e1b4b', border: 'none', borderRadius: 12 }} /><RBar dataKey="gap" radius={6} isAnimationActive>{d.gaps.map((g, i) => <Cell key={i} fill={i < 3 ? '#f43f5e' : '#6366f1'} />)}</RBar></BarChart></ResponsiveContainer></div>
            <Stagger className="card space-y-2 max-h-[420px] overflow-y-auto">
              {d.gaps.map((g) => <Item key={g.skill}><div className="flex items-center justify-between rounded-xl bg-white/5 px-4 py-2.5 text-sm"><span className="font-semibold">{g.skill}</span>
                <span className="text-slate-400">priority {g.weight}/10 · you {g.level} {g.verified ? '✓' : g.claimed ? '(claimed)' : ''}</span></div></Item>)}
            </Stagger>
          </div>
        </>
      )}
      <NextBtn to="/app/simulator">Try your personalized career task</NextBtn>
    </Page>
  )
}
