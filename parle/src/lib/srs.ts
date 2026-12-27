// Simplified SM-2 spaced repetition, tuned for short daily sessions.

import type { VocabCard } from './store'

export type Grade = 'again' | 'hard' | 'good' | 'easy'

const DAY = 24 * 60 * 60 * 1000
const MIN = 60 * 1000

export function schedule(card: VocabCard, grade: Grade, now = Date.now()): VocabCard {
  let { interval, ease, reps, lapses } = card
  switch (grade) {
    case 'again':
      lapses += 1
      reps = 0
      ease = Math.max(1.3, ease - 0.2)
      return { ...card, interval: 0, ease, reps, lapses, due: now + 10 * MIN, lastReviewed: now }
    case 'hard':
      interval = Math.max(1, Math.round(interval * 1.2))
      ease = Math.max(1.3, ease - 0.15)
      break
    case 'good':
      interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(interval * ease)
      break
    case 'easy':
      interval = reps === 0 ? 4 : Math.round(Math.max(1, interval) * ease * 1.3)
      ease += 0.15
      break
  }
  return { ...card, interval, ease, reps: reps + 1, lapses, due: now + interval * DAY, lastReviewed: now }
}

export function previewLabel(card: VocabCard, grade: Grade): string {
  const next = schedule(card, grade, 0)
  if (next.interval === 0) return '10 min'
  if (next.interval === 1) return '1 day'
  if (next.interval < 30) return `${next.interval} days`
  return `${Math.round(next.interval / 30)} mo`
}

export const isNew = (c: VocabCard) => !c.lastReviewed
export const isMastered = (c: VocabCard) => c.interval >= 21

/** Due cards first (oldest first), then up to `newLimit` unseen cards. */
export function buildQueue(cards: VocabCard[], newLimit: number, now = Date.now(), deck?: string) {
  const pool = deck ? cards.filter((c) => c.deck === deck) : cards
  const due = pool.filter((c) => !isNew(c) && c.due <= now).sort((a, b) => a.due - b.due)
  const fresh = pool.filter(isNew).slice(0, newLimit)
  return [...due, ...fresh]
}
