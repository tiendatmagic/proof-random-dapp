import { useEffect, useMemo, useRef, useState } from 'react';
import { solidityKeccak256Uint256Pair } from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

const BAU_CUA_ITEMS = [
  { vi: 'Bầu', en: 'Gourd' },
  { vi: 'Cua', en: 'Crab' },
  { vi: 'Tôm', en: 'Shrimp' },
  { vi: 'Cá', en: 'Fish' },
  { vi: 'Gà', en: 'Rooster' },
  { vi: 'Nai', en: 'Deer' },
] as const;

export function BauCuaGame({ sessionDetails }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const timerRef = useRef<number | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [opened, setOpened] = useState(false);

  const dice = useMemo<[number, number, number]>(() => {
    if (!sessionDetails.randomWord || sessionDetails.randomWord === '0') {
      return [0, 0, 0];
    }
    const seed = BigInt(sessionDetails.randomWord);
    const d1 = Number(seed % 6n);
    const d2 = Number(BigInt(solidityKeccak256Uint256Pair(seed, 1n)) % 6n);
    const d3 = Number(BigInt(solidityKeccak256Uint256Pair(seed, 2n)) % 6n);
    return [d1, d2, d3];
  }, [sessionDetails.randomWord]);

  useEffect(() => {
    setIsShaking(false);
    setOpened(false);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [sessionDetails.requestId]);

  function shakeBauCua() {
    if (isShaking || opened) return;
    setIsShaking(true);
    timerRef.current = window.setTimeout(() => {
      setIsShaking(false);
      setOpened(true);
      const winnersText = dice.map((i) => (isEn ? BAU_CUA_ITEMS[i].en : BAU_CUA_ITEMS[i].vi)).join(' - ');
      showToast(`${tr('Kết quả Bầu Cua', 'Bau Cua result')}: ${winnersText}`, 'success');
    }, 2000);
  }

  function skipBauCua() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsShaking(false);
    setOpened(true);
    const winnersText = dice.map((i) => (isEn ? BAU_CUA_ITEMS[i].en : BAU_CUA_ITEMS[i].vi)).join(' - ');
    showToast(`${tr('Kết quả Bầu Cua', 'Bau Cua result')}: ${winnersText}`, 'success');
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Lắc Bầu Cua Tôm Cá', 'Shake Bau Cua Dice')}
      </p>

      <div className="relative mx-auto flex h-48 w-48 items-center justify-center">
        <div
          className={`absolute z-10 mx-auto flex h-36 w-36 select-none items-center justify-center rounded-full border border-slate-200 bg-white shadow-2xl transition-[transform,opacity] duration-700 dark:border-slate-700/50 dark:bg-slate-800/90 ${
            isShaking ? 'animate-[bounce_0.4s_infinite]' : ''
          } ${opened ? 'pointer-events-none -translate-y-5 opacity-0' : ''}`}
        >
          <div className="flex h-24 w-24 items-center justify-center rounded-full border border-slate-200/80 bg-gradient-to-tr from-slate-100 to-slate-200 text-xs font-black tracking-wider text-slate-500 shadow-inner dark:border-slate-700/50 dark:from-slate-800 dark:to-slate-900 dark:text-slate-400">
            {tr('BÁT ÚP', 'COVERED')}
          </div>
        </div>

        <div className="mx-auto flex h-40 w-40 items-center justify-center gap-2.5 rounded-full border-4 border-slate-200/80 bg-slate-100 shadow-inner dark:border-slate-800/40 dark:bg-slate-900">
          {opened ? (
            dice.map((die, idx) => (
              <div
                key={idx}
                className="flex h-11 w-11 select-none items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-primary shadow-md dark:border-primary/40 dark:bg-slate-950"
              >
                {isEn ? BAU_CUA_ITEMS[die].en : BAU_CUA_ITEMS[die].vi}
              </div>
            ))
          ) : !isShaking ? (
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
              {tr('Đang úp bát', 'Bowl covered')}
            </span>
          ) : null}
        </div>
      </div>

      {!opened && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isShaking}
            onClick={shakeBauCua}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isShaking ? tr('ĐANG LẮC...', 'SHAKING...') : tr('LẮC BẦU CUA', 'SHAKE DICE')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <rect x="4" y="4" width="16" height="16" rx="2" strokeWidth={2} />
              <circle cx="8" cy="8" r="1" fill="currentColor" />
              <circle cx="16" cy="16" r="1" fill="currentColor" />
              <circle cx="12" cy="12" r="1" fill="currentColor" />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipBauCua}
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
        <div className="space-y-3 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {tr('Kết quả xúc xắc linh vật', 'Mascot dice result')}
          </div>
          <div className="flex justify-center gap-2.5">
            {dice.map((die, idx) => (
              <div
                key={idx}
                className="select-none rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-extrabold text-primary"
              >
                {isEn ? BAU_CUA_ITEMS[die].en : BAU_CUA_ITEMS[die].vi}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
