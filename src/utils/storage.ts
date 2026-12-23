import {PINK_WORDS} from '../data/words';
import type {
  DirectionMode,
  DirectionStats,
  PersistedState,
  QuizDirection,
  VocabWord,
  WordProgress,
} from '../types';

const STORAGE_KEY = 'pink12_vocab_state_v1';

export const MASTERY_STREAK_TARGET = 2;

export function createEmptyDirectionStats(): DirectionStats {
  return {
    correct: 0,
    wrong: 0,
    streak: 0,
    mastered: false,
  };
}

export function createEmptyWordProgress(): WordProgress {
  return {
    enToRu: createEmptyDirectionStats(),
    ruToEn: createEmptyDirectionStats(),
  };
}

export function createInitialState(): PersistedState {
  const progress: Record<string, WordProgress> = {};
  for (const word of PINK_WORDS) {
    progress[word.id] = createEmptyWordProgress();
  }
  return {
    progress,
    directionMode: 'mixed',
    poolFilter: 'all',
    settings: {
      showIpa: true,
      showPos: true,
      autoAudio: false,
    },
    currentStreak: 0,
    bestStreak: 0,
    totalAnswered: 0,
    totalCorrect: 0,
  };
}

export function loadState(): PersistedState {
  const fallback = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const mergedProgress: Record<string, WordProgress> = {};
    for (const word of PINK_WORDS) {
      const existing = parsed.progress?.[word.id];
      mergedProgress[word.id] = {
        enToRu: {
          ...createEmptyDirectionStats(),
          ...(existing?.enToRu ?? {}),
        },
        ruToEn: {
          ...createEmptyDirectionStats(),
          ...(existing?.ruToEn ?? {}),
        },
      };
    }
    return {
      progress: mergedProgress,
      directionMode:
        parsed.directionMode === 'en-ru' ||
        parsed.directionMode === 'ru-en' ||
        parsed.directionMode === 'mixed'
          ? parsed.directionMode
          : fallback.directionMode,
      poolFilter:
        parsed.poolFilter === 'all' || parsed.poolFilter === 'practice'
          ? parsed.poolFilter
          : fallback.poolFilter,
      settings: {
        showIpa: parsed.settings?.showIpa ?? true,
        showPos: parsed.settings?.showPos ?? true,
        autoAudio: parsed.settings?.autoAudio ?? false,
      },
      currentStreak:
        typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      totalAnswered:
        typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect:
        typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

export function getDirectionKey(
  direction: QuizDirection,
): 'enToRu' | 'ruToEn' {
  return direction === 'en-ru' ? 'enToRu' : 'ruToEn';
}

export function isWordMastered(progress: WordProgress | undefined): boolean {
  if (!progress) return false;
  return progress.enToRu.mastered && progress.ruToEn.mastered;
}

export function isWordMasteredForMode(
  progress: WordProgress | undefined,
  mode: DirectionMode,
): boolean {
  if (!progress) return false;
  if (mode === 'en-ru') return progress.enToRu.mastered;
  if (mode === 'ru-en') return progress.ruToEn.mastered;
  return progress.enToRu.mastered && progress.ruToEn.mastered;
}

export function getPracticeWords(
  words: VocabWord[],
  progress: Record<string, WordProgress>,
  mode: DirectionMode,
): VocabWord[] {
  return words.filter((word) => !isWordMasteredForMode(progress[word.id], mode));
}

export function countMasteredWords(
  progress: Record<string, WordProgress>,
): number {
  return PINK_WORDS.filter((word) => isWordMastered(progress[word.id])).length;
}

export function countMasteredDirections(
  progress: Record<string, WordProgress>,
): number {
  let count = 0;
  for (const word of PINK_WORDS) {
    const p = progress[word.id];
    if (p?.enToRu.mastered) count += 1;
    if (p?.ruToEn.mastered) count += 1;
  }
  return count;
}

export function applyAnswerToState(
  prev: PersistedState,
  wordId: string,
  direction: QuizDirection,
  isCorrect: boolean,
): PersistedState {
  const dirKey = getDirectionKey(direction);
  const currentWord = prev.progress[wordId] ?? createEmptyWordProgress();
  const currentDir = currentWord[dirKey];

  const nextStreakForDir = isCorrect ? currentDir.streak + 1 : 0;
  const nextDir: DirectionStats = {
    correct: currentDir.correct + (isCorrect ? 1 : 0),
    wrong: currentDir.wrong + (isCorrect ? 0 : 1),
    streak: nextStreakForDir,
    mastered: isCorrect
      ? currentDir.mastered || nextStreakForDir >= MASTERY_STREAK_TARGET
      : false,
  };

  const nextCurrentStreak = isCorrect ? prev.currentStreak + 1 : 0;

  return {
    ...prev,
    progress: {
      ...prev.progress,
      [wordId]: {
        ...currentWord,
        [dirKey]: nextDir,
      },
    },
    currentStreak: nextCurrentStreak,
    bestStreak: Math.max(prev.bestStreak, nextCurrentStreak),
    totalAnswered: prev.totalAnswered + 1,
    totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
  };
}
