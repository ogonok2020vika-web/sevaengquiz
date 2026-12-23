import {ImageOff, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {PINK_WORDS} from '../data/words';

interface SourceModalProps {
  open: boolean;
  onClose: () => void;
}

const SOURCE_IMAGE_PATH = '/assets/aistudio/image_71799d08.png';

export function SourceModal({open, onClose}: SourceModalProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-hairline rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-hidden flex flex-col animate-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
          <div>
            <h2
              id="source-modal-title"
              className="font-display text-xl font-semibold text-ink"
            >
              Source textbook page
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Only the 12 words highlighted in pink are included in this quiz.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close source photo"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="bg-canvas border border-hairline rounded-xl overflow-hidden flex items-center justify-center min-h-[280px]">
            {!imageError ? (
              <img
                src={SOURCE_IMAGE_PATH}
                alt="Textbook vocabulary list with 12 words highlighted in pink"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-auto max-h-[62vh] object-contain"
              />
            ) : (
              <div className="p-8 text-center text-muted flex flex-col items-center gap-2">
                <ImageOff className="h-7 w-7" aria-hidden="true" />
                <span className="text-xs">
                  Source image preview unavailable.
                </span>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-muted mb-3">
              Extracted pink-highlighted words (12)
            </h3>
            <ol className="divide-y divide-hairline border-t border-b border-hairline">
              {PINK_WORDS.map((word, idx) => (
                <li
                  key={word.id}
                  className="py-2.5 flex items-baseline justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-xs text-muted tabular-nums mr-2">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-semibold text-ink">{word.en}</span>
                    <span className="ml-2 text-xs text-muted">({word.pos})</span>
                  </div>
                  <span className="text-ink shrink-0">{word.ru}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
