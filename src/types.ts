export type PartOfSpeech = 'n' | 'adj' | 'irr v';

export type QuizDirection = 'en-ru' | 'ru-en';

export type DirectionMode = 'en-ru' | 'ru-en' | 'mixed';

export type PoolFilter = 'all' | 'practice';

export type StudyMode = 'quiz' | 'typing' | 'flashcards' | 'wordlist';

export interface VocabWord {
  id: string;
  en: string;
  ru: string;
  acceptedRu: string[];
  acceptedEn: string[];
  ipa: string;
  pos: PartOfSpeech;
  posLabel: string;
  note?: string;
  exampleEn: string;
  exampleRu: string;
  /** Printed in brown/orange in the textbook page (purely informational reference). */
  textbookAccent: boolean;
}

export interface DirectionStats {
  correct: number;
  wrong: number;
  streak: number;
  mastered: boolean;
}

export interface WordProgress {
  enToRu: DirectionStats;
  ruToEn: DirectionStats;
}

export interface AppSettings {
  showIpa: boolean;
  showPos: boolean;
  autoAudio: boolean;
}

export interface PersistedState {
  progress: Record<string, WordProgress>;
  directionMode: DirectionMode;
  poolFilter: PoolFilter;
  settings: AppSettings;
  currentStreak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
}
