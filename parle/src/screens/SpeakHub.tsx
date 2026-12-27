import { useState } from 'react'
import { useData } from '../lib/store'
import { Icon } from '../components/ui'
import { CATEGORY_LABEL, RECOMMENDED, SCENARIOS, type ScenarioCategory } from '../content/scenarios'
import type { Route } from '../App'

export function SpeakHub({ go }: { go: (r: Route) => void }) {
  const { data } = useData()
  const p = data.profile!
  const order = [...RECOMMENDED[p.exam], ...(['tef', 'tcf', 'delf', 'everyday'] as ScenarioCategory[])].filter((c, i, a) => a.indexOf(c) === i)
  const [filter, setFilter] = useState<ScenarioCategory | 'all'>('all')
  const best = new Map<string, number>()
  data.sessions.forEach((s) => {
    if (s.feedback) best.set(s.scenarioId, Math.max(best.get(s.scenarioId) ?? 0, s.feedback.overall))
  })

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Speak</h1>
          <p className="muted">Pick a roleplay. Talk out loud, and your AI partner replies, corrects you and scores you like an examiner.</p>
        </div>
      </header>

      <div className="chips">
        <button className={`chip ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>
          All
        </button>
        {order.map((c) => (
          <button key={c} className={`chip ${filter === c ? 'on' : ''}`} onClick={() => setFilter(c)}>
            {CATEGORY_LABEL[c]}
          </button>
        ))}
      </div>

      {order
        .filter((c) => filter === 'all' || filter === c)
        .map((cat) => (
          <section key={cat}>
            <h3 className="cat-title">{CATEGORY_LABEL[cat]}</h3>
            <div className="scenario-grid">
              {SCENARIOS.filter((s) => s.category === cat).map((s) => (
                <button key={s.id} className="scenario-card" onClick={() => go({ name: 'conversation', scenarioId: s.id })}>
                  <span className="scenario-icon">{s.icon}</span>
                  <b>{s.title}</b>
                  <span className="muted small">{s.subtitle}</span>
                  <div className="card-foot">
                    <span className="tag">{s.examLabel}</span>
                    <span className="tag level">{s.level}</span>
                    {s.timeLimit > 0 && (
                      <span className="tag">
                        <Icon name="clock" size={11} /> {Math.round(s.timeLimit / 60)} min
                      </span>
                    )}
                  </div>
                  {best.has(s.id) && <span className="best-score">{best.get(s.id)}%</span>}
                </button>
              ))}
            </div>
          </section>
        ))}
    </div>
  )
}
