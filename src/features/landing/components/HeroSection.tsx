import { ArrowRight, CheckCircle2, Code2, ShieldCheck } from 'lucide-react';
import {
  getDrawTypeName,
  shortHash,
  type DashboardStats,
  type DrawSession,
} from '@/core/contracts';
import { useI18n } from '@/core/contexts/i18n.context';
import { useTheme } from '@/core/contexts/theme.context';
import {
  AmbientShaderCanvas,
  Badge,
  Button,
  Card,
  CountUpNumber,
  KeyValueList,
  ScrollReveal,
} from '@/shared/components';

interface HeroSectionProps {
  stats: DashboardStats | null;
  latestDraw: DrawSession | null;
  chainLabel: string;
  onNavigate: (path: string) => void;
}

export function HeroSection({
  stats,
  latestDraw,
  chainLabel,
  onNavigate,
}: HeroSectionProps) {
  const { t, lang } = useI18n();
  const { theme } = useTheme();
  const linkBalanceNum = stats ? Number.parseFloat(stats.linkBalance || '0') : 0;

  return (
    <section
      id="hero"
      className="relative scroll-mt-20 overflow-hidden border-b border-slate-200/60 dark:border-slate-800/60"
    >
      <AmbientShaderCanvas
        theme={theme === 'dark' ? 'dark' : 'light'}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
      />

      <div className="app-container relative z-10 pt-10 pb-10 sm:pt-16 sm:pb-14 lg:pt-20">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex max-w-full items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-slate-600 uppercase select-none sm:text-[11px] dark:text-slate-300">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
              <span className="truncate">{t('landing.hero.eyebrow')}</span>
            </div>

            <h1 className="text-3xl leading-[1.08] font-black tracking-tight text-slate-900 sm:text-5xl lg:text-[56px] dark:text-white">
              <span className="block">
                <span className="landing-outline-text mr-2.5 sm:mr-3">
                  {t('landing.hero.h1_outline_1')}
                </span>
                <span>{t('landing.hero.h1_solid_1')}</span>
              </span>
              <span className="block">
                <span className="landing-outline-text mr-2.5 sm:mr-3">
                  {t('landing.hero.h1_outline_2')}
                </span>
                <span>{t('landing.hero.h1_solid_2')}</span>
              </span>
              <span className="block">
                <span className="landing-outline-text mr-2.5 sm:mr-3">
                  {t('landing.hero.h1_outline_3')}
                </span>
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text italic text-transparent">
                  {t('landing.hero.h1_accent')}
                </span>
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed font-medium text-slate-600 sm:text-base lg:text-lg dark:text-slate-300">
              {t('landing.hero.subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                variant="primary"
                className="shrink-0 whitespace-nowrap"
                onClick={() => onNavigate('/app')}
              >
                {t('landing.hero.cta_primary')}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <button
                type="button"
                onClick={() => {
                  document
                    .getElementById('how-it-works')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="cursor-pointer border-b border-slate-400 px-1 py-2 text-sm font-bold whitespace-nowrap text-slate-800 select-none transition-[transform,opacity] duration-150 hover:opacity-75 dark:border-slate-500 dark:text-slate-200"
              >
                {t('landing.hero.cta_secondary')}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 font-mono text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                {t('landing.hero.trust_vrf')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-4 w-4 shrink-0 text-secondary" />
                {t('landing.hero.trust_solidity')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                {t('landing.hero.trust_verify')}
              </span>
            </div>
          </div>

          <ScrollReveal delayMs={100} className="lg:col-span-5">
            <Card className="overflow-hidden border-slate-200/80 bg-white/95 p-0 shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-bold tracking-widest text-primary uppercase">
                    {t('landing.hero.proof_header')}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] font-semibold text-slate-400 uppercase dark:text-slate-500">
                    {latestDraw
                      ? getDrawTypeName(latestDraw.drawType, latestDraw.skin, latestDraw.result, lang)
                      : t('landing.hero.fallback_mode')}
                  </p>
                </div>
                <Badge variant="success" size="sm">
                  {t('landing.hero.proof_badge')}
                </Badge>
              </div>

              <div className="px-5 py-4">
                <KeyValueList
                  items={[
                    {
                      label: t('landing.hero.proof_req_label'),
                      value: (
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {latestDraw
                            ? shortHash(latestDraw.requestId, 10, 6)
                            : '3881836143...491563'}
                        </span>
                      ),
                    },
                    {
                      label: t('landing.hero.proof_network_label'),
                      value: (
                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                          {chainLabel}
                        </span>
                      ),
                    },
                    {
                      label: t('landing.hero.proof_algo_label'),
                      value: (
                        <span className="font-mono text-xs font-bold text-secondary">
                          {t('landing.hero.proof_algo_value')}
                        </span>
                      ),
                    },
                    {
                      label: t('landing.hero.proof_seed_label'),
                      value: (
                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                          {latestDraw?.randomWord
                            ? shortHash(latestDraw.randomWord, 8, 6)
                            : '0x9f3c2a...841b7e'}
                        </span>
                      ),
                    },
                  ]}
                />

                <div className="mt-4 rounded-xl border border-primary/25 bg-primary/5 p-3.5 dark:border-primary/30 dark:bg-primary/10">
                  <p className="font-mono text-[10px] font-bold tracking-widest text-primary uppercase">
                    {t('landing.hero.proof_output_label')}
                  </p>
                  <p className="mt-1 truncate font-mono text-sm font-black text-slate-900 dark:text-white">
                    {latestDraw?.result || t('landing.hero.fallback_result')}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200/70 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                <span className="font-mono text-[10px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                  Chainlink VRF v2.5
                </span>
                <button
                  type="button"
                  onClick={() =>
                    latestDraw
                      ? onNavigate(`/detail/${encodeURIComponent(latestDraw.requestId)}`)
                      : onNavigate('/verify')
                  }
                  className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-bold text-primary select-none hover:underline"
                >
                  {t('landing.hero.proof_footer_cta')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </Card>
          </ScrollReveal>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200/70 bg-white/90 p-4 dark:border-slate-800/80 dark:bg-slate-900/80">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-widest text-slate-500 uppercase dark:text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {t('landing.hero.stat_live')}
            </p>
            <p className="mt-1.5 text-sm font-black text-slate-900 dark:text-white">
              {chainLabel}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/70 bg-white/90 p-4 dark:border-slate-800/80 dark:bg-slate-900/80">
            <p className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
              {t('landing.hero.stat_sessions')}
            </p>
            <p className="mt-1 bg-gradient-to-r from-primary to-secondary bg-clip-text font-mono text-2xl font-black text-transparent">
              <CountUpNumber target={stats?.totalSessions ?? 0} />
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/70 bg-white/90 p-4 dark:border-slate-800/80 dark:bg-slate-900/80">
            <p className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
              {t('landing.hero.stat_fulfilled')}
            </p>
            <p className="mt-1 font-mono text-2xl font-black text-slate-900 dark:text-white">
              <CountUpNumber target={stats?.totalDraws ?? 0} />
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/90 p-4 dark:border-slate-800/80 dark:bg-slate-900/80">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold tracking-widest text-slate-400 uppercase dark:text-slate-500">
                {t('landing.hero.stat_link')}
              </p>
              <p className="mt-1 truncate font-mono text-xl font-black text-slate-900 dark:text-white">
                <CountUpNumber target={linkBalanceNum} decimals={2} suffix=" LINK" />
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/history')}
              className="shrink-0 cursor-pointer font-mono text-[11px] font-bold whitespace-nowrap text-primary uppercase select-none hover:underline"
            >
              {t('landing.hero.stat_view_history')} →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
