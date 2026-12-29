import { createThirdwebClient } from 'thirdweb';
import { createWallet, inAppWallet, type Wallet } from 'thirdweb/wallets';
import { arbitrumSepoliaChain } from '@/core/config/chains.config';

const rawClientId = (import.meta.env.VITE_THIRDWEB_CLIENT_ID as string | undefined)?.trim() ?? '';

export const isThirdwebConfigured =
  rawClientId.length > 0 && rawClientId !== 'your_thirdweb_client_id_here';

export const thirdwebClient = createThirdwebClient({
  clientId: isThirdwebConfigured ? rawClientId : '00000000000000000000000000000000',
  config: {
    rpc: {
      fetch: {

        requestTimeoutMs: 15_000,
      },
    },
  },
});

export const GAS_SPONSORED_TESTNET_CHAIN_ID = arbitrumSepoliaChain.id;

export function isGasSponsoredChain(chainId?: number): boolean {
  return chainId === GAS_SPONSORED_TESTNET_CHAIN_ID;
}

const IN_APP_AUTH_OPTIONS = ['google', 'github', 'facebook', 'telegram'] as const;

export function createInAppGoogleWallet(chainId?: number): Wallet<'inApp'> {
  if (isGasSponsoredChain(chainId)) {
    return inAppWallet({
      auth: {
        options: [...IN_APP_AUTH_OPTIONS],
        mode: 'redirect',
      },
      executionMode: {
        mode: 'EIP4337',
        smartAccount: {
          chain: arbitrumSepoliaChain,
          sponsorGas: true,
        },
      },
    });
  }

  return inAppWallet({
    auth: {
      options: [...IN_APP_AUTH_OPTIONS],
      mode: 'redirect',
    },
  });
}

export function isInAppWalletGasSponsored(wallet?: Wallet): boolean {
  if (!wallet || wallet.id !== 'inApp') return false;
  const config = (wallet as Wallet<'inApp'>).getConfig();
  if (config?.executionMode?.mode !== 'EIP4337') return false;
  const smartAccount = config.executionMode.smartAccount;
  return Boolean(smartAccount && 'sponsorGas' in smartAccount && smartAccount.sponsorGas);
}

const EXTERNAL_WALLETS: Wallet[] = [
  createWallet('io.metamask'),
  createWallet('com.trustwallet.app'),
  createWallet('com.binance.wallet'),
  createWallet('com.bitget.web3'),
  createWallet('com.okex.wallet'),
];

const DEFAULT_SUPPORTED_WALLETS: Wallet[] = [
  ...EXTERNAL_WALLETS,
  createInAppGoogleWallet(),
];

const TESTNET_SPONSORED_WALLETS: Wallet[] = [
  ...EXTERNAL_WALLETS,
  createInAppGoogleWallet(GAS_SPONSORED_TESTNET_CHAIN_ID),
];

export const supportedWallets: Wallet[] = DEFAULT_SUPPORTED_WALLETS;

export function getSupportedWallets(chainId?: number): Wallet[] {
  return isGasSponsoredChain(chainId)
    ? TESTNET_SPONSORED_WALLETS
    : DEFAULT_SUPPORTED_WALLETS;
}
