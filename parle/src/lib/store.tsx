import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ChatTurn, Correction, ExamGoal, Level, SessionFeedback, WritingFeedback } from '../../shared/types'
import { STARTER_CARDS } from '../content/vocab'

export interface Profile {
  name: string
  exam: ExamGoal
  level: Level
  targetNclc: number
  dailyGoal: number
  createdAt: number
}

export interface VocabCard {
  id: string
  fr: string
  en: string
  gender: 'm' | 'f' | ''
  deck: string
  example?: string
  source: 'starter' | 'speaking' | 'writing' | 'manual'
  due: number
  interval: number
  ease: number
  reps: number
  lapses: number
  lastReviewed?: number
}

export interface SpeakingSession {
  id: string
  scenarioId: string
  title: string
  date: number
  seconds: number
  turns: ChatTurn[]
  corrections: Correction[]
  feedback?: SessionFeedback
}

export interface WritingAttempt {
  id: string
  promptId: string
  title: string
  date: number
  text: string
  words: number
  feedback: WritingFeedback
}

export interface Prefs {
  voiceURI?: string
  rate: number
  autoSpeak: boolean
  showTranslation: boolean
}

export interface AppData {
  version: 1
  profile: Profile | null
  cards: VocabCard[]
  sessions: SpeakingSession[]
  writings: WritingAttempt[]
  activity: Record<string, { minutes: number; xp: number }>
  prefs: Prefs
}

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

export function newCard(partial: Pick<VocabCard, 'fr' | 'en' | 'gender' | 'deck'> & Partial<VocabCard>): VocabCard {
  return { id: uid(), source: 'manual', due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0, ...partial }
}

function freshData(): AppData {
  return {
    version: 1,
    profile: null,
    cards: STARTER_CARDS.map((c) => newCard({ ...c, source: 'starter' })),
    sessions: [],
    writings: [],
    activity: {},
    prefs: { rate: 0.95, autoSpeak: true, showTranslation: false }
  }
}

export function streakOf(activity: AppData['activity']): number {
  let streak = 0
  const d = new Date()
  // Today counts if practiced; otherwise the streak is still alive from yesterday.
  if (!activity[todayKey(d)]) d.setDate(d.getDate() - 1)
  while (activity[todayKey(d)]) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}

interface Ctx {
  data: AppData
  ready: boolean
  update: (fn: (d: AppData) => AppData) => void
  logActivity: (minutes: number, xp: number) => void
  addWords: (words: { fr: string; en: string; gender: 'm' | 'f' | '' }[], source: VocabCard['source']) => number
  reset: () => void
}

const DataContext = createContext<Ctx | null>(null)

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(freshData)
  const [ready, setReady] = useState(false)
  const saveTimer = useRef<number | null>(null)
  const dataRef = useRef(data)
  dataRef.current = data

  useEffect(() => {
    window.parle.loadData().then((raw) => {
      const loaded = raw as Partial<AppData> | null
      if (loaded && loaded.version === 1) {
        const base = freshData()
        setData({ ...base, ...loaded, prefs: { ...base.prefs, ...loaded.prefs } } as AppData)
      }
      setReady(true)
    })
  }, [])

  // Debounced persistence.
  useEffect(() => {
    if (!ready) return
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => window.parle.saveData(data), 400)
  }, [data, ready])

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), [])

  const logActivity = useCallback((minutes: number, xp: number) => {
    setData((d) => {
      const k = todayKey()
      const cur = d.activity[k] ?? { minutes: 0, xp: 0 }
      return { ...d, activity: { ...d.activity, [k]: { minutes: cur.minutes + minutes, xp: cur.xp + xp } } }
    })
  }, [])

  const addWords = useCallback<Ctx['addWords']>((words, source) => {
    const existing = new Set(dataRef.current.cards.map((c) => c.fr.toLowerCase().trim()))
    const fresh = words
      .filter((w) => w.fr?.trim() && !existing.has(w.fr.toLowerCase().trim()))
      .map((w) => {
        existing.add(w.fr.toLowerCase().trim())
        return newCard({ fr: w.fr.trim(), en: (w.en ?? '').trim(), gender: w.gender ?? '', deck: 'Mes mots', source })
      })
    if (fresh.length) {
      setData((d) => {
        const have = new Set(d.cards.map((c) => c.fr.toLowerCase().trim()))
        const add = fresh.filter((c) => !have.has(c.fr.toLowerCase()))
        return add.length ? { ...d, cards: [...add, ...d.cards] } : d
      })
    }
    return fresh.length
  }, [])

  const reset = useCallback(() => setData(freshData()), [])

  return (
    <DataContext.Provider value={{ data, ready, update, logActivity, addWords, reset }}>{children}</DataContext.Provider>
  )
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData outside provider')
  return ctx
}
