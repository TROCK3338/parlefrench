import type { ExamGoal, Level } from '../../shared/types'

export const EXAM_OPTIONS: { id: ExamGoal; label: string; sub: string; flag: string }[] = [
  { id: 'TEF_CANADA', label: 'TEF Canada', sub: 'Express Entry, PR & citizenship', flag: '🇨🇦' },
  { id: 'TCF_CANADA', label: 'TCF Canada', sub: 'Express Entry, PR & citizenship', flag: '🇨🇦' },
  { id: 'DELF_A1', label: 'DELF A1', sub: 'Beginner diploma', flag: '🇫🇷' },
  { id: 'DELF_A2', label: 'DELF A2', sub: 'Elementary diploma', flag: '🇫🇷' },
  { id: 'DELF_B1', label: 'DELF B1', sub: 'Intermediate diploma', flag: '🇫🇷' },
  { id: 'DELF_B2', label: 'DELF B2', sub: 'Upper-intermediate diploma', flag: '🇫🇷' },
  { id: 'GENERAL', label: 'Just speaking', sub: 'Everyday conversation', flag: '💬' }
]

export const LEVEL_OPTIONS: { id: Level; label: string; sub: string }[] = [
  { id: 'A1', label: 'A1 · Beginner', sub: 'I know a few words' },
  { id: 'A2', label: 'A2 · Elementary', sub: 'Simple everyday sentences' },
  { id: 'B1', label: 'B1 · Intermediate', sub: 'I can hold a conversation' },
  { id: 'B2', label: 'B2 · Upper-intermediate', sub: 'I can argue and debate' },
  { id: 'C1', label: 'C1 · Advanced', sub: 'Fluent, polishing details' }
]

export const examLabel = (g: ExamGoal) => EXAM_OPTIONS.find((e) => e.id === g)?.label ?? 'French'

/** NCLC (Canadian benchmark) target is only relevant for TEF/TCF Canada. */
export const isCanadianExam = (g: ExamGoal) => g === 'TEF_CANADA' || g === 'TCF_CANADA'
