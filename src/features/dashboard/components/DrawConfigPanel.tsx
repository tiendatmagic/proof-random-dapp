import { Button, Input } from '@/shared/components';
import { useI18n } from '@/core/contexts/i18n.context';

export interface DrawConfigPanelProps {
  drawType: number;
  selectedSkin: string;
  onSelectedSkinChange: (skin: string) => void;
  numMin: number;
  onNumMinChange: (value: number) => void;
  numMax: number;
  onNumMaxChange: (value: number) => void;
  numWinners: number;
  onNumWinnersChange: (value: number) => void;
  diceSides: number;
  onDiceSidesChange: (value: number) => void;
  numTeams: number;
  onNumTeamsChange: (value: number) => void;
}

function parseNumber(raw: string, fallback: number): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

export function DrawConfigPanel({
  drawType,
  selectedSkin,
  onSelectedSkinChange,
  numMin,
  onNumMinChange,
  numMax,
  onNumMaxChange,
  numWinners,
  onNumWinnersChange,
  diceSides,
  onDiceSidesChange,
  numTeams,
  onNumTeamsChange,
}: DrawConfigPanelProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = (vi: string, en: string) => (isEn ? en : vi);

  const seatingCols = selectedSkin.startsWith('Seating-')
    ? parseInt(selectedSkin.split('-')[1] ?? '4', 10) || 4
    : 4;

  return (
    <div className="space-y-4">
      {drawType === 1 &&
        selectedSkin !== 'ScratchCard' &&
        selectedSkin !== 'Vietlott' &&
        selectedSkin !== 'Bingo' &&
        selectedSkin !== 'OanTuTi' && (
          <div className="space-y-4">
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Quay ra một hoặc nhiều số ngẫu nhiên nằm trong khoảng số Min và Max của bạn.',
                'Draw one or more random numbers within your configured Min and Max range.',
              )}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Input
                type="number"
                label={tr('Số tối thiểu (Min)', 'Minimum (Min)')}
                value={String(numMin)}
                onChange={(e) => onNumMinChange(parseNumber(e.target.value, 1))}
              />
              <Input
                type="number"
                label={tr('Số tối đa (Max)', 'Maximum (Max)')}
                max={100}
                value={String(numMax)}
                onChange={(e) => onNumMaxChange(parseNumber(e.target.value, 100))}
              />
            </div>
            <Input
              type="number"
              label={tr('Số lượng số cần quay', 'Numbers to draw')}
              min={1}
              value={String(numWinners)}
              onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
              placeholder={tr('Mặc định: 1', 'Default: 1')}
            />
          </div>
        )}

      {selectedSkin === 'ScratchCard' && (
        <div className="space-y-3">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Tạo một vé cào may mắn. Số ngẫu nhiên on-chain (1-100) sẽ được dùng để cào mở thưởng.',
              'Create a scratch card draw. An on-chain random number (1-100) reveals the result.',
            )}
          </p>
          <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-center text-xs font-bold text-primary dark:border-slate-800/60 dark:bg-slate-950/40">
            {tr('Khoảng số cào mặc định: 1 - 100', 'Default scratch range: 1 - 100')}
          </div>
        </div>
      )}

      {selectedSkin === 'Vietlott' && (
        <div className="space-y-3">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Mô phỏng xổ số Vietlott chuyên nghiệp. Chọn quay thưởng Power 6/55, Mega 6/45, hoặc Keno từ kết quả ngẫu nhiên của Chainlink VRF.',
              'Simulate Vietlott lottery draws (Power 6/55, Mega 6/45, or Keno) powered by Chainlink VRF randomness.',
            )}
          </p>
          <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-center text-xs font-bold text-primary dark:border-slate-800/60 dark:bg-slate-950/40">
            {tr(
              'Tự động băm kết quả VRF để sinh bộ số xổ số minh bạch',
              'Automatically hashes the VRF seed into verifiable number sets',
            )}
          </div>
        </div>
      )}

      {selectedSkin === 'OanTuTi' && (
        <div className="space-y-3">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Oản tù tì (Kéo · Búa · Bao) công bằng on-chain giữa Người chơi và Máy dựa trên randomWord của Chainlink VRF.',
              'Fair on-chain Rock · Paper · Scissors match between Player and CPU driven by Chainlink VRF.',
            )}
          </p>
          <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-center text-xs font-bold text-primary dark:border-slate-800/60 dark:bg-slate-950/40">
            Player = randomWord % 3 · CPU = (randomWord / 3) % 3
          </div>
        </div>
      )}

      {selectedSkin === 'Bingo' && (
        <div className="space-y-4">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Quay số Bingo (Bingo Caller): Quay bóng số ngẫu nhiên từ 1 đến 90 bằng lồng quay số sinh động.',
              'Bingo Caller: Draw random numbered balls from 1 to 90 inside an animated wire cage.',
            )}
          </p>
          <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-center text-xs font-bold text-primary dark:border-slate-800/60 dark:bg-slate-950/40">
            {tr('Khoảng số quay mặc định: 1 - 90', 'Default ball range: 1 - 90')}
          </div>
          <Input
            type="number"
            label={tr('Số lượng bóng cần quay', 'Balls to draw')}
            min={1}
            max={90}
            value={String(numWinners)}
            onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
          />
        </div>
      )}

      {drawType === 2 && (
        <div className="space-y-4">
          {!selectedSkin && (
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Chọn ngẫu nhiên 1 người may mắn duy nhất từ danh sách người tham gia ở cột bên trái.',
                'Randomly select a single winner from the participant list on the left.',
              )}
            </p>
          )}
          {selectedSkin === 'LuckyWheel' && (
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Vòng quay may mắn (Lucky Wheel): Chọn 1 người chiến thắng từ danh sách với hiệu ứng quay tròn trực quan.',
                'Lucky Wheel: Pick one winner from your list with a smooth spinning wheel animation.',
              )}
            </p>
          )}
          {selectedSkin === 'Racing' && (
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Đua xe ngẫu nhiên (Random Racing): Mô phỏng cuộc đua trực quan giữa các thành viên để tìm người chạm đích đầu tiên.',
                'Random Racing: Animate a live race among participants to reveal the first across the finish line.',
              )}
            </p>
          )}
          {selectedSkin === 'MysteryBox' && (
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Hộp quà bí ẩn (Mystery Box): Mở hộp quà/rương để rút ra phần thưởng ngẫu nhiên từ danh sách bạn nhập.',
                'Mystery Box: Open an animated gift box to reveal a random entry from your list.',
              )}
            </p>
          )}
          {selectedSkin === 'Plinko' && (
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Thả bóng Plinko (Plinko Board): Bóng rơi qua bảng đinh để dừng đúng ô người chiến thắng do Chainlink VRF chọn.',
                'Plinko Board: Drop a ball through pegs to land on the winner chosen by Chainlink VRF.',
              )}
            </p>
          )}
          {selectedSkin === 'SlotMachine' && (
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Slot Machine: Mô phỏng 3 trục quay trực quan để công bố kết quả bốc thăm minh bạch.',
                'Slot Machine: Spin 3 animated reels to reveal the verifiable draw winner.',
              )}
            </p>
          )}
          {selectedSkin === 'CardDraw' && (
            <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
              {tr(
                'Bốc bài tây (Card Draw): Rút lá bài ngẫu nhiên để hiển thị người chiến thắng.',
                'Card Draw: Shuffle and draw a random playing card to reveal the winner.',
              )}
            </p>
          )}
          {selectedSkin === 'WhatToEat' && (
            <>
              <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                {tr(
                  'Hôm nay ăn gì? (What to Eat Picker): Quay món ăn ngẫu nhiên từ thực đơn để chọn ra món ăn ngon cho ngày hôm nay.',
                  'What to Eat?: Randomly pick one or more meals from your menu list.',
                )}
              </p>
              <Input
                type="number"
                label={tr('Số lượng món ăn cần chọn', 'Dishes to pick')}
                min={1}
                value={String(numWinners)}
                onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
              />
            </>
          )}
          {selectedSkin === 'Tarot' && (
            <div className="space-y-4">
              <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                {tr(
                  'Rút bài Tarot (Tarot Card Reader): Rút ngẫu nhiên một hoặc nhiều lá bài từ bộ 22 lá bài Tarot ẩn chính.',
                  'Tarot Reading: Draw one or more random cards from the 22 Major Arcana deck.',
                )}
              </p>
              <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-center text-xs font-bold text-primary dark:border-slate-800/60 dark:bg-slate-950/40">
                {tr('Bộ bài Tarot chính: 22 lá bài', 'Major Arcana deck: 22 cards')}
              </div>
              <Input
                type="number"
                label={tr('Số lượng lá bài cần rút', 'Cards to draw')}
                min={1}
                max={22}
                value={String(numWinners)}
                onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
                placeholder={tr('Mặc định: 1', 'Default: 1')}
              />
            </div>
          )}
        </div>
      )}

      {drawType === 3 && (
        <div className="space-y-4">
          {selectedSkin !== 'Sequence' && !selectedSkin.startsWith('Seating') && (
            <>
              <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                {tr(
                  'Chọn ra danh sách K người chiến thắng không trùng nhau từ danh sách người tham gia.',
                  'Pick K unique winners without duplicates from the participant list.',
                )}
              </p>
              <Input
                type="number"
                label={tr('Số lượng người thắng (K)', 'Number of winners (K)')}
                min={1}
                value={String(numWinners)}
                onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
              />
            </>
          )}

          {selectedSkin === 'Sequence' && (
            <>
              <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                {tr(
                  'Thứ tự ngẫu nhiên (Random Sequence): Sắp xếp ngẫu nhiên và tráo đổi thứ tự toàn bộ danh sách thành viên đầu vào.',
                  'Random Sequence: Shuffle and assign a random order to every participant in your list.',
                )}
              </p>
              <div className="rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-center text-xs font-bold text-primary dark:border-slate-800/60 dark:bg-slate-950/40">
                {tr('Tự động xáo trộn toàn bộ danh sách', 'Automatically shuffles the full list')}
              </div>
            </>
          )}

          {selectedSkin.startsWith('Seating') && (
            <>
              <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
                {tr(
                  'Sơ đồ chỗ ngồi (Seating Chart): Sắp xếp vị trí bàn học/chỗ ngồi ngẫu nhiên cho lớp học hoặc phòng họp.',
                  'Seating Chart: Randomly assign seats or desks for classrooms and workshops.',
                )}
              </p>
              <div className="space-y-2">
                <label className="form-label select-none">
                  {tr('Số cột trong sơ đồ (2 - 8 cột)', 'Grid columns (2 - 8)')}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={2}
                    max={8}
                    value={seatingCols}
                    onChange={(e) => onSelectedSkinChange(`Seating-${e.target.value}`)}
                    className="flex-1 cursor-pointer accent-primary"
                  />
                  <span className="w-20 rounded-xl border border-slate-200/60 bg-slate-50 py-1.5 text-center text-xs font-extrabold text-slate-800 dark:border-slate-800/60 dark:bg-slate-950/40 dark:text-white">
                    {tr(`${seatingCols} Cột`, `${seatingCols} Cols`)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {drawType === 4 && (
        <div className="space-y-4">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Lật một hoặc nhiều đồng xu ngẫu nhiên trả về mặt Ngửa (Heads) hoặc mặt Sấp (Tails).',
              'Flip one or more fair coins returning Heads or Tails.',
            )}
          </p>
          <div className="flex justify-center gap-5 py-1">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-200/60 bg-slate-50 text-xs font-extrabold text-slate-500 dark:border-slate-800/60 dark:bg-slate-950/40 dark:text-slate-400">
              Heads
            </div>
            <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-200/60 bg-slate-50 text-xs font-extrabold text-slate-500 dark:border-slate-800/60 dark:bg-slate-950/40 dark:text-slate-400">
              Tails
            </div>
          </div>
          <Input
            type="number"
            label={tr('Số lượng đồng xu cần lật', 'Coins to flip')}
            min={1}
            value={String(numWinners)}
            onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
            placeholder={tr('Mặc định: 1', 'Default: 1')}
          />
        </div>
      )}

      {drawType === 5 && selectedSkin !== 'BauCua' && (
        <div className="space-y-4">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Tung một hoặc nhiều quân xúc xắc ngẫu nhiên. Hỗ trợ loại 6 mặt chuẩn hoặc 20 mặt.',
              'Roll one or more random dice with either 6 standard sides or 20 sides.',
            )}
          </p>
          <div className="space-y-2">
            <span className="form-label select-none">{tr('Số mặt xúc xắc', 'Dice sides')}</span>
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                size="sm"
                variant={diceSides === 6 ? 'primary' : 'outline'}
                onClick={() => onDiceSidesChange(6)}
              >
                {tr('6 mặt', '6 sides')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={diceSides === 20 ? 'primary' : 'outline'}
                onClick={() => onDiceSidesChange(20)}
              >
                {tr('20 mặt', '20 sides')}
              </Button>
            </div>
          </div>
          <Input
            type="number"
            label={tr('Số lượng xúc xắc cần tung', 'Dice to roll')}
            min={1}
            max={diceSides}
            value={String(numWinners)}
            onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
            placeholder={tr('Mặc định: 1', 'Default: 1')}
          />
        </div>
      )}

      {selectedSkin === 'BauCua' && (
        <div className="space-y-3">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Lắc Bầu Cua Tôm Cá: Quay ngẫu nhiên 3 mặt xúc xắc linh vật dân gian Việt Nam.',
              'Bau Cua Dice: Roll 3 random traditional Vietnamese mascot dice.',
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-xs font-bold text-primary dark:border-slate-800/60 dark:bg-slate-950/40">
            <span>• {tr('Bầu', 'Gourd')}</span>
            <span>• {tr('Cua', 'Crab')}</span>
            <span>• {tr('Tôm', 'Shrimp')}</span>
            <span>• {tr('Cá', 'Fish')}</span>
            <span>• {tr('Gà', 'Rooster')}</span>
            <span>• {tr('Nai', 'Deer')}</span>
          </div>
        </div>
      )}

      {drawType === 6 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Sinh một kết quả ngẫu nhiên là Số Chẵn hoặc Số Lẻ.',
              'Generate a random Even or Odd result.',
            )}
          </p>
          <div className="flex justify-center gap-3 py-1">
            <span className="rounded-xl border border-slate-200/60 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-800/60 dark:bg-slate-950/40 dark:text-slate-300">
              {tr('Chẵn (Even)', 'Even')}
            </span>
            <span className="rounded-xl border border-slate-200/60 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-800/60 dark:bg-slate-950/40 dark:text-slate-300">
              {tr('Lẻ (Odd)', 'Odd')}
            </span>
          </div>
        </div>
      )}

      {drawType === 7 && (
        <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
          {tr(
            'Sinh ngẫu nhiên ra một mã màu HEX (ví dụ: #0D9488) dựa trên số ngẫu nhiên on-chain.',
            'Generate a random HEX color code (e.g. #0D9488) from on-chain randomness.',
          )}
        </p>
      )}

      {drawType === 8 && (
        <div className="space-y-4">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Chọn ngẫu nhiên một hoặc nhiều chữ cái trong bảng chữ cái tiếng Anh từ A đến Z.',
              'Pick one or more random letters from the English alphabet (A to Z).',
            )}
          </p>
          <Input
            type="number"
            label={tr('Số lượng chữ cái cần quay', 'Letters to draw')}
            min={1}
            max={26}
            value={String(numWinners)}
            onChange={(e) => onNumWinnersChange(parseNumber(e.target.value, 1))}
            placeholder={tr('Mặc định: 1', 'Default: 1')}
          />
        </div>
      )}

      {drawType === 9 && (
        <div className="space-y-4">
          <p className="text-xs font-semibold leading-relaxed text-slate-500 dark:text-slate-400">
            {tr(
              'Tự động phân chia ngẫu nhiên danh sách người tham gia vào số lượng đội (team) cấu hình dưới đây.',
              'Randomly split participants into the configured number of balanced teams.',
            )}
          </p>
          <Input
            type="number"
            label={tr('Số lượng đội cần chia', 'Number of teams')}
            min={2}
            max={50}
            value={String(numTeams)}
            onChange={(e) => onNumTeamsChange(parseNumber(e.target.value, 3))}
          />
        </div>
      )}
    </div>
  );
}
