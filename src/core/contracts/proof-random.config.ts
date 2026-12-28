export const PROOF_RANDOM_SUPPORTED_CHAIN_IDS = [42161, 421614] as const;

export type ProofRandomChainId = (typeof PROOF_RANDOM_SUPPORTED_CHAIN_IDS)[number];

export const PROOF_RANDOM_DEFAULT_CHAIN_ID: ProofRandomChainId = 42161;

const DEFAULT_ARBITRUM_ADDRESS = '0x2491D0ed80EaF42308608F003ceC925929939a94' as const;
const DEFAULT_ARBITRUM_SEPOLIA_ADDRESS = '0x509bbbbb45409d6e71cab8c919d921efe3a0a96b' as const;

function resolveContractAddress(envValue: string | undefined, fallback: `0x${string}`): `0x${string}` {
  const trimmed = envValue?.trim();
  if (trimmed && /^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
    return trimmed as `0x${string}`;
  }
  return fallback;
}

export const PROOF_RANDOM_CONTRACTS: Record<number, `0x${string}`> = {
  42161: resolveContractAddress(
    import.meta.env.VITE_PROOF_RANDOM_ARBITRUM_ADDRESS,
    DEFAULT_ARBITRUM_ADDRESS,
  ),
  421614: resolveContractAddress(
    import.meta.env.VITE_PROOF_RANDOM_ARBITRUM_SEPOLIA_ADDRESS,
    DEFAULT_ARBITRUM_SEPOLIA_ADDRESS,
  ),
};

export const PROOF_RANDOM_DEPLOY_BLOCKS: Record<number, number> = {
  42161: 535477457,
  421614: 0,
};

export const PROOF_RANDOM_MAX_LOG_BLOCK_RANGE: Record<number, number> = {
  42161: 9000000,
  421614: 45000,
};

export function getProofRandomAddress(chainId?: number): `0x${string}` | undefined {
  if (!chainId) return undefined;
  return PROOF_RANDOM_CONTRACTS[chainId];
}

export function isProofRandomSupportedChain(chainId?: number): chainId is ProofRandomChainId {
  if (!chainId) return false;
  return (PROOF_RANDOM_SUPPORTED_CHAIN_IDS as readonly number[]).includes(chainId);
}

export function getProofRandomDeployBlock(chainId: number): number {
  return PROOF_RANDOM_DEPLOY_BLOCKS[chainId] ?? 0;
}

export function getProofRandomMaxLogRange(chainId: number): number {
  return PROOF_RANDOM_MAX_LOG_BLOCK_RANGE[chainId] ?? 45000;
}

export function resolveProofRandomChainId(chainId?: number): ProofRandomChainId {
  if (isProofRandomSupportedChain(chainId)) {
    return chainId;
  }
  return PROOF_RANDOM_DEFAULT_CHAIN_ID;
}
