import { useRef, useState } from 'react';
import type { InteractVerb } from '../game/types';

interface MobileControlsProps {
  visible: boolean;
  canInteract: boolean;
  interactVerb: InteractVerb;
  interactIsHold: boolean;
  hideActionButton?: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onActionHoldChange: (held: boolean) => void;
}

export function MobileControls({
  visible,
  canInteract,
  interactVerb,
  interactIsHold,
  hideActionButton = false,
  onJoystickMove,
  onActionHoldChange,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const actionPointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const maxRadius = Math.max(24, rect.width * 0.34);
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickMove(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const releaseAction = () => {
    if (actionPointerIdRef.current !== null) {
      actionPointerIdRef.current = null;
      onActionHoldChange(false);
    }
  };

  const buttonBg =
    interactVerb === 'BUANG' || interactVerb === 'LAP' || interactVerb === 'HAPUS'
      ? 'bg-[#B4552D] text-[#FFFDF5]'
      : interactVerb === 'ANTAR' || interactVerb === 'RAPIKAN'
        ? 'bg-[#8C5327] text-[#FFFDF5]'
        : interactVerb === 'PENUH'
          ? 'bg-[#EAE3D2] text-[#525B54]'
          : canInteract
            ? 'bg-[#2F5D3A] text-[#FFFDF5]'
            : 'bg-[#F7F3E9] text-[#525B54]';

  const buttonLabel = interactIsHold ? `TAHAN ${interactVerb}` : interactVerb;

  return (
    <div
      className="lg:hidden fixed inset-x-0 bottom-0 z-25 pointer-events-none px-3 sm:px-4 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-end justify-between"
      aria-label="Kontrol layar sentuh"
    >
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={resetStick}
        style={{ touchAction: 'none' }}
        className="pointer-events-auto relative w-24 h-24 [@media(max-height:460px)]:w-[84px] [@media(max-height:460px)]:h-[84px] rounded-full bg-[#F7F3E9]/85 backdrop-blur-[1px] border-2 border-[#1E2420] hard-shadow-sm flex items-center justify-center select-none"
      >
        <div
          className="absolute inset-3.5 rounded-full border border-dashed border-[#A89F8D] pointer-events-none"
          aria-hidden="true"
        />
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className="w-10 h-10 [@media(max-height:460px)]:w-9 [@media(max-height:460px)]:h-9 rounded-full bg-[#2F5D3A] border-2 border-[#1E2420] pointer-events-none"
        />
      </div>

      {!hideActionButton && (
        <button
          type="button"
          data-mobile-action="true"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            actionPointerIdRef.current = e.pointerId;
            onActionHoldChange(true);
          }}
          onPointerUp={(e) => {
            if (actionPointerIdRef.current !== e.pointerId) return;
            releaseAction();
          }}
          onPointerCancel={releaseAction}
          aria-label={buttonLabel}
          style={{ touchAction: 'none' }}
          className={`pointer-events-auto w-[70px] h-[70px] [@media(max-height:460px)]:w-16 [@media(max-height:460px)]:h-16 rounded-full border-2 border-[#1E2420] hard-shadow-sm font-extrabold text-[10px] sm:text-[11px] leading-tight px-1 text-center tracking-wide flex items-center justify-center active:translate-x-[2px] active:translate-y-[2px] transition-all select-none cursor-pointer ${buttonBg} ${
            canInteract ? 'opacity-100' : 'opacity-75'
          }`}
        >
          {buttonLabel}
        </button>
      )}
    </div>
  );
}
