import { useEffect, useMemo, useRef, useState } from 'react';
import {
  solidityKeccak256Uint256String,
  type VietlottType,
} from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

function computeVietlott(
  randomWord: string,
  type: VietlottType,
): { numbers: number[]; bonus: number | null } {
  if (!randomWord || randomWord === '0') {
    return { numbers: [], bonus: null };
  }

  let currentSeed = randomWord;

  if (type === 'Mega645') {
    const pool = Array.from({ length: 45 }, (_, i) => i + 1);
    const numbers: number[] = [];
    for (let i = 0; i < 6; i++) {
      const hash = solidityKeccak256Uint256String(currentSeed, `Mega645_${i}`);
      const idx = Number(BigInt(hash) % BigInt(pool.length));
      numbers.push(pool.splice(idx, 1)[0]);
      currentSeed = hash;
    }
    numbers.sort((a, b) => a - b);
    return { numbers, bonus: null };
  }

  if (type === 'Power655') {
    const pool = Array.from({ length: 55 }, (_, i) => i + 1);
    const numbers: number[] = [];
    for (let i = 0; i < 6; i++) {
      const hash = solidityKeccak256Uint256String(currentSeed, `Power655_${i}`);
      const idx = Number(BigInt(hash) % BigInt(pool.length));
      numbers.push(pool.splice(idx, 1)[0]);
      currentSeed = hash;
    }
    numbers.sort((a, b) => a - b);
    const bonusHash = solidityKeccak256Uint256String(currentSeed, 'Power655_Bonus');
    const bonus = pool[Number(BigInt(bonusHash) % BigInt(pool.length))];
    return { numbers, bonus };
  }

  const pool = Array.from({ length: 80 }, (_, i) => i + 1);
  const numbers: number[] = [];
  for (let i = 0; i < 20; i++) {
    const hash = solidityKeccak256Uint256String(currentSeed, `Keno_${i}`);
    const idx = Number(BigInt(hash) % BigInt(pool.length));
    numbers.push(pool.splice(idx, 1)[0]);
    currentSeed = hash;
  }
  numbers.sort((a, b) => a - b);
  return { numbers, bonus: null };
}

const KENO_GRID = Array.from({ length: 80 }, (_, i) => i + 1);

export function VietlottGame({
  sessionDetails,
  onVietlottTypeChange,
}: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const drawTimerRef = useRef<number | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  const [selectedType, setSelectedType] = useState<VietlottType>('Power655');
  const [isDrawing, setIsDrawing] = useState(false);
  const [done, setDone] = useState(false);
  const [revealedNumbers, setRevealedNumbers] = useState<number[]>([]);
  const [revealedBonus, setRevealedBonus] = useState<number | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [spinningNumber, setSpinningNumber] = useState(0);

  const computed = useMemo(
    () => computeVietlott(sessionDetails.randomWord, selectedType),
    [sessionDetails.randomWord, selectedType],
  );

  const clearTimers = () => {
    if (drawTimerRef.current !== null) {
      window.clearInterval(drawTimerRef.current);
      drawTimerRef.current = null;
    }
    if (spinTimerRef.current !== null) {
      window.clearInterval(spinTimerRef.current);
      spinTimerRef.current = null;
    }
  };

  useEffect(() => {
    clearTimers();
    setIsDrawing(false);
    setDone(false);
    setRevealedNumbers([]);
    setRevealedBonus(null);
    setRevealedCount(0);
    setSpinningNumber(0);
    return clearTimers;
  }, [sessionDetails.requestId, selectedType]);

  function handleSelectType(next: VietlottType) {
    if (isDrawing) return;
    setSelectedType(next);
    onVietlottTypeChange?.(next);
  }

  function startDraw() {
    if (isDrawing || done) return;
    clearTimers();
    setIsDrawing(true);
    setRevealedNumbers([]);
    setRevealedBonus(null);
    setRevealedCount(0);

    const maxVal = selectedType === 'Keno' ? 80 : selectedType === 'Power655' ? 55 : 45;
    const totalBalls = selectedType === 'Keno' ? 20 : selectedType === 'Power655' ? 7 : 6;
    let count = 0;

    spinTimerRef.current = window.setInterval(() => {
      setSpinningNumber(Math.floor(Math.random() * maxVal) + 1);
    }, 50);

    drawTimerRef.current = window.setInterval(() => {
      if (selectedType === 'Power655' && count === 6) {
        setRevealedBonus(computed.bonus);
      } else if (computed.numbers[count] !== undefined) {
        const nextNum = computed.numbers[count];
        setRevealedNumbers((prev) => [...prev, nextNum]);
      }
      count += 1;
      setRevealedCount(count);

      if (count >= totalBalls) {
        clearTimers();
        setIsDrawing(false);
        setDone(true);
        const message =
          selectedType === 'Keno'
            ? tr('Bảng số Keno đã được chốt!', 'Keno board finalized!')
            : selectedType === 'Power655'
              ? tr(
                  `Chúc mừng bạn đã quay được bộ số Power 6/55: ${computed.numbers.join(', ')} | Số phụ: ${computed.bonus}`,
                  `Power 6/55 drawn: ${computed.numbers.join(', ')} | Bonus: ${computed.bonus}`,
                )
              : tr(
                  `Chúc mừng bạn đã quay được bộ số Mega 6/45: ${computed.numbers.join(', ')}`,
                  `Mega 6/45 drawn: ${computed.numbers.join(', ')}`,
                );
        showToast(message, 'success');
      }
    }, 900);
  }

  function skipDraw() {
    clearTimers();
    const totalBalls = selectedType === 'Keno' ? 20 : selectedType === 'Power655' ? 7 : 6;
    setRevealedNumbers(computed.numbers);
    setRevealedBonus(selectedType === 'Power655' ? computed.bonus : null);
    setRevealedCount(totalBalls);
    setIsDrawing(false);
    setDone(true);
    const message =
      selectedType === 'Keno'
        ? tr('Bảng số Keno đã được chốt!', 'Keno board finalized!')
        : selectedType === 'Power655'
          ? tr(
              `Bộ số Power 6/55: ${computed.numbers.join(', ')} | Số phụ: ${computed.bonus}`,
              `Power 6/55: ${computed.numbers.join(', ')} | Bonus: ${computed.bonus}`,
            )
          : tr(
              `Bộ số Mega 6/45: ${computed.numbers.join(', ')}`,
              `Mega 6/45: ${computed.numbers.join(', ')}`,
            );
    showToast(message, 'success');
  }

  const tabs: { id: VietlottType; label: string }[] = [
    { id: 'Power655', label: 'Power 6/55' },
    { id: 'Mega645', label: 'Mega 6/45' },
    { id: 'Keno', label: 'Keno' },
  ];

  const totalTarget = selectedType === 'Power655' ? 7 : 6;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Mô phỏng Xổ số Vietlott', 'Vietlott Lottery Simulation')}
      </p>

      <div className="mx-auto flex w-full max-w-xs justify-center rounded-xl border border-slate-200/50 bg-slate-100 p-1 dark:border-slate-800/50 dark:bg-slate-900">
        {tabs.map((tab) => {
          const active = selectedType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={isDrawing}
              onClick={() => handleSelectType(tab.id)}
              className={`flex-1 cursor-pointer rounded-lg py-1.5 text-xs font-bold select-none transition-[background-color,box-shadow,transform,scale] duration-150 active:scale-[0.98] disabled:cursor-not-allowed ${
                active
                  ? 'bg-white text-primary shadow-sm dark:bg-slate-800'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {selectedType !== 'Keno' ? (
        <div className="flex min-h-[160px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200/50 bg-slate-50/50 py-8 dark:border-slate-800/30 dark:bg-slate-950/20">
          <div className="flex flex-wrap items-center justify-center gap-3 px-4">
            {revealedNumbers.map((num, idx) => (
              <div
                key={`${num}-${idx}`}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-400 bg-gradient-to-tr from-rose-500 to-red-600 text-lg font-bold tabular-nums text-white shadow-lg"
              >
                {num < 10 ? `0${num}` : num}
              </div>
            ))}

            {isDrawing && revealedCount < totalTarget && (
              <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-full border border-slate-400 bg-slate-300 text-lg font-bold tabular-nums text-slate-700 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {spinningNumber < 10 ? `0${spinningNumber}` : spinningNumber}
              </div>
            )}

            {selectedType === 'Power655' && (
              <>
                {(revealedCount >= 7 || (isDrawing && revealedCount === 6)) && (
                  <span className="mx-1 select-none text-xl font-bold text-amber-500">+</span>
                )}
                {revealedBonus !== null && (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-300 bg-gradient-to-tr from-amber-400 to-amber-500 text-lg font-bold tabular-nums text-slate-900 shadow-lg">
                    {revealedBonus < 10 ? `0${revealedBonus}` : revealedBonus}
                  </div>
                )}
              </>
            )}

            {!isDrawing && !done && (
              <>
                {[1, 2, 3, 4, 5, 6].map((slot) => (
                  <div
                    key={slot}
                    className="flex h-12 w-12 select-none items-center justify-center rounded-full border border-dashed border-slate-300 text-xs font-bold text-slate-300 dark:border-slate-800 dark:text-slate-700"
                  >
                    ?
                  </div>
                ))}
                {selectedType === 'Power655' && (
                  <>
                    <span className="mx-1 select-none text-xl font-bold text-slate-200 dark:text-slate-800">
                      +
                    </span>
                    <div className="flex h-12 w-12 select-none items-center justify-center rounded-full border border-dashed border-amber-300/40 text-xs font-bold text-amber-300/50">
                      ?
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="w-full rounded-2xl border border-slate-200/50 bg-slate-50/50 p-2.5 sm:p-4 dark:border-slate-800/30 dark:bg-slate-950/20">
          <div className="mx-auto grid max-w-sm grid-cols-10 gap-1 sm:gap-1.5">
            {KENO_GRID.map((cell) => {
              const hit = revealedNumbers.includes(cell);
              const spinning = isDrawing && spinningNumber === cell;
              return (
                <div
                  key={cell}
                  className={`flex aspect-square items-center justify-center rounded-md border text-[9px] font-bold tabular-nums transition-[background-color,transform,scale,box-shadow] duration-200 sm:text-[10px] ${
                    hit
                      ? 'scale-105 border-emerald-400 bg-emerald-500 text-white shadow-md'
                      : 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800/40 dark:bg-slate-900/60 dark:text-slate-600'
                  } ${spinning ? 'animate-pulse ring-2 ring-emerald-500' : ''}`}
                >
                  {cell}
                </div>
              );
            })}
          </div>
          <div className="mt-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {tr('Đã xổ', 'Drawn')}: {revealedNumbers.length} / 20 {tr('số', 'balls')}
          </div>
        </div>
      )}

      {!done && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isDrawing}
            onClick={startDraw}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isDrawing ? tr('ĐANG QUAY SỐ...', 'DRAWING...') : tr('BẮT ĐẦU QUAY SỐ', 'START DRAW')}</span>
            <svg
              className={`h-4 w-4 shrink-0 ${isDrawing ? 'animate-spin' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipDraw}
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
        <div className="space-y-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {selectedType === 'Power655' && tr('Giải thưởng Vietlott Power 6/55', 'Vietlott Power 6/55 Result')}
            {selectedType === 'Mega645' && tr('Giải thưởng Vietlott Mega 6/45', 'Vietlott Mega 6/45 Result')}
            {selectedType === 'Keno' && tr('Kết quả xổ số Vietlott Keno', 'Vietlott Keno Result')}
          </div>
          <h3 className="mx-auto max-w-md select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-xl font-black leading-relaxed text-transparent">
            {revealedNumbers.join(' - ')}
            {selectedType === 'Power655' && revealedBonus !== null && (
              <span> (+ {revealedBonus})</span>
            )}
          </h3>
        </div>
      )}
    </div>
  );
}
