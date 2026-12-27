import { useEffect, useMemo, useState } from 'react'
import {
  AppleIcon,
  ArrowRightIcon,
  CardsIcon,
  ChartIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  GithubIcon,
  GlobeIcon,
  LinuxIcon,
  MenuIcon,
  MicIcon,
  PenIcon,
  RefreshIcon,
  SmartphoneIcon,
  SparkleIcon,
  TricolorLogo,
  WindowsIcon
} from './components/Icons'
import { InteractivePreview } from './components/InteractivePreview'
import {
  DetectedOS,
  FALLBACK_RELEASE,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
  ReleaseData,
  detectOS,
  fetchLatestRelease,
  formatReleaseDate
} from './lib/releases'

const FEATURES = [
  {
    id: 'speaking',
    icon: MicIcon,
    accent: 'blue',
    tag: 'Real-time Voice AI',
    title: 'Live AI Speaking Coach',
    description:
      'Practice authentic spoken interviews and role-plays tailored to TEF Canada Section A & B, TCF Canada Tâches 1–3, and DELF B1/B2 — with instant grammar, vocabulary, and pronunciation coaching.',
    points: ['TEF Section A info gathering & Section B persuasion', 'TCF Tâches 1, 2 & 3 timed prompts', 'DELF B1/B2 monologue & examiner follow-ups']
  },
  {
    id: 'vocab',
    icon: CardsIcon,
    accent: 'rose',
    tag: 'Spaced Repetition',
    title: 'Spaced-Repetition Vocab Coach',
    description:
      'Lock in French noun gender forever with intuitive color-coding (blue for masculine, rose for feminine), native audio pronunciation, and exam-frequency SRS decks.',
    points: ['Instant le / la gender visual cues', 'Native pronunciation & IPA phonetics', 'Smart daily review intervals']
  },
  {
    id: 'writing',
    icon: PenIcon,
    accent: 'yellow',
    tag: 'NCLC / CEFR Rubric',
    title: 'Exam Writing Studio',
    description:
      'Draft formal letters, opinion essays, and articles in a distraction-free studio featuring a one-click French accent bar and automated NCLC / CEFR rubric scoring.',
    points: ['Built-in é, è, ê, ç, œ, « » accent toolbar', 'Word-count targets for TEF, TCF & DELF', 'Detailed Lexique, Grammaire & Cohérence breakdown']
  },
  {
    id: 'progress',
    icon: ChartIcon,
    accent: 'blue',
    tag: 'Express Entry Ready',
    title: 'Progress & NCLC 7 Tracker',
    description:
      'Visualize your path toward NCLC 7+ and B2 fluency with unified dashboards tracking speaking sessions, writing scores, vocabulary retention, and daily streaks.',
    points: ['Live NCLC 7 readiness indicator', 'CEFR A2 → C1 skill progression', 'Daily streak & study consistency metrics']
  },
  {
    id: 'updates',
    icon: RefreshIcon,
    accent: 'rose',
    tag: 'Always Up to Date',
    title: 'In-App Auto-Updates',
    description:
      'The native desktop app checks GitHub Releases automatically, alerts you inside ParleFrench when a new version lands, and installs updates seamlessly without manual hunting.',
    points: ['Automatic checks via GitHub Releases', 'One-click update banner & Settings card', 'Zero data loss across upgrades']
  }
] as const

const EXAMS = [
  {
    name: 'TEF Canada',
    badge: 'Canada Express Entry',
    color: 'blue',
    target: 'Target: NCLC 7+ (B2)',
    summary: 'Master both high-stakes speaking sections and structured written expression required for Canadian PR bonus points.',
    tasks: [
      'Section A: Ask 10+ natural questions about an everyday ad or announcement',
      'Section B: Persuade a skeptical friend using structured arguments & nuance',
      'Expression Écrite: Fait divers narrative & formal reader letter'
    ]
  },
  {
    name: 'TCF Canada',
    badge: 'IRCC Approved',
    color: 'yellow',
    target: 'Target: NCLC 7–10 (B2–C1)',
    summary: 'Train across all three progressive speaking tasks and concise academic/everyday writing formats under realistic pacing.',
    tasks: [
      'Tâche 1: Guided personal interview (2 min) with natural fluency',
      'Tâche 2: Interactive information-gathering role-play (3.5 min)',
      'Tâche 3: Spontaneous opinion & structured argumentation (4.5 min)'
    ]
  },
  {
    name: 'DELF B1 & B2',
    badge: 'International Diploma',
    color: 'rose',
    target: 'Target: 50+/100 Passing & Distinction',
    summary: 'Build calm, articulate spoken monologues and debate responses calibrated to France Éducation International rubrics.',
    tasks: [
      'B1: Guided conversation, everyday interaction & point of view',
      'B2: 5–7 minute structured exposé + interactive examiner debate',
      'Writing: Formal letters, persuasive essays & connector mastery'
    ]
  }
] as const

function osLabel(os: DetectedOS): string {
  switch (os) {
    case 'mac':
      return 'macOS'
    case 'win':
      return 'Windows'
    case 'linux':
      return 'Linux'
    default:
      return ''
  }
}

export function App() {
  const [release, setRelease] = useState<ReleaseData>(FALLBACK_RELEASE)
  const [detectedOS, setDetectedOS] = useState<DetectedOS>('unknown')
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setDetectedOS(detectOS())
    const controller = new AbortController()
    fetchLatestRelease(controller.signal).then((data) => {
      if (!controller.signal.aborted) {
        setRelease(data)
      }
    })
    return () => controller.abort()
  }, [])

  const primaryDesktopOS: 'mac' | 'win' | 'linux' | null = useMemo(() => {
    if (detectedOS === 'mac' || detectedOS === 'win' || detectedOS === 'linux') {
      return detectedOS
    }
    return null
  }, [detectedOS])

  const heroDownloadHref = primaryDesktopOS ? release.assets[primaryDesktopOS].url : '#download'
  const heroDownloadIsExternal = primaryDesktopOS !== null && heroDownloadHref.startsWith('http')
  const heroDownloadLabel = primaryDesktopOS
    ? `Download ${release.version} for ${osLabel(primaryDesktopOS)}`
    : `Download ${release.version}`

  const publishedDate = formatReleaseDate(release.publishedAt)

  const downloadCards = [
    {
      id: 'mac' as const,
      name: 'macOS',
      subtitle: 'Apple Silicon & Universal · macOS 12+',
      format: '.dmg Installer',
      icon: AppleIcon,
      asset: release.assets.mac,
      recommended: detectedOS === 'mac',
      hint: 'Drag ParleFrench into Applications. Auto-updates included.'
    },
    {
      id: 'win' as const,
      name: 'Windows',
      subtitle: 'Windows 10 & 11 (64-bit)',
      format: '.exe Installer',
      icon: WindowsIcon,
      asset: release.assets.win,
      recommended: detectedOS === 'win',
      hint: 'Standard NSIS installer with Start Menu shortcut & auto-updates.'
    },
    {
      id: 'linux' as const,
      name: 'Linux',
      subtitle: 'Ubuntu, Fedora, Arch & more (x64)',
      format: '.AppImage',
      icon: LinuxIcon,
      asset: release.assets.linux,
      recommended: detectedOS === 'linux',
      hint: 'Make executable (chmod +x) and run anywhere — no root required.'
    }
  ]

  return (
    <div className="site-shell">
      {/* Sticky Navbar */}
      <header className="navbar">
        <div className="container nav-inner">
          <a href="#" className="brand-link" aria-label="ParleFrench home">
            <TricolorLogo height={26} />
            <span className="brand-wordmark">
              Parle<span>French</span>
            </span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            <a href="#features">Features</a>
            <a href="#exams">Exams</a>
            <a href="#download">Download</a>
            <a href="/app/" className="nav-webapp-link">
              Try Web App
              <ArrowRightIcon size={14} />
            </a>
          </nav>

          <div className="nav-actions">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-ghost-icon"
              aria-label="ParleFrench on GitHub"
              title="GitHub Repository"
            >
              <GithubIcon size={19} />
              <span className="hide-sm">GitHub</span>
            </a>
            <a href="#download" className="btn-primary btn-sm">
              <DownloadIcon size={15} />
              <span>Download</span>
            </a>
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mobile-drawer">
            <a href="#features" onClick={() => setMenuOpen(false)}>
              Features
            </a>
            <a href="#exams" onClick={() => setMenuOpen(false)}>
              Exams
            </a>
            <a href="#download" onClick={() => setMenuOpen(false)}>
              Download {release.version}
            </a>
            <a href="/app/" className="mobile-drawer-accent" onClick={() => setMenuOpen(false)}>
              Try Web App (/app/)
            </a>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
              GitHub Repository
            </a>
          </div>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-glow hero-glow-blue" aria-hidden="true" />
          <div className="hero-glow hero-glow-rose" aria-hidden="true" />
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-eyebrow">
                <span className="tricolor-strip" aria-hidden="true">
                  <i className="t-blue" />
                  <i className="t-yellow" />
                  <i className="t-rose" />
                </span>
                <span>
                  {release.version} · {release.isLive ? 'Latest Release' : 'Desktop & Mobile Web'}
                </span>
              </div>

              <h1 className="hero-title">
                Speak French with Confidence.{' '}
                <span className="title-accent">Ace TEF Canada, TCF Canada &amp; DELF.</span>
              </h1>

              <p className="hero-subtitle">
                Your all-in-one AI French coach for real exam speaking practice, gender color-coded spaced-repetition
                vocabulary, and NCLC / CEFR writing feedback — built for desktop and mobile web.
              </p>

              <div className="hero-ctas">
                <a
                  href={heroDownloadHref}
                  target={heroDownloadIsExternal ? '_blank' : undefined}
                  rel={heroDownloadIsExternal ? 'noreferrer' : undefined}
                  className="btn-primary btn-lg"
                >
                  <DownloadIcon size={18} />
                  <span>{heroDownloadLabel}</span>
                </a>
                <a href="/app/" className="btn-secondary btn-lg">
                  <GlobeIcon size={18} />
                  <span>Launch Web App</span>
                </a>
              </div>

              <div className="hero-os-note">
                {primaryDesktopOS ? (
                  <>
                    Detected <strong>{osLabel(primaryDesktopOS)}</strong> · Need another platform?{' '}
                    <a href="#download">See macOS, Windows, Linux &amp; Mobile options</a>
                  </>
                ) : detectedOS === 'ios' || detectedOS === 'android' ? (
                  <>
                    On mobile? Launch the instant{' '}
                    <a href="/app/">
                      <strong>ParleFrench Web App</strong>
                    </a>{' '}
                    or <a href="#mobile-web">add it to your Home Screen</a>.
                  </>
                ) : (
                  <>
                    Available for <strong>macOS (.dmg)</strong>, <strong>Windows (.exe)</strong>,{' '}
                    <strong>Linux (.AppImage)</strong>, and <a href="/app/">Mobile Web</a>.
                  </>
                )}
              </div>

              <div className="hero-badges">
                <span>
                  <CheckIcon size={15} /> TEF Section A &amp; B
                </span>
                <span>
                  <CheckIcon size={15} /> TCF Tâches 1–3
                </span>
                <span>
                  <CheckIcon size={15} /> DELF B1 &amp; B2
                </span>
                <span>
                  <CheckIcon size={15} /> NCLC 7+ Tracker
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <InteractivePreview version={release.version} />
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="section">
          <div className="container">
            <div className="section-head">
              <span className="section-eyebrow">Everything You Need to Pass</span>
              <h2>Designed like a real French exam studio — not a generic flashcard app.</h2>
              <p>
                Every module inside ParleFrench targets the exact speaking, vocabulary, and writing skills examiners
                grade on TEF Canada, TCF Canada, and DELF.
              </p>
            </div>

            <div className="features-grid">
              {FEATURES.map((feat) => {
                const IconComp = feat.icon
                return (
                  <article key={feat.id} className={`feature-card accent-${feat.accent}`}>
                    <div className="feature-top">
                      <div className={`feature-icon-wrap icon-${feat.accent}`}>
                        <IconComp size={22} />
                      </div>
                      <span className={`feature-tag tag-${feat.accent}`}>{feat.tag}</span>
                    </div>
                    <h3>{feat.title}</h3>
                    <p>{feat.description}</p>
                    <ul className="feature-list">
                      {feat.points.map((pt) => (
                        <li key={pt}>
                          <CheckIcon size={15} className="list-check" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        {/* Exams Section */}
        <section id="exams" className="section section-tinted">
          <div className="container">
            <div className="section-head">
              <span className="section-eyebrow">Exam Blueprints</span>
              <h2>Purpose-built for TEF Canada, TCF Canada &amp; DELF B1/B2.</h2>
              <p>
                Switch between official exam tracks anytime and train with realistic prompts, timers, and CEFR / NCLC
                grading rubrics.
              </p>
            </div>

            <div className="exams-grid">
              {EXAMS.map((exam) => (
                <article key={exam.name} className={`exam-card exam-${exam.color}`}>
                  <div className="exam-header">
                    <span className={`exam-badge badge-${exam.color}`}>{exam.badge}</span>
                    <span className="exam-target">{exam.target}</span>
                  </div>
                  <h3>{exam.name}</h3>
                  <p>{exam.summary}</p>
                  <ul className="exam-tasks">
                    {exam.tasks.map((task) => (
                      <li key={task}>
                        <CheckIcon size={15} className="list-check" />
                        <span>{task}</span>
                      </li>
                    ))}
                  </ul>
                  <a href="/app/" className="exam-cta">
                    <span>Practice {exam.name} in Web App</span>
                    <ArrowRightIcon size={15} />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Download Section */}
        <section id="download" className="section">
          <div className="container">
            <div className="download-header-card">
              <div className="download-head-left">
                <div className="release-badges-row">
                  <span className="version-badge">
                    <SparkleIcon size={14} /> {release.version}
                  </span>
                  <span className="release-status-pill">
                    {release.isLive
                      ? publishedDate
                        ? `Live on GitHub Releases · ${publishedDate}`
                        : 'Live on GitHub Releases'
                      : 'Latest Desktop Release'}
                  </span>
                </div>
                <h2>Download ParleFrench {release.version}</h2>
                <p>
                  Choose your desktop installer below — your operating system is highlighted automatically. All desktop
                  builds support in-app auto-updates directly from GitHub Releases.
                </p>
              </div>
              <div className="download-head-actions">
                <a href={release.htmlUrl} target="_blank" rel="noreferrer" className="btn-secondary">
                  <GithubIcon size={17} />
                  <span>View Release on GitHub</span>
                </a>
              </div>
            </div>

            {/* OS Download Cards */}
            <div className="os-grid">
              {downloadCards.map((card) => {
                const OsIcon = card.icon
                return (
                  <article key={card.id} className={`os-card ${card.recommended ? 'recommended' : ''}`}>
                    {card.recommended && <div className="recommended-ribbon">Recommended for your device</div>}
                    <div className="os-card-head">
                      <div className="os-icon-box">
                        <OsIcon size={24} />
                      </div>
                      <div>
                        <h3>{card.name}</h3>
                        <span className="os-subtitle">{card.subtitle}</span>
                      </div>
                    </div>

                    <div className="os-meta">
                      <span className="format-chip">{card.format}</span>
                      {card.asset.sizeLabel && <span className="size-chip">{card.asset.sizeLabel}</span>}
                    </div>

                    <p className="os-hint">{card.hint}</p>

                    <a
                      href={card.asset.url}
                      target="_blank"
                      rel="noreferrer"
                      className={card.recommended ? 'btn-primary btn-full' : 'btn-secondary btn-full'}
                    >
                      <DownloadIcon size={17} />
                      <span>
                        {card.asset.direct
                          ? `Download ${card.format.split(' ')[0]}`
                          : `Get ${card.name} on GitHub Releases`}
                      </span>
                    </a>

                    {card.asset.filename && <div className="asset-filename">{card.asset.filename}</div>}
                  </article>
                )
              })}
            </div>

            {/* Release Notes Card */}
            <div className="release-notes-box">
              <div className="rn-header">
                <h3>What’s in {release.version}</h3>
                <a href={release.htmlUrl} target="_blank" rel="noreferrer" className="rn-link">
                  Full changelog &amp; checksums <ArrowRightIcon size={14} />
                </a>
              </div>
              <ul className="rn-list">
                {release.notes.map((line) => (
                  <li key={line}>
                    <CheckIcon size={15} className="list-check" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mobile Web App & Add to Home Screen */}
            <div id="mobile-web" className="mobile-web-card">
              <div className="mobile-web-intro">
                <div className="mobile-icon-badge">
                  <SmartphoneIcon size={22} />
                </div>
                <div>
                  <span className="section-eyebrow">iOS, Android &amp; Any Browser</span>
                  <h3>Use ParleFrench Mobile Web App — No App Store Needed</h3>
                  <p>
                    Practice on the train, during lunch, or on any phone or tablet at{' '}
                    <a href="/app/" className="inline-link">
                      <strong>parlefrench.amansinghal.life/app/</strong>
                    </a>
                    . Install it right to your Home Screen for full-screen mobile access.
                  </p>
                </div>
                <a href="/app/" className="btn-primary btn-mobile-launch">
                  <GlobeIcon size={17} />
                  <span>Open Web App</span>
                </a>
              </div>

              <div className="pwa-steps-grid">
                <div className="pwa-step-box">
                  <div className="pwa-os-title">
                    <AppleIcon size={17} />
                    <span>iPhone &amp; iPad (Safari)</span>
                  </div>
                  <ol>
                    <li>
                      Open <code>parlefrench.amansinghal.life/app/</code> in <strong>Safari</strong>.
                    </li>
                    <li>
                      Tap the <strong>Share</strong> button at the bottom of the screen.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                    </li>
                  </ol>
                </div>

                <div className="pwa-step-box">
                  <div className="pwa-os-title">
                    <SmartphoneIcon size={17} />
                    <span>Android (Chrome)</span>
                  </div>
                  <ol>
                    <li>
                      Open <code>parlefrench.amansinghal.life/app/</code> in <strong>Chrome</strong>.
                    </li>
                    <li>
                      Tap the <strong>⋮ Menu</strong> icon in the top-right corner.
                    </li>
                    <li>
                      Tap <strong>Add to Home screen</strong> (or <strong>Install app</strong>) and confirm.
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a href="#" className="brand-link">
              <TricolorLogo height={24} />
              <span className="brand-wordmark">
                Parle<span>French</span>
              </span>
            </a>
            <p className="footer-tagline">Built for French learners &amp; teachers</p>
          </div>

          <div className="footer-links">
            <a href="https://parlefrench.amansinghal.life">parlefrench.amansinghal.life</a>
            <a href="/app/">Web App (/app/)</a>
            <a href={GITHUB_RELEASES_URL} target="_blank" rel="noreferrer">
              GitHub Releases
            </a>
            <a href={GITHUB_REPO_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
