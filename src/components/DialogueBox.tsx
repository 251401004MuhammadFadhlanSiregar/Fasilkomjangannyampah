import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../game/audio';
import { CHARACTER_STYLES } from '../game/rules';
import type { DialogueChoiceOption, DialogueLine } from '../game/types';

interface DialogueBoxProps {
  line: DialogueLine;
  lineIndex: number;
  totalLines: number;
  onAdvance: () => void;
  onSelectChoice: (choice: DialogueChoiceOption) => void;
}

export function DialogueBox({
  line,
  lineIndex,
  totalLines,
  onAdvance,
  onSelectChoice,
}: DialogueBoxProps) {
  const [visibleChars, setVisibleChars] = useState(0);
  const timerRef = useRef<number | null>(null);
  const fullText = line.text;
  const isFinished = visibleChars >= fullText.length;
  const hasChoices = Boolean(line.choices && line.choices.length > 0);
  const speakerStyle = CHARACTER_STYLES[line.speaker];

  // Reset & run typewriter whenever line changes
  useEffect(() => {
    setVisibleChars(0);
    let idx = 0;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }
    timerRef.current = window.setInterval(() => {
      idx += 2;
      if (idx >= fullText.length) {
        setVisibleChars(fullText.length);
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
      } else {
        setVisibleChars(idx);
        if (idx % 6 === 0) {
          soundEngine.playTypeTick();
        }
      }
    }, 26);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [fullText, lineIndex]);

  const handleBoxAction = useCallback(() => {
    if (!isFinished) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setVisibleChars(fullText.length);
      return;
    }
    if (!hasChoices) {
      onAdvance();
    }
  }, [fullText.length, hasChoices, isFinished, onAdvance]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'INPUT'
      ) {
        return;
      }
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        handleBoxAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBoxAction]);

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between">
      {/* Subtle top letterbox bar during story scenes */}
      <div className="w-full h-3.5 sm:h-8 bg-[#1E2420] shrink-0" aria-hidden="true" />

      {/* Bottom story dialogue container + bottom letterbox bar */}
      <div className="w-full flex flex-col max-h-[calc(100dvh-28px)] justify-end">
        <div className="w-full max-w-3xl mx-auto px-2.5 sm:px-6 pb-2 sm:pb-4 pointer-events-auto">
          {/* Stacked left-aligned paper choice strips (only once typewriter finishes) */}
          {hasChoices && isFinished && line.choices && (
            <div
              className="mb-2 sm:mb-3 max-h-[42dvh] overflow-y-auto overscroll-contain pr-0.5 flex flex-col items-start gap-1.5 sm:gap-2"
              role="group"
              aria-label="Pilihan Dialog"
            >
              <span className="inline-block px-2 py-0.5 bg-[#F7F3E9] border-2 border-[#1E2420] text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#525B54] shrink-0">
                Pilih Respons Raka
              </span>
              {line.choices.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    (e.currentTarget as HTMLButtonElement).blur();
                    onSelectChoice(opt);
                  }}
                  className="w-full sm:w-auto max-w-2xl text-left min-h-10 sm:min-h-12 px-3 sm:px-4 py-2 sm:py-2.5 bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm text-[#1E2420] text-xs sm:text-[15px] leading-snug font-medium hover:translate-x-1.5 hover:bg-[#F7F3E9] active:translate-x-1 transition-transform cursor-pointer flex items-start gap-2 sm:gap-3 shrink-0"
                >
                  <span className="shrink-0 font-bold text-[#B4552D] mt-0.5">
                    {opt.id}.
                  </span>
                  <span>{opt.text}</span>
                </button>
              ))}
            </div>
          )}

          {/* Solid cream paper dialogue box */}
          <div
            onClick={handleBoxAction}
            role="button"
            tabIndex={0}
            aria-label="Lanjutkan dialog"
            className="relative bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[4px] px-3.5 sm:px-6 pt-4 sm:pt-5 pb-3 sm:pb-4 hard-shadow cursor-pointer select-none"
          >
            {/* Pasted-on colored paper character name label */}
            <div
              style={{
                backgroundColor: speakerStyle.labelBg,
                color: speakerStyle.labelText,
              }}
              className="absolute -top-3.5 sm:-top-4 left-3 sm:left-4 px-2.5 sm:px-3 py-0.5 sm:py-1 border-2 border-[#1E2420] -rotate-1 text-[11px] sm:text-sm font-bold tracking-wide"
            >
              {speakerStyle.name}
            </div>

            {/* Line counter in top-right corner */}
            <div className="absolute top-1.5 sm:top-2 right-2.5 sm:right-3 text-[10px] sm:text-[11px] font-semibold text-[#525B54] tabular-nums">
              {lineIndex + 1}/{totalLines}
            </div>

            <p
              className={`text-[13px] sm:text-base leading-relaxed text-[#1E2420] min-h-[2.6rem] sm:min-h-[3.25rem] max-h-[24dvh] overflow-y-auto pr-5 sm:pr-6 ${
                line.italic ? 'italic text-[#2B332E]' : 'font-normal'
              }`}
            >
              {fullText.slice(0, visibleChars)}
            </p>

            {/* Small blinking continue triangle ONLY when waiting to advance */}
            {isFinished && !hasChoices && (
              <div className="mt-1 flex items-center justify-end gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-semibold text-[#525B54]">
                <span>Lanjut</span>
                <span
                  className="dialogue-continue-tri inline-block w-0 h-0 border-l-[5px] sm:border-l-[6px] border-l-transparent border-r-[5px] sm:border-r-[6px] border-r-transparent border-t-[8px] sm:border-t-[9px] border-t-[#B4552D]"
                  aria-hidden="true"
                />
              </div>
            )}

            {!isFinished && (
              <div className="mt-1 flex justify-end text-[10px] sm:text-[11px] text-[#525B54]">
                <span className="sm:hidden">Ketuk untuk tampilkan penuh</span>
                <span className="hidden sm:inline">
                  Klik / Spasi untuk tampilkan penuh
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom letterbox bar with mobile safe-area support */}
        <div
          className="w-full min-h-3.5 sm:min-h-8 pb-[env(safe-area-inset-bottom)] bg-[#1E2420] shrink-0"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
