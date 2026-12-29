import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

export function SeatingGame({ skinType, sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const cols = Math.max(2, Math.min(8, parseInt(skinType.split('-')[1] ?? '4', 10) || 4));
  const finalSeats = useMemo(() => clientResult.winners ?? [], [clientResult.winners]);
  const initialSeats = useMemo(
    () => (sessionDetails.participants.length > 0 ? sessionDetails.participants : finalSeats),
    [sessionDetails.participants, finalSeats],
  );

  const [seats, setSeats] = useState<string[]>(initialSeats);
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
    setSeats(initialSeats);
    setIsRunning(false);
    setDone(false);
    return clearTimers;
  }, [sessionDetails.requestId, initialSeats]);

  function startSeating() {
    if (isRunning || done) return;
    setIsRunning(true);

    intervalRef.current = window.setInterval(() => {
      setSeats((prev) => [...prev].sort(() => Math.random() - 0.5));
    }, 120);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setSeats(finalSeats);
      setIsRunning(false);
      setDone(true);
      showToast(
        tr('Phân bổ sơ đồ chỗ ngồi hoàn tất!', 'Seating chart assignment complete!'),
        'success',
      );
    }, 2000);
  }

  function skipSeating() {
    clearTimers();
    setSeats(finalSeats);
    setIsRunning(false);
    setDone(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Sơ đồ chỗ ngồi ngẫu nhiên (Seating Chart)', 'Random Seating Chart')}
      </p>

      <div className="relative flex w-full flex-col gap-6 overflow-hidden rounded-3xl border border-slate-200/50 bg-slate-50/50 p-6 shadow-lg dark:border-slate-800/30 dark:bg-slate-950/20">
        <div className="mb-2 flex justify-center">
          <div className="rounded-lg border border-slate-300 bg-slate-200 px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
            {tr('BÀN GIÁO VIÊN / BẢNG ĐEN', 'FRONT / BOARD')}
          </div>
        </div>

        <div className="w-full overflow-x-auto pb-1">
          <div
            className="mx-auto grid gap-2.5 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(84px, 1fr))`,
              minWidth: cols > 3 ? `${cols * 92}px` : undefined,
            }}
          >
            {seats.map((name, idx) => (
              <div
                key={`${name}-${idx}`}
                className={`flex aspect-[4/3] min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-2 shadow-sm transition-[opacity,transform] duration-300 sm:p-2.5 dark:border-slate-800 dark:bg-slate-900 ${
                  isRunning ? 'animate-pulse' : ''
                } ${!done && !isRunning ? 'select-none opacity-40' : ''}`}
              >
                <span className="text-[9px] font-bold text-slate-400">
                  {tr('Bàn', 'Seat')} {idx + 1}
                </span>
                <span className="my-auto w-full truncate text-center text-xs font-extrabold text-slate-800 dark:text-white">
                  {name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {!done && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isRunning}
            onClick={startSeating}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isRunning ? tr('ĐANG PHÂN BỔ...', 'ASSIGNING...') : tr('BẮT ĐẦU PHÂN CHỖ', 'ASSIGN SEATS')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipSeating}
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
            {tr('Sơ đồ chỗ ngồi hoàn thành!', 'Seating chart completed!')}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {tr(
              'Các vị trí chỗ ngồi đã được phân bổ ngẫu nhiên minh bạch.',
              'All seats were randomly and transparently assigned.',
            )}
          </p>
        </div>
      )}
    </div>
  );
}
