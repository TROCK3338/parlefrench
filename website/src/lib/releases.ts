export type DetectedOS = 'mac' | 'win' | 'linux' | 'ios' | 'android' | 'unknown'

export interface GitHubAsset {
  name: string
  browser_download_url: string
  size: number
}

export interface ReleaseAssetInfo {
  url: string
  filename: string | null
  sizeLabel: string | null
  direct: boolean
}

export interface ReleaseData {
  version: string
  tagName: string
  publishedAt: string | null
  htmlUrl: string
  notes: string[]
  isLive: boolean
  assets: {
    mac: ReleaseAssetInfo
    win: ReleaseAssetInfo
    linux: ReleaseAssetInfo
  }
}

export const GITHUB_REPO = 'TROCK3338/parlefrench'
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`
export const GITHUB_RELEASES_URL = `${GITHUB_REPO_URL}/releases/latest`
export const GITHUB_API_LATEST = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`
export const FALLBACK_VERSION = 'v1.0.0'

export function detectOS(): DetectedOS {
  if (typeof navigator === 'undefined') return 'unknown'
  const ua = navigator.userAgent || ''
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || ''
  const combined = `${ua} ${platform}`.toLowerCase()

  if (/iphone|ipad|ipod/.test(combined)) return 'ios'
  if (/android/.test(combined)) return 'android'
  if (/mac|darwin/.test(combined)) return 'mac'
  if (/win/.test(combined)) return 'win'
  if (/linux|x11/.test(combined)) return 'linux'
  return 'unknown'
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return ''
  const mb = bytes / (1024 * 1024)
  return `${mb.toFixed(1)} MB`
}

export function formatReleaseDate(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

function parseReleaseNotes(body: string | null | undefined): string[] {
  if (!body) return DEFAULT_RELEASE_NOTES
  const lines = body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#') && !line.startsWith('---'))
    .map((line) => line.replace(/^[-*•]\s*/, '').replace(/\*\*/g, '').trim())
    .filter((line) => line.length > 4)
    .slice(0, 5)
  return lines.length > 0 ? lines : DEFAULT_RELEASE_NOTES
}

const DEFAULT_RELEASE_NOTES = [
  'Live AI Speaking Coach for TEF Canada Section A/B, TCF Canada Tâches 1–3, and DELF B1/B2.',
  'Spaced-Repetition Vocab Coach with masculine/feminine color-coding and pronunciation.',
  'Exam Writing Studio with one-click French accent bar and NCLC / CEFR rubric grading.',
  'Progress & NCLC 7 Tracker with built-in in-app auto-updates via GitHub Releases.'
]

export const FALLBACK_RELEASE: ReleaseData = {
  version: FALLBACK_VERSION,
  tagName: FALLBACK_VERSION,
  publishedAt: null,
  htmlUrl: GITHUB_RELEASES_URL,
  notes: DEFAULT_RELEASE_NOTES,
  isLive: false,
  assets: {
    mac: {
      url: GITHUB_RELEASES_URL,
      filename: null,
      sizeLabel: null,
      direct: false
    },
    win: {
      url: GITHUB_RELEASES_URL,
      filename: null,
      sizeLabel: null,
      direct: false
    },
    linux: {
      url: GITHUB_RELEASES_URL,
      filename: null,
      sizeLabel: null,
      direct: false
    }
  }
}

function pickAsset(assets: GitHubAsset[], matcher: (name: string) => boolean, fallbackUrl: string): ReleaseAssetInfo {
  const found = assets.find((a) => matcher(a.name.toLowerCase()))
  if (!found) {
    return {
      url: fallbackUrl,
      filename: null,
      sizeLabel: null,
      direct: false
    }
  }
  return {
    url: found.browser_download_url,
    filename: found.name,
    sizeLabel: formatBytes(found.size),
    direct: true
  }
}

export async function fetchLatestRelease(signal?: AbortSignal): Promise<ReleaseData> {
  try {
    const res = await fetch(GITHUB_API_LATEST, {
      signal,
      headers: {
        Accept: 'application/vnd.github+json'
      }
    })
    if (!res.ok) return FALLBACK_RELEASE

    const data = (await res.json()) as {
      tag_name?: string
      html_url?: string
      published_at?: string
      body?: string
      assets?: GitHubAsset[]
    }

    const tagName = data.tag_name?.trim() || FALLBACK_VERSION
    const version = tagName.startsWith('v') ? tagName : `v${tagName}`
    const htmlUrl = data.html_url || GITHUB_RELEASES_URL
    const rawAssets = Array.isArray(data.assets) ? data.assets : []

    const macDmg =
      rawAssets.find((a) => a.name.toLowerCase().endsWith('.dmg') && a.name.toLowerCase().includes('arm64')) ||
      rawAssets.find((a) => a.name.toLowerCase().endsWith('.dmg'))

    return {
      version,
      tagName,
      publishedAt: data.published_at ?? null,
      htmlUrl,
      notes: parseReleaseNotes(data.body),
      isLive: true,
      assets: {
        mac: macDmg
          ? {
              url: macDmg.browser_download_url,
              filename: macDmg.name,
              sizeLabel: formatBytes(macDmg.size),
              direct: true
            }
          : { url: htmlUrl, filename: null, sizeLabel: null, direct: false },
        win: pickAsset(rawAssets, (n) => n.endsWith('.exe'), htmlUrl),
        linux: pickAsset(rawAssets, (n) => n.endsWith('.appimage'), htmlUrl)
      }
    }
  } catch {
    return FALLBACK_RELEASE
  }
}
