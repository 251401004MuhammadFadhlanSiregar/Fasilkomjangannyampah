import type { SurveyAnswer } from '../game/types';

interface StartScreenProps {
  preSurvey: SurveyAnswer;
  onChangePreSurvey: (answer: SurveyAnswer) => void;
  onStart: () => void;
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
}: StartScreenProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 pointer-events-none">
      <main className="relative pointer-events-auto w-full max-w-md bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-6 sm:px-8 pt-8 pb-7 hard-shadow -rotate-1">
        <div
          className="tape-strip absolute -top-3.5 left-5 w-16 h-6 -rotate-12 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="tape-strip absolute -top-3.5 right-5 w-16 h-6 rotate-12 pointer-events-none"
          aria-hidden="true"
        />

        <div className="inline-block border-2 border-[#B4552D] text-[#B4552D] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.14em] -rotate-3 mb-3">
          Social Project &bull; Etika Profesi
        </div>

        <h1 className="font-hand text-5xl sm:text-6xl font-bold text-[#1E2420] leading-[0.95] tracking-tight">
          Tinggalkan yang Baik
        </h1>

        <p className="mt-2 text-sm sm:text-base font-bold text-[#2F5D3A]">
          Satu Hari di Kampus Raka
        </p>

        <p className="mt-2 text-xs sm:text-sm text-[#525B54] leading-relaxed">
          Satu hari Senin biasa di kampus — dari Kantin Ten Meja 4, Taman
          Pendopo siang, sampai Ruang Kelas Gedung D yang kosong sore hari.
        </p>

        <div className="mt-5 pt-4 border-t-2 border-dashed border-[#C8BC9D]">
          <p className="text-xs font-bold text-[#1E2420] mb-2">
            Survei singkat (opsional): Biasa merapikan meja sebelum pergi?
          </p>
          <div className="grid grid-cols-3 gap-2">
            {SURVEY_OPTIONS.map((opt) => {
              const selected = preSurvey === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangePreSurvey(selected ? null : opt.value)}
                  className={`min-h-11 px-2 py-1.5 text-xs font-semibold border-2 border-[#1E2420] rounded-[3px] transition-colors cursor-pointer ${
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

        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="font-hand text-xl sm:text-2xl text-[#B4552D] -rotate-3 leading-none">
            jangan lupa buang ya &rarr;
          </span>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onStart();
            }}
            className="min-h-12 px-7 py-3 bg-[#2F5D3A] text-[#FFFDF5] font-bold text-sm sm:text-base tracking-wide border-2 border-[#1E2420] rounded-[4px] hard-shadow hover:bg-[#23472C] hover:shadow-[4px_4px_0_#B4552D] active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer shrink-0"
          >
            Mulai Cerita
          </button>
        </div>
      </main>
    </div>
  );
}
