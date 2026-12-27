import { createAiClient } from '../shared/ai'
import { getApiKey, getModel } from './store'

export const { converse, sessionFeedback, gradeWriting } = createAiClient({ getApiKey, getModel })
