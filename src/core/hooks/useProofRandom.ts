import { useCallback, useMemo, useState } from 'react';
import { prepareContractCall, waitForReceipt, type PreparedTransaction } from 'thirdweb';
import {
  useActiveAccount,
  useActiveWalletChain,
  useActiveWalletConnectionStatus,
} from 'thirdweb/react';
import {
  PROOF_RANDOM_DEFAULT_CHAIN_ID,
  clearDashboardStatsCache,
  clearHistoryCache,
  extractRequestIdFromReceiptLogs,
  getProofRandomAddress,
  getProofRandomChain,
  getProofRandomContract,
  isProofRandomSupportedChain,
  resolveProofRandomChainId,
  type ProofRandomChainId,
  type RequestDrawParams,
  type RequestDrawResult,
} from '@/core/contracts';
import { thirdwebClient } from '@/core/config/thirdweb.config';
import { useI18n } from '@/core/contexts/i18n.context';
import { useNetwork } from '@/core/contexts/network.context';
import { useExecuteContractTx } from '@/core/hooks/useExecuteContractTx';

export function useProofRandom() {
  const account = useActiveAccount();
  const activeWalletChain = useActiveWalletChain();
  const connectionStatus = useActiveWalletConnectionStatus();
  const { selectedChain, selectChain } = useNetwork();
  const { executeTx, isPending } = useExecuteContractTx();
  const { lang } = useI18n();
  const [isWaitingRequestId, setIsWaitingRequestId] = useState(false);

  const walletChainId = activeWalletChain?.id;
  const isWalletConnected = Boolean(account);
  const isWalletConnecting = connectionStatus === 'connecting';
  const isWrongProofRandomChain =
    isWalletConnected && !isProofRandomSupportedChain(walletChainId);

  const activeChainId = useMemo<ProofRandomChainId>(
    () => resolveProofRandomChainId(selectedChain.id),
    [selectedChain.id],
  );

  const contractAddress = useMemo<`0x${string}`>(
    () =>
      getProofRandomAddress(activeChainId) ??
      getProofRandomAddress(PROOF_RANDOM_DEFAULT_CHAIN_ID)!,
    [activeChainId],
  );

  const switchToProofRandomChain = useCallback(
    async (targetChainId: ProofRandomChainId = PROOF_RANDOM_DEFAULT_CHAIN_ID) => {
      await selectChain(targetChainId);
    },
    [selectChain],
  );

  const requestDraw = useCallback(
    async (params: RequestDrawParams): Promise<RequestDrawResult> => {
      const targetChainId = params.chainId ?? activeChainId;
      const targetChain = getProofRandomChain(targetChainId);
      const contract = getProofRandomContract(targetChainId);

      const tx = prepareContractCall({
        contract,
        method: 'requestDraw',
        params: [
          params.drawType,
          BigInt(params.param1),
          BigInt(params.param2),
          params.eventName,
          params.participants,
        ],
      });

      const txHash = await executeTx(tx as unknown as PreparedTransaction, {
        chain: targetChain,
        title: lang === 'en' ? 'ProofRandom Draw Request' : 'Yêu cầu bốc thăm ProofRandom',
        subtitle: params.eventName,
        toAddress: contract.address,
      });

      if (!txHash) {
        throw new Error(
          lang === 'en'
            ? 'Failed to submit the draw transaction.'
            : 'Không thể gửi giao dịch bốc thăm.',
        );
      }

      setIsWaitingRequestId(true);
      try {
        const receipt = await waitForReceipt({
          client: thirdwebClient,
          chain: targetChain,
          transactionHash: txHash as `0x${string}`,
        });

        clearDashboardStatsCache(targetChainId);
        clearHistoryCache(targetChainId);

        const requestId = extractRequestIdFromReceiptLogs(receipt.logs) ?? txHash;
        return { txHash, requestId };
      } finally {
        setIsWaitingRequestId(false);
      }
    },
    [activeChainId, executeTx, lang],
  );

  return {
    activeChainId,
    walletChainId,
    walletAddress: account?.address,
    isWalletConnected,
    isWalletConnecting,
    isWrongProofRandomChain,
    contractAddress,
    switchToProofRandomChain,
    requestDraw,
    isSubmitting: isPending || isWaitingRequestId,
  };
}
