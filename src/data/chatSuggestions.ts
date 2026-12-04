export interface ChatSuggestion {
  id: string
  label: string
  text: string
}

export interface ChatMessageItem {
  id: number
  sender: 'QG' | 'VOUS'
  time: string
  text: string
}

export const CHAT_SUGGESTIONS: ChatSuggestion[] = [
  {
    id: 'status-ok',
    label: 'Tout va bien',
    text: 'Tout va bien, progression nominale sur le secteur.',
  },
  {
    id: 'hydration',
    label: 'Pause hydratation',
    text: 'Pause hydratation en cours (250 ml).',
  },
  {
    id: 'return-camp',
    label: 'Retour au camp',
    text: 'Demande de retour au camp de base.',
  },
  {
    id: 'robot-support',
    label: 'Rappel robot QrX16',
    text: 'Besoin d’assistance du robot mule QrX16 sur ma position.',
  },
  {
    id: 'hazard',
    label: 'Danger détecté',
    text: 'Obstacle ou danger biologique repéré sur le secteur.',
  },
  {
    id: 'low-battery',
    label: 'Batterie faible',
    text: 'Batterie faible, passage en mode économie d’énergie.',
  },
]

export const INITIAL_QG_MESSAGES: ChatMessageItem[] = [
  {
    id: 1,
    sender: 'QG',
    time: '14:12',
    text: 'Température en hausse secteur Sud. Vérifie ton panneau solaire avant le passage de la dune.',
  },
  {
    id: 2,
    sender: 'VOUS',
    time: '14:14',
    text: 'Bien reçu, je fixe le panneau et je reprends la route.',
  },
]
