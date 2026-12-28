import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

export function SlotMachineGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const pool = useMemo(
    () =>
      sessionDetails.participants.length > 0
        ? sessionDetails.participants
        : ['Slot 1', 'Slot 2', 'Slot 3'],
    [sessionDetails.participants],
  );
  const winnerName = clientResult.winners?.[0] ?? pool[0];
  const winnerIdx = Math.max(0, pool.indexOf(winnerName));

  const [indices, setIndices] = useState<[number, number, number]>([0, 0, 0]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [done, setDone] = useState(false);

  const clearTimers = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    clearTimers();
    setIndices([0, pool.length > 1 ? 1 : 0, pool.length > 2 ? 2 : 0]);
    setIsSpinning(false);
    setDone(false);
    return clearTimers;
  }, [sessionDetails.requestId, pool.length]);

  function startSlot() {
    if (isSpinning || done) return;
    setIsSpinning(true);

    intervalRef.current = window.setInterval(() => {
      setIndices([
        Math.floor(Math.random() * pool.length),
        Math.floor(Math.random() * pool.length),
        Math.floor(Math.random() * pool.length),
      ]);
    }, 80);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setIndices([winnerIdx, winnerIdx, winnerIdx]);
      setIsSpinning(false);
      setDone(true);
      showToast(`Jackpot! ${tr('Người chiến thắng', 'Winner')}: ${winnerName}`, 'success');
    }, 2600);
  }

  function skipSlot() {
    clearTimers();
    setIndices([winnerIdx, winnerIdx, winnerIdx]);
    setIsSpinning(false);
    setDone(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <div className="relative flex w-full max-w-md flex-col items-center gap-4 overflow-hidden rounded-[24px] border-4 border-amber-400 bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200 p-5 shadow-lg dark:border-amber-500/80 dark:from-slate-900 dark:via-slate-800 dark:to-slate-950 dark:shadow-[0_0_35px_rgba(245,158,11,0.25)]">
        <div className="flex w-full select-none items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-600 px-4 py-1.5 text-center text-xs font-black uppercase tracking-widest text-slate-950 shadow-md">
          <svg
            className="h-4 w-4 shrink-0 animate-pulse text-slate-950"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707-.707M12 5a7 7 0 100 14 7 7 0 000-14z"
            />
          </svg>
          LUCKY JACKPOT SPIN
        </div>

        <div className="relative flex w-full gap-3 overflow-hidden rounded-2xl border border-slate-300 bg-slate-200 p-4 shadow-inner dark:border-slate-800 dark:bg-slate-950">
          <div className="pointer-events-none absolute left-0 right-0 top-[calc(50%-22px)] z-10 h-[44px] border-y border-dashed border-pink-400/50 bg-gradient-to-r from-pink-500/5 via-pink-500/10 to-pink-500/5 dark:border-pink-500/30" />
          <div className="absolute left-1 top-1/2 z-20 h-4 w-2 -translate-y-1/2 animate-pulse rounded-full bg-red-500" />
          <div className="absolute right-1 top-1/2 z-20 h-4 w-2 -translate-y-1/2 animate-pulse rounded-full bg-red-500" />

          {indices.map((activeIdx, rIdx) => {
            const topItem = pool[(activeIdx - 1 + pool.length) % pool.length];
            const midItem = pool[activeIdx] ?? 'Slot';
            const botItem = pool[(activeIdx + 1) % pool.length];
            return (
              <div
                key={rIdx}
                className="relative flex h-36 flex-1 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-white shadow-[inset_0_2px_8px_rgba(0,0,0,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-[inset_0_4px_12px_rgba(0,0,0,0.8)]"
              >
                <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 py-1">
                  <span className="w-full scale-90 select-none truncate px-1 text-center text-[10px] font-bold text-slate-400 opacity-40 blur-[0.5px] dark:text-slate-500">
                    {topItem}
                  </span>
                  <span className="z-10 w-full scale-105 select-none truncate rounded-xl border border-pink-200 bg-pink-50 px-1 py-2 text-center text-xs font-black text-pink-600 shadow-inner transition-transform dark:border-pink-500/20 dark:bg-pink-500/10 dark:text-pink-400">
                    {midItem}
                  </span>
                  <span className="w-full scale-90 select-none truncate px-1 text-center text-[10px] font-bold text-slate-400 opacity-40 blur-[0.5px] dark:text-slate-500">
                    {botItem}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!done && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isSpinning}
            onClick={startSlot}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isSpinning ? tr('ĐANG QUAY...', 'SPINNING...') : tr('QUAY SLOT MACHINE', 'SPIN REELS')}</span>
            <svg
              className={`h-4 w-4 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipSlot}
            className="btn btn-secondary flex cursor-pointer items-center gap-1.5 text-sm font-bold select-none"
          >
            <span>{tr('Bỏ qua', 'Skip')}</span>
            <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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

      {done && (
        <div className="w-full max-w-md space-y-2 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-yellow-500/15 to-amber-500/10 p-4 text-center shadow-lg shadow-amber-500/5">
          <div className="flex justify-center">
            <svg
              className="h-8 w-8 animate-bounce text-yellow-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 10-2 2h2zm0 0H4m8 0h8m-8 0a2 2 0 102 2H10a2 2 0 102-2z"
              />
            </svg>
          </div>
          <div className="text-[10px] font-black uppercase tracking-widest text-amber-500 dark:text-amber-400">
            Jackpot Winner!
          </div>
          <h3 className="select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-3xl font-black leading-normal text-transparent">
            {winnerName}
          </h3>
        </div>
      )}
    </div>
  );
}
