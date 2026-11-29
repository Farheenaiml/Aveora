import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, Legend } from 'recharts'
import api from '../api'
import { useApp } from '../store'
import { Page, NextBtn, Skeletons } from '../components/ui'

const color = (s) => (s.verified ? '#22d3ee' : s.claimed ? '#a78bfa' : '#f43f5e')

export default function Graph() {
  const { me } = useApp()
  const nav = useNavigate(); const [data, setData] = useState(null); const [sel, setSel] = useState(null)
  useEffect(() => { api.get('/skills/graph').then((r) => setData(r.data)) }, [me])
  if (!data) return <Page title="Skill graph"><Skeletons /></Page>
  const skills = data.skills.slice(0, 18), W = 520, C = W / 2, R = 190
  const radar = data.skills.filter((s) => s.needed).slice(0, 10).map((s) => ({ skill: s.skill, You: s.level, Priority: s.weight * 10 }))
  return (
    <Page title="Your skill graph" subtitle={`Node size = verified level. Cyan = verified · violet = claimed · red = missing for ${data.role || 'your role'}. Click a node.`}>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card">
          <svg viewBox={`0 0 ${W} ${W}`} className="w-full">
            {skills.map((s, i) => { const a = (i / skills.length) * Math.PI * 2 - Math.PI / 2; const x = C + R * Math.cos(a), y = C + R * Math.sin(a)
              return <motion.line key={'l' + s.skill} x1={C} y1={C} x2={x} y2={y} stroke="rgba(255,255,255,.12)" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2 + i * 0.04 }} /> })}
            <circle cx={C} cy={C} r="34" fill="url(#cg)" /><defs><linearGradient id="cg"><stop offset="0" stopColor="#6366f1" /><stop offset="1" stopColor="#22d3ee" /></linearGradient></defs>
            <text x={C} y={C + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="white">YOU</text>
            {skills.map((s, i) => { const a = (i / skills.length) * Math.PI * 2 - Math.PI / 2; const x = C + R * Math.cos(a), y = C + R * Math.sin(a); const r = 14 + s.level / 8
              return (
                <motion.g key={s.skill} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.05, type: 'spring' }} style={{ originX: `${x}px`, originY: `${y}px`, cursor: 'pointer' }} whileHover={{ scale: 1.15 }} onClick={() => setSel(s)}>
                  <circle cx={x} cy={y} r={r} fill={color(s)} fillOpacity="0.25" stroke={color(s)} strokeWidth={sel?.skill === s.skill ? 4 : 2} />
                  <text x={x} y={y + 3} textAnchor="middle" fontSize="9" fontWeight="600" fill="white">{s.skill.length > 11 ? s.skill.slice(0, 10) + '…' : s.skill}</text>
                </motion.g>)
            })}
          </svg>
        </div>
        <div className="space-y-6">
          <div className="card h-80">
            <h3 className="font-bold mb-1">Your level vs personalized priorities</h3>
            <p className="text-xs text-slate-500">AI learning-priority estimates, not live labor-market measurements.</p>
            <ResponsiveContainer width="100%" height="92%">
              <RadarChart data={radar}><PolarGrid stroke="rgba(255,255,255,.15)" /><PolarAngleAxis dataKey="skill" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar name="Priority estimate" dataKey="Priority" stroke="#f472b6" fill="#f472b6" fillOpacity={0.15} /><Radar name="You" dataKey="You" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.4} /><Legend /></RadarChart>
            </ResponsiveContainer>
          </div>
          <motion.div key={sel?.skill} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card">
            {sel ? (<><div className="flex justify-between"><h3 className="text-xl font-bold">{sel.skill}</h3><span className="chip">{sel.verified ? 'verified' : sel.claimed ? 'claimed' : 'missing'}</span></div>
              <p className="text-slate-400 text-sm mt-1">Level {sel.level}/100 · confidence {sel.confidence}% · priority {sel.weight || '–'}/10</p>
              <button className="btn btn-primary mt-3" onClick={() => nav('/app/verify')}>{sel.verified ? 'Re-verify' : 'Verify this skill'}</button></>) : <p className="text-slate-400">Select a node to see details and next actions.</p>}
          </motion.div>
        </div>
      </div>
      <NextBtn to="/app/gap">Review personalized skill priorities</NextBtn>
    </Page>
  )
}
