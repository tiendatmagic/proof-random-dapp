import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

type HandType = 'scissors' | 'rock' | 'paper';

const HANDS_VALUE: readonly HandType[] = ['scissors', 'rock', 'paper'];
const HANDS_LABEL = {
  vi: ['Kéo', 'Búa', 'Bao'] as const,
  en: ['Scissors', 'Rock', 'Paper'] as const,
};

function HandIcon({ hand, className }: { hand: HandType; className: string }) {
  if (hand === 'rock') {
    return (
      <svg className={className} viewBox="0 0 448 512" fill="currentColor">
        <path d="M144 0C117.5 0 96 21.5 96 48V96v28.5V176c0 8.8-7.2 16-16 16s-16-7.2-16-16V149.3l-9 7.5C40.4 169 32 187 32 206V244c0 38 16.9 74 46.1 98.3L128 384v96c0 17.7 14.3 32 32 32H320c17.7 0 32-14.3 32-32V374.7c46.9-19 80-65 80-118.7V176 160 144c0-26.5-21.5-48-48-48c-12.4 0-23.6 4.7-32.1 12.3C350 83.5 329.3 64 304 64c-12.4 0-23.6 4.7-32.1 12.3C270 51.5 249.3 32 224 32c-12.4 0-23.6 4.7-32.1 12.3C190 19.5 169.3 0 144 0z" />
      </svg>
    );
  }
  if (hand === 'paper') {
    return (
      <svg className={className} viewBox="0 0 512 512" fill="currentColor">
        <path d="M288 32c0-17.7-14.3-32-32-32s-32 14.3-32 32V240c0 8.8-7.2 16-16 16s-16-7.2-16-16V64c0-17.7-14.3-32-32-32s-32 14.3-32 32V336c0 1.5 0 3.1 .1 4.6L67.6 283c-16-15.2-41.3-14.6-56.6 1.4s-14.6 41.3 1.4 56.6L124.8 448c43.1 41.1 100.4 64 160 64H304c97.2 0 176-78.8 176-176V128c0-17.7-14.3-32-32-32s-32 14.3-32 32V240c0 8.8-7.2 16-16 16s-16-7.2-16-16V64c0-17.7-14.3-32-32-32s-32 14.3-32 32V240c0 8.8-7.2 16-16 16s-16-7.2-16-16V32z" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 512 512" fill="currentColor">
      <path d="M40 208c-22.1 0-40 17.9-40 40s17.9 40 40 40l180.2 0c-7.6 8.5-12.2 19.7-12.2 32c0 25.3 19.5 46 44.3 47.9c-7.7 8.5-12.3 19.8-12.3 32.1c0 26.5 21.5 48 48 48l32 0 64 0c70.7 0 128-57.3 128-128l0-113.1c0-40.2-16-78.8-44.4-107.3C444.8 76.8 413.9 64 381.7 64L336 64c-21.3 0-39.3 13.9-45.6 33.1l74.5 23.7c8.4 2.7 13.1 11.7 10.4 20.1s-11.7 13.1-20.1 10.4L288 129.9l0 .1L84 65.8C62.9 59.2 40.5 70.9 33.8 92s5.1 43.5 26.2 50.2L269.5 208 40 208z" />
    </svg>
  );
}

export function OanTuTiGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const timerRef = useRef<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [done, setDone] = useState(false);

  const outcome = useMemo(() => {
    if (!sessionDetails.randomWord || sessionDetails.randomWord === '0') {
      return {
        playerHand: 'rock' as HandType,
        cpuHand: 'rock' as HandType,
        resultText: tr('Chưa có dữ liệu', 'No data yet'),
        toastMsg: '',
      };
    }
    const seed = BigInt(sessionDetails.randomWord);
    const playerMod = Number(seed % 3n);
    const cpuMod = Number((seed / 3n) % 3n);
    const winnerName = clientResult.winners?.[0] ?? tr('Người chơi', 'Player');
    const labels = isEn ? HANDS_LABEL.en : HANDS_LABEL.vi;

    let resultText = '';
    let toastMsg = '';
    if (playerMod === cpuMod) {
      resultText = tr(
        `Người chơi "${winnerName}" (${labels[playerMod]}) HÒA Máy (${labels[cpuMod]})`,
        `Player "${winnerName}" (${labels[playerMod]}) DREW CPU (${labels[cpuMod]})`,
      );
      toastMsg = tr('Oản tù tì kết thúc! Kết quả HÒA!', 'Match finished! It is a DRAW!');
    } else if (
      (playerMod === 0 && cpuMod === 2) ||
      (playerMod === 1 && cpuMod === 0) ||
      (playerMod === 2 && cpuMod === 1)
    ) {
      resultText = tr(
        `Người chơi "${winnerName}" (${labels[playerMod]}) CHIẾN THẮNG Máy (${labels[cpuMod]})`,
        `Player "${winnerName}" (${labels[playerMod]}) BEAT CPU (${labels[cpuMod]})`,
      );
      toastMsg = tr(
        `Oản tù tì kết thúc! Người chơi ${winnerName} chiến thắng!`,
        `Match finished! ${winnerName} wins!`,
      );
    } else {
      resultText = tr(
        `Máy (${labels[cpuMod]}) CHIẾN THẮNG Người chơi "${winnerName}" (${labels[playerMod]})`,
        `CPU (${labels[cpuMod]}) BEAT Player "${winnerName}" (${labels[playerMod]})`,
      );
      toastMsg = tr('Oản tù tì kết thúc! Máy chiến thắng!', 'Match finished! CPU wins!');
    }

    return {
      playerHand: HANDS_VALUE[playerMod],
      cpuHand: HANDS_VALUE[cpuMod],
      resultText,
      toastMsg,
    };
  }, [sessionDetails.randomWord, clientResult.winners, isEn]);

  useEffect(() => {
    setIsRunning(false);
    setDone(false);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [sessionDetails.requestId]);

  function startOanTuTi() {
    if (isRunning || done) return;
    setIsRunning(true);
    timerRef.current = window.setTimeout(() => {
      setIsRunning(false);
      setDone(true);
      if (outcome.toastMsg) showToast(outcome.toastMsg, 'success');
    }, 2000);
  }

  function skipOanTuTi() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsRunning(false);
    setDone(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Quyết đấu Oản Tù Tì', 'Rock Paper Scissors Match')}
      </p>

      <div className="relative mx-auto flex min-h-[160px] w-full max-w-md items-center justify-between gap-10 overflow-hidden rounded-3xl border border-slate-200/50 bg-slate-50/50 p-8 shadow-lg dark:border-slate-800/30 dark:bg-slate-950/20">
        <div className="flex flex-1 flex-col items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {tr('Người chơi', 'Player')}
          </span>
          <div
            className={`relative flex h-20 w-20 items-center justify-center rounded-2xl border-2 bg-white transition-[background-color,box-shadow,transform] duration-300 dark:bg-slate-900 ${
              isRunning ? 'animate-[bounce_0.15s_infinite] border-primary/40 shadow-sm' : ''
            } ${
              done
                ? 'border-emerald-500 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                : !isRunning
                  ? 'border-slate-200/50 dark:border-slate-800/50'
                  : ''
            }`}
          >
            {!isRunning && !done && (
              <span className="select-none text-4xl font-extrabold text-slate-300 dark:text-slate-600">
                ?
              </span>
            )}
            {isRunning && <HandIcon hand="rock" className="h-10 w-10 shrink-0 text-primary" />}
            {done && (
              <HandIcon hand={outcome.playerHand} className="h-10 w-10 shrink-0 text-emerald-500" />
            )}
          </div>
        </div>

        <span className="select-none text-xs font-black text-slate-400">VS</span>

        <div className="flex flex-1 flex-col items-center gap-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {tr('Máy (CPU)', 'CPU')}
          </span>
          <div
            className={`relative flex h-20 w-20 items-center justify-center rounded-2xl border-2 bg-white transition-[background-color,box-shadow,transform] duration-300 dark:bg-slate-900 ${
              isRunning ? 'animate-[bounce_0.15s_infinite] border-slate-300/40 shadow-sm' : ''
            } ${
              done
                ? 'border-rose-500/50 bg-rose-500/5 shadow-[0_0_10px_rgba(244,63,94,0.15)]'
                : !isRunning
                  ? 'border-slate-200/50 dark:border-slate-800/50'
                  : ''
            }`}
          >
            {!isRunning && !done && (
              <span className="select-none text-4xl font-extrabold text-slate-300 dark:text-slate-600">
                ?
              </span>
            )}
            {isRunning && <HandIcon hand="rock" className="h-10 w-10 shrink-0 text-slate-500" />}
            {done && (
              <HandIcon hand={outcome.cpuHand} className="h-10 w-10 shrink-0 text-rose-500" />
            )}
          </div>
        </div>
      </div>

      {!done && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isRunning}
            onClick={startOanTuTi}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isRunning ? tr('ĐANG ĐẤU...', 'PLAYING...') : tr('OẢN TÙ TÌ RA CÁI NÀY!', 'SHOOT!')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipOanTuTi}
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
        <div className="max-w-sm space-y-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {tr('Kết quả tỉ thí', 'Match result')}
          </div>
          <h3 className="select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-lg font-black leading-relaxed text-transparent">
            {outcome.resultText}
          </h3>
        </div>
      )}
    </div>
  );
}
