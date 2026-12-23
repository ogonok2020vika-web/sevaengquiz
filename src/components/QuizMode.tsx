import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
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
  buildQuizRound,
  getAnswerText,
  getPromptText,
  type QuizQuestion,
} from '../utils/quiz';
import {speakWord} from '../utils/speech';
import {getPracticeWords} from '../utils/storage';

interface QuizModeProps {
  directionMode: DirectionMode;
  poolFilter: PoolFilter;
  settings: AppSettings;
  progress: Record<string, WordProgress>;
  onRecordAnswer: (
    wordId: string,
    direction: QuizDirection,
    isCorrect: boolean,
  ) => void;
  onSwitchDirection: (mode: DirectionMode) => void;
  onSwitchToAll: () => void;
}

interface MissedEntry {
  word: VocabWord;
  direction: QuizDirection;
}

export function QuizMode({
  directionMode,
  poolFilter,
  settings,
  progress,
  onRecordAnswer,
  onSwitchDirection,
  onSwitchToAll,
}: QuizModeProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [missed, setMissed] = useState<MissedEntry[]>([]);
  const [finished, setFinished] = useState(false);

  const startRound = useCallback(
    (customPool?: VocabWord[], customMode?: DirectionMode) => {
      const mode = customMode ?? directionMode;
      const basePool =
        customPool ??
        (poolFilter === 'practice'
          ? getPracticeWords(PINK_WORDS, progress, mode)
          : PINK_WORDS);

      if (basePool.length === 0) {
        setQuestions([]);
        setIndex(0);
        setSelectedId(null);
        setCorrectCount(0);
        setMissed([]);
        setFinished(false);
        return;
      }

      setQuestions(buildQuizRound(basePool, mode, progress));
      setIndex(0);
      setSelectedId(null);
      setCorrectCount(0);
      setMissed([]);
      setFinished(false);
    },
    [directionMode, poolFilter, progress],
  );

  // Start a fresh round whenever the direction mode or pool filter changes.
  useEffect(() => {
    startRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [directionMode, poolFilter]);

  const current = questions[index];
  const answered = selectedId !== null;
  const isCorrect = answered && current ? selectedId === current.word.id : false;

  useEffect(() => {
    if (!current || finished || !settings.autoAudio) return;
    speakWord(
      getPromptText(current.word, current.direction),
      current.direction === 'en-ru' ? 'en' : 'ru',
    );
  }, [current, finished, settings.autoAudio]);

  const handleSelect = useCallback(
    (optionId: string) => {
      if (!current || answered || finished) return;
      const right = optionId === current.word.id;
      setSelectedId(optionId);
      if (right) {
        setCorrectCount((c) => c + 1);
      } else {
        setMissed((prev) => [
          ...prev,
          {word: current.word, direction: current.direction},
        ]);
      }
      onRecordAnswer(current.word.id, current.direction, right);
    },
    [answered, current, finished, onRecordAnswer],
  );

  const handleNext = useCallback(() => {
    if (!answered) return;
    if (index + 1 >= questions.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setSelectedId(null);
    }
  }, [answered, index, questions.length]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (!current || finished) return;

      if (!answered && ['1', '2', '3', '4'].includes(event.key)) {
        const option = current.options[Number(event.key) - 1];
        if (option) {
          event.preventDefault();
          handleSelect(option.id);
        }
      } else if (answered && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        handleNext();
      } else if (event.key.toLowerCase() === 'a') {
        event.preventDefault();
        speakWord(
          getPromptText(current.word, current.direction),
          current.direction === 'en-ru' ? 'en' : 'ru',
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answered, current, finished, handleNext, handleSelect]);

  if (questions.length === 0) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-8 sm:p-12 text-center animate-enter">
        <h2 className="font-display text-3xl font-semibold text-ink">
          Every word is mastered
        </h2>
        <p className="mt-3 text-sm text-muted max-w-md mx-auto">
          You have mastered all 12 pink-highlighted words for this direction.
          Switch direction to test yourself the other way, or review the full
          set.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onSwitchToAll}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
          >
            Practice All 12
          </button>
          <button
            type="button"
            onClick={() =>
              onSwitchDirection(
                directionMode === 'en-ru' ? 'ru-en' : 'en-ru',
              )
            }
            className="px-5 py-2.5 text-sm font-semibold text-ink bg-canvas hover:bg-[#EBEDF2] rounded-lg transition-colors cursor-pointer"
          >
            Switch Direction
          </button>
        </div>
      </section>
    );
  }

  if (finished) {
    const pct = Math.round((correctCount / questions.length) * 100);
    const nextDir: DirectionMode =
      directionMode === 'en-ru'
        ? 'ru-en'
        : directionMode === 'ru-en'
          ? 'en-ru'
          : 'mixed';

    return (
      <section className="bg-surface border border-hairline rounded-2xl p-8 sm:p-10 animate-enter">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline">
          <div>
            <p className="text-xs font-semibold text-accent">Round complete</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
              {correctCount} of {questions.length} correct
            </h2>
          </div>
          <p className="text-2xl font-semibold text-ink tabular-nums">{pct}%</p>
        </div>

        {missed.length > 0 ? (
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-ink">
              Review these words ({missed.length})
            </h3>
            <ul className="mt-3 divide-y divide-hairline border-t border-b border-hairline">
              {missed.map((entry, idx) => (
                <li
                  key={`${entry.word.id}-${idx}`}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-ink">
                      {getPromptText(entry.word, entry.direction)}
                    </span>
                    <span className="mx-2 text-muted" aria-hidden="true">
                      →
                    </span>
                    <span className="text-ink">
                      {getAnswerText(entry.word, entry.direction)}
                    </span>
                  </div>
                  <span className="text-xs text-muted whitespace-nowrap shrink-0">
                    {entry.direction === 'en-ru' ? 'EN → RU' : 'RU → EN'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-6 text-sm text-[#047857] font-medium flex items-center gap-2">
            <Check className="h-4 w-4" aria-hidden="true" />
            Perfect round — no missed words.
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => startRound()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            New Round
          </button>

          {missed.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const unique = Array.from(
                  new Map(missed.map((m) => [m.word.id, m.word])).values(),
                );
                startRound(unique);
              }}
              className="px-5 py-2.5 text-sm font-semibold text-ink bg-canvas hover:bg-[#EBEDF2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Practice Missed ({missed.length})
            </button>
          )}

          {directionMode !== 'mixed' && (
            <button
              type="button"
              onClick={() => onSwitchDirection(nextDir)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink border border-hairline hover:bg-canvas rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              Try {nextDir === 'en-ru' ? 'EN → RU' : 'RU → EN'}
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!current) return null;

  const promptText = getPromptText(current.word, current.direction);
  const promptLang = current.direction === 'en-ru' ? 'en' : 'ru';
  const showPromptIpa = current.direction === 'en-ru' && settings.showIpa;

  return (
    <section
      key={current.key}
      className="bg-surface border border-hairline rounded-2xl p-6 sm:p-10 animate-enter"
    >
      <div className="flex items-center justify-between gap-4 text-xs text-muted">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-accent">
            {current.direction === 'en-ru'
              ? 'English to Russian'
              : 'Russian to English'}
          </span>
          {settings.showPos && (
            <>
              <span aria-hidden="true">·</span>
              <span>{current.word.posLabel}</span>
            </>
          )}
        </div>
        <span className="tabular-nums font-medium">
          {index + 1} / {questions.length}
        </span>
      </div>

      <div className="mt-3 h-1 w-full bg-canvas rounded-full overflow-hidden">
        <div
          className="h-full bg-accent transition-transform duration-200 origin-left"
          style={{
            transform: `scaleX(${(index + (answered ? 1 : 0)) / questions.length})`,
          }}
        />
      </div>

      <div className="py-10 sm:py-12 text-center">
        <h1
          className="font-display text-4xl sm:text-5xl font-bold text-ink tracking-tight"
          style={{textWrap: 'balance'}}
        >
          {promptText}
        </h1>
        <div className="mt-4 flex items-center justify-center gap-3 text-sm text-muted">
          {showPromptIpa && (
            <span className="font-ipa text-base">{current.word.ipa}</span>
          )}
          <button
            type="button"
            onClick={() => speakWord(promptText, promptLang)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
            aria-label={`Pronounce ${promptText}`}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Listen
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {current.options.map((option, optIdx) => {
          const label = getAnswerText(option, current.direction);
          const isTarget = option.id === current.word.id;
          const isSelected = option.id === selectedId;

          let stateClass =
            'border-hairline bg-surface hover:border-[#C7CDD8] hover:bg-canvas text-ink';
          if (answered) {
            if (isTarget) {
              stateClass =
                'border-[#047857] bg-[#ECFDF5] text-[#064E3B]';
            } else if (isSelected) {
              stateClass =
                'border-[#B91C1C] bg-[#FEF2F2] text-[#7F1D1D]';
            } else {
              stateClass =
                'border-hairline bg-surface text-muted opacity-65';
            }
          }

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleSelect(option.id)}
              disabled={answered}
              className={`min-h-[58px] px-4 py-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                answered ? 'cursor-default' : 'cursor-pointer'
              } ${stateClass}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs text-muted tabular-nums w-4 shrink-0">
                  {optIdx + 1}
                </span>
                <span className="text-base font-medium truncate">{label}</span>
              </span>
              {answered && isTarget && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] shrink-0">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Correct
                </span>
              )}
              {answered && isSelected && !isTarget && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] shrink-0">
                  <X className="h-4 w-4" aria-hidden="true" />
                  Wrong
                </span>
              )}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="mt-6 pt-6 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-5 animate-enter">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span
                className={`font-semibold ${
                  isCorrect ? 'text-[#047857]' : 'text-[#B91C1C]'
                }`}
              >
                {isCorrect ? 'Correct' : 'Not quite'}
              </span>
              <span aria-hidden="true" className="text-muted">
                ·
              </span>
              <span className="font-semibold text-ink">{current.word.en}</span>
              <span className="font-ipa text-muted text-xs">
                {current.word.ipa}
              </span>
              <span aria-hidden="true" className="text-muted">
                —
              </span>
              <span className="text-ink">{current.word.ru}</span>
              {current.word.note && (
                <>
                  <span aria-hidden="true" className="text-muted">
                    ·
                  </span>
                  <span className="text-xs text-muted">{current.word.note}</span>
                </>
              )}
            </div>
            <p className="mt-1.5 text-sm text-muted">
              {current.word.exampleEn}{' '}
              <span className="text-[#707D8F]">({current.word.exampleRu})</span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {index + 1 >= questions.length ? 'View Summary' : 'Next Word'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <p className="mt-6 text-xs text-muted text-center">
        Shortcuts: 1–4 choose · Enter next · A listen
      </p>
    </section>
  );
}
