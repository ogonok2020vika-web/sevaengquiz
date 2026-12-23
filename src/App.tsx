import {useCallback, useEffect, useState} from 'react';
import {FlashcardsMode} from './components/FlashcardsMode';
import {QuizMode} from './components/QuizMode';
import {SourceModal} from './components/SourceModal';
import {StudySidebar} from './components/StudySidebar';
import {TopBar} from './components/TopBar';
import {TypingMode} from './components/TypingMode';
import {WordListMode} from './components/WordListMode';
import type {
  AppSettings,
  DirectionMode,
  PersistedState,
  PoolFilter,
  QuizDirection,
  StudyMode,
} from './types';
import {
  applyAnswerToState,
  createEmptyWordProgress,
  createInitialState,
  getDirectionKey,
  loadState,
  saveState,
} from './utils/storage';

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeMode, setActiveMode] = useState<StudyMode>('quiz');
  const [sourceOpen, setSourceOpen] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const handleRecordAnswer = useCallback(
    (wordId: string, direction: QuizDirection, isCorrect: boolean) => {
      setState((prev) =>
        applyAnswerToState(prev, wordId, direction, isCorrect),
      );
    },
    [],
  );

  const handleOverrideCorrect = useCallback(
    (wordId: string, direction: QuizDirection) => {
      setState((prev) => {
        const dirKey = getDirectionKey(direction);
        const word = prev.progress[wordId] ?? createEmptyWordProgress();
        const dir = word[dirKey];
        const nextStreak = prev.currentStreak + 1;
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [wordId]: {
              ...word,
              [dirKey]: {
                ...dir,
                wrong: Math.max(0, dir.wrong - 1),
                correct: dir.correct + 1,
                streak: dir.streak + 1,
                mastered: dir.mastered || dir.streak + 1 >= 2,
              },
            },
          },
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          totalCorrect: prev.totalCorrect + 1,
        };
      });
    },
    [],
  );

  const handleMarkFlashcard = useCallback(
    (wordId: string, direction: QuizDirection, known: boolean) => {
      setState((prev) => {
        const dirKey = getDirectionKey(direction);
        const word = prev.progress[wordId] ?? createEmptyWordProgress();
        const dir = word[dirKey];
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [wordId]: {
              ...word,
              [dirKey]: {
                ...dir,
                correct: dir.correct + (known ? 1 : 0),
                wrong: dir.wrong + (known ? 0 : 1),
                streak: known ? Math.max(dir.streak + 1, 2) : 0,
                mastered: known,
              },
            },
          },
        };
      });
    },
    [],
  );

  const handleToggleDirectionMastery = useCallback(
    (wordId: string, direction: QuizDirection) => {
      setState((prev) => {
        const dirKey = getDirectionKey(direction);
        const word = prev.progress[wordId] ?? createEmptyWordProgress();
        const dir = word[dirKey];
        const nextMastered = !dir.mastered;
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [wordId]: {
              ...word,
              [dirKey]: {
                ...dir,
                mastered: nextMastered,
                streak: nextMastered ? Math.max(dir.streak, 2) : 0,
              },
            },
          },
        };
      });
    },
    [],
  );

  const handleChangeDirection = useCallback((directionMode: DirectionMode) => {
    setState((prev) => ({...prev, directionMode}));
  }, []);

  const handleChangePool = useCallback((poolFilter: PoolFilter) => {
    setState((prev) => ({...prev, poolFilter}));
  }, []);

  const handleChangeSettings = useCallback((settings: AppSettings) => {
    setState((prev) => ({...prev, settings}));
  }, []);

  const handleResetProgress = useCallback(() => {
    setState((prev) => ({
      ...createInitialState(),
      directionMode: prev.directionMode,
      poolFilter: 'all',
      settings: prev.settings,
    }));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <TopBar
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        onOpenSource={() => setSourceOpen(true)}
      />

      <main className="flex-1 max-w-[1160px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeMode === 'wordlist' ? (
          <WordListMode
            progress={state.progress}
            onToggleDirectionMastery={handleToggleDirectionMastery}
            onOpenSource={() => setSourceOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-6 items-start">
            <div className="min-w-0">
              {activeMode === 'quiz' && (
                <QuizMode
                  directionMode={state.directionMode}
                  poolFilter={state.poolFilter}
                  settings={state.settings}
                  progress={state.progress}
                  onRecordAnswer={handleRecordAnswer}
                  onSwitchDirection={handleChangeDirection}
                  onSwitchToAll={() => handleChangePool('all')}
                />
              )}

              {activeMode === 'typing' && (
                <TypingMode
                  directionMode={state.directionMode}
                  poolFilter={state.poolFilter}
                  settings={state.settings}
                  progress={state.progress}
                  onRecordAnswer={handleRecordAnswer}
                  onOverrideCorrect={handleOverrideCorrect}
                  onSwitchToAll={() => handleChangePool('all')}
                />
              )}

              {activeMode === 'flashcards' && (
                <FlashcardsMode
                  directionMode={state.directionMode}
                  poolFilter={state.poolFilter}
                  settings={state.settings}
                  progress={state.progress}
                  onMarkCard={handleMarkFlashcard}
                  onSwitchToAll={() => handleChangePool('all')}
                />
              )}
            </div>

            <StudySidebar
              directionMode={state.directionMode}
              onChangeDirection={handleChangeDirection}
              poolFilter={state.poolFilter}
              onChangePool={handleChangePool}
              settings={state.settings}
              onChangeSettings={handleChangeSettings}
              progress={state.progress}
              currentStreak={state.currentStreak}
              bestStreak={state.bestStreak}
              totalAnswered={state.totalAnswered}
              totalCorrect={state.totalCorrect}
              onResetProgress={handleResetProgress}
            />
          </div>
        )}
      </main>

      <footer className="max-w-[1160px] w-full mx-auto px-4 sm:px-6 pb-8 text-xs text-muted flex flex-wrap items-center justify-between gap-2">
        <span>12 pink-highlighted words · English ↔ Russian</span>
        <span>Progress saves automatically in this browser</span>
      </footer>

      <SourceModal open={sourceOpen} onClose={() => setSourceOpen(false)} />
    </div>
  );
}
