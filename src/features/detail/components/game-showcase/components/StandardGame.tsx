import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import { CopyToClipboard } from '@/shared/components';
import type { GameComponentProps } from '../game.types';

export function StandardGame({ skinType, sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const isCoinMode = sessionDetails.drawType === 4 || skinType === 'CoinFlip';
  const isDiceMode = sessionDetails.drawType === 5 || skinType === 'Dice';
  const isLetterMode = sessionDetails.drawType === 8 || skinType === 'RandomLetter';

  const [isCoinRunning, setIsCoinRunning] = useState(false);
  const [coinDone, setCoinDone] = useState(false);
  const [tempCoinValues, setTempCoinValues] = useState<string[]>([]);

  const [isDiceRunning, setIsDiceRunning] = useState(false);
  const [diceDone, setDiceDone] = useState(false);
  const [tempDiceValues, setTempDiceValues] = useState<string[]>([]);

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
    setIsCoinRunning(false);
    setCoinDone(false);
    setTempCoinValues([]);
    setIsDiceRunning(false);
    setDiceDone(false);
    setTempDiceValues([]);
    return clearTimers;
  }, [sessionDetails.requestId]);

  const rawWinners = (clientResult.winners ?? []).map((w) => w.replace(/_\d+$/, ''));
  const isNumberWinners = rawWinners.length > 0 && !Number.isNaN(Number(rawWinners[0]));

  function startCoinFlip() {
    if (isCoinRunning || coinDone) return;
    setIsCoinRunning(true);
    const count = sessionDetails.drawType === 3 ? Math.max(1, sessionDetails.param2) : 1;

    intervalRef.current = window.setInterval(() => {
      setTempCoinValues(
        Array.from({ length: count }, () => (Math.random() > 0.5 ? 'Heads' : 'Tails')),
      );
    }, 100);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setIsCoinRunning(false);
      setCoinDone(true);
      setTempCoinValues(rawWinners);
      if (rawWinners.length === 1) {
        showToast(
          tr(
            `Đồng xu đã dừng! Kết quả là: ${rawWinners[0] === 'Heads' ? 'Ngửa (Heads)' : 'Sấp (Tails)'}!`,
            `Coin stopped! Result: ${rawWinners[0]}!`,
          ),
          'success',
        );
      } else {
        const heads = rawWinners.filter((x) => x === 'Heads').length;
        showToast(
          tr(
            `Các đồng xu đã dừng! Kết quả: ${heads} Ngửa (Heads) - ${rawWinners.length - heads} Sấp (Tails)!`,
            `Coins stopped! Result: ${heads} Heads - ${rawWinners.length - heads} Tails!`,
          ),
          'success',
        );
      }
    }, 3000);
  }

  function skipCoinFlip() {
    clearTimers();
    setIsCoinRunning(false);
    setCoinDone(true);
    setTempCoinValues(rawWinners);
  }

  function startDiceRoll() {
    if (isDiceRunning || diceDone) return;
    setIsDiceRunning(true);
    const count = sessionDetails.drawType === 3 ? Math.max(1, sessionDetails.param2) : 1;
    const sides =
      sessionDetails.drawType === 3
        ? Math.max(6, Math.round(sessionDetails.param1 / count))
        : Math.max(6, sessionDetails.param1);

    intervalRef.current = window.setInterval(() => {
      setTempDiceValues(
        Array.from({ length: count }, () => String(Math.floor(Math.random() * sides) + 1)),
      );
    }, 90);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setIsDiceRunning(false);
      setDiceDone(true);
      setTempDiceValues(rawWinners.map((w) => w.replace(/^(Mặt |Side )/, '')));
      showToast(tr('Tung xúc xắc hoàn tất!', 'Dice roll complete!'), 'success');
    }, 2400);
  }

  function skipDiceRoll() {
    clearTimers();
    setIsDiceRunning(false);
    setDiceDone(true);
    setTempDiceValues(rawWinners.map((w) => w.replace(/^(Mặt |Side )/, '')));
  }

  return (
    <div className="flex w-full flex-col items-center justify-center py-2 text-center">
      {sessionDetails.drawType === 1 && (
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {tr('Con số may mắn trúng giải', 'Winning random number')}
          </p>
          <div className="select-all break-words bg-gradient-to-tr from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text font-mono text-5xl font-black text-transparent drop-shadow-[0_10px_25px_rgba(13,148,136,0.25)] sm:text-7xl">
            {clientResult.result}
          </div>
          <div className="text-xs font-bold text-slate-400">
            {tr('Thuộc khoảng', 'Range')}: [{sessionDetails.param1} - {sessionDetails.param2}]
          </div>
        </div>
      )}

      {sessionDetails.drawType === 2 && (
        <div className="space-y-6">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {tr('Người chiến thắng duy nhất', 'Selected winner')}
          </p>
          <div className="space-y-3">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
              <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z"
                />
              </svg>
            </div>
            <h3 className="select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-3xl font-black text-transparent">
              {rawWinners[0] ?? sessionDetails.result}
            </h3>
            <p className="text-xs font-bold text-slate-400">
              {tr('Chỉ số danh sách', 'List index')}: {clientResult.result}
            </p>
          </div>
        </div>
      )}

      {sessionDetails.drawType === 3 &&
        skinType !== 'Dice' &&
        skinType !== 'RandomLetter' &&
        skinType !== 'CoinFlip' && (
          <div className="w-full max-w-4xl space-y-6 px-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-400">
              {isNumberWinners
                ? tr('Danh sách các con số trúng giải', 'Drawn winning numbers')
                : tr('Danh sách những người chiến thắng', 'Selected winners')}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {rawWinners.map((name, i) => (
                <div
                  key={`${name}-${i}`}
                  className="flex items-center gap-3 rounded-xl border border-primary/15 bg-gradient-to-tr from-primary/5 to-white p-4 shadow-sm dark:from-primary/10 dark:to-slate-900"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-sm font-extrabold text-primary">
                    {i + 1}
                  </div>
                  <div className="text-left">
                    <span className="block select-all text-sm font-extrabold text-slate-800 dark:text-white">
                      {isNumberWinners ? `${tr('Số', 'Number')} ${name}` : name}
                    </span>
                    {!isNumberWinners && (
                      <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        Index: {clientResult.result.split(',')[i]}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {isCoinMode && (
        <div className="flex w-full max-w-4xl flex-col items-center space-y-6 px-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {tr('Kết quả lật đồng xu', 'Coin flip result')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 py-4">
            {!coinDone &&
              !isCoinRunning &&
              Array.from({
                length: sessionDetails.drawType === 3 ? Math.max(1, sessionDetails.param2) : 1,
              }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-slate-200/50 bg-white/40 font-mono text-2xl font-black text-slate-400 shadow-sm dark:border-slate-800/50 dark:bg-slate-950/40 dark:text-slate-600"
                >
                  ?
                </div>
              ))}

            {(isCoinRunning || coinDone) &&
              tempCoinValues.map((val, i) => (
                <div
                  key={i}
                  style={{ animationDelay: `${i * 150}ms` }}
                  className={`flex h-24 w-24 select-none items-center justify-center rounded-full border-4 border-slate-200 bg-white text-slate-800 shadow-md dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:shadow-slate-950/50 ${
                    isCoinRunning ? 'animate-spin' : ''
                  }`}
                >
                  <div className="flex flex-col items-center justify-center gap-0.5">
                    <span className="text-2xl">🪙</span>
                    {!isCoinRunning && (
                      <span className="text-xs font-black uppercase tracking-wider">
                        {val === 'Heads' ? 'HEADS' : 'TAILS'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
          </div>

          {coinDone && (
            <div className="space-y-1 text-center">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {tr('Kết quả', 'Result')}
              </p>
              <p className="text-2xl font-black text-slate-800 dark:text-white">
                {tempCoinValues.length === 1
                  ? tempCoinValues[0] === 'Heads'
                    ? tr('Ngửa (Heads)', 'Heads')
                    : tr('Sấp (Tails)', 'Tails')
                  : tr(
                      `${tempCoinValues.filter((x) => x === 'Heads').length} Ngửa (Heads) - ${
                        tempCoinValues.filter((x) => x !== 'Heads').length
                      } Sấp (Tails)`,
                      `${tempCoinValues.filter((x) => x === 'Heads').length} Heads - ${
                        tempCoinValues.filter((x) => x !== 'Heads').length
                      } Tails`,
                    )}
              </p>
            </div>
          )}

          {!coinDone && (
            <div className="flex w-full justify-center gap-3">
              <button
                type="button"
                disabled={isCoinRunning}
                onClick={startCoinFlip}
                className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375"
                  />
                </svg>
                <span>{isCoinRunning ? tr('ĐANG LẬT...', 'FLIPPING...') : tr('LẬT ĐỒNG XU', 'FLIP COIN')}</span>
              </button>
              <button
                type="button"
                onClick={skipCoinFlip}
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
        </div>
      )}

      {isDiceMode && (
        <div className="w-full max-w-4xl space-y-6 px-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {tr('Quân xúc xắc lật được', 'Rolled dice result')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 py-4">
            {!diceDone &&
              !isDiceRunning &&
              Array.from({
                length: sessionDetails.drawType === 3 ? Math.max(1, sessionDetails.param2) : 1,
              }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-slate-200/50 bg-white/40 font-mono text-3xl font-black text-slate-400 shadow-sm dark:border-slate-800/50 dark:bg-slate-950/40 dark:text-slate-600"
                >
                  ?
                </div>
              ))}

            {(isDiceRunning || diceDone) &&
              tempDiceValues.map((val, i) => (
                <div
                  key={i}
                  style={{ animationDelay: `${i * 150}ms` }}
                  className={`flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-primary/40 bg-slate-50 font-mono text-3xl font-black text-primary shadow-lg shadow-primary/10 dark:bg-slate-950 ${
                    isDiceRunning ? 'animate-bounce' : ''
                  }`}
                >
                  {val}
                </div>
              ))}
          </div>

          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            {tr('Loại xúc xắc', 'Dice type')}:{' '}
            {sessionDetails.drawType === 3
              ? Math.max(6, Math.round(sessionDetails.param1 / Math.max(1, sessionDetails.param2)))
              : sessionDetails.param1}{' '}
            {tr('mặt', 'sides')}
          </p>

          {!diceDone && (
            <div className="flex w-full justify-center gap-3">
              <button
                type="button"
                disabled={isDiceRunning}
                onClick={startDiceRoll}
                className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"
                  />
                </svg>
                <span>{isDiceRunning ? tr('ĐANG TUNG...', 'ROLLING...') : tr('TUNG XÚC XẮC', 'ROLL DICE')}</span>
              </button>
              <button
                type="button"
                onClick={skipDiceRoll}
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
        </div>
      )}

      {sessionDetails.drawType === 6 && (
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {tr('Kết quả bốc được', 'Even / Odd result')}
          </p>
          <div className="select-all rounded-2xl border border-primary/15 bg-gradient-to-r from-[var(--color-primary)]/10 to-[var(--color-secondary)]/10 px-8 py-3.5 text-2xl font-black uppercase tracking-wider text-primary shadow-sm">
            {clientResult.result === 'Even' ? tr('Số Chẵn', 'Even') : tr('Số Lẻ', 'Odd')}
          </div>
        </div>
      )}

      {sessionDetails.drawType === 7 && (
        <div className="space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {tr('Mã màu ngẫu nhiên sinh ra', 'Generated random color')}
          </p>
          <div className="space-y-3">
            <div
              style={{ backgroundColor: clientResult.result }}
              className="mx-auto h-24 w-24 rounded-2xl border-4 border-white shadow-xl shadow-slate-300/40 dark:border-slate-900 dark:shadow-slate-900/50"
            />
            <div className="flex items-center justify-center gap-2">
              <span className="select-all font-mono text-xl font-black text-slate-800 dark:text-white">
                {clientResult.result}
              </span>
              <CopyToClipboard text={clientResult.result} size="sm" />
            </div>
          </div>
        </div>
      )}

      {isLetterMode && (
        <div className="w-full max-w-4xl space-y-6 px-4">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            {skinType === 'RandomLetter'
              ? tr('Danh sách các chữ cái bốc được', 'Drawn random letters')
              : tr('Chữ cái bốc được', 'Drawn random letter')}
          </p>

          {skinType !== 'RandomLetter' ? (
            <div className="select-all break-words bg-gradient-to-tr from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text font-mono text-5xl font-black text-transparent sm:text-7xl">
              {clientResult.result}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-4 py-2">
              {rawWinners.map((letter, i) => (
                <div
                  key={`${letter}-${i}`}
                  className="flex h-16 w-16 select-all items-center justify-center rounded-full border-2 border-primary/40 bg-gradient-to-tr from-primary/5 to-white font-mono text-2xl font-black text-primary shadow-sm dark:from-primary/10 dark:to-slate-900"
                >
                  {letter}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {sessionDetails.drawType === 9 && clientResult.teams && (
        <div className="w-full max-w-5xl space-y-6 px-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-slate-400">
            {tr('Kết quả phân chia các đội', 'Team assignment result')}
          </p>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {clientResult.teams.map((team) => (
              <div
                key={team.name}
                className="overflow-hidden rounded-xl border border-slate-200/50 bg-white/50 shadow-sm dark:border-slate-800/50 dark:bg-slate-950/20"
              >
                <div className="flex items-center justify-between border-b border-slate-200/30 bg-gradient-to-r from-primary/10 to-secondary/10 px-4 py-3 text-left dark:border-slate-800/30">
                  <span className="text-sm font-extrabold text-primary">{team.name}</span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {team.members.length} {tr('thành viên', 'members')}
                  </span>
                </div>
                <ul className="space-y-2 p-3.5 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {team.members.map((member, idx) => (
                    <li
                      key={`${team.name}-${idx}`}
                      className="flex select-all items-center gap-2 py-1 hover:text-primary"
                    >
                      <span className="h-1 w-1 rounded-full bg-slate-400" />
                      {member}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
