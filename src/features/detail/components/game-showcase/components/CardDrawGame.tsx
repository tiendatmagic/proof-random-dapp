import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

interface CardItem {
  name: string;
  isWinner: boolean;
}

export function CardDrawGame({ sessionDetails, clientResult }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const shuffleTimerRef = useRef<number | null>(null);
  const winnerName = clientResult.winners?.[0] ?? sessionDetails.result;

  const initialCards = useMemo<CardItem[]>(() => {
    const others = sessionDetails.participants.filter((p) => p !== winnerName).slice(0, 5);
    const pool: CardItem[] = [
      { name: winnerName, isWinner: true },
      ...others.map((name) => ({ name, isWinner: false })),
    ];
    while (pool.length < 3) {
      pool.push({ name: `${tr('Lá', 'Card')} ${pool.length + 1}`, isWinner: false });
    }
    const seed = Number(BigInt(sessionDetails.randomWord || '1') % BigInt(pool.length));
    const rotated = [...pool.slice(seed), ...pool.slice(0, seed)];
    return rotated;
  }, [sessionDetails.participants, sessionDetails.randomWord, winnerName]);

  const [cards, setCards] = useState<CardItem[]>(initialCards);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [isShuffling, setIsShuffling] = useState(false);
  const [cardDone, setCardDone] = useState(false);

  useEffect(() => {
    setCards(initialCards);
    setFlippedIndices([]);
    setPickedIdx(null);
    setIsShuffling(false);
    setCardDone(false);
    return () => {
      if (shuffleTimerRef.current !== null) window.clearTimeout(shuffleTimerRef.current);
    };
  }, [sessionDetails.requestId, initialCards]);

  function pickCard(idx: number) {
    if (cardDone || isShuffling || pickedIdx !== null) return;
    setPickedIdx(idx);
    setFlippedIndices(cards.map((_, i) => i));
    setCardDone(true);
    showToast(`${tr('Người chiến thắng', 'Winner')}: ${winnerName}`, 'success');
  }

  function shuffleCards() {
    if (isShuffling || cardDone) return;
    setIsShuffling(true);
    shuffleTimerRef.current = window.setTimeout(() => {
      setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
      setIsShuffling(false);
    }, 500);
  }

  function skipCard() {
    setFlippedIndices(cards.map((_, i) => i));
    setCardDone(true);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        {tr('Bốc bài tây tìm người may mắn', 'Draw a card to find the winner')}
      </p>

      <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-4 py-6">
        {cards.map((card, cIdx) => {
          const isFlipped = flippedIndices.includes(cIdx);
          const isPicked = pickedIdx === cIdx;
          return (
            <button
              key={`${card.name}-${cIdx}`}
              type="button"
              onClick={() => pickCard(cIdx)}
              disabled={cardDone || isShuffling || pickedIdx !== null}
              className={`relative h-28 w-20 select-none rounded-xl border transition-[transform,box-shadow,background-color] duration-300 hover:scale-105 active:scale-95 ${
                isPicked ? 'scale-105 border-primary/50 shadow-xl' : ''
              } ${
                isFlipped
                  ? 'bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-white'
                  : 'border-pink-200 bg-pink-50 text-pink-500 shadow-md dark:border-purple-500/20 dark:bg-slate-950 dark:text-purple-400'
              } ${isFlipped && card.isWinner ? 'ring-2 ring-primary' : ''} ${
                cardDone || isShuffling || pickedIdx !== null
                  ? 'pointer-events-none'
                  : 'cursor-pointer'
              }`}
            >
              {!isFlipped ? (
                <div className="flex h-full flex-col items-center justify-center gap-1.5">
                  <svg className="h-6 w-6 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  <span className="text-[8px] font-bold tracking-widest opacity-40">PROOF</span>
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 p-2 text-center">
                  <span
                    className={`text-[8px] font-bold uppercase tracking-wider ${
                      card.isWinner ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {card.isWinner ? tr('Chiến thắng', 'Winner') : tr('Trượt', 'Miss')}
                  </span>
                  <span className="w-full truncate text-xs font-black">{card.name}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {!cardDone && (
        <div className="flex w-full justify-center gap-3">
          {!isShuffling && pickedIdx === null && (
            <button
              type="button"
              onClick={shuffleCards}
              className="btn btn-secondary flex cursor-pointer items-center gap-1.5 text-sm font-bold select-none"
            >
              <span>{tr('Xáo bài', 'Shuffle')}</span>
              <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={skipCard}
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

      {cardDone && (
        <div className="space-y-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            {tr('Người chiến thắng bốc bài tây', 'Card draw winner')}
          </div>
          <h3 className="select-all bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-secondary)] bg-clip-text text-3xl font-black text-transparent">
            {winnerName}
          </h3>
        </div>
      )}
    </div>
  );
}
