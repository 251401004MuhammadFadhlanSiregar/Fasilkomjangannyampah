import { useEffect, useState } from 'react';
import type { SpotProgressInfo } from '../game/types';

interface SpotChecklistNoteProps {
  spot: SpotProgressInfo;
}

export function SpotChecklistNote({ spot }: SpotChecklistNoteProps) {
  const [mobileCollapsed, setMobileCollapsed] = useState(false);

  // Auto-expand briefly when a spot is completed so the BERES stamp is clearly seen
  useEffect(() => {
    if (spot.completed) {
      setMobileCollapsed(false);
    }
  }, [spot.completed, spot.spotId]);

  return (
    <aside
      data-spot-note={spot.spotId}
      data-spot-completed={spot.completed ? 'true' : 'false'}
      data-spot-streak={spot.earnedStreakBonus ? 'true' : 'false'}
      aria-label={`Daftar bereskan ${spot.spotName}`}
      className="fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+78px)] [@media(max-height:460px)]:bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+70px)] right-[max(0.625rem,env(safe-area-inset-right))] lg:bottom-4 lg:right-4 z-25 w-[166px] sm:w-[186px] lg:w-[288px] pointer-events-auto lg:pointer-events-none select-none page-fade"
    >
      <div className="relative bg-[#F7F3E9]/95 lg:bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-2.5 py-1.5 lg:px-3.5 lg:py-3 hard-shadow-sm lg:rotate-[0.8deg]">
        <div
          className="hidden lg:block tape-strip absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 -rotate-2"
          aria-hidden="true"
        />

        {/* Interactive collapse toggle on mobile; static heading on desktop */}
        <button
          type="button"
          onClick={(e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            setMobileCollapsed((prev) => !prev);
          }}
          aria-expanded={!mobileCollapsed}
          className={`w-full text-left flex items-center lg:items-baseline justify-between gap-1.5 lg:gap-2 cursor-pointer lg:cursor-default ${
            mobileCollapsed
              ? 'lg:border-b lg:border-dashed lg:border-[#C8BC9D] lg:pb-1.5'
              : 'border-b border-dashed border-[#C8BC9D] pb-1 lg:pb-1.5'
          }`}
        >
          <div className="min-w-0">
            <div className="hidden lg:block text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#525B54]">
              Bereskan Spot
            </div>
            <h3 className="font-hand text-[17px] lg:text-[26px] font-bold text-[#1E2420] leading-tight lg:leading-none truncate">
              {spot.spotName}
            </h3>
          </div>
          <span className="flex items-center gap-1 shrink-0">
            <span className="text-[10px] lg:text-[11px] font-extrabold text-[#2F5D3A] tabular-nums">
              {spot.doneActions}/{spot.totalActions}
            </span>
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`lg:hidden w-3 h-3 text-[#525B54] transition-transform ${
                mobileCollapsed ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            >
              <path d="M4 6l4 4 4-4" />
            </svg>
          </span>
        </button>

        <div className={mobileCollapsed ? 'hidden lg:block' : 'block'}>
          <ul className="mt-1.5 lg:mt-2 space-y-1 lg:space-y-1.5">
            {spot.rows.map((row) => (
              <li
                key={row.key}
                className={`flex items-center justify-between gap-1.5 lg:gap-2 text-[10px] lg:text-xs leading-tight lg:leading-snug ${
                  row.completed
                    ? 'text-[#525B54] line-through'
                    : 'text-[#1E2420] font-semibold'
                }`}
              >
                <span className="flex items-center gap-1.5 lg:gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`w-3 h-3 lg:w-4 lg:h-4 shrink-0 border-[1.5px] lg:border-2 border-[#1E2420] flex items-center justify-center ${
                      row.completed
                        ? 'bg-[#2F5D3A] text-[#FFFDF5]'
                        : 'bg-[#FFFDF5]'
                    }`}
                  >
                    {row.completed && (
                      <svg
                        viewBox="0 0 12 12"
                        className="w-2.5 h-2.5 lg:w-3 lg:h-3"
                        fill="none"
                      >
                        <path
                          d="M2.2 6.2 4.8 8.8 9.8 3.2"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <span className="truncate">{row.label}</span>
                </span>
                {row.totalCount > 1 && (
                  <span className="text-[10px] lg:text-[11px] font-bold tabular-nums shrink-0">
                    ({row.doneCount}/{row.totalCount})
                  </span>
                )}
              </li>
            ))}
          </ul>

          {spot.completed && (
            <div className="mt-1.5 lg:mt-2.5 pt-1.5 lg:pt-2 border-t border-dashed border-[#C8BC9D] flex items-center justify-between gap-1.5 lg:gap-2">
              <span className="stamp-landing inline-block border-2 lg:border-[2.5px] border-[#B4552D] px-1.5 lg:px-2 py-0.5 text-[10px] lg:text-xs font-extrabold uppercase tracking-[0.14em] text-[#B4552D] bg-[#FFFDF5] -rotate-3">
                BERES ✓
              </span>
              {spot.earnedStreakBonus && (
                <span className="font-hand text-sm lg:text-lg font-bold text-[#2F5D3A] leading-none">
                  <span className="lg:hidden">+10 Sekaligus</span>
                  <span className="hidden lg:inline">Beres Sekaligus +10</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
