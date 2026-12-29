import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Binary,
  Car,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Coins,
  Dices,
  Disc3,
  ExternalLink,
  Gift,
  Hash,
  LayoutGrid,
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
  Trash2,
  Upload,
  User,
  Users,
  UsersRound,
  UtensilsCrossed,
  Wand2,
  Waypoints,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useActiveWallet } from 'thirdweb/react';
import { getChainLabel } from '@/core/config/chains.config';
import { isInAppWalletGasSponsored } from '@/core/config/thirdweb.config';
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
import { getChainColor, shortAddress } from '@/core/utils/blockchain.utils';
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  KeyValueList,
  Modal,
  PageHeroBanner,
  SearchInput,
  Skeleton,
  TabGroup,
  Table,
  type KeyValueItem,
  type TableColumn,
} from '@/shared/components';
import { DrawConfigPanel } from './components/DrawConfigPanel';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
}

type DrawModeCategory = 'basic' | 'game' | 'group';
type DrawModeTab = 'all' | DrawModeCategory;

interface DrawModeOption {
  id: string;
  category: DrawModeCategory;
  drawType: number;
  skin: string;
  labelVi: string;
  labelEn: string;
  subtitle: string;
  icon: LucideIcon;
}

const DEFAULT_PARTICIPANTS_VI = [
  'Nguyễn Minh Anh',
  'Trần Quốc Bảo',
  'Lê Hoàng Châu',
  'Phạm Gia Huy',
  'Võ Thảo Vy',
  'Đặng Đức Mạnh',
].join('\n');

const DEFAULT_PARTICIPANTS_EN = [
  'Alice Nguyen',
  'Bob Tran',
  'Charlie Le',
  'Diana Pham',
  'Ethan Vo',
  'Fiona Dang',
].join('\n');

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

const DEFAULT_WHAT_TO_EAT_EN = [
  'Grilled Pork Broken Rice',
  'Beef Pho',
  'Hanoi Bun Cha',
  'Crispy Fried Chicken',
  'Banh Mi Sandwich',
  'Seafood Pizza',
  'Salmon Sushi',
  'Spicy Thai Hotpot',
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

const DEFAULT_TAROT_DECK_EN = [
  'The Fool',
  'The Magician',
  'The High Priestess',
  'The Empress',
  'The Emperor',
  'The Hierophant',
  'The Lovers',
  'The Chariot',
  'Strength',
  'The Hermit',
  'Wheel of Fortune',
  'Justice',
  'The Hanged Man',
  'Death',
  'Temperance',
  'The Devil',
  'The Tower',
  'The Star',
  'The Moon',
  'The Sun',
  'Judgement',
  'The World',
].join('\n');

const DRAW_MODES: readonly DrawModeOption[] = [
  { id: 'num', category: 'basic', drawType: 1, skin: '', labelVi: 'Quay số', labelEn: 'Random Number', subtitle: 'Min – Max', icon: Hash },
  { id: 'name', category: 'basic', drawType: 2, skin: '', labelVi: 'Quay 1 tên', labelEn: 'Random Name', subtitle: 'Single Pick', icon: User },
  { id: 'multi', category: 'basic', drawType: 3, skin: '', labelVi: 'Nhiều người thắng', labelEn: 'Multiple Winners', subtitle: 'K Unique', icon: Users },
  { id: 'coin', category: 'basic', drawType: 4, skin: '', labelVi: 'Lật đồng xu', labelEn: 'Coin Flip', subtitle: 'Heads / Tails', icon: Coins },
  { id: 'dice', category: 'basic', drawType: 5, skin: '', labelVi: 'Xúc xắc', labelEn: 'Dice Roll', subtitle: '6 / 20 Sides', icon: Dices },
  { id: 'evenodd', category: 'basic', drawType: 6, skin: '', labelVi: 'Chẵn / Lẻ', labelEn: 'Even / Odd', subtitle: '50 / 50', icon: Binary },
  { id: 'color', category: 'basic', drawType: 7, skin: '', labelVi: 'Màu ngẫu nhiên', labelEn: 'Random Color', subtitle: 'HEX Code', icon: Palette },
  { id: 'letter', category: 'basic', drawType: 8, skin: '', labelVi: 'Chữ cái', labelEn: 'Random Letter', subtitle: 'A – Z', icon: Sparkles },
  { id: 'team', category: 'basic', drawType: 9, skin: '', labelVi: 'Chia đội', labelEn: 'Random Team', subtitle: 'Balanced Split', icon: UsersRound },
  { id: 'wheel', category: 'game', drawType: 2, skin: 'LuckyWheel', labelVi: 'Vòng quay may mắn', labelEn: 'Lucky Wheel', subtitle: 'Spin Wheel', icon: CircleDot },
  { id: 'racing', category: 'game', drawType: 2, skin: 'Racing', labelVi: 'Đua xe ngẫu nhiên', labelEn: 'Random Racing', subtitle: 'Live Race', icon: Car },
  { id: 'box', category: 'game', drawType: 2, skin: 'MysteryBox', labelVi: 'Hộp quà bí ẩn', labelEn: 'Mystery Box', subtitle: 'Reveal Gift', icon: Gift },
  { id: 'baucua', category: 'game', drawType: 5, skin: 'BauCua', labelVi: 'Bầu Cua Tôm Cá', labelEn: 'Bau Cua Dice', subtitle: '3 Dice', icon: Shell },
  { id: 'scratch', category: 'game', drawType: 1, skin: 'ScratchCard', labelVi: 'Vé số cào', labelEn: 'Scratch Card', subtitle: '1 – 100', icon: Ticket },
  { id: 'vietlott', category: 'game', drawType: 1, skin: 'Vietlott', labelVi: 'Xổ số Vietlott', labelEn: 'Vietlott Lottery', subtitle: 'Power / Mega / Keno', icon: Target },
  { id: 'plinko', category: 'game', drawType: 2, skin: 'Plinko', labelVi: 'Thả bóng Plinko', labelEn: 'Plinko Drop', subtitle: 'Plinko Board', icon: Waypoints },
  { id: 'slot', category: 'game', drawType: 2, skin: 'SlotMachine', labelVi: 'Slot Machine', labelEn: 'Slot Machine', subtitle: 'Slot Reels', icon: Zap },
  { id: 'card', category: 'game', drawType: 2, skin: 'CardDraw', labelVi: 'Bốc bài tây', labelEn: 'Card Draw', subtitle: 'Shuffle & Draw', icon: Spade },
  { id: 'oantuti', category: 'game', drawType: 1, skin: 'OanTuTi', labelVi: 'Oản tù tì', labelEn: 'Rock Paper Scissors', subtitle: 'Player vs CPU', icon: Scissors },
  { id: 'sequence', category: 'group', drawType: 3, skin: 'Sequence', labelVi: 'Thứ tự ngẫu nhiên', labelEn: 'Random Sequence', subtitle: 'Shuffle List', icon: ListOrdered },
  { id: 'seating', category: 'group', drawType: 3, skin: 'Seating-4', labelVi: 'Sơ đồ chỗ ngồi', labelEn: 'Seating Chart', subtitle: 'Grid Layout', icon: LayoutGrid },
  { id: 'eat', category: 'group', drawType: 2, skin: 'WhatToEat', labelVi: 'Hôm nay ăn gì?', labelEn: 'What to Eat?', subtitle: 'Meal Picker', icon: UtensilsCrossed },
  { id: 'tarot', category: 'group', drawType: 2, skin: 'Tarot', labelVi: 'Rút bài Tarot', labelEn: 'Tarot Reading', subtitle: '22 Cards', icon: Shuffle },
  { id: 'bingo', category: 'group', drawType: 1, skin: 'Bingo', labelVi: 'Quay số Bingo', labelEn: 'Bingo Caller', subtitle: '1 – 90', icon: Disc3 },
];

const BASIC_MODE_COUNT = DRAW_MODES.filter((m) => m.category === 'basic').length;
const GAME_MODE_COUNT = DRAW_MODES.filter((m) => m.category === 'game').length;
const GROUP_MODE_COUNT = DRAW_MODES.filter((m) => m.category === 'group').length;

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
  const activeWallet = useActiveWallet();
  const isGasSponsored = isInAppWalletGasSponsored(activeWallet);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [totalSessions, setTotalSessions] = useState(0);
  const [totalDraws, setTotalDraws] = useState(0);
  const [linkBalance, setLinkBalance] = useState('--');
  const [subscriptionId, setSubscriptionId] = useState('');
  const [recentDraws, setRecentDraws] = useState<DrawSessionDetails[]>([]);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [hasLoadedStats, setHasLoadedStats] = useState(false);

  const [eventName, setEventName] = useState(() => createDefaultEventName(lang === 'en'));
  const [description, setDescription] = useState('');
  const [participantsText, setParticipantsText] = useState('');
  const [drawType, setDrawType] = useState(2);
  const [selectedSkin, setSelectedSkin] = useState('');
  const [modeTab, setModeTab] = useState<DrawModeTab>('all');
  const [modeQuery, setModeQuery] = useState('');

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
        setHasLoadedStats(true);
      }
    },
    [activeChainId],
  );

  useEffect(() => {
    if (isWalletConnecting) return;
    void loadStats(false);
  }, [isWalletConnecting, loadStats]);

  const participantStats = useMemo(() => {
    if (!participantsText.trim()) {
      return { items: [] as string[], removedEmpty: 0, removedDuplicates: 0 };
    }
    let lines = participantsText.split('\n');
    if (optTrimSpaces) {
      lines = lines.map((line) => line.trim());
    }
    let removedEmpty = 0;
    if (optRemoveEmptyLines) {
      const before = lines.length;
      lines = lines.filter((line) => line !== '');
      removedEmpty = before - lines.length;
    }
    let removedDuplicates = 0;
    if (optRemoveDuplicates) {
      const before = lines.length;
      lines = Array.from(new Set(lines));
      removedDuplicates = before - lines.length;
    }
    return { items: lines, removedEmpty, removedDuplicates };
  }, [participantsText, optTrimSpaces, optRemoveEmptyLines, optRemoveDuplicates]);

  const processedParticipants = participantStats.items;

  const filteredModes = useMemo(() => {
    const query = modeQuery.trim().toLowerCase();
    if (query) {
      return DRAW_MODES.filter(
        (m) =>
          m.labelVi.toLowerCase().includes(query) ||
          m.labelEn.toLowerCase().includes(query) ||
          m.subtitle.toLowerCase().includes(query),
      );
    }
    if (modeTab === 'all') return DRAW_MODES;
    return DRAW_MODES.filter((m) => m.category === modeTab);
  }, [modeQuery, modeTab]);

  const selectedMode = useMemo(
    () =>
      DRAW_MODES.find(
        (m) =>
          m.drawType === drawType &&
          (m.skin === selectedSkin ||
            (m.skin.startsWith('Seating-') && selectedSkin.startsWith('Seating-'))),
      ) ?? DRAW_MODES[0],
    [drawType, selectedSkin],
  );

  const showParticipantsInput =
    (drawType === 2 || drawType === 3 || drawType === 9) && selectedSkin !== 'Bingo';

  const summaryItems = useMemo<KeyValueItem[]>(() => {
    let scopeValue: string;
    if (selectedSkin === 'Bingo') {
      scopeValue = tr(`1 – 90 · ${numWinners} bóng`, `1 – 90 · ${numWinners} balls`);
    } else if (selectedSkin === 'ScratchCard') {
      scopeValue = tr('Vé cào 1 – 100', 'Scratch range 1 – 100');
    } else if (selectedSkin === 'Vietlott') {
      scopeValue = tr('Bộ số Power / Mega / Keno', 'Power / Mega / Keno');
    } else if (selectedSkin === 'OanTuTi') {
      scopeValue = tr('Người chơi vs Máy', 'Player vs CPU');
    } else if (selectedSkin === 'BauCua') {
      scopeValue = tr('3 xúc xắc linh vật', '3 mascot dice');
    } else if (drawType === 1) {
      scopeValue = tr(
        `${numMin} – ${numMax} · ${numWinners} số`,
        `${numMin} – ${numMax} · ${numWinners} pick(s)`,
      );
    } else if (drawType === 4) {
      scopeValue = tr(`${numWinners} đồng xu`, `${numWinners} coin(s)`);
    } else if (drawType === 5) {
      scopeValue = tr(
        `${numWinners} viên · ${diceSides} mặt`,
        `${numWinners} dice · ${diceSides} sides`,
      );
    } else if (drawType === 6) {
      scopeValue = tr('Chẵn hoặc Lẻ (50/50)', 'Even or Odd (50/50)');
    } else if (drawType === 7) {
      scopeValue = tr('Mã màu HEX ngẫu nhiên', 'Random HEX color');
    } else if (drawType === 8) {
      scopeValue = tr(`A – Z · ${numWinners} chữ`, `A – Z · ${numWinners} letter(s)`);
    } else if (drawType === 9) {
      scopeValue = tr(
        `${processedParticipants.length} mục → ${numTeams} đội`,
        `${processedParticipants.length} entries → ${numTeams} teams`,
      );
    } else if (selectedSkin === 'Sequence') {
      scopeValue = tr(
        `Xáo trộn ${processedParticipants.length} mục`,
        `Shuffle ${processedParticipants.length} entries`,
      );
    } else if (selectedSkin.startsWith('Seating-')) {
      const cols = selectedSkin.split('-')[1] ?? '4';
      scopeValue = tr(
        `${processedParticipants.length} chỗ · ${cols} cột`,
        `${processedParticipants.length} seats · ${cols} cols`,
      );
    } else if (drawType === 3 || ((selectedSkin === 'WhatToEat' || selectedSkin === 'Tarot') && numWinners > 1)) {
      scopeValue = tr(
        `${processedParticipants.length} mục · chọn ${numWinners}`,
        `${processedParticipants.length} entries · pick ${numWinners}`,
      );
    } else {
      scopeValue = tr(
        `${processedParticipants.length} mục · chọn 1`,
        `${processedParticipants.length} entries · pick 1`,
      );
    }

    const walletStatusNode = !isWalletConnected ? (
      <span className="text-amber-600 dark:text-amber-400">
        {tr('Chưa kết nối ví', 'Wallet disconnected')}
      </span>
    ) : isWrongProofRandomChain ? (
      <span className="text-rose-600 dark:text-rose-400">
        {tr('Sai mạng Arbitrum', 'Wrong network')}
      </span>
    ) : isGasSponsored ? (
      <span className="text-emerald-600 dark:text-emerald-400">
        {tr('Miễn phí (tài trợ gas)', 'Free (gas sponsored)')}
      </span>
    ) : (
      <span className="text-slate-700 dark:text-slate-200">
        {tr('Ví tự trả gas (ETH)', 'Paid by wallet (ETH)')}
      </span>
    );

    const SelectedIcon = selectedMode.icon;
    return [
      {
        key: 'mode',
        label: tr('Chế độ', 'Mode'),
        value: (
          <span className="inline-flex items-center gap-1.5 text-primary">
            <SelectedIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
            <span className="truncate">{isEn ? selectedMode.labelEn : selectedMode.labelVi}</span>
          </span>
        ),
      },
      {
        key: 'scope',
        label: tr('Cấu hình', 'Scope'),
        value: scopeValue,
      },
      {
        key: 'network',
        label: tr('Mạng', 'Network'),
        value: (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: getChainColor(activeChainId) }}
            />
            <span>{getChainLabel(activeChainId)}</span>
          </span>
        ),
      },
      {
        key: 'gas',
        label: tr('Phí giao dịch', 'Transaction fee'),
        value: walletStatusNode,
      },
    ];
  }, [
    activeChainId,
    diceSides,
    drawType,
    isEn,
    isGasSponsored,
    isWalletConnected,
    isWrongProofRandomChain,
    numMax,
    numMin,
    numTeams,
    numWinners,
    processedParticipants.length,
    selectedMode,
    selectedSkin,
    tr,
  ]);

  const recentColumns = useMemo<TableColumn<DrawSessionDetails>[]>(
    () => [
      {
        key: 'eventName',
        label: tr('Tên phiên bốc thăm', 'Session name'),
        cellClassName: 'max-w-[260px] truncate font-extrabold text-slate-800 dark:text-white',
        render: (_, item) => {
          const { title } = splitEventNameAndDescription(item.eventName);
          return (
            <button
              type="button"
              onClick={() => onNavigate(`/detail/${item.requestId}`)}
              className="max-w-full cursor-pointer truncate text-left font-extrabold text-slate-800 select-none hover:text-primary hover:underline dark:text-white"
            >
              {title || `${tr('Phiên', 'Session')} #${item.requestId}`}
            </button>
          );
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
        setParticipantsText(isEn ? DEFAULT_WHAT_TO_EAT_EN : DEFAULT_WHAT_TO_EAT);
      }
    } else if (skin === 'Tarot') {
      if (
        !participantsText.trim() ||
        participantsText.includes('Nguyễn Văn A') ||
        participantsText.includes('Cơm tấm') ||
        participantsText.includes('Grilled Pork Broken Rice')
      ) {
        setParticipantsText(isEn ? DEFAULT_TAROT_DECK_EN : DEFAULT_TAROT_DECK);
      }
    } else if (
      participantsText.includes('Cơm tấm Sườn Bì Chả') ||
      participantsText.includes('Grilled Pork Broken Rice') ||
      participantsText.includes('The Fool')
    ) {
      setParticipantsText('');
    }
  }

  function handleFillSampleParticipants() {
    if (selectedSkin === 'WhatToEat') {
      setParticipantsText(isEn ? DEFAULT_WHAT_TO_EAT_EN : DEFAULT_WHAT_TO_EAT);
    } else if (selectedSkin === 'Tarot') {
      setParticipantsText(isEn ? DEFAULT_TAROT_DECK_EN : DEFAULT_TAROT_DECK);
    } else {
      setParticipantsText(isEn ? DEFAULT_PARTICIPANTS_EN : DEFAULT_PARTICIPANTS_VI);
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

  const successRate =
    totalSessions > 0 ? `${Math.round((totalDraws / totalSessions) * 100)}%` : undefined;

  return (
    <div className="space-y-6">
      <PageHeroBanner
        icon={<Zap className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />}
        eyebrow={getChainLabel(activeChainId)}
        title={tr(
          "Bốc thăm ngẫu nhiên minh bạch",
          "Verifiably Fair Random Draws",
        )}
        description={tr(
          "Hệ thống quay số & chọn ngẫu nhiên phi tập trung bảo chứng bởi Chainlink VRF v2.5 trên Arbitrum.",
          "Decentralized random drawing powered by Chainlink VRF v2.5 on Arbitrum.",
        )}
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            onClick={() => void loadStats(true)}
            disabled={isStatsLoading}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isStatsLoading ? "animate-spin" : ""}`}
            />
            {tr("Làm mới", "Refresh")}
          </Button>
        }
        metrics={[
          {
            key: "sessions",
            label: tr("Tổng số phiên bốc thăm", "Total draw sessions"),
            value:
              isStatsLoading && !hasLoadedStats ? (
                <Skeleton className="h-6 w-16" />
              ) : (
                totalSessions.toLocaleString(isEn ? "en-US" : "vi-VN")
              ),
            sub: tr("Ghi nhận on-chain", "Recorded on-chain"),
          },
          {
            key: "fulfilled",
            label: tr("Lượt quay thành công", "Fulfilled draws"),
            value:
              isStatsLoading && !hasLoadedStats ? (
                <Skeleton className="h-6 w-16" />
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-500"
                    strokeWidth={2.4}
                  />
                  <span>
                    {totalDraws.toLocaleString(isEn ? "en-US" : "vi-VN")}
                  </span>
                </span>
              ),
            sub: successRate
              ? tr(
                  `Tỷ lệ hoàn tất: ${successRate}`,
                  `Completion rate: ${successRate}`,
                )
              : tr("Chờ lượt quay đầu tiên", "Awaiting first draw"),
          },
          {
            key: "oracle",
            label: tr("Số dư Oracle (LINK)", "Oracle balance (LINK)"),
            value:
              isStatsLoading && !hasLoadedStats ? (
                <Skeleton className="h-6 w-20" />
              ) : (
                linkBalance
              ),
            sub: subscriptionId
              ? `Sub ID: ${shortHash(subscriptionId, 8, 6)}`
              : tr("Chainlink VRF v2.5", "Chainlink VRF v2.5"),
          },
        ]}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <Card className="space-y-6 lg:col-span-7 xl:col-span-8">
          <div className="flex items-center gap-2.5">
            <div className="h-6 w-1.5 rounded-full bg-gradient-to-b from-[var(--color-primary)] to-[var(--color-secondary)]" />
            <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">
              {tr("Tạo phiên bốc thăm mới", "Create a new draw session")}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label={tr("Tên phiên bốc thăm *", "Session name *")}
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder={tr(
                "Ví dụ: Giveaway Livestream #12",
                "e.g. Livestream Giveaway #12",
              )}
              required
            />
            <Input
              label={tr("Mô tả ngắn", "Short description")}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={tr(
                "Ví dụ: Tặng 3 phần quà cho người tham gia",
                "e.g. Pick 3 winners from the community",
              )}
            />
          </div>

          <div className="space-y-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span className="form-label select-none">
                {tr("Chế độ quay số / bốc thăm", "Draw mode")}
              </span>
              <span className="text-xs font-bold text-primary select-none">
                {isEn ? selectedMode.labelEn : selectedMode.labelVi}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <TabGroup
                size="sm"
                value={modeTab}
                onChange={(next) => {
                  setModeTab(next);
                  if (modeQuery) setModeQuery("");
                }}
                options={[
                  {
                    value: "all",
                    label: tr(
                      `Tất cả (${DRAW_MODES.length})`,
                      `All (${DRAW_MODES.length})`,
                    ),
                  },
                  {
                    value: "basic",
                    label: tr(
                      `Cơ bản (${BASIC_MODE_COUNT})`,
                      `Basic (${BASIC_MODE_COUNT})`,
                    ),
                  },
                  {
                    value: "game",
                    label: tr(
                      `Trò chơi (${GAME_MODE_COUNT})`,
                      `Games (${GAME_MODE_COUNT})`,
                    ),
                  },
                  {
                    value: "group",
                    label: tr(
                      `Sự kiện (${GROUP_MODE_COUNT})`,
                      `Events (${GROUP_MODE_COUNT})`,
                    ),
                  },
                ]}
                className="max-w-full"
              />

              <SearchInput
                size="sm"
                value={modeQuery}
                onChange={setModeQuery}
                placeholder={tr("Tìm chế độ...", "Find mode...")}
                className="w-full sm:w-48 sm:shrink-0"
              />
            </div>

            {filteredModes.length === 0 ? (
              <EmptyState
                size="sm"
                icon={<Hash className="h-5 w-5" />}
                title={tr(
                  "Không tìm thấy chế độ phù hợp",
                  "No matching mode found",
                )}
                description={tr(
                  "Thử từ khóa khác hoặc xóa bộ lọc để xem toàn bộ 24 chế độ.",
                  "Try a different keyword or clear the search to view all 24 modes.",
                )}
              >
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModeQuery("")}
                >
                  {tr("Xóa tìm kiếm", "Clear search")}
                </Button>
              </EmptyState>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 sm:grid-cols-3">
                {filteredModes.map((mode) => {
                  const Icon = mode.icon;
                  const active =
                    drawType === mode.drawType &&
                    (selectedSkin === mode.skin ||
                      (mode.skin.startsWith("Seating-") &&
                        selectedSkin.startsWith("Seating-")));
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleSelectMode(mode.drawType, mode.skin)}
                      className={`flex min-w-0 cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-left select-none transition-[background-color,transform,scale,box-shadow] duration-150 active:scale-[0.98] ${
                        active
                          ? "border-primary/50 bg-primary/10 text-primary"
                          : "border-slate-200/60 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800/60 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active
                            ? "bg-primary text-white"
                            : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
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
            )}
          </div>

          {showParticipantsInput && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="form-label select-none">
                  {tr(
                    "Danh sách người tham gia / lựa chọn",
                    "Participants / options",
                  )}{" "}
                  ({processedParticipants.length})
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="shrink-0 whitespace-nowrap"
                    onClick={handleFillSampleParticipants}
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    {tr("Điền mẫu", "Sample")}
                  </Button>
                  {participantsText.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="shrink-0 whitespace-nowrap text-slate-500 hover:text-rose-500"
                      onClick={() => setParticipantsText("")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {tr("Xóa", "Clear")}
                    </Button>
                  )}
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
                    className="shrink-0 whitespace-nowrap"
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
                  "Nguyễn Văn A\nTrần Thị B\nLê Minh C\n(Mỗi dòng một người hoặc một lựa chọn)",
                  "Alice\nBob\nCharlie\n(One participant or option per line)",
                )}
              />

              <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Checkbox
                    checked={optTrimSpaces}
                    onChange={setOptTrimSpaces}
                    label={tr("Xóa khoảng trắng thừa", "Trim whitespace")}
                  />
                  <Checkbox
                    checked={optRemoveEmptyLines}
                    onChange={setOptRemoveEmptyLines}
                    label={tr("Xóa dòng trống", "Remove blank lines")}
                  />
                  <Checkbox
                    checked={optRemoveDuplicates}
                    onChange={setOptRemoveDuplicates}
                    label={tr("Loại bỏ trùng lặp", "Remove duplicates")}
                  />
                </div>

                {(participantStats.removedDuplicates > 0 ||
                  participantStats.removedEmpty > 0) && (
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    {tr("Đã lọc:", "Filtered:")}{" "}
                    {[
                      participantStats.removedDuplicates > 0
                        ? tr(
                            `${participantStats.removedDuplicates} trùng`,
                            `${participantStats.removedDuplicates} duplicate(s)`,
                          )
                        : "",
                      participantStats.removedEmpty > 0
                        ? tr(
                            `${participantStats.removedEmpty} dòng trống`,
                            `${participantStats.removedEmpty} blank`,
                          )
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </div>
            </div>
          )}
        </Card>

        <Card className="space-y-6 lg:sticky lg:top-24 lg:col-span-5 lg:self-start xl:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Settings2
                className="h-4 w-4 shrink-0 text-primary"
                strokeWidth={2.2}
              />
              <h3 className="text-sm font-extrabold tracking-wider text-slate-800 uppercase dark:text-white">
                {tr("Cài đặt & Tóm tắt phiên", "Settings & Summary")}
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

          <div className="rounded-xl border border-slate-200/60 bg-slate-50/70 px-4 py-1 dark:border-slate-800/60 dark:bg-slate-950/40">
            <KeyValueList items={summaryItems} />
          </div>

          <div className="space-y-3">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full whitespace-nowrap"
              loading={isSubmitting}
              disabled={isSubmitting}
            >
              <Zap className="h-4 w-4 shrink-0" />
              {tr("Bắt đầu bốc thăm on-chain", "Start on-chain draw")}
            </Button>

            {activeChainId === 421614 ? (
              <p className="text-[11px] leading-relaxed font-medium text-slate-500 dark:text-slate-400">
                {isGasSponsored
                  ? tr(
                      "Ví  trên Arbitrum Sepolia đang được tài trợ phí gas tự động.",
                      "Your Google wallet on Arbitrum Sepolia has gas fees sponsored automatically.",
                    )
                  : tr(
                      "Testnet: đăng nhập Google để miễn phí gas, hoặc nhận ETH tại ",
                      "Testnet: sign in with Google for free gas, or get ETH at ",
                    )}
                {!isGasSponsored && (
                  <>
                    <a
                      href="https://faucets.chain.link/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-bold text-primary hover:underline"
                    >
                      Chainlink <ExternalLink className="h-2.5 w-2.5" />
                    </a>{" "}
                    /{" "}
                    <a
                      href="https://www.alchemy.com/faucets/arbitrum-sepolia"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-bold text-primary hover:underline"
                    >
                      Alchemy <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    .
                  </>
                )}
              </p>
            ) : (
              <p className="text-[11px] leading-relaxed font-medium text-slate-500 dark:text-slate-400">
                {tr(
                  "Kết quả được bảo chứng bởi Chainlink VRF v2.5 và lưu minh bạch trên Arbitrum.",
                  "Results are secured by Chainlink VRF v2.5 and recorded publicly on Arbitrum.",
                )}
              </p>
            )}
          </div>
        </Card>
      </form>

      <Card className="overflow-hidden !p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:px-6 dark:border-slate-800/60">
          <h3 className="text-base font-extrabold text-slate-800 dark:text-white">
            {tr("5 Phiên gần đây nhất trên hệ thống", "5 most recent sessions")}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate("/history")}
            className="inline-flex cursor-pointer items-center gap-0.5 text-xs font-extrabold whitespace-nowrap text-primary select-none hover:underline"
          >
            {tr("Xem tất cả lịch sử", "View all history")}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <Table
          columns={recentColumns}
          data={recentDraws}
          rowKey={(item) => item.requestId}
          loading={isStatsLoading && !hasLoadedStats}
          emptyIcon={<Hash className="h-7 w-7" />}
          emptyTitle={tr("Chưa có phiên bốc thăm nào", "No draw sessions yet")}
          emptyDescription={tr(
            "Chưa có phiên bốc thăm nào được ghi nhận trên mạng này. Hãy tạo phiên đầu tiên ở biểu mẫu phía trên.",
            "No draw sessions have been recorded on this network yet. Create your first session above.",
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
            {tr("Giao dịch đang xử lý...", "Processing transaction...")}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            {tr(
              "Vui lòng xác nhận yêu cầu trên ví điện tử và giữ nguyên màn hình trong khi blockchain xử lý giao dịch.",
              "Please confirm the request in your wallet and keep this screen open while the blockchain processes the transaction.",
            )}
          </p>
        </div>
      </Modal>
    </div>
  );
}
