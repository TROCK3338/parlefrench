import { useEffect, useState } from 'react'
import { useData } from './lib/store'
import { Icon, Logo } from './components/ui'
import { Onboarding } from './screens/Onboarding'
import { Home } from './screens/Home'
import { SpeakHub } from './screens/SpeakHub'
import { Conversation } from './screens/Conversation'
import { VocabCoach } from './screens/VocabCoach'
import { WritingStudio } from './screens/WritingStudio'
import { Progress } from './screens/Progress'
import { Settings } from './screens/Settings'
import { APP_VERSION, type PublicSettings, type UpdateState } from '../shared/types'

export type Route =
  | { name: 'home' }
  | { name: 'speak' }
  | { name: 'conversation'; scenarioId: string }
  | { name: 'vocab'; deck?: string }
  | { name: 'write'; promptId?: string }
  | { name: 'progress' }
  | { name: 'settings' }

const NAV: { name: Route['name']; label: string; icon: string }[] = [
  { name: 'home', label: 'Home', icon: 'home' },
  { name: 'speak', label: 'Speak', icon: 'mic' },
  { name: 'vocab', label: 'Vocab Coach', icon: 'cards' },
  { name: 'write', label: 'Writing', icon: 'pen' },
  { name: 'progress', label: 'Progress', icon: 'chart' },
  { name: 'settings', label: 'Settings', icon: 'settings' }
]

export function App() {
  const { data, ready } = useData()
  const [route, setRoute] = useState<Route>({ name: 'home' })
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [updateState, setUpdateState] = useState<UpdateState>({
    status: 'idle',
    currentVersion: APP_VERSION
  })
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)

  useEffect(() => {
    window.parle.getSettings().then(setSettings)
    window.parle.getUpdateState().then(setUpdateState)
    return window.parle.onUpdateState(setUpdateState)
  }, [])

  if (!ready || !settings) {
    return (
      <div className="splash">
        <Logo size={40} />
      </div>
    )
  }

  if (!data.profile) {
    return <Onboarding settings={settings} onSettings={setSettings} />
  }

  const go = (r: Route) => setRoute(r)
  const active = route.name === 'conversation' ? 'speak' : route.name

  const bannerKey = `${updateState.status}:${updateState.latestVersion ?? ''}`
  const showUpdateBanner =
    (updateState.status === 'available' ||
      updateState.status === 'downloading' ||
      updateState.status === 'downloaded') &&
    dismissedKey !== bannerKey

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="drag-region" />
        <div className="brand">
          <Logo />
          <span>ParleFrench</span>
        </div>
        <nav>
          {NAV.map((n) => (
            <button key={n.name} className={`nav-item ${active === n.name ? 'active' : ''}`} onClick={() => go({ name: n.name } as Route)}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </button>
          ))}
        </nav>
        {!settings.hasApiKey && (
          <button className="key-warning" onClick={() => go({ name: 'settings' })}>
            <Icon name="key" size={16} />
            <span>Add a Gemini key to unlock AI speaking and grading</span>
          </button>
        )}
      </aside>
      <main className="content">
        <div className="drag-region top" />
        {showUpdateBanner && (
          <div className={`update-banner ${updateState.status === 'downloaded' ? 'ready' : ''}`} role="status">
            <div className="update-banner-body">
              <Icon name={updateState.status === 'downloaded' ? 'check' : 'download'} size={17} />
              <div className="update-banner-text">
                {updateState.status === 'available' && (
                  <>
                    <b>ParleFrench v{updateState.latestVersion} is available</b>
                    <span>A new version is ready to download.</span>
                  </>
                )}
                {updateState.status === 'downloading' && (
                  <>
                    <b>Downloading ParleFrench v{updateState.latestVersion}… {updateState.percent ?? 0}%</b>
                    <div className="bar update-banner-bar">
                      <div className="bar-fill" style={{ width: `${updateState.percent ?? 0}%` }} />
                    </div>
                  </>
                )}
                {updateState.status === 'downloaded' && (
                  <>
                    <b>ParleFrench v{updateState.latestVersion} is ready to install</b>
                    <span>Restart ParleFrench to apply the update.</span>
                  </>
                )}
              </div>
            </div>
            <div className="update-banner-actions">
              {updateState.status === 'available' && (
                <button className="btn primary small" onClick={() => void window.parle.downloadUpdate()}>
                  Download
                </button>
              )}
              {updateState.status === 'downloaded' && (
                <button className="btn primary small" onClick={() => void window.parle.installUpdate()}>
                  Restart &amp; Install
                </button>
              )}
              {updateState.status !== 'downloading' && (
                <button
                  className="icon-btn update-dismiss"
                  onClick={() => setDismissedKey(bannerKey)}
                  title="Dismiss"
                  aria-label="Dismiss update notification"
                >
                  <Icon name="x" size={16} />
                </button>
              )}
            </div>
          </div>
        )}
        {!settings.hasApiKey && route.name !== 'settings' && (
          <button className="mobile-key-banner" onClick={() => go({ name: 'settings' })}>
            <Icon name="key" size={15} />
            <span>Add a Gemini key to unlock AI speaking & grading</span>
          </button>
        )}
        {route.name === 'home' && <Home go={go} />}
        {route.name === 'speak' && <SpeakHub go={go} />}
        {route.name === 'conversation' && <Conversation key={route.scenarioId} scenarioId={route.scenarioId} go={go} hasKey={settings.hasApiKey} />}
        {route.name === 'vocab' && <VocabCoach initialDeck={route.deck} />}
        {route.name === 'write' && <WritingStudio initialPromptId={route.promptId} hasKey={settings.hasApiKey} go={go} />}
        {route.name === 'progress' && <Progress go={go} />}
        {route.name === 'settings' && <Settings settings={settings} onSettings={setSettings} updateState={updateState} />}
      </main>
    </div>
  )
}
