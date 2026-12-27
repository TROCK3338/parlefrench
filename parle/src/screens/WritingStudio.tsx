import { useEffect, useRef, useState } from 'react'
import { useData, uid } from '../lib/store'
import { AccentBar, Icon, Ring, ScoreBars, countWords, formatTime } from '../components/ui'
import { EXAM_FOR_GOAL, WRITING_PROMPTS, type WritingPrompt } from '../content/writing'
import { isCanadianExam } from '../content/exams'
import type { WritingFeedback } from '../../shared/types'
import type { Route } from '../App'

export function WritingStudio({ initialPromptId, hasKey, go }: { initialPromptId?: string; hasKey: boolean; go: (r: Route) => void }) {
  const { data } = useData()
  const [promptId, setPromptId] = useState<string | undefined>(initialPromptId)
  const prompt = WRITING_PROMPTS.find((p) => p.id === promptId)
  if (prompt) return <Editor key={prompt.id} prompt={prompt} hasKey={hasKey} onBack={() => setPromptId(undefined)} go={go} />

  const kind = EXAM_FOR_GOAL[data.profile!.exam]
  const sorted = [...WRITING_PROMPTS].sort((a, b) => Number(b.exam === kind) - Number(a.exam === kind))
  const best = new Map<string, number>()
  data.writings.forEach((w) => best.set(w.promptId, Math.max(best.get(w.promptId) ?? 0, w.feedback.overall)))

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Writing Studio</h1>
          <p className="muted">Real exam-style tasks with a timer, word counter and French accent keys. Graded on official criteria.</p>
        </div>
      </header>
      <div className="scenario-grid">
        {sorted.map((p) => (
          <button key={p.id} className="scenario-card" onClick={() => setPromptId(p.id)}>
            <span className="eyebrow">
              {p.exam} · {p.label}
            </span>
            <b>{p.title}</b>
            <span className="muted small clamp">{p.taskEn}</span>
            <div className="card-foot">
              <span className="tag level">{p.level}</span>
              <span className="tag">
                {p.minWords}-{p.maxWords} words
              </span>
              <span className="tag">
                <Icon name="clock" size={11} /> {p.minutes} min
              </span>
            </div>
            {best.has(p.id) && <span className="best-score">{best.get(p.id)}%</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

function Editor({ prompt, hasKey, onBack, go }: { prompt: WritingPrompt; hasKey: boolean; onBack: () => void; go: (r: Route) => void }) {
  const { data, update, logActivity, addWords } = useData()
  const draftKey = `parle-draft-${prompt.id}`
  const [text, setText] = useState(() => localStorage.getItem(draftKey) ?? '')
  const [startedAt] = useState(Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null)
  const [showTips, setShowTips] = useState(false)
  const [saved, setSaved] = useState(false)
  const ref = useRef<HTMLTextAreaElement>(null)
  const words = countWords(text)
  const canadian = isCanadianExam(data.profile!.exam)

  useEffect(() => {
    if (feedback) return
    const t = window.setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 1000)
    return () => window.clearInterval(t)
  }, [feedback, startedAt])

  useEffect(() => {
    localStorage.setItem(draftKey, text)
  }, [text, draftKey])

  const submit = async () => {
    setBusy(true)
    setError(null)
    const res = await window.parle.gradeWriting({
      exam: `${prompt.exam} (${prompt.label})`,
      level: prompt.level,
      task: prompt.task,
      minWords: prompt.minWords,
      maxWords: prompt.maxWords,
      text
    })
    setBusy(false)
    if (!res.ok) return setError(res.error)
    setFeedback(res.data)
    localStorage.removeItem(draftKey)
    update((d) => ({
      ...d,
      writings: [{ id: uid(), promptId: prompt.id, title: prompt.title, date: Date.now(), text, words, feedback: res.data }, ...d.writings].slice(0, 200)
    }))
    logActivity((Date.now() - startedAt) / 60000, 15)
  }

  const remaining = prompt.minutes * 60 - elapsed
  const wordState = words < prompt.minWords ? 'under' : words > prompt.maxWords ? 'over' : 'ok'

  if (feedback) {
    return (
      <div className="page narrow">
        <button className="back" onClick={onBack}>
          <Icon name="back" size={16} /> Writing tasks
        </button>
        <div className="feedback-card">
          <div className="fb-head">
            <Ring value={feedback.overall / 100} size={110} stroke={10} label={<><b>{feedback.overall}</b><small>/100</small></>} />
            <div>
              <span className="eyebrow">
                {prompt.exam} · {prompt.label}
              </span>
              <h2>{canadian ? `Estimated NCLC ${feedback.nclc}` : `Estimated level ${feedback.cefr}`}</h2>
              <p className="muted">
                {canadian ? `CEFR ${feedback.cefr}` : `≈ NCLC ${feedback.nclc}`} · {words} words · {formatTime(elapsed)}
              </p>
            </div>
          </div>
          <p className="summary">{feedback.summary}</p>
          <ScoreBars criteria={feedback.criteria} />
          {feedback.errors.length > 0 && (
            <div className="corrections">
              <b>Corrections ({feedback.errors.length})</b>
              {feedback.errors.map((e, i) => (
                <div key={i} className="correction">
                  <span className={`cat ${e.category}`}>{e.category}</span>
                  <span className="wrong">{e.original}</span>
                  <Icon name="next" size={14} />
                  <span className="right">{e.corrected}</span>
                  <p className="muted small">{e.explanation}</p>
                </div>
              ))}
            </div>
          )}
          <div className="two-col">
            <div className="list-card good">
              <b>Strengths</b>
              <ul>{feedback.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="list-card improve">
              <b>Work on next</b>
              <ul>{feedback.improvements.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
          </div>
          <details className="corrected" open>
            <summary>Corrected version</summary>
            <p className="fr pre">{feedback.corrected_text}</p>
          </details>
          <div className="fb-actions">
            {feedback.errors.length > 0 && (
              <button
                className="btn soft"
                disabled={saved}
                onClick={() => {
                  addWords(feedback.errors.map((e) => ({ fr: e.corrected, en: `${e.explanation} (not: ${e.original})`, gender: '' as const })), 'writing')
                  setSaved(true)
                }}
              >
                <Icon name={saved ? 'check' : 'plus'} size={16} /> {saved ? 'Saved to Vocab Coach' : 'Save corrections to Vocab Coach'}
              </button>
            )}
            <button className="btn ghost" onClick={onBack}>
              Other tasks
            </button>
            <button className="btn primary" onClick={() => go({ name: 'home' })}>
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page narrow">
      <div className="study-head">
        <button className="back" onClick={onBack}>
          <Icon name="back" size={16} /> Writing tasks
        </button>
        <span className={`timer ${remaining < 120 ? 'low' : ''}`}>
          <Icon name="clock" size={14} /> {remaining > 0 ? formatTime(remaining) : `+${formatTime(-remaining)} over`}
        </span>
      </div>
      <div className="task-card">
        <span className="eyebrow">
          {prompt.exam} · {prompt.label} · {prompt.level}
        </span>
        <h2>{prompt.title}</h2>
        <p className="fr pre">{prompt.task}</p>
        <p className="muted small">{prompt.taskEn}</p>
        <button className="link" onClick={() => setShowTips((s) => !s)}>
          <Icon name="bulb" size={14} /> {showTips ? 'Hide tips' : 'Show tips'}
        </button>
        {showTips && (
          <ul className="tips">
            {prompt.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="editor">
        <AccentBar target={ref} onInsert={setText} />
        <textarea ref={ref} value={text} onChange={(e) => setText(e.target.value)} placeholder="Écrivez votre texte ici…" spellCheck={false} />
        <div className="editor-foot">
          <span className={`word-count ${wordState}`}>
            {words} / {prompt.minWords}-{prompt.maxWords} words
          </span>
          {error && <span className="error-text">{error}</span>}
          <button className="btn primary" disabled={busy || !hasKey || words < 10} onClick={submit}>
            {busy ? (
              <>
                <span className="spinner small" /> Grading…
              </>
            ) : (
              <>
                <Icon name="sparkle" size={16} /> Grade my text
              </>
            )}
          </button>
        </div>
        {!hasKey && <p className="muted small">Add your Gemini key in Settings to get AI grading.</p>}
      </div>
    </div>
  )
}
