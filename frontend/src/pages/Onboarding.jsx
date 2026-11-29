import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Github, FileText, Plus, Save } from 'lucide-react'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Page, NextBtn, Spinner } from '../components/ui'

export default function Onboarding() {
  const { me, refresh } = useApp()
  const [roles, setRoles] = useState([]); const [f, setF] = useState({ name: '', year: '', education: '', branch: '', interests: '', target_role: '', github: '', hours_per_week: 8, timeline_weeks: 8 })
  const [resume, setResume] = useState(''); const [skills, setSkills] = useState([]); const [extra, setExtra] = useState(''); const [summary, setSummary] = useState(''); const [busy, setBusy] = useState('')
  useEffect(() => { api.get('/market/roles').then((r) => setRoles(r.data.roles)) }, [])
  useEffect(() => {
    if (me) { const p = me.profile; setF({ name: p.name || '', year: p.year || '', education: p.education || '', hours_per_week: p.hours_per_week || 8, timeline_weeks: p.timeline_weeks || 8, branch: p.branch || '', interests: (p.interests || []).join(', '), target_role: p.target_role || '', github: p.github || '' }); setSkills(me.claimed || []); setSummary(p.resume_summary || '') }
  }, [me])
  const run = async (key, fn) => { setBusy(key); try { await fn() } catch (e) { toast.error(errMsg(e)) } finally { setBusy('') } }
  const save = () => run('save', async () => {
    await api.put('/profile', { ...f, hours_per_week: +f.hours_per_week, timeline_weeks: +f.timeline_weeks, interests: f.interests.split(',').map((s) => s.trim()).filter(Boolean), target_roles: f.target_role ? [f.target_role] : [] })
    await refresh(); toast.success('Profile saved')
  })
  const parse = () => run('resume', async () => { const { data } = await api.post('/profile/resume', { text: resume, include_summary: true }); setSkills(data.claimed); setSummary(data.summary || ''); await refresh(); toast.success(`Found ${data.skills.length} skills`) })
  const gh = () => run('gh', async () => {
    const { data } = await api.post('/profile/github', { username: f.github })
    if (data.ok) { toast.success(`GitHub: ${data.skills.length} skills from ${data.repos.length} repos`); await refresh() } else toast.error(data.error)
  })
  const addSkill = () => run('add', async () => { if (!extra.trim()) return; const { data } = await api.post('/profile/resume', { text: extra }); setSkills(data.claimed); setExtra('') })
  const onFile = (e) => {
    const file = e.target.files[0]; if (!file) return
    if (file.name.toLowerCase().endsWith('.pdf')) {
      const fd = new FormData(); fd.append('file', file)
      return run('resume', async () => { const { data } = await api.post('/profile/resume/file', fd); setSkills(data.claimed); setSummary(data.summary || ''); await refresh(); toast.success(`PDF read: found ${data.skills.length} skills`) })
    }
    setSummary('')
    file.text().then(setResume).catch((e) => toast.error(errMsg(e)))
  }

  return (
    <Page title="Build your profile" subtitle="Tell us who you are. The more evidence you add, the sharper your plan gets.">
      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div className="card space-y-3" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          <h3 className="font-bold">About you</h3>
          <input className="input" placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input className="input" placeholder="Year (e.g. Final year)" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })} />
            <input className="input" placeholder="Branch" value={f.branch} onChange={(e) => setF({ ...f, branch: e.target.value })} />
          </div>
          <input className="input" placeholder="Education (e.g. B.Tech Computer Science)" value={f.education} onChange={(e) => setF({ ...f, education: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-400">Learning hours / week<input type="number" min="2" max="40" className="input mt-1" value={f.hours_per_week} onChange={(e) => setF({ ...f, hours_per_week: e.target.value })} /></label>
            <label className="text-xs text-slate-400">Target timeline (weeks)<input type="number" min="3" max="12" className="input mt-1" value={f.timeline_weeks} onChange={(e) => setF({ ...f, timeline_weeks: e.target.value })} /></label>
          </div>
          <input className="input" placeholder="Interests (comma separated: web, data, security…)" value={f.interests} onChange={(e) => setF({ ...f, interests: e.target.value })} />
          <select className="input" value={f.target_role} onChange={(e) => setF({ ...f, target_role: e.target.value })}>
            <option value="">Target role (you can change later)</option>
            {roles.map((r) => <option key={r} value={r} className="text-black">{r}</option>)}
          </select>
          <button className="btn btn-primary w-full" onClick={save} disabled={busy === 'save'}><Save size={16} />Save profile</button>
        </motion.div>
        <motion.div className="card space-y-3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          <h3 className="font-bold flex items-center gap-2"><FileText size={18} />Resume analysis</h3>
          <textarea className="input min-h-[120px]" placeholder="Paste your resume text here…" value={resume} onChange={(e) => setResume(e.target.value)} />
          <div className="flex gap-2 flex-wrap">
            <input type="file" accept=".pdf,.txt,.md" onChange={onFile} className="text-xs text-slate-400" />
            <button className="btn btn-ghost" onClick={parse} disabled={!resume || busy === 'resume'}>{busy === 'resume' ? 'Extracting…' : 'Extract skills'}</button>
          </div>
          {summary && <div className="rounded-xl border border-white/10 bg-white/5 p-3" aria-live="polite"><div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Resume summary</div><p className="mt-2 text-sm text-slate-200">{summary}</p></div>}
          <h3 className="font-bold flex items-center gap-2 pt-2"><Github size={18} />GitHub</h3>
          <div className="flex gap-2"><input className="input" placeholder="GitHub username" value={f.github} onChange={(e) => setF({ ...f, github: e.target.value })} /><button className="btn btn-ghost" onClick={gh} disabled={!f.github || busy === 'gh'}>Import</button></div>
          <div className="flex gap-2"><input className="input" placeholder="Add a skill manually" value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSkill()} /><button className="btn btn-ghost" onClick={addSkill}><Plus size={16} /></button></div>
          {busy && <Spinner text="Working…" />}
        </motion.div>
      </div>
      <div className="card mt-6">
        <h3 className="font-bold mb-3">Skills detected ({skills.length}) <span className="text-xs text-slate-500 font-normal">— claimed, not yet verified</span></h3>
        <div className="flex flex-wrap gap-2">
          {skills.length === 0 && <span className="text-slate-500 text-sm">Nothing yet. Add a resume, GitHub or type a skill.</span>}
          {skills.map((s, i) => <motion.span key={s} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.03 }} className="chip !bg-indigo-500/20">{s}</motion.span>)}
        </div>
      </div>
      <NextBtn to="/app/discover">Discover my best-fit careers</NextBtn>
    </Page>
  )
}
