import { useEffect, useState } from 'react'
import { useData } from '../lib/store'
import { Icon } from '../components/ui'
import { frenchVoices, onVoicesReady, speak } from '../lib/speech'
import { EXAM_OPTIONS, LEVEL_OPTIONS, isCanadianExam } from '../content/exams'
import { APP_VERSION, GITHUB_RELEASES_URL, type PublicSettings, type UpdateState } from '../../shared/types'

export function Settings({
  settings,
  onSettings,
  updateState
}: {
  settings: PublicSettings
  onSettings: (s: PublicSettings) => void
  updateState: UpdateState
}) {
  const { data, update, reset } = useData()
  const p = data.profile!
  const [key, setKey] = useState('')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(frenchVoices())
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => onVoicesReady(() => setVoices(frenchVoices())), [])

  const setPrefs = (patch: Partial<typeof data.prefs>) => update((d) => ({ ...d, prefs: { ...d.prefs, ...patch } }))
  const setProfile = (patch: Partial<typeof p>) => update((d) => ({ ...d, profile: { ...d.profile!, ...patch } }))

  const version = updateState.currentVersion || APP_VERSION
  const isChecking = updateState.status === 'checking'
  const isDownloading = updateState.status === 'downloading'

  return (
    <div className="page narrow">
      <h1>Settings</h1>

      <section className="panel">
        <h3>AI coach (Google Gemini)</h3>
        <p className="muted small">
          Status:{' '}
          {settings.hasApiKey ? (
            <b className="ok-text">✓ connected ({settings.apiKeySource === 'env' ? 'from environment' : 'saved on this device'})</b>
          ) : (
            <b className="warn-text">no key yet</b>
          )}
        </p>
        <div className="inline-form">
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={settings.hasApiKey ? 'Replace key…' : 'Paste your Gemini API key'} />
          <button
            className="btn primary"
            disabled={!key.trim()}
            onClick={async () => {
              onSettings(await window.parle.saveApiKey(key))
              setKey('')
            }}
          >
            Save
          </button>
          {settings.apiKeySource === 'saved' && (
            <button className="btn ghost" onClick={async () => onSettings(await window.parle.clearApiKey())}>
              Remove
            </button>
          )}
        </div>
        <button className="link" onClick={() => window.parle.openExternal('https://aistudio.google.com/apikey')}>
          Get a free key at aistudio.google.com →
        </button>
        <div className="field">
          <span>Model</span>
          <div className="chips">
            {[
              { id: 'gemini-3.5-flash-lite', label: 'Fast & cheap (Flash-Lite)' },
              { id: 'gemini-4-hydrogen', label: 'Smarter feedback (Hydrogen)' }
            ].map((m) => (
              <button key={m.id} className={`chip ${settings.model === m.id ? 'on' : ''}`} onClick={async () => onSettings(await window.parle.setModel(m.id))}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="panel">
        <h3>Voice</h3>
        {voices.length > 0 && (
          <label className="field">
            <span>French voice</span>
            <select value={data.prefs.voiceURI ?? ''} onChange={(e) => setPrefs({ voiceURI: e.target.value || undefined })}>
              <option value="">Automatic (Canadian French if available)</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span>Speaking speed: {data.prefs.rate.toFixed(2)}×</span>
          <input type="range" min={0.6} max={1.2} step={0.05} value={data.prefs.rate} onChange={(e) => setPrefs({ rate: Number(e.target.value) })} />
        </label>
        <div className="row-gap">
          <button className="btn soft" onClick={() => speak('Bonjour ! Je suis votre partenaire de conversation. On commence ?', { voiceURI: data.prefs.voiceURI, rate: data.prefs.rate })}>
            <Icon name="volume" size={16} /> Test voice
          </button>
          <label className="toggle">
            <input type="checkbox" checked={data.prefs.autoSpeak} onChange={(e) => setPrefs({ autoSpeak: e.target.checked })} /> Read replies aloud automatically
          </label>
        </div>
      </section>

      <section className="panel">
        <h3>Your goal</h3>
        <label className="field">
          <span>Name</span>
          <input value={p.name} onChange={(e) => setProfile({ name: e.target.value })} />
        </label>
        <label className="field">
          <span>Exam</span>
          <select value={p.exam} onChange={(e) => setProfile({ exam: e.target.value as typeof p.exam })}>
            {EXAM_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        {isCanadianExam(p.exam) && (
          <label className="field">
            <span>Target NCLC</span>
            <select value={p.targetNclc} onChange={(e) => setProfile({ targetNclc: Number(e.target.value) })}>
              {[4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  NCLC {n}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span>Level</span>
          <select value={p.level} onChange={(e) => setProfile({ level: e.target.value as typeof p.level })}>
            {LEVEL_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Daily goal (minutes)</span>
          <select value={p.dailyGoal} onChange={(e) => setProfile({ dailyGoal: Number(e.target.value) })}>
            {[5, 10, 15, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="panel">
        <div className="update-card-head">
          <h3>App Updates</h3>
          <span className="tag level">v{version}</span>
        </div>
        <p className="muted small">
          Status:{' '}
          {updateState.status === 'idle' && <span>Installed version v{version}. Check GitHub Releases for new versions.</span>}
          {updateState.status === 'checking' && <b>Checking for updates…</b>}
          {updateState.status === 'not-available' && <b className="ok-text">✓ You&apos;re up to date (v{version})</b>}
          {updateState.status === 'available' && <b className="hl">Update available: v{updateState.latestVersion}</b>}
          {updateState.status === 'downloading' && (
            <b className="hl">
              Downloading v{updateState.latestVersion}… {updateState.percent ?? 0}%
            </b>
          )}
          {updateState.status === 'downloaded' && (
            <b className="ok-text">✓ v{updateState.latestVersion} downloaded — ready to restart &amp; install</b>
          )}
          {updateState.status === 'unsupported' && <span>Automatic updates are not available on this platform.</span>}
          {updateState.status === 'error' && <span className="error-text">{updateState.error || 'Could not check for updates.'}</span>}
        </p>

        {updateState.status === 'downloading' && (
          <div className="update-progress">
            <div className="bar">
              <div className="bar-fill" style={{ width: `${updateState.percent ?? 0}%` }} />
            </div>
          </div>
        )}

        {updateState.releaseNotes && (updateState.status === 'available' || updateState.status === 'downloaded') && (
          <p className="update-notes muted small">{updateState.releaseNotes}</p>
        )}

        <div className="row-gap">
          <button
            className="btn ghost"
            disabled={isChecking || isDownloading}
            onClick={() => void window.parle.checkForUpdates()}
          >
            <Icon name="refresh" size={16} />
            {isChecking ? 'Checking…' : 'Check for updates'}
          </button>

          {updateState.status === 'available' && (
            <button className="btn primary" onClick={() => void window.parle.downloadUpdate()}>
              <Icon name="download" size={16} />
              Download v{updateState.latestVersion}
            </button>
          )}

          {updateState.status === 'downloaded' && (
            <button className="btn primary" onClick={() => void window.parle.installUpdate()}>
              <Icon name="check" size={16} />
              Restart &amp; Install
            </button>
          )}
        </div>

        <button
          className="link"
          onClick={() => window.parle.openExternal(updateState.releaseUrl || GITHUB_RELEASES_URL)}
        >
          View releases on GitHub →
        </button>
      </section>

      <section className="panel danger">
        <h3>Reset</h3>
        <p className="muted small">Deletes your progress, words and history on this device.</p>
        {confirmReset ? (
          <div className="row-gap">
            <button className="btn danger" onClick={reset}>
              Yes, delete everything
            </button>
            <button className="btn ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="btn ghost" onClick={() => setConfirmReset(true)}>
            Reset all data
          </button>
        )}
      </section>
      <p className="muted small center">ParleFrench v{version} · parlefrench.amansinghal.life</p>
    </div>
  )
}
