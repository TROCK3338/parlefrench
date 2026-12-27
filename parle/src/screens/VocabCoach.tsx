import { useMemo, useRef, useState } from 'react'
import { useData, newCard } from '../lib/store'
import { AccentBar, GenderTag, Icon, Ring } from '../components/ui'
import { buildQueue, isMastered, isNew, previewLabel, schedule, type Grade } from '../lib/srs'
import { speak } from '../lib/speech'
import { DECKS } from '../content/vocab'

const NEW_PER_SESSION = 10
const GRADES: { g: Grade; label: string; cls: string }[] = [
  { g: 'again', label: 'Again', cls: 'again' },
  { g: 'hard', label: 'Hard', cls: 'hard' },
  { g: 'good', label: 'Good', cls: 'good' },
  { g: 'easy', label: 'Easy', cls: 'easy' }
]

export function VocabCoach({ initialDeck }: { initialDeck?: string }) {
  const { data, update, logActivity } = useData()
  const [mode, setMode] = useState<'decks' | 'study' | 'browse' | 'add'>('decks')
  const [deck, setDeck] = useState<string | undefined>(initialDeck)
  const [queue, setQueue] = useState<string[]>([])
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const [startedAt, setStartedAt] = useState(0)
  const [reverse, setReverse] = useState(false)

  const decks = useMemo(() => {
    const names = ['Mes mots', ...DECKS].filter((n) => data.cards.some((c) => c.deck === n))
    const now = Date.now()
    return names.map((name) => {
      const cards = data.cards.filter((c) => c.deck === name)
      return {
        name,
        total: cards.length,
        due: cards.filter((c) => !isNew(c) && c.due <= now).length,
        fresh: cards.filter(isNew).length,
        mastered: cards.filter(isMastered).length
      }
    })
  }, [data.cards])

  const startStudy = (d?: string) => {
    const q = buildQueue(data.cards, NEW_PER_SESSION, Date.now(), d).map((c) => c.id)
    setDeck(d)
    setQueue(q)
    setReviewed(0)
    setFlipped(false)
    setStartedAt(Date.now())
    setMode('study')
  }

  const endStudy = () => {
    if (reviewed > 0) logActivity((Date.now() - startedAt) / 60000, reviewed)
    setMode('decks')
  }

  const card = data.cards.find((c) => c.id === queue[0])

  const grade = (g: Grade) => {
    if (!card) return
    const next = schedule(card, g)
    update((d) => ({ ...d, cards: d.cards.map((c) => (c.id === card.id ? next : c)) }))
    setReviewed((n) => n + 1)
    setFlipped(false)
    // "Again" cards come back at the end of this session.
    setQueue((q) => (g === 'again' ? [...q.slice(1), q[0]] : q.slice(1)))
  }

  const hear = (text: string) => speak(text.replace(/\(.*?\)/g, ''), { voiceURI: data.prefs.voiceURI, rate: data.prefs.rate })

  // ---------- STUDY ----------
  if (mode === 'study') {
    if (!card) {
      return (
        <div className="page narrow">
          <div className="done-card">
            <span className="big-emoji">🎉</span>
            <h2>Session complete!</h2>
            <p className="muted">You reviewed {reviewed} cards. Come back tomorrow for the next ones.</p>
            <button className="btn primary" onClick={endStudy}>
              Back to decks
            </button>
          </div>
        </div>
      )
    }
    const front = reverse ? card.en : card.fr
    return (
      <div className="page narrow study">
        <div className="study-head">
          <button className="back" onClick={endStudy}>
            <Icon name="back" size={16} /> {deck ?? 'All decks'}
          </button>
          <span className="muted small">{queue.length} left</span>
        </div>
        <div className="progress-line">
          <div style={{ width: `${(reviewed / Math.max(1, reviewed + queue.length)) * 100}%` }} />
        </div>
        <button className={`flashcard ${card.gender ? `g-${card.gender}` : ''}`} onClick={() => setFlipped((f) => !f)}>
          <span className="eyebrow">{isNew(card) ? 'New word' : card.deck}</span>
          <span className={reverse ? 'card-en' : 'card-fr'}>{front}</span>
          {!reverse && <GenderTag gender={card.gender} />}
          {flipped ? (
            <div className="card-back">
              <span className={reverse ? 'card-fr' : 'card-en'}>{reverse ? card.fr : card.en}</span>
              {reverse && <GenderTag gender={card.gender} />}
              {card.example && <p className="example fr">« {card.example} »</p>}
            </div>
          ) : (
            <span className="muted small">Tap to reveal</span>
          )}
        </button>
        <div className="study-tools">
          <button
            className="icon-btn"
            onClick={() => hear(card.fr + (flipped && card.example ? '. ' + card.example : ''))}
            title="Listen"
          >
            <Icon name="volume" />
          </button>
        </div>
        {flipped ? (
          <div className="grade-row">
            {GRADES.map(({ g, label, cls }) => (
              <button key={g} className={`grade ${cls}`} onClick={() => grade(g)}>
                <b>{label}</b>
                <span>{previewLabel(card, g)}</span>
              </button>
            ))}
          </div>
        ) : (
          <button className="btn primary big" onClick={() => setFlipped(true)}>
            Show answer
          </button>
        )}
      </div>
    )
  }

  // ---------- BROWSE ----------
  if (mode === 'browse') {
    const list = data.cards.filter((c) => !deck || c.deck === deck)
    return (
      <div className="page">
        <button className="back" onClick={() => setMode('decks')}>
          <Icon name="back" size={16} /> Decks
        </button>
        <h1>{deck ?? 'All words'}</h1>
        <div className="word-list">
          {list.map((c) => (
            <div key={c.id} className={`word-row ${c.gender ? `g-${c.gender}` : ''}`}>
              <button className="icon-btn" onClick={() => hear(c.fr)}>
                <Icon name="volume" size={16} />
              </button>
              <div className="word-main">
                <b className="fr">{c.fr}</b> <GenderTag gender={c.gender} />
                <span className="muted">{c.en}</span>
              </div>
              <span className={`status ${isMastered(c) ? 'mastered' : isNew(c) ? 'new' : 'learning'}`}>
                {isMastered(c) ? 'Mastered' : isNew(c) ? 'New' : 'Learning'}
              </span>
              {c.source !== 'starter' && (
                <button className="icon-btn" title="Delete" onClick={() => update((d) => ({ ...d, cards: d.cards.filter((x) => x.id !== c.id) }))}>
                  <Icon name="trash" size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ---------- ADD ----------
  if (mode === 'add') return <AddWord onDone={() => setMode('decks')} />

  // ---------- DECKS ----------
  const totalDue = buildQueue(data.cards, NEW_PER_SESSION).length
  const mastered = data.cards.filter(isMastered).length
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Vocab Coach</h1>
          <p className="muted">Spaced repetition: you see each word right before you'd forget it. Words from your conversations land in "Mes mots".</p>
        </div>
        <button className="btn soft" onClick={() => setMode('add')}>
          <Icon name="plus" size={16} /> Add word
        </button>
      </header>

      <section className="hero-card pink">
        <div className="hero-left">
          <span className="eyebrow">Today's review</span>
          <h2>{totalDue ? `${totalDue} cards ready` : 'All caught up!'}</h2>
          <p>{mastered} of {data.cards.length} words mastered</p>
          <div className="hero-actions">
            <button className="btn yellow" disabled={!totalDue} onClick={() => startStudy()}>
              <Icon name="play" size={16} /> Review now
            </button>
            <label className="toggle light">
              <input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} /> English → French
            </label>
          </div>
        </div>
        <div className="hero-right">
          <Ring value={data.cards.length ? mastered / data.cards.length : 0} size={110} stroke={11} color="var(--yellow)" label={<><b>{mastered}</b><small>mastered</small></>} />
        </div>
      </section>

      <div className="deck-grid">
        {decks.map((d) => (
          <div key={d.name} className="deck-card">
            <b>{d.name}</b>
            <span className="muted small">
              {d.total} words · {d.mastered} mastered
            </span>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${(d.mastered / Math.max(1, d.total)) * 100}%` }} />
            </div>
            <div className="deck-actions">
              <button className="btn small primary" disabled={!d.due && !d.fresh} onClick={() => startStudy(d.name)}>
                {d.due ? `Review ${d.due}` : d.fresh ? `Learn ${Math.min(d.fresh, NEW_PER_SESSION)} new` : 'Done ✓'}
              </button>
              <button
                className="btn small ghost"
                onClick={() => {
                  setDeck(d.name)
                  setMode('browse')
                }}
              >
                Browse
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AddWord({ onDone }: { onDone: () => void }) {
  const { update } = useData()
  const [fr, setFr] = useState('')
  const [en, setEn] = useState('')
  const [gender, setGender] = useState<'m' | 'f' | ''>('')
  const [example, setExample] = useState('')
  const frRef = useRef<HTMLInputElement>(null)

  const save = () => {
    if (!fr.trim() || !en.trim()) return
    update((d) => ({ ...d, cards: [newCard({ fr: fr.trim(), en: en.trim(), gender, deck: 'Mes mots', example: example.trim() || undefined }), ...d.cards] }))
    onDone()
  }

  return (
    <div className="page narrow">
      <button className="back" onClick={onDone}>
        <Icon name="back" size={16} /> Decks
      </button>
      <h1>Add a word</h1>
      <div className="form-card">
        <label className="field">
          <span>French</span>
          <input ref={frRef} autoFocus value={fr} onChange={(e) => setFr(e.target.value)} placeholder="la bibliothèque" />
        </label>
        <AccentBar target={frRef} onInsert={setFr} />
        <label className="field">
          <span>English</span>
          <input value={en} onChange={(e) => setEn(e.target.value)} placeholder="the library" />
        </label>
        <div className="field">
          <span>Gender (nouns)</span>
          <div className="chips">
            {(['', 'm', 'f'] as const).map((g) => (
              <button key={g} className={`chip ${gender === g ? 'on' : ''}`} onClick={() => setGender(g)}>
                {g === '' ? 'Not a noun' : g === 'm' ? 'Masculine (le)' : 'Feminine (la)'}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>Example sentence (optional)</span>
          <input value={example} onChange={(e) => setExample(e.target.value)} placeholder="Je vais à la bibliothèque." />
        </label>
        <button className="btn primary" disabled={!fr.trim() || !en.trim()} onClick={save}>
          Save word
        </button>
      </div>
    </div>
  )
}
