import { GoogleGenAI } from '@google/genai'
import type {
  AiResult,
  ChatTurn,
  ConverseRequest,
  ConverseResponse,
  ScenarioBrief,
  SessionFeedback,
  WritingFeedback,
  WritingRequest
} from './types'

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
export const ALLOWED_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen']

// ---------- JSON schemas for structured output ----------

const str = (description: string) => ({ type: 'string', description })

const CONVERSE_SCHEMA = {
  type: 'object',
  properties: {
    transcript: str("Verbatim French transcription of the learner's latest answer, keeping their mistakes. Empty string if nothing intelligible."),
    reply: str('Your in-character reply, in French only.'),
    reply_en: str('Natural English translation of reply.'),
    correction: {
      type: 'object',
      description: 'The single most important error in the learner answer. Use empty strings if there was no real error.',
      properties: {
        original: str('The incorrect fragment exactly as the learner said it.'),
        corrected: str('The corrected French fragment.'),
        explanation: str('One short sentence in English explaining the rule.')
      },
      required: ['original', 'corrected', 'explanation']
    },
    pronunciation_tip: str('One concrete pronunciation tip in English if a clear issue was audible, else empty string.'),
    new_words: {
      type: 'array',
      description: '0 to 3 useful words or expressions worth saving.',
      items: {
        type: 'object',
        properties: {
          fr: str("French word or expression, with article for nouns (le/la/l'/un/une)."),
          en: str('English meaning.'),
          gender: { type: 'string', enum: ['m', 'f', ''], description: 'Noun gender, empty for non-nouns.' }
        },
        required: ['fr', 'en', 'gender']
      }
    },
    conversation_complete: { type: 'boolean', description: 'True when the scenario goal is achieved or the conversation should wrap up.' }
  },
  required: ['transcript', 'reply', 'reply_en', 'correction', 'pronunciation_tip', 'new_words', 'conversation_complete']
}

const CRITERIA_SCHEMA = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      name: str('Criterion name.'),
      score: { type: 'integer', description: 'Score from 0 to 5.' },
      comment: str('One short sentence of specific feedback in English.')
    },
    required: ['name', 'score', 'comment']
  }
}

const FEEDBACK_SCHEMA = {
  type: 'object',
  properties: {
    overall: { type: 'integer', description: 'Overall score from 0 to 100.' },
    cefr: { type: 'string', enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
    nclc: { type: 'integer', description: 'Estimated NCLC level from 1 to 12.' },
    criteria: CRITERIA_SCHEMA,
    strengths: { type: 'array', items: { type: 'string' }, description: '2-3 strengths, in English.' },
    improvements: { type: 'array', items: { type: 'string' }, description: '2-3 concrete things to improve, in English, quoting French examples.' },
    summary: str('Two-sentence encouraging but honest summary in English.')
  },
  required: ['overall', 'cefr', 'nclc', 'criteria', 'strengths', 'improvements', 'summary']
}

const WRITING_SCHEMA = {
  type: 'object',
  properties: {
    ...FEEDBACK_SCHEMA.properties,
    errors: {
      type: 'array',
      description: 'Up to 10 most important errors, in order of appearance.',
      items: {
        type: 'object',
        properties: {
          original: str('Exact incorrect fragment copied from the learner text.'),
          corrected: str('Corrected fragment.'),
          explanation: str('Short rule explanation in English.'),
          category: { type: 'string', enum: ['grammar', 'spelling', 'accents', 'vocabulary', 'conjugation', 'agreement', 'punctuation', 'style'] }
        },
        required: ['original', 'corrected', 'explanation', 'category']
      }
    },
    corrected_text: str('The full learner text rewritten correctly, keeping their ideas and level (lightly improved).')
  },
  required: [...FEEDBACK_SCHEMA.required, 'errors', 'corrected_text']
}

// ---------- helpers ----------

function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e)
  if (msg === 'NO_KEY') return 'Add your Gemini API key in Settings to use AI features.'
  if (/api key|API_KEY|401|403|permission/i.test(msg)) return 'Your Gemini API key was rejected. Check it in Settings.'
  if (/429|quota|rate/i.test(msg)) return 'AI limit reached for now. Wait a minute and try again.'
  if (/fetch failed|ENOTFOUND|network|ECONN/i.test(msg)) return 'No internet connection. Check your network and try again.'
  return `AI error: ${msg.slice(0, 200)}`
}

type InputBlock = { type: 'text'; text: string } | { type: 'audio'; data: string; mime_type: string }

async function safe<T>(fn: () => Promise<T>): Promise<AiResult<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (e) {
    console.error('[ai]', e)
    return { ok: false, error: friendlyError(e) }
  }
}

const formatHistory = (history: ChatTurn[]) =>
  history.length
    ? history.map((t) => `${t.role === 'tutor' ? 'YOU' : 'LEARNER'}: ${t.text}`).join('\n')
    : '(no messages yet)'

function levelGuide(level: string): string {
  switch (level) {
    case 'A1':
      return 'Use very short, simple sentences in the present tense and the most common words. Speak like to a beginner.'
    case 'A2':
      return 'Use simple everyday sentences, present and passé composé, common vocabulary.'
    case 'B1':
      return 'Speak naturally but clearly. Ask follow-up questions that make the learner justify and give details.'
    default:
      return "Speak like a real exam examiner at B2+: natural pace, idiomatic, and actively challenge the learner's opinions with counter-arguments."
  }
}

export interface AiDeps {
  getApiKey: () => string | null | Promise<string | null>
  getModel: () => string | Promise<string>
}

export function createAiClient(deps: AiDeps) {
  async function generateJson<T>(system: string, input: InputBlock[], schema: object): Promise<T> {
    const apiKey = await deps.getApiKey()
    if (!apiKey) throw new Error('NO_KEY')
    const model = await deps.getModel()
    const res = await new GoogleGenAI({ apiKey }).interactions.create({
      model,
      system_instruction: system,
      input,
      store: false,
      response_format: { type: 'text', mime_type: 'application/json', schema }
    })
    const text = (res as { output_text?: string | null }).output_text
    if (!text) throw new Error('Empty response from the model.')
    return JSON.parse(text) as T
  }

  function converse(req: ConverseRequest): Promise<AiResult<ConverseResponse>> {
    return safe(async () => {
      const { scenario, history } = req
      const system = `You are the AI partner inside "ParleFrench", a French speaking coach for learners preparing ${scenario.exam}.
You are running a spoken roleplay.

SCENARIO: ${scenario.title}
YOUR ROLE: ${scenario.persona}
LEARNER'S GOAL: ${scenario.goal}
EXTRA INSTRUCTIONS: ${scenario.instructions}
LEARNER LEVEL: ${scenario.level}. ${levelGuide(scenario.level)}

Rules:
- Stay fully in character. "reply" must be French only, 1 to 3 sentences, suitable to be read aloud.
- Use standard international French that is understood in Canada and France.
- "transcript": transcribe exactly what the learner said, without fixing their mistakes. If the audio is silent or unintelligible, leave it empty and politely ask them to repeat in "reply".
- "correction": be strict and honest. Never accept a wrong form. Report only the single most important real error (grammar, gender, conjugation, wrong word). If the answer was correct, use empty strings.
- "pronunciation_tip": only when listening to audio and a clear issue is audible (nasal vowels, silent final letters, liaison, French r, u vs ou, é vs è). Otherwise empty.
- Push the learner to speak more: ask open questions, never answer for them.
- Set "conversation_complete" to true when the goal is clearly achieved or after about 10 learner turns, and make your reply a natural closing line.`

      const input: InputBlock[] = []
      if (!history.length && !req.audioBase64 && !req.text) {
        input.push({ type: 'text', text: 'Start the roleplay now with your opening line in character. Leave transcript empty and correction empty.' })
      } else {
        input.push({ type: 'text', text: `Conversation so far:\n${formatHistory(history)}` })
        if (req.audioBase64) {
          input.push({ type: 'text', text: "The learner's latest spoken answer is in the attached audio. Transcribe it, then respond." })
          input.push({ type: 'audio', data: req.audioBase64, mime_type: 'audio/wav' })
        } else {
          input.push({ type: 'text', text: `The learner's latest typed answer: "${req.text ?? ''}". Use it verbatim as the transcript, then respond.` })
        }
      }
      const r = await generateJson<ConverseResponse & { correction: { original: string; corrected: string; explanation: string } }>(
        system,
        input,
        CONVERSE_SCHEMA
      )
      const c = r.correction
      return {
        ...r,
        transcript: req.text && !req.audioBase64 ? req.text : r.transcript,
        correction: c && c.original?.trim() && c.corrected?.trim() ? c : null,
        new_words: (r.new_words ?? []).slice(0, 3)
      }
    })
  }

  function sessionFeedback(scenario: ScenarioBrief, history: ChatTurn[]): Promise<AiResult<SessionFeedback>> {
    return safe(() =>
      generateJson<SessionFeedback>(
        `You are a certified ${scenario.exam} speaking examiner. Grade the learner's performance strictly against official CEFR and NCLC (Niveaux de compétence linguistique canadiens) descriptors. Do not inflate scores.`,
        [
          {
            type: 'text',
            text: `Scenario: ${scenario.title} (target level ${scenario.level}). Learner goal: ${scenario.goal}

Transcript (YOU = examiner/partner, LEARNER = candidate):
${formatHistory(history)}

Grade only the LEARNER lines. Use exactly these 5 criteria: "Task completion", "Interaction", "Vocabulary range", "Grammar accuracy", "Coherence & connectors". If the learner said very little, scores must be low.`
          }
        ],
        FEEDBACK_SCHEMA
      )
    )
  }

  function gradeWriting(req: WritingRequest): Promise<AiResult<WritingFeedback>> {
    return safe(() => {
      const words = req.text.trim().split(/\s+/).filter(Boolean).length
      return generateJson<WritingFeedback>(
        `You are a certified ${req.exam} written-expression examiner. Grade strictly against official CEFR and NCLC descriptors, as a real examiner would. Do not inflate scores.`,
        [
          {
            type: 'text',
            text: `Exam: ${req.exam} - target level ${req.level}
Task: ${req.task}
Required length: ${req.minWords}-${req.maxWords} words. Learner wrote ${words} words${
              words < req.minWords ? ' (TOO SHORT - penalise Task completion)' : ''
            }.

Learner text:
"""
${req.text}
"""

Use exactly these 5 criteria: "Task completion", "Organisation & connectors", "Vocabulary range", "Grammar & conjugation", "Spelling & accents".`
          }
        ],
        WRITING_SCHEMA
      )
    })
  }

  return { converse, sessionFeedback, gradeWriting }
}
