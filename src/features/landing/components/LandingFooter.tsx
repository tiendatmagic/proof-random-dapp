import { ArrowUpRight } from 'lucide-react';
import { APP_CONFIG } from '@/core/config/app.config';
import { PROOF_RANDOM_CONTRACTS, shortHash } from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { CopyToClipboard, Divider } from '@/shared/components';

interface LandingFooterProps {
  onNavigate: (path: string) => void;
}

export function LandingFooter({ onNavigate }: LandingFooterProps) {
  const { t } = useI18n();
  const mainnetAddress = PROOF_RANDOM_CONTRACTS[42161];
  const sepoliaAddress = PROOF_RANDOM_CONTRACTS[421614];

  return (
    <footer className="border-t border-slate-200/60 bg-white/60 dark:border-slate-800/60 dark:bg-slate-950/80">
      <div className="app-container py-14 sm:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex cursor-pointer items-center gap-2.5 select-none"
            >
              <img
                src={APP_CONFIG.logoPath}
                alt={`${APP_CONFIG.name} logo`}
                className="h-9 w-9 shrink-0 rounded-xl object-contain"
              />
              <span className="text-lg font-black tracking-tight">
                <span className="text-primary">Proof</span>
                <span className="text-secondary">Random</span>
              </span>
            </button>
            <p className="max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {t('landing.footer.desc')}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-mono text-xs font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
              {t('landing.footer.col_navigate')}
            </h3>
            <ul className="space-y-2.5 text-sm font-semibold">
              <li>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="cursor-pointer text-slate-600 select-none hover:text-primary dark:text-slate-300 dark:hover:text-primary"
                >
                  {t('landing.footer.link_landing')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/app')}
                  className="cursor-pointer text-slate-600 select-none hover:text-primary dark:text-slate-300 dark:hover:text-primary"
                >
                  {t('landing.footer.link_dashboard')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/history')}
                  className="cursor-pointer text-slate-600 select-none hover:text-primary dark:text-slate-300 dark:hover:text-primary"
                >
                  {t('landing.footer.link_history')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/verify')}
                  className="cursor-pointer text-slate-600 select-none hover:text-primary dark:text-slate-300 dark:hover:text-primary"
                >
                  {t('landing.footer.link_verify')}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-mono text-xs font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
              {t('landing.footer.col_verify')}
            </h3>
            <div className="space-y-2">
              {mainnetAddress && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2 dark:border-slate-800/80 dark:bg-slate-900/60">
                  <span className="min-w-0 truncate font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    ARB ONE — {shortHash(mainnetAddress, 6, 4)}
                  </span>
                  <CopyToClipboard text={mainnetAddress} size="sm" />
                </div>
              )}
              {sepoliaAddress && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/80 px-3 py-2 dark:border-slate-800/80 dark:bg-slate-900/60">
                  <span className="min-w-0 truncate font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    SEPOLIA — {shortHash(sepoliaAddress, 6, 4)}
                  </span>
                  <CopyToClipboard text={sepoliaAddress} size="sm" />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1.5 pt-1 text-xs font-semibold">
              {mainnetAddress && (
                <a
                  href={`https://arbiscan.io/address/${mainnetAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-primary dark:text-slate-400 dark:hover:text-primary"
                >
                  {t('landing.footer.link_arbiscan_one')}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {sepoliaAddress && (
                <a
                  href={`https://sepolia.arbiscan.io/address/${sepoliaAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-primary dark:text-slate-400 dark:hover:text-primary"
                >
                  {t('landing.footer.link_arbiscan_sepolia')}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-mono text-xs font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
              {t('landing.footer.col_connect')}
            </h3>
            <p className="font-mono text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {t('landing.footer.infra')}
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-sm font-semibold">
              <a
                href="https://docs.chain.link/vrf"
                target="_blank"
                rel="noreferrer"
                className="text-slate-600 hover:text-primary dark:text-slate-300 dark:hover:text-primary"
              >
                Chainlink VRF
              </a>
              <a
                href="https://arbitrum.io"
                target="_blank"
                rel="noreferrer"
                className="text-slate-600 hover:text-primary dark:text-slate-300 dark:hover:text-primary"
              >
                Arbitrum
              </a>
              <a
                href="https://thirdweb.com"
                target="_blank"
                rel="noreferrer"
                className="text-slate-600 hover:text-primary dark:text-slate-300 dark:hover:text-primary"
              >
                thirdweb
              </a>
            </div>
          </div>
        </div>

        <Divider className="my-8" />

        <div className="flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:text-slate-500">
          <p className="max-w-3xl leading-relaxed">{t('landing.footer.disclaimer')}</p>
          <span className="shrink-0 font-mono text-[11px] font-semibold uppercase">
            © {new Date().getFullYear()} ProofRandom
          </span>
        </div>
      </div>
    </footer>
  );
}
