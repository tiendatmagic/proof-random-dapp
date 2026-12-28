import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

export function RacingGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const rafRef = useRef<number | null>(null);
  const [isRacing, setIsRacing] = useState(false);
  const [raceDone, setRaceDone] = useState(false);

  const rawWinnerIdx = Number(sessionDetails.result) || 0;
  const baseList =
    sessionDetails.participants.length > 0
      ? sessionDetails.participants
      : [tr('Tay đua 1', 'Racer 1'), tr('Tay đua 2', 'Racer 2')];
  const winnerName =
    clientResult.winners?.[0] ?? baseList[rawWinnerIdx] ?? baseList[0];

  const racers = useMemo(() => {
    const sliced = baseList.slice(0, 12);
    if (!sliced.includes(winnerName)) {
      sliced[sliced.length - 1] = winnerName;
    }
    return sliced;
  }, [baseList, winnerName]);

  const winnerIdx = Math.max(0, racers.indexOf(winnerName));

  const [progresses, setProgresses] = useState<number[]>(() => racers.map(() => 0));

  useEffect(() => {
    setProgresses(racers.map(() => 0));
    setIsRacing(false);
    setRaceDone(false);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [sessionDetails.requestId, racers]);

  function startRace() {
    if (isRacing || raceDone) return;
    setIsRacing(true);

    const duration = 3400;
    const startTime = performance.now();
    const factors = racers.map((_, idx) =>
      idx === winnerIdx ? 0.9 : 0.55 + ((idx * 17 + rawWinnerIdx * 7) % 28) / 100,
    );

    function frame(now: number) {
      const t = Math.min(1, (now - startTime) / duration);
      setProgresses(
        factors.map((factor, idx) => {
          const wobble = idx === winnerIdx ? 0 : Math.sin(t * 14 + idx) * 2.5;
          return Math.max(0, Math.min(idx === winnerIdx ? 90 : 84, t * factor * 100 + wobble));
        }),
      );

      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        rafRef.current = null;
        setIsRacing(false);
        setRaceDone(true);
        showToast(`${tr('Nhà vô địch đường đua', 'Race champion')}: ${winnerName}`, 'success');
      }
    }

    rafRef.current = requestAnimationFrame(frame);
  }

  function skipRace() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setProgresses(
      racers.map((_, idx) => (idx === winnerIdx ? 90 : 58 + ((idx * 13) % 24))),
    );
    setIsRacing(false);
    setRaceDone(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Đua xe ngẫu nhiên', 'Random Racing')}
      </p>

      <div className="w-full space-y-4 rounded-2xl border border-slate-200 bg-slate-100/50 p-4 dark:border-slate-800/20 dark:bg-slate-950/20">
        {progresses.map((progress, idx) => (
          <div
            key={`${racers[idx]}-${idx}`}
            className="relative flex h-10 w-full items-center overflow-hidden rounded-xl border border-slate-300/50 bg-slate-200/60 px-4 dark:border-slate-800/40 dark:bg-slate-900/60"
          >
            <div className="absolute inset-x-0 h-0.5 border-t border-dashed border-slate-400/20 bg-slate-300 dark:border-slate-700/20 dark:bg-slate-800/40" />

            <span className="absolute left-4 z-10 select-none rounded-md border border-slate-200 bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:border-slate-800/50 dark:bg-slate-950/80 dark:text-slate-300">
              {racers[idx]}
            </span>

            <div
              className="absolute flex items-center gap-1.5"
              style={{
                left: `${progress}%`,
                transform: 'translateX(-50%)',
                marginLeft: '20px',
              }}
            >
              <svg
                className="h-5 w-5 animate-pulse text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              {raceDone && idx === winnerIdx && (
                <svg className="h-3.5 w-3.5 fill-amber-500 text-amber-500" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              )}
            </div>

            <div className="absolute bottom-0 right-4 top-0 w-2 bg-gradient-to-b from-red-500 via-white to-red-500 opacity-60" />
          </div>
        ))}
      </div>

      {!raceDone && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isRacing}
            onClick={startRace}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isRacing ? tr('ĐANG ĐUA...', 'RACING...') : tr('BẮT ĐẦU CUỘC ĐUA', 'START RACE')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipRace}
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

      {raceDone && (
        <div className="space-y-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {tr('Đạt giải nhất', 'First place')}
          </div>
          <h3 className="select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-3xl font-black text-transparent">
            {winnerName}
          </h3>
        </div>
      )}
    </div>
  );
}
