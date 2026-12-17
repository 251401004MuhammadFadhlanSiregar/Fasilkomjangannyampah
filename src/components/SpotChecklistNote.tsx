import type { SpotProgressInfo } from '../game/types';

interface SpotChecklistNoteProps {
  spot: SpotProgressInfo;
}

export function SpotChecklistNote({ spot }: SpotChecklistNoteProps) {
  return (
    <aside
      data-spot-note={spot.spotId}
      data-spot-completed={spot.completed ? 'true' : 'false'}
      data-spot-streak={spot.earnedStreakBonus ? 'true' : 'false'}
      aria-label={`Daftar bereskan ${spot.spotName}`}
      className="fixed bottom-36 right-3 sm:right-4 lg:bottom-4 lg:right-4 z-25 w-[224px] sm:w-[272px] lg:w-[288px] pointer-events-none select-none page-fade"
    >
      <div className="relative bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-3.5 py-3 hard-shadow-sm rotate-[0.8deg]">
        <div
          className="tape-strip absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 -rotate-2"
          aria-hidden="true"
        />

        <div className="flex items-baseline justify-between gap-2 border-b border-dashed border-[#C8BC9D] pb-1.5">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#525B54]">
              Bereskan Spot
            </div>
            <h3 className="font-hand text-2xl sm:text-[26px] font-bold text-[#1E2420] leading-none truncate">
              {spot.spotName}
            </h3>
          </div>
          <span className="text-[11px] font-bold text-[#2F5D3A] tabular-nums shrink-0">
            {spot.doneActions}/{spot.totalActions}
          </span>
        </div>

        <ul className="mt-2 space-y-1.5">
          {spot.rows.map((row) => (
            <li
              key={row.key}
              className={`flex items-center justify-between gap-2 text-xs leading-snug ${
                row.completed ? 'text-[#525B54] line-through' : 'text-[#1E2420] font-semibold'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 border-2 border-[#1E2420] flex items-center justify-center ${
                    row.completed ? 'bg-[#2F5D3A] text-[#FFFDF5]' : 'bg-[#FFFDF5]'
                  }`}
                >
                  {row.completed && (
                    <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none">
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
                <span className="text-[11px] font-bold tabular-nums shrink-0">
                  ({row.doneCount}/{row.totalCount})
                </span>
              )}
            </li>
          ))}
        </ul>

        {spot.completed && (
          <div className="mt-2.5 pt-2 border-t border-dashed border-[#C8BC9D] flex items-center justify-between gap-2">
            <span className="stamp-landing inline-block border-[2.5px] border-[#B4552D] px-2 py-0.5 text-xs font-extrabold uppercase tracking-[0.16em] text-[#B4552D] bg-[#FFFDF5] -rotate-3">
              BERES ✓
            </span>
            {spot.earnedStreakBonus && (
              <span className="font-hand text-lg font-bold text-[#2F5D3A] leading-none">
                Beres Sekaligus +10
              </span>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
