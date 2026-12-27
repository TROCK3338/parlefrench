// Types shared between the Electron main process and the React UI.

export type ExamGoal =
  | 'TEF_CANADA'
  | 'TCF_CANADA'
  | 'DELF_A1'
  | 'DELF_A2'
  | 'DELF_B1'
  | 'DELF_B2'
  | 'GENERAL'

export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1'

export interface PublicSettings {
  hasApiKey: boolean
  apiKeySource: 'saved' | 'env' | 'none'
  model: string
}

export interface ScenarioBrief {
  title: string
  exam: string
  level: Level
  persona: string
  goal: string
  instructions: string
}

export interface ChatTurn {
  role: 'tutor' | 'learner'
  text: string
}

export interface ConverseRequest {
  scenario: ScenarioBrief
  history: ChatTurn[]
  /** Base64 WAV of the learner's spoken answer. */
  audioBase64?: string
  /** Typed answer (used instead of audio). */
  text?: string
}

export interface Correction {
  original: string
  corrected: string
  explanation: string
}

export interface NewWord {
  fr: string
  en: string
  gender: 'm' | 'f' | ''
}

export interface ConverseResponse {
  transcript: string
  reply: string
  reply_en: string
  correction: Correction | null
  pronunciation_tip: string
  new_words: NewWord[]
  conversation_complete: boolean
}

export interface CriterionScore {
  name: string
  score: number
  comment: string
}

export interface SessionFeedback {
  overall: number
  cefr: string
  nclc: number
  criteria: CriterionScore[]
  strengths: string[]
  improvements: string[]
  summary: string
}

export interface WritingRequest {
  exam: string
  level: Level
  task: string
  minWords: number
  maxWords: number
  text: string
}

export interface WritingError {
  original: string
  corrected: string
  explanation: string
  category: string
}

export interface WritingFeedback {
  overall: number
  cefr: string
  nclc: number
  criteria: CriterionScore[]
  errors: WritingError[]
  corrected_text: string
  strengths: string[]
  improvements: string[]
  summary: string
}

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string }

export const APP_VERSION = '1.0.0'
export const GITHUB_OWNER = 'TROCK3338'
export const GITHUB_REPO = 'parlefrench'
export const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`
export const GITHUB_LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'unsupported'
  | 'error'

export interface UpdateState {
  status: UpdateStatus
  currentVersion: string
  latestVersion?: string
  releaseNotes?: string
  releaseUrl?: string
  percent?: number
  error?: string
}

export interface ParleApi {
  getSettings(): Promise<PublicSettings>
  saveApiKey(key: string): Promise<PublicSettings>
  clearApiKey(): Promise<PublicSettings>
  setModel(model: string): Promise<PublicSettings>
  loadData(): Promise<unknown>
  saveData(data: unknown): Promise<void>
  converse(req: ConverseRequest): Promise<AiResult<ConverseResponse>>
  sessionFeedback(scenario: ScenarioBrief, history: ChatTurn[]): Promise<AiResult<SessionFeedback>>
  gradeWriting(req: WritingRequest): Promise<AiResult<WritingFeedback>>
  openExternal(url: string): Promise<void>
  getUpdateState(): Promise<UpdateState>
  checkForUpdates(): Promise<UpdateState>
  downloadUpdate(): Promise<UpdateState>
  installUpdate(): Promise<void>
  onUpdateState(cb: (state: UpdateState) => void): () => void
}
