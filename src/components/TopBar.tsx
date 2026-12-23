import type {StudyMode} from '../types';

interface TopBarProps {
  activeMode: StudyMode;
  onSelectMode: (mode: StudyMode) => void;
  onOpenSource: () => void;
}

const NAV_ITEMS: Array<{id: StudyMode; label: string}> = [
  {id: 'quiz', label: 'Quiz'},
  {id: 'typing', label: 'Typing'},
  {id: 'flashcards', label: 'Flashcards'},
  {id: 'wordlist', label: 'Word List'},
];

export function TopBar({
  activeMode,
  onSelectMode,
  onOpenSource,
}: TopBarProps) {
  return (
    <header className="bg-surface border-b border-hairline">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onSelectMode('quiz')}
          className="font-display text-xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          Pink 12
        </button>

        <nav
          aria-label="Study modes"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.id)}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-ink font-semibold'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenSource}
          className="px-4 py-2 text-xs font-semibold text-white bg-accent hover:bg-accent-hover rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Source Page
        </button>
      </div>

      <nav
        aria-label="Study modes mobile"
        className="md:hidden border-t border-hairline px-4 flex items-center gap-1 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMode(item.id)}
              className={`relative px-3 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive ? 'text-accent font-semibold' : 'text-muted'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-[2px] bg-accent"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
