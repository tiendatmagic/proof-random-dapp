import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

export function MysteryBoxGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const timerRef = useRef<number | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [opened, setOpened] = useState(false);

  const winnerName = clientResult.winners?.[0] ?? sessionDetails.result;

  useEffect(() => {
    setIsOpening(false);
    setOpened(false);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [sessionDetails.requestId]);

  function openBox() {
    if (isOpening || opened) return;
    setIsOpening(true);
    timerRef.current = window.setTimeout(() => {
      setIsOpening(false);
      setOpened(true);
      showToast(`${tr('Phần thưởng bí ẩn', 'Mystery reward')}: ${winnerName}`, 'success');
    }, 1500);
  }

  function skipBox() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsOpening(false);
    setOpened(true);
  }

  return (
    <div className="mx-auto flex flex-col items-center space-y-6 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Hộp quà bí ẩn', 'Mystery Box')}
      </p>

      <div className="relative mx-auto flex h-56 w-56 items-center justify-center">
        <div
          className={`flex items-center justify-center transition-transform duration-500 ${
            isOpening ? 'animate-[bounce_0.6s_infinite]' : ''
          } ${opened ? 'scale-105' : ''}`}
        >
          {!opened ? (
            <svg
              className="h-40 w-40 drop-shadow-[0_0_25px_rgba(236,72,153,0.55)]"
              viewBox="0 0 200 200"
              fill="none"
            >
              <ellipse cx="100" cy="180" rx="60" ry="12" fill="rgba(0,0,0,0.15)" />
              <path
                d="M40 90 L100 120 L160 90 L160 160 L100 190 L40 160 Z"
                fill="url(#boxBodyGradClosed)"
              />
              <path d="M100 120 L160 90 L160 160 L100 190 Z" fill="rgba(0,0,0,0.1)" />
              <path d="M90 115 L110 125 L110 185 L90 180 Z" fill="url(#ribbonGradClosed)" />
              <path
                d="M34 76 L100 108 L166 76 L166 94 L100 126 L34 94 Z"
                fill="url(#boxLidGradClosed)"
              />
              <path d="M100 108 L166 76 L166 94 L100 126 Z" fill="rgba(0,0,0,0.1)" />
              <path
                d="M34 76 L100 108 L166 76"
                stroke="url(#ribbonGradClosed)"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M100 70 C75 40, 60 70, 100 75 Z"
                fill="url(#ribbonGradClosed)"
                stroke="#fff"
                strokeWidth="1"
              />
              <path
                d="M100 70 C125 40, 140 70, 100 75 Z"
                fill="url(#ribbonGradClosed)"
                stroke="#fff"
                strokeWidth="1"
              />
              <circle cx="100" cy="72" r="10" fill="#FFE082" stroke="#FFD54F" strokeWidth="2" />
              <defs>
                <linearGradient id="boxBodyGradClosed" x1="40" y1="90" x2="160" y2="190" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
                <linearGradient id="boxLidGradClosed" x1="34" y1="76" x2="166" y2="126" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
                <linearGradient id="ribbonGradClosed" x1="90" y1="70" x2="110" y2="185" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
            </svg>
          ) : (
            <svg
              className="h-40 w-40 drop-shadow-[0_0_35px_rgba(251,191,36,0.6)]"
              viewBox="0 0 200 200"
              fill="none"
            >
              <ellipse cx="100" cy="180" rx="60" ry="12" fill="rgba(0,0,0,0.15)" />
              <path d="M100 120 L50 20 L150 20 Z" fill="url(#magicBeamGradOpen)" opacity="0.35" />
              <circle cx="45" cy="40" r="5" fill="#f43f5e" className="animate-pulse" />
              <circle cx="155" cy="45" r="6" fill="#3b82f6" className="animate-pulse" />
              <circle cx="75" cy="15" r="4" fill="#10b981" />
              <circle cx="125" cy="12" r="5" fill="#fbbf24" />
              <path d="M35 70 L38 73 L35 76 L32 73 Z" fill="#a855f7" />
              <path d="M165 80 L168 83 L165 86 L162 83 Z" fill="#ec4899" />
              <path
                d="M40 90 L100 120 L160 90 L160 160 L100 190 L40 160 Z"
                fill="url(#boxBodyGradOpen)"
              />
              <path d="M100 120 L160 90 L160 160 L100 190 Z" fill="rgba(0,0,0,0.1)" />
              <ellipse cx="100" cy="105" rx="45" ry="15" fill="#fff" opacity="0.9" />
              <path d="M90 115 L110 125 L110 185 L90 180 Z" fill="url(#ribbonGradOpen)" />
              <g style={{ transform: 'translate(-15px, -40px) rotate(-18deg)', transformOrigin: '100px 100px' }}>
                <path
                  d="M34 76 L100 108 L166 76 L166 94 L100 126 L34 94 Z"
                  fill="url(#boxLidGradOpen)"
                />
                <path d="M100 108 L166 76 L166 94 L100 126 Z" fill="rgba(0,0,0,0.1)" />
                <path
                  d="M34 76 L100 108 L166 76"
                  stroke="url(#ribbonGradOpen)"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M100 70 C75 40, 60 70, 100 75 Z"
                  fill="url(#ribbonGradOpen)"
                  stroke="#fff"
                  strokeWidth="1"
                />
                <path
                  d="M100 70 C125 40, 140 70, 100 75 Z"
                  fill="url(#ribbonGradOpen)"
                  stroke="#fff"
                  strokeWidth="1"
                />
                <circle cx="100" cy="72" r="10" fill="#FFE082" stroke="#FFD54F" strokeWidth="2" />
              </g>
              <defs>
                <linearGradient id="boxBodyGradOpen" x1="40" y1="90" x2="160" y2="190" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
                <linearGradient id="boxLidGradOpen" x1="34" y1="76" x2="166" y2="126" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#f43f5e" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
                <linearGradient id="ribbonGradOpen" x1="90" y1="70" x2="110" y2="185" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
                <linearGradient id="magicBeamGradOpen" x1="100" y1="120" x2="100" y2="20" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          )}
        </div>
      </div>

      {!opened && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isOpening}
            onClick={openBox}
            className="btn btn-primary cursor-pointer text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isOpening ? tr('ĐANG MỞ...', 'OPENING...') : tr('MỞ HỘP QUÀ', 'OPEN BOX')}
          </button>
          <button
            type="button"
            onClick={skipBox}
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
        <div className="space-y-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {tr('Phần thưởng trúng giải', 'Winning prize')}
          </div>
          <h3 className="select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-3xl font-black text-transparent">
            {winnerName}
          </h3>
        </div>
      )}
    </div>
  );
}
