import { useEffect, useState } from 'react'
import { motion, animate } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Loader2 } from 'lucide-react'

export function Page({ title, subtitle, children, actions }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} className="max-w-6xl mx-auto px-4 md:px-8 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight"><span className="gradient-text">{title}</span></h1>
          {subtitle && <p className="text-slate-400 mt-2 max-w-2xl">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </motion.div>
  )
}

export const Stagger = ({ children, className = '' }) => (
  <motion.div className={className} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>{children}</motion.div>
)
export const Item = ({ children, className = '' }) => (
  <motion.div className={className} variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}>{children}</motion.div>
)

export function Count({ value, duration = 1.2 }) {
  const [v, setV] = useState(0)
  useEffect(() => { const c = animate(0, value || 0, { duration, onUpdate: (x) => setV(Math.round(x)) }); return () => c.stop() }, [value])
  return <>{v}</>
}

export function Gauge({ value = 0, size = 190, label = 'Readiness' }) {
  const r = size / 2 - 14, circ = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#6366f1" /><stop offset="100%" stopColor="#22d3ee" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.1)" strokeWidth="14" fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke="url(#g)" strokeWidth="14" fill="none" strokeLinecap="round"
          strokeDasharray={circ} initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: circ * (1 - value / 100) }} transition={{ duration: 1.4, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-5xl font-extrabold"><Count value={value} /></div>
        <div className="text-xs text-slate-400 uppercase tracking-widest">{label}</div>
      </div>
    </div>
  )
}

export function Bar({ value, color = 'from-indigo-500 to-cyan-400' }) {
  return (
    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
      <motion.div className={`h-full rounded-full bg-gradient-to-r ${color}`} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 1 }} />
    </div>
  )
}

export const Spinner = ({ text = 'AI is thinking…' }) => (
  <div className="flex items-center gap-3 text-slate-300"><Loader2 className="animate-spin" size={18} />{text}</div>
)
export const Skeletons = ({ n = 3 }) => <div className="grid gap-3">{Array.from({ length: n }).map((_, i) => <div key={i} className="skeleton h-20" />)}</div>

export function NextBtn({ to, children = 'Next step', disabled }) {
  const nav = useNavigate()
  return <button disabled={disabled} onClick={() => nav(to)} className="btn btn-primary mt-8">{children}<ArrowRight size={18} /></button>
}

export const Aurora = () => (
  <div className="aurora fixed inset-0 -z-10 overflow-hidden pointer-events-none"><div className="blob b1" /><div className="blob b2" /><div className="blob b3" /><div className="grid-fade" /></div>
)

export function Typewriter({ words, className = '' }) {
  const [i, setI] = useState(0); const [txt, setTxt] = useState(''); const [del, setDel] = useState(false)
  useEffect(() => {
    const w = words[i % words.length]
    const wait = !del && txt === w ? 1300 : del ? 32 : 75
    const t = setTimeout(() => {
      if (!del) { txt === w ? setDel(true) : setTxt(w.slice(0, txt.length + 1)) }
      else if (txt === '') { setDel(false); setI(i + 1) } else setTxt(txt.slice(0, -1))
    }, wait)
    return () => clearTimeout(t)
  }, [txt, del, i])
  return <span className={className}>{txt}<span className="caret">|</span></span>
}

export function Marquee({ items }) {
  const list = [...items, ...items]
  return (
    <div className="overflow-hidden border-y border-white/10 py-4 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div className="marquee gap-3">{list.map((t, i) => <span key={i} className="chip mx-1.5 whitespace-nowrap !text-sm">{t}</span>)}</div>
    </div>
  )
}
