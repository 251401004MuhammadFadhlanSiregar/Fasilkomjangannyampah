import { CHAPTER_ETHICS_NOTES } from '../game/rules';
import type { ChapterChoiceRecord } from '../game/types';
import { AudioSlidersSection, type AudioControlsProps } from './AudioSettingsPanel';

interface NotebookFeedbackProps {
  chapterIndex: number;
  choiceRecord?: ChapterChoiceRecord;
  responsibilityScore: number;
  cleanlinessScore: number;
  onContinue: () => void;
}

export function NotebookFeedback({
  chapterIndex,
  choiceRecord,
  responsibilityScore,
  cleanlinessScore,
  onContinue,
}: NotebookFeedbackProps) {
  const noteSpec = CHAPTER_ETHICS_NOTES[chapterIndex] ?? CHAPTER_ETHICS_NOTES[0];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#1E2420]/55 overflow-y-auto flex px-3 pt-14 pb-5 sm:p-6 page-fade"
      role="dialog"
      aria-label={noteSpec.title}
    >
      <div className="relative m-auto w-full max-w-xl notebook-paper border-2 border-[#1E2420] rounded-[4px] hard-shadow pl-9 pr-4 sm:pl-16 sm:pr-8 py-5 sm:py-8">
        {/* Masking tape at top */}
        <div
          className="tape-strip absolute -top-3 left-1/2 -translate-x-1/2 w-20 sm:w-24 h-5 sm:h-6 -rotate-1 pointer-events-none"
          aria-hidden="true"
        />

        <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#525B54]">
          Catatan Etika Kampus
        </p>

        <h2 className="font-hand text-2xl sm:text-4xl font-bold text-[#1E2420] mt-1 leading-tight">
          {noteSpec.title}
        </h2>

        {choiceRecord && (
          <div className="mt-3 sm:mt-4 bg-[#F7F3E9] border-2 border-[#1E2420] px-3 sm:px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm text-[#1E2420]">
            <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-[#525B54] uppercase tracking-wider mb-1">
              <span>Pilihanmu di Bab Ini</span>
              <span
                className={
                  choiceRecord.scoreDelta >= 0 ? 'text-[#2F5D3A]' : 'text-[#B4552D]'
                }
              >
                {choiceRecord.scoreDelta >= 0 ? '+' : ''}
                {choiceRecord.scoreDelta} Skor
              </span>
            </div>
            <p className="leading-snug">{choiceRecord.reflectionNote}</p>
          </div>
        )}

        <p className="mt-3 sm:mt-4 text-[13px] sm:text-[15px] leading-6 sm:leading-7 text-[#1E2420]">
          {noteSpec.note}
        </p>

        <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-between gap-3 sm:gap-4 pt-3 border-t-2 border-dashed border-[#C8BC9D]">
          <div className="flex items-center gap-4 sm:gap-5">
            <div>
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#525B54]">
                Skor Tanggung Jawab
              </div>
              <div className="font-hand text-2xl sm:text-3xl font-bold text-[#2F5D3A] tabular-nums leading-none">
                {responsibilityScore}/100
              </div>
            </div>
            <div>
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#525B54]">
                Kebersihan
              </div>
              <div className="font-hand text-2xl sm:text-3xl font-bold text-[#1E2420] tabular-nums leading-none">
                {cleanlinessScore}%
              </div>
            </div>
          </div>

          <span className="font-hand text-lg sm:text-xl text-[#B4552D] -rotate-2">
            {noteSpec.marginNote}
          </span>
        </div>

        <div className="mt-4 sm:mt-6 flex justify-end">
          <button
            type="button"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onContinue();
            }}
            className="w-full sm:w-auto min-h-11 sm:min-h-12 px-7 py-2.5 bg-[#2F5D3A] text-[#FFFDF5] font-bold text-sm border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm hover:bg-[#23472C] active:translate-x-[2px] active:translate-y-[2px] transition-transform cursor-pointer"
          >
            {chapterIndex < 2 ? 'Lanjut ke Bab Berikutnya' : 'Lanjut ke Sore Hari'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps extends AudioControlsProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  musicVolume,
  sfxVolume,
  muted,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleMute,
  onPreviewSfx,
  graphicsQuality,
  onChangeGraphicsQuality,
  onResume,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#1E2420]/55 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-label="Permainan Dijeda"
    >
      <div className="relative w-full max-w-sm bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] p-5 sm:p-6 hard-shadow max-h-[90dvh] overflow-y-auto">
        <div
          className="tape-strip absolute -top-3 left-1/2 -translate-x-1/2 w-16 sm:w-20 h-5 sm:h-6 -rotate-2 pointer-events-none"
          aria-hidden="true"
        />

        <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#525B54]">
          Jeda
        </p>
        <h2 className="font-hand text-3xl sm:text-4xl font-bold text-[#1E2420] mt-0.5">
          Istirahat Sebentar
        </h2>
        <p className="text-xs sm:text-sm text-[#525B54] mt-1 leading-relaxed">
          Progres cerita dan spot yang sudah kamu bereskan tetap tersimpan.
        </p>

        <div className="mt-3.5 sm:mt-4 pt-3.5 sm:pt-4 border-t-2 border-dashed border-[#C8BC9D]">
          <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#525B54] mb-2.5 sm:mb-3">
            Pengaturan Audio &amp; Grafis
          </p>
          <AudioSlidersSection
            musicVolume={musicVolume}
            sfxVolume={sfxVolume}
            muted={muted}
            onChangeMusicVolume={onChangeMusicVolume}
            onChangeSfxVolume={onChangeSfxVolume}
            onToggleMute={onToggleMute}
            onPreviewSfx={onPreviewSfx}
            graphicsQuality={graphicsQuality}
            onChangeGraphicsQuality={onChangeGraphicsQuality}
          />
        </div>

        <div className="mt-4 sm:mt-5 pt-3.5 sm:pt-4 border-t-2 border-dashed border-[#C8BC9D] flex flex-col gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onResume();
            }}
            className="w-full min-h-11 sm:min-h-12 px-4 py-2 sm:py-2.5 bg-[#2F5D3A] text-[#FFFDF5] font-bold text-sm border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm hover:bg-[#23472C] cursor-pointer"
          >
            Lanjutkan Cerita
          </button>
          <button
            type="button"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onRestart();
            }}
            className="w-full min-h-11 sm:min-h-12 px-4 py-2 sm:py-2.5 bg-[#FFFDF5] text-[#1E2420] font-bold text-sm border-2 border-[#1E2420] rounded-[4px] hover:bg-[#EAE3D2] cursor-pointer"
          >
            Ulangi dari Awal
          </button>
          <button
            type="button"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onReturnTitle();
            }}
            className="w-full min-h-11 sm:min-h-12 px-4 py-2 sm:py-2.5 bg-[#FFFDF5] text-[#B4552D] font-bold text-sm border-2 border-[#1E2420] rounded-[4px] hover:bg-[#F3E5DC] cursor-pointer"
          >
            Kembali ke Poster Awal
          </button>
        </div>
      </div>
    </div>
  );
}
