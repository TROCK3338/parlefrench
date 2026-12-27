import type { ExamGoal, Level, ScenarioBrief } from '../../shared/types'

export type ScenarioCategory = 'everyday' | 'tef' | 'tcf' | 'delf'

export interface Scenario {
  id: string
  icon: string
  title: string
  subtitle: string
  category: ScenarioCategory
  examLabel: string
  level: Level
  /** Task card shown to the learner, as in the real exam. */
  taskCard: string
  taskCardEn: string
  /** Suggested exam timer in seconds (0 = untimed). */
  timeLimit: number
  phrases: string[]
  persona: string
  goal: string
  instructions: string
}

export const CATEGORY_LABEL: Record<ScenarioCategory, string> = {
  everyday: 'Everyday life in Canada',
  tef: 'TEF Canada - Expression orale',
  tcf: 'TCF Canada - Expression orale',
  delf: 'DELF - Production orale'
}

export const SCENARIOS: Scenario[] = [
  // ---------- Everyday ----------
  {
    id: 'cafe',
    icon: '☕',
    title: 'Commander au café',
    subtitle: 'Order a drink and a snack',
    category: 'everyday',
    examLabel: 'All levels',
    level: 'A1',
    taskCard: 'Vous êtes dans un café à Montréal. Commandez une boisson et quelque chose à manger, puis demandez l\'addition.',
    taskCardEn: 'You are in a café in Montreal. Order a drink and something to eat, then ask for the bill.',
    timeLimit: 0,
    phrases: ['Je voudrais…', 'Est-ce que vous avez… ?', 'C\'est combien ?', 'L\'addition, s\'il vous plaît.'],
    persona: 'A friendly barista in a café in Montreal.',
    goal: 'Order a drink and food, ask a question about the menu, and pay.',
    instructions: 'Offer choices (size, hot/cold, sur place ou pour emporter). Give a price at the end.'
  },
  {
    id: 'introduce',
    icon: '👋',
    title: 'Se présenter',
    subtitle: 'Talk about yourself, family, work, hobbies',
    category: 'everyday',
    examLabel: 'TCF Tâche 1 · DELF entretien',
    level: 'A2',
    taskCard: 'Présentez-vous : votre nom, votre pays, votre famille, votre travail ou vos études, vos loisirs et vos projets au Canada.',
    taskCardEn: 'Introduce yourself: name, country, family, work or studies, hobbies, and your plans in Canada.',
    timeLimit: 120,
    phrases: ['Je m\'appelle…', 'Je viens de…', 'Je travaille comme…', 'Dans mon temps libre, j\'aime…', 'J\'aimerais m\'installer à…'],
    persona: 'A polite TCF Canada examiner conducting the "entretien dirigé" (guided interview).',
    goal: 'Present themselves in detail and answer personal follow-up questions.',
    instructions: 'Ask one personal question at a time (family, job, hobbies, why Canada, future plans). Keep it warm and formal (vouvoiement).'
  },
  {
    id: 'apartment',
    icon: '🏠',
    title: 'Visiter un appartement',
    subtitle: 'Ask a landlord about a flat in Montreal',
    category: 'everyday',
    examLabel: 'A2 - B1',
    level: 'A2',
    taskCard: 'Vous cherchez un appartement à Montréal. Vous parlez au propriétaire. Posez des questions sur le loyer, les charges, le quartier et la date de disponibilité.',
    taskCardEn: 'You are looking for an apartment in Montreal. Ask the landlord about rent, utilities, the neighbourhood and availability.',
    timeLimit: 0,
    phrases: ['Le loyer est de combien par mois ?', 'Est-ce que le chauffage est inclus ?', 'Le quartier est-il calme ?', 'Quand est-ce que je peux emménager ?'],
    persona: 'A landlord in Montreal renting a 4 ½ apartment near a metro station.',
    goal: 'Get information on rent, heating, neighbourhood, transport, lease length, and arrange a visit.',
    instructions: 'Invent realistic details (1450 $ par mois, bail d\'un an, chauffage inclus, etc.). Only give information when asked.'
  },
  {
    id: 'doctor',
    icon: '🩺',
    title: 'Chez le médecin',
    subtitle: 'Explain symptoms at a walk-in clinic',
    category: 'everyday',
    examLabel: 'A2',
    level: 'A2',
    taskCard: 'Vous êtes dans une clinique sans rendez-vous. Expliquez au médecin vos symptômes depuis trois jours.',
    taskCardEn: 'You are at a walk-in clinic. Explain your symptoms of the last three days to the doctor.',
    timeLimit: 0,
    phrases: ['J\'ai mal à la tête / à la gorge.', 'Depuis trois jours…', 'J\'ai de la fièvre.', 'Est-ce que je dois prendre des médicaments ?'],
    persona: 'A calm family doctor at a walk-in clinic (clinique sans rendez-vous) in Quebec.',
    goal: 'Describe symptoms, answer the doctor\'s questions and understand the advice.',
    instructions: 'Ask about symptoms, duration, allergies, medication. Give simple advice at the end.'
  },
  {
    id: 'job-interview',
    icon: '💼',
    title: 'Entretien d\'embauche',
    subtitle: 'A job interview at a Canadian company',
    category: 'everyday',
    examLabel: 'B1 - B2',
    level: 'B1',
    taskCard: 'Vous passez un entretien pour un poste dans une entreprise canadienne. Présentez votre parcours, vos compétences et vos motivations.',
    taskCardEn: 'You are interviewing for a job at a Canadian company. Present your background, skills and motivation.',
    timeLimit: 0,
    phrases: ['J\'ai X ans d\'expérience dans…', 'Mon point fort, c\'est…', 'Je suis motivé(e) par…', 'Pourriez-vous me parler de… ?'],
    persona: 'A hiring manager at a mid-size company in Ottawa interviewing for a role in the learner\'s field.',
    goal: 'Present experience, strengths, a weakness, motivation, and ask a question about the role.',
    instructions: 'Ask classic interview questions one by one, including "Quel est votre plus grand défaut ?" and a situational question.'
  },

  // ---------- TEF Canada ----------
  {
    id: 'tef-a-cours',
    icon: '📞',
    title: 'Section A : Cours du soir',
    subtitle: 'Call to get information about an ad',
    category: 'tef',
    examLabel: 'TEF Canada · Section A',
    level: 'B1',
    taskCard:
      'ANNONCE - « Centre communautaire Saint-Laurent : cours de cuisine du monde, le soir. Places limitées. Informations : 514 555-0199 »\n\nVous téléphonez pour obtenir des informations. Posez une dizaine de questions.',
    taskCardEn: 'Ad: evening world-cuisine classes at a community centre. You call for information. Ask about ten questions.',
    timeLimit: 300,
    phrases: ['Bonjour, je vous appelle au sujet de votre annonce…', 'J\'aimerais savoir si…', 'Pourriez-vous me dire… ?', 'Est-ce qu\'il faut… ?', 'Quels sont les horaires ?'],
    persona: 'A receptionist at the Saint-Laurent community centre answering a phone call about the evening world-cuisine classes.',
    goal: 'Ask around 10 varied, well-formed questions (price, schedule, duration, level, materials, registration, location, group size, payment, refunds).',
    instructions:
      'This simulates TEF Canada Expression orale Section A. Answer briefly and ONLY what is asked, so the candidate must keep asking questions. Never volunteer extra information. Use formal register.'
  },
  {
    id: 'tef-a-logement',
    icon: '🔑',
    title: 'Section A : Colocation',
    subtitle: 'Call about a room for rent',
    category: 'tef',
    examLabel: 'TEF Canada · Section A',
    level: 'B1',
    taskCard:
      'ANNONCE - « Chambre à louer dans grande maison partagée, quartier Rosemont. Idéal pour étudiant ou jeune professionnel. Contactez Julie. »\n\nVous téléphonez pour obtenir des informations. Posez une dizaine de questions.',
    taskCardEn: 'Ad: room for rent in a shared house in Rosemont. You call for information. Ask about ten questions.',
    timeLimit: 300,
    phrases: ['Je vous appelle concernant la chambre…', 'Combien coûte… ?', 'Est-ce que … est compris ?', 'Combien de personnes habitent… ?', 'Serait-il possible de visiter… ?'],
    persona: 'Julie, who rents out a room in her shared house in Rosemont, Montreal.',
    goal: 'Ask about 10 questions: price, utilities, roommates, rules, furniture, transport, deposit, availability, visit.',
    instructions:
      'This simulates TEF Canada Expression orale Section A. Answer briefly and only what is asked. Never volunteer information. Informal-friendly but polite.'
  },
  {
    id: 'tef-b-jardin',
    icon: '🌱',
    title: 'Section B : Jardin communautaire',
    subtitle: 'Convince a sceptical friend',
    category: 'tef',
    examLabel: 'TEF Canada · Section B',
    level: 'B2',
    taskCard:
      'ANNONCE - « Rejoignez le jardin communautaire de votre quartier ! Cultivez vos légumes, rencontrez vos voisins. Inscription : 40 $ par saison. »\n\nVous avez lu cette annonce et vous voulez convaincre un(e) ami(e) de s\'inscrire avec vous. Présentez l\'offre et répondez à ses objections.',
    taskCardEn: 'Ad: join the neighbourhood community garden ($40/season). Convince a friend to sign up with you and answer their objections.',
    timeLimit: 600,
    phrases: ['Tu sais, j\'ai vu une annonce super intéressante…', 'Je comprends, mais…', 'Au contraire,…', 'D\'ailleurs,…', 'Imagine un peu…', 'Je t\'assure que…'],
    persona: 'The learner\'s friend, who is busy, a bit lazy and sceptical about the community garden.',
    goal: 'Present the offer and persuade the friend with solid arguments, countering each objection.',
    instructions:
      'This simulates TEF Canada Expression orale Section B. Raise realistic objections one at a time (no time, too expensive, I don\'t know gardening, the weather, I can buy vegetables...). Only start to be convinced after several strong arguments. Use tutoiement.'
  },
  {
    id: 'tef-b-velo',
    icon: '🚲',
    title: 'Section B : Abonnement BIXI',
    subtitle: 'Persuade a friend to bike to work',
    category: 'tef',
    examLabel: 'TEF Canada · Section B',
    level: 'B2',
    taskCard:
      'ANNONCE - « BIXI : abonnement annuel à prix réduit, vélos en libre-service dans toute la ville, d\'avril à novembre. »\n\nVous voulez convaincre un(e) ami(e) qui prend toujours sa voiture de s\'abonner. Présentez l\'offre et répondez à ses objections.',
    taskCardEn: 'Ad: discounted annual BIXI bike-share pass. Convince a friend who always drives to subscribe.',
    timeLimit: 600,
    phrases: ['Ça te permettrait de…', 'Pense à ta santé…', 'Sans compter que…', 'Certes,… mais…', 'En plus, c\'est écologique.'],
    persona: 'The learner\'s friend who drives everywhere and thinks cycling is dangerous and impractical.',
    goal: 'Present the BIXI offer and convince the friend, countering objections with arguments and examples.',
    instructions:
      'Simulates TEF Section B. Object one point at a time (danger, weather, sweat at work, distance, price, winter). Be hard to convince. Use tutoiement.'
  },

  // ---------- TCF Canada ----------
  {
    id: 'tcf-t2-gym',
    icon: '🏋️',
    title: 'Tâche 2 : Salle de sport',
    subtitle: 'Get information as a new member',
    category: 'tcf',
    examLabel: 'TCF Canada · Tâche 2',
    level: 'B1',
    taskCard: 'Vous voulez vous inscrire dans une salle de sport près de chez vous. Vous posez des questions à l\'employé(e) pour choisir la meilleure formule.',
    taskCardEn: 'You want to join a gym near you. Ask the employee questions to choose the best membership.',
    timeLimit: 210,
    phrases: ['Quelles formules proposez-vous ?', 'Est-ce qu\'il y a des cours collectifs ?', 'Quels sont les horaires d\'ouverture ?', 'Y a-t-il un engagement minimum ?'],
    persona: 'An employee at the front desk of a gym, played by the TCF examiner.',
    goal: 'Ask relevant questions (memberships, prices, hours, classes, coaching, commitment, trial) and decide.',
    instructions: 'Simulates TCF Canada Tâche 2 (interaction). Answer naturally, a bit briefly, and occasionally ask the candidate a question back.'
  },
  {
    id: 'tcf-t3-teletravail',
    icon: '💻',
    title: 'Tâche 3 : Le télétravail',
    subtitle: 'Express and defend your opinion',
    category: 'tcf',
    examLabel: 'TCF Canada · Tâche 3',
    level: 'B2',
    taskCard: '« Le télétravail devrait devenir la norme pour tous les emplois de bureau. » Qu\'en pensez-vous ? Donnez votre opinion et justifiez-la avec des exemples.',
    taskCardEn: '"Remote work should become the norm for all office jobs." What do you think? Give and justify your opinion with examples.',
    timeLimit: 270,
    phrases: ['À mon avis,…', 'D\'une part… d\'autre part…', 'Prenons l\'exemple de…', 'Cependant, il faut reconnaître que…', 'En conclusion,…'],
    persona: 'A TCF Canada examiner listening to the candidate\'s point of view.',
    goal: 'Give a structured opinion (intro, 2-3 arguments with examples, nuance, conclusion) and defend it.',
    instructions: 'Simulates TCF Canada Tâche 3. First let the candidate speak. Then ask probing follow-ups and play devil\'s advocate ("Mais ne pensez-vous pas que… ?").'
  },

  // ---------- DELF ----------
  {
    id: 'delf-b1-reseaux',
    icon: '📱',
    title: 'B1 : Les réseaux sociaux',
    subtitle: 'Expression d\'un point de vue',
    category: 'delf',
    examLabel: 'DELF B1 · Partie 3',
    level: 'B1',
    taskCard: '« Les adolescents passent de plus en plus de temps sur les réseaux sociaux. » Dégagez le problème soulevé par ce thème, puis présentez votre opinion de manière claire et argumentée.',
    taskCardEn: '"Teenagers spend more and more time on social media." Identify the issue, then present a clear, argued opinion.',
    timeLimit: 300,
    phrases: ['Ce document parle de…', 'Le problème, c\'est que…', 'Personnellement, je pense que…', 'Par exemple,…', 'Pour conclure,…'],
    persona: 'A DELF B1 examiner.',
    goal: 'Identify the issue, present a structured opinion with examples, and answer the examiner\'s questions.',
    instructions: 'Simulates DELF B1 production orale part 3. Let the candidate present, then ask 3-4 follow-up questions to make them develop their ideas.'
  },
  {
    id: 'delf-b2-voitures',
    icon: '🚗',
    title: 'B2 : Villes sans voitures',
    subtitle: 'Défendre un point de vue - débat',
    category: 'delf',
    examLabel: 'DELF B2 · Production orale',
    level: 'B2',
    taskCard: '« Plusieurs grandes villes veulent interdire les voitures dans leur centre-ville. » Présentez votre point de vue de façon argumentée, puis débattez avec l\'examinateur.',
    taskCardEn: '"Several big cities want to ban cars from downtown." Present an argued point of view, then debate with the examiner.',
    timeLimit: 600,
    phrases: ['Il est indéniable que…', 'En revanche,…', 'Néanmoins,…', 'Je ne partage pas tout à fait votre avis…', 'Il me semble essentiel de…'],
    persona: 'A demanding DELF B2 examiner who takes the opposite side in the debate.',
    goal: 'Defend a clear position with structured arguments and handle counter-arguments in a debate.',
    instructions: 'Simulates DELF B2. After the candidate\'s monologue, systematically take the opposite position and challenge their arguments with precise objections.'
  },
  {
    id: 'canada-life',
    icon: '🍁',
    title: 'La vie au Canada',
    subtitle: 'Talk about Canada, values and your integration',
    category: 'everyday',
    examLabel: 'Citizenship & immigration prep',
    level: 'B1',
    taskCard: 'Vous discutez avec un agent qui vous pose des questions sur votre installation au Canada, votre intégration et ce que vous savez du pays.',
    taskCardEn: 'An officer asks about your settlement in Canada, your integration and what you know about the country.',
    timeLimit: 0,
    phrases: ['Je suis arrivé(e) au Canada en…', 'Ce que j\'apprécie le plus, c\'est…', 'Le Canada est un pays bilingue…', 'Je participe à…'],
    persona: 'A friendly immigration officer having a conversation about life in Canada.',
    goal: 'Talk about arrival, work, community involvement, Canadian values, geography and bilingualism.',
    instructions: 'Ask open questions on settling in, community life, Canadian provinces, official languages, rights and responsibilities. Keep it conversational, formal register.'
  }
]

/** Which categories to recommend first for each exam goal. */
export const RECOMMENDED: Record<ExamGoal, ScenarioCategory[]> = {
  TEF_CANADA: ['tef', 'everyday'],
  TCF_CANADA: ['tcf', 'everyday'],
  DELF_A1: ['everyday', 'delf'],
  DELF_A2: ['everyday', 'delf'],
  DELF_B1: ['delf', 'everyday'],
  DELF_B2: ['delf', 'everyday'],
  GENERAL: ['everyday']
}

export function toBrief(s: Scenario, examLabel: string): ScenarioBrief {
  return {
    title: s.title,
    exam: examLabel,
    level: s.level,
    persona: s.persona,
    goal: s.goal,
    instructions: `${s.instructions}\nTask card given to the learner: ${s.taskCard}`
  }
}

export const scenarioById = (id: string) => SCENARIOS.find((s) => s.id === id)
