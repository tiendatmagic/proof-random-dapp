import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowRight,
  Binary,
  Car,
  ChevronRight,
  CircleDot,
  Coins,
  Dices,
  ExternalLink,
  Gift,
  Hash,
  LayoutGrid,
  Link2,
  ListOrdered,
  Palette,
  RefreshCw,
  Scissors,
  Settings2,
  Shell,
  Shuffle,
  Sparkles,
  Spade,
  Target,
  Ticket,
  Upload,
  User,
  Users,
  UsersRound,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import {
  getDashboardStats,
  getDrawTypeBadgeClass,
  getDrawTypeName,
  shortHash,
  splitEventNameAndDescription,
  type DrawSessionDetails,
} from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import { useProofRandom } from '@/core/hooks/useProofRandom';
import { shortAddress } from '@/core/utils/blockchain.utils';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Input,
  Modal,
  PageHeader,
  SkeletonLoader,
  StatCard,
  Table,
  type TableColumn,
} from '@/shared/components';
import { DrawConfigPanel } from './components/DrawConfigPanel';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

interface DrawModeOption {
  id: string;
  drawType: number;
  skin: string;
  labelVi: string;
  labelEn: string;
  subtitle: string;
  icon: LucideIcon;
}

const DEFAULT_WHAT_TO_EAT = [
  'Cơm tấm Sườn Bì Chả',
  'Phở Bò Tái Nạm',
  'Bún Chả Hà Nội',
  'Gà Rán KFC',
  'Bánh Mì Thịt Nướng',
  'Pizza Hải Sản',
  'Bún Đậu Mắm Tôm',
  'Sushi Nhật Bản',
  'Lẩu Thái Cay CoCo',
].join('\n');

const DEFAULT_TAROT_DECK = [
  'The Fool (Chàng Khờ)',
  'The Magician (Nhà Ảo Thuật)',
  'The High Priestess (Nữ Tư Tế)',
  'The Empress (Nữ Hoàng)',
  'The Emperor (Hoàng Đế)',
  'The Hierophant (Giáo Hoàng)',
  'The Lovers (Tình Nhân)',
  'The Chariot (Chiến Xa)',
  'Strength (Sức Mạnh)',
  'The Hermit (Ẩn Sĩ)',
  'Wheel of Fortune (Vòng Quay Số Phận)',
  'Justice (Công Lý)',
  'The Hanged Man (Kẻ Treo)',
  'Death (Tử Thần)',
  'Temperance (Tiết Độ)',
  'The Devil (Ác Quỷ)',
  'The Tower (Tòa Tháp)',
  'The Star (Ngôi Sao)',
  'The Moon (Mặt Trăng)',
  'The Sun (Mặt Trời)',
  'Judgement (Phán Xét)',
  'The World (Thế Giới)',
].join('\n');

const DRAW_MODES: readonly DrawModeOption[] = [
  { id: 'num', drawType: 1, skin: '', labelVi: 'Quay số', labelEn: 'Random Number', subtitle: 'Min – Max', icon: Hash },
  { id: 'name', drawType: 2, skin: '', labelVi: 'Quay 1 tên', labelEn: 'Random Name', subtitle: 'Single Pick', icon: User },
  { id: 'multi', drawType: 3, skin: '', labelVi: 'Nhiều người thắng', labelEn: 'Multiple Winners', subtitle: 'K Unique', icon: Users },
  { id: 'coin', drawType: 4, skin: '', labelVi: 'Lật đồng xu', labelEn: 'Coin Flip', subtitle: 'Heads / Tails', icon: Coins },
  { id: 'dice', drawType: 5, skin: '', labelVi: 'Xúc xắc', labelEn: 'Dice Roll', subtitle: '6 / 20 Sides', icon: Dices },
  { id: 'evenodd', drawType: 6, skin: '', labelVi: 'Chẵn / Lẻ', labelEn: 'Even / Odd', subtitle: '50 / 50', icon: Binary },
  { id: 'color', drawType: 7, skin: '', labelVi: 'Màu ngẫu nhiên', labelEn: 'Random Color', subtitle: 'HEX Code', icon: Palette },
  { id: 'letter', drawType: 8, skin: '', labelVi: 'Chữ cái', labelEn: 'Random Letter', subtitle: 'A – Z', icon: Sparkles },
  { id: 'team', drawType: 9, skin: '', labelVi: 'Chia đội', labelEn: 'Random Team', subtitle: 'Balanced Split', icon: UsersRound },
  { id: 'wheel', drawType: 2, skin: 'LuckyWheel', labelVi: 'Vòng quay may mắn', labelEn: 'Lucky Wheel', subtitle: 'Spin Wheel', icon: CircleDot },
  { id: 'racing', drawType: 2, skin: 'Racing', labelVi: 'Đua xe ngẫu nhiên', labelEn: 'Random Racing', subtitle: 'Live Race', icon: Car },
  { id: 'box', drawType: 2, skin: 'MysteryBox', labelVi: 'Hộp quà bí ẩn', labelEn: 'Mystery Box', subtitle: 'Reveal Gift', icon: Gift },
  { id: 'baucua', drawType: 5, skin: 'BauCua', labelVi: 'Bầu Cua Tôm Cá', labelEn: 'Bau Cua Dice', subtitle: '3 Dice', icon: Shell },
  { id: 'scratch', drawType: 1, skin: 'ScratchCard', labelVi: 'Vé số cào', labelEn: 'Scratch Card', subtitle: '1 – 100', icon: Ticket },
  { id: 'vietlott', drawType: 1, skin: 'Vietlott', labelVi: 'Xổ số Vietlott', labelEn: 'Vietlott Lottery', subtitle: 'Power / Mega / Keno', icon: Target },
  { id: 'plinko', drawType: 2, skin: 'Plinko', labelVi: 'Thả bóng Plinko', labelEn: 'Plinko Drop', subtitle: 'Plinko Board', icon: ArrowRight },
  { id: 'slot', drawType: 2, skin: 'SlotMachine', labelVi: 'Slot Machine', labelEn: 'Slot Machine', subtitle: 'Slot Reels', icon: Zap },
  { id: 'card', drawType: 2, skin: 'CardDraw', labelVi: 'Bốc bài tây', labelEn: 'Card Draw', subtitle: 'Shuffle & Draw', icon: Spade },
  { id: 'oantuti', drawType: 1, skin: 'OanTuTi', labelVi: 'Oản tù tì', labelEn: 'Rock Paper Scissors', subtitle: 'Player vs CPU', icon: Scissors },
  { id: 'sequence', drawType: 3, skin: 'Sequence', labelVi: 'Thứ tự ngẫu nhiên', labelEn: 'Random Sequence', subtitle: 'Shuffle List', icon: ListOrdered },
  { id: 'seating', drawType: 3, skin: 'Seating-4', labelVi: 'Sơ đồ chỗ ngồi', labelEn: 'Seating Chart', subtitle: 'Grid Layout', icon: LayoutGrid },
  { id: 'eat', drawType: 2, skin: 'WhatToEat', labelVi: 'Hôm nay ăn gì?', labelEn: 'What to Eat?', subtitle: 'Meal Picker', icon: UtensilsCrossed },
  { id: 'tarot', drawType: 2, skin: 'Tarot', labelVi: 'Rút bài Tarot', labelEn: 'Tarot Reading', subtitle: '22 Cards', icon: Shuffle },
  { id: 'bingo', drawType: 1, skin: 'Bingo', labelVi: 'Quay số Bingo', labelEn: 'Bingo Caller', subtitle: '1 – 90', icon: RefreshCw },
];

function createDefaultEventName(isEn: boolean): string {
  const now = new Date();
  const locale = isEn ? 'en-US' : 'vi-VN';
  const dateStr = now.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return isEn ? `Draw session ${dateStr} ${timeStr}` : `Phiên bốc thăm ngày ${dateStr} ${timeStr}`;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = useCallback((vi: string, en: string) => (isEn ? en : vi), [isEn]);
  const { showToast } = useToast();
  const {
    activeChainId,
    isWalletConnected,
    isWalletConnecting,
    isWrongProofRandomChain,
    requestDraw,
    isSubmitting,
  } = useProofRandom();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [totalSessions, setTotalSessions] = useState(0);
  const [totalDraws, setTotalDraws] = useState(0);
  const [linkBalance, setLinkBalance] = useState('--');
  const [subscriptionId, setSubscriptionId] = useState('');
  const [recentDraws, setRecentDraws] = useState<DrawSessionDetails[]>([]);
  const [isStatsLoading, setIsStatsLoading] = useState(true);

  const [eventName, setEventName] = useState(() => createDefaultEventName(lang === 'en'));
  const [description, setDescription] = useState('');
  const [participantsText, setParticipantsText] = useState('');
  const [drawType, setDrawType] = useState(2);
  const [selectedSkin, setSelectedSkin] = useState('');

  const [optRemoveDuplicates, setOptRemoveDuplicates] = useState(true);
  const [optTrimSpaces, setOptTrimSpaces] = useState(true);
  const [optRemoveEmptyLines, setOptRemoveEmptyLines] = useState(true);

  const [numMin, setNumMin] = useState(1);
  const [numMax, setNumMax] = useState(100);
  const [numWinners, setNumWinners] = useState(1);
  const [diceSides, setDiceSides] = useState(6);
  const [numTeams, setNumTeams] = useState(3);

  const loadStats = useCallback(
    async (forceRefresh = false) => {
      setIsStatsLoading(true);
      try {
        const stats = await getDashboardStats(activeChainId, forceRefresh);
        if (stats) {
          setTotalSessions(stats.totalSessions);
          setTotalDraws(stats.totalDraws);
          setLinkBalance(stats.linkBalance);
          setSubscriptionId(stats.subscriptionId);
          setRecentDraws(stats.recentDraws);
        }
      } catch (err) {
        console.warn('[Dashboard] Failed to load stats:', err);
      } finally {
        setIsStatsLoading(false);
      }
    },
    [activeChainId],
  );

  useEffect(() => {
    if (isWalletConnecting) return;
    void loadStats(false);
  }, [isWalletConnecting, loadStats]);

  const processedParticipants = useMemo(() => {
    if (!participantsText.trim()) return [];
    let lines = participantsText.split('\n');
    if (optTrimSpaces) {
      lines = lines.map((line) => line.trim());
    }
    if (optRemoveEmptyLines) {
      lines = lines.filter((line) => line !== '');
    }
    if (optRemoveDuplicates) {
      lines = Array.from(new Set(lines));
    }
    return lines;
  }, [participantsText, optTrimSpaces, optRemoveEmptyLines, optRemoveDuplicates]);

  const showParticipantsInput =
    (drawType === 2 || drawType === 3 || drawType === 9) && selectedSkin !== 'Bingo';

  const recentColumns = useMemo<TableColumn<DrawSessionDetails>[]>(
    () => [
      {
        key: 'eventName',
        label: tr('Tên phiên bốc thăm', 'Session name'),
        cellClassName: 'max-w-[260px] truncate font-extrabold text-slate-800 dark:text-white',
        render: (_, item) => {
          const { title } = splitEventNameAndDescription(item.eventName);
          return title || `${tr('Phiên', 'Session')} #${item.requestId}`;
        },
      },
      {
        key: 'drawType',
        label: tr('Loại quay', 'Draw mode'),
        render: (_, item) => (
          <span
            className={`inline-flex h-7 items-center justify-center rounded-lg border px-2.5 text-xs font-bold whitespace-nowrap ${getDrawTypeBadgeClass(item.drawType, item.skin, item.result)}`}
          >
            {getDrawTypeName(item.drawType, item.skin, item.result, lang)}
          </span>
        ),
      },
      {
        key: 'creator',
        label: tr('Người tạo', 'Creator'),
        cellClassName: 'font-mono text-xs text-slate-500 dark:text-slate-400',
        render: (_, item) => shortAddress(item.creator),
      },
      {
        key: 'fulfilled',
        label: tr('Trạng thái', 'Status'),
        render: (_, item) =>
          item.fulfilled ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {tr('Thành công', 'Fulfilled')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap text-amber-600 dark:text-amber-400">
              <span className="h-1.5 w-1.5 animate-ping rounded-full bg-amber-500" />
              {tr('Đang đợi VRF...', 'Waiting VRF...')}
            </span>
          ),
      },
      {
        key: 'result',
        label: tr('Kết quả', 'Result'),
        cellClassName: 'max-w-[160px] truncate text-xs font-bold text-primary',
        render: (_, item) =>
          item.fulfilled
            ? item.drawType === 3
              ? tr('Xem chi tiết', 'View details')
              : item.result || '—'
            : '—',
      },
      {
        key: 'requestId',
        label: tr('Thao tác', 'Actions'),
        align: 'right',
        render: (_, item) => (
          <Button
            variant="secondary"
            size="sm"
            className="whitespace-nowrap"
            onClick={() => onNavigate(`/detail/${item.requestId}`)}
          >
            {tr('Xem chi tiết', 'View details')}
          </Button>
        ),
      },
    ],
    [onNavigate, lang, tr],
  );

  function handleSelectMode(type: number, skin: string) {
    setDrawType(type);
    setSelectedSkin(skin);

    if (skin === 'BauCua') {
      setDiceSides(6);
    } else if (skin === 'ScratchCard') {
      setNumMin(1);
      setNumMax(100);
    } else if (skin === 'Vietlott') {
      setNumMin(1);
      setNumMax(80);
    } else if (skin === 'OanTuTi') {
      setNumMin(1);
      setNumMax(3);
    } else if (skin === 'Bingo') {
      setNumMin(1);
      setNumMax(90);
    } else if (skin === 'WhatToEat') {
      if (
        !participantsText.trim() ||
        participantsText.includes('Nguyễn Văn A') ||
        participantsText.includes('The Fool')
      ) {
        setParticipantsText(DEFAULT_WHAT_TO_EAT);
      }
    } else if (skin === 'Tarot') {
      if (
        !participantsText.trim() ||
        participantsText.includes('Nguyễn Văn A') ||
        participantsText.includes('Cơm tấm')
      ) {
        setParticipantsText(DEFAULT_TAROT_DECK);
      }
    } else if (
      participantsText.includes('Cơm tấm Sườn Bì Chả') ||
      participantsText.includes('The Fool')
    ) {
      setParticipantsText('');
    }
  }

  function handleCsvFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = typeof ev.target?.result === 'string' ? ev.target.result : '';
      const cleanLines = text
        .split(/\r?\n/)
        .map((line) => {
          const firstCol = line.split(/[;,]/)[0] ?? '';
          return firstCol.replace(/['"]/g, '').trim();
        })
        .filter((line) => line !== '');
      setParticipantsText(cleanLines.join('\n'));
      showToast(
        tr(
          `Đã import thành công ${cleanLines.length} mục từ tệp CSV!`,
          `Successfully imported ${cleanLines.length} entries from CSV!`,
        ),
        'success',
      );
      e.target.value = '';
    };
    reader.readAsText(file);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!isWalletConnected) {
      showToast(
        tr(
          'Vui lòng kết nối ví điện tử trước khi bốc thăm!',
          'Please connect your wallet before starting a draw!',
        ),
        'error',
      );
      return;
    }

    if (isWrongProofRandomChain) {
      showToast(
        tr(
          'Vui lòng chuyển ví sang mạng Arbitrum One hoặc Arbitrum Sepolia!',
          'Please switch your wallet to Arbitrum One or Arbitrum Sepolia!',
        ),
        'error',
      );
      return;
    }

    if (!eventName.trim()) {
      showToast(
        tr('Vui lòng nhập tên phiên bốc thăm!', 'Please enter a session name!'),
        'error',
      );
      return;
    }

    let participants = [...processedParticipants];
    let effectiveWinners = numWinners;

    if (selectedSkin === 'Sequence' || selectedSkin.startsWith('Seating')) {
      effectiveWinners = participants.length;
    } else if (selectedSkin === 'Bingo') {
      participants = Array.from({ length: 90 }, (_, i) => String(i + 1));
    }

    if (selectedSkin === 'Bingo') {
      if (effectiveWinners <= 0 || effectiveWinners > 90) {
        showToast(
          tr(
            'Số lượng bóng cần quay phải từ 1 đến 90!',
            'Number of Bingo balls must be between 1 and 90!',
          ),
          'error',
        );
        return;
      }
    } else if (drawType === 1) {
      if (numMin >= numMax) {
        showToast(tr('Số Min phải nhỏ hơn số Max!', 'Min must be smaller than Max!'), 'error');
        return;
      }
      if (numMax > 100) {
        showToast(
          tr('Số tối đa (Max) không được vượt quá 100!', 'Max cannot exceed 100!'),
          'error',
        );
        return;
      }
      if (effectiveWinners <= 0) {
        showToast(
          tr('Số lượng số cần quay phải lớn hơn 0!', 'Count to draw must be greater than 0!'),
          'error',
        );
        return;
      }
      if (effectiveWinners > numMax - numMin + 1) {
        showToast(
          tr(
            'Số lượng số cần quay không được lớn hơn khoảng (Max - Min + 1)!',
            'Count to draw cannot exceed the range (Max - Min + 1)!',
          ),
          'error',
        );
        return;
      }
    } else if (drawType === 2 || drawType === 3 || drawType === 9) {
      if (participants.length === 0) {
        showToast(
          tr(
            'Vui lòng nhập danh sách người tham gia / lựa chọn!',
            'Please enter the list of participants / options!',
          ),
          'error',
        );
        return;
      }
      const isMultiWhatToEat = selectedSkin === 'WhatToEat' && effectiveWinners > 1;
      const isMultiTarot = selectedSkin === 'Tarot' && effectiveWinners > 1;
      if (drawType === 3 || isMultiWhatToEat || isMultiTarot) {
        if (effectiveWinners <= 0) {
          showToast(
            tr('Số lượng cần bốc thăm phải lớn hơn 0!', 'Number to pick must be greater than 0!'),
            'error',
          );
          return;
        }
        if (effectiveWinners > participants.length) {
          showToast(
            tr(
              'Số lượng bốc thăm không được lớn hơn tổng số lựa chọn!',
              'Number to pick cannot exceed total entries!',
            ),
            'error',
          );
          return;
        }
      } else if (drawType === 9) {
        if (numTeams <= 1) {
          showToast(tr('Số lượng đội phải lớn hơn 1!', 'Number of teams must be greater than 1!'), 'error');
          return;
        }
        if (numTeams > 50) {
          showToast(tr('Chỉ hỗ trợ chia tối đa 50 đội!', 'Maximum of 50 teams is supported!'), 'error');
          return;
        }
      }
    } else if (drawType === 8) {
      if (effectiveWinners <= 0 || effectiveWinners > 26) {
        showToast(
          tr(
            'Số lượng chữ cái cần quay phải từ 1 đến 26!',
            'Number of letters must be between 1 and 26!',
          ),
          'error',
        );
        return;
      }
    } else if (drawType === 5 && selectedSkin !== 'BauCua') {
      if (effectiveWinners <= 0 || effectiveWinners > diceSides) {
        showToast(
          tr(
            `Số lượng xúc xắc cần tung phải từ 1 đến ${diceSides}!`,
            `Number of dice must be between 1 and ${diceSides}!`,
          ),
          'error',
        );
        return;
      }
    }

    let param1 = 0;
    let param2 = 0;
    let drawTypeToSend = drawType;
    let skinToSend = selectedSkin;

    if (selectedSkin === 'WhatToEat' || selectedSkin === 'Tarot') {
      if (effectiveWinners > 1) {
        drawTypeToSend = 3;
        param1 = participants.length;
        param2 = effectiveWinners;
      } else {
        drawTypeToSend = 2;
        param1 = participants.length;
        param2 = 0;
      }
    } else if (selectedSkin === 'Bingo') {
      if (effectiveWinners > 1) {
        drawTypeToSend = 3;
        param1 = 90;
        param2 = effectiveWinners;
      } else {
        drawTypeToSend = 1;
        param1 = 1;
        param2 = 90;
      }
    } else if (drawType === 1) {
      if (effectiveWinners > 1) {
        drawTypeToSend = 3;
        param1 = numMax - numMin + 1;
        param2 = effectiveWinners;
        participants = Array.from({ length: param1 }, (_, i) => String(numMin + i));
        skinToSend = 'RandomNumber';
      } else {
        param1 = numMin;
        param2 = numMax;
      }
    } else if (drawType === 2) {
      param1 = participants.length;
      param2 = 0;
    } else if (drawType === 3) {
      param1 = participants.length;
      param2 = effectiveWinners;
    } else if (drawType === 4) {
      if (effectiveWinners > 1) {
        drawTypeToSend = 3;
        const generated: string[] = [];
        for (let i = 1; i <= effectiveWinners; i++) {
          generated.push(`Heads_${i}`);
          generated.push(`Tails_${i}`);
        }
        participants = generated;
        param1 = generated.length;
        param2 = effectiveWinners;
        skinToSend = 'CoinFlip';
      }
    } else if (drawType === 5) {
      if (effectiveWinners > 1) {
        drawTypeToSend = 3;
        const generated: string[] = [];
        for (let i = 1; i <= effectiveWinners; i++) {
          for (let s = 1; s <= diceSides; s++) {
            generated.push(`${s}_${i}`);
          }
        }
        participants = generated;
        param1 = generated.length;
        param2 = effectiveWinners;
        skinToSend = 'Dice';
      } else {
        param1 = diceSides;
        param2 = 0;
      }
    } else if (drawType === 8) {
      if (effectiveWinners > 1) {
        drawTypeToSend = 3;
        param1 = 26;
        param2 = effectiveWinners;
        participants = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
        skinToSend = 'RandomLetter';
      }
    } else if (drawType === 9) {
      param1 = participants.length;
      param2 = numTeams;
    }

    let eventNameToSend = eventName.trim();
    if (skinToSend) {
      eventNameToSend = `[Skin:${skinToSend}] ${eventNameToSend}`;
    }
    const fullEventName = description.trim()
      ? `${eventNameToSend} | ${description.trim()}`
      : eventNameToSend;

    if ([1, 4, 5, 6, 7, 8].includes(drawTypeToSend)) {
      participants = [];
    }

    try {
      const { requestId } = await requestDraw({
        drawType: drawTypeToSend,
        param1,
        param2,
        eventName: fullEventName,
        participants,
        chainId: activeChainId,
      });

      showToast(
        tr('Gửi yêu cầu bốc thăm thành công!', 'Draw request submitted successfully!'),
        'success',
      );
      onNavigate(`/detail/${requestId}?fresh=true`);
    } catch {
      return;
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Bốc thăm ngẫu nhiên minh bạch', 'Verifiably Fair Random Draws')}
        description={tr(
          'Hệ thống quay số & chọn ngẫu nhiên phi tập trung bảo chứng bởi Chainlink VRF v2.5 trên Arbitrum.',
          'Decentralized random drawing powered by Chainlink VRF v2.5 on Arbitrum.',
        )}
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="whitespace-nowrap shrink-0"
            onClick={() => void loadStats(true)}
            disabled={isStatsLoading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isStatsLoading ? 'animate-spin' : ''}`} />
            {tr('Làm mới', 'Refresh')}
          </Button>
        }
      />

      {isStatsLoading ? (
        <SkeletonLoader type="card-grid" cards={3} showHeader={false} />
      ) : (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title={tr('Tổng số phiên bốc thăm', 'Total draw sessions')}
            value={totalSessions}
            icon={<Hash className="h-5 w-5" strokeWidth={2.2} />}
          />
          <StatCard
            title={tr('Lượt quay thành công', 'Fulfilled draws')}
            value={totalDraws}
            icon={<RefreshCw className="h-5 w-5" strokeWidth={2.2} />}
            iconBgGradient="from-emerald-500 to-teal-600"
          />
          <StatCard
            title={tr('Số dư Oracle (LINK)', 'Oracle balance (LINK)')}
            value={linkBalance}
            subtitle={subscriptionId ? `Sub ID: ${shortHash(subscriptionId, 8, 6)}` : undefined}
            icon={<Link2 className="h-5 w-5" strokeWidth={2.2} />}
            iconBgGradient="from-sky-500 to-blue-600"
          />
        </section>
      )}

      {activeChainId === 421614 && (
        <Alert
          type="warning"
          variant="soft"
          title={tr(
            'Đang sử dụng mạng thử nghiệm Arbitrum Sepolia',
            'You are using Arbitrum Sepolia Testnet',
          )}
        >
          <p className="text-xs leading-relaxed">
            {tr(
              'Đăng nhập bằng Google trên Arbitrum Sepolia được tài trợ gas miễn phí tự động. Nếu dùng ví ngoài (như MetaMask) chưa đủ ETH làm phí gas, bạn có thể nhận Faucet miễn phí tại ',
              'Signing in with Google on Arbitrum Sepolia automatically sponsors gas fees for free. If you use an external wallet (like MetaMask) and need testnet ETH for gas, claim free tokens from ',
            )}
            <a
              href="https://faucets.chain.link/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-bold underline"
            >
              Chainlink Faucet <ExternalLink className="h-3 w-3" />
            </a>{' '}
            {tr('hoặc ', 'or ')}
            <a
              href="https://www.alchemy.com/faucets/arbitrum-sepolia"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-bold underline"
            >
              Alchemy Faucet <ExternalLink className="h-3 w-3" />
            </a>
            .
          </p>
        </Alert>
      )}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="space-y-6 lg:col-span-2">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4 dark:border-slate-800/60">
            <div className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[var(--color-primary)] to-[var(--color-secondary)]" />
            <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">
              {tr('Tạo phiên bốc thăm mới', 'Create a new draw session')}
            </h2>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label={tr('Tên phiên bốc thăm *', 'Session name *')}
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder={tr('Ví dụ: Giveaway Livestream #12', 'e.g. Livestream Giveaway #12')}
                required
              />
              <Input
                label={tr('Mô tả ngắn', 'Short description')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={tr(
                  'Ví dụ: Tặng 3 phần quà cho người tham gia',
                  'e.g. Pick 3 winners from the community',
                )}
              />
            </div>

            <div className="space-y-2.5">
              <span className="form-label select-none">
                {tr('Chế độ quay số / bốc thăm', 'Draw mode')}
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {DRAW_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = drawType === mode.drawType && selectedSkin === mode.skin;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleSelectMode(mode.drawType, mode.skin)}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left select-none transition-[background-color,transform,scale,box-shadow] duration-150 active:scale-[0.98] ${
                        active
                          ? 'border-primary/50 bg-primary/10 text-primary'
                          : 'border-slate-200/60 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800/60 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? 'bg-primary text-white'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={2.2} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-extrabold">
                          {isEn ? mode.labelEn : mode.labelVi}
                        </span>
                        <span className="block truncate text-[10px] text-slate-400">
                          {mode.subtitle}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {showParticipantsInput && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="form-label select-none">
                    {tr('Danh sách người tham gia / lựa chọn', 'Participants / options')} (
                    {processedParticipants.length})
                  </span>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleCsvFileSelected}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="whitespace-nowrap shrink-0"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Import CSV
                    </Button>
                  </div>
                </div>

                <Input
                  multiline
                  rows={6}
                  value={participantsText}
                  onChange={(e) => setParticipantsText(e.target.value)}
                  placeholder={tr(
                    'Nguyễn Văn A\nTrần Thị B\nLê Minh C\n(Mỗi dòng một người hoặc một lựa chọn)',
                    'Alice\nBob\nCharlie\n(One participant or option per line)',
                  )}
                />

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
                  <Checkbox
                    checked={optTrimSpaces}
                    onChange={setOptTrimSpaces}
                    label={tr('Xóa khoảng trắng thừa', 'Trim whitespace')}
                  />
                  <Checkbox
                    checked={optRemoveEmptyLines}
                    onChange={setOptRemoveEmptyLines}
                    label={tr('Xóa dòng trống', 'Remove blank lines')}
                  />
                  <Checkbox
                    checked={optRemoveDuplicates}
                    onChange={setOptRemoveDuplicates}
                    label={tr('Loại bỏ trùng lặp', 'Remove duplicates')}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  'Mỗi phiên bốc thăm sẽ gọi smart contract ProofRandom và nhận số ngẫu nhiên từ Chainlink VRF.',
                  'Each session calls the ProofRandom smart contract and receives randomness from Chainlink VRF.',
                )}
              </p>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="shrink-0 whitespace-nowrap"
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                <Zap className="h-4 w-4 shrink-0" />
                {tr('Bắt đầu bốc thăm on-chain', 'Start on-chain draw')}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800/60">
              <Settings2 className="h-4 w-4 text-primary" strokeWidth={2.2} />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800 dark:text-white">
                {tr('Cài đặt chế độ quay', 'Mode settings')}
              </h3>
            </div>

            <DrawConfigPanel
              drawType={drawType}
              selectedSkin={selectedSkin}
              onSelectedSkinChange={setSelectedSkin}
              numMin={numMin}
              onNumMinChange={setNumMin}
              numMax={numMax}
              onNumMaxChange={setNumMax}
              numWinners={numWinners}
              onNumWinnersChange={setNumWinners}
              diceSides={diceSides}
              onDiceSidesChange={setDiceSides}
              numTeams={numTeams}
              onNumTeamsChange={setNumTeams}
            />
          </div>

          <div className="space-y-1.5 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-400 dark:border-slate-800/60 dark:text-slate-500">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {tr(
                'Ngẫu nhiên bảo mật bởi Chainlink VRF v2.5',
                'Secured by Chainlink VRF v2.5 randomness',
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {tr(
                'Tối ưu gas: lưu danh sách qua event DrawCreated',
                'Gas-optimized: entries stored via DrawCreated events',
              )}
            </div>
          </div>
        </Card>
      </section>

      <Card className="overflow-hidden !p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800/60">
          <h3 className="text-base font-extrabold text-slate-800 dark:text-white">
            {tr('5 Phiên gần đây nhất trên hệ thống', '5 most recent sessions')}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('/history')}
            className="inline-flex cursor-pointer items-center gap-0.5 text-xs font-extrabold text-primary hover:underline select-none"
          >
            {tr('Xem tất cả lịch sử', 'View all history')}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <Table
          columns={recentColumns}
          data={recentDraws}
          rowKey={(item) => item.requestId}
          loading={isStatsLoading}
          emptyIcon={<Hash className="h-7 w-7" />}
          emptyTitle={tr('Chưa có phiên bốc thăm nào', 'No draw sessions yet')}
          emptyDescription={tr(
            'Chưa có phiên bốc thăm nào được ghi nhận trên mạng này. Hãy tạo phiên đầu tiên ở biểu mẫu phía trên.',
            'No draw sessions have been recorded on this network yet. Create your first session above.',
          )}
        />
      </Card>

      <Modal
        open={isSubmitting}
        onClose={() => undefined}
        showHeader={false}
        closeOnBackdrop={false}
        size="sm"
      >
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-slate-200 border-t-primary animate-spin dark:border-slate-700 dark:border-t-primary" />
          <h3 className="text-lg font-extrabold text-slate-800 dark:text-white">
            {tr('Giao dịch đang xử lý...', 'Processing transaction...')}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            {tr(
              'Vui lòng xác nhận yêu cầu trên ví điện tử và giữ nguyên màn hình trong khi blockchain xử lý giao dịch.',
              'Please confirm the request in your wallet and keep this screen open while the blockchain processes the transaction.',
            )}
          </p>
        </div>
      </Modal>
    </div>
  );
}
