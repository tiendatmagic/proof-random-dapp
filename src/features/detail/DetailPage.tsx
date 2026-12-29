import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  QrCode,
  Share2,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import {
  buildVerificationSteps,
  calculateResultClientSide,
  detectChainForQuery,
  getDrawSessionDetails,
  getDrawTypeBadgeClass,
  getDrawTypeName,
  shortHash,
  splitEventNameAndDescription,
  type DrawSessionDetails,
  type VietlottType,
} from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { useToast } from '@/core/contexts/toast.context';
import { useProofRandom } from '@/core/hooks/useProofRandom';
import {
  getExplorerAddressUrl,
  getExplorerTxUrl,
  shortAddress,
} from '@/core/utils/blockchain.utils';
import { VerificationStepsCard } from '@/features/verify/components/VerificationStepsCard';
import {
  Badge,
  Button,
  Card,
  CopyToClipboard,
  Modal,
  PageHeader,
  QRCode,
  SkeletonLoader,
} from '@/shared/components';
import { GameShowcase } from './components/game-showcase/GameShowcase';

interface DetailPageProps {
  requestId: string;
  search: string;
  onNavigate: (path: string) => void;
}

export function DetailPage({ requestId, search, onNavigate }: DetailPageProps) {
  const { lang } = useI18n();
  const isEn = lang === 'en';
  const tr = useCallback((vi: string, en: string) => (isEn ? en : vi), [isEn]);
  const { activeChainId } = useProofRandom();
  const { showToast } = useToast();

  const isFresh = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('fresh') === 'true';
  }, [search]);

  const [sessionDetails, setSessionDetails] = useState<DrawSessionDetails | null>(() =>
    isFresh
      ? {
          requestId,
          creator: '',
          drawType: 2,
          param1: 0,
          param2: 0,
          randomWord: '0',
          timestamp: 0,
          eventName: tr('Đang kết nối blockchain...', 'Connecting to blockchain...'),
          skin: '',
          result: '',
          fulfilled: false,
          participants: [],
          txHash: '',
          blockNumber: 0,
        }
      : null,
  );
  const [resolvedChainId, setResolvedChainId] = useState<number>(activeChainId);
  const [isLoading, setIsLoading] = useState(!isFresh);
  const [waitingTime, setWaitingTime] = useState(0);
  const [showQrModal, setShowQrModal] = useState(false);
  const [vietlottType, setVietlottType] = useState<VietlottType>('Power655');

  const pollTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (chainId: number) => {
      if (pollTimerRef.current !== null) return;
      setWaitingTime(0);

      tickTimerRef.current = window.setInterval(() => {
        setWaitingTime((prev) => prev + 1);
      }, 1000);

      pollTimerRef.current = window.setInterval(async () => {
        const latest = await getDrawSessionDetails(chainId, requestId, true);
        if (latest) {
          setSessionDetails(latest);
          if (latest.fulfilled && latest.randomWord && latest.randomWord !== '0') {
            stopPolling();
            showToast(
              tr(
                'Bốc thăm hoàn tất! Số ngẫu nhiên VRF đã được trả về.',
                'Draw completed! VRF randomness has been fulfilled.',
              ),
              'success',
            );
          }
        }
      }, 5000);
    },
    [requestId, showToast, stopPolling, tr],
  );

  useEffect(() => {
    let cancelled = false;
    stopPolling();

    async function load() {
      if (!isFresh) setIsLoading(true);
      try {
        const detected = await detectChainForQuery(requestId);
        const chainId = detected ?? activeChainId;
        if (cancelled) return;
        setResolvedChainId(chainId);

        const data = await getDrawSessionDetails(chainId, requestId);
        if (cancelled) return;

        if (data) {
          setSessionDetails(data);
          if (!data.fulfilled || !data.randomWord || data.randomWord === '0') {
            startPolling(chainId);
          }
        } else {
          startPolling(chainId);
        }
      } catch (err) {
        console.error('[Detail] Failed to load session details:', err);
        if (!cancelled) startPolling(activeChainId);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [activeChainId, isFresh, requestId, startPolling, stopPolling]);

  const clientResult = useMemo(() => {
    if (!sessionDetails || !sessionDetails.fulfilled || sessionDetails.randomWord === '0') {
      return null;
    }
    return calculateResultClientSide(
      sessionDetails.drawType,
      sessionDetails.param1,
      sessionDetails.param2,
      sessionDetails.randomWord,
      sessionDetails.participants,
      lang,
    );
  }, [sessionDetails, lang]);

  const verificationSteps = useMemo(
    () =>
      buildVerificationSteps(sessionDetails, {
        vietlottType,
        includeVietlottHashChain: true,
        lang,
      }),
    [sessionDetails, vietlottType, lang],
  );

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const { title: eventTitle, description: eventDescription } = useMemo(
    () => splitEventNameAndDescription(sessionDetails?.eventName ?? ''),
    [sessionDetails?.eventName],
  );

  const isWinnerIndex = (idx: number): boolean => {
    if (!sessionDetails?.result) return false;
    if (sessionDetails.drawType === 2) {
      return Number(sessionDetails.result) === idx;
    }
    if (sessionDetails.drawType === 3) {
      return sessionDetails.result.split(',').map(Number).includes(idx);
    }
    return false;
  };

  function handleCopyShareLink() {
    if (!shareUrl) return;
    void navigator.clipboard.writeText(shareUrl);
    showToast(tr('Đã sao chép liên kết chia sẻ!', 'Share link copied!'), 'success');
  }

  function handleCopyShareResult() {
    if (!sessionDetails || !clientResult) return;
    const typeName = getDrawTypeName(
      sessionDetails.drawType,
      sessionDetails.skin,
      sessionDetails.result,
      lang,
    );
    let text = `[ProofRandom] ${tr('Kết quả bốc thăm', 'Draw result')}: "${eventTitle}"\n`;
    text += `${tr('Chế độ', 'Mode')}: ${typeName}\n`;
    if (sessionDetails.drawType === 3 && clientResult.winners) {
      text += `${tr('Người chiến thắng', 'Winners')}:\n${clientResult.winners.map((w, i) => `  ${i + 1}. ${w}`).join('\n')}\n`;
    } else if (sessionDetails.drawType === 9 && clientResult.teams) {
      text += `${tr('Phân đội', 'Teams')}:\n`;
      clientResult.teams.forEach((team) => {
        text += `  ${team.name}: ${team.members.join(', ')}\n`;
      });
    } else {
      text += `${tr('Kết quả', 'Result')}: ${clientResult.winners?.[0] ?? sessionDetails.result}\n`;
    }
    const txUrl = sessionDetails.txHash
      ? getExplorerTxUrl(resolvedChainId, sessionDetails.txHash)
      : '';
    if (txUrl) text += `Explorer: ${txUrl}\n`;
    text += `RequestID VRF: ${sessionDetails.requestId}`;

    void navigator.clipboard.writeText(text);
    showToast(tr('Đã sao chép nội dung kết quả bốc thăm!', 'Draw result copied!'), 'success');
  }

  function handleShareOnX() {
    if (!shareUrl) return;
    const text = tr(
      `Tôi vừa tạo phiên bốc thăm ngẫu nhiên minh bạch "${eventTitle}" trên ProofRandom bảo chứng bởi Chainlink VRF:`,
      `I just ran a verifiably fair draw "${eventTitle}" on ProofRandom powered by Chainlink VRF:`,
    );
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
      '_blank',
    );
  }

  function handleShareOnFacebook() {
    if (!shareUrl) return;
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      '_blank',
    );
  }

  function handleExportJson() {
    if (!sessionDetails) return;
    const exportData = {
      requestId: sessionDetails.requestId,
      eventName: eventTitle,
      description: eventDescription,
      drawType: sessionDetails.drawType,
      drawTypeName: getDrawTypeName(
        sessionDetails.drawType,
        sessionDetails.skin,
        sessionDetails.result,
        lang,
      ),
      creator: sessionDetails.creator,
      param1: sessionDetails.param1,
      param2: sessionDetails.param2,
      randomWord: sessionDetails.randomWord,
      timestamp: sessionDetails.timestamp,
      dateTime: sessionDetails.timestamp
        ? new Date(sessionDetails.timestamp * 1000).toLocaleString(isEn ? 'en-US' : 'vi-VN')
        : '',
      txHash: sessionDetails.txHash,
      blockNumber: sessionDetails.blockNumber,
      participants: sessionDetails.participants,
      rawResultOnChain: sessionDetails.result,
      processedResult: clientResult,
    };

    const dataUri = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(exportData, null, 2))}`;
    const anchor = document.createElement('a');
    anchor.href = dataUri;
    anchor.download = `ProofRandom_${sessionDetails.requestId}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast(tr('Đã xuất tệp JSON thành công!', 'JSON exported successfully!'), 'success');
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SkeletonLoader type="dashboard" />
      </div>
    );
  }

  const creatorUrl = sessionDetails?.creator
    ? getExplorerAddressUrl(resolvedChainId, sessionDetails.creator)
    : null;
  const txUrl = sessionDetails?.txHash
    ? getExplorerTxUrl(resolvedChainId, sessionDetails.txHash)
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={eventTitle || `${tr('Phiên bốc thăm', 'Draw session')} #${shortHash(requestId, 8, 6)}`}
        description={
          eventDescription || `Request ID: ${shortHash(requestId, 12, 8)}`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onNavigate('/history')}>
              <ArrowLeft className="h-3.5 w-3.5" />
              {tr('Lịch sử', 'History')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigate(`/verify?q=${encodeURIComponent(requestId)}`)}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {tr('Xác minh độc lập', 'Verify proof')}
            </Button>
          </div>
        }
      />

      {sessionDetails && !sessionDetails.fulfilled && (
        <Card>
          <div className="flex flex-col items-center justify-center space-y-8 px-4 py-12 text-center">
            {/* Spinner */}
            <div className="relative flex items-center justify-center">
              <div className="h-24 w-24 animate-spin rounded-full border-4 border-slate-100 border-t-primary dark:border-slate-800" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Zap className="h-6 w-6 text-primary" strokeWidth={2.5} />
                </div>
              </div>
            </div>

            {/* Text */}
            <div className="max-w-sm space-y-3">
              <h3 className="text-xl font-black text-slate-800 dark:text-white">
                {tr('Đang đợi Chainlink VRF...', 'Waiting for Chainlink VRF...')}
              </h3>
              {eventTitle && (
                <p className="text-xs font-bold tracking-wider text-primary dark:text-secondary">
                  {tr('Phiên', 'Session')}: {eventTitle}
                </p>
              )}
              <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {tr(
                  'Yêu cầu bốc thăm đã ghi nhận trên blockchain. Chainlink VRF đang xử lý và sẽ gửi callback kết quả ngẫu nhiên về.',
                  'Your draw request has been recorded on-chain. Chainlink VRF is processing and will deliver the random result via callback.',
                )}
              </p>
            </div>

            {/* Progress bar */}
            <div className="w-full max-w-xs space-y-2">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="progress-fill-indeterminate h-full w-full rounded-full bg-gradient-to-r from-primary to-secondary" />
              </div>
              <div className="space-y-1">
                <p className="animate-pulse text-xs font-bold uppercase tracking-wider text-primary dark:text-secondary">
                  {tr(
                    `Đang chờ kết quả từ VRF Chainlink: ${waitingTime} giây...`,
                    `Waiting for Chainlink VRF result: ${waitingTime}s...`,
                  )}
                </p>
                <p className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  {tr('(Thường mất khoảng 10–30 giây)', '(Usually takes 10–30 seconds)')}
                </p>
              </div>
            </div>

            {/* Step indicators */}
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-emerald-500">
                <Check className="h-4 w-4" strokeWidth={2.5} />
                <span>{tr('Ghi nhận on-chain', 'Recorded on-chain')}</span>
              </div>
              <div className="h-px w-6 bg-slate-200 dark:bg-slate-700" />
              <div className="flex items-center gap-1.5 text-primary">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                <span>{tr('VRF xử lý', 'VRF processing')}</span>
              </div>
              <div className="h-px w-6 bg-slate-200 dark:bg-slate-700" />
              <div className="flex items-center gap-1.5 text-slate-300 dark:text-slate-600">
                <span className="h-2 w-2 rounded-full bg-current" />
                <span>{tr('Nhận kết quả', 'Result fulfilled')}</span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {sessionDetails && sessionDetails.fulfilled && clientResult && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/60">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex h-7 items-center rounded-lg border px-2.5 text-xs font-bold ${getDrawTypeBadgeClass(sessionDetails.drawType, sessionDetails.skin, sessionDetails.result)}`}
              >
                {getDrawTypeName(
                  sessionDetails.drawType,
                  sessionDetails.skin,
                  sessionDetails.result,
                  lang,
                )}
              </span>
              <Badge variant="success">
                {tr('Đã hoàn tất on-chain', 'Fulfilled on-chain')}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleCopyShareLink}>
                <Link2 className="h-3.5 w-3.5" />
                {tr('Copy Link', 'Copy Link')}
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopyShareResult}>
                <Copy className="h-3.5 w-3.5" />
                {tr('Copy Kết quả', 'Copy Result')}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowQrModal(true)}>
                <QrCode className="h-3.5 w-3.5" />
                QR
              </Button>
              <Button variant="outline" size="sm" onClick={handleShareOnX}>
                <Share2 className="h-3.5 w-3.5" />
                X
              </Button>
              <Button variant="outline" size="sm" onClick={handleShareOnFacebook}>
                Facebook
              </Button>
              <Button variant="secondary" size="sm" onClick={handleExportJson}>
                <Download className="h-3.5 w-3.5" />
                JSON
              </Button>
            </div>
          </div>

          <GameShowcase
            skinType={sessionDetails.skin}
            sessionDetails={sessionDetails}
            clientResult={clientResult}
            onVietlottTypeChange={setVietlottType}
          />
        </Card>
      )}

      {sessionDetails && sessionDetails.fulfilled && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="space-y-4">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
              {tr('Thông tin xác thực trên blockchain', 'On-chain verification details')}
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-slate-100 pb-2.5 dark:border-slate-800/60">
                <span className="font-bold text-slate-400">Request ID</span>
                <div className="flex min-w-0 items-center gap-1.5 font-mono font-bold text-primary">
                  <span className="break-all">{shortHash(sessionDetails.requestId, 10, 6)}</span>
                  <CopyToClipboard text={sessionDetails.requestId} size="sm" />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-slate-100 pb-2.5 dark:border-slate-800/60">
                <span className="font-bold text-slate-400">{tr('Người tạo (Creator)', 'Creator')}</span>
                {sessionDetails.creator ? (
                  <div className="flex min-w-0 items-center gap-1.5 font-mono">
                    {creatorUrl ? (
                      <a
                        href={creatorUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-w-0 items-center gap-1 text-primary hover:underline"
                      >
                        <span className="break-all">{shortAddress(sessionDetails.creator)}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="break-all">{shortAddress(sessionDetails.creator)}</span>
                    )}
                    <CopyToClipboard text={sessionDetails.creator} size="sm" />
                  </div>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-slate-100 pb-2.5 dark:border-slate-800/60">
                <span className="font-bold text-slate-400">Tx Hash / Block</span>
                {txUrl ? (
                  <a
                    href={txUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-w-0 flex-wrap items-center gap-1 font-mono text-primary hover:underline"
                  >
                    <span className="break-all">{shortHash(sessionDetails.txHash, 10, 6)}</span>
                    <span className="tabular-nums">(#{sessionDetails.blockNumber})</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-slate-100 pb-2.5 dark:border-slate-800/60">
                <span className="font-bold text-slate-400">
                  {tr('Thời gian hoàn tất', 'Completed at')}
                </span>
                <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                  {sessionDetails.timestamp
                    ? new Date(sessionDetails.timestamp * 1000).toLocaleString(
                        isEn ? 'en-US' : 'vi-VN',
                      )
                    : tr('Đang chờ VRF...', 'Waiting VRF...')}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span className="font-bold text-slate-400">Random Word (VRF)</span>
                {sessionDetails.randomWord && sessionDetails.randomWord !== '0' ? (
                  <div className="flex min-w-0 items-center gap-1.5 font-mono">
                    <span className="break-all text-slate-700 dark:text-slate-300">
                      {shortHash(sessionDetails.randomWord, 10, 6)}
                    </span>
                    <CopyToClipboard text={sessionDetails.randomWord} size="sm" />
                  </div>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </div>
            </div>
          </Card>

          <Card className="space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" strokeWidth={2.2} />
              <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">
                {tr('Danh sách tham gia', 'Participants')} ({sessionDetails.participants.length})
              </h3>
            </div>

            {sessionDetails.participants.length > 0 ? (
              <div className="flex max-h-60 flex-wrap gap-2 overflow-y-auto pr-1">
                {sessionDetails.participants.map((name, idx) => {
                  const winner = sessionDetails.fulfilled && isWinnerIndex(idx);
                  return (
                    <span
                      key={`${name}-${idx}`}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                        winner
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'border-slate-200/60 bg-slate-50 text-slate-600 dark:border-slate-800/60 dark:bg-slate-900/50 dark:text-slate-300'
                      }`}
                    >
                      #{idx + 1} {name.replace(/_\d+$/, '')}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tr(
                  'Chế độ quay này không lưu danh sách người tham gia (tính toán trực tiếp từ khoảng số hoặc tham số on-chain).',
                  'This draw mode does not store a participant list (computed directly from the on-chain range or parameters).',
                )}
              </p>
            )}
          </Card>
        </div>
      )}

      {sessionDetails && sessionDetails.fulfilled && (
        <VerificationStepsCard steps={verificationSteps} />
      )}

      <Modal
        open={showQrModal}
        onClose={() => setShowQrModal(false)}
        title={tr('Mã QR chia sẻ phiên bốc thăm', 'Share draw QR code')}
        size="sm"
      >
        <div className="flex flex-col items-center gap-4 py-2">
          <QRCode
            value={shareUrl}
            size={210}
            showAppLogo
            downloadable
            copyable
            fileName={`proof-random-${requestId}`}
          />
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            {tr(
              'Quét mã QR để mở trực tiếp trang kết quả & xác minh trên ProofRandom.',
              'Scan this QR code to open the result and verification page on ProofRandom.',
            )}
          </p>
        </div>
      </Modal>
    </div>
  );
}
