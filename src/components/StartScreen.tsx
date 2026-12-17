import type { SurveyAnswer } from '../game/types';
import type { AccountView } from '../backend/types';

interface StartScreenProps {
  preSurvey: SurveyAnswer;
  onChangePreSurvey: (answer: SurveyAnswer) => void;
  onStart: () => void;
  /** Backend wiring is optional so the screen still works standalone. */
  backendEnabled?: boolean;
  accountLabel?: string;
  isSignedIn?: boolean;
  onOpenAccount?: (view: AccountView) => void;
}

const SURVEY_OPTIONS: Array<{ value: Exclude<SurveyAnswer, null>; label: string }> = [
  { value: 'ya_selalu', label: 'Ya, selalu' },
  { value: 'kadang', label: 'Kadang-kadang' },
  { value: 'belum', label: 'Belum terbiasa' },
];

export function StartScreen({
  preSurvey,
  onChangePreSurvey,
  onStart,
  backendEnabled,
  accountLabel,
  isSignedIn,
  onOpenAccount,
}: StartScreenProps) {
  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden flex px-3 sm:px-6 pt-14 pb-5 sm:py-6 pointer-events-auto">
      <main className="relative m-auto w-full max-w-md bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-4 sm:px-8 pt-6 sm:pt-8 pb-5 sm:pb-7 hard-shadow sm:-rotate-1">
        <div
          className="tape-strip absolute -top-3 left-5 w-14 sm:w-16 h-5 sm:h-6 -rotate-12 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="tape-strip absolute -top-3 right-5 w-14 sm:w-16 h-5 sm:h-6 rotate-12 pointer-events-none"
          aria-hidden="true"
        />

        <div className="inline-block border-2 border-[#B4552D] text-[#B4552D] px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] -rotate-2 sm:-rotate-3 mb-2.5 sm:mb-3">
          Social Project &bull; Etika Profesi
        </div>

        <h1 className="font-hand text-4xl sm:text-6xl font-bold text-[#1E2420] leading-[0.95] tracking-tight">
          Tinggalkan yang Baik
        </h1>

        <p className="mt-1.5 sm:mt-2 text-sm sm:text-base font-bold text-[#2F5D3A]">
          Satu Hari di Kampus Raka
        </p>

        <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#525B54] leading-relaxed">
          Satu hari Senin biasa di kampus — dari Kantin Ten Meja 4, Taman
          Pendopo siang, sampai Ruang Kelas Gedung D yang kosong sore hari.
        </p>

        <div className="mt-4 sm:mt-5 pt-3.5 sm:pt-4 border-t-2 border-dashed border-[#C8BC9D]">
          <p className="text-xs font-bold text-[#1E2420] mb-2">
            Survei singkat (opsional): Biasa merapikan meja sebelum pergi?
          </p>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {SURVEY_OPTIONS.map((opt) => {
              const selected = preSurvey === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangePreSurvey(selected ? null : opt.value)}
                  className={`min-h-10 sm:min-h-11 px-1.5 sm:px-2 py-1.5 text-[11px] sm:text-xs leading-tight font-semibold border-2 border-[#1E2420] rounded-[3px] transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#2F5D3A] text-[#FFFDF5]'
                      : 'bg-[#FFFDF5] text-[#1E2420] hover:bg-[#EAE3D2]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {backendEnabled && onOpenAccount && (
          <div className="mt-4 pt-3.5 border-t-2 border-dashed border-[#C8BC9D]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAccount(isSignedIn ? 'profile' : 'auth')}
                className="min-h-8 px-2.5 py-1 text-[11px] sm:text-xs font-bold bg-[#FFFDF5] text-[#1E2420] border-2 border-[#1E2420] rounded-[3px] hover:bg-[#EAE3D2] active:translate-x-[1px] active:translate-y-[1px] transition-transform cursor-pointer"
              >
                {isSignedIn ? accountLabel ?? 'Profil' : 'Masuk'}
              </button>
              <button
                type="button"
                onClick={() => onOpenAccount('history')}
                className="min-h-8 px-2.5 py-1 text-[11px] sm:text-xs font-bold bg-[#FFFDF5] text-[#1E2420] border-2 border-[#1E2420] rounded-[3px] hover:bg-[#EAE3D2] active:translate-x-[1px] active:translate-y-[1px] transition-transform cursor-pointer"
              >
                Riwayat
              </button>
              <button
                type="button"
                onClick={() => onOpenAccount('leaderboard')}
                className="min-h-8 px-2.5 py-1 text-[11px] sm:text-xs font-bold bg-[#FFFDF5] text-[#1E2420] border-2 border-[#1E2420] rounded-[3px] hover:bg-[#EAE3D2] active:translate-x-[1px] active:translate-y-[1px] transition-transform cursor-pointer"
              >
                Peringkat
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          <span className="font-hand text-xl sm:text-2xl text-[#B4552D] -rotate-2 sm:-rotate-3 leading-none text-center sm:text-left">
            jangan lupa buang ya &rarr;
          </span>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onStart();
            }}
            className="w-full sm:w-auto min-h-11 sm:min-h-12 px-7 py-2.5 sm:py-3 bg-[#2F5D3A] text-[#FFFDF5] font-bold text-sm sm:text-base tracking-wide border-2 border-[#1E2420] rounded-[4px] hard-shadow hover:bg-[#23472C] hover:shadow-[4px_4px_0_#B4552D] active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer shrink-0"
          >
            Mulai Cerita
          </button>
        </div>
      </main>
    </div>
  );
}
