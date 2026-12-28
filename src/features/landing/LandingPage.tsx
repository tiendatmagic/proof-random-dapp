import { useEffect, useState } from 'react';
import { ENABLE_TESTNET, getChainLabel } from '@/core/config/chains.config';
import {
  getDashboardStats,
  isProofRandomSupportedChain,
  type DashboardStats,
} from '@/core/contracts';
import { useProofRandom } from '@/core/hooks/useProofRandom';
import { FaqSection } from './components/FaqSection';
import { GuaranteeSection } from './components/GuaranteeSection';
import { HeroSection } from './components/HeroSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { InteractiveDrawSection } from './components/InteractiveDrawSection';
import { LandingFooter } from './components/LandingFooter';
import { LandingHeader } from './components/LandingHeader';
import { ModesOverviewSection } from './components/ModesOverviewSection';
import { QuickVerifyCtaSection } from './components/QuickVerifyCtaSection';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export function LandingPage({ onNavigate }: LandingPageProps) {
  const { activeChainId, isWalletConnecting } = useProofRandom();
  const targetChainId = isProofRandomSupportedChain(activeChainId)
    ? activeChainId
    : ENABLE_TESTNET
      ? 421614
      : 42161;

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isWalletConnecting) return;
    let cancelled = false;
    setLoading(true);
    void getDashboardStats(targetChainId)
      .then((res) => {
        if (!cancelled) setStats(res);
      })
      .catch((err) => {
        console.error('[LandingPage] Failed to load stats:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [targetChainId, isWalletConnecting]);

  const chainLabel = getChainLabel(targetChainId);
  const recentDraws = stats?.recentDraws ?? [];
  const latestDraw = recentDraws[0] ?? null;

  return (
    <div className="min-h-screen w-full max-w-full bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <LandingHeader onNavigate={onNavigate} />

      <main className="overflow-x-clip">
        <HeroSection
          stats={stats}
          latestDraw={latestDraw}
          chainLabel={chainLabel}
          onNavigate={onNavigate}
        />
        <InteractiveDrawSection
          recentDraws={recentDraws}
          chainId={targetChainId}
          loading={loading}
          onNavigate={onNavigate}
        />
        <HowItWorksSection />
        <ModesOverviewSection />
        <GuaranteeSection onNavigate={onNavigate} />
        <FaqSection />
        <QuickVerifyCtaSection onNavigate={onNavigate} />
      </main>

      <LandingFooter onNavigate={onNavigate} />
    </div>
  );
}
