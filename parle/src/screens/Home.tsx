import { useMemo } from 'react'
import { useData, streakOf, todayKey } from '../lib/store'
import { Icon, Ring } from '../components/ui'
import { buildQueue, isMastered } from '../lib/srs'
import { RECOMMENDED, SCENARIOS } from '../content/scenarios'
import { EXAM_FOR_GOAL, WRITING_PROMPTS } from '../content/writing'
import { examLabel, isCanadianExam } from '../content/exams'
import type { Route } from '../App'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir'
}

export function Home({ go }: { go: (r: Route) => void }) {
  const { data } = useData()
  const p = data.profile!
  const streak = streakOf(data.activity)
  const today = data.activity[todayKey()] ?? { minutes: 0, xp: 0 }
  const dueCount = useMemo(() => buildQueue(data.cards, 10).length, [data.cards])
  const mastered = data.cards.filter(isMastered).length

  // Pick today's speaking scenario: first recommended one not yet done, rotating daily.
  const recCats = RECOMMENDED[p.exam]
  const pool = SCENARIOS.filter((s) => recCats.includes(s.category))
  const done = new Set(data.sessions.map((s) => s.scenarioId))
  const dayIndex = Math.floor(Date.now() / 86400000)
  const todayScenario = pool.find((s) => !done.has(s.id)) ?? pool[dayIndex % pool.length]

  const examKind = EXAM_FOR_GOAL[p.exam]
  const writePool = WRITING_PROMPTS.filter((w) => !examKind || w.exam === examKind)
  const todayWriting = writePool[dayIndex % writePool.length]

  const lastSpeaking = data.sessions.find((s) => s.feedback)
  const lastWriting = data.writings[0]
  const canadian = isCanadianExam(p.exam)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>
            {greeting()}, {p.name} 👋
          </h1>
          <p className="muted">
            Preparing <b>{examLabel(p.exam)}</b>
            {canadian && <> · target NCLC {p.targetNclc}</>} · level {p.level}
          </p>
        </div>
        <div className="streak-pill" title="Day streak">
          <Icon name="flame" size={18} />
          <b>{streak}</b> day{streak === 1 ? '' : 's'}
        </div>
      </header>

      <section className="hero-card">
        <div className="hero-left">
          <span className="eyebrow">Today's speaking practice</span>
          <h2>
            {todayScenario.icon} {todayScenario.title}
          </h2>
          <p>{todayScenario.subtitle}</p>
          <div className="hero-tags">
            <span className="tag light">{todayScenario.examLabel}</span>
            <span className="tag light">{todayScenario.level}</span>
          </div>
          <button className="btn yellow" onClick={() => go({ name: 'conversation', scenarioId: todayScenario.id })}>
            <Icon name="mic" size={18} /> Start speaking
          </button>
        </div>
        <div className="hero-right">
          <Ring value={today.minutes / p.dailyGoal} size={124} stroke={12} color="var(--yellow)" label={<><b>{Math.round(today.minutes)}</b><small>/ {p.dailyGoal} min</small></>} />
          <span className="small">Daily goal</span>
        </div>
      </section>

      <section className="grid-3">
        <button className="tile" onClick={() => go({ name: 'vocab' })}>
          <div className="tile-icon pink">
            <Icon name="cards" />
          </div>
          <b>Vocab Coach</b>
          <span className="muted">{dueCount ? `${dueCount} cards ready to review` : 'All caught up! 🎉'}</span>
          <span className="tile-foot">{mastered} words mastered</span>
        </button>
        <button className="tile" onClick={() => go({ name: 'write', promptId: todayWriting.id })}>
          <div className="tile-icon blue">
            <Icon name="pen" />
          </div>
          <b>Writing task</b>
          <span className="muted">
            {todayWriting.exam} {todayWriting.label}: {todayWriting.title}
          </span>
          <span className="tile-foot">
            {todayWriting.minWords}-{todayWriting.maxWords} words · {todayWriting.minutes} min
          </span>
        </button>
        <button className="tile" onClick={() => go({ name: 'progress' })}>
          <div className="tile-icon yellow">
            <Icon name="chart" />
          </div>
          <b>Your level</b>
          <span className="muted">
            {lastSpeaking?.feedback || lastWriting
              ? `Speaking ${lastSpeaking?.feedback ? (canadian ? `NCLC ${lastSpeaking.feedback.nclc}` : lastSpeaking.feedback.cefr) : '-'} · Writing ${
                  lastWriting ? (canadian ? `NCLC ${lastWriting.feedback.nclc}` : lastWriting.feedback.cefr) : '-'
                }`
              : 'Finish a session to get your first estimate'}
          </span>
          <span className="tile-foot">{data.sessions.length} conversations · {data.writings.length} texts</span>
        </button>
      </section>

      <section>
        <div className="section-head">
          <h3>Recommended for {examLabel(p.exam)}</h3>
          <button className="link" onClick={() => go({ name: 'speak' })}>
            See all scenarios →
          </button>
        </div>
        <div className="scenario-row">
          {pool.slice(0, 4).map((s) => (
            <button key={s.id} className="scenario-card" onClick={() => go({ name: 'conversation', scenarioId: s.id })}>
              <span className="scenario-icon">{s.icon}</span>
              <b>{s.title}</b>
              <span className="muted small">{s.subtitle}</span>
              <span className="tag">{s.examLabel}</span>
              {done.has(s.id) && <span className="done-badge"><Icon name="check" size={12} /></span>}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
