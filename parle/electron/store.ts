import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import type { PublicSettings } from '../shared/types'

import { DEFAULT_MODEL, ALLOWED_MODELS } from '../shared/ai'
export { DEFAULT_MODEL, ALLOWED_MODELS }

interface StoredSettings {
  apiKeyEncrypted?: string
  apiKeyPlain?: string
  model?: string
}

const dir = () => {
  const d = app.getPath('userData')
  if (!existsSync(d)) mkdirSync(d, { recursive: true })
  return d
}
const settingsPath = () => join(dir(), 'settings.json')
const dataPath = () => join(dir(), 'parle-data.json')

function readJson<T>(path: string, fallback: T): T {
  try {
    return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf-8')) as T) : fallback
  } catch {
    return fallback
  }
}

/** Atomic write so a crash mid-save never corrupts the learner's progress. */
function writeJson(path: string, value: unknown) {
  const tmp = `${path}.tmp`
  writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf-8')
  renameSync(tmp, path)
}

const readSettings = () => readJson<StoredSettings>(settingsPath(), {})

export function getApiKey(): string | null {
  const s = readSettings()
  if (s.apiKeyEncrypted && safeStorage.isEncryptionAvailable()) {
    try {
      return safeStorage.decryptString(Buffer.from(s.apiKeyEncrypted, 'base64'))
    } catch {
      /* fall through */
    }
  }
  if (s.apiKeyPlain) return s.apiKeyPlain
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || null
}

export function getModel(): string {
  const m = readSettings().model
  return m && ALLOWED_MODELS.includes(m) ? m : DEFAULT_MODEL
}

export function publicSettings(): PublicSettings {
  const s = readSettings()
  const saved = Boolean(s.apiKeyEncrypted || s.apiKeyPlain)
  const env = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)
  return {
    hasApiKey: saved || env,
    apiKeySource: saved ? 'saved' : env ? 'env' : 'none',
    model: getModel()
  }
}

export function saveApiKey(key: string) {
  const s = readSettings()
  const trimmed = key.trim()
  delete s.apiKeyEncrypted
  delete s.apiKeyPlain
  if (trimmed) {
    // Encrypted with the OS keychain when available.
    if (safeStorage.isEncryptionAvailable()) {
      s.apiKeyEncrypted = safeStorage.encryptString(trimmed).toString('base64')
    } else {
      s.apiKeyPlain = trimmed
    }
  }
  writeJson(settingsPath(), s)
}

export function setModel(model: string) {
  if (!ALLOWED_MODELS.includes(model)) return
  const s = readSettings()
  s.model = model
  writeJson(settingsPath(), s)
}

export const loadData = () => readJson<unknown>(dataPath(), null)
export const saveData = (data: unknown) => writeJson(dataPath(), data)
