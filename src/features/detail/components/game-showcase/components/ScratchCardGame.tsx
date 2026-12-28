import { useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import type { GameComponentProps } from '../game.types';

export function ScratchCardGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const [scratchDone, setScratchDone] = useState(false);

  const initCover = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isEn ? 'Scratch here to reveal' : 'Cào tại đây để mở số',
      canvas.width / 2,
      canvas.height / 2 + 4,
    );
  }, [isEn]);

  useEffect(() => {
    setScratchDone(false);
    initCover();
  }, [sessionDetails.requestId, initCover]);

  function scratchAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas || scratchDone) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  function autoScratch() {
    setScratchDone(true);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  return (
    <div className="mx-auto flex flex-col items-center space-y-6 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Vé số cào may mắn', 'Scratch Card')}
      </p>

      <div className="relative mx-auto flex h-[120px] w-[240px] flex-col items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-lg dark:border-slate-800/20 dark:bg-slate-950/60">
        <div className="absolute inset-0 flex select-all flex-col items-center justify-center space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {tr('Con số cào được', 'Revealed number')}
          </span>
          <span className="font-mono text-4xl font-black text-primary">
            {clientResult.result}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={240}
          height={120}
          onMouseDown={(e) => {
            isDrawingRef.current = true;
            scratchAt(e.clientX, e.clientY);
          }}
          onMouseMove={(e) => {
            if (isDrawingRef.current) scratchAt(e.clientX, e.clientY);
          }}
          onMouseUp={() => {
            isDrawingRef.current = false;
          }}
          onMouseLeave={() => {
            isDrawingRef.current = false;
          }}
          onTouchStart={(e) => {
            const touch = e.touches[0];
            if (touch) scratchAt(touch.clientX, touch.clientY);
          }}
          onTouchMove={(e) => {
            const touch = e.touches[0];
            if (touch) scratchAt(touch.clientX, touch.clientY);
          }}
          className={`absolute z-10 mx-auto cursor-crosshair transition-opacity duration-300 ${
            scratchDone ? 'pointer-events-none opacity-0' : ''
          }`}
        />
      </div>

      {!scratchDone && (
        <div className="flex w-full justify-center gap-2">
          <button
            type="button"
            onClick={autoScratch}
            className="btn btn-secondary btn-sm cursor-pointer font-bold select-none"
          >
            {tr('Cào tự động', 'Auto scratch')}
          </button>
        </div>
      )}
    </div>
  );
}
