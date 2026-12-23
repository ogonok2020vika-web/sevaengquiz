import {PINK_WORDS} from '../data/words';
import type {DirectionMode, QuizDirection, VocabWord, WordProgress} from '../types';

export interface QuizQuestion {
  key: string;
  word: VocabWord;
  direction: QuizDirection;
  options: VocabWord[];
}

export function shuffleArray<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function pickDirectionForWord(
  mode: DirectionMode,
  wordProgress?: WordProgress,
  fallbackIndex = 0,
): QuizDirection {
  if (mode === 'en-ru' || mode === 'ru-en') return mode;
  if (wordProgress) {
    const enMastered = wordProgress.enToRu.mastered;
    const ruMastered = wordProgress.ruToEn.mastered;
    if (enMastered && !ruMastered) return 'ru-en';
    if (!enMastered && ruMastered) return 'en-ru';
    const enSeen = wordProgress.enToRu.correct + wordProgress.enToRu.wrong;
    const ruSeen = wordProgress.ruToEn.correct + wordProgress.ruToEn.wrong;
    if (enSeen > ruSeen) return 'ru-en';
    if (ruSeen > enSeen) return 'en-ru';
  }
  return fallbackIndex % 2 === 0 ? 'en-ru' : 'ru-en';
}

export function buildDistractors(
  target: VocabWord,
  count = 3,
): VocabWord[] {
  const others = PINK_WORDS.filter((w) => w.id !== target.id);
  const samePos = shuffleArray(others.filter((w) => w.pos === target.pos));
  const diffPos = shuffleArray(others.filter((w) => w.pos !== target.pos));

  const picked: VocabWord[] = [];
  for (const candidate of samePos) {
    if (picked.length >= count) break;
    picked.push(candidate);
  }
  for (const candidate of diffPos) {
    if (picked.length >= count) break;
    picked.push(candidate);
  }
  return picked;
}

export function buildQuizRound(
  pool: VocabWord[],
  directionMode: DirectionMode,
  progress: Record<string, WordProgress>,
): QuizQuestion[] {
  const shuffledPool = shuffleArray(pool);
  return shuffledPool.map((word, index) => {
    const direction = pickDirectionForWord(
      directionMode,
      progress[word.id],
      index,
    );
    const distractors = buildDistractors(word, 3);
    const options = shuffleArray([word, ...distractors]);
    return {
      key: `${word.id}-${direction}-${Date.now()}-${index}`,
      word,
      direction,
      options,
    };
  });
}

export function normalizeAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:"'«»]/g, '');
}

export function checkTypedAnswer(
  input: string,
  word: VocabWord,
  direction: QuizDirection,
): boolean {
  const normalized = normalizeAnswer(input);
  if (!normalized) return false;
  const accepted =
    direction === 'en-ru' ? word.acceptedRu : word.acceptedEn;
  return accepted.some((candidate) => normalizeAnswer(candidate) === normalized);
}

export function buildHint(target: string, level: number): string {
  const clean = target.trim();
  if (level <= 0) return '';
  const revealCount = Math.min(level, Math.max(1, clean.length - 1));
  return clean
    .split('')
    .map((char, idx) => {
      if (char === ' ' || char === '(' || char === ')') return char;
      if (idx < revealCount) return char;
      return '_';
    })
    .join(' ');
}

export function getPromptText(
  word: VocabWord,
  direction: QuizDirection,
): string {
  return direction === 'en-ru' ? word.en : word.ru;
}

export function getAnswerText(
  word: VocabWord,
  direction: QuizDirection,
): string {
  return direction === 'en-ru' ? word.ru : word.en;
}
