import type { ExamGoal, Level } from '../../shared/types'

export interface WritingPrompt {
  id: string
  exam: 'TEF Canada' | 'TCF Canada' | 'DELF'
  label: string
  level: Level
  title: string
  task: string
  taskEn: string
  minWords: number
  maxWords: number
  minutes: number
  tips: string[]
}

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'tef-a-fait-divers',
    exam: 'TEF Canada',
    label: 'Section A',
    level: 'B1',
    title: 'Terminer un fait divers',
    task:
      'Lisez le début de cet article et rédigez la suite (au moins 80 mots).\n\n« Hier matin, à Laval, les passagers de l\'autobus 55 ont vécu une aventure inattendue. Alors que le véhicule s\'arrêtait à un feu rouge, le chauffeur a remarqué… »',
    taskEn: 'Read the start of this news story and write the rest (at least 80 words). Use past tenses (passé composé / imparfait).',
    minWords: 80,
    maxWords: 120,
    minutes: 25,
    tips: ['Use passé composé for events and imparfait for descriptions.', 'Add who, what, where, when and how it ended.', 'Stay neutral like a journalist.']
  },
  {
    id: 'tef-b-opinion',
    exam: 'TEF Canada',
    label: 'Section B',
    level: 'B2',
    title: 'Donner son point de vue',
    task:
      'Vous avez lu cette affirmation dans un journal : « Il faudrait interdire les téléphones portables dans toutes les écoles. » Écrivez une lettre au journal pour donner votre opinion. Développez au moins trois arguments (au moins 200 mots).',
    taskEn: '"Mobile phones should be banned in all schools." Write a letter to the newspaper giving your opinion with at least three arguments (200+ words).',
    minWords: 200,
    maxWords: 300,
    minutes: 35,
    tips: ['Start with "Madame, Monsieur,".', 'Intro with your position, 3 paragraphs with arguments + examples, conclusion.', 'Use connectors: d\'abord, ensuite, de plus, cependant, en conclusion.']
  },
  {
    id: 'tcf-t1-message',
    exam: 'TCF Canada',
    label: 'Tâche 1',
    level: 'A2',
    title: 'Message à un ami',
    task: 'Vous venez de vous installer dans une nouvelle ville au Canada. Écrivez un message à un(e) ami(e) pour lui décrire votre logement et votre quartier, et l\'inviter à venir vous voir (60 à 120 mots).',
    taskEn: 'You just moved to a new Canadian city. Write a message to a friend describing your home and neighbourhood, and invite them to visit (60-120 words).',
    minWords: 60,
    maxWords: 120,
    minutes: 10,
    tips: ['Informal tone (tu).', 'Describe, then invite with a date.', 'Close with "À bientôt !" or "Bisous,".']
  },
  {
    id: 'tcf-t2-blog',
    exam: 'TCF Canada',
    label: 'Tâche 2',
    level: 'B1',
    title: 'Article de blog : une expérience',
    task: 'Sur un blog de voyageurs, vous racontez une activité que vous avez faite pour la première fois au Canada (sport d\'hiver, festival, randonnée…). Racontez et donnez vos impressions (120 à 150 mots).',
    taskEn: 'On a travel blog, describe an activity you did for the first time in Canada and give your impressions (120-150 words).',
    minWords: 120,
    maxWords: 150,
    minutes: 20,
    tips: ['Tell the story in the past.', 'Express feelings: j\'ai adoré, j\'ai été surpris(e) par…', 'Recommend it to readers.']
  },
  {
    id: 'tcf-t3-compare',
    exam: 'TCF Canada',
    label: 'Tâche 3',
    level: 'B2',
    title: 'Comparer deux opinions',
    task:
      'Thème : vivre en ville ou à la campagne ?\nDocument 1 : « La ville offre plus d\'emplois, de services et de culture. »\nDocument 2 : « La campagne permet une vie plus calme, moins chère et plus saine. »\nPrésentez les deux points de vue puis donnez votre opinion argumentée (120 à 180 mots).',
    taskEn: 'Theme: city or countryside? Summarise both viewpoints, then give your argued opinion (120-180 words).',
    minWords: 120,
    maxWords: 180,
    minutes: 30,
    tips: ['Part 1: summarise both documents neutrally (40-60 words).', 'Part 2: your opinion with 2 arguments (80-120 words).', 'Do not copy sentences from the documents.']
  },
  {
    id: 'delf-a2-invitation',
    exam: 'DELF',
    label: 'DELF A2',
    level: 'A2',
    title: 'Répondre à une invitation',
    task: 'Votre collègue Sophie vous invite à son anniversaire samedi soir. Vous ne pouvez pas venir. Répondez-lui : remerciez-la, expliquez pourquoi vous ne pouvez pas venir et proposez une autre sortie (60 à 80 mots).',
    taskEn: 'Your colleague invites you to her birthday. Decline politely, explain why and suggest another outing (60-80 words).',
    minWords: 60,
    maxWords: 80,
    minutes: 15,
    tips: ['Thank, apologise, explain, propose.', 'Use conditionnel: je voudrais, ça me ferait plaisir.']
  },
  {
    id: 'delf-b1-essai',
    exam: 'DELF',
    label: 'DELF B1',
    level: 'B1',
    title: 'Essai sur un forum',
    task: 'Sur un forum, on demande : « Faut-il apprendre une langue étrangère dès l\'école primaire ? » Vous donnez votre opinion avec des exemples tirés de votre expérience (160 à 180 mots).',
    taskEn: '"Should children learn a foreign language from primary school?" Give your opinion with examples from your experience (160-180 words).',
    minWords: 160,
    maxWords: 180,
    minutes: 45,
    tips: ['Clear opinion in the first lines.', 'Personal examples make it B1.', 'Conclude by summarising your view.']
  },
  {
    id: 'delf-b2-lettre',
    exam: 'DELF',
    label: 'DELF B2',
    level: 'B2',
    title: 'Lettre formelle argumentée',
    task: 'Votre ville veut supprimer la bibliothèque de quartier pour construire un stationnement. Vous écrivez au maire pour vous opposer à ce projet en présentant des arguments précis (250 mots minimum).',
    taskEn: 'Your city plans to replace the local library with a parking lot. Write to the mayor opposing the project with precise arguments (250+ words).',
    minWords: 250,
    maxWords: 320,
    minutes: 60,
    tips: ['Formal letter structure: objet, formule d\'appel, formule de politesse.', 'Concede then refute: certes… néanmoins…', 'Propose an alternative solution.']
  }
]

export const EXAM_FOR_GOAL: Record<ExamGoal, WritingPrompt['exam'] | null> = {
  TEF_CANADA: 'TEF Canada',
  TCF_CANADA: 'TCF Canada',
  DELF_A1: 'DELF',
  DELF_A2: 'DELF',
  DELF_B1: 'DELF',
  DELF_B2: 'DELF',
  GENERAL: null
}
