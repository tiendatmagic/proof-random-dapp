import {
  getContract,
  getContractEvents,
  parseEventLogs,
  prepareEvent,
  readContract,
} from 'thirdweb';
import type { Chain } from 'thirdweb/chains';
import {
  eth_blockNumber,
  eth_getBlockByNumber,
  eth_getTransactionByHash,
  eth_getTransactionReceipt,
  getRpcClient,
} from 'thirdweb/rpc';
import { toEther } from 'thirdweb/utils';
import { arbitrumChain, arbitrumSepoliaChain } from '@/core/config/chains.config';
import { thirdwebClient } from '@/core/config/thirdweb.config';
import { PROOF_RANDOM_ABI, VRF_COORDINATOR_ABI } from './proof-random.abi';
import {
  PROOF_RANDOM_SUPPORTED_CHAIN_IDS,
  getProofRandomAddress,
  getProofRandomDeployBlock,
  getProofRandomMaxLogRange,
  resolveProofRandomChainId,
  type ProofRandomChainId,
} from './proof-random.config';
import type {
  DashboardStats,
  DrawSession,
  DrawSessionDetails,
  PaginatedDrawsResult,
} from './proof-random.types';
import { parseEventNameAndSkin } from './proof-random.utils';

const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
const CACHE_TTL_MS = 180_000;
const LATEST_BLOCK_TTL_MS = 30_000;

export const DRAW_CREATED_EVENT = prepareEvent({
  signature:
    'event DrawCreated(uint256 indexed requestId, address indexed creator, string eventName, uint8 indexed drawType, string[] participants, uint256 param1, uint256 param2)',
});

export const DRAW_FULFILLED_EVENT = prepareEvent({
  signature:
    'event DrawFulfilled(uint256 indexed requestId, address indexed creator, uint256 randomWord, string result, uint256 timestamp)',
});

export const DRAW_REQUESTED_EVENT = prepareEvent({
  signature:
    'event DrawRequested(uint256 indexed requestId, address indexed creator, string eventName, uint8 indexed drawType, uint256 param1, uint256 param2)',
});

interface LatestBlockInfo {
  number: number;
  timestamp: number;
  fetchedAt: number;
}

interface DrawCreatedLogInfo {
  participants: string[];
  txHash: string;
  blockNumber: number;
}

interface DashboardCacheEntry {
  stats: DashboardStats;
  timestamp: number;
}

interface PaginatedCacheEntry {
  draws: DrawSessionDetails[];
  total: number;
  timestamp: number;
}

const allDrawsCache: Record<string, DrawSessionDetails[]> = {};
const hasFullScanCache: Record<string, boolean> = {};
const sessionDetailsCache: Record<string, Record<string, DrawSessionDetails>> = {};
const dashboardStatsCache: Record<string, DashboardCacheEntry> = {};
const paginatedDrawsCache: Record<string, Record<number, PaginatedCacheEntry>> = {};
const latestBlockCache: Record<string, LatestBlockInfo> = {};
const blockTimestampCache: Record<string, Map<number, number>> = {};

function getCacheKey(chainId: number): string {
  return String(chainId);
}

function canUseSessionStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.sessionStorage !== 'undefined';
}

function saveCacheToSessionStorage(chainId: number): void {
  if (!canUseSessionStorage()) return;
  const key = getCacheKey(chainId);
  try {
    window.sessionStorage.setItem(
      `proof_random_history_cache_${key}`,
      JSON.stringify(allDrawsCache[key] ?? []),
    );
    window.sessionStorage.setItem(
      `proof_random_has_full_scan_${key}`,
      JSON.stringify(Boolean(hasFullScanCache[key])),
    );
    window.sessionStorage.setItem(
      `proof_random_session_details_${key}`,
      JSON.stringify(sessionDetailsCache[key] ?? {}),
    );
    if (dashboardStatsCache[key]) {
      window.sessionStorage.setItem(
        `proof_random_dashboard_stats_${key}`,
        JSON.stringify(dashboardStatsCache[key]),
      );
    }
  } catch {
    return;
  }
}

function loadCacheFromSessionStorage(chainId: number): void {
  if (!canUseSessionStorage()) return;
  const key = getCacheKey(chainId);
  try {
    if (!allDrawsCache[key] || allDrawsCache[key].length === 0) {
      const rawHistory = window.sessionStorage.getItem(`proof_random_history_cache_${key}`);
      if (rawHistory) {
        allDrawsCache[key] = JSON.parse(rawHistory) as DrawSessionDetails[];
      }
    }
    if (hasFullScanCache[key] === undefined) {
      const rawFullScan = window.sessionStorage.getItem(`proof_random_has_full_scan_${key}`);
      if (rawFullScan) {
        hasFullScanCache[key] = Boolean(JSON.parse(rawFullScan));
      }
    }
    if (!sessionDetailsCache[key] || Object.keys(sessionDetailsCache[key]).length === 0) {
      const rawDetails = window.sessionStorage.getItem(`proof_random_session_details_${key}`);
      if (rawDetails) {
        sessionDetailsCache[key] = JSON.parse(rawDetails) as Record<string, DrawSessionDetails>;
      }
    }
    if (!dashboardStatsCache[key]) {
      const rawStats = window.sessionStorage.getItem(`proof_random_dashboard_stats_${key}`);
      if (rawStats) {
        dashboardStatsCache[key] = JSON.parse(rawStats) as DashboardCacheEntry;
      }
    }
  } catch {
    return;
  }
}

function ensureChainCache(chainId: number): string {
  const key = getCacheKey(chainId);
  if (!allDrawsCache[key]) allDrawsCache[key] = [];
  if (!sessionDetailsCache[key]) sessionDetailsCache[key] = {};
  if (!paginatedDrawsCache[key]) paginatedDrawsCache[key] = {};
  if (!blockTimestampCache[key]) blockTimestampCache[key] = new Map<number, number>();
  return key;
}

export function getProofRandomChain(chainId: number): Chain {
  const resolved = resolveProofRandomChainId(chainId);
  return resolved === 421614 ? arbitrumSepoliaChain : arbitrumChain;
}

export function getProofRandomContract(chainId: number) {
  const resolved = resolveProofRandomChainId(chainId);
  const address = getProofRandomAddress(resolved);
  if (!address || address === ZERO_ADDRESS) {
    throw new Error(`ProofRandom contract address not configured for chain ${resolved}`);
  }
  return getContract({
    client: thirdwebClient,
    chain: getProofRandomChain(resolved),
    address,
    abi: PROOF_RANDOM_ABI,
  });
}

async function withRpcRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const isRateLimit =
        msg.includes('429') || msg.includes('too many requests') || msg.includes('rate limit');
      if (!isRateLimit || attempt === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function runWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workerCount = Math.max(1, Math.min(limit, items.length));

  const runners = Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++;
      results[currentIndex] = await worker(items[currentIndex]);
    }
  });

  await Promise.all(runners);
  return results;
}

function getChainRpcClient(chainId: number) {
  return getRpcClient({
    client: thirdwebClient,
    chain: getProofRandomChain(chainId),
  });
}

async function getLatestBlockInfo(chainId: number): Promise<{ number: number; timestamp: number }> {
  const key = ensureChainCache(chainId);
  const cached = latestBlockCache[key];
  if (cached && Date.now() - cached.fetchedAt < LATEST_BLOCK_TTL_MS) {
    return { number: cached.number, timestamp: cached.timestamp };
  }

  const rpc = getChainRpcClient(chainId);
  const latest = await withRpcRetry(() => eth_getBlockByNumber(rpc, { blockTag: 'latest' }));
  const info: LatestBlockInfo = {
    number: Number(latest.number),
    timestamp: Number(latest.timestamp),
    fetchedAt: Date.now(),
  };
  latestBlockCache[key] = info;
  blockTimestampCache[key].set(info.number, info.timestamp);
  return { number: info.number, timestamp: info.timestamp };
}

async function getBlockTimestampCached(chainId: number, blockNumber: number): Promise<number> {
  const key = ensureChainCache(chainId);
  const cache = blockTimestampCache[key];
  const hit = cache.get(blockNumber);
  if (hit !== undefined) return hit;

  const rpc = getChainRpcClient(chainId);
  const block = await withRpcRetry(() =>
    eth_getBlockByNumber(rpc, { blockNumber: BigInt(blockNumber) }),
  );
  const ts = Number(block.timestamp);
  cache.set(blockNumber, ts);
  return ts;
}

async function findBlockNearTimestamp(chainId: number, targetTimestamp: number): Promise<number> {
  const latest = await getLatestBlockInfo(chainId);
  if (!targetTimestamp || targetTimestamp <= 0 || targetTimestamp >= latest.timestamp) {
    return latest.number;
  }

  const deployBlock = getProofRandomDeployBlock(chainId);
  let rate = chainId === 42161 || chainId === 421614 ? 0.25 : 2;
  let refBlock = latest.number;
  let refTime = latest.timestamp;

  for (let i = 0; i < 4; i++) {
    const timeDiff = refTime - targetTimestamp;
    const estimatedDiff = Math.round(timeDiff / rate);
    const guess = Math.max(deployBlock, Math.min(latest.number, refBlock - estimatedDiff));

    if (guess === refBlock) {
      return guess;
    }

    const guessTime = await getBlockTimestampCached(chainId, guess);
    if (Math.abs(guessTime - targetTimestamp) <= 1500) {
      return guess;
    }

    const blockDelta = refBlock - guess;
    const timeDelta = refTime - guessTime;
    if (blockDelta !== 0 && timeDelta !== 0) {
      const nextRate = timeDelta / blockDelta;
      if (nextRate > 0) {
        rate = Math.max(0.1, Math.min(15, nextRate));
      }
    }

    refBlock = guess;
    refTime = guessTime;
  }

  return refBlock;
}

async function queryDrawCreatedChunks(
  chainId: number,
  options?: { requestId?: bigint; stopOnFirstMatch?: boolean; maxChunks?: number },
) {
  const contract = getProofRandomContract(chainId);
  const rpc = getChainRpcClient(chainId);
  const latestBlock = Number(await withRpcRetry(() => eth_blockNumber(rpc)));
  const chunkSize = getProofRandomMaxLogRange(chainId);
  const deployBlock = getProofRandomDeployBlock(chainId);
  const maxChunks = options?.maxChunks ?? 20;

  const event =
    options?.requestId !== undefined
      ? prepareEvent({
          signature:
            'event DrawCreated(uint256 indexed requestId, address indexed creator, string eventName, uint8 indexed drawType, string[] participants, uint256 param1, uint256 param2)',
          filters: { requestId: options.requestId },
        })
      : DRAW_CREATED_EVENT;

  let allLogs: Awaited<ReturnType<typeof getContractEvents<typeof PROOF_RANDOM_ABI, [typeof event], true>>> = [];
  let toBlock = latestBlock;

  for (let i = 0; i < maxChunks && toBlock >= deployBlock; i++) {
    const fromBlock = Math.max(deployBlock, toBlock - chunkSize + 1);
    const logs = await withRpcRetry(() =>
      getContractEvents({
        contract,
        events: [event],
        fromBlock: BigInt(fromBlock),
        toBlock: BigInt(toBlock),
        useIndexer: false,
      }),
    );

    if (options?.stopOnFirstMatch && logs.length > 0) {
      return logs;
    }

    if (logs.length > 0) {
      allLogs = [...logs, ...allLogs];
    }

    if (fromBlock <= deployBlock) {
      break;
    }
    toBlock = fromBlock - 1;
  }

  return allLogs;
}

async function findDrawCreatedEventsForSessions(
  chainId: number,
  sessions: ReadonlyArray<Pick<DrawSession, 'requestId' | 'timestamp'>>,
): Promise<Record<string, DrawCreatedLogInfo>> {
  const result: Record<string, DrawCreatedLogInfo> = {};
  if (sessions.length === 0) return result;

  const contract = getProofRandomContract(chainId);
  const latest = await getLatestBlockInfo(chainId);
  const chunkSize = getProofRandomMaxLogRange(chainId);
  const deployBlock = getProofRandomDeployBlock(chainId);
  const targetIds = new Set(sessions.map((s) => s.requestId));

  const sessionsWithTs = sessions.filter((s) => s.timestamp > 0);
  const fallbackIds = new Set(sessions.filter((s) => s.timestamp <= 0).map((s) => s.requestId));

  if (sessionsWithTs.length > 0) {
    const estimated = await runWithConcurrency(sessionsWithTs, 2, async (s) => ({
      requestId: s.requestId,
      block: await findBlockNearTimestamp(chainId, s.timestamp),
    }));

    estimated.sort((a, b) => a.block - b.block);

    const maxClusterSpan = Math.floor(chunkSize * 0.65);
    const clusters: Array<{ minBlock: number; maxBlock: number }> = [];

    for (const item of estimated) {
      const last = clusters[clusters.length - 1];
      if (!last || item.block - last.minBlock > maxClusterSpan) {
        clusters.push({ minBlock: item.block, maxBlock: item.block });
      } else {
        last.maxBlock = Math.max(last.maxBlock, item.block);
      }
    }

    const padding = Math.min(10_000, Math.floor(chunkSize * 0.2));
    const ranges: Array<{ fromBlock: number; toBlock: number }> = [];

    for (const cluster of clusters) {
      let fromBlock = Math.max(deployBlock, cluster.minBlock - padding);
      const clusterEnd = Math.min(latest.number, cluster.maxBlock + padding);

      while (fromBlock <= clusterEnd) {
        const toBlock = Math.min(clusterEnd, fromBlock + chunkSize - 1);
        ranges.push({ fromBlock, toBlock });
        if (toBlock >= clusterEnd) break;
        fromBlock = toBlock + 1;
      }
    }

    await runWithConcurrency(ranges, 2, async (range) => {
      try {
        const logs = await withRpcRetry(() =>
          getContractEvents({
            contract,
            events: [DRAW_CREATED_EVENT],
            fromBlock: BigInt(range.fromBlock),
            toBlock: BigInt(range.toBlock),
            useIndexer: false,
          }),
        );
        for (const ev of logs) {
          const reqId = ev.args.requestId.toString();
          if (targetIds.has(reqId) && !result[reqId]) {
            result[reqId] = {
              participants: [...ev.args.participants],
              txHash: ev.transactionHash,
              blockNumber: Number(ev.blockNumber),
            };
          }
        }
      } catch (err) {
        console.warn(
          `[ProofRandom] Failed scanning cluster ${range.fromBlock}-${range.toBlock}:`,
          err,
        );
      }
    });

    for (const s of sessionsWithTs) {
      if (!result[s.requestId]) {
        fallbackIds.add(s.requestId);
      }
    }
  }

  if (fallbackIds.size > 0) {
    await runWithConcurrency(Array.from(fallbackIds), 2, async (reqId) => {
      try {
        const logs = await queryDrawCreatedChunks(chainId, {
          requestId: BigInt(reqId),
          stopOnFirstMatch: true,
          maxChunks: 3,
        });
        if (logs.length > 0) {
          const ev = logs[0];
          result[reqId] = {
            participants: [...ev.args.participants],
            txHash: ev.transactionHash,
            blockNumber: Number(ev.blockNumber),
          };
        }
      } catch (err) {
        console.warn(`[ProofRandom] Fallback DrawCreated lookup failed for ${reqId}:`, err);
      }
    });
  }

  return result;
}

export async function getDrawSession(
  chainId: number,
  requestId: string,
): Promise<DrawSession | null> {
  if (!requestId || !/^\d+$/.test(requestId.trim())) {
    return null;
  }

  try {
    const contract = getProofRandomContract(chainId);
    const session = await withRpcRetry(() =>
      readContract({
        contract,
        method: 'sessions',
        params: [BigInt(requestId.trim())],
      }),
    );

    const creator = session[1];
    if (!creator || creator.toLowerCase() === ZERO_ADDRESS) {
      return null;
    }

    const parsed = parseEventNameAndSkin(session[7]);
    return {
      requestId: session[0].toString(),
      creator,
      drawType: Number(session[2]),
      param1: Number(session[3]),
      param2: Number(session[4]),
      randomWord: session[5].toString(),
      timestamp: Number(session[6]),
      eventName: parsed.eventName,
      skin: parsed.skin,
      result: session[8],
      fulfilled: session[9],
    };
  } catch (err) {
    console.error('[ProofRandom] getDrawSession failed:', err);
    return null;
  }
}

export async function getAllDrawSessionsFromEvents(
  chainId: number,
  forceRefresh = false,
): Promise<DrawSessionDetails[]> {
  const resolved = resolveProofRandomChainId(chainId);
  const key = ensureChainCache(resolved);

  try {
    if (allDrawsCache[key].length === 0 && !hasFullScanCache[key]) {
      loadCacheFromSessionStorage(resolved);
    }

    if (hasFullScanCache[key] && !forceRefresh && allDrawsCache[key].length > 0) {
      return allDrawsCache[key];
    }

    const contract = getProofRandomContract(resolved);
    const allIdsBig = await withRpcRetry(() =>
      readContract({
        contract,
        method: 'getRequestIds',
        params: [],
      }),
    );

    const orderedIds = [...allIdsBig].reverse().map((id) => id.toString());
    if (orderedIds.length === 0) {
      allDrawsCache[key] = [];
      hasFullScanCache[key] = true;
      saveCacheToSessionStorage(resolved);
      return [];
    }

    const draws = await runWithConcurrency(orderedIds, 6, async (reqId) => {
      const cached = sessionDetailsCache[key][reqId];
      if (cached && cached.fulfilled && !forceRefresh) {
        return cached;
      }

      const session = await getDrawSession(resolved, reqId);
      if (!session) return null;

      const merged: DrawSessionDetails = {
        ...session,
        participants: cached?.participants ?? [],
        txHash: cached?.txHash ?? '',
        blockNumber: cached?.blockNumber ?? 0,
        chainId: resolved,
      };
      sessionDetailsCache[key][reqId] = merged;
      return merged;
    });

    const validDraws = draws.filter((d): d is DrawSessionDetails => d !== null);
    allDrawsCache[key] = validDraws;
    hasFullScanCache[key] = true;
    saveCacheToSessionStorage(resolved);
    return validDraws;
  } catch (err) {
    console.error('[ProofRandom] getAllDrawSessionsFromEvents failed:', err);
    return allDrawsCache[key] ?? [];
  }
}

export async function getDrawSessionDetails(
  chainId: number,
  requestId: string,
  forceRefresh = false,
): Promise<DrawSessionDetails | null> {
  const resolved = resolveProofRandomChainId(chainId);
  const key = ensureChainCache(resolved);

  try {
    if (Object.keys(sessionDetailsCache[key]).length === 0) {
      loadCacheFromSessionStorage(resolved);
    }

    const cached = sessionDetailsCache[key][requestId];
    if (cached && cached.fulfilled && cached.blockNumber > 0 && cached.txHash && !forceRefresh) {
      return cached;
    }

    const sessionData = await getDrawSession(resolved, requestId);
    if (!sessionData) return null;

    let participants: string[] = [];
    let txHash = '';
    let blockNumber = 0;

    try {
      const eventMap = await findDrawCreatedEventsForSessions(resolved, [sessionData]);
      const ev = eventMap[requestId];
      if (ev) {
        participants = ev.participants;
        txHash = ev.txHash;
        blockNumber = ev.blockNumber;
      }
    } catch (err) {
      console.warn('[ProofRandom] Unable to fetch DrawCreated event for session:', err);
    }

    const detailedData: DrawSessionDetails = {
      ...sessionData,
      participants,
      txHash,
      blockNumber,
      chainId: resolved,
    };

    sessionDetailsCache[key][requestId] = detailedData;

    const existingIdx = allDrawsCache[key].findIndex((d) => d.requestId === requestId);
    if (existingIdx !== -1) {
      allDrawsCache[key][existingIdx] = {
        ...allDrawsCache[key][existingIdx],
        fulfilled: detailedData.fulfilled,
        randomWord: detailedData.randomWord,
        result: detailedData.result,
        timestamp: detailedData.timestamp,
      };
    }

    saveCacheToSessionStorage(resolved);
    return detailedData;
  } catch (err) {
    console.error('[ProofRandom] getDrawSessionDetails failed:', err);
    return sessionDetailsCache[key][requestId] ?? null;
  }
}

export async function getDrawSessionsPaginated(
  chainId: number,
  page: number,
  limit: number,
  forceRefresh = false,
): Promise<PaginatedDrawsResult> {
  const resolved = resolveProofRandomChainId(chainId);
  const key = ensureChainCache(resolved);

  try {
    const cache = paginatedDrawsCache[key][page];
    const isCacheValid =
      cache &&
      !forceRefresh &&
      Date.now() - cache.timestamp < CACHE_TTL_MS &&
      cache.draws.every((d) => !d.fulfilled || (d.blockNumber > 0 && Boolean(d.txHash)));

    if (isCacheValid) {
      return { draws: cache.draws, total: cache.total };
    }

    if (Object.keys(sessionDetailsCache[key]).length === 0) {
      loadCacheFromSessionStorage(resolved);
    }

    const contract = getProofRandomContract(resolved);
    const totalBig = await withRpcRetry(() =>
      readContract({
        contract,
        method: 'getSessionsCount',
        params: [],
      }),
    );
    const total = Number(totalBig);

    if (total === 0) {
      return { draws: [], total: 0 };
    }

    const startIndex = total - 1 - (page - 1) * limit;
    const endIndex = Math.max(0, startIndex - limit + 1);
    const indices: number[] = [];
    for (let i = startIndex; i >= endIndex; i--) {
      indices.push(i);
    }

    const requestIdsBig = await runWithConcurrency(indices, 5, (idx) =>
      withRpcRetry(() =>
        readContract({
          contract,
          method: 'requestIds',
          params: [BigInt(idx)],
        }),
      ),
    );
    const requestIds = requestIdsBig.map((id) => id.toString());

    const detailById: Record<string, DrawSessionDetails> = {};
    const missingIds: string[] = [];

    for (const reqId of requestIds) {
      const cachedDetail = sessionDetailsCache[key][reqId];
      if (
        cachedDetail &&
        cachedDetail.fulfilled &&
        cachedDetail.blockNumber > 0 &&
        cachedDetail.txHash &&
        !forceRefresh
      ) {
        detailById[reqId] = cachedDetail;
      } else {
        missingIds.push(reqId);
      }
    }

    if (missingIds.length > 0) {
      const fetched = await runWithConcurrency(missingIds, 4, (id) => getDrawSession(resolved, id));
      const fetchedSessions = fetched.filter((s): s is DrawSession => s !== null);
      const eventMap = await findDrawCreatedEventsForSessions(resolved, fetchedSessions);

      for (const sessionData of fetchedSessions) {
        const ev = eventMap[sessionData.requestId];
        const detailedData: DrawSessionDetails = {
          ...sessionData,
          participants: ev ? ev.participants : [],
          txHash: ev ? ev.txHash : '',
          blockNumber: ev ? ev.blockNumber : 0,
          chainId: resolved,
        };
        detailById[sessionData.requestId] = detailedData;
        sessionDetailsCache[key][sessionData.requestId] = detailedData;
      }
    }

    const draws: DrawSessionDetails[] = [];
    for (const reqId of requestIds) {
      if (detailById[reqId]) {
        draws.push(detailById[reqId]);
      }
    }

    paginatedDrawsCache[key][page] = {
      draws,
      total,
      timestamp: Date.now(),
    };
    saveCacheToSessionStorage(resolved);
    return { draws, total };
  } catch (err) {
    console.error('[ProofRandom] getDrawSessionsPaginated failed:', err);
    return { draws: [], total: 0 };
  }
}

export async function getLinkSubscriptionBalance(
  chainId: number,
): Promise<{ balance: string; subscriptionId: string } | null> {
  const resolved = resolveProofRandomChainId(chainId);

  try {
    const contract = getProofRandomContract(resolved);
    const [subId, coordinatorAddress] = await Promise.all([
      withRpcRetry(() =>
        readContract({
          contract,
          method: 's_subscriptionId',
          params: [],
        }),
      ),
      withRpcRetry(() =>
        readContract({
          contract,
          method: 's_vrfCoordinator',
          params: [],
        }),
      ),
    ]);

    if (!subId || subId === 0n) return null;
    if (!coordinatorAddress || coordinatorAddress.toLowerCase() === ZERO_ADDRESS) return null;

    const coordinator = getContract({
      client: thirdwebClient,
      chain: getProofRandomChain(resolved),
      address: coordinatorAddress,
      abi: VRF_COORDINATOR_ABI,
    });

    const subInfo = await withRpcRetry(() =>
      readContract({
        contract: coordinator,
        method: 'getSubscription',
        params: [subId],
      }),
    );

    const balanceLink = Number.parseFloat(toEther(subInfo[0])).toFixed(4);
    return {
      balance: balanceLink,
      subscriptionId: subId.toString(),
    };
  } catch (err) {
    console.error('[ProofRandom] getLinkSubscriptionBalance failed:', err);
    return null;
  }
}

export async function getDashboardStats(
  chainId: number,
  forceRefresh = false,
): Promise<DashboardStats | null> {
  const resolved = resolveProofRandomChainId(chainId);
  const key = ensureChainCache(resolved);

  try {
    if (!dashboardStatsCache[key]) {
      loadCacheFromSessionStorage(resolved);
    }

    const cache = dashboardStatsCache[key];
    if (cache && !forceRefresh && Date.now() - cache.timestamp < CACHE_TTL_MS) {
      return cache.stats;
    }

    const [draws, linkInfo] = await Promise.all([
      getAllDrawSessionsFromEvents(resolved, forceRefresh),
      getLinkSubscriptionBalance(resolved),
    ]);

    const totalSessions = draws.length;
    const totalDraws = draws.filter((d) => d.fulfilled).length;
    const recentDraws = draws.slice(0, 5);

    const stats: DashboardStats = {
      totalSessions,
      totalDraws,
      linkBalance: linkInfo ? linkInfo.balance : 'N/A',
      subscriptionId: linkInfo ? linkInfo.subscriptionId : '',
      recentDraws,
    };

    dashboardStatsCache[key] = {
      stats,
      timestamp: Date.now(),
    };
    saveCacheToSessionStorage(resolved);
    return stats;
  } catch (err) {
    console.error('[ProofRandom] getDashboardStats failed:', err);
    return dashboardStatsCache[key]?.stats ?? null;
  }
}

export async function detectChainForQuery(query: string): Promise<ProofRandomChainId | null> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return null;

  const isTxHash = /^0x[0-9a-fA-F]{64}$/.test(cleanQuery);

  for (const chainId of PROOF_RANDOM_SUPPORTED_CHAIN_IDS) {
    try {
      if (isTxHash) {
        const rpc = getChainRpcClient(chainId);
        const tx = await eth_getTransactionByHash(rpc, {
          hash: cleanQuery as `0x${string}`,
        });
        if (tx) return chainId;
      } else if (/^\d+$/.test(cleanQuery)) {
        const session = await getDrawSession(chainId, cleanQuery);
        if (session) return chainId;
      }
    } catch {
      continue;
    }
  }

  return null;
}

export function extractRequestIdFromReceiptLogs(logs: readonly unknown[]): string | null {
  try {
    const typedLogs = logs as Parameters<typeof parseEventLogs>[0]['logs'];
    const parsedRequested = parseEventLogs({
      logs: typedLogs,
      events: [DRAW_REQUESTED_EVENT],
      strict: false,
    });
    if (parsedRequested.length > 0 && parsedRequested[0].args?.requestId !== undefined) {
      return parsedRequested[0].args.requestId.toString();
    }

    const parsedCreated = parseEventLogs({
      logs: typedLogs,
      events: [DRAW_CREATED_EVENT],
      strict: false,
    });
    if (parsedCreated.length > 0 && parsedCreated[0].args?.requestId !== undefined) {
      return parsedCreated[0].args.requestId.toString();
    }
  } catch {
    return null;
  }

  return null;
}

export async function resolveRequestIdFromTxHash(
  chainId: number,
  txHash: string,
): Promise<string | null> {
  if (!/^0x[0-9a-fA-F]{64}$/.test(txHash.trim())) {
    return null;
  }

  try {
    const rpc = getChainRpcClient(chainId);
    const receipt = await eth_getTransactionReceipt(rpc, {
      hash: txHash.trim() as `0x${string}`,
    });
    return extractRequestIdFromReceiptLogs(receipt.logs);
  } catch (err) {
    console.error('[ProofRandom] resolveRequestIdFromTxHash failed:', err);
    return null;
  }
}

export function getCachedHistoryDraws(chainId: number): DrawSessionDetails[] {
  const key = ensureChainCache(resolveProofRandomChainId(chainId));
  return allDrawsCache[key] ?? [];
}

export function hasFullHistoryScan(chainId: number): boolean {
  const key = ensureChainCache(resolveProofRandomChainId(chainId));
  return Boolean(hasFullScanCache[key]);
}

export function hasPaginatedDrawsCache(chainId: number, page: number): boolean {
  const key = ensureChainCache(resolveProofRandomChainId(chainId));
  const cache = paginatedDrawsCache[key][page];
  return Boolean(cache && Date.now() - cache.timestamp < CACHE_TTL_MS && cache.draws.length > 0);
}

export function clearDashboardStatsCache(chainId?: number): void {
  if (chainId !== undefined) {
    const key = getCacheKey(chainId);
    delete dashboardStatsCache[key];
    if (canUseSessionStorage()) {
      window.sessionStorage.removeItem(`proof_random_dashboard_stats_${key}`);
    }
    return;
  }

  for (const key of Object.keys(dashboardStatsCache)) {
    delete dashboardStatsCache[key];
  }
  if (canUseSessionStorage()) {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const storageKey = window.sessionStorage.key(i);
      if (storageKey && storageKey.startsWith('proof_random_dashboard_stats_')) {
        window.sessionStorage.removeItem(storageKey);
      }
    }
  }
}

export function clearHistoryCache(chainId?: number): void {
  if (chainId !== undefined) {
    const key = getCacheKey(chainId);
    allDrawsCache[key] = [];
    hasFullScanCache[key] = false;
    paginatedDrawsCache[key] = {};
    sessionDetailsCache[key] = {};
    if (canUseSessionStorage()) {
      window.sessionStorage.removeItem(`proof_random_history_cache_${key}`);
      window.sessionStorage.removeItem(`proof_random_has_full_scan_${key}`);
      window.sessionStorage.removeItem(`proof_random_session_details_${key}`);
    }
    return;
  }

  for (const key of Object.keys(allDrawsCache)) delete allDrawsCache[key];
  for (const key of Object.keys(hasFullScanCache)) delete hasFullScanCache[key];
  for (const key of Object.keys(paginatedDrawsCache)) delete paginatedDrawsCache[key];
  for (const key of Object.keys(sessionDetailsCache)) delete sessionDetailsCache[key];

  if (canUseSessionStorage()) {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const storageKey = window.sessionStorage.key(i);
      if (
        storageKey &&
        (storageKey.startsWith('proof_random_history_cache_') ||
          storageKey.startsWith('proof_random_has_full_scan_') ||
          storageKey.startsWith('proof_random_session_details_'))
      ) {
        window.sessionStorage.removeItem(storageKey);
      }
    }
  }
}
