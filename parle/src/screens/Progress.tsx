import { useMemo, useState } from 'react'
import { useData, streakOf, todayKey } from '../lib/store'
import { Icon, ScoreBars, formatTime } from '../components/ui'
import { isMastered } from '../lib/srs'
import { isCanadianExam } from '../content/exams'
import type { Route } from '../App'

const WEEKS = 15

export function Progress({ go }: { go: (r: Route) => void }) {
  const { data } = useData()
  const p = data.profile!
  const canadian = isCanadianExam(p.exam)
  const [openId, setOpenId] = useState<string | null>(null)

  const totalMinutes = Object.values(data.activity).reduce((n, a) => n + a.minutes, 0)
  const streak = streakOf(data.activity)
  const mastered = data.cards.filter(isMastered).length

  // Heatmap: last WEEKS weeks, columns = weeks, rows = weekdays.
  const heat = useMemo(() => {
    const days: { key: string; minutes: number; future: boolean }[] = []
    const end = new Date()
    const start = new Date(end)
    start.setDate(end.getDate() - (WEEKS * 7 - 1) - ((end.getDay() + 6) % 7 === 6 ? 0 : 6 - ((end.getDay() + 6) % 7)))
    for (let i = 0; i < WEEKS * 7; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      const k = todayKey(d)
      days.push({ key: k, minutes: data.activity[k]?.minutes ?? 0, future: d > end })
    }
    return days
  }, [data.activity])

  const speakScores = data.sessions.filter((s) => s.feedback).slice(0, 12).reverse()
  const writeScores = data.writings.slice(0, 12).reverse()
  const latestSpeak = data.sessions.find((s) => s.feedback)?.feedback
  const latestWrite = data.writings[0]?.feedback
  const level = (f?: { nclc: number; cefr: string }) => (f ? (canadian ? `NCLC ${f.nclc}` : f.cefr) : '-')

  const history = [
    ...data.sessions.map((s) => ({ id: s.id, kind: 'speak' as const, title: s.title, date: s.date, score: s.feedback?.overall, detail: s })),
    ...data.writings.map((w) => ({ id: w.id, kind: 'write' as const, title: w.title, date: w.date, score: w.feedback.overall, detail: w }))
  ].sort((a, b) => b.date - a.date)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Progress</h1>
          <p className="muted">Your practice habit and estimated exam level.</p>
        </div>
      </header>

      <section className="stat-grid">
        <div className="stat">
          <Icon name="flame" />
          <b>{streak}</b>
          <span>day streak</span>
        </div>
        <div className="stat">
          <Icon name="clock" />
          <b>{Math.round(totalMinutes)}</b>
          <span>minutes practised</span>
        </div>
        <div className="stat">
          <Icon name="mic" />
          <b>{level(latestSpeak)}</b>
          <span>speaking estimate</span>
        </div>
        <div className="stat">
          <Icon name="pen" />
          <b>{level(latestWrite)}</b>
          <span>writing estimate</span>
        </div>
        <div className="stat">
          <Icon name="cards" />
          <b>{mastered}</b>
          <span>words mastered</span>
        </div>
      </section>

      {canadian && (
        <section className="panel">
          <div className="section-head">
            <h3>Road to NCLC {p.targetNclc}</h3>
          </div>
          <div className="nclc-track">
            {[4, 5, 6, 7, 8, 9, 10].map((n) => (
              <div key={n} className={`nclc-step ${n === p.targetNclc ? 'target' : ''}`}>
                <span>{n}</span>
                {latestSpeak?.nclc === n && <em className="marker speak">🎤</em>}
                {latestWrite?.nclc === n && <em className="marker write">✍️</em>}
              </div>
            ))}
          </div>
          <p className="muted small">🎤 latest speaking estimate · ✍️ latest writing estimate. These are AI estimates for practice, not official results.</p>
        </section>
      )}

      <section className="panel">
        <h3>Activity</h3>
        <div className="heatmap" style={{ gridTemplateColumns: `repeat(${WEEKS}, 1fr)` }}>
          {Array.from({ length: WEEKS }).map((_, w) => (
            <div key={w} className="heat-col">
              {heat.slice(w * 7, w * 7 + 7).map((d) => (
                <span
                  key={d.key}
                  title={`${d.key}: ${Math.round(d.minutes)} min`}
                  className={`heat ${d.future ? 'future' : d.minutes === 0 ? 'l0' : d.minutes < 5 ? 'l1' : d.minutes < p.dailyGoal ? 'l2' : 'l3'}`}
                />
              ))}
            </div>
          ))}
        </div>
      </section>

      <div className="two-col">
        <section className="panel">
          <h3>Speaking scores</h3>
          <MiniChart values={speakScores.map((s) => s.feedback!.overall)} empty="Finish a conversation to see scores." />
        </section>
        <section className="panel">
          <h3>Writing scores</h3>
          <MiniChart values={writeScores.map((w) => w.feedback.overall)} empty="Grade a text to see scores." />
        </section>
      </div>

      <section className="panel">
        <h3>History</h3>
        {!history.length && (
          <p className="muted">
            Nothing yet. <button className="link" onClick={() => go({ name: 'speak' })}>Start your first conversation →</button>
          </p>
        )}
        <div className="history">
          {history.map((h) => (
            <div key={h.id} className="history-item">
              <button className="history-row" onClick={() => setOpenId(openId === h.id ? null : h.id)}>
                <span className={`tile-icon small ${h.kind === 'speak' ? 'blue' : 'pink'}`}>
                  <Icon name={h.kind === 'speak' ? 'mic' : 'pen'} size={16} />
                </span>
                <b>{h.title}</b>
                <span className="muted small">{new Date(h.date).toLocaleDateString()}</span>
                <span className="score-badge">{h.score !== undefined ? `${h.score}%` : '-'}</span>
              </button>
              {openId === h.id && (
                <div className="history-detail">
                  {h.kind === 'speak' && 'turns' in h.detail && (
                    <>
                      <p className="muted small">Duration {formatTime(h.detail.seconds)}</p>
                      <div className="transcript">
                        {h.detail.turns.map((t, i) => (
                          <p key={i} className={t.role}>
                            <b>{t.role === 'tutor' ? 'Partner' : 'You'}:</b> {t.text}
                          </p>
                        ))}
                      </div>
                      {h.detail.feedback && <ScoreBars criteria={h.detail.feedback.criteria} />}
                    </>
                  )}
                  {h.kind === 'write' && 'text' in h.detail && (
                    <>
                      <p className="fr pre">{h.detail.text}</p>
                      <ScoreBars criteria={h.detail.feedback.criteria} />
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function MiniChart({ values, empty }: { values: number[]; empty: string }) {
  if (!values.length) return <p className="muted small">{empty}</p>
  return (
    <div className="mini-chart">
      {values.map((v, i) => (
        <div key={i} className="mini-bar" title={`${v}%`}>
          <div style={{ height: `${Math.max(4, v)}%` }} />
          <span>{v}</span>
        </div>
      ))}
    </div>
  )
}
