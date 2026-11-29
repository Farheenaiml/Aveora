import { motion } from 'framer-motion'
import { useNavigate, Link } from 'react-router-dom'
import { Compass, ShieldCheck, Target, Map, FlaskConical, RefreshCw, Rocket, ArrowRight, Lightbulb, Briefcase, ScanSearch, LineChart, Trophy, Check, X, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { useState } from 'react'
import api, { errMsg } from '../api'
import { useApp } from '../store'
import { Stagger, Item, Aurora, Typewriter, Marquee, Count } from '../components/ui'

const NODES = [['React', 12, 30, 'bg-cyan-500/20'], ['SQL', 78, 18, 'bg-indigo-500/25'], ['Python', 70, 62, 'bg-violet-500/25'], ['Git', 20, 70, 'bg-emerald-500/20'],
  ['Docker', 48, 8, 'bg-sky-500/20'], ['APIs', 88, 44, 'bg-fuchsia-500/20'], ['Testing', 40, 80, 'bg-amber-500/20'], ['TypeScript', 6, 52, 'bg-blue-500/25']]
const FEATURES = [
  [ShieldCheck, 'Evidence-verified skills', 'An adaptive AI micro-interview scores what you can really do, not what you claim.'],
  [Target, 'Personalized skill priorities', 'AI uses your profile, resume and skill evidence to prioritize what to learn next.'],
  [FlaskConical, 'Career simulator', 'Try a real "day in the life" task before you commit to a path.'],
  [Map, 'Adaptive roadmap', 'Sized to your hours per week and timeline, scaled to your level, re-planned weekly by n8n.'],
  [Lightbulb, 'Project recommendations', 'Portfolio projects matched to your level and the exact gaps you need to close.'],
  [Briefcase, 'Interview prep', 'Role-specific mock questions with instant AI feedback and an apply-readiness check.'],
  [ScanSearch, 'Job Match scanner', 'Paste any job post. See your match %, missing skills and tailored resume bullets.'],
  [LineChart, 'Career Forecast', 'Predicts the week you become apply-ready under three pacing scenarios.'],
  [Trophy, 'XP, levels & badges', 'Progress that feels rewarding: earn badges as you verify skills and ship projects.'],
]
const STATS = [[12, '', 'guided journey steps'], [8, '', 'career paths covered'], [13, '+', 'AI touchpoints'], [3, '', 'forecast scenarios']]
const ROWS = [['Skills', 'Self-rated checklists', 'Verified by adaptive AI interview'], ['Gaps', 'Generic skill lists', 'Personalized from your profile and skill evidence'], ['Roadmap', 'Static, one size fits all', 'Fits your hours, level, re-plans weekly'],
  ['Progress', 'Tick boxes', 'Readiness score + forecast + badges'], ['Applying', 'Out of scope', 'Job Match scanner + interview prep']]

export default function Landing() {
  const nav = useNavigate(); const { login } = useApp(); const [busy, setBusy] = useState(false)
  const demo = async () => {
    setBusy(true)
    try { const { data } = await api.post('/auth/demo'); localStorage.removeItem('ct_seen'); await login(data.token); nav('/app/dashboard') }
    catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  return (
    <div className="min-h-screen overflow-hidden relative">
      <Aurora />
      <header className="max-w-6xl mx-auto flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 text-xl font-extrabold"><Compass className="text-cyan-400" /><span className="gradient-text shine">AVEORA</span></div>
        <div className="flex gap-2"><button onClick={demo} className="btn btn-ghost hidden sm:inline-flex">Try the demo</button><Link to="/auth" className="btn btn-primary !py-2">Sign in</Link></div>
      </header>
      <section className="max-w-6xl mx-auto px-6 pt-8 pb-20 grid md:grid-cols-2 gap-10 items-center">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="chip mb-5 gap-1"><Sparkles size={12} className="text-cyan-300" />A new dawn of opportunities</span>
          <h1 className="text-5xl md:text-6xl font-extrabold leading-[1.05] tracking-tight">Become a <br /><Typewriter className="gradient-text" words={['Full-Stack Developer', 'Data Scientist', 'Cybersecurity Analyst', 'Product Manager', 'UI/UX Designer']} /></h1>
          <p className="text-slate-400 text-lg mt-5 max-w-xl">AVEORA uses your profile, resume and verified skills to prioritize what to learn, then builds a plan that <b className="text-slate-200">re-plans itself every week</b>.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <Link to="/auth" className="btn btn-primary">Start my journey <ArrowRight size={18} /></Link>
            <button onClick={demo} disabled={busy} className="btn btn-ghost">{busy ? 'Loading demo…' : '▶ Try the 30-second demo'}</button>
          </div>
        </motion.div>
        <div className="relative h-[380px] md:h-[440px]">
          <div className="absolute inset-0 rounded-[2rem] border border-white/10 bg-white/5 backdrop-blur-xl glow-ring" />
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full border border-dashed border-cyan-400/30" />
          <motion.div animate={{ rotate: -360 }} transition={{ duration: 60, repeat: Infinity, ease: 'linear' }} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full border border-dashed border-indigo-400/20" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 grid place-items-center shadow-2xl shadow-indigo-500/50">
            <div className="text-center"><div className="text-xs font-extrabold tracking-widest">YOUR</div><div className="text-xs font-extrabold tracking-widest">PROFILE</div></div>
          </div>
          {NODES.map(([t, x, y, c], i) => (
            <motion.div key={t} className={`absolute chip ${c} floaty`} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.5}s` }} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.12 }}>{t}</motion.div>
          ))}
        </div>
      </section>
      <Marquee items={['Evidence-verified skills', 'Personalized priorities', 'Career simulator', 'Adaptive roadmap', 'Portfolio projects', 'Interview prep', 'Job Match scanner', 'Career Forecast', 'n8n weekly loop', 'XP & badges']} />
      <section className="max-w-6xl mx-auto px-6 py-16">
        <Stagger className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {STATS.map(([n, s, l]) => <Item key={l}><div className="card text-center"><div className="text-4xl font-extrabold gradient-text"><Count value={n} />{s}</div><div className="text-xs text-slate-400 mt-1">{l}</div></div></Item>)}
        </Stagger>
      </section>
      <section className="max-w-6xl mx-auto px-6 pb-16">
        <h2 className="text-3xl font-bold text-center mb-10">Three questions. <span className="gradient-text">One clear journey.</span></h2>
        <Stagger className="grid md:grid-cols-3 gap-4">
          {[['1', 'Where do I stand?', 'Skills verified by AI, shown as an interactive graph.'], ['2', 'What do I need?', 'Profile-based skill priorities show what to focus on next.'], ['3', 'What next?', 'A roadmap, projects and interview prep that adapt weekly.']].map(([n, t, d]) => (
            <Item key={n}><motion.div whileHover={{ y: -6 }} className="card h-full"><div className="text-5xl font-extrabold gradient-text">{n}</div><div className="text-xl font-bold mt-2">{t}</div><p className="text-slate-400 mt-1">{d}</p></motion.div></Item>
          ))}
        </Stagger>
      </section>
      <section className="max-w-6xl mx-auto px-6 pb-16">
        <Stagger className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(([Icon, t, d]) => (
            <Item key={t}><motion.div whileHover={{ y: -6, scale: 1.02 }} className="card h-full"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/30 to-cyan-500/20 grid place-items-center mb-3"><Icon className="text-cyan-300" size={20} /></div><div className="font-bold">{t}</div><p className="text-sm text-slate-400 mt-1">{d}</p></motion.div></Item>
          ))}
        </Stagger>
      </section>
      <section className="max-w-4xl mx-auto px-6 pb-20">
        <h2 className="text-3xl font-bold text-center mb-8">Not another <span className="gradient-text">learning platform</span></h2>
        <div className="card !p-0 overflow-hidden">
          <div className="grid grid-cols-3 text-xs uppercase tracking-wider text-slate-400 p-4 border-b border-white/10"><div /><div>Typical platforms</div><div className="text-cyan-300">AVEORA</div></div>
          {ROWS.map(([a, b, c], i) => (
            <motion.div key={a} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }} className="grid grid-cols-3 gap-2 p-4 border-b border-white/5 text-sm items-center">
              <div className="font-bold">{a}</div><div className="text-slate-400 flex gap-2"><X size={15} className="text-rose-400 shrink-0 mt-0.5" />{b}</div><div className="flex gap-2"><Check size={15} className="text-emerald-400 shrink-0 mt-0.5" />{c}</div>
            </motion.div>
          ))}
        </div>
        <div className="text-center mt-12"><button onClick={demo} className="btn btn-primary !px-8 !py-3 text-lg">See it in 30 seconds <ArrowRight size={18} /></button>
          <p className="text-xs text-slate-500 mt-3">No signup needed. A pre-filled demo student is ready.</p></div>
      </section>
    </div>
  )
}
