import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

const SEGMENT_COLORS = [
  '#0d9488',
  '#0284c7',
  '#6366f1',
  '#14b8a6',
  '#0ea5e9',
  '#8b5cf6',
  '#10b981',
  '#3b82f6',
];

export function LuckyWheelGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const angleRef = useRef(0);

  const [isSpinning, setIsSpinning] = useState(false);
  const [spinDone, setSpinDone] = useState(false);

  const participants = useMemo(
    () =>
      sessionDetails.participants.length > 0
        ? sessionDetails.participants
        : [tr('Lựa chọn 1', 'Option 1'), tr('Lựa chọn 2', 'Option 2')],
    [sessionDetails.participants],
  );
  const winnerIdx = Math.max(
    0,
    Math.min(participants.length - 1, Number(sessionDetails.result) || 0),
  );
  const winnerName = clientResult.winners?.[0] ?? participants[winnerIdx] ?? '—';

  const drawWheel = useCallback(
    (rotation: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const size = canvas.width;
      const cx = size / 2;
      const cy = size / 2;
      const radius = size / 2 - 8;
      const slice = (Math.PI * 2) / participants.length;

      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      participants.forEach((label, idx) => {
        const start = idx * slice;
        const end = start + slice;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.save();
        ctx.rotate(start + slice / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Quicksand, sans-serif';
        const shortLabel = label.length > 15 ? `${label.slice(0, 13)}…` : label;
        ctx.fillText(shortLabel, radius - 14, 4);
        ctx.restore();
      });

      ctx.restore();
    },
    [participants],
  );

  useEffect(() => {
    setIsSpinning(false);
    setSpinDone(false);
    angleRef.current = 0;
    drawWheel(0);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [sessionDetails.requestId, drawWheel]);

  function getTargetAngle(): number {
    const slice = (Math.PI * 2) / participants.length;
    const winnerCenter = winnerIdx * slice + slice / 2;
    return Math.PI * 2 * 6 - winnerCenter - Math.PI / 2;
  }

  function spinWheel() {
    if (isSpinning || spinDone) return;
    setIsSpinning(true);

    const startAngle = angleRef.current;
    const targetAngle = getTargetAngle();
    const duration = 3600;
    const startTime = performance.now();

    function frame(now: number) {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startAngle + (targetAngle - startAngle) * eased;
      angleRef.current = current;
      drawWheel(current);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
        setIsSpinning(false);
        setSpinDone(true);
        showToast(`${tr('Người chiến thắng', 'Winner')}: ${winnerName}`, 'success');
      }
    }

    rafRef.current = requestAnimationFrame(frame);
  }

  function skipWheel() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const target = getTargetAngle();
    angleRef.current = target;
    drawWheel(target);
    setIsSpinning(false);
    setSpinDone(true);
  }

  return (
    <div className="mx-auto flex flex-col items-center space-y-6 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
        {tr('Vòng quay may mắn', 'Lucky Wheel')}
      </p>

      <div className="relative mx-auto flex aspect-square w-full max-w-[300px] items-center justify-center">
        <canvas ref={canvasRef} width={300} height={300} className="block h-auto w-full max-w-[300px]" />

        <div className="absolute left-1/2 top-0 z-10 h-0 w-0 -translate-x-1/2 -translate-y-1/2 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-primary drop-shadow-md" />

        <button
          type="button"
          onClick={spinWheel}
          disabled={isSpinning}
          className="absolute flex h-14 w-14 cursor-pointer select-none items-center justify-center rounded-full border border-primary/40 bg-slate-900 text-xs font-black uppercase text-white shadow-lg transition-[transform,scale] duration-150 hover:scale-105 active:scale-95 disabled:cursor-default"
        >
          {spinDone ? (
            <svg className="h-5 w-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <span>{isSpinning ? '...' : 'QUAY'}</span>
          )}
        </button>
      </div>

      {!spinDone && (
        <div className="flex w-full justify-center">
          <button
            type="button"
            onClick={skipWheel}
            className="btn btn-secondary btn-sm flex cursor-pointer items-center gap-1.5 font-bold select-none"
          >
            <span>{tr('Bỏ qua quay', 'Skip spin')}</span>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}

      {spinDone && (
        <div className="space-y-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {tr('Người chiến thắng', 'Winner')}
          </div>
          <h3 className="select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-3xl font-black text-transparent">
            {winnerName}
          </h3>
        </div>
      )}
    </div>
  );
}
