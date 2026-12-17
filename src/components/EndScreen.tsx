import { useEffect, useState } from 'react';
import { soundEngine } from '../game/audio';
import {
  REAL_WORLD_CHALLENGE_TEXT,
  computeGrade,
  formatReflectionReport,
  formatSurveyLabel,
} from '../game/rules';
import type {
  ChapterChoiceRecord,
  ReflectionAnswers,
  SurveyAnswer,
} from '../game/types';
import type { AccountView, GameSaveState } from '../backend/types';
import { MINI_BUTTON_CLASS, Spinner } from './account/ui';

interface EndScreenProps {
  responsibilityScore: number;
  cleanlinessScore: number;
  completedSpots: number;
  totalSpots: number;
  streakBonuses: number;
  choices: ChapterChoiceRecord[];
  preSurvey: SurveyAnswer;
  postSurvey: SurveyAnswer;
  reflections: ReflectionAnswers;
  onChangePostSurvey: (answer: SurveyAnswer) => void;
  onChangeReflections: (next: ReflectionAnswers) => void;
  onPlayAgain: () => void;
  saveState?: GameSaveState;
  pendingGuestSave?: boolean;
  onOpenAccount?: (view: AccountView) => void;
}

const POST_SURVEY_OPTIONS: Array<{
  value: Exclude<SurveyAnswer, null>;
  label: string;
}> = [
  { value: 'ya_selalu', label: 'Ya, akan selalu merapikan' },
  { value: 'kadang', label: 'Akan berusaha lebih rutin' },
  { value: 'belum', label: 'Belum yakin' },
];

export function EndScreen({
  responsibilityScore,
  cleanlinessScore,
  completedSpots,
  totalSpots,
  streakBonuses,
  choices,
  preSurvey,
  postSurvey,
  reflections,
  onChangePostSurvey,
  onChangeReflections,
  onPlayAgain,
  saveState,
  pendingGuestSave,
  onOpenAccount,
}: EndScreenProps) {
  const [copied, setCopied] = useState(false);
  const grade = computeGrade(responsibilityScore);

  useEffect(() => {
    soundEngine.playStampThud();
  }, []);

  const handleCopyReport = async () => {
    const report = formatReflectionReport({
      responsibilityScore,
      cleanlinessScore,
      grade,
      completedSpots,
      totalSpots,
      streakBonuses,
      choices,
      preSurvey,
      postSurvey,
      reflections,
    });
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#E8E1D1] overflow-y-auto px-2.5 sm:px-6 pt-4 sm:py-10 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <article className="relative mx-auto w-full max-w-3xl bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] hard-shadow px-4 sm:px-9 py-5 sm:py-9">
        <div
          className="tape-strip absolute -top-3 left-6 sm:left-8 w-16 sm:w-20 h-5 sm:h-6 -rotate-2 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="tape-strip absolute -top-3 right-6 sm:right-8 w-16 sm:w-20 h-5 sm:h-6 rotate-2 pointer-events-none"
          aria-hidden="true"
        />

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-5 pb-5 sm:pb-6 border-b-2 border-[#1E2420]">
          <div>
            <p className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#525B54]">
              Lembar Hasil &middot; Social Project Etika Profesi
            </p>
            <h1 className="font-hand text-3xl sm:text-5xl font-bold text-[#1E2420] mt-1 leading-none">
              Satu Hari di Kampus Raka
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-[#1E2420] max-w-md leading-relaxed">
              {grade.description}
            </p>
          </div>

          <div className="self-start sm:self-center shrink-0 stamp-landing border-[3px] border-[#B4552D] px-3 sm:px-4 py-1.5 sm:py-2.5 text-center text-[#B4552D] bg-[#F7F3E9]">
            <div className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.22em]">
              Peringkat
            </div>
            <div className="font-hand text-5xl sm:text-6xl font-bold leading-none -my-1">
              {grade.grade}
            </div>
            <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wide mt-1">
              {grade.title}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 py-4 sm:py-5 border-b-2 border-dashed border-[#C8BC9D]">
          <div className="bg-[#FFFDF5] border-2 border-[#1E2420] p-2 sm:p-3">
            <div className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#525B54] leading-tight">
              Tanggung Jawab
            </div>
            <div className="font-hand text-2xl sm:text-4xl font-bold text-[#2F5D3A] tabular-nums leading-none mt-1">
              {responsibilityScore}
              <span className="text-[11px] sm:text-sm font-sans font-semibold text-[#525B54]">
                /100
              </span>
            </div>
          </div>

          <div className="bg-[#FFFDF5] border-2 border-[#1E2420] p-2 sm:p-3">
            <div className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#525B54] leading-tight">
              Kebersihan
            </div>
            <div className="font-hand text-2xl sm:text-4xl font-bold text-[#1E2420] tabular-nums leading-none mt-1">
              {cleanlinessScore}%
            </div>
          </div>

          <div className="bg-[#FFFDF5] border-2 border-[#1E2420] p-2 sm:p-3">
            <div className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-[#525B54] leading-tight">
              Spot Tuntas
            </div>
            <div className="font-hand text-2xl sm:text-4xl font-bold text-[#1E2420] tabular-nums leading-none mt-1">
              {completedSpots}/{totalSpots}
            </div>
            <div className="text-[9px] sm:text-[11px] text-[#525B54] tabular-nums leading-tight mt-0.5">
              {streakBonuses}x Sekaligus
            </div>
          </div>
        </div>

        <section className="mt-6">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#525B54] mb-3">
            Catatan Cerita &amp; Pilihanmu Hari Ini
          </h2>

          <div className="border-2 border-[#1E2420] bg-[#FFFDF5] divide-y-2 divide-[#1E2420]">
            {choices.length === 0 ? (
              <p className="p-4 text-sm text-[#525B54]">
                Belum ada catatan pilihan bab.
              </p>
            ) : (
              choices.map((rec) => (
                <div
                  key={`${rec.chapterIndex}-${rec.choiceId}`}
                  className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#2F5D3A]">
                      <span>{rec.chapterTitle}</span>
                      <span className="text-[#525B54]">&middot; {rec.zoneLabel}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#1E2420] leading-snug">
                      {rec.reflectionNote}
                    </p>
                    <p className="mt-1 text-xs text-[#525B54] leading-relaxed">
                      {rec.ethicsNote}
                    </p>
                  </div>
                  <div
                    className={`shrink-0 text-xs font-extrabold tabular-nums px-2 py-1 border border-[#1E2420] self-start ${
                      rec.scoreDelta >= 0
                        ? 'bg-[#EAF3EC] text-[#2F5D3A]'
                        : 'bg-[#FAECE5] text-[#B4552D]'
                    }`}
                  >
                    Pilihan {rec.choiceId} ({rec.scoreDelta >= 0 ? '+' : ''}
                    {rec.scoreDelta})
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="mt-6 bg-[#FFFDF5] border-2 border-[#1E2420] border-l-[6px] border-l-[#B4552D] p-4 sm:p-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#B4552D]">
            Tantangan Nyata Hari Ini
          </p>
          <p className="mt-1.5 text-sm sm:text-[15px] font-semibold text-[#1E2420] leading-relaxed">
            {REAL_WORLD_CHALLENGE_TEXT}
          </p>
        </section>

        <section className="mt-6 pt-5 border-t-2 border-dashed border-[#C8BC9D]">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#525B54]">
            Survei Kesadaran (Sebelum &amp; Sesudah)
          </h2>
          <p className="text-xs text-[#525B54] mt-1">
            Jawaban sebelum bermain:{' '}
            <strong className="text-[#1E2420]">
              {formatSurveyLabel(preSurvey)}
            </strong>
          </p>
          <p className="text-sm font-bold text-[#1E2420] mt-3 mb-2">
            Setelah mengikuti hari Raka di kampus, apakah kamu akan merapikan
            meja/area sebelum pergi?
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {POST_SURVEY_OPTIONS.map((opt) => {
              const selected = postSurvey === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangePostSurvey(selected ? null : opt.value)}
                  className={`min-h-11 px-3 py-2 text-xs font-semibold border-2 border-[#1E2420] rounded-[3px] cursor-pointer ${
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
        </section>

        <section className="mt-6 pt-5 border-t-2 border-dashed border-[#C8BC9D]">
          <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#525B54] mb-3">
            Lembar Refleksi Personal
          </h2>
          <div className="space-y-3.5">
            <label className="block">
              <span className="block text-xs sm:text-sm font-bold text-[#1E2420] mb-1">
                1. Apa yang kamu rasakan saat membereskan tempat yang ditinggalkan orang lain?
              </span>
              <textarea
                rows={2}
                value={reflections.feelingOthersTrash}
                onChange={(e) =>
                  onChangeReflections({
                    ...reflections,
                    feelingOthersTrash: e.target.value,
                  })
                }
                placeholder="Tulis jawaban singkatmu di sini..."
                className="w-full bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[3px] px-3 py-2 text-sm text-[#1E2420] placeholder:text-[#7D857F] focus:outline-none focus:border-[#2F5D3A]"
              />
            </label>

            <label className="block">
              <span className="block text-xs sm:text-sm font-bold text-[#1E2420] mb-1">
                2. Apa satu kebiasaan merapikan tempat yang akan kamu ubah mulai hari ini?
              </span>
              <textarea
                rows={2}
                value={reflections.habitToChange}
                onChange={(e) =>
                  onChangeReflections({
                    ...reflections,
                    habitToChange: e.target.value,
                  })
                }
                placeholder="Misalnya: balikin nampan dan rapikan kursi setiap selesai makan..."
                className="w-full bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[3px] px-3 py-2 text-sm text-[#1E2420] placeholder:text-[#7D857F] focus:outline-none focus:border-[#2F5D3A]"
              />
            </label>

            <label className="block">
              <span className="block text-xs sm:text-sm font-bold text-[#1E2420] mb-1">
                3. Kenapa kebersihan dan kerapian fasilitas bersama adalah tanggung jawab
                pengguna?
              </span>
              <textarea
                rows={2}
                value={reflections.whyUserResponsibility}
                onChange={(e) =>
                  onChangeReflections({
                    ...reflections,
                    whyUserResponsibility: e.target.value,
                  })
                }
                placeholder="Tulis pendapatmu..."
                className="w-full bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[3px] px-3 py-2 text-sm text-[#1E2420] placeholder:text-[#7D857F] focus:outline-none focus:border-[#2F5D3A]"
              />
            </label>
          </div>
        </section>

        <div className="mt-7 pt-5 border-t-2 border-[#1E2420] flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3">
          {saveState && saveState !== 'disabled' && (
            <div
              aria-live="polite"
              className="w-full flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold"
            >
              {saveState === 'saved' && (
                <>
                  <span className="text-[#2F5D3A]">✓ Hasil tersimpan</span>
                  {onOpenAccount && (
                    <button
                      type="button"
                      onClick={() => onOpenAccount('history')}
                      className={MINI_BUTTON_CLASS}
                    >
                      Lihat Riwayat
                    </button>
                  )}
                </>
              )}

              {saveState === 'saving' && (
                <Spinner label="Menyimpan hasil…" compact />
              )}

              {saveState === 'guest' && (
                <>
                  <span className="text-[#525B54]">Main sebagai tamu</span>
                  {onOpenAccount && (
                    <button
                      type="button"
                      onClick={() => onOpenAccount('auth')}
                      className={MINI_BUTTON_CLASS}
                    >
                      Masuk untuk menyimpan hasil
                    </button>
                  )}
                  {pendingGuestSave && (
                    <span className="text-[#B4552D]">
                      Hasil sebelumnya menunggu untuk disimpan setelah masuk.
                    </span>
                  )}
                </>
              )}

              {saveState === 'error' && (
                <>
                  <span className="text-[#B4552D]">Gagal menyimpan hasil.</span>
                  {onOpenAccount && (
                    <button
                      type="button"
                      onClick={() => onOpenAccount('history')}
                      className={MINI_BUTTON_CLASS}
                    >
                      Buka Riwayat
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleCopyReport}
            className="min-h-12 px-5 py-2.5 bg-[#FFFDF5] text-[#1E2420] font-bold text-sm border-2 border-[#1E2420] rounded-[4px] hover:bg-[#EAE3D2] cursor-pointer"
          >
            {copied ? 'Tersalin ke Clipboard!' : 'Salin Hasil & Refleksi'}
          </button>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onPlayAgain();
            }}
            className="min-h-12 px-8 py-2.5 bg-[#2F5D3A] text-[#FFFDF5] font-bold text-sm border-2 border-[#1E2420] rounded-[4px] hard-shadow hover:bg-[#23472C] active:translate-x-[2px] active:translate-y-[2px] cursor-pointer"
          >
            Main Lagi
          </button>
        </div>
      </article>
    </div>
  );
}
