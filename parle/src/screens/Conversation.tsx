import { useCallback, useEffect, useRef, useState } from 'react'
import { useData, uid } from '../lib/store'
import { AccentBar, Icon, Ring, ScoreBars, formatTime } from '../components/ui'
import { WavRecorder } from '../lib/recorder'
import { speak, stopSpeaking } from '../lib/speech'
import { scenarioById, toBrief } from '../content/scenarios'
import { examLabel, isCanadianExam } from '../content/exams'
import type { ChatTurn, Correction, NewWord, SessionFeedback } from '../../shared/types'
import type { Route } from '../App'

interface Turn {
  id: string
  role: 'tutor' | 'learner'
  text: string
  en?: string
  correction?: Correction | null
  tip?: string
  words?: NewWord[]
  pending?: boolean
}

type Phase = 'brief' | 'chat' | 'feedback'

export function Conversation({ scenarioId, go, hasKey }: { scenarioId: string; go: (r: Route) => void; hasKey: boolean }) {
  const scenario = scenarioById(scenarioId)!
  const { data, update, logActivity, addWords } = useData()
  const profile = data.profile!
  const prefs = data.prefs
  const brief = toBrief(scenario, examLabel(profile.exam) === 'Just speaking' ? 'everyday French' : examLabel(profile.exam))

  const [phase, setPhase] = useState<Phase>('brief')
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [recording, setRecording] = useState(false)
  const [level, setLevel] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const [shownEn, setShownEn] = useState<Set<string>>(new Set())
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set())
  const [complete, setComplete] = useState(false)
  const [feedback, setFeedback] = useState<SessionFeedback | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [speakingId, setSpeakingId] = useState<string | null>(null)

  const recorder = useRef<WavRecorder | null>(null)
  const lastAudio = useRef<string | null>(null)
  const startedAt = useRef<number>(0)
  const logged = useRef(false)
  const listEnd = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const turnsRef = useRef<Turn[]>([])
  turnsRef.current = turns

  // Exam timer
  useEffect(() => {
    if (phase !== 'chat') return
    const t = window.setInterval(() => setElapsed((Date.now() - startedAt.current) / 1000), 500)
    return () => window.clearInterval(t)
  }, [phase])

  useEffect(() => {
    listEnd.current?.scrollIntoView({ behavior: 'smooth' })
  }, [turns, busy])

  // Log practice time if the learner leaves mid-session.
  useEffect(
    () => () => {
      stopSpeaking()
      recorder.current?.cancel()
      if (!logged.current && startedAt.current && turnsRef.current.some((t) => t.role === 'learner')) {
        logActivity((Date.now() - startedAt.current) / 60000, 5)
      }
    },
    [logActivity]
  )

  const say = useCallback(
    (turn: Turn) => {
      setSpeakingId(turn.id)
      speak(turn.text, { voiceURI: prefs.voiceURI, rate: prefs.rate, onEnd: () => setSpeakingId(null) })
    },
    [prefs.voiceURI, prefs.rate]
  )

  const history = (list: Turn[]): ChatTurn[] => list.filter((t) => !t.pending && t.text).map((t) => ({ role: t.role, text: t.text }))

  const start = async () => {
    setPhase('chat')
    startedAt.current = Date.now()
    setBusy(true)
    setError(null)
    const res = await window.parle.converse({ scenario: brief, history: [] })
    setBusy(false)
    if (!res.ok) return setError(res.error)
    const t: Turn = { id: uid(), role: 'tutor', text: res.data.reply, en: res.data.reply_en, words: res.data.new_words }
    setTurns([t])
    if (prefs.autoSpeak) say(t)
  }

  const send = async (input: { audioBase64?: string; text?: string }) => {
    const before = turnsRef.current.filter((t) => !t.pending)
    const pendingId = uid()
    setTurns([...before, { id: pendingId, role: 'learner', text: input.text ?? '', pending: true }])
    setBusy(true)
    setError(null)
    const res = await window.parle.converse({ scenario: brief, history: history(before), ...input })
    setBusy(false)
    if (!res.ok) {
      setTurns(before)
      setError(res.error)
      return
    }
    lastAudio.current = null
    const r = res.data
    const learner: Turn = { id: pendingId, role: 'learner', text: r.transcript || '(inaudible)', correction: r.correction, tip: r.pronunciation_tip }
    const tutor: Turn = { id: uid(), role: 'tutor', text: r.reply, en: r.reply_en, words: r.new_words }
    setTurns([...before, learner, tutor])
    if (r.conversation_complete) setComplete(true)
    if (prefs.autoSpeak) say(tutor)
  }

  const toggleRecord = async () => {
    if (busy) return
    if (recording) {
      setRecording(false)
      const clip = await recorder.current?.stop()
      if (!clip) return setError('That was too short. Hold on a little longer while you speak.')
      lastAudio.current = clip.base64
      void send({ audioBase64: clip.base64 })
      return
    }
    stopSpeaking()
    setSpeakingId(null)
    setError(null)
    try {
      const r = new WavRecorder()
      r.onLevel = setLevel
      r.onAutoStop = () => void toggleRecordRef.current()
      await r.start()
      recorder.current = r
      setRecording(true)
    } catch {
      setError("Microphone unavailable. Allow microphone access for ParleFrench in your device's microphone settings, or type your answer.")
    }
  }
  const toggleRecordRef = useRef(toggleRecord)
  toggleRecordRef.current = toggleRecord

  // Space bar = push to talk toggle (when not typing).
  useEffect(() => {
    if (phase !== 'chat' || typing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault()
        void toggleRecordRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, typing])

  const sendTyped = () => {
    const text = draft.trim()
    if (!text || busy) return
    setDraft('')
    void send({ text })
  }

  const retry = () => {
    if (!turnsRef.current.length) return void start()
    if (lastAudio.current) void send({ audioBase64: lastAudio.current })
    else setError(null)
  }

  const finish = async () => {
    stopSpeaking()
    const h = history(turnsRef.current)
    const learnerTurns = h.filter((t) => t.role === 'learner').length
    const seconds = (Date.now() - startedAt.current) / 1000
    if (!learnerTurns) {
      go({ name: 'speak' })
      return
    }
    setPhase('feedback')
    setBusy(true)
    setError(null)
    const res = await window.parle.sessionFeedback(brief, h)
    setBusy(false)
    const fb = res.ok ? res.data : undefined
    if (!res.ok) setError(res.error)
    if (fb) setFeedback(fb)
    const corrections = turnsRef.current.map((t) => t.correction).filter((c): c is Correction => Boolean(c))
    update((d) => ({
      ...d,
      sessions: [{ id: uid(), scenarioId: scenario.id, title: scenario.title, date: Date.now(), seconds, turns: h, corrections, feedback: fb }, ...d.sessions].slice(0, 200)
    }))
    if (!logged.current) {
      logged.current = true
      logActivity(seconds / 60, 10 + learnerTurns * 2)
    }
  }

  const saveWord = (w: NewWord) => {
    addWords([w], 'speaking')
    setSavedWords((s) => new Set(s).add(w.fr))
  }
  const allWords = turns.flatMap((t) => t.words ?? []).concat(
    turns.flatMap((t) => (t.correction ? [{ fr: t.correction.corrected, en: t.correction.explanation, gender: '' as const }] : []))
  )
  const unsaved = allWords.filter((w, i, a) => !savedWords.has(w.fr) && a.findIndex((x) => x.fr === w.fr) === i)
  const saveAll = () => {
    addWords(unsaved, 'speaking')
    setSavedWords((s) => new Set([...s, ...unsaved.map((w) => w.fr)]))
  }

  const canadian = isCanadianExam(profile.exam)
  const timeLeft = scenario.timeLimit ? scenario.timeLimit - elapsed : 0
  const learnerCount = turns.filter((t) => t.role === 'learner' && !t.pending).length

  // ---------- BRIEF ----------
  if (phase === 'brief') {
    return (
      <div className="page narrow">
        <button className="back" onClick={() => go({ name: 'speak' })}>
          <Icon name="back" size={16} /> Scenarios
        </button>
        <div className="brief-card">
          <span className="scenario-icon big">{scenario.icon}</span>
          <div className="brief-tags">
            <span className="tag">{scenario.examLabel}</span>
            <span className="tag level">{scenario.level}</span>
            {scenario.timeLimit > 0 && (
              <span className="tag">
                <Icon name="clock" size={11} /> {formatTime(scenario.timeLimit)}
              </span>
            )}
          </div>
          <h1>{scenario.title}</h1>
          <div className="task-card">
            <span className="eyebrow">Sujet</span>
            <p className="fr">{scenario.taskCard}</p>
            <p className="muted small">{scenario.taskCardEn}</p>
          </div>
          <div className="phrases">
            <span className="eyebrow">Useful phrases</span>
            <div className="phrase-list">
              {scenario.phrases.map((ph) => (
                <button key={ph} className="phrase" onClick={() => speak(ph, { voiceURI: prefs.voiceURI, rate: prefs.rate })}>
                  <Icon name="volume" size={14} /> {ph}
                </button>
              ))}
            </div>
          </div>
          {!hasKey && (
            <div className="notice warn">
              <Icon name="key" size={16} /> Add your Gemini API key in Settings to start AI conversations.
            </div>
          )}
          <button className="btn primary big" disabled={!hasKey} onClick={start}>
            <Icon name="mic" size={18} /> Start conversation
          </button>
          <p className="muted small center">Tip: press the space bar to start/stop recording.</p>
        </div>
      </div>
    )
  }

  // ---------- FEEDBACK ----------
  if (phase === 'feedback') {
    return (
      <div className="page narrow">
        <div className="feedback-card">
          {busy && (
            <div className="loading-block">
              <div className="spinner" />
              <p>Your examiner is grading the conversation…</p>
            </div>
          )}
          {!busy && feedback && (
            <>
              <div className="fb-head">
                <Ring value={feedback.overall / 100} size={110} stroke={10} label={<><b>{feedback.overall}</b><small>/100</small></>} />
                <div>
                  <span className="eyebrow">{scenario.title}</span>
                  <h2>{canadian ? `Estimated NCLC ${feedback.nclc}` : `Estimated level ${feedback.cefr}`}</h2>
                  <p className="muted">
                    {canadian ? `CEFR ${feedback.cefr}` : `≈ NCLC ${feedback.nclc}`} · {learnerCount} answers · {formatTime(elapsed)}
                    {canadian && (
                      <>
                        {' '}
                        · Target NCLC {profile.targetNclc} {feedback.nclc >= profile.targetNclc ? '✅' : ''}
                      </>
                    )}
                  </p>
                </div>
              </div>
              <p className="summary">{feedback.summary}</p>
              <ScoreBars criteria={feedback.criteria} />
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
            </>
          )}
          {!busy && error && (
            <div className="notice warn">
              {error} Your conversation was still saved.
            </div>
          )}
          {!busy && (
            <>
              {turns.some((t) => t.correction) && (
                <div className="corrections">
                  <b>Your corrections</b>
                  {turns
                    .filter((t) => t.correction)
                    .map((t) => (
                      <div key={t.id} className="correction">
                        <span className="wrong">{t.correction!.original}</span>
                        <Icon name="next" size={14} />
                        <span className="right">{t.correction!.corrected}</span>
                        <p className="muted small">{t.correction!.explanation}</p>
                      </div>
                    ))}
                </div>
              )}
              <div className="fb-actions">
                {unsaved.length > 0 && (
                  <button className="btn soft" onClick={saveAll}>
                    <Icon name="plus" size={16} /> Save {unsaved.length} words to Vocab Coach
                  </button>
                )}
                <button className="btn ghost" onClick={() => go({ name: 'speak' })}>
                  More scenarios
                </button>
                <button className="btn primary" onClick={() => go({ name: 'home' })}>
                  Done
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  // ---------- CHAT ----------
  return (
    <div className="chat-page">
      <header className="chat-head">
        <button className="icon-btn" onClick={finish} title="End">
          <Icon name="x" />
        </button>
        <div className="chat-title">
          <b>
            {scenario.icon} {scenario.title}
          </b>
          <span className="muted small">{scenario.examLabel}</span>
        </div>
        <div className="chat-head-right">
          {scenario.timeLimit > 0 && (
            <span className={`timer ${timeLeft < 30 ? 'low' : ''}`}>
              <Icon name="clock" size={14} /> {timeLeft > 0 ? formatTime(timeLeft) : "Time's up"}
            </span>
          )}
          <button
            className={`icon-btn ${prefs.showTranslation ? 'on' : ''}`}
            title="Always show English"
            onClick={() => update((d) => ({ ...d, prefs: { ...d.prefs, showTranslation: !d.prefs.showTranslation } }))}
          >
            <Icon name="translate" />
          </button>
          <button className="btn small primary" onClick={finish} disabled={busy || !learnerCount}>
            Finish & score
          </button>
        </div>
      </header>

      <details className="task-mini">
        <summary>Task card</summary>
        <p className="fr">{scenario.taskCard}</p>
      </details>

      <div className="messages">
        {turns.map((t) => (
          <div key={t.id} className={`msg ${t.role}`}>
            <div className={`bubble ${t.pending ? 'pending' : ''}`}>
              {t.pending ? (
                t.text || (
                  <span className="dots">
                    <i />
                    <i />
                    <i />
                  </span>
                )
              ) : (
                <>
                  <p className="fr">{t.text}</p>
                  {t.role === 'tutor' && (prefs.showTranslation || shownEn.has(t.id)) && t.en && <p className="en">{t.en}</p>}
                  {t.role === 'tutor' && (
                    <div className="bubble-actions">
                      <button className={speakingId === t.id ? 'on' : ''} onClick={() => say(t)} title="Listen again">
                        <Icon name="volume" size={15} />
                      </button>
                      <button
                        onClick={() =>
                          setShownEn((s) => {
                            const n = new Set(s)
                            n.has(t.id) ? n.delete(t.id) : n.add(t.id)
                            return n
                          })
                        }
                        title="Translate"
                      >
                        <Icon name="translate" size={15} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
            {t.correction && (
              <div className="inline-correction">
                <span className="label">Better:</span> <span className="right">{t.correction.corrected}</span>
                <p>{t.correction.explanation}</p>
              </div>
            )}
            {t.tip && (
              <div className="inline-tip">
                <Icon name="bulb" size={14} /> {t.tip}
              </div>
            )}
            {t.role === 'tutor' && !!t.words?.length && (
              <div className="word-chips">
                {t.words.map((w) => (
                  <button key={w.fr} className={`word-chip ${savedWords.has(w.fr) ? 'saved' : ''}`} onClick={() => saveWord(w)} disabled={savedWords.has(w.fr)} title={w.en}>
                    <Icon name={savedWords.has(w.fr) ? 'check' : 'plus'} size={12} /> {w.fr} <span className="muted">· {w.en}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {busy && !turns.some((t) => t.pending) && (
          <div className="msg tutor">
            <div className="bubble pending">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
            </div>
          </div>
        )}
        {complete && (
          <div className="complete-banner">
            <Icon name="sparkle" size={18} /> Goal reached! Get your score, or keep talking.
            <button className="btn small primary" onClick={finish}>
              Get my score
            </button>
          </div>
        )}
        <div ref={listEnd} />
      </div>

      {error && (
        <div className="error-bar">
          <span>{error}</span>
          <button className="btn small ghost" onClick={retry}>
            <Icon name="refresh" size={14} /> Retry
          </button>
          <button className="icon-btn" onClick={() => setError(null)}>
            <Icon name="x" size={16} />
          </button>
        </div>
      )}

      <footer className="composer">
        {typing ? (
          <div className="type-box">
            <AccentBar target={inputRef} onInsert={setDraft} />
            <div className="type-row">
              <textarea
                ref={inputRef}
                autoFocus
                value={draft}
                rows={2}
                placeholder="Écrivez votre réponse en français…"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendTyped()
                  }
                }}
              />
              <button className="icon-btn primary" onClick={sendTyped} disabled={busy || !draft.trim()}>
                <Icon name="send" />
              </button>
              <button className="icon-btn" onClick={() => setTyping(false)} title="Speak instead">
                <Icon name="mic" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mic-row">
            <button className="icon-btn" onClick={() => setTyping(true)} title="Type instead">
              <Icon name="keyboard" />
            </button>
            <div className="mic-wrap">
              <div className="mic-pulse" style={{ transform: `scale(${1 + level * 0.7})`, opacity: recording ? 0.35 : 0 }} />
              <button className={`mic ${recording ? 'rec' : ''}`} onClick={toggleRecord} disabled={busy}>
                <Icon name={recording ? 'stop' : 'mic'} size={30} />
              </button>
            </div>
            <span className="mic-hint">{busy ? 'Thinking…' : recording ? 'Listening… tap to send' : 'Tap to speak'}</span>
          </div>
        )}
      </footer>
    </div>
  )
}
