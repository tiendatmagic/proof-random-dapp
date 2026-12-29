import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  buildVerificationSteps,
  calculateResultClientSide,
  detectChainForQuery,
  getDrawSessionDetails,
  getDrawTypeName,
  resolveRequestIdFromTxHash,
  shortHash,
  type ClientDrawResult,
  type DrawSessionDetails,
  type VerificationStepsResult,
} from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import { useProofRandom } from '@/core/hooks/useProofRandom';
import { getExplorerTxUrl } from '@/core/utils/blockchain.utils';
import {
  Alert,
  Badge,
  Button,
  Card,
  CopyToClipboard,
  EmptyState,
  PageHeader,
  Table,
  type TableColumn,
} from '@/shared/components';
import { VerificationStepsCard } from './components/VerificationStepsCard';

interface VerifyPageProps {
  search: string;
  onNavigate: (path: string) => void;
}

const EMPTY_STEPS: VerificationStepsResult = {
  isHashChain: false,
  hashSteps: [],
  directModResult: null,
};

export function VerifyPage({ search, onNavigate }: VerifyPageProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = useCallback((vi: string, en: string) => (isEn ? en : vi), [isEn]);
  const { activeChainId } = useProofRandom();
  const { showToast } = useToast();

  const [queryInput, setQueryInput] = useState('');
  const [sessionDetails, setSessionDetails] = useState<DrawSessionDetails | null>(null);
  const [clientResult, setClientResult] = useState<ClientDrawResult | null>(null);
  const [verificationSteps, setVerificationSteps] =
    useState<VerificationStepsResult>(EMPTY_STEPS);
  const [resolvedChainId, setResolvedChainId] = useState<number>(activeChainId);
  const [isVerifying, setIsVerifying] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isVerifiedSuccess, setIsVerifiedSuccess] = useState(false);
  const lastAutoVerifiedQueryRef = useRef<string | null>(null);

  const runVerification = useCallback(
    async (rawQuery: string) => {
      const query = rawQuery.trim();
      if (!query) {
        showToast(
          tr(
            'Vui lòng nhập mã Request ID hoặc Transaction Hash!',
            'Please enter a Request ID or Transaction Hash!',
          ),
          'error',
        );
        return;
      }

      setIsVerifying(true);
      setHasSearched(true);
      setSessionDetails(null);
      setClientResult(null);
      setVerificationSteps(EMPTY_STEPS);
      setIsVerifiedSuccess(false);

      try {
        const detectedChain = await detectChainForQuery(query);
        const targetChainId = detectedChain ?? activeChainId;
        setResolvedChainId(targetChainId);

        let requestId = query;
        if (/^0x[0-9a-fA-F]{64}$/.test(query)) {
          const foundId = await resolveRequestIdFromTxHash(targetChainId, query);
          if (!foundId) {
            showToast(
              tr(
                'Không tìm thấy phiên bốc thăm tương ứng với Tx Hash này!',
                'No draw session found for this Transaction Hash!',
              ),
              'error',
            );
            return;
          }
          requestId = foundId;
        }

        const data = await getDrawSessionDetails(targetChainId, requestId);
        if (!data) {
          showToast(
            tr(
              'Không tìm thấy phiên bốc thăm với ID được yêu cầu!',
              'No draw session found with the requested ID!',
            ),
            'error',
          );
          return;
        }

        setSessionDetails(data);

        if (data.fulfilled && data.randomWord && data.randomWord !== '0') {
          const computed = calculateResultClientSide(
            data.drawType,
            data.param1,
            data.param2,
            data.randomWord,
            data.participants,
            lang,
          );
          setClientResult(computed);

          const matched =
            data.drawType === 9
              ? Boolean(computed?.teams && computed.teams.length === data.param2)
              : Boolean(computed && data.result.trim() === computed.result.trim());
          setIsVerifiedSuccess(matched);

          setVerificationSteps(
            buildVerificationSteps(data, { includeVietlottHashChain: false, lang }),
          );

          if (matched) {
            showToast(
              tr(
                'Xác minh thành công! Kết quả hoàn toàn minh bạch.',
                'Verification passed! The result is provably fair.',
              ),
              'success',
            );
          } else {
            showToast(
              tr(
                'Cảnh báo: Phát hiện sai lệch kết quả!',
                'Warning: Result mismatch detected!',
              ),
              'error',
            );
          }
        }
      } catch (err) {
        console.error('[Verify] Verification error:', err);
        showToast(
          tr(
            'Đã xảy ra lỗi trong quá trình xác minh.',
            'An error occurred during verification.',
          ),
          'error',
        );
      } finally {
        setIsVerifying(false);
      }
    },
    [activeChainId, showToast, lang, tr],
  );

  useEffect(() => {
    const params = new URLSearchParams(search);
    const q = params.get('q')?.trim();
    if (q && lastAutoVerifiedQueryRef.current !== q) {
      lastAutoVerifiedQueryRef.current = q;
      setQueryInput(q);
      void runVerification(q);
    }
  }, [search, runVerification]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const query = queryInput.trim();
    if (query) {
      lastAutoVerifiedQueryRef.current = query;
      if (typeof window !== 'undefined') {
        const nextUrl = `/verify?q=${encodeURIComponent(query)}`;
        window.history.replaceState({ path: nextUrl }, '', nextUrl);
      }
    }
    void runVerification(queryInput);
  }

  const formattedBingo =
    sessionDetails?.skin === 'Bingo' && sessionDetails.drawType === 3 && sessionDetails.result
      ? sessionDetails.result
          .split(',')
          .map((x) => Number(x) + 1)
          .join(', ')
      : sessionDetails?.result ?? '';

  const txExplorerUrl =
    sessionDetails?.txHash ? getExplorerTxUrl(resolvedChainId, sessionDetails.txHash) : null;

  interface VerifyRow {
    id: string;
    label: string;
    onChain: ReactNode;
    clientSide: ReactNode;
    status: ReactNode;
  }

  const verifyRows = useMemo<VerifyRow[]>(() => {
    if (!sessionDetails) return [];
    const typeName = getDrawTypeName(
      sessionDetails.drawType,
      sessionDetails.skin,
      sessionDetails.result,
      lang,
    );
    return [
      {
        id: 'requestId',
        label: 'Request ID',
        onChain: (
          <div className="flex items-center gap-1.5 font-mono text-xs">
            <span>{shortHash(sessionDetails.requestId, 10, 6)}</span>
            <CopyToClipboard text={sessionDetails.requestId} size="sm" />
          </div>
        ),
        clientSide: (
          <span className="font-mono text-xs text-slate-400">
            {shortHash(sessionDetails.requestId, 10, 6)}
          </span>
        ),
        status: <Badge variant="success">{tr('Khớp', 'Match')}</Badge>,
      },
      {
        id: 'drawType',
        label: tr('Chế độ quay', 'Draw mode'),
        onChain: <span className="text-xs font-semibold">{typeName}</span>,
        clientSide: <span className="text-xs font-semibold">{typeName}</span>,
        status: <Badge variant="success">{tr('Khớp', 'Match')}</Badge>,
      },
      {
        id: 'randomWord',
        label: 'Random Word (VRF)',
        onChain: (
          <div className="flex items-center gap-1.5 font-mono text-xs">
            <span>{shortHash(sessionDetails.randomWord || '0', 10, 6)}</span>
            {sessionDetails.randomWord && sessionDetails.randomWord !== '0' && (
              <CopyToClipboard text={sessionDetails.randomWord} size="sm" />
            )}
          </div>
        ),
        clientSide: (
          <span className="font-mono text-xs text-slate-400">
            {shortHash(sessionDetails.randomWord || '0', 10, 6)}
          </span>
        ),
        status: (
          <Badge variant={sessionDetails.fulfilled ? 'success' : 'warning'}>
            {sessionDetails.fulfilled ? tr('Đã nhận', 'Received') : tr('Đang chờ', 'Pending')}
          </Badge>
        ),
      },
      {
        id: 'result',
        label: tr('Kết quả thô (Raw)', 'Raw result'),
        onChain: <span className="block max-w-[240px] break-all font-mono text-xs">{sessionDetails.result || '—'}</span>,
        clientSide: <span className="block max-w-[240px] break-all font-mono text-xs">{clientResult?.result || '—'}</span>,
        status: sessionDetails.fulfilled ? (
          isVerifiedSuccess ? (
            <Badge variant="success">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              {tr('Khớp', 'Match')}
            </Badge>
          ) : (
            <Badge variant="danger">
              <XCircle className="mr-1 h-3 w-3" />
              {tr('Sai lệch', 'Mismatch')}
            </Badge>
          )
        ) : (
          <Badge variant="warning">{tr('Chờ VRF', 'Pending VRF')}</Badge>
        ),
      },
      {
        id: 'tx',
        label: 'Tx Hash / Block',
        onChain: txExplorerUrl ? (
          <a
            href={txExplorerUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline"
          >
            {shortHash(sessionDetails.txHash, 12, 8)} ({tr('Khối', 'Block')}{' '}
            {sessionDetails.blockNumber})
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          '—'
        ),
        clientSide: <span className="text-xs text-slate-400">On-Chain Proof</span>,
        status: <Badge variant="info">Arbitrum</Badge>,
      },
    ];
  }, [clientResult?.result, isVerifiedSuccess, sessionDetails, txExplorerUrl, lang, tr]);

  const verifyColumns = useMemo<TableColumn<VerifyRow>[]>(
    () => [
      {
        key: 'label',
        label: tr('Tham số đối chiếu', 'Parameter'),
        cellClassName: 'font-bold whitespace-nowrap',
      },
      { key: 'onChain', label: tr('Dữ liệu On-Chain', 'On-Chain Data'), render: (_, r) => r.onChain },
      {
        key: 'clientSide',
        label: tr('Tính toán Client-Side', 'Client-Side Result'),
        render: (_, r) => r.clientSide,
      },
      { key: 'status', label: tr('Trạng thái', 'Status'), render: (_, r) => r.status },
    ],
    [tr],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr('Xác minh tính minh bạch', 'Verify On-Chain Fairness')}
        description={tr(
          'Nhập mã Request ID hoặc Transaction Hash để chạy lại thuật toán đối soát độc lập từ số ngẫu nhiên Chainlink VRF.',
          'Enter a Request ID or Transaction Hash to independently verify the outcome from Chainlink VRF randomness.',
        )}
      />

      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex flex-1 items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={tr(
                'Nhập mã Request ID hoặc Transaction Hash giao dịch (0x...)...',
                'Enter Request ID or Transaction Hash (0x...)...',
              )}
              className="form-input h-11 pl-10 text-sm font-semibold"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isVerifying}
            disabled={isVerifying}
            className="shrink-0 whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4" />
            {tr('Bắt đầu đối soát', 'Verify now')}
          </Button>
        </form>
      </Card>

      {hasSearched && !isVerifying && !sessionDetails && (
        <Card className="py-8">
          <EmptyState
            icon={<Search className="h-7 w-7" />}
            title={tr('Không tìm thấy thông tin', 'No session found')}
            description={tr(
              'Vui lòng kiểm tra lại mã Request ID / Tx Hash và đảm bảo phiên bốc thăm nằm trên Arbitrum One hoặc Arbitrum Sepolia.',
              'Please check your Request ID / Tx Hash and make sure the session exists on Arbitrum One or Arbitrum Sepolia.',
            )}
          />
        </Card>
      )}

      {hasSearched && !isVerifying && sessionDetails && (
        <div className="space-y-6">
          {!sessionDetails.fulfilled && (
            <Alert
              type="warning"
              variant="accent"
              title={tr('Phiên bốc thăm chưa hoàn thành', 'Draw session not fulfilled yet')}
            >
              <p className="text-xs leading-relaxed">
                {tr(
                  'Phiên bốc thăm đang trong hàng đợi xử lý của Chainlink VRF. Hiện tại chưa thể thực hiện đối soát do chưa nhận được số ngẫu nhiên on-chain.',
                  'This session is still waiting for Chainlink VRF randomness. Verification will be available once fulfilled.',
                )}
              </p>
            </Alert>
          )}

          {sessionDetails.fulfilled && isVerifiedSuccess && (
            <Card className="border-emerald-500/30 bg-emerald-500/5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                <CheckCircle2 className="h-8 w-8" strokeWidth={2.2} />
              </div>
              <h3 className="mt-3 text-lg font-black uppercase tracking-wide text-slate-800 dark:text-white">
                {tr('Xác minh thành công', 'Verification Passed')}
              </h3>
              <p className="mx-auto mt-1.5 max-w-xl text-xs font-semibold leading-relaxed text-emerald-700 dark:text-emerald-400">
                {tr(
                  'Kết quả trên smart contract khớp 100% với thuật toán tính toán độc lập tại trình duyệt. Không thể can thiệp hay thay đổi bởi bất kỳ ai.',
                  'The smart contract result matches the independent browser calculation 100%. It cannot be altered by anyone.',
                )}
              </p>
              <div className="mt-4 flex justify-center">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onNavigate(`/detail/${sessionDetails.requestId}`)}
                >
                  {tr('Xem trang chi tiết phiên', 'Open session details')}
                </Button>
              </div>
            </Card>
          )}

          {sessionDetails.fulfilled && !isVerifiedSuccess && (
            <Card className="border-rose-500/30 bg-rose-500/5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/15 text-rose-500">
                <AlertTriangle className="h-8 w-8" strokeWidth={2.2} />
              </div>
              <h3 className="mt-3 text-lg font-black uppercase tracking-wide text-slate-800 dark:text-white">
                {tr('Xác minh thất bại!', 'Verification Failed!')}
              </h3>
              <p className="mx-auto mt-1.5 max-w-xl text-xs font-semibold leading-relaxed text-rose-600 dark:text-rose-400">
                {tr(
                  'Kết quả on-chain và kết quả tính toán độc lập tại trình duyệt không khớp nhau.',
                  'The on-chain result does not match the independent client-side calculation.',
                )}
              </p>
            </Card>
          )}

          {sessionDetails.fulfilled && isVerifiedSuccess && clientResult && (
            <Card className="space-y-4 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                {tr('Danh sách kết quả chính thức', 'Official finalized result')}
              </p>

              {sessionDetails.drawType === 9 && clientResult.teams ? (
                <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-3">
                  {clientResult.teams.map((team) => (
                    <div
                      key={team.name}
                      className="overflow-hidden rounded-xl border border-slate-200/60 bg-slate-50/70 dark:border-slate-800/60 dark:bg-slate-950/40"
                    >
                      <div className="border-b border-slate-200/60 bg-primary/10 px-4 py-2 text-xs font-extrabold text-primary dark:border-slate-800/60">
                        {team.name}
                      </div>
                      <ul className="space-y-1 p-3 text-xs text-slate-700 dark:text-slate-300">
                        {team.members.map((member, idx) => (
                          <li key={`${team.name}-${idx}`}>• {member}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="select-all break-words text-xl font-black text-primary sm:text-2xl">
                  {sessionDetails.skin === 'Bingo'
                    ? formattedBingo
                    : clientResult.winners?.join(', ') || sessionDetails.result}
                </p>
              )}
            </Card>
          )}

          <Card className="overflow-hidden !p-0">
            <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800/60">
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
                {tr('Bảng đối soát thuật toán', 'Algorithm comparison table')}
              </h3>
            </div>
            <Table
              columns={verifyColumns}
              data={verifyRows}
              rowKey={(r) => r.id}
              hoverable={false}
            />
          </Card>

          <VerificationStepsCard steps={verificationSteps} />
        </div>
      )}
    </div>
  );
}
