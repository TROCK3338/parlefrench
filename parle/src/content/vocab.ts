type Starter = { fr: string; en: string; gender: 'm' | 'f' | ''; deck: string; example?: string }

const d = (deck: string, rows: [string, string, 'm' | 'f' | '', string?][]): Starter[] =>
  rows.map(([fr, en, gender, example]) => ({ fr, en, gender, deck, example }))

export const DECKS = [
  'Survie (A1)',
  'Immigration & démarches',
  'Travail',
  'Logement',
  'Santé',
  'Société & environnement',
  'Connecteurs B1-B2',
  'Donner son opinion'
] as const

export const STARTER_CARDS: Starter[] = [
  ...d('Survie (A1)', [
    ['bonjour', 'hello / good morning', '', 'Bonjour, comment allez-vous ?'],
    ['s\'il vous plaît', 'please (formal)', '', 'Un café, s\'il vous plaît.'],
    ['je voudrais', 'I would like', '', 'Je voudrais un billet de métro.'],
    ['l\'addition', 'the bill', 'f', 'L\'addition, s\'il vous plaît.'],
    ['la gare', 'the train station', 'f', 'Où est la gare ?'],
    ['le dépanneur', 'the corner store (Quebec)', 'm', 'Je vais au dépanneur acheter du lait.'],
    ['combien', 'how much / how many', '', 'C\'est combien ?'],
    ['à gauche / à droite', 'left / right', '', 'Tournez à gauche au feu.'],
    ['la fin de semaine', 'the weekend (Canada)', 'f', 'Qu\'est-ce que tu fais la fin de semaine ?'],
    ['le courriel', 'email (Canada)', 'm', 'Je vous envoie un courriel.']
  ]),
  ...d('Immigration & démarches', [
    ['la résidence permanente', 'permanent residence', 'f', 'J\'ai obtenu ma résidence permanente en 2025.'],
    ['la citoyenneté', 'citizenship', 'f', 'Je prépare ma demande de citoyenneté.'],
    ['le permis de travail', 'work permit', 'm', 'Mon permis de travail expire en mars.'],
    ['une demande', 'an application', 'f', 'Ma demande est en cours de traitement.'],
    ['le délai de traitement', 'processing time', 'm', 'Le délai de traitement est de six mois.'],
    ['un justificatif', 'a supporting document', 'm', 'Il faut fournir un justificatif de domicile.'],
    ['la carte d\'assurance maladie', 'health insurance card', 'f', 'N\'oubliez pas votre carte d\'assurance maladie.'],
    ['le numéro d\'assurance sociale (NAS)', 'social insurance number (SIN)', 'm', 'Pour travailler, il faut un NAS.'],
    ['s\'installer', 'to settle', '', 'Nous voulons nous installer à Québec.'],
    ['un rendez-vous', 'an appointment', 'm', 'J\'ai pris rendez-vous pour la biométrie.']
  ]),
  ...d('Travail', [
    ['un emploi', 'a job', 'm', 'Je cherche un emploi dans l\'informatique.'],
    ['le salaire', 'the salary', 'm', 'Le salaire est négociable.'],
    ['un(e) collègue', 'a colleague', '', 'Mes collègues sont très sympathiques.'],
    ['un entretien d\'embauche', 'a job interview', 'm', 'J\'ai un entretien d\'embauche demain.'],
    ['le CV', 'the résumé', 'm', 'J\'ai mis à jour mon CV.'],
    ['les compétences', 'skills', 'f', 'Quelles sont vos compétences principales ?'],
    ['le télétravail', 'remote work', 'm', 'Je fais du télétravail deux jours par semaine.'],
    ['un congé', 'a leave / day off', 'm', 'J\'ai pris un congé de maladie.'],
    ['embaucher', 'to hire', '', 'L\'entreprise embauche des développeurs.'],
    ['l\'expérience professionnelle', 'work experience', 'f', 'J\'ai cinq ans d\'expérience professionnelle.']
  ]),
  ...d('Logement', [
    ['le loyer', 'the rent', 'm', 'Le loyer est de 1400 $ par mois.'],
    ['le bail', 'the lease', 'm', 'Le bail commence le 1er juillet.'],
    ['un 4 ½', 'a two-bedroom apartment (Quebec)', 'm', 'Nous cherchons un 4 ½ à Montréal.'],
    ['le propriétaire', 'the landlord', 'm', 'Le propriétaire habite au rez-de-chaussée.'],
    ['le chauffage', 'heating', 'm', 'Le chauffage est inclus ?'],
    ['emménager', 'to move in', '', 'On emménage la semaine prochaine.'],
    ['déménager', 'to move out / relocate', '', 'Beaucoup de gens déménagent le 1er juillet.'],
    ['le quartier', 'the neighbourhood', 'm', 'C\'est un quartier très calme.'],
    ['la caution / le dépôt', 'the deposit', 'f', 'Il faut verser une caution.'],
    ['meublé', 'furnished', '', 'L\'appartement est-il meublé ?']
  ]),
  ...d('Santé', [
    ['avoir mal à', 'to have pain in', '', 'J\'ai mal à la gorge.'],
    ['la fièvre', 'fever', 'f', 'Mon fils a de la fièvre.'],
    ['une ordonnance', 'a prescription', 'f', 'Le médecin m\'a donné une ordonnance.'],
    ['la pharmacie', 'the pharmacy', 'f', 'La pharmacie ferme à 21 h.'],
    ['les urgences', 'the emergency room', 'f', 'Il a dû aller aux urgences.'],
    ['un médecin de famille', 'a family doctor', 'm', 'C\'est difficile de trouver un médecin de famille.'],
    ['un rhume', 'a cold', 'm', 'J\'ai attrapé un rhume.'],
    ['se sentir', 'to feel', '', 'Je ne me sens pas bien.'],
    ['un médicament', 'a medicine', 'm', 'Prenez ce médicament deux fois par jour.'],
    ['une clinique sans rendez-vous', 'a walk-in clinic', 'f', 'Je vais à la clinique sans rendez-vous.']
  ]),
  ...d('Société & environnement', [
    ['le réchauffement climatique', 'global warming', 'm', 'Le réchauffement climatique nous concerne tous.'],
    ['les transports en commun', 'public transport', 'm', 'Il faut développer les transports en commun.'],
    ['le recyclage', 'recycling', 'm', 'Le recyclage est obligatoire ici.'],
    ['la pollution', 'pollution', 'f', 'La pollution de l\'air augmente en ville.'],
    ['le bénévolat', 'volunteering', 'm', 'Le bénévolat aide à s\'intégrer.'],
    ['les réseaux sociaux', 'social media', 'm', 'Les jeunes passent trop de temps sur les réseaux sociaux.'],
    ['l\'égalité', 'equality', 'f', 'L\'égalité hommes-femmes est une valeur canadienne.'],
    ['un enjeu', 'an issue / stake', 'm', 'C\'est un enjeu majeur pour la société.'],
    ['le pouvoir d\'achat', 'purchasing power', 'm', 'L\'inflation réduit le pouvoir d\'achat.'],
    ['la diversité', 'diversity', 'f', 'La diversité culturelle est une richesse.']
  ]),
  ...d('Connecteurs B1-B2', [
    ['cependant', 'however', '', 'C\'est cher ; cependant, la qualité est excellente.'],
    ['en revanche', 'on the other hand', '', 'La ville est bruyante ; en revanche, tout est proche.'],
    ['néanmoins', 'nevertheless', '', 'Il pleuvait ; néanmoins, nous sommes sortis.'],
    ['par conséquent', 'consequently', '', 'Il y a moins de voitures ; par conséquent, l\'air est plus pur.'],
    ['d\'une part… d\'autre part', 'on one hand… on the other', '', 'D\'une part c\'est pratique, d\'autre part c\'est économique.'],
    ['certes… mais', 'admittedly… but', '', 'Certes, c\'est difficile, mais c\'est possible.'],
    ['bien que (+ subjonctif)', 'although', '', 'Bien qu\'il soit fatigué, il travaille.'],
    ['grâce à', 'thanks to', '', 'Grâce à ce cours, j\'ai progressé.'],
    ['à cause de', 'because of (negative)', '', 'Le vol est annulé à cause de la neige.'],
    ['en définitive', 'ultimately / all in all', '', 'En définitive, je suis pour cette mesure.']
  ]),
  ...d('Donner son opinion', [
    ['à mon avis', 'in my opinion', '', 'À mon avis, c\'est une bonne idée.'],
    ['il me semble que', 'it seems to me that', '', 'Il me semble que c\'est trop tôt.'],
    ['je suis convaincu(e) que', 'I am convinced that', '', 'Je suis convaincue que ça marchera.'],
    ['je ne suis pas d\'accord', 'I disagree', '', 'Je ne suis pas d\'accord avec toi.'],
    ['il est indéniable que', 'it is undeniable that', '', 'Il est indéniable que le climat change.'],
    ['je doute que (+ subj.)', 'I doubt that', '', 'Je doute que ce soit efficace.'],
    ['selon moi', 'according to me', '', 'Selon moi, le télétravail a des limites.'],
    ['il faut reconnaître que', 'one must admit that', '', 'Il faut reconnaître que c\'est pratique.'],
    ['tu as raison / tort', 'you are right / wrong', '', 'Sur ce point, tu as raison.'],
    ['pour ma part', 'as for me', '', 'Pour ma part, je préfère le vélo.']
  ])
]
