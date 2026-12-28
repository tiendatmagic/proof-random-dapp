import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

export function WhatToEatGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const timerRef = useRef<number | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [opened, setOpened] = useState(false);

  const winners = clientResult.winners ?? [];

  useEffect(() => {
    setIsOpening(false);
    setOpened(false);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [sessionDetails.requestId]);

  function startWhatToEat() {
    if (isOpening || opened) return;
    setIsOpening(true);
    timerRef.current = window.setTimeout(() => {
      setIsOpening(false);
      setOpened(true);
      showToast(`${tr('Hôm nay ăn', 'Today’s pick')}: ${winners.join(', ')}!`, 'success');
    }, 1800);
  }

  function skipWhatToEat() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsOpening(false);
    setOpened(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Hôm nay ăn gì?', 'What to Eat?')}
      </p>

      <div className="relative flex h-72 w-72 items-center justify-center">
        <div
          className={`absolute z-20 flex h-44 w-56 items-center justify-center text-slate-400 transition-[transform,opacity] duration-700 dark:text-slate-500 ${
            isOpening ? 'animate-[bounce_0.2s_infinite]' : ''
          } ${opened ? 'pointer-events-none -translate-y-[100px] opacity-0' : ''}`}
        >
          <svg className="h-full w-full drop-shadow-lg" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3a1 1 0 011 1v1h.5A7.5 7.5 0 0121 12.5v1.5H3v-1.5A7.5 7.5 0 0110.5 5H11V4a1 1 0 011-1z" />
            <path d="M2 17h20v2H2z" />
          </svg>
        </div>

        <div
          className={`absolute inset-0 flex flex-col items-center justify-center rounded-full border border-slate-200/50 bg-white p-6 shadow-2xl transition-[transform,opacity] duration-500 dark:border-slate-800/30 dark:bg-slate-900 ${
            opened ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
        >
          <svg
            className="mb-3 h-16 w-16 animate-pulse text-rose-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"
            />
          </svg>

          {winners.length === 1 ? (
            <>
              <span className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-rose-500">
                {tr('Món ngon hôm nay', 'Today’s dish')}
              </span>
              <h3 className="max-w-xs break-words px-2 text-center text-xl font-black leading-snug text-slate-800 dark:text-white">
                {winners[0]}
              </h3>
            </>
          ) : (
            <>
              <span className="mb-2 text-[10px] font-bold uppercase tracking-widest text-rose-500">
                {tr('Thực đơn hôm nay của bạn', 'Your menu for today')}
              </span>
              <div className="flex max-h-[120px] max-w-[200px] flex-wrap justify-center gap-1.5 overflow-y-auto pr-1">
                {winners.map((item, idx) => (
                  <span
                    key={`${item}-${idx}`}
                    className="flex items-center gap-1 rounded-xl border border-slate-200/40 bg-slate-50 px-2.5 py-1 text-[11px] font-extrabold text-slate-800 shadow-sm dark:border-slate-700/40 dark:bg-slate-800/80 dark:text-white"
                  >
                    <span className="h-1 w-1 shrink-0 rounded-full bg-rose-500" />
                    {item}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {!opened && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isOpening}
            onClick={startWhatToEat}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isOpening ? tr('ĐANG MỞ NẮP...', 'OPENING...') : tr('MỞ NẮP ĐĨA BẠC', 'LIFT CLOCHE')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M8 11V7a4 4 0 118 0v4m0 0a2 2 0 100 4 2 2 0 000-4M8 11a2 2 0 110 4 2 2 0 000-4"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipWhatToEat}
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

      {opened && (
        <div className="w-full max-w-sm rounded-2xl border border-rose-500/20 bg-rose-500/5 p-4 text-center">
          <p className="text-xs font-bold text-rose-500 dark:text-rose-400">
            {tr(
              'Thưởng thức món ăn thôi nào! Chúc bạn ngon miệng!',
              'Enjoy your meal! Bon appétit!',
            )}
          </p>
        </div>
      )}
    </div>
  );
}
