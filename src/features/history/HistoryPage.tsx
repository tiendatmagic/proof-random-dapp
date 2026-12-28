import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, SearchX } from 'lucide-react';
import {
  clearHistoryCache,
  getAllDrawSessionsFromEvents,
  getDrawSessionsPaginated,
  getDrawTypeBadgeClass,
  getDrawTypeName,
  hasFullHistoryScan,
  hasPaginatedDrawsCache,
  shortHash,
  splitEventNameAndDescription,
  type DrawSessionDetails,
} from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { useProofRandom } from '@/core/hooks/useProofRandom';
import {
  getExplorerAddressUrl,
  getExplorerTxUrl,
  shortAddress,
} from '@/core/utils/blockchain.utils';
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Table,
  type SelectOption,
  type TableColumn,
} from '@/shared/components';

interface HistoryPageProps {
  search: string;
  onNavigate: (path: string) => void;
}

const PAGE_SIZE = 10;

const FILTER_OPTIONS: { value: string; labelVi: string; labelEn: string }[] = [
  { value: '0', labelVi: 'Tất cả chế độ', labelEn: 'All modes' },
  { value: '1', labelVi: 'Quay số ngẫu nhiên (Random Number)', labelEn: 'Random Number' },
  { value: '2', labelVi: 'Chọn 1 tên ngẫu nhiên (Random Name)', labelEn: 'Random Name' },
  { value: '3', labelVi: 'Nhiều người thắng (Multiple Winners)', labelEn: 'Multiple Winners' },
  { value: '4', labelVi: 'Lật đồng xu (Coin Flip)', labelEn: 'Coin Flip' },
  { value: '5', labelVi: 'Quay xúc xắc (Dice Roll)', labelEn: 'Dice Roll' },
  { value: '6', labelVi: 'Chẵn / Lẻ (Even / Odd)', labelEn: 'Even / Odd' },
  { value: '7', labelVi: 'Màu sắc ngẫu nhiên (Random Color)', labelEn: 'Random Color' },
  { value: '8', labelVi: 'Chữ cái ngẫu nhiên (Random Letter)', labelEn: 'Random Letter' },
  { value: '9', labelVi: 'Chia đội ngẫu nhiên (Random Team)', labelEn: 'Random Team' },
  { value: 'RandomNumber', labelVi: 'Quay số nhiều lần (RandomNumber)', labelEn: 'Multi Random Number' },
  { value: 'LuckyWheel', labelVi: 'Vòng quay may mắn (Lucky Wheel)', labelEn: 'Lucky Wheel' },
  { value: 'Racing', labelVi: 'Đua xe ngẫu nhiên (Random Racing)', labelEn: 'Random Racing' },
  { value: 'MysteryBox', labelVi: 'Hộp quà bí ẩn (Mystery Box)', labelEn: 'Mystery Box' },
  { value: 'BauCua', labelVi: 'Bầu Cua Tôm Cá (Bau Cua)', labelEn: 'Bau Cua Dice' },
  { value: 'ScratchCard', labelVi: 'Vé số cào (Scratch Card)', labelEn: 'Scratch Card' },
  { value: 'Vietlott', labelVi: 'Xổ số Vietlott (Power / Mega / Keno)', labelEn: 'Vietlott Lottery (Power / Mega / Keno)' },
  { value: 'Plinko', labelVi: 'Thả bóng Plinko (Plinko Board)', labelEn: 'Plinko Drop' },
  { value: 'SlotMachine', labelVi: 'Quay Slot Machine (Slot Reels)', labelEn: 'Slot Machine' },
  { value: 'CardDraw', labelVi: 'Bốc bài tây (Card Draw)', labelEn: 'Card Draw' },
  { value: 'OanTuTi', labelVi: 'Oản tù tì (Rock Paper Scissors)', labelEn: 'Rock Paper Scissors' },
  { value: 'Sequence', labelVi: 'Thứ tự ngẫu nhiên (Random Sequence)', labelEn: 'Random Sequence' },
  { value: 'Seating', labelVi: 'Sơ đồ chỗ ngồi (Seating Chart)', labelEn: 'Seating Chart' },
  { value: 'WhatToEat', labelVi: 'Hôm nay ăn gì? (What to Eat)', labelEn: 'What to Eat?' },
  { value: 'Tarot', labelVi: 'Rút bài Tarot (Tarot Cards)', labelEn: 'Tarot Reading' },
  { value: 'Bingo', labelVi: 'Quay số Bingo (Bingo Caller)', labelEn: 'Bingo Caller' },
  { value: 'Dice', labelVi: 'Xúc xắc nhiều lần (Dice skin)', labelEn: 'Multi Dice Roll' },
  { value: 'CoinFlip', labelVi: 'Đồng xu nhiều lần (CoinFlip skin)', labelEn: 'Multi Coin Flip' },
  { value: 'RandomLetter', labelVi: 'Chữ cái nhiều lần (RandomLetter skin)', labelEn: 'Multi Random Letter' },
];

function readPageFromSearch(search: string): number {
  const params = new URLSearchParams(search);
  const parsed = Number(params.get('page'));
  return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 1;
}

export function HistoryPage({ search, onNavigate }: HistoryPageProps) {
  const { t, lang } = useI18n();
  const isEn = lang === 'en';
  const tr = useCallback((vi: string, en: string) => (isEn ? en : vi), [isEn]);
  const filterOptions = useMemo<SelectOption<string>[]>(
    () =>
      FILTER_OPTIONS.map((opt) => ({
        value: opt.value,
        label: isEn ? opt.labelEn : opt.labelVi,
      })),
    [isEn],
  );
  const { activeChainId, isWalletConnecting } = useProofRandom();
  const [rawDraws, setRawDraws] = useState<DrawSessionDetails[]>([]);
  const [totalOnChainDraws, setTotalOnChainDraws] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const [filterSearch, setFilterSearch] = useState('');
  const [filterCreator, setFilterCreator] = useState('');
  const [filterType, setFilterType] = useState<string>('0');

  const currentPage = useMemo(() => readPageFromSearch(search), [search]);
  const isFiltering = Boolean(
    filterSearch.trim() || filterCreator.trim() || filterType !== '0',
  );

  const setPage = useCallback(
    (page: number) => {
      const target = Math.max(1, page);
      onNavigate(`/history?page=${target}`);
    },
    [onNavigate],
  );

  const loadHistory = useCallback(
    async (forceRefresh = false) => {
      const hasCache = !forceRefresh && (isFiltering
        ? hasFullHistoryScan(activeChainId)
        : hasPaginatedDrawsCache(activeChainId, currentPage));

      if (!hasCache) {
        setIsLoading(true);
      }

      try {
        if (isFiltering) {
          const draws = await getAllDrawSessionsFromEvents(activeChainId, forceRefresh);
          setRawDraws(draws);
        } else {
          const result = await getDrawSessionsPaginated(
            activeChainId,
            currentPage,
            PAGE_SIZE,
            forceRefresh,
          );
          setRawDraws(result.draws);
          setTotalOnChainDraws(result.total);
        }
      } catch (err) {
        console.warn('[History] Failed to load draw history:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [activeChainId, currentPage, isFiltering],
  );

  useEffect(() => {
    if (isWalletConnecting) return;
    void loadHistory(false);
  }, [isWalletConnecting, loadHistory]);

  const filteredDraws = useMemo(() => {
    if (!isFiltering) return rawDraws;
    let result = rawDraws;

    const nameQuery = filterSearch.trim().toLowerCase();
    if (nameQuery) {
      result = result.filter((d) => d.eventName.toLowerCase().includes(nameQuery));
    }

    const creatorQuery = filterCreator.trim().toLowerCase();
    if (creatorQuery) {
      result = result.filter((d) => d.creator.toLowerCase().includes(creatorQuery));
    }

    if (filterType !== '0') {
      if (/^\d+$/.test(filterType)) {
        const numericType = Number(filterType);
        result = result.filter((d) => d.drawType === numericType && !d.skin);
      } else if (filterType === 'Seating' || filterType === 'RandomNumber') {
        result = result.filter((d) => d.skin && d.skin.startsWith(filterType));
      } else {
        result = result.filter((d) => d.skin === filterType);
      }
    }

    return result;
  }, [rawDraws, isFiltering, filterSearch, filterCreator, filterType]);

  const paginatedDraws = useMemo(() => {
    if (!isFiltering) return filteredDraws;
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredDraws.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredDraws, isFiltering, currentPage]);

  const totalItems = isFiltering ? filteredDraws.length : totalOnChainDraws;

  const historyColumns = useMemo<TableColumn<DrawSessionDetails>[]>(
    () => [
      {
        key: 'requestId',
        label: tr('Mã bốc thăm (ID)', 'Request ID'),
        cellClassName: 'font-mono text-xs font-bold text-primary whitespace-nowrap',
        render: (_, item) => shortHash(item.requestId, 8, 6),
      },
      {
        key: 'eventName',
        label: tr('Tên phiên bốc thăm', 'Session name'),
        cellClassName: 'max-w-[280px] truncate',
        render: (_, item) => {
          const { title, description } = splitEventNameAndDescription(item.eventName);
          return (
            <div>
              <span className="block truncate font-extrabold text-slate-800 dark:text-white">
                {title || `${tr('Phiên', 'Session')} #${item.requestId}`}
              </span>
              {description && (
                <span className="mt-0.5 block truncate text-[11px] font-semibold text-slate-400">
                  {description}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'drawType',
        label: tr('Chế độ quay', 'Draw mode'),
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
        label: tr('Người tạo (Creator)', 'Creator'),
        cellClassName: 'font-mono text-xs text-slate-500 dark:text-slate-400',
        render: (_, item) => {
          const creatorUrl = getExplorerAddressUrl(activeChainId, item.creator);
          return creatorUrl ? (
            <a
              href={creatorUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-primary hover:underline"
            >
              {shortAddress(item.creator)}
            </a>
          ) : (
            shortAddress(item.creator)
          );
        },
      },
      {
        key: 'blockNumber',
        label: 'Tx Hash / Block',
        render: (_, item) => {
          const txUrl = item.txHash ? getExplorerTxUrl(activeChainId, item.txHash) : null;
          return (
            <div>
              <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                {tr('Khối', 'Block')}: {item.blockNumber > 0 ? item.blockNumber : '—'}
              </span>
              {txUrl ? (
                <a
                  href={txUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block max-w-[120px] truncate font-mono text-[10px] text-slate-400 hover:text-primary hover:underline"
                >
                  {shortHash(item.txHash, 10, 4)}
                </a>
              ) : (
                <span className="block font-mono text-[10px] text-slate-400">—</span>
              )}
            </div>
          );
        },
      },
      {
        key: 'fulfilled',
        label: tr('Thao tác', 'Actions'),
        align: 'right',
        render: (_, item) => (
          <Button
            variant="secondary"
            size="sm"
            className="whitespace-nowrap"
            onClick={() => onNavigate(`/detail/${item.requestId}`)}
          >
            {tr('Chi tiết', 'Details')}
          </Button>
        ),
      },
    ],
    [activeChainId, onNavigate, lang, tr],
  );

  async function handleRefresh() {
    clearHistoryCache(activeChainId);
    if (currentPage !== 1) {
      setPage(1);
    } else {
      await loadHistory(true);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Lịch sử bốc thăm phi tập trung', 'Decentralized Draw History')}
        description={tr(
          'Tất cả các phiên bốc thăm được ghi nhận công khai và lưu vết minh bạch trên mạng lưới.',
          'All draw sessions are publicly recorded and transparently traceable on-chain.',
        )}
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="whitespace-nowrap shrink-0"
            onClick={() => void handleRefresh()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            {tr('Làm mới dữ liệu', 'Refresh data')}
          </Button>
        }
      />

      <Card>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <SearchInput
            label={tr('Tìm kiếm theo tên phiên', 'Search by session name')}
            value={filterSearch}
            onChange={(val) => {
              setFilterSearch(val);
              if (currentPage !== 1) setPage(1);
            }}
            placeholder={tr('Nhập từ khóa tìm kiếm...', 'Type a keyword...')}
          />

          <Input
            label={tr('Lọc theo ví người tạo (Creator)', 'Filter by creator wallet')}
            value={filterCreator}
            onChange={(e) => {
              setFilterCreator(e.target.value);
              if (currentPage !== 1) setPage(1);
            }}
            placeholder="0x12a3..."
          />

          <Select
            label={tr('Loại bốc thăm', 'Draw mode')}
            value={filterType}
            onChange={(val) => {
              setFilterType(val);
              if (currentPage !== 1) setPage(1);
            }}
            options={filterOptions}
            showSearch
          />
        </div>
      </Card>

      <Card className="relative min-h-[340px] overflow-hidden !p-0">
        {!isLoading && paginatedDraws.length === 0 ? (
          <div className="p-10">
            <EmptyState
              icon={<SearchX className="h-7 w-7" />}
              title={tr('Không tìm thấy phiên bốc thăm nào', 'No matching draw sessions')}
              description={tr(
                'Thử thay đổi từ khóa tìm kiếm, ví người tạo hoặc đặt lại bộ lọc chế độ quay.',
                'Try adjusting your keyword, creator address, or resetting the mode filter.',
              )}
            >
              {isFiltering && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFilterSearch('');
                    setFilterCreator('');
                    setFilterType('0');
                    setPage(1);
                  }}
                >
                  {tr('Đặt lại bộ lọc', 'Reset filters')}
                </Button>
              )}
            </EmptyState>
          </div>
        ) : (
          <>
            <Table
              columns={historyColumns}
              data={paginatedDraws}
              rowKey={(item) => item.requestId}
              loading={isLoading}
            />

            {!isLoading && paginatedDraws.length > 0 && (
              <div className="border-t border-slate-100 px-6 py-4 dark:border-slate-800/60">
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalItems}
                  itemsPerPage={PAGE_SIZE}
                  onPageChange={setPage}
                  itemName={t('proof_random.history.item_name')}
                />
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
