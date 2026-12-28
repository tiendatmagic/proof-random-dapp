import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

export function SequenceGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const finalQueue = useMemo(() => clientResult.winners ?? [], [clientResult.winners]);
  const initialQueue = useMemo(
    () => (sessionDetails.participants.length > 0 ? sessionDetails.participants : finalQueue),
    [sessionDetails.participants, finalQueue],
  );

  const [queue, setQueue] = useState<string[]>(initialQueue);
  const [isRunning, setIsRunning] = useState(false);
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
    setQueue(initialQueue);
    setIsRunning(false);
    setDone(false);
    return clearTimers;
  }, [sessionDetails.requestId, initialQueue]);

  function startSequence() {
    if (isRunning || done) return;
    setIsRunning(true);

    intervalRef.current = window.setInterval(() => {
      setQueue((prev) => [...prev].sort(() => Math.random() - 0.5));
    }, 120);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setQueue(finalQueue);
      setIsRunning(false);
      setDone(true);
      showToast(
        tr('Sắp xếp thứ tự ngẫu nhiên hoàn tất!', 'Random sequence shuffle complete!'),
        'success',
      );
    }, 2000);
  }

  function skipSequence() {
    clearTimers();
    setQueue(finalQueue);
    setIsRunning(false);
    setDone(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Sắp xếp thứ tự ngẫu nhiên', 'Random Sequence Shuffle')}
      </p>

      <div className="flex min-h-[150px] w-full max-w-md flex-col gap-2 rounded-3xl border border-slate-200/50 bg-slate-50/50 p-6 shadow-lg dark:border-slate-800/30 dark:bg-slate-950/20">
        {queue.map((name, idx) => (
          <div
            key={`${name}-${idx}`}
            className={`flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 transition-[opacity,transform] duration-300 dark:border-slate-800 dark:bg-slate-900 ${
              isRunning ? 'animate-pulse' : ''
            } ${!done && !isRunning ? 'select-none opacity-40' : ''}`}
          >
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-black text-primary">
              #{idx + 1}
            </div>
            <span className="truncate text-sm font-bold text-slate-800 dark:text-white">
              {name}
            </span>
          </div>
        ))}
      </div>

      {!done && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isRunning}
            onClick={startSequence}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isRunning ? tr('ĐANG SẮP XẾP...', 'SHUFFLING...') : tr('BẮT ĐẦU SẮP XẾP', 'START SHUFFLE')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipSequence}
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
        <div className="py-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {tr('Xếp hạng ngẫu nhiên hoàn tất!', 'Random order complete!')}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {tr(
              'Các vị trí đã được cố định minh bạch on-chain.',
              'Positions are transparently finalized on-chain.',
            )}
          </p>
        </div>
      )}
    </div>
  );
}
