import { useRef, useState } from 'react'
import { CardsIcon, ChartIcon, CheckIcon, MicIcon, PenIcon, SparkleIcon, VolumeIcon } from './Icons'

type PreviewTab = 'speaking' | 'vocab' | 'writing' | 'progress'

const SPEAKING_SCENARIOS = [
  {
    id: 'tef-a',
    badge: 'TEF Canada · Section A',
    title: 'Demander des renseignements (Logement à Montréal)',
    examiner:
      'Bonjour ! Vous appelez pour l’annonce du studio près du métro Mont-Royal. Quelles questions souhaitez-vous me poser ?',
    learner:
      'Bonjour Madame, est-ce que le chauffage et l’électricité sont inclus dans le loyer mensuel, et le bail commence-t-il le premier juillet ?',
    score: 'NCLC 8 · B2+',
    tip: 'Great formal inversion ("commence-t-il") and precise Canadian housing vocabulary ("loyer mensuel", "bail").'
  },
  {
    id: 'tcf-3',
    badge: 'TCF Canada · Tâche 3',
    title: 'Point de vue : Le télétravail à temps plein',
    examiner:
      'Pensez-vous que le télétravail permanent améliore réellement l’équilibre entre vie professionnelle et vie personnelle ?',
    learner:
      'À mon avis, bien que le télétravail réduise le temps de trajet, il exige une discipline stricte afin d’éviter l’isolement professionnel.',
    score: 'NCLC 9 · C1',
    tip: 'Strong subjonctif trigger ("bien que … réduise") and clear structured argumentation.'
  },
  {
    id: 'delf-b2',
    badge: 'DELF B2 · Monologue suivi',
    title: 'Transports durables en centre-ville',
    examiner:
      'Votre municipalité envisage d’interdire les voitures individuelles au centre-ville. Défendez votre position.',
    learner:
      'Je suis favorable à cette mesure, à condition que la ville renforce d’abord la fréquence des transports en commun et des pistes cyclables.',
    score: 'CEFR B2 · 21/25',
    tip: 'Effective conditional nuance ("à condition que … renforce") ideal for DELF B2 debate.'
  }
]

const VOCAB_CARDS = [
  {
    article: 'le',
    gender: 'masc' as const,
    word: 'déménagement',
    ipa: '/de.me.naʒ.mɑ̃/',
    english: 'moving (house / relocation)',
    example: 'Nous préparons notre déménagement à Ottawa dès le mois prochain.',
    deck: 'TEF Canada · Vie quotidienne'
  },
  {
    article: 'la',
    gender: 'fem' as const,
    word: 'démarche',
    ipa: '/de.maʁʃ/',
    english: 'administrative step / procedure',
    example: 'Les démarches pour obtenir le permis de travail sont désormais en ligne.',
    deck: 'TCF Canada · Immigration'
  },
  {
    article: 'le',
    gender: 'masc' as const,
    word: 'bénévolat',
    ipa: '/be.ne.vɔ.la/',
    english: 'volunteering',
    example: 'Faire du bénévolat permet d’élargir son réseau tout en aidant la communauté.',
    deck: 'DELF B2 · Société'
  }
]

const ACCENT_CHARS = ['é', 'è', 'ê', 'à', 'ç', 'ô', 'ù', 'œ', '«', '»']

export function InteractivePreview({ version }: { version: string }) {
  const [activeTab, setActiveTab] = useState<PreviewTab>('speaking')
  const [scenarioIdx, setScenarioIdx] = useState(0)
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [draft, setDraft] = useState(
    'Monsieur le Maire, je vous écris afin d’exprimer mon soutien au projet de pistes cyclables sécurisées dans notre quartier.'
  )
  const textRef = useRef<HTMLTextAreaElement | null>(null)

  const scenario = SPEAKING_SCENARIOS[scenarioIdx]
  const card = VOCAB_CARDS[cardIdx]

  const insertAccent = (ch: string) => {
    const el = textRef.current
    if (!el) {
      setDraft((prev) => prev + ch)
      return
    }
    const start = el.selectionStart ?? draft.length
    const end = el.selectionEnd ?? draft.length
    const next = draft.slice(0, start) + ch + draft.slice(end)
    setDraft(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + ch.length, start + ch.length)
    })
  }

  const nextCard = () => {
    setFlipped(false)
    setCardIdx((i) => (i + 1) % VOCAB_CARDS.length)
  }

  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0

  return (
    <div className="preview-shell" aria-label="Interactive ParleFrench application preview">
      <div className="preview-window-bar">
        <div className="window-dots" aria-hidden="true">
          <span className="w-dot red" />
          <span className="w-dot yellow" />
          <span className="w-dot green" />
        </div>
        <div className="window-title">ParleFrench Desktop &amp; Web · {version}</div>
        <span className="window-pill">Live Demo</span>
      </div>

      <div className="preview-tabs" role="tablist" aria-label="Feature previews">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'speaking'}
          className={`preview-tab ${activeTab === 'speaking' ? 'active' : ''}`}
          onClick={() => setActiveTab('speaking')}
        >
          <MicIcon size={16} />
          <span>Speaking Coach</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'vocab'}
          className={`preview-tab ${activeTab === 'vocab' ? 'active' : ''}`}
          onClick={() => setActiveTab('vocab')}
        >
          <CardsIcon size={16} />
          <span>Vocab SRS</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'writing'}
          className={`preview-tab ${activeTab === 'writing' ? 'active' : ''}`}
          onClick={() => setActiveTab('writing')}
        >
          <PenIcon size={16} />
          <span>Writing Studio</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'progress'}
          className={`preview-tab ${activeTab === 'progress' ? 'active' : ''}`}
          onClick={() => setActiveTab('progress')}
        >
          <ChartIcon size={16} />
          <span>NCLC 7 Tracker</span>
        </button>
      </div>

      <div className="preview-body">
        {activeTab === 'speaking' && (
          <div className="preview-pane">
            <div className="scenario-pills">
              {SPEAKING_SCENARIOS.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  className={`scenario-pill ${i === scenarioIdx ? 'on' : ''}`}
                  onClick={() => setScenarioIdx(i)}
                >
                  {item.badge}
                </button>
              ))}
            </div>

            <div className="speaking-header">
              <div>
                <div className="eyebrow-mini">{scenario.badge}</div>
                <div className="speaking-title">{scenario.title}</div>
              </div>
              <div className="live-wave" aria-label="Animated AI voice waveform">
                <span className="bar b1" />
                <span className="bar b2" />
                <span className="bar b3" />
                <span className="bar b4" />
                <span className="bar b5" />
              </div>
            </div>

            <div className="chat-stack">
              <div className="chat-bubble examiner">
                <span className="chat-role">Examinateur IA</span>
                <p>{scenario.examiner}</p>
              </div>
              <div className="chat-bubble learner">
                <span className="chat-role">Vous · Transcrit en direct</span>
                <p>{scenario.learner}</p>
              </div>
            </div>

            <div className="feedback-strip">
              <span className="score-badge">
                <SparkleIcon size={14} /> {scenario.score}
              </span>
              <span className="feedback-text">{scenario.tip}</span>
            </div>
          </div>
        )}

        {activeTab === 'vocab' && (
          <div className="preview-pane">
            <div className="vocab-top">
              <span className="eyebrow-mini">{card.deck}</span>
              <span className="gender-legend">
                <span className="g-dot masc" /> le (masc.)
                <span className="g-dot fem" /> la (fém.)
              </span>
            </div>

            <button
              type="button"
              className={`flashcard ${card.gender} ${flipped ? 'flipped' : ''}`}
              onClick={() => setFlipped((f) => !f)}
            >
              <div className="fc-badge-row">
                <span className={`gender-pill ${card.gender}`}>
                  {card.gender === 'masc' ? 'Masculin · Bleu' : 'Féminin · Rose'}
                </span>
                <span className="ipa-pill">
                  <VolumeIcon size={14} /> {card.ipa}
                </span>
              </div>
              <div className="fc-word">
                <span className={`fc-article ${card.gender}`}>{card.article}</span> {card.word}
              </div>
              {flipped ? (
                <div className="fc-reveal">
                  <div className="fc-meaning">{card.english}</div>
                  <div className="fc-example">« {card.example} »</div>
                </div>
              ) : (
                <div className="fc-hint">Click card to reveal translation &amp; exam sentence</div>
              )}
            </button>

            <div className="srs-actions">
              <button type="button" className="srs-btn again" onClick={nextCard}>
                Again <span>1m</span>
              </button>
              <button type="button" className="srs-btn good" onClick={nextCard}>
                Good <span>1d</span>
              </button>
              <button type="button" className="srs-btn easy" onClick={nextCard}>
                Easy <span>4d</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'writing' && (
          <div className="preview-pane">
            <div className="writing-meta">
              <span className="eyebrow-mini">TEF Section B · Lettre formelle (200+ mots)</span>
              <span className="word-pill">{wordCount} mots</span>
            </div>

            <div className="accent-toolbar" role="toolbar" aria-label="French accent bar">
              {ACCENT_CHARS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  className="accent-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertAccent(ch)}
                >
                  {ch}
                </button>
              ))}
            </div>

            <textarea
              ref={textRef}
              className="writing-input"
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Sample French writing studio editor"
            />

            <div className="rubric-grid">
              <div className="rubric-item">
                <span>Lexique</span>
                <strong>B2 · 84%</strong>
              </div>
              <div className="rubric-item">
                <span>Grammaire</span>
                <strong>B2 · 82%</strong>
              </div>
              <div className="rubric-item">
                <span>Cohérence</span>
                <strong>C1 · 90%</strong>
              </div>
              <div className="rubric-item">
                <span>Estimation</span>
                <strong className="rubric-blue">NCLC 8</strong>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="preview-pane">
            <div className="progress-hero">
              <div className="nclc-ring" aria-label="82 percent toward NCLC 7 target">
                <svg viewBox="0 0 100 100" width="96" height="96">
                  <circle cx="50" cy="50" r="41" stroke="#E5E7EB" strokeWidth="9" fill="none" />
                  <circle
                    cx="50"
                    cy="50"
                    r="41"
                    stroke="#2563EB"
                    strokeWidth="9"
                    fill="none"
                    strokeDasharray={257.6}
                    strokeDashoffset={257.6 * (1 - 0.82)}
                    strokeLinecap="round"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
                <div className="nclc-ring-label">
                  <strong>NCLC 7+</strong>
                  <span>82% ready</span>
                </div>
              </div>
              <div className="progress-stats">
                <div className="stat-row">
                  <span>Expression Orale</span>
                  <div className="stat-bar">
                    <div className="stat-fill blue" style={{ width: '86%' }} />
                  </div>
                  <strong>B2</strong>
                </div>
                <div className="stat-row">
                  <span>Expression Écrite</span>
                  <div className="stat-bar">
                    <div className="stat-fill rose" style={{ width: '78%' }} />
                  </div>
                  <strong>B2</strong>
                </div>
                <div className="stat-row">
                  <span>Vocabulaire SRS</span>
                  <div className="stat-bar">
                    <div className="stat-fill yellow" style={{ width: '91%' }} />
                  </div>
                  <strong>412 words</strong>
                </div>
              </div>
            </div>

            <div className="update-preview-pill">
              <CheckIcon size={15} />
              <span>
                <strong>In-App Auto-Updates Ready:</strong> ParleFrench {version} checks GitHub Releases automatically and updates with one click.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
