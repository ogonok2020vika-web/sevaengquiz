import {RotateCcw} from 'lucide-react';
import {useState} from 'react';
import {PINK_WORDS} from '../data/words';
import type {
  AppSettings,
  DirectionMode,
  PoolFilter,
  WordProgress,
} from '../types';
import {
  countMasteredDirections,
  countMasteredWords,
  getPracticeWords,
} from '../utils/storage';

interface StudySidebarProps {
  directionMode: DirectionMode;
  onChangeDirection: (mode: DirectionMode) => void;
  poolFilter: PoolFilter;
  onChangePool: (pool: PoolFilter) => void;
  settings: AppSettings;
  onChangeSettings: (next: AppSettings) => void;
  progress: Record<string, WordProgress>;
  currentStreak: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  onResetProgress: () => void;
}

const DIRECTION_OPTIONS: Array<{id: DirectionMode; label: string}> = [
  {id: 'en-ru', label: 'EN → RU'},
  {id: 'ru-en', label: 'RU → EN'},
  {id: 'mixed', label: 'Mixed'},
];

export function StudySidebar({
  directionMode,
  onChangeDirection,
  poolFilter,
  onChangePool,
  settings,
  onChangeSettings,
  progress,
  currentStreak,
  bestStreak,
  totalAnswered,
  totalCorrect,
  onResetProgress,
}: StudySidebarProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const masteredWords = countMasteredWords(progress);
  const masteredDirections = countMasteredDirections(progress);
  const totalDirections = PINK_WORDS.length * 2;
  const practiceCount = getPracticeWords(
    PINK_WORDS,
    progress,
    directionMode,
  ).length;
  const accuracy =
    totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
  const masteryPct = Math.round((masteredDirections / totalDirections) * 100);

  return (
    <aside className="bg-surface border border-hairline rounded-2xl p-6 flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-semibold text-muted">Direction</span>
        <div
          role="group"
          aria-label="Translation direction"
          className="grid grid-cols-3 gap-1 p-1 bg-canvas rounded-lg"
        >
          {DIRECTION_OPTIONS.map((option) => {
            const active = directionMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChangeDirection(option.id)}
                className={`py-2 px-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-xs font-semibold text-muted">Word pool</span>
        <div
          role="group"
          aria-label="Word pool filter"
          className="grid grid-cols-2 gap-1 p-1 bg-canvas rounded-lg"
        >
          <button
            type="button"
            onClick={() => onChangePool('all')}
            className={`py-2 px-3 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              poolFilter === 'all'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink'
            }`}
          >
            All 12
          </button>
          <button
            type="button"
            onClick={() => onChangePool('practice')}
            className={`py-2 px-3 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              poolFilter === 'practice'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-muted hover:text-ink'
            }`}
          >
            <span className="tabular-nums">Practice ({practiceCount})</span>
          </button>
        </div>
      </div>

      <div className="h-px bg-hairline" />

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold text-muted">Mastery</span>
          <span className="text-sm font-semibold text-ink tabular-nums">
            {masteredWords} / {PINK_WORDS.length} words
          </span>
        </div>
        <div
          aria-label={`${masteryPct}% directions mastered`}
          className="h-2 w-full bg-canvas rounded-full overflow-hidden"
        >
          <div
            className="h-full bg-accent rounded-full transition-transform duration-300 origin-left"
            style={{transform: `scaleX(${masteredDirections / totalDirections})`}}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-muted tabular-nums">
          <span>
            {masteredDirections} of {totalDirections} pairs mastered
          </span>
          <span>{masteryPct}%</span>
        </div>
        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-hairline">
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-ink tabular-nums">
              {currentStreak}
            </span>
            <span className="text-xs text-muted">Streak</span>
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-ink tabular-nums">
              {bestStreak}
            </span>
            <span className="text-xs text-muted">Best</span>
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-ink tabular-nums">
              {totalAnswered > 0 ? `${accuracy}%` : '—'}
            </span>
            <span className="text-xs text-muted">Accuracy</span>
          </div>
        </div>
      </div>

      <div className="h-px bg-hairline" />

      <div className="flex flex-col gap-3">
        <span className="text-xs font-semibold text-muted">Study aids</span>
        <label className="flex items-center justify-between gap-3 text-sm text-ink cursor-pointer select-none">
          <span>Show pronunciation (IPA)</span>
          <input
            type="checkbox"
            checked={settings.showIpa}
            onChange={(e) =>
              onChangeSettings({...settings, showIpa: e.target.checked})
            }
            className="h-4 w-4 accent-[#C0266B] cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm text-ink cursor-pointer select-none">
          <span>Show part of speech</span>
          <input
            type="checkbox"
            checked={settings.showPos}
            onChange={(e) =>
              onChangeSettings({...settings, showPos: e.target.checked})
            }
            className="h-4 w-4 accent-[#C0266B] cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm text-ink cursor-pointer select-none">
          <span>Auto-play audio</span>
          <input
            type="checkbox"
            checked={settings.autoAudio}
            onChange={(e) =>
              onChangeSettings({...settings, autoAudio: e.target.checked})
            }
            className="h-4 w-4 accent-[#C0266B] cursor-pointer"
          />
        </label>
      </div>

      <div className="pt-2 border-t border-hairline">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ink transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset progress
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-ink font-medium">Clear saved scores?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="font-semibold text-[#B91C1C] hover:underline cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="font-medium text-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
