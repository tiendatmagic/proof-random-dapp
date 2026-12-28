import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import type { GameComponentProps } from '../game.types';

const TAROT_MEANINGS: Array<{ name: string; descVi: string; descEn: string }> = [
  { name: 'The Fool (Chàng Khờ)', descVi: 'Khởi đầu mới, hành trình phiêu lưu và niềm tin thuần khiết.', descEn: 'New beginnings, a bold leap of faith, and open curiosity.' },
  { name: 'The Magician (Nhà Ảo Thuật)', descVi: 'Ý chí mạnh mẽ, tài năng thiên bẩm và khả năng hiện thực hóa ước mơ.', descEn: 'Focused willpower, skill, and turning vision into reality.' },
  { name: 'The High Priestess (Nữ Tư Tế)', descVi: 'Trực giác nhạy bén, tri thức bí ẩn và thế giới nội tâm sâu sắc.', descEn: 'Sharp intuition, inner wisdom, and quiet reflection.' },
  { name: 'The Empress (Nữ Hoàng)', descVi: 'Sự sung túc, khả năng sáng tạo, tình mẫu tử và thiên nhiên trù phú.', descEn: 'Abundance, creativity, nurturing energy, and growth.' },
  { name: 'The Emperor (Hoàng Đế)', descVi: 'Quyền lực, kỷ luật thép, sự bảo hộ và tính trật tự.', descEn: 'Structure, discipline, steady leadership, and stability.' },
  { name: 'The Hierophant (Giáo Hoàng)', descVi: 'Truyền thống, niềm tin, sự giáo dục và lời khuyên thông thái.', descEn: 'Tradition, mentorship, shared values, and guidance.' },
  { name: 'The Lovers (Tình Nhân)', descVi: 'Tình yêu đôi lứa, sự hòa hợp và những lựa chọn quan trọng từ trái tim.', descEn: 'Harmony, meaningful connection, and heartfelt choices.' },
  { name: 'The Chariot (Chiến Xa)', descVi: 'Chiến thắng vượt bậc nhờ ý chí kiên định và sự kiểm soát.', descEn: 'Victory achieved through determination and self-control.' },
  { name: 'Strength (Sức Mạnh)', descVi: 'Lòng quả cảm, sự nhẫn nại và sức mạnh tinh thần thuần hóa nghịch cảnh.', descEn: 'Quiet courage, patience, and resilient inner strength.' },
  { name: 'The Hermit (Ẩn Sĩ)', descVi: 'Sự chiêm nghiệm, tìm kiếm chân lý nội tâm và sự cô độc thông thái.', descEn: 'Introspection, seeking truth within, and thoughtful solitude.' },
  { name: 'Wheel of Fortune (Vòng Quay Số Phận)', descVi: 'Sự thay đổi định mệnh, cơ hội bất ngờ và chu kỳ mới.', descEn: 'Turning cycles, unexpected opportunity, and change.' },
  { name: 'Justice (Công Lý)', descVi: 'Sự công bằng, chân lý, luật nhân quả và quyết định sáng suốt.', descEn: 'Fairness, truth, accountability, and clear judgment.' },
  { name: 'The Hanged Man (Kẻ Treo)', descVi: 'Sự hy sinh cống hiến, góc nhìn mới mẻ và sự tạm dừng cần thiết.', descEn: 'Letting go, pausing to reflect, and gaining fresh perspective.' },
  { name: 'Death (Tử Thần)', descVi: 'Sự kết thúc để khởi đầu mới, chuyển hóa sâu sắc và buông bỏ.', descEn: 'Endings that clear space for transformation and rebirth.' },
  { name: 'Temperance (Tiết Độ)', descVi: 'Sự cân bằng, hòa hợp, kiên nhẫn và dòng chảy trung dung.', descEn: 'Balance, moderation, patience, and steady alignment.' },
  { name: 'The Devil (Ác Quỷ)', descVi: 'Sự ràng buộc vật chất, cám dỗ và nỗi sợ hãi vô hình.', descEn: 'Attachment, temptation, and recognizing self-imposed limits.' },
  { name: 'The Tower (Tòa Tháp)', descVi: 'Sự sụp đổ bất ngờ, thay đổi đột ngột giải phóng khỏi xiềng xích.', descEn: 'Sudden disruption that breaks old illusions for truth.' },
  { name: 'The Star (Ngôi Sao)', descVi: 'Niềm hy vọng, sự chữa lành vết thương lòng và niềm tin vào tương lai.', descEn: 'Renewed hope, healing, and confidence in the path ahead.' },
  { name: 'The Moon (Mặt Trăng)', descVi: 'Sự mơ hồ, ảo ảnh, nỗi sợ tiềm thức và trực giác trỗi dậy.', descEn: 'Uncertainty, hidden layers, and listening to intuition.' },
  { name: 'The Sun (Mặt Trời)', descVi: 'Thành công rực rỡ, niềm vui tràn ngập, năng lượng tích cực và sự tỏ tường.', descEn: 'Bright success, joy, clarity, and positive energy.' },
  { name: 'Judgement (Phán Xét)', descVi: 'Sự thức tỉnh tâm linh, tiếng gọi lương tri và sự tha thứ giải thoát.', descEn: 'Awakening, renewal, and answering a higher calling.' },
  { name: 'The World (Thế Giới)', descVi: 'Sự hoàn thành viên mãn, thành tựu trọn vẹn và sự tự do tuyệt đối.', descEn: 'Completion, fulfillment, wholeness, and freedom.' },
];

function getTarotDesc(cardName: string, isEn: boolean): string {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const target = clean(cardName);
  const found = TAROT_MEANINGS.find(
    (c) => clean(c.name).includes(target) || target.includes(clean(c.name)),
  );
  if (found) return isEn ? found.descEn : found.descVi;
  return isEn
    ? 'A fortunate card carrying a positive message for you today.'
    : 'Một lá bài may mắn mang thông điệp tích cực cho bạn hôm nay.';
}

interface TarotCardItem {
  name: string;
  desc: string;
  isWinner: boolean;
}

export function TarotGame({ sessionDetails }: GameComponentProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);
  const { showToast } = useToast();
  const timerRef = useRef<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);

  const cards = useMemo<TarotCardItem[]>(() => {
    const participants = sessionDetails.participants;
    if (sessionDetails.drawType === 3) {
      return sessionDetails.result
        .split(',')
        .filter(Boolean)
        .map((idxStr) => {
          const name = participants[Number(idxStr)] ?? 'The Sun (Mặt Trời)';
          return { name, desc: getTarotDesc(name, isEn), isWinner: true };
        });
    }

    const winnerIdx = Number(sessionDetails.result) || 0;
    const winnerName = participants[winnerIdx] ?? 'The Sun (Mặt Trời)';
    const seed = BigInt(sessionDetails.randomWord || '0');
    const fakes = TAROT_MEANINGS.map((c) => c.name).filter((n) => n !== winnerName);
    const fake1 = fakes[Number(seed % BigInt(fakes.length))];
    const fakes2 = fakes.filter((n) => n !== fake1);
    const fake2 = fakes2[Number((seed / 2n) % BigInt(fakes2.length))];
    const winPos = Number(seed % 3n);

    const list: TarotCardItem[] = new Array(3);
    list[winPos] = { name: winnerName, desc: getTarotDesc(winnerName, isEn), isWinner: true };
    const fakePool = [fake1, fake2];
    let fIdx = 0;
    for (let i = 0; i < 3; i++) {
      if (i !== winPos) {
        const name = fakePool[fIdx++];
        list[i] = { name, desc: getTarotDesc(name, isEn), isWinner: false };
      }
    }
    return list;
  }, [sessionDetails.drawType, sessionDetails.participants, sessionDetails.randomWord, sessionDetails.result, isEn]);

  useEffect(() => {
    setIsRunning(false);
    setDone(false);
    setSelectedIdx(null);
    setFlippedIndices([]);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [sessionDetails.requestId]);

  function startTarot(pickIdx?: number) {
    if (isRunning || done) return;
    const targetIdx = pickIdx ?? Math.max(0, cards.findIndex((c) => c.isWinner));
    setSelectedIdx(targetIdx);
    setIsRunning(true);

    timerRef.current = window.setTimeout(() => {
      setIsRunning(false);
      setDone(true);
      const next = cards
        .map((c, i) => (i === targetIdx || c.isWinner ? i : -1))
        .filter((i) => i >= 0);
      setFlippedIndices(next);
      if (sessionDetails.drawType === 3) {
        showToast(
          tr(
            `Đã rút thành công bộ ${cards.length} lá bài Tarot!`,
            `Successfully drew ${cards.length} Tarot cards!`,
          ),
          'success',
        );
      } else {
        const winnerCard = cards.find((c) => c.isWinner);
        if (winnerCard) {
          showToast(
            tr(
              `Bạn đã rút được lá bài: ${winnerCard.name}!`,
              `You drew the card: ${winnerCard.name}!`,
            ),
            'success',
          );
        }
      }
    }, 2000);
  }

  function skipTarot() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsRunning(false);
    setDone(true);
    setFlippedIndices(cards.map((_, i) => i));
  }

  const activeDesc =
    cards[selectedIdx !== null ? selectedIdx : Math.max(0, cards.findIndex((c) => c.isWinner))]
      ?.desc ?? '';

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center space-y-6 px-4 py-2">
      <p className="text-xs font-bold uppercase tracking-widest text-indigo-500">
        {sessionDetails.drawType === 3
          ? tr(`Rút quẻ Tarot (${cards.length} lá bài)`, `Tarot Spread (${cards.length} cards)`)
          : tr('Rút bài Tarot định mệnh', 'Tarot Reading')}
      </p>

      <div className="flex w-full select-none flex-wrap justify-center gap-4 py-4">
        {cards.map((card, idx) => {
          const isFlipped = flippedIndices.includes(idx);
          const isSelected = selectedIdx === idx;
          return (
            <button
              key={`${card.name}-${idx}`}
              type="button"
              onClick={() => startTarot(idx)}
              disabled={isRunning || done}
              className={`relative flex h-56 w-36 items-center justify-center overflow-hidden rounded-2xl border bg-slate-50 shadow-lg transition-[transform,opacity,box-shadow] duration-500 dark:bg-slate-900 ${
                isSelected && done
                  ? 'scale-105 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.5)]'
                  : 'border-slate-200/50 dark:border-slate-800/80'
              } ${!isSelected && done && !card.isWinner ? 'scale-95 opacity-60' : ''} ${
                !done && !isRunning ? 'cursor-pointer hover:-translate-y-2' : 'cursor-default'
              }`}
            >
              {!isFlipped ? (
                <div className="absolute inset-0 flex flex-col items-center justify-between rounded-2xl border-4 border-indigo-200 bg-gradient-to-br from-indigo-50 to-indigo-100 p-3 dark:border-indigo-500/20 dark:from-indigo-950 dark:to-slate-950">
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-xl border border-indigo-200/50 text-indigo-600/50 dark:border-indigo-500/10 dark:text-indigo-400/50">
                    <svg
                      className="h-8 w-8 animate-pulse text-indigo-500/60 dark:text-indigo-400/50"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={1}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m11.314 11.314l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"
                      />
                    </svg>
                    <div className="select-none text-[8px] font-bold uppercase tracking-widest text-indigo-600/40 dark:text-indigo-400/30">
                      TAROT
                    </div>
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-between rounded-2xl bg-white p-3 dark:bg-slate-900">
                  <div className="flex h-full w-full flex-col items-center justify-between rounded-xl border border-slate-200/50 p-2 dark:border-slate-800/80">
                    <span className="text-[8px] font-black uppercase tracking-widest text-indigo-500">
                      {card.isWinner ? tr('LÁ BÀI CỦA BẠN', 'YOUR CARD') : tr('LÁ BÀI ẨN', 'HIDDEN CARD')}
                    </span>

                    <div className="my-1 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-500 dark:bg-indigo-950/20">
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <rect x="5" y="3" width="14" height="18" rx="2" />
                        <path
                          d="M12 7l1 2.5L15.5 10l-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>

                    <div className="text-center">
                      <div className="mb-1 text-[10px] font-black leading-tight text-slate-800 dark:text-white">
                        {card.name.split(' (')[0]}
                      </div>
                      <div className="text-[8px] font-bold text-slate-400 dark:text-slate-500">
                        {card.name.includes(' (') ? `(${card.name.split(' (')[1]}` : ''}
                      </div>
                    </div>

                    <div className="line-clamp-3 text-center text-[7px] leading-normal text-slate-500">
                      {card.desc}
                    </div>
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {!done && (
        <div className="flex w-full justify-center gap-3">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => startTarot()}
            className="btn btn-primary flex cursor-pointer items-center gap-2 text-sm font-black select-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{isRunning ? tr('ĐANG RÚT BÀI...', 'DRAWING...') : tr('TỰ ĐỘNG RÚT BÀI', 'DRAW CARD')}</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <rect x="5" y="3" width="14" height="18" rx="2" strokeWidth={2} />
              <path
                d="M12 7l1 2.5L15.5 10l-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"
                strokeWidth={1.5}
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            onClick={skipTarot}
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

      {done && sessionDetails.drawType === 3 && (
        <div className="w-full max-w-md space-y-3">
          <p className="text-center text-xs font-extrabold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
            {tr('Ý nghĩa các lá bài đã rút', 'Card meanings')}
          </p>
          <div className="max-h-[220px] space-y-3 overflow-y-auto pr-1">
            {cards.map((card, i) => (
              <div
                key={`${card.name}-${i}`}
                className="space-y-1 rounded-xl border border-indigo-500/10 bg-indigo-500/5 p-3"
              >
                <p className="text-xs font-black text-indigo-600 dark:text-indigo-400">
                  {card.name}
                </p>
                <p className="text-[11px] font-medium leading-relaxed text-slate-600 dark:text-slate-300">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {done && sessionDetails.drawType !== 3 && (
        <div className="w-full max-w-sm space-y-2 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 p-4 text-center">
          <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
            {tr('Thông điệp vũ trụ gửi bạn', 'Message for you')}
          </p>
          <p className="text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
            &ldquo;{activeDesc}&rdquo;
          </p>
        </div>
      )}
    </div>
  );
}
