import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Lightbulb, Clock, Star, FolderGit2, Target } from 'lucide-react'
import api from '../api'
import { Page, Skeletons, NextBtn, Stagger, Item } from '../components/ui'

const LV = { Beginner: '!bg-emerald-500/20', Intermediate: '!bg-amber-500/20', Advanced: '!bg-rose-500/20' }

export default function Projects() {
  const [d, setD] = useState(null)
  useEffect(() => { api.get('/projects').then((r) => setD(r.data)) }, [])
  return (
    <Page title="Projects to build your portfolio" subtitle={d ? `Picked for a ${d.role} at your current level (${d.level}). ${d.generation_source === 'llm' ? 'AI-personalized from your profile and skill gaps.' : 'Showing role-based sample projects because AI personalization is unavailable.'} Start with the highlighted one.` : 'Matching projects to your level and gaps…'}>
      {!d ? <Skeletons n={3} /> : (
        <Stagger className="grid lg:grid-cols-3 gap-4">
          {d.projects.map((p) => (
            <Item key={p.title}>
              <motion.div whileHover={{ y: -6 }} className={`card h-full flex flex-col ${p.start_here ? '!border-cyan-400/60 shadow-cyan-500/20' : ''}`}>
                <div className="flex items-center justify-between mb-2"><span className={`chip ${LV[p.level]}`}>{p.level}</span>{p.start_here && <span className="chip !bg-cyan-500/20 gap-1"><Star size={12} />Start here</span>}</div>
                <h3 className="text-xl font-bold flex items-center gap-2"><Lightbulb size={18} className="text-cyan-400" />{p.title}</h3>
                <p className="text-sm text-slate-300 mt-2">{p.description}</p>
                <p className="text-sm mt-3 rounded-xl bg-white/5 p-3"><Target size={14} className="inline mr-1 text-indigo-300" />{p.why}</p>
                <div className="flex flex-wrap gap-2 mt-3">{p.skills.map((s) => <span key={s} className={`chip ${p.fills_gaps.includes(s) ? '!bg-rose-500/20' : ''}`}>{s}</span>)}</div>
                <ul className="list-disc ml-5 text-sm text-slate-400 mt-3 flex-1">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                <div className="flex items-center justify-between text-xs text-slate-400 mt-4"><span className="flex items-center gap-1"><Clock size={13} />~{p.est_hours} hrs (≈{p.weeks} wk)</span><span className="flex items-center gap-1"><FolderGit2 size={13} />portfolio-ready</span></div>
              </motion.div>
            </Item>
          ))}
        </Stagger>
      )}
      <p className="text-xs text-slate-500 mt-4">Red chips = skills this project closes from your gap list.</p>
      <NextBtn to="/app/interview">Prepare for interviews</NextBtn>
    </Page>
  )
}
