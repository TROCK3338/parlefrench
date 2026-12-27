import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { autoUpdater } from 'electron-updater'
import {
  GITHUB_LATEST_RELEASE_API,
  GITHUB_OWNER,
  GITHUB_RELEASES_URL,
  GITHUB_REPO,
  type UpdateState
} from '../shared/types'

let state: UpdateState = {
  status: 'idle',
  currentVersion: '1.0.0'
}

let initialized = false
let backgroundScheduled = false
let usingManualFallback = false
let silentCheck = false

function currentVersion(): string {
  try {
    return app.getVersion() || '1.0.0'
  } catch {
    return '1.0.0'
  }
}

function normalizeVersion(raw: string | undefined | null): string {
  return String(raw ?? '')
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

function extractReleaseNotes(notes: unknown): string | undefined {
  if (!notes) return undefined
  if (typeof notes === 'string') {
    const cleaned = notes.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    return cleaned || undefined
  }
  if (Array.isArray(notes)) {
    const joined = notes
      .map((item) => (typeof item === 'object' && item && 'note' in item ? String((item as { note?: unknown }).note ?? '') : ''))
      .join('\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    return joined || undefined
  }
  return undefined
}

function releaseUrlForTag(version?: string): string {
  const clean = normalizeVersion(version)
  return clean ? `${GITHUB_RELEASES_URL}/tag/v${clean}` : GITHUB_RELEASES_URL
}

function broadcast(next: UpdateState): UpdateState {
  state = { ...next, currentVersion: next.currentVersion || currentVersion() }
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('update:state', state)
    }
  }
  return state
}

async function openReleasePage(url?: string): Promise<void> {
  const target = url && /^https:\/\//.test(url) ? url : GITHUB_RELEASES_URL
  await shell.openExternal(target)
}

async function checkViaGitHubApi(silent: boolean): Promise<UpdateState> {
  const cur = currentVersion()
  if (!silent) {
    broadcast({ status: 'checking', currentVersion: cur })
  }
  try {
    const res = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `ParleFrench/${cur}`
      }
    })
    if (res.status === 404) {
      return broadcast({
        status: 'not-available',
        currentVersion: cur,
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
    const releaseUrl = data.html_url || releaseUrlForTag(latest)
    const releaseNotes = extractReleaseNotes(data.body)

    if (latest && isNewerVersion(latest, cur)) {
      usingManualFallback = true
      return broadcast({
        status: 'available',
        currentVersion: cur,
        latestVersion: latest,
        releaseNotes,
        releaseUrl
      })
    }

    return broadcast({
      status: 'not-available',
      currentVersion: cur,
      latestVersion: latest || cur,
      releaseUrl
    })
  } catch (err) {
    if (silent) {
      return broadcast({ status: 'idle', currentVersion: cur })
    }
    const msg = err instanceof Error ? err.message : 'Unable to reach GitHub Releases.'
    return broadcast({
      status: 'error',
      currentVersion: cur,
      releaseUrl: GITHUB_RELEASES_URL,
      error: `Could not check for updates: ${msg}`
    })
  }
}

function configureAutoUpdater() {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowPrerelease = false

  try {
    autoUpdater.setFeedURL({
      provider: 'github',
      owner: GITHUB_OWNER,
      repo: GITHUB_REPO,
      releaseType: 'release'
    })
  } catch {
    /* fallback to app-update.yml / GitHub API */
  }

  autoUpdater.on('checking-for-update', () => {
    if (!silentCheck) {
      broadcast({ status: 'checking', currentVersion: currentVersion() })
    }
  })

  autoUpdater.on('update-available', (info) => {
    const latest = normalizeVersion(info?.version)
    broadcast({
      status: 'available',
      currentVersion: currentVersion(),
      latestVersion: latest,
      releaseNotes: extractReleaseNotes(info?.releaseNotes),
      releaseUrl: releaseUrlForTag(latest)
    })
  })

  autoUpdater.on('update-not-available', (info) => {
    const latest = normalizeVersion(info?.version)
    broadcast({
      status: 'not-available',
      currentVersion: currentVersion(),
      latestVersion: latest || currentVersion(),
      releaseUrl: GITHUB_RELEASES_URL
    })
  })

  autoUpdater.on('download-progress', (progress) => {
    broadcast({
      ...state,
      status: 'downloading',
      currentVersion: currentVersion(),
      percent: Math.max(0, Math.min(100, Math.round(progress?.percent ?? 0)))
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    const latest = normalizeVersion(info?.version) || state.latestVersion
    broadcast({
      ...state,
      status: 'downloaded',
      currentVersion: currentVersion(),
      latestVersion: latest,
      releaseNotes: extractReleaseNotes(info?.releaseNotes) ?? state.releaseNotes,
      releaseUrl: releaseUrlForTag(latest),
      percent: 100
    })
  })

  autoUpdater.on('error', (err) => {
    // Silent background checks shouldn't surface transient network errors.
    if (silentCheck) {
      broadcast({ status: 'idle', currentVersion: currentVersion() })
      return
    }
    const msg = err instanceof Error ? err.message : String(err ?? 'Update error')
    broadcast({
      ...state,
      status: 'error',
      currentVersion: currentVersion(),
      releaseUrl: state.releaseUrl || GITHUB_RELEASES_URL,
      error: msg
    })
  })
}

export function getUpdateState(): UpdateState {
  if (!state.currentVersion) {
    state = { ...state, currentVersion: currentVersion() }
  }
  return state
}

export async function checkForUpdates(opts?: { silent?: boolean }): Promise<UpdateState> {
  const silent = Boolean(opts?.silent)
  if (state.status === 'checking' || state.status === 'downloading') {
    return state
  }

  const cur = currentVersion()
  silentCheck = silent

  if (!app.isPackaged) {
    return checkViaGitHubApi(silent)
  }

  usingManualFallback = false
  if (!silent) {
    broadcast({ status: 'checking', currentVersion: cur })
  }

  try {
    await autoUpdater.checkForUpdates()
    return state
  } catch {
    // Graceful fallback to GitHub Releases API (e.g. unsigned macOS or missing latest-mac.yml).
    return checkViaGitHubApi(silent)
  } finally {
    silentCheck = false
  }
}

export async function downloadUpdate(): Promise<UpdateState> {
  const cur = currentVersion()
  if (state.status === 'downloading' || state.status === 'downloaded') {
    return state
  }

  // Dev mode or GitHub API fallback: open the release page directly so the user can download the installer.
  if (!app.isPackaged || usingManualFallback) {
    await openReleasePage(state.releaseUrl)
    return state
  }

  broadcast({
    ...state,
    status: 'downloading',
    currentVersion: cur,
    percent: 0,
    error: undefined
  })

  try {
    await autoUpdater.downloadUpdate()
    return state
  } catch (err) {
    usingManualFallback = true
    const detail = err instanceof Error ? err.message : 'Download failed'
    const releaseUrl = state.releaseUrl || GITHUB_RELEASES_URL
    await openReleasePage(releaseUrl)
    return broadcast({
      ...state,
      status: 'error',
      currentVersion: cur,
      releaseUrl,
      error: `Automatic download could not complete (${detail}). Opened the GitHub Release page in your browser.`
    })
  }
}

export async function installUpdate(): Promise<void> {
  const releaseUrl = state.releaseUrl || GITHUB_RELEASES_URL

  if (!app.isPackaged || state.status !== 'downloaded' || usingManualFallback) {
    await openReleasePage(releaseUrl)
    return
  }

  try {
    autoUpdater.quitAndInstall(false, true)
  } catch (err) {
    // Graceful fallback when macOS code-signing blocks Squirrel.Mac quitAndInstall().
    const detail = err instanceof Error ? err.message : 'Install blocked'
    await openReleasePage(releaseUrl)
    broadcast({
      ...state,
      status: 'error',
      currentVersion: currentVersion(),
      releaseUrl,
      error: `Automatic install was blocked (${detail}). Opened the GitHub Release page to install manually.`
    })
  }
}

export function registerUpdaterIpc(): void {
  if (initialized) return
  initialized = true
  state = { status: 'idle', currentVersion: currentVersion() }

  if (app.isPackaged) {
    configureAutoUpdater()
  }

  ipcMain.handle('update:getState', () => getUpdateState())
  ipcMain.handle('update:check', () => checkForUpdates())
  ipcMain.handle('update:download', () => downloadUpdate())
  ipcMain.handle('update:install', () => installUpdate())
}

export function scheduleBackgroundCheck(): void {
  if (backgroundScheduled || !app.isPackaged) return
  backgroundScheduled = true
  setTimeout(() => {
    void checkForUpdates({ silent: true })
  }, 5000)
}
