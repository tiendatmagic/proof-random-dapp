import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ENABLE_TESTNET } from '@/core/config/chains.config';
import { isThirdwebConfigured } from '@/core/config/thirdweb.config';
import { useI18n } from '@/core/contexts/i18n.context';
import { useProofRandom } from '@/core/hooks/useProofRandom';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { Alert, Button, SkeletonLoader } from '@/shared/components';
import { Header } from '@/shared/layout/Header';
import { RouteErrorBoundary } from '@/shared/layout/RouteErrorBoundary';
import { Sidebar } from '@/shared/layout/Sidebar';

const LandingPage = lazy(() =>
  import('@/features/landing/LandingPage').then((m) => ({
    default: m.LandingPage,
  })),
);

const HistoryPage = lazy(() =>
  import('@/features/history/HistoryPage').then((m) => ({
    default: m.HistoryPage,
  })),
);

const DetailPage = lazy(() =>
  import('@/features/detail/DetailPage').then((m) => ({
    default: m.DetailPage,
  })),
);

const VerifyPage = lazy(() =>
  import('@/features/verify/VerifyPage').then((m) => ({
    default: m.VerifyPage,
  })),
);

interface RouteLocation {
  pathname: string;
  search: string;
}

function normalizePathname(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

function readLocation(): RouteLocation {
  return {
    pathname: normalizePathname(window.location.pathname),
    search: window.location.search,
  };
}

export function App() {
  const [location, setLocation] = useState<RouteLocation>(readLocation);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lastGKeyTimeRef = useRef<number>(0);
  const { t } = useI18n();
  const { isWrongProofRandomChain, switchToProofRandomChain } = useProofRandom();

  const navigate = useCallback((nextPath: string) => {
    const [rawPathname, rawSearch = ''] = nextPath.split('?');
    const cleanPathname = normalizePathname(rawPathname);
    const cleanSearch = rawSearch ? `?${rawSearch}` : '';
    const fullNext = `${cleanPathname}${cleanSearch}`;
    const fullCurrent = `${window.location.pathname}${window.location.search}`;
    if (fullCurrent !== fullNext) {
      window.history.pushState({ path: fullNext }, '', fullNext);
    }
    setLocation({ pathname: cleanPathname, search: cleanSearch });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    function handlePopState() {
      setLocation(readLocation());
      setMobileMenuOpen(false);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleChordKeydown(event: KeyboardEvent) {
      if (typeof event.key !== 'string') return;
      if (event.defaultPrevented || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.body.style.overflow === 'hidden') return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      const now = Date.now();

      if (key === 'g') {
        lastGKeyTimeRef.current = now;
        return;
      }

      if (now - lastGKeyTimeRef.current <= 1000) {
        if (key === 'h') {
          event.preventDefault();
          lastGKeyTimeRef.current = 0;
          navigate('/app');
        } else if (key === 'l') {
          event.preventDefault();
          lastGKeyTimeRef.current = 0;
          navigate('/history');
        } else if (key === 'v') {
          event.preventDefault();
          lastGKeyTimeRef.current = 0;
          navigate('/verify');
        } else {
          lastGKeyTimeRef.current = 0;
        }
      }
    }

    window.addEventListener('keydown', handleChordKeydown);
    return () => window.removeEventListener('keydown', handleChordKeydown);
  }, [navigate]);

  const currentPath = location.pathname;
  const isLandingRoute = currentPath === '/';
  const detailId = currentPath.startsWith('/detail/')
    ? decodeURIComponent(currentPath.slice('/detail/'.length).split('/')[0] ?? '')
    : null;

  if (isLandingRoute) {
    return (
      <RouteErrorBoundary
        resetKey={currentPath}
        title={t('route_error.title')}
        description={t('route_error.description')}
        retryLabel={t('route_error.retry')}
        reloadLabel={t('route_error.reload')}
      >
        <Suspense
          fallback={
            <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950">
              <div className="app-container py-16">
                <SkeletonLoader type="dashboard" />
              </div>
            </div>
          }
        >
          <LandingPage onNavigate={navigate} />
        </Suspense>
      </RouteErrorBoundary>
    );
  }

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip">
      <Sidebar
        currentPath={currentPath}
        onNavigate={navigate}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Header onNavigate={navigate} onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="app-container flex-1 space-y-6 py-6 md:py-10">
          {!isThirdwebConfigured && (
            <Alert type="warning" variant="accent" title={t('env_warning.title')}>
              <p className="text-xs leading-relaxed opacity-90">
                {t('env_warning.description', { link: t('env_warning.dashboard_link') })}{' '}
                <a
                  href="https://thirdweb.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline"
                >
                  {t('env_warning.dashboard_link')}
                </a>
              </p>
            </Alert>
          )}

          {isWrongProofRandomChain && (
            <Alert
              type="warning"
              variant="accent"
              title={t('proof_random.wrong_chain.title')}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed opacity-90">
                  {t('proof_random.wrong_chain.description')}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => void switchToProofRandomChain(42161)}
                  >
                    {t('proof_random.wrong_chain.switch_arbitrum')}
                  </Button>
                  {ENABLE_TESTNET && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void switchToProofRandomChain(421614)}
                    >
                      {t('proof_random.wrong_chain.switch_sepolia')}
                    </Button>
                  )}
                </div>
              </div>
            </Alert>
          )}

          {currentPath === '/history' || currentPath.startsWith('/history/') ? (
            <RouteErrorBoundary
              resetKey={currentPath}
              title={t('route_error.title')}
              description={t('route_error.description')}
              retryLabel={t('route_error.retry')}
              reloadLabel={t('route_error.reload')}
            >
              <Suspense fallback={<SkeletonLoader type="table" />}>
                <HistoryPage search={location.search} onNavigate={navigate} />
              </Suspense>
            </RouteErrorBoundary>
          ) : currentPath === '/verify' || currentPath.startsWith('/verify/') ? (
            <RouteErrorBoundary
              resetKey={currentPath}
              title={t('route_error.title')}
              description={t('route_error.description')}
              retryLabel={t('route_error.retry')}
              reloadLabel={t('route_error.reload')}
            >
              <Suspense fallback={<SkeletonLoader type="dashboard" />}>
                <VerifyPage search={location.search} onNavigate={navigate} />
              </Suspense>
            </RouteErrorBoundary>
          ) : detailId ? (
            <RouteErrorBoundary
              resetKey={currentPath}
              title={t('route_error.title')}
              description={t('route_error.description')}
              retryLabel={t('route_error.retry')}
              reloadLabel={t('route_error.reload')}
            >
              <Suspense fallback={<SkeletonLoader type="dashboard" />}>
                <DetailPage
                  requestId={detailId}
                  search={location.search}
                  onNavigate={navigate}
                />
              </Suspense>
            </RouteErrorBoundary>
          ) : (
            <DashboardPage onNavigate={navigate} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
