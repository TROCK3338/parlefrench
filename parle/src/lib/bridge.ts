import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { Preferences } from '@capacitor/preferences'
import { ALLOWED_MODELS, DEFAULT_MODEL, createAiClient } from '../../shared/ai'
import {
  APP_VERSION,
  GITHUB_LATEST_RELEASE_API,
  GITHUB_RELEASES_URL,
  type ParleApi,
  type PublicSettings,
  type UpdateState
} from '../../shared/types'

const KEY_API = 'parle_api_key'
const KEY_MODEL = 'parle_model'
const KEY_DATA = 'parle_data'

function normalizeVersion(v: string | undefined | null): string {
  return String(v ?? '')
    .trim()
    .replace(/^v/i, '')
}

function parseSemver(v: string): [number, number, number] {
  const core = normalizeVersion(v).split('-')[0] ?? ''
  const [major = 0, minor = 0, patch = 0] = core.split('.').map((n) => Number.parseInt(n, 10) || 0)
  return [major, minor, patch]
}

function isNewerVersion(latest: string, current: string): boolean {
  const a = parseSemver(latest)
  const b = parseSemver(current)
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return true
    if (a[i] < b[i]) return false
  }
  return false
}

async function getApiKey(): Promise<string | null> {
  const { value } = await Preferences.get({ key: KEY_API })
  return value && value.trim() ? value.trim() : null
}

async function getModel(): Promise<string> {
  const { value } = await Preferences.get({ key: KEY_MODEL })
  return value && ALLOWED_MODELS.includes(value) ? value : DEFAULT_MODEL
}

async function getSettings(): Promise<PublicSettings> {
  const [key, model] = await Promise.all([getApiKey(), getModel()])
  return {
    hasApiKey: Boolean(key),
    apiKeySource: key ? 'saved' : 'none',
    model
  }
}

async function openExternalUrl(url: string): Promise<void> {
  if (!/^https:\/\//.test(url)) return
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url })
  } else {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

export function installBridge() {
  if (typeof window === 'undefined') return
  if (window.parle) {
    document.documentElement.classList.add('is-electron')
    return
  }

  const ai = createAiClient({ getApiKey, getModel })
  let updateState: UpdateState = { status: 'idle', currentVersion: APP_VERSION }
  const updateListeners = new Set<(state: UpdateState) => void>()

  const emitUpdate = (next: UpdateState): UpdateState => {
    updateState = next
    for (const cb of updateListeners) cb(updateState)
    return updateState
  }

  const api: ParleApi = {
    getSettings,
    async saveApiKey(key) {
      const trimmed = String(key ?? '').trim()
      if (trimmed) {
        await Preferences.set({ key: KEY_API, value: trimmed })
      } else {
        await Preferences.remove({ key: KEY_API })
      }
      return getSettings()
    },
    async clearApiKey() {
      await Preferences.remove({ key: KEY_API })
      return getSettings()
    },
    async setModel(model) {
      const m = String(model)
      if (ALLOWED_MODELS.includes(m)) {
        await Preferences.set({ key: KEY_MODEL, value: m })
      }
      return getSettings()
    },
    async loadData() {
      const { value } = await Preferences.get({ key: KEY_DATA })
      if (!value) return null
      try {
        return JSON.parse(value)
      } catch {
        return null
      }
    },
    async saveData(data) {
      await Preferences.set({ key: KEY_DATA, value: JSON.stringify(data) })
    },
    converse: ai.converse,
    sessionFeedback: ai.sessionFeedback,
    gradeWriting: ai.gradeWriting,
    openExternal: openExternalUrl,
    async getUpdateState() {
      return updateState
    },
    async checkForUpdates() {
      emitUpdate({ status: 'checking', currentVersion: APP_VERSION })
      try {
        const res = await fetch(GITHUB_LATEST_RELEASE_API, {
          headers: { Accept: 'application/vnd.github+json' }
        })
        if (res.status === 404) {
          return emitUpdate({
            status: 'not-available',
            currentVersion: APP_VERSION,
            releaseUrl: GITHUB_RELEASES_URL
          })
        }
        if (!res.ok) {
          throw new Error(`GitHub API returned HTTP ${res.status}`)
        }
        const data = (await res.json()) as {
          tag_name?: string
          html_url?: string
          body?: string
        }
        const latest = normalizeVersion(data.tag_name)
        const releaseUrl = data.html_url || (latest ? `${GITHUB_RELEASES_URL}/tag/v${latest}` : GITHUB_RELEASES_URL)
        const releaseNotes = data.body?.trim() || undefined
        if (latest && isNewerVersion(latest, APP_VERSION)) {
          return emitUpdate({
            status: 'available',
            currentVersion: APP_VERSION,
            latestVersion: latest,
            releaseNotes,
            releaseUrl
          })
        }
        return emitUpdate({
          status: 'not-available',
          currentVersion: APP_VERSION,
          latestVersion: latest || APP_VERSION,
          releaseUrl
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach GitHub Releases.'
        return emitUpdate({
          status: 'error',
          currentVersion: APP_VERSION,
          releaseUrl: GITHUB_RELEASES_URL,
          error: `Could not check for updates: ${msg}`
        })
      }
    },
    async downloadUpdate() {
      await openExternalUrl(updateState.releaseUrl || GITHUB_RELEASES_URL)
      return updateState
    },
    async installUpdate() {
      await openExternalUrl(updateState.releaseUrl || GITHUB_RELEASES_URL)
    },
    onUpdateState(cb) {
      updateListeners.add(cb)
      return () => {
        updateListeners.delete(cb)
      }
    }
  }

  window.parle = api
}
