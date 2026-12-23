import {
  ArrowRight,
  Check,
  Eye,
  Lightbulb,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';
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
  buildHint,
  checkTypedAnswer,
  getAnswerText,
  getPromptText,
  pickDirectionForWord,
  shuffleArray,
} from '../utils/quiz';
import {speakWord} from '../utils/speech';
import {getPracticeWords} from '../utils/storage';

interface TypingModeProps {
  directionMode: DirectionMode;
  poolFilter: PoolFilter;
  settings: AppSettings;
  progress: Record<string, WordProgress>;
  onRecordAnswer: (
    wordId: string,
    direction: QuizDirection,
    isCorrect: boolean,
  ) => void;
  onOverrideCorrect: (wordId: string, direction: QuizDirection) => void;
  onSwitchToAll: () => void;
}

interface TypingCard {
  key: string;
  word: VocabWord;
  direction: QuizDirection;
}

export function TypingMode({
  directionMode,
  poolFilter,
  settings,
  progress,
  onRecordAnswer,
  onOverrideCorrect,
  onSwitchToAll,
}: TypingModeProps) {
  const [cards, setCards] = useState<TypingCard[]>([]);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<
    'idle' | 'correct' | 'wrong' | 'revealed'
  >('idle');
  const [hintLevel, setHintLevel] = useState(0);
  const [overridden, setOverridden] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [missed, setMissed] = useState<TypingCard[]>([]);
  const [finished, setFinished] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const startRound = useCallback(
    (customPool?: VocabWord[]) => {
      const basePool =
        customPool ??
        (poolFilter === 'practice'
          ? getPracticeWords(PINK_WORDS, progress, directionMode)
          : PINK_WORDS);

      const shuffled = shuffleArray(basePool).map((word, idx) => ({
        key: `${word.id}-${directionMode}-${Date.now()}-${idx}`,
        word,
        direction: pickDirectionForWord(directionMode, progress[word.id], idx),
      }));

      setCards(shuffled);
      setIndex(0);
      setValue('');
      setStatus('idle');
      setHintLevel(0);
      setOverridden(false);
      setCorrectCount(0);
      setMissed([]);
      setFinished(false);
    },
    [directionMode, poolFilter, progress],
  );

  useEffect(() => {
    startRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [directionMode, poolFilter]);

  const current = cards[index];

  useEffect(() => {
    if (!current || finished) return;
    if (status === 'idle') {
      inputRef.current?.focus();
      if (settings.autoAudio) {
        speakWord(
          getPromptText(current.word, current.direction),
          current.direction === 'en-ru' ? 'en' : 'ru',
        );
      }
    }
  }, [current, finished, settings.autoAudio, status]);

  const handleSubmit = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!current || finished) return;

    if (status !== 'idle') {
      if (index + 1 >= cards.length) {
        setFinished(true);
      } else {
        setIndex((i) => i + 1);
        setValue('');
        setStatus('idle');
        setHintLevel(0);
        setOverridden(false);
      }
      return;
    }

    if (!value.trim()) return;

    const right = checkTypedAnswer(value, current.word, current.direction);
    setStatus(right ? 'correct' : 'wrong');
    if (right) {
      setCorrectCount((c) => c + 1);
    } else {
      setMissed((prev) => [...prev, current]);
    }
    onRecordAnswer(current.word.id, current.direction, right);
  };

  const handleReveal = () => {
    if (!current || status !== 'idle') return;
    setStatus('revealed');
    setMissed((prev) => [...prev, current]);
    onRecordAnswer(current.word.id, current.direction, false);
  };

  const handleOverride = () => {
    if (!current || overridden || status !== 'wrong') return;
    setOverridden(true);
    setStatus('correct');
    setCorrectCount((c) => c + 1);
    setMissed((prev) => prev.filter((item) => item.key !== current.key));
    onOverrideCorrect(current.word.id, current.direction);
  };

  if (cards.length === 0) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-8 sm:p-12 text-center animate-enter">
        <h2 className="font-display text-3xl font-semibold text-ink">
          All words mastered here
        </h2>
        <p className="mt-3 text-sm text-muted max-w-md mx-auto">
          Switch back to all 12 words or try the opposite direction to keep
          building recall.
        </p>
        <button
          type="button"
          onClick={onSwitchToAll}
          className="mt-7 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
        >
          Practice All 12
        </button>
      </section>
    );
  }

  if (finished) {
    const pct = Math.round((correctCount / cards.length) * 100);
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-8 sm:p-10 animate-enter">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline">
          <div>
            <p className="text-xs font-semibold text-accent">
              Typing round complete
            </p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-ink tabular-nums">
              {correctCount} of {cards.length} correct
            </h2>
          </div>
          <p className="text-2xl font-semibold text-ink tabular-nums">{pct}%</p>
        </div>

        {missed.length > 0 && (
          <ul className="mt-6 divide-y divide-hairline border-t border-b border-hairline">
            {missed.map((entry) => (
              <li
                key={entry.key}
                className="py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div>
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
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => startRound()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            New Round
          </button>
          {missed.length > 0 && (
            <button
              type="button"
              onClick={() =>
                startRound(
                  Array.from(
                    new Map(missed.map((m) => [m.word.id, m.word])).values(),
                  ),
                )
              }
              className="px-5 py-2.5 text-sm font-semibold text-ink bg-canvas hover:bg-[#EBEDF2] rounded-lg transition-colors cursor-pointer"
            >
              Retry Missed ({missed.length})
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!current) return null;

  const promptText = getPromptText(current.word, current.direction);
  const answerText = getAnswerText(current.word, current.direction);
  const promptLang = current.direction === 'en-ru' ? 'en' : 'ru';
  const expectedLang = current.direction === 'en-ru' ? 'Russian' : 'English';
  const showPromptIpa = current.direction === 'en-ru' && settings.showIpa;

  return (
    <section
      key={current.key}
      className="bg-surface border border-hairline rounded-2xl p-6 sm:p-10 animate-enter"
    >
      <div className="flex items-center justify-between gap-4 text-xs text-muted">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-accent">
            Type in {expectedLang}
          </span>
          {settings.showPos && (
            <>
              <span aria-hidden="true">·</span>
              <span>{current.word.posLabel}</span>
            </>
          )}
        </div>
        <span className="tabular-nums font-medium">
          {index + 1} / {cards.length}
        </span>
      </div>

      <div className="mt-3 h-1 w-full bg-canvas rounded-full overflow-hidden">
        <div
          className="h-full bg-accent transition-transform duration-200 origin-left"
          style={{
            transform: `scaleX(${(index + (status !== 'idle' ? 1 : 0)) / cards.length})`,
          }}
        />
      </div>

      <div className="py-10 text-center">
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-ink tracking-tight">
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
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Listen
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-lg mx-auto">
        <label htmlFor="typing-answer" className="sr-only">
          Type the {expectedLang} translation
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            ref={inputRef}
            id="typing-answer"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={value}
            readOnly={status !== 'idle'}
            onChange={(e) => setValue(e.target.value)}
            placeholder={`Write the ${expectedLang} word...`}
            className={`flex-1 h-12 px-4 rounded-xl border text-base bg-surface text-ink placeholder:text-[#8A94A3] transition-colors ${
              status === 'correct'
                ? 'border-[#047857] bg-[#ECFDF5]'
                : status === 'wrong' || status === 'revealed'
                  ? 'border-[#B91C1C] bg-[#FEF2F2]'
                  : 'border-hairline focus:border-accent'
            }`}
          />
          <button
            type="submit"
            disabled={status === 'idle' && !value.trim()}
            className="h-12 px-6 rounded-xl text-sm font-semibold text-white bg-accent hover:bg-accent-hover disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            {status === 'idle' ? (
              'Check'
            ) : (
              <>
                {index + 1 >= cards.length ? 'Summary' : 'Next'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        {hintLevel > 0 && status === 'idle' && (
          <p className="mt-3 text-center font-mono text-sm tracking-wide text-accent">
            Hint: {buildHint(answerText, hintLevel)}
          </p>
        )}

        {status === 'idle' && (
          <div className="mt-4 flex items-center justify-center gap-5 text-xs font-medium text-muted">
            <button
              type="button"
              onClick={() => setHintLevel((lvl) => lvl + 1)}
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors cursor-pointer"
            >
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
              {hintLevel === 0 ? 'Show hint' : 'More letters'}
            </button>
            <button
              type="button"
              onClick={handleReveal}
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Reveal answer
            </button>
          </div>
        )}
      </form>

      {status !== 'idle' && (
        <div className="mt-8 pt-6 border-t border-hairline max-w-lg mx-auto animate-enter">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p
                className={`text-sm font-semibold flex items-center gap-1.5 ${
                  status === 'correct' ? 'text-[#047857]' : 'text-[#B91C1C]'
                }`}
              >
                {status === 'correct' ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {overridden ? 'Marked as correct' : 'Correct'}
                  </>
                ) : (
                  <>
                    <X className="h-4 w-4" aria-hidden="true" />
                    {status === 'revealed' ? 'Answer shown' : 'Not quite'}
                  </>
                )}
              </p>
              <p className="mt-1.5 text-base font-semibold text-ink">
                {current.word.en}{' '}
                <span className="font-ipa font-normal text-sm text-muted">
                  {current.word.ipa}
                </span>{' '}
                — {current.word.ru}
              </p>
              {current.word.note && (
                <p className="mt-0.5 text-xs text-muted">{current.word.note}</p>
              )}
              <p className="mt-2 text-sm text-muted">
                {current.word.exampleEn} ({current.word.exampleRu})
              </p>
            </div>
            {status === 'wrong' && (
              <button
                type="button"
                onClick={handleOverride}
                className="text-xs font-semibold text-muted hover:text-ink underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                I was right
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
