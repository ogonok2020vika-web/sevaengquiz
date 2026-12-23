import {Check, ChevronDown, Search, Volume2} from 'lucide-react';
import {useMemo, useState} from 'react';
import {PINK_WORDS} from '../data/words';
import type {WordProgress} from '../types';
import {speakWord} from '../utils/speech';
import {isWordMastered} from '../utils/storage';

interface WordListModeProps {
  progress: Record<string, WordProgress>;
  onToggleDirectionMastery: (
    wordId: string,
    direction: 'en-ru' | 'ru-en',
  ) => void;
  onOpenSource: () => void;
}

type ListFilter = 'all' | 'practice' | 'mastered';

export function WordListMode({
  progress,
  onToggleDirectionMastery,
  onOpenSource,
}: WordListModeProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ListFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PINK_WORDS.filter((word) => {
      const mastered = isWordMastered(progress[word.id]);
      if (filter === 'practice' && mastered) return false;
      if (filter === 'mastered' && !mastered) return false;
      if (!q) return true;
      return (
        word.en.toLowerCase().includes(q) ||
        word.ru.toLowerCase().includes(q) ||
        word.posLabel.toLowerCase().includes(q)
      );
    });
  }, [filter, progress, query]);

  return (
    <section className="bg-surface border border-hairline rounded-2xl overflow-hidden animate-enter">
      <div className="p-6 border-b border-hairline flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              Pink-highlighted words
            </h1>
            <p className="mt-1 text-sm text-muted">
              12 words from the uploaded page. Click any row to view an example
              sentence.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSource}
            className="text-xs font-semibold text-accent hover:text-accent-hover underline whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            Compare with photo
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search English or Russian..."
              aria-label="Search vocabulary list"
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-hairline bg-surface text-sm text-ink placeholder:text-[#8A94A3] focus:border-accent"
            />
          </div>

          <div
            role="group"
            aria-label="Filter word list"
            className="flex items-center gap-1 p-1 bg-canvas rounded-lg self-start sm:self-auto"
          >
            {(
              [
                {id: 'all', label: 'All (12)'},
                {id: 'practice', label: 'Practice'},
                {id: 'mastered', label: 'Mastered'},
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center text-sm text-muted">
          No words match your current search or filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline text-xs font-semibold text-muted bg-canvas/60">
                <th className="py-3 pl-6 pr-3">English</th>
                <th className="py-3 px-3">Russian</th>
                <th className="py-3 px-3 hidden sm:table-cell">Type</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">
                  EN → RU
                </th>
                <th className="py-3 px-3 text-center whitespace-nowrap">
                  RU → EN
                </th>
                <th className="py-3 pl-3 pr-6 text-right">Audio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((word) => {
                const p = progress[word.id];
                const enDone = Boolean(p?.enToRu.mastered);
                const ruDone = Boolean(p?.ruToEn.mastered);
                const isExpanded = expandedId === word.id;

                return (
                  <WordRow
                    key={word.id}
                    word={word}
                    enDone={enDone}
                    ruDone={ruDone}
                    isExpanded={isExpanded}
                    onToggleExpand={() =>
                      setExpandedId(isExpanded ? null : word.id)
                    }
                    onToggleEn={() =>
                      onToggleDirectionMastery(word.id, 'en-ru')
                    }
                    onToggleRu={() =>
                      onToggleDirectionMastery(word.id, 'ru-en')
                    }
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface WordRowProps {
  word: (typeof PINK_WORDS)[number];
  enDone: boolean;
  ruDone: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onToggleEn: () => void;
  onToggleRu: () => void;
}

function WordRow({
  word,
  enDone,
  ruDone,
  isExpanded,
  onToggleExpand,
  onToggleEn,
  onToggleRu,
}: WordRowProps) {
  return (
    <>
      <tr className="hover:bg-canvas/50 transition-colors">
        <td className="py-3.5 pl-6 pr-3">
          <button
            type="button"
            onClick={onToggleExpand}
            className="flex items-center gap-2 text-left group cursor-pointer"
          >
            <ChevronDown
              className={`h-4 w-4 text-muted transition-transform shrink-0 ${
                isExpanded ? 'rotate-180 text-accent' : ''
              }`}
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold text-ink group-hover:text-accent transition-colors">
                {word.en}
              </span>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <span className="font-ipa">{word.ipa}</span>
                {word.note && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{word.note}</span>
                  </>
                )}
              </div>
            </div>
          </button>
        </td>
        <td className="py-3.5 px-3 text-sm font-medium text-ink">{word.ru}</td>
        <td className="py-3.5 px-3 text-xs text-muted hidden sm:table-cell whitespace-nowrap">
          {word.posLabel}
        </td>
        <td className="py-3.5 px-3 text-center">
          <button
            type="button"
            onClick={onToggleEn}
            aria-label={`Mark ${word.en} to ${word.ru} as ${
              enDone ? 'needs practice' : 'mastered'
            }`}
            className={`inline-flex items-center justify-center h-8 w-8 rounded-lg border transition-colors cursor-pointer ${
              enDone
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                : 'bg-surface border-hairline text-muted hover:text-ink hover:bg-canvas'
            }`}
          >
            {enDone ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <span className="text-xs">—</span>
            )}
          </button>
        </td>
        <td className="py-3.5 px-3 text-center">
          <button
            type="button"
            onClick={onToggleRu}
            aria-label={`Mark ${word.ru} to ${word.en} as ${
              ruDone ? 'needs practice' : 'mastered'
            }`}
            className={`inline-flex items-center justify-center h-8 w-8 rounded-lg border transition-colors cursor-pointer ${
              ruDone
                ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                : 'bg-surface border-hairline text-muted hover:text-ink hover:bg-canvas'
            }`}
          >
            {ruDone ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <span className="text-xs">—</span>
            )}
          </button>
        </td>
        <td className="py-3.5 pl-3 pr-6 text-right">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => speakWord(word.en, 'en')}
              className="px-2 py-1.5 rounded-md text-xs font-medium text-muted hover:text-ink hover:bg-canvas transition-colors inline-flex items-center gap-1 cursor-pointer"
              aria-label={`Listen to ${word.en} in English`}
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              EN
            </button>
            <button
              type="button"
              onClick={() => speakWord(word.ru, 'ru')}
              className="px-2 py-1.5 rounded-md text-xs font-medium text-muted hover:text-ink hover:bg-canvas transition-colors inline-flex items-center gap-1 cursor-pointer"
              aria-label={`Listen to ${word.ru} in Russian`}
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              RU
            </button>
          </div>
        </td>
      </tr>
      {isExpanded && (
        <tr className="bg-canvas/40">
          <td colSpan={6} className="px-6 py-4 text-sm">
            <div className="pl-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-ink font-medium">{word.exampleEn}</p>
                <p className="text-muted text-xs mt-0.5">{word.exampleRu}</p>
              </div>
              <button
                type="button"
                onClick={() => speakWord(word.exampleEn, 'en')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent-hover self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Play sentence
              </button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
