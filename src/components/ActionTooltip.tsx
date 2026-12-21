import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface ActionTooltipProps {
  text: string;
  children: React.ReactNode;
  side?: 'top' | 'bottom';
  delayMs?: number;
  className?: string;
}

interface TooltipCoords {
  left: number;
  top: number;
  side: 'top' | 'bottom';
}

function isFineHoverDevice(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export const ActionTooltip: React.FC<ActionTooltipProps> = ({
  text,
  children,
  side = 'bottom',
  delayMs = 220,
  className = 'inline-flex',
}) => {
  const tooltipId = useId();
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    clearTimer();
    setCoords(null);
  }, [clearTimer]);

  const computeAndShow = useCallback(() => {
    if (!text || !anchorRef.current || !isFineHoverDevice()) return;
    const rect = anchorRef.current.getBoundingClientRect();
    const estimatedWidth = 220;
    const margin = 12;
    const centerX = rect.left + rect.width / 2;
    const clampedX = Math.max(
      margin + estimatedWidth / 2,
      Math.min(window.innerWidth - margin - estimatedWidth / 2, centerX)
    );

    const effectiveSide: 'top' | 'bottom' =
      side === 'bottom' && rect.bottom + 72 > window.innerHeight
        ? 'top'
        : side === 'top' && rect.top - 72 < 0
        ? 'bottom'
        : side;

    setCoords({
      left: clampedX,
      top: effectiveSide === 'bottom' ? rect.bottom + 8 : rect.top - 8,
      side: effectiveSide,
    });
  }, [side, text]);

  const scheduleShow = useCallback(() => {
    if (!text || !isFineHoverDevice()) return;
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      computeAndShow();
    }, delayMs);
  }, [clearTimer, computeAndShow, delayMs, text]);

  useEffect(() => {
    if (!coords) return;
    const onScrollOrResize = () => setCoords(null);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [coords]);

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, [clearTimer]);

  return (
    <>
      <span
        ref={anchorRef}
        className={className}
        onMouseEnter={scheduleShow}
        onMouseLeave={hide}
        onFocus={scheduleShow}
        onBlur={hide}
        onPointerDown={hide}
        aria-describedby={coords ? tooltipId : undefined}
      >
        {children}
      </span>
      {coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            style={{
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              transform:
                coords.side === 'bottom'
                  ? 'translate(-50%, 0)'
                  : 'translate(-50%, -100%)',
            }}
            className="fixed z-[90] pointer-events-none max-w-[235px] px-2.5 py-1.5 rounded bg-[#0B1018]/95 border border-[#2D3B50] text-[11px] leading-snug text-[#E6EDF3] shadow-xl backdrop-blur-sm transition-opacity duration-150"
          >
            {text}
          </div>,
          document.body
        )}
    </>
  );
};
