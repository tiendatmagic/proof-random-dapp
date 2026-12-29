import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

export function PlinkoGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const [isPlinkoRunning, setIsPlinkoRunning] = useState(false);
  const [plinkoDone, setPlinkoDone] = useState(false);

  const baseSlots =
    sessionDetails.participants.length > 0
      ? sessionDetails.participants
      : [tr('Ô 1', 'Slot 1'), tr('Ô 2', 'Slot 2'), tr('Ô 3', 'Slot 3'), tr('Ô 4', 'Slot 4')];
  const winnerName = clientResult.winners?.[0] ?? baseSlots[0];

  const slots = useMemo(() => {
    const sliced = baseSlots.slice(0, 8);
    if (!sliced.includes(winnerName)) {
      sliced[sliced.length - 1] = winnerName;
    }
    return sliced;
  }, [baseSlots, winnerName]);

  const winnerIdx = Math.max(0, slots.indexOf(winnerName));

  const drawBoard = useCallback(
    (ball?: { x: number; y: number }) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const rows = 8;
      ctx.fillStyle = '#94a3b8';
      for (let r = 0; r < rows; r++) {
        const cols = r + 3;
        const y = 44 + r * 32;
        const spacing = (w - 40) / (rows + 2);
        const startX = w / 2 - ((cols - 1) * spacing) / 2;
        for (let c = 0; c < cols; c++) {
          ctx.beginPath();
          ctx.arc(startX + c * spacing, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const slotW = w / slots.length;
      slots.forEach((label, idx) => {
        const isWin = plinkoDone && idx === winnerIdx;
        ctx.fillStyle = isWin ? 'rgba(16,185,129,0.22)' : 'rgba(13,148,136,0.08)';
        ctx.fillRect(idx * slotW + 2, h - 44, slotW - 4, 38);
        ctx.strokeStyle = isWin ? '#10b981' : 'rgba(148,163,184,0.35)';
        ctx.strokeRect(idx * slotW + 2, h - 44, slotW - 4, 38);

        ctx.fillStyle = isWin ? '#059669' : '#64748b';
        ctx.font = 'bold 10px Quicksand, sans-serif';
        ctx.textAlign = 'center';
        const short = label.length > 7 ? `${label.slice(0, 6)}…` : label;
        ctx.fillText(short, idx * slotW + slotW / 2, h - 21);
      });

      if (ball) {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#0d9488';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    },
    [slots, plinkoDone, winnerIdx],
  );

  useEffect(() => {
    setIsPlinkoRunning(false);
    setPlinkoDone(false);
    drawBoard();
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [sessionDetails.requestId, drawBoard]);

  function startPlinko() {
    if (isPlinkoRunning || plinkoDone) return;
    setIsPlinkoRunning(true);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const slotW = canvas.width / slots.length;
    const targetX = winnerIdx * slotW + slotW / 2;
    const startX = canvas.width / 2;
    const startY = 18;
    const endY = canvas.height - 54;
    const duration = 2400;
    const startTime = performance.now();

    function frame(now: number) {
      const t = Math.min(1, (now - startTime) / duration);
      const y = startY + (endY - startY) * (t * t);
      const sway = Math.sin(t * Math.PI * 6) * (1 - t) * 22;
      const x = startX + (targetX - startX) * t + sway;
      drawBoard({ x, y });

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
        setIsPlinkoRunning(false);
        setPlinkoDone(true);
        showToast(`${tr('Bóng Plinko dừng tại', 'Plinko ball landed on')}: ${winnerName}`, 'success');
      }
    }

    rafRef.current = requestAnimationFrame(frame);
  }

  function skipPlinko() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPlinkoRunning(false);
    setPlinkoDone(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-2 py-2 sm:px-4">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Thả bóng Plinko may mắn', 'Plinko Drop')}
      </p>

      <div className="relative mx-auto flex w-full max-w-[320px] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-inner dark:border-slate-800/40 dark:bg-slate-950/40">
        <canvas ref={canvasRef} width={320} height={360} className="block h-auto w-full max-w-[320px]" />
      </div>

      {!plinkoDone && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isPlinkoRunning}
            onClick={startPlinko}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isPlinkoRunning ? tr('ĐANG THẢ BÓNG...', 'DROPPING...') : tr('THẢ BÓNG PLINKO', 'DROP BALL')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 13l-7 7-7-7m14-6l-7 7-7-7"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipPlinko}
            className="btn btn-secondary flex cursor-pointer items-center gap-1.5 text-sm font-bold select-none"
          >
            <span>{tr('Bỏ qua', 'Skip')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 5l7 7-7 7M5 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      )}

      {plinkoDone && (
        <div className="space-y-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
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
