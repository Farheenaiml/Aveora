import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Briefcase, CheckSquare, ExternalLink, Mic, MicOff, Send } from 'lucide-react'
import api, { errMsg } from '../api'
import { Page, Skeletons, Spinner, NextBtn, Gauge } from '../components/ui'

export default function Interview() {
  const [qs, setQs] = useState(null); const [g, setG] = useState(null); const [cur, setCur] = useState(0); const [ans, setAns] = useState(''); const [fb, setFb] = useState({}); const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false); const recognitionRef = useRef(null)
  const speechSupported = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  useEffect(() => { api.get('/interview/questions').then((r) => setQs(r.data.questions)); api.get('/guidance').then((r) => setG(r.data)) }, [])
  useEffect(() => () => { recognitionRef.current?.stop() }, [])
  const toggleDictation = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) { toast.error('Voice input is not supported in this browser. You can type your answer instead.'); return }
    if (listening) { recognitionRef.current?.stop(); return }
    try {
      const recognition = new Recognition()
      const initialAnswer = ans.trimEnd()
      recognition.lang = navigator.language || 'en-US'
      recognition.continuous = true
      recognition.interimResults = true
      recognition.onstart = () => setListening(true)
      recognition.onresult = (event) => {
        let transcript = ''
        for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript
        setAns(`${initialAnswer}${initialAnswer && transcript ? ' ' : ''}${transcript}`)
      }
      recognition.onerror = (event) => {
        setListening(false)
        if (event.error !== 'aborted' && event.error !== 'no-speech') {
          toast.error(event.error === 'not-allowed' ? 'Allow microphone access in your browser to dictate an answer.' : `Voice input failed: ${event.error}`)
        }
      }
      recognition.onend = () => {
        setListening(false)
        if (recognitionRef.current === recognition) recognitionRef.current = null
      }
      recognitionRef.current = recognition
      recognition.start()
    } catch (error) {
      recognitionRef.current = null
      setListening(false)
      toast.error('Could not start voice input. Check your browser microphone permissions.')
    }
  }
  const submit = async () => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setListening(false)
    setBusy(true)
    try { const { data } = await api.post('/interview/feedback', { question: qs[cur].question, answer: ans }); setFb({ ...fb, [cur]: data }) } catch (e) { toast.error(errMsg(e)) } finally { setBusy(false) }
  }
  const pick = (i) => { recognitionRef.current?.stop(); recognitionRef.current = null; setListening(false); setCur(i); setAns('') }
  const q = qs?.[cur], f = fb[cur]
  return (
    <Page title="Interview prep & career guidance" subtitle="Practice role-specific questions generated from your skills and gaps. Get instant AI feedback on every answer.">
      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 card min-h-[420px]">
          {!qs ? <Skeletons n={3} /> : (<>
            <div className="flex gap-2 flex-wrap mb-4">{qs.map((x, i) => <button key={i} onClick={() => pick(i)} className={`chip ${i === cur ? '!bg-indigo-500' : fb[i] ? '!bg-emerald-500/25' : ''}`}>{i + 1}. {x.type}</button>)}</div>
            <motion.div key={cur} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
              <div className="flex items-center gap-2 text-xs text-slate-400"><Briefcase size={14} />{q.type}{q.skill && ` · ${q.skill}`}</div>
              <p className="text-lg font-semibold mt-2">{q.question}</p>
              {q.tip && <p className="text-xs text-cyan-300 mt-2">💡 {q.tip}</p>}
              <textarea className="input min-h-[140px] mt-4" placeholder="Answer as you would in the interview…" value={ans} onChange={(e) => setAns(e.target.value)} />
              <div className="flex items-center gap-3 mt-3 flex-wrap">
                {speechSupported && <button className="btn btn-ghost" type="button" disabled={busy} aria-pressed={listening} onClick={toggleDictation}>{listening ? <MicOff size={16} /> : <Mic size={16} />}{listening ? 'Stop dictation' : 'Answer by voice'}</button>}
                <button className="btn btn-primary" disabled={busy || listening || ans.trim().length < 15} onClick={submit}><Send size={16} />Get AI feedback</button>
                {busy && <Spinner text="Interviewer is thinking…" />}
              </div>
              <p className="text-xs text-slate-500 mt-2">{speechSupported ? 'Allow microphone access, then review the transcribed answer before submitting.' : 'Voice dictation is unavailable in this browser; you can type your answer.'}</p>
              {f && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-5 grid sm:grid-cols-3 gap-4 items-start">
                  <div className="flex justify-center"><Gauge value={f.score} size={120} label="Score" /></div>
                  <div className="sm:col-span-2 text-sm space-y-2">
                    <div><b className="text-emerald-400">Strengths:</b> {f.strengths.join(' · ')}</div>
                    <div><b className="text-amber-400">Improve:</b> {f.improve.join(' · ')}</div>
                    <div className="rounded-xl bg-white/5 p-3"><b>Better-answer tip:</b> {f.better_answer_tip}</div>
                  </div>
                </motion.div>)}
            </motion.div></>)}
        </div>
        <div className="lg:col-span-2 space-y-4">
          {!g ? <Skeletons n={2} /> : (<>
            <div className="card"><div className="text-xs text-slate-400">Where you stand</div><p className="font-semibold mt-1">{g.status}</p></div>
            <div className="card space-y-2"><h3 className="font-bold flex items-center gap-2"><CheckSquare size={16} />Career guidance checklist</h3>
              {g.checklist.map((c) => <div key={c.title} className="rounded-xl bg-white/5 p-3 text-sm"><b>{c.title}:</b> <span className="text-slate-300">{c.text}</span></div>)}</div>
            <div className="card"><h3 className="font-bold mb-2">Free prep resources</h3><div className="flex flex-wrap gap-2">{g.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="chip hover:bg-white/15 gap-1">{l.title}<ExternalLink size={11} /></a>)}</div></div></>)}
        </div>
      </div>
      <NextBtn to="/app/jobmatch">Scan a job post</NextBtn>
    </Page>
  )
}
