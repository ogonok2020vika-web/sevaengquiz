import {Check, RotateCcw, Volume2} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {PINK_WORDS} from '../data/words';
import type {
  AppSettings,
  DirectionMode,
  PoolFilter,
  QuizDirection,
  VocabWord,
  WordProgress,
} from '../types';
import {
  getAnswerText,
  getPromptText,
  pickDirectionForWord,
  shuffleArray,
} from '../utils/quiz';
import {speakWord} from '../utils/speech';
import {getPracticeWords} from '../utils/storage';

interface FlashcardsModeProps {
  directionMode: DirectionMode;
  poolFilter: PoolFilter;
  settings: AppSettings;
  progress: Record<string, WordProgress>;
  onMarkCard: (
    wordId: string,
    direction: QuizDirection,
    known: boolean,
  ) => void;
  onSwitchToAll: () => void;
}

interface DeckCard {
  key: string;
  word: VocabWord;
  direction: QuizDirection;
}

export function FlashcardsMode({
  directionMode,
  poolFilter,
  settings,
  progress,
  onMarkCard,
  onSwitchToAll,
}: FlashcardsModeProps) {
  const [deck, setDeck] = useState<DeckCard[]>([]);
  const [initialCount, setInitialCount] = useState(0);
  const [knownCount, setKnownCount] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const initDeck = useCallback(() => {
    const basePool =
      poolFilter === 'practice'
        ? getPracticeWords(PINK_WORDS, progress, directionMode)
        : PINK_WORDS;

    const cards: DeckCard[] = shuffleArray(basePool).map((word, idx) => ({
      key: `${word.id}-${directionMode}-${Date.now()}-${idx}`,
      word,
      direction: pickDirectionForWord(directionMode, progress[word.id], idx),
    }));
    setDeck(cards);
    setInitialCount(cards.length);
    setKnownCount(0);
    setFlipped(false);
  }, [directionMode, poolFilter, progress]);

  useEffect(() => {
    initDeck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [directionMode, poolFilter]);

  const current = deck[0];

  useEffect(() => {
    if (!current || flipped || !settings.autoAudio) return;
    speakWord(
      getPromptText(current.word, current.direction),
      current.direction === 'en-ru' ? 'en' : 'ru',
    );
  }, [current, flipped, settings.autoAudio]);

  const handleGrade = useCallback(
    (known: boolean) => {
      if (!current) return;
      onMarkCard(current.word.id, current.direction, known);
      setFlipped(false);
      if (known) {
        setKnownCount((c) => c + 1);
        setDeck((prev) => prev.slice(1));
      } else {
        // Re-queue 2 positions later so the learner sees it again in this session.
        setDeck((prev) => {
          const [first, ...rest] = prev;
          const insertAt = Math.min(2, rest.length);
          const next = [...rest];
          next.splice(insertAt, 0, {
            ...first,
            key: `${first.word.id}-retry-${Date.now()}`,
          });
          return next;
        });
      }
    },
    [current, onMarkCard],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (!current) return;
      if (event.key === ' ') {
        event.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && event.key === 'ArrowRight') {
        event.preventDefault();
        handleGrade(true);
      } else if (flipped && event.key === 'ArrowLeft') {
        event.preventDefault();
        handleGrade(false);
      } else if (event.key.toLowerCase() === 'a') {
        event.preventDefault();
        const text = flipped
          ? getAnswerText(current.word, current.direction)
          : getPromptText(current.word, current.direction);
        const lang = flipped
          ? current.direction === 'en-ru'
            ? 'ru'
            : 'en'
          : current.direction === 'en-ru'
            ? 'en'
            : 'ru';
        speakWord(text, lang);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current, flipped, handleGrade]);

  if (initialCount === 0) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-8 sm:p-12 text-center animate-enter">
        <h2 className="font-display text-3xl font-semibold text-ink">
          Nothing left to review
        </h2>
        <p className="mt-3 text-sm text-muted max-w-md mx-auto">
          All 12 pink-highlighted words are mastered in this direction.
        </p>
        <button
          type="button"
          onClick={onSwitchToAll}
          className="mt-7 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
        >
          Open All 12 Flashcards
        </button>
      </section>
    );
  }

  if (!current) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-8 sm:p-12 text-center animate-enter">
        <div className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-[#ECFDF5] text-[#047857]">
          <Check className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-display text-3xl font-semibold text-ink">
          Deck completed
        </h2>
        <p className="mt-2 text-sm text-muted tabular-nums">
          You reviewed and confirmed all {initialCount} cards in this session.
        </p>
        <button
          type="button"
          onClick={initDeck}
          className="mt-7 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Shuffle Again
        </button>
      </section>
    );
  }

  const promptText = getPromptText(current.word, current.direction);
  const answerText = getAnswerText(current.word, current.direction);
  const promptLang = current.direction === 'en-ru' ? 'en' : 'ru';
  const answerLang = current.direction === 'en-ru' ? 'ru' : 'en';

  return (
    <section className="flex flex-col gap-5 animate-enter">
      <div className="flex items-center justify-between text-xs text-muted px-1">
        <span className="font-semibold text-accent">
          {current.direction === 'en-ru' ? 'EN → RU' : 'RU → EN'}
        </span>
        <span className="tabular-nums font-medium">
          {knownCount} done · {deck.length} remaining
        </span>
      </div>

      <div className="h-1 w-full bg-[#E6E9EF] rounded-full overflow-hidden">
        <div
          className="h-full bg-accent transition-transform duration-200 origin-left"
          style={{transform: `scaleX(${knownCount / initialCount})`}}
        />
      </div>

      <div className="flashcard-scene">
        <div
          className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}
          style={{minHeight: 330}}
        >
          <div
            role="button"
            tabIndex={0}
            aria-label="Flip flashcard to reveal translation"
            onClick={() => setFlipped(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped(true);
              }
            }}
            className="flashcard-face bg-surface border border-hairline rounded-2xl p-8 sm:p-12 min-h-[330px] flex flex-col items-center justify-between text-center cursor-pointer hover:border-[#C7CDD8] transition-colors"
          >
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>{current.direction === 'en-ru' ? 'English' : 'Russian'}</span>
              {settings.showPos && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{current.word.posLabel}</span>
                </>
              )}
            </div>

            <div className="py-6">
              <p className="font-display text-4xl sm:text-5xl font-bold text-ink">
                {promptText}
              </p>
              {current.direction === 'en-ru' && settings.showIpa && (
                <p className="mt-3 font-ipa text-base text-muted">
                  {current.word.ipa}
                </p>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakWord(promptText, promptLang);
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Listen
              </button>
            </div>

            <p className="text-xs font-medium text-muted">
              Click card or press Space to reveal
            </p>
          </div>

          <div
            role="button"
            tabIndex={0}
            aria-label="Flip flashcard back to prompt"
            onClick={() => setFlipped(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setFlipped(false);
              }
            }}
            className="flashcard-face flashcard-back bg-surface border border-accent-border rounded-2xl p-8 sm:p-12 min-h-[330px] flex flex-col items-center justify-between text-center cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>{current.direction === 'en-ru' ? 'Russian' : 'English'}</span>
              {current.word.note && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{current.word.note}</span>
                </>
              )}
            </div>

            <div className="py-4">
              <p className="font-display text-4xl sm:text-5xl font-bold text-accent">
                {answerText}
              </p>
              {current.direction === 'ru-en' && settings.showIpa && (
                <p className="mt-2 font-ipa text-base text-muted">
                  {current.word.ipa}
                </p>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakWord(answerText, answerLang);
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                Listen
              </button>
              <div className="mt-5 pt-4 border-t border-hairline max-w-md mx-auto">
                <p className="text-sm text-ink">{current.word.exampleEn}</p>
                <p className="mt-1 text-xs text-muted">
                  {current.word.exampleRu}
                </p>
              </div>
            </div>

            <p className="text-xs text-muted">
              {promptText} → {answerText}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {!flipped ? (
          <button
            type="button"
            onClick={() => setFlipped(true)}
            className="col-span-2 h-12 rounded-xl text-sm font-semibold text-white bg-accent hover:bg-accent-hover transition-colors cursor-pointer"
          >
            Show Translation
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => handleGrade(false)}
              className="h-12 rounded-xl border border-hairline bg-surface hover:bg-canvas text-sm font-semibold text-ink transition-colors cursor-pointer"
            >
              Still Learning
            </button>
            <button
              type="button"
              onClick={() => handleGrade(true)}
              className="h-12 rounded-xl bg-[#047857] hover:bg-[#065F46] text-sm font-semibold text-white transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Know It
            </button>
          </>
        )}
      </div>

      <p className="text-xs text-muted text-center">
        Shortcuts: Space flip · ← still learning · → know it · A listen
      </p>
    </section>
  );
}
