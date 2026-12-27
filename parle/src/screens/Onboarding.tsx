import { useState } from 'react'
import { useData } from '../lib/store'
import { Logo, Icon } from '../components/ui'
import { EXAM_OPTIONS, LEVEL_OPTIONS, isCanadianExam } from '../content/exams'
import type { ExamGoal, Level, PublicSettings } from '../../shared/types'

const GOALS = [5, 10, 15, 20]

export function Onboarding({ settings, onSettings }: { settings: PublicSettings; onSettings: (s: PublicSettings) => void }) {
  const { update } = useData()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [exam, setExam] = useState<ExamGoal>('TEF_CANADA')
  const [level, setLevel] = useState<Level>('A2')
  const [targetNclc, setTargetNclc] = useState(7)
  const [dailyGoal, setDailyGoal] = useState(10)
  const [key, setKey] = useState('')
  const [saving, setSaving] = useState(false)

  const finish = async () => {
    setSaving(true)
    if (key.trim()) onSettings(await window.parle.saveApiKey(key))
    update((d) => ({ ...d, profile: { name: name.trim() || 'Ami', exam, level, targetNclc, dailyGoal, createdAt: Date.now() } }))
  }

  const steps = [
    <div key="welcome" className="ob-step">
      <Logo size={44} />
      <h1>
        Bienvenue sur <span className="hl">ParleFrench</span>
      </h1>
      <p className="lead">Your AI French speaking coach for TEF Canada, TCF Canada and DELF. Speak out loud, get corrected, and remember the words that matter.</p>
      <label className="field">
        <span>What should we call you?</span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Your first name" onKeyDown={(e) => e.key === 'Enter' && setStep(1)} />
      </label>
    </div>,

    <div key="exam" className="ob-step">
      <h2>What are you preparing for?</h2>
      <div className="option-grid">
        {EXAM_OPTIONS.map((o) => (
          <button key={o.id} className={`option ${exam === o.id ? 'selected' : ''}`} onClick={() => setExam(o.id)}>
            <span className="option-flag">{o.flag}</span>
            <b>{o.label}</b>
            <span className="muted small">{o.sub}</span>
          </button>
        ))}
      </div>
      {isCanadianExam(exam) && (
        <div className="nclc-pick">
          <span>Target NCLC level</span>
          <div className="chips">
            {[5, 6, 7, 8, 9].map((n) => (
              <button key={n} className={`chip ${targetNclc === n ? 'on' : ''}`} onClick={() => setTargetNclc(n)}>
                NCLC {n}
              </button>
            ))}
          </div>
          <p className="muted small">NCLC 7 is the common target for Express Entry bonus points.</p>
        </div>
      )}
    </div>,

    <div key="level" className="ob-step">
      <h2>How is your French today?</h2>
      <div className="option-list">
        {LEVEL_OPTIONS.map((o) => (
          <button key={o.id} className={`option row ${level === o.id ? 'selected' : ''}`} onClick={() => setLevel(o.id)}>
            <b>{o.label}</b>
            <span className="muted small">{o.sub}</span>
          </button>
        ))}
      </div>
      <h3>Daily goal</h3>
      <div className="chips">
        {GOALS.map((g) => (
          <button key={g} className={`chip ${dailyGoal === g ? 'on' : ''}`} onClick={() => setDailyGoal(g)}>
            {g} min / day
          </button>
        ))}
      </div>
    </div>,

    <div key="key" className="ob-step">
      <h2>Turn on the AI coach</h2>
      <p className="lead">
        Speaking practice and writing grading use Google Gemini. Paste a free API key from Google AI Studio. Flashcards work without it.
      </p>
      {settings.apiKeySource === 'env' ? (
        <div className="notice ok">
          <Icon name="check" size={16} /> A Gemini key was found in your environment. You're all set.
        </div>
      ) : (
        <label className="field">
          <span>Gemini API key (stored locally on this device)</span>
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste your key here" />
        </label>
      )}
      <button className="link" onClick={() => window.parle.openExternal('https://aistudio.google.com/apikey')}>
        Get a free key at aistudio.google.com →
      </button>
    </div>
  ]

  const last = step === steps.length - 1

  return (
    <div className="onboarding">
      <div className="drag-region top" />
      <div className="ob-card">
        <div className="ob-progress">
          {steps.map((_, i) => (
            <span key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        {steps[step]}
        <div className="ob-actions">
          {step > 0 ? (
            <button className="btn ghost" onClick={() => setStep(step - 1)}>
              Back
            </button>
          ) : (
            <span />
          )}
          {last ? (
            <button className="btn primary" disabled={saving} onClick={finish}>
              {key.trim() || settings.hasApiKey ? "C'est parti !" : 'Skip for now'}
            </button>
          ) : (
            <button className="btn primary" onClick={() => setStep(step + 1)}>
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
