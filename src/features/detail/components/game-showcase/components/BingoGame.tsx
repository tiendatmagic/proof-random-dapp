import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

const INITIAL_BALLS = [12, 25, 47, 88, 9, 36, 73, 52, 61, 80];

export function BingoGame({ sessionDetails }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const results = useMemo<number[]>(() => {
    if (!sessionDetails.result) return [];
    if (sessionDetails.drawType === 3) {
      return sessionDetails.result.split(',').map((x) => Number(x) + 1);
    }
    return [Number(sessionDetails.result)];
  }, [sessionDetails.drawType, sessionDetails.result]);

  const [isRunning, setIsRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [bingoNumbers, setBingoNumbers] = useState<number[]>([]);
  const [bingoNumber, setBingoNumber] = useState<number | null>(null);
  const [ballList, setBallList] = useState<number[]>(INITIAL_BALLS);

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
    setIsRunning(false);
    setDone(false);
    setBingoNumbers([]);
    setBingoNumber(null);
    setBallList(INITIAL_BALLS);
    return clearTimers;
  }, [sessionDetails.requestId]);

  function startBingo() {
    if (isRunning || done) return;
    setIsRunning(true);

    intervalRef.current = window.setInterval(() => {
      setBallList(Array.from({ length: 10 }, () => Math.floor(Math.random() * 90) + 1));
    }, 100);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setIsRunning(false);
      setDone(true);
      setBingoNumbers(results);
      if (results.length > 0) {
        setBingoNumber(results[results.length - 1]);
      }
      if (results.length === 1) {
        showToast(
          tr(
            `Bingo! Con số may mắn là: ${results[0]}!`,
            `Bingo! The lucky ball is: ${results[0]}!`,
          ),
          'success',
        );
      } else {
        showToast(
          tr(
            `Bingo! Đã quay ra ${results.length} con số may mắn!`,
            `Bingo! Drew ${results.length} lucky balls!`,
          ),
          'success',
        );
      }
    }, 3000);
  }

  function skipBingo() {
    clearTimers();
    setIsRunning(false);
    setDone(true);
    setBingoNumbers(results);
    if (results.length > 0) {
      setBingoNumber(results[results.length - 1]);
    }
  }

  const isMulti = bingoNumbers.length > 1;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-amber-500">
        {tr('Quay số Bingo', 'Bingo Caller')}
      </p>

      <div className="flex w-full select-none flex-col items-center justify-center gap-8 py-4 md:flex-row">
        <div
          className={`relative flex shrink-0 select-none items-center justify-center transition-[width,height] duration-300 ${
            isMulti ? 'h-44 w-40' : 'h-56 w-52'
          }`}
        >
          <div className="absolute bottom-2 left-1/2 z-0 h-2.5 w-4/5 -translate-x-1/2 rounded-full bg-gradient-to-r from-slate-700 via-slate-400 to-slate-700 shadow-lg" />

          <svg
            className="pointer-events-none absolute inset-0 z-0 h-full w-full text-slate-300 dark:text-slate-700"
            viewBox="0 0 100 100"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
          >
            <line x1="20" y1="85" x2="50" y2="50" />
            <line x1="80" y1="85" x2="50" y2="50" />
          </svg>

          <div
            className={`relative z-10 flex items-center justify-center rounded-full border-[5px] border-slate-300 bg-slate-900/10 shadow-[0_0_15px_rgba(245,158,11,0.05)] transition-[width,height] duration-300 dark:border-slate-800 dark:bg-slate-950/40 ${
              isMulti ? 'h-32 w-32' : 'h-44 w-44'
            } ${isRunning ? 'animate-[spin_1.8s_linear_infinite]' : ''}`}
          >
            <svg
              className="absolute inset-0 h-full w-full text-slate-400 opacity-40 dark:text-slate-500"
              viewBox="0 0 100 100"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.2}
            >
              <path d="M 50,0 A 50,50 0 0,1 50,100" />
              <path d="M 50,0 A 35,50 0 0,1 50,100" />
              <path d="M 50,0 A 20,50 0 0,1 50,100" />
              <path d="M 50,0 A 5,50 0 0,1 50,100" />
              <line x1="6.7" y1="25" x2="93.3" y2="25" />
              <line x1="0" y1="50" x2="100" y2="50" />
              <line x1="6.7" y1="75" x2="93.3" y2="75" />
            </svg>

            {(isRunning || !done) &&
              ballList.map((ball, idx) => (
                <div
                  key={idx}
                  style={{
                    transform: `rotate(${idx * 36}deg) translate(${isMulti ? 32 : 46}px) rotate(-${idx * 36}deg)`,
                  }}
                  className={`absolute flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-[10px] font-black text-white shadow-md ${
                    isMulti ? 'h-6 w-6' : 'h-8 w-8'
                  }`}
                >
                  <div className="absolute left-1 top-0.5 h-1/3 w-2/3 rounded-full bg-white/20" />
                  <span className="z-10">{ball}</span>
                </div>
              ))}
          </div>

          <div className="absolute z-20 flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-300 bg-gradient-to-br from-slate-400 to-slate-600 shadow-md dark:border-slate-800">
            <div className="h-2 w-2 rounded-full bg-slate-900" />
          </div>

          <div className="pointer-events-none absolute right-0 top-1/2 z-20 flex h-10 w-8 -translate-y-1/2 flex-col items-center justify-center opacity-80">
            <div className="h-6 w-1.5 rounded-full bg-gradient-to-b from-slate-400 to-slate-600 shadow-sm" />
            <div className="-mt-1.5 h-3.5 w-3.5 rounded-full border border-orange-400 bg-gradient-to-br from-amber-500 to-orange-600 shadow-md" />
          </div>

          {done && bingoNumbers.length === 1 && bingoNumber !== null && (
            <div className="absolute z-30 flex h-28 w-28 flex-col items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-[0_0_30px_rgba(245,158,11,0.7)] dark:border-slate-800">
              <div className="absolute left-6 top-2 h-7 w-16 rounded-full bg-white/25 blur-[1px]" />
              <span className="z-10 mb-1 text-[9px] font-black uppercase tracking-wider text-white/80">
                {tr('CON SỐ', 'NUMBER')}
              </span>
              <span className="z-10 text-4xl font-extrabold tracking-tighter text-white">
                {bingoNumber}
              </span>
            </div>
          )}
        </div>

        {done && isMulti && (
          <div className="flex w-full flex-1 flex-col items-center space-y-3 md:items-start">
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500">
              {tr('Danh sách bóng số trúng thưởng', 'Drawn Bingo balls')}
            </span>
            <div className="grid max-h-[160px] w-full grid-cols-4 justify-items-center gap-2 overflow-y-auto pr-1 min-[380px]:grid-cols-5 sm:grid-cols-6 md:grid-cols-5 lg:grid-cols-6">
              {bingoNumbers.map((num, idx) => (
                <div
                  key={`${num}-${idx}`}
                  className="relative flex h-12 w-12 shrink-0 select-none flex-col items-center justify-center rounded-full border-2 border-white/60 bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-md dark:border-slate-800"
                >
                  <div className="absolute left-2 top-1 h-3 w-7 rounded-full bg-white/25 blur-[0.5px]" />
                  <span className="z-10 text-[7px] font-bold leading-none text-white/80">
                    {tr('BÓNG', 'BALL')}
                  </span>
                  <span className="z-10 mt-0.5 text-sm font-extrabold leading-none text-white">
                    {num}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {!done && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isRunning}
            onClick={startBingo}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isRunning ? tr('ĐANG QUAY SỐ...', 'DRAWING...') : tr('QUAY SỐ BINGO', 'DRAW BINGO')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <circle cx="12" cy="12" r="9" strokeWidth={2} />
              <path
                d="M9 9h3a2 2 0 110 4H9m0-4v8m0-4h3a2 2 0 110 4H9"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipBingo}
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

      {done && (
        <div className="w-full max-w-sm rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 text-center">
          <p className="text-xs font-black text-amber-500 dark:text-amber-400">
            {bingoNumbers.length === 1
              ? tr(
                  `Chúc mừng bóng số ${bingoNumber} đã xuất hiện!`,
                  `Ball #${bingoNumber} has been drawn!`,
                )
              : tr(
                  `Đã quay thành công bộ ${bingoNumbers.length} bóng số Bingo!`,
                  `Successfully drew ${bingoNumbers.length} Bingo balls!`,
                )}
          </p>
        </div>
      )}
    </div>
  );
}
