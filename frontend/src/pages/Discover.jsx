import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Target as TargetIcon, CheckCircle2 } from 'lucide-react'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Page, Bar, Skeletons, NextBtn, Stagger, Item, Count } from '../components/ui'

export default function Discover() {
  const { me, refresh } = useApp(); const [roles, setRoles] = useState(null)
  useEffect(() => { api.get('/careers/recommend').then((r) => setRoles(r.data.roles)).catch((e) => toast.error(errMsg(e))) }, [])
  const choose = async (role) => { await api.put('/profile', { target_role: role, target_roles: [role] }); await refresh(); toast.success(`Target set: ${role}`) }
  const cur = me?.profile?.target_role
  return (
    <Page title="Your best-fit careers" subtitle="Profile-fit estimates use your verified skills, resume, claimed skills and interests—not current hiring data. Pick the path you want to pursue.">
      {!roles ? <Skeletons n={4} /> : (
        <Stagger className="grid md:grid-cols-2 gap-4">
          {roles.map((r, i) => (
            <Item key={r.role}>
              <motion.div whileHover={{ y: -4 }} className={`card h-full ${cur === r.role ? '!border-cyan-400/60' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div><div className="text-xs text-slate-400">#{i + 1} match</div><div className="text-xl font-bold">{r.role}</div></div>
                  <div className="text-3xl font-extrabold gradient-text"><Count value={r.fit} />%</div>
                </div>
                <div className="my-3"><Bar value={r.fit} /></div>
                <p className="text-sm text-slate-300">{r.why}</p>
                <div className="mt-3 rounded-xl bg-white/5 p-3 text-xs space-y-1 text-slate-300"><div><b>Next step:</b> {r.next_step}</div><div><b>Skills to build:</b> {r.recommended_skills.join(', ')}</div><div><b>Suggested action:</b> {r.suggested_action}</div></div>
                <div className="flex flex-wrap gap-2 mt-3">{r.have.map((s) => <span key={s} className="chip !bg-emerald-500/15">{s}</span>)}<span className="chip !bg-rose-500/15">gap: {r.top_gap}</span></div>
                <button className={`btn mt-4 ${cur === r.role ? 'btn-ghost' : 'btn-primary'}`} onClick={() => choose(r.role)}>
                  {cur === r.role ? <><CheckCircle2 size={16} />Selected</> : <><TargetIcon size={16} />Set as my target</>}
                </button>
              </motion.div>
            </Item>
          ))}
        </Stagger>
      )}
      <NextBtn to="/app/verify" disabled={!cur}>{cur ? 'Verify my skills' : 'Select a target role first'}</NextBtn>
    </Page>
  )
}
