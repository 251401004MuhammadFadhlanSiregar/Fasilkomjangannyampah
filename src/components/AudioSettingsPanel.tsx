import { useEffect, useId, useRef, useState } from 'react';
import { percentToVolume, volumeToPercent } from '../game/rules';
import {
  GRAPHICS_QUALITY_OPTIONS,
  type GraphicsQuality,
} from '../game/worldEnhancements';

export interface AudioControlsProps {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  onChangeMusicVolume: (volume: number) => void;
  onChangeSfxVolume: (volume: number) => void;
  onToggleMute: () => void;
  onPreviewSfx?: () => void;
  graphicsQuality?: GraphicsQuality;
  onChangeGraphicsQuality?: (quality: GraphicsQuality) => void;
}

export function AudioSlidersSection({
  musicVolume,
  sfxVolume,
  muted,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleMute,
  onPreviewSfx,
  graphicsQuality,
  onChangeGraphicsQuality,
}: AudioControlsProps) {
  const musicInputId = useId();
  const sfxInputId = useId();

  const musicPercent = volumeToPercent(musicVolume);
  const sfxPercent = volumeToPercent(sfxVolume);

  const musicFillColor = muted ? '#9A978E' : '#2F5D3A';
  const sfxFillColor = muted ? '#9A978E' : '#B4552D';

  const activeQualityMeta = GRAPHICS_QUALITY_OPTIONS.find(
    (opt) => opt.value === graphicsQuality,
  );

  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor={musicInputId}
            className="text-xs font-extrabold text-[#1E2420] flex items-center gap-1.5"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 text-[#2F5D3A] shrink-0"
              aria-hidden="true"
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
            <span>Volume Musik</span>
          </label>
          <span
            data-testid="music-volume-percent"
            className="text-xs font-extrabold tabular-nums text-[#2F5D3A] bg-[#FFFDF5] border border-[#1E2420] px-1.5 py-0.5 rounded-[3px]"
          >
            {musicPercent}%
          </span>
        </div>
        <input
          id={musicInputId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={musicPercent}
          aria-label="Volume Musik"
          aria-valuetext={`${musicPercent} persen`}
          onChange={(e) => {
            onChangeMusicVolume(percentToVolume(Number(e.target.value)));
          }}
          style={{
            background: `linear-gradient(to right, ${musicFillColor} 0%, ${musicFillColor} ${musicPercent}%, #FFFDF5 ${musicPercent}%, #FFFDF5 100%)`,
          }}
          className="paper-slider"
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label
            htmlFor={sfxInputId}
            className="text-xs font-extrabold text-[#1E2420] flex items-center gap-1.5"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 text-[#B4552D] shrink-0"
              aria-hidden="true"
            >
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
            <span>Volume Efek Suara</span>
          </label>
          <span
            data-testid="sfx-volume-percent"
            className="text-xs font-extrabold tabular-nums text-[#B4552D] bg-[#FFFDF5] border border-[#1E2420] px-1.5 py-0.5 rounded-[3px]"
          >
            {sfxPercent}%
          </span>
        </div>
        <input
          id={sfxInputId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={sfxPercent}
          aria-label="Volume Efek Suara"
          aria-valuetext={`${sfxPercent} persen`}
          onChange={(e) => {
            onChangeSfxVolume(percentToVolume(Number(e.target.value)));
          }}
          onPointerUp={() => onPreviewSfx?.()}
          onTouchEnd={() => onPreviewSfx?.()}
          onKeyUp={() => onPreviewSfx?.()}
          style={{
            background: `linear-gradient(to right, ${sfxFillColor} 0%, ${sfxFillColor} ${sfxPercent}%, #FFFDF5 ${sfxPercent}%, #FFFDF5 100%)`,
          }}
          className="paper-slider"
        />
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[#C8BC9D]">
        <span className="text-[11px] font-semibold text-[#525B54]">
          {muted ? 'Semua suara dibisukan' : 'Suara aktif'}
        </span>
        <button
          type="button"
          aria-pressed={muted}
          onClick={(e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            onToggleMute();
          }}
          className={`px-2.5 py-1.5 text-xs font-bold border-2 border-[#1E2420] rounded-[3px] transition-colors cursor-pointer ${
            muted
              ? 'bg-[#2F5D3A] text-[#FFFDF5] hover:bg-[#23472C]'
              : 'bg-[#FFFDF5] text-[#1E2420] hover:bg-[#EAE3D2]'
          }`}
        >
          {muted ? 'Nyalakan Suara' : 'Bisukan Semua'}
        </button>
      </div>

      {graphicsQuality && onChangeGraphicsQuality && (
        <div className="pt-2.5 border-t border-dashed border-[#C8BC9D]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-extrabold text-[#1E2420]">
              Kualitas Grafis 3D
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2F5D3A] bg-[#FFFDF5] border border-[#1E2420] px-1.5 py-0.5 rounded-[3px]">
              {graphicsQuality}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Kualitas Grafis 3D">
            {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
              const selected = opt.value === graphicsQuality;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={(e) => {
                    (e.currentTarget as HTMLButtonElement).blur();
                    onChangeGraphicsQuality(opt.value);
                  }}
                  className={`px-2 py-1.5 text-[11px] font-bold border-2 border-[#1E2420] rounded-[3px] transition-colors cursor-pointer text-center ${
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
          {activeQualityMeta && (
            <p className="text-[10px] font-medium text-[#525B54] mt-1.5 leading-snug">
              {activeQualityMeta.shortDesc}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface TopRightUtilityBarProps extends AudioControlsProps {
  showPauseButton: boolean;
  onTogglePause: () => void;
}

export function TopRightUtilityBar({
  musicVolume,
  sfxVolume,
  muted,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onToggleMute,
  onPreviewSfx,
  graphicsQuality,
  onChangeGraphicsQuality,
  showPauseButton,
  onTogglePause,
}: TopRightUtilityBarProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        event.preventDefault();
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="fixed top-[max(0.5rem,env(safe-area-inset-top))] right-[max(0.5rem,env(safe-area-inset-right))] lg:top-4 lg:right-4 z-[45] flex flex-col items-end gap-1.5 lg:gap-2 select-none"
    >
      <div className="flex items-center gap-1.5 lg:gap-2">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            setOpen((prev) => !prev);
          }}
          aria-label="Pengaturan Audio & Grafis"
          aria-expanded={open}
          title="Pengaturan Audio & Kualitas Grafis 3D"
          className={`w-9 h-9 lg:w-11 lg:h-11 border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm flex items-center justify-center active:translate-x-[1px] active:translate-y-[1px] cursor-pointer transition-colors ${
            open
              ? 'bg-[#2F5D3A] text-[#FFFDF5]'
              : 'bg-[#F7F3E9] text-[#1E2420] hover:bg-[#EAE3D2]'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4 lg:w-5 lg:h-5"
            aria-hidden="true"
          >
            <line x1="4" y1="6" x2="20" y2="6" />
            <circle cx="9" cy="6" r="2.2" fill="currentColor" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <circle cx="15" cy="12" r="2.2" fill="currentColor" />
            <line x1="4" y1="18" x2="20" y2="18" />
            <circle cx="11" cy="18" r="2.2" fill="currentColor" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
          title={muted ? 'Nyalakan suara' : 'Matikan suara'}
          className="w-9 h-9 lg:w-11 lg:h-11 bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm flex items-center justify-center text-[#1E2420] hover:bg-[#EAE3D2] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
        >
          {muted ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 lg:w-5 lg:h-5"
              aria-hidden="true"
            >
              <path d="M11 5L6 9H2V15H6L11 19V5Z" />
              <path d="M22 9L16 15" />
              <path d="M16 9L22 15" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 lg:w-5 lg:h-5"
              aria-hidden="true"
            >
              <path d="M11 5L6 9H2V15H6L11 19V5Z" />
              <path d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5" />
              <path d="M19 5.5C21.5 8 21.5 16 19 18.5" />
            </svg>
          )}
        </button>

        {showPauseButton && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              setOpen(false);
              onTogglePause();
            }}
            aria-label="Jeda permainan"
            title="Jeda permainan (P / Esc)"
            className="w-9 h-9 lg:w-11 lg:h-11 bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm flex items-center justify-center text-[#1E2420] hover:bg-[#EAE3D2] active:translate-x-[1px] active:translate-y-[1px] cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="w-4 h-4 lg:w-5 lg:h-5"
              aria-hidden="true"
            >
              <path d="M9 5V19" />
              <path d="M15 5V19" />
            </svg>
          </button>
        )}
      </div>

      {open && (
        <section
          role="region"
          aria-label="Panel Pengaturan Audio & Grafis"
          className="relative w-[256px] sm:w-[280px] lg:w-[292px] max-w-[calc(100vw-16px)] max-h-[calc(100dvh-60px)] overflow-y-auto bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] p-3.5 lg:p-4 hard-shadow"
        >
          <div
            className="tape-strip absolute -top-2.5 right-6 w-14 h-4 rotate-2 pointer-events-none"
            aria-hidden="true"
          />

          <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b-2 border-dashed border-[#C8BC9D]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#525B54]">
                Suara &amp; Visual 3D
              </p>
              <h3 className="font-hand text-2xl font-bold text-[#1E2420] leading-none mt-0.5">
                Pengaturan
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup pengaturan"
              className="w-8 h-8 bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[3px] flex items-center justify-center text-[#1E2420] hover:bg-[#EAE3D2] cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                className="w-4 h-4"
                aria-hidden="true"
              >
                <path d="M6 6L18 18" />
                <path d="M18 6L6 18" />
              </svg>
            </button>
          </div>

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
        </section>
      )}
    </div>
  );
}
