import { useEffect } from 'react';
import type { ChapterCardSpec } from '../game/types';

interface ChapterCardProps {
  spec: ChapterCardSpec;
  onContinue: () => void;
}

function LocationDoodle({ kind }: { kind: ChapterCardSpec['doodle'] }) {
  if (kind === 'gate') {
    // Simple ink doodle of campus gate + bike roof
    return (
      <svg
        viewBox="0 0 180 76"
        fill="none"
        stroke="#1E2420"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-44 h-20 mx-auto"
        aria-hidden="true"
      >
        <path d="M14 66H166" />
        <path d="M40 66V24H56V66" />
        <path d="M124 66V24H140V66" />
        <path d="M36 24L90 10L144 24" />
        <path d="M56 36H124" />
        <circle cx="90" cy="24" r="5" />
        <path d="M90 22V24L92 25" />
      </svg>
    );
  }
  if (kind === 'kantin') {
    // Canteen umbrella table + iced tea glass doodle
    return (
      <svg
        viewBox="0 0 180 76"
        fill="none"
        stroke="#1E2420"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-44 h-20 mx-auto"
        aria-hidden="true"
      >
        <path d="M18 66H162" />
        <path d="M90 24V66" />
        <path d="M48 26C58 10 122 10 132 26Z" />
        <path d="M56 48H124" />
        <path d="M62 48V66" />
        <path d="M118 48V66" />
        <path d="M104 37H114L112 48H106L104 37Z" />
        <path d="M111 32L109 37" />
      </svg>
    );
  }
  if (kind === 'taman') {
    // Garden bench + tree + pond ripple doodle
    return (
      <svg
        viewBox="0 0 180 76"
        fill="none"
        stroke="#1E2420"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-44 h-20 mx-auto"
        aria-hidden="true"
      >
        <path d="M16 66H164" />
        <path d="M34 44H86V52H34Z" />
        <path d="M36 35H84V41H36Z" />
        <path d="M40 52V66" />
        <path d="M80 52V66" />
        <path d="M132 66V38" />
        <path d="M132 14C118 14 114 34 132 38C150 34 146 14 132 14Z" />
        <path d="M98 62C106 59 114 59 122 62" />
      </svg>
    );
  }
  if (kind === 'kelas') {
    // Classroom desk + open doorway with cat ears silhouette
    return (
      <svg
        viewBox="0 0 180 76"
        fill="none"
        stroke="#1E2420"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-44 h-20 mx-auto"
        aria-hidden="true"
      >
        <path d="M16 66H164" />
        <path d="M28 46H82" />
        <path d="M34 46V66" />
        <path d="M76 46V66" />
        <path d="M112 66V18H150V66" />
        {/* Tiny Oren silhouette sitting at doorway */}
        <path d="M124 66C124 57 127 52 131 52C135 52 138 57 138 66" />
        <path d="M127 52L126 46L130 49L132 49L136 46L135 52" />
      </svg>
    );
  }
  // Sunset plaza horizon
  return (
    <svg
      viewBox="0 0 180 76"
      fill="none"
      stroke="#1E2420"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-44 h-20 mx-auto"
      aria-hidden="true"
    >
      <path d="M14 56H166" />
      <path d="M64 56C64 41 116 41 116 56" />
      <path d="M90 22V31" />
      <path d="M56 32L63 38" />
      <path d="M124 32L117 38" />
      <path d="M40 66H140" />
    </svg>
  );
}

export function ChapterCard({ spec, onContinue }: ChapterCardProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onContinue]);

  return (
    <div
      className="fixed inset-0 z-40 bg-[#F7F3E9] overflow-y-auto flex px-4 pt-14 pb-6 sm:p-6 page-fade select-none"
      onClick={onContinue}
      role="dialog"
      aria-label={`${spec.chapterLabel}: ${spec.title}`}
    >
      <div className="relative m-auto w-full max-w-lg text-center py-6 sm:py-10 px-4 sm:px-6 border-2 border-[#1E2420] bg-[#FFFDF5] hard-shadow">
        {/* Masking tape strips at top corners */}
        <div
          className="tape-strip absolute -top-3 left-5 sm:left-6 w-14 sm:w-16 h-5 sm:h-6 -rotate-6 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="tape-strip absolute -top-3 right-5 sm:right-6 w-14 sm:w-16 h-5 sm:h-6 rotate-6 pointer-events-none"
          aria-hidden="true"
        />

        <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#525B54]">
          {spec.chapterLabel} &middot; {spec.timeLabel}
        </p>

        <h1 className="font-hand text-3xl sm:text-5xl font-bold text-[#1E2420] mt-1.5 sm:mt-2 leading-tight">
          {spec.title}
        </h1>

        <div className="my-3.5 sm:my-6 scale-90 sm:scale-100">
          <LocationDoodle kind={spec.doodle} />
        </div>

        <p className="font-hand text-xl sm:text-2xl text-[#B4552D] -rotate-2 inline-block mb-4 sm:mb-7">
          {spec.marginNote}
        </p>

        <div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              (e.currentTarget as HTMLButtonElement).blur();
              onContinue();
            }}
            className="w-full sm:w-auto min-h-11 sm:min-h-12 px-7 py-2.5 bg-[#2F5D3A] text-[#FFFDF5] font-bold text-sm tracking-wide border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm hover:bg-[#23472C] active:translate-x-[2px] active:translate-y-[2px] transition-transform cursor-pointer"
          >
            Buka Halaman
          </button>
        </div>

        <p className="mt-3 sm:mt-4 text-[11px] sm:text-xs text-[#525B54]">
          <span className="sm:hidden">Ketuk di mana saja untuk lanjut</span>
          <span className="hidden sm:inline">
            Klik di mana saja atau tekan Spasi untuk lanjut
          </span>
        </p>
      </div>
    </div>
  );
}

interface TitleRevealCardProps {
  onShowResults: () => void;
}

export function TitleRevealCard({ onShowResults }: TitleRevealCardProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        onShowResults();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onShowResults]);

  return (
    <div
      className="fixed inset-0 z-40 bg-[#F7F3E9] overflow-y-auto flex px-4 pt-14 pb-6 sm:p-6 page-fade"
      role="dialog"
      aria-label="Penutup Cerita: Tinggalkan yang Baik"
    >
      <div className="relative m-auto w-full max-w-xl bg-[#FFFDF5] border-2 border-[#1E2420] p-6 sm:p-12 text-center hard-shadow">
        <div
          className="tape-strip absolute -top-3 left-6 sm:left-8 w-16 sm:w-20 h-5 sm:h-6 -rotate-3 pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="tape-strip absolute -top-3 right-6 sm:right-8 w-16 sm:w-20 h-5 sm:h-6 rotate-3 pointer-events-none"
          aria-hidden="true"
        />

        <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#525B54] mb-3 sm:mb-4">
          Satu Hari di Kampus Raka &middot; Selesai
        </p>

        <h1 className="font-hand text-4xl sm:text-6xl font-bold text-[#1E2420] leading-none">
          TINGGALKAN YANG BAIK
        </h1>

        <p className="font-hand text-2xl sm:text-4xl font-bold text-[#B4552D] mt-2 -rotate-1">
          Bukan Sampah.
        </p>

        <div className="w-20 sm:w-24 h-[2px] bg-[#1E2420] mx-auto my-4 sm:my-6" />

        <p className="text-xs sm:text-sm text-[#525B54] max-w-md mx-auto leading-relaxed">
          Satu meja bersih, satu bangku rapi, satu ruang kelas yang bikin orang
          berikutnya merasa dihargai.
        </p>

        <button
          type="button"
          onClick={(e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            onShowResults();
          }}
          className="mt-5 sm:mt-8 w-full sm:w-auto min-h-11 sm:min-h-12 px-8 py-2.5 sm:py-3 bg-[#2F5D3A] text-[#FFFDF5] font-bold text-sm tracking-wide border-2 border-[#1E2420] rounded-[4px] hard-shadow hover:bg-[#23472C] active:translate-x-[2px] active:translate-y-[2px] transition-transform cursor-pointer"
        >
          Lihat Lembar Hasil
        </button>
      </div>
    </div>
  );
}
